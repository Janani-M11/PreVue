import { Router, Request, Response } from 'express';
import { supabase } from '../lib/supabase.js';
import {
    generateRoleQuestions,
    type QuestionMode,
} from '../services/gemini.js';
import { sendInterviewInvite, sendAccountInvite } from '../services/email.js';

export const recruiterRouter = Router();
 
// ============================================================
// GET /api/recruiter/candidate/dashboard
// Unified endpoint to fetch all candidate dashboard data (RLS bypass)
// ============================================================
recruiterRouter.get('/candidate/dashboard', async (req: Request, res: Response) => {
    try {
        const { userId, email } = req.query;
        if (!userId) {
            return res.status(400).json({ error: 'userId is required' });
        }

        const userEmail = email as string;

        // 1. Fetch sessions
        const { data: sessions, error: sessionsError } = await supabase
            .from('interview_sessions')
            .select('id, title, job_role, overall_score, status, completed_at, created_at')
            .eq('candidate_id', userId)
            .order('created_at', { ascending: false })
            .limit(10);

        if (sessionsError) throw sessionsError;

        // 2. Fetch admin assignments
        const { data: adminAssignments, error: adminError } = await supabase
            .from('candidate_interview_assignments')
            .select('id, job_role, interview_type, round, position')
            .eq('candidate_id', userId)
            .eq('is_active', true);

        if (adminError) throw adminError;

        // 3. Fetch recruiter invitations
        let inviteQuery = supabase
            .from('interview_candidates')
            .select('id, status, candidate_email, interview_id, session_id');

        if (userEmail) {
            inviteQuery = inviteQuery.or(`candidate_id.eq.${userId},candidate_email.ilike.${userEmail}`);
        } else {
            inviteQuery = inviteQuery.eq('candidate_id', userId);
        }

        const { data: candidateInvites, error: inviteError } = await inviteQuery;
        if (inviteError) throw inviteError;

        // 4. Fetch recruiter interview details (Bypassing RLS)
        let recruiterAssignments: any[] = [];
        if (candidateInvites && candidateInvites.length > 0) {
            const interviewIds = [...new Set(candidateInvites.map((c: any) => c.interview_id).filter(Boolean))];
            
            if (interviewIds.length > 0) {
                const { data: activeInterviews, error: recError } = await supabase
                    .from('recruiter_interviews')
                    .select('id, title, job_role, difficulty, status')
                    .in('id', interviewIds)
                    .eq('status', 'active');

                if (recError) throw recError;

                const activeInterviewMap = new Map((activeInterviews || []).map((i: any) => [i.id, i]));

                recruiterAssignments = candidateInvites
                    .filter((c: any) => 
                        activeInterviewMap.has(c.interview_id) && 
                        !["completed", "approved", "rejected"].includes(c.status)
                    )
                    .map((c: any) => ({
                        ...c,
                        recruiter_interviews: activeInterviewMap.get(c.interview_id),
                    }));
            }
        }

        return res.json({
            sessions: sessions || [],
            adminAssignments: adminAssignments || [],
            recruiterAssignments,
            inviteCount: candidateInvites?.length || 0
        });
    } catch (error: any) {
        console.error('Candidate dashboard error:', error);
        return res.status(500).json({ error: 'Failed to fetch candidate dashboard data' });
    }
});

// ============================================================
// GET /api/recruiter/dashboard/stats
// ============================================================
recruiterRouter.get('/dashboard/stats', async (req: Request, res: Response) => {
    try {
        const recruiterId = req.query.recruiterId as string;
        if (!recruiterId) {
            return res.status(400).json({ error: 'recruiterId is required' });
        }

        // Total interviews
        const { count: totalInterviews } = await supabase
            .from('recruiter_interviews')
            .select('*', { count: 'exact', head: true })
            .eq('recruiter_id', recruiterId);

        // Active interviews
        const { count: activeInterviews } = await supabase
            .from('recruiter_interviews')
            .select('*', { count: 'exact', head: true })
            .eq('recruiter_id', recruiterId)
            .eq('status', 'active');

        // Get all interview IDs for this recruiter
        const { data: interviews } = await supabase
            .from('recruiter_interviews')
            .select('id')
            .eq('recruiter_id', recruiterId);

        const interviewIds = (interviews || []).map((i: any) => i.id);

        let totalCandidates = 0;
        let completedCandidates = 0;
        let shortlistedCandidates = 0;
        let avgScore: number | null = null;

        if (interviewIds.length > 0) {
            const { count: candidateCount } = await supabase
                .from('interview_candidates')
                .select('*', { count: 'exact', head: true })
                .in('interview_id', interviewIds);
            totalCandidates = candidateCount || 0;

            const { count: completedCount } = await supabase
                .from('interview_candidates')
                .select('*', { count: 'exact', head: true })
                .in('interview_id', interviewIds)
                .eq('status', 'completed');
            completedCandidates = completedCount || 0;

            const { count: approvedCount } = await supabase
                .from('interview_candidates')
                .select('*', { count: 'exact', head: true })
                .in('interview_id', interviewIds)
                .eq('status', 'approved');
            shortlistedCandidates = approvedCount || 0;

            // Average score from completed sessions
            const { data: completedSessions } = await supabase
                .from('interview_candidates')
                .select('session_id')
                .in('interview_id', interviewIds)
                .not('session_id', 'is', null);

            const sessionIds = (completedSessions || [])
                .map((c: any) => c.session_id)
                .filter(Boolean);

            if (sessionIds.length > 0) {
                const { data: sessions } = await supabase
                    .from('interview_sessions')
                    .select('overall_score')
                    .in('id', sessionIds)
                    .not('overall_score', 'is', null);

                if (sessions && sessions.length > 0) {
                    const totalScore = sessions.reduce((sum: number, s: any) => sum + (s.overall_score || 0), 0);
                    avgScore = Math.round(totalScore / sessions.length);
                }
            }
        }

        return res.json({
            totalInterviews: totalInterviews || 0,
            activeInterviews: activeInterviews || 0,
            totalCandidates,
            completedCandidates,
            shortlistedCandidates,
            avgScore,
        });
    } catch (error: any) {
        console.error('Dashboard stats error:', error);
        return res.status(500).json({ error: 'Failed to fetch dashboard stats' });
    }
});

// ============================================================
// GET /api/recruiter/interviews
// ============================================================
recruiterRouter.get('/interviews', async (req: Request, res: Response) => {
    try {
        const recruiterId = req.query.recruiterId as string;
        if (!recruiterId) {
            return res.status(400).json({ error: 'recruiterId is required' });
        }

        const { data: interviews, error } = await supabase
            .from('recruiter_interviews')
            .select('*')
            .eq('recruiter_id', recruiterId)
            .order('created_at', { ascending: false });

        if (error) throw error;

        // Enrich with candidate counts
        const enriched = await Promise.all((interviews || []).map(async (interview: any) => {
            const { count: totalCandidates } = await supabase
                .from('interview_candidates')
                .select('*', { count: 'exact', head: true })
                .eq('interview_id', interview.id);

            const { count: completedCandidates } = await supabase
                .from('interview_candidates')
                .select('*', { count: 'exact', head: true })
                .eq('interview_id', interview.id)
                .in('status', ['completed', 'approved', 'rejected']);

            return {
                ...interview,
                totalCandidates: totalCandidates || 0,
                completedCandidates: completedCandidates || 0,
            };
        }));

        return res.json(enriched);
    } catch (error: any) {
        console.error('List interviews error:', error);
        return res.status(500).json({ error: 'Failed to fetch interviews' });
    }
});

// ============================================================
// GET /api/recruiter/candidates/search
// ============================================================
recruiterRouter.get('/candidates/search', async (req: Request, res: Response) => {
    try {
        const query = (req.query.q as string || '').trim().toLowerCase();
        
        // Find users with the 'candidate' role
        const { data: candidateRoles, error: roleError } = await supabase
            .from('user_roles')
            .select('user_id')
            .eq('role', 'candidate');
            
        if (roleError) throw roleError;
        
        const candidateIds = (candidateRoles || []).map((r: any) => r.user_id);
        
        if (candidateIds.length === 0) {
            return res.json([]);
        }

        // Fetch their profiles
        let profilesQuery = supabase
            .from('profiles')
            .select('user_id, email, full_name, avatar_url')
            .in('user_id', candidateIds)
            .eq('is_active', true);

        if (query) {
            // we can search by email or full_name
            profilesQuery = profilesQuery.or(`email.ilike.%${query}%,full_name.ilike.%${query}%`);
        }

        const { data: profiles, error: profilesError } = await profilesQuery.limit(20);

        if (profilesError) throw profilesError;

        return res.json(profiles || []);
    } catch (error: any) {
        console.error('Candidate search error:', error);
        return res.status(500).json({ error: 'Failed to search candidates' });
    }
});

// ============================================================
// POST /api/recruiter/sync-candidate
// Auto-link a candidate's user ID to their email-based invitations
// Called when a candidate logs in to ensure their pre-signup invites are linked
// ============================================================
recruiterRouter.post('/sync-candidate', async (req: Request, res: Response) => {
    try {
        const { userId, email } = req.body;
        if (!userId || !email) {
            return res.status(400).json({ error: 'userId and email are required' });
        }

        // Update any interview_candidates records where candidate_email matches but candidate_id is null
        const { data: updated, error } = await supabase
            .from('interview_candidates')
            .update({
                candidate_id: userId,
                status: 'invited',
            })
            .ilike('candidate_email', email)
            .is('candidate_id', null)
            .select();

        if (error) {
            console.error('Sync candidate error:', error);
            return res.status(500).json({ error: 'Failed to sync candidate' });
        }

        if (updated && updated.length > 0) {
            console.log(`🔗 Linked ${updated.length} interview invitation(s) to user ${userId} (${email})`);
        }

        return res.json({ linked: updated?.length || 0 });
    } catch (error: any) {
        console.error('Sync candidate error:', error);
        return res.status(500).json({ error: 'Failed to sync candidate' });
    }
});

// ============================================================
// POST /api/recruiter/questions
// Create a custom question for the question bank
// ============================================================
recruiterRouter.post('/questions', async (req: Request, res: Response) => {
    try {
        const { questionText, questionType, difficulty, expectedKeywords, category } = req.body;

        if (!questionText) {
            return res.status(400).json({ error: 'questionText is required' });
        }

        const { data: question, error } = await supabase
            .from('questions')
            .insert({
                question_text: questionText,
                question_type: questionType || 'general',
                difficulty: difficulty || 'medium',
                expected_keywords: expectedKeywords || [],
                category: category || 'Custom',
            })
            .select()
            .single();

        if (error) throw error;

        console.log(`✅ Custom question created: ${question.id}`);
        return res.json(question);
    } catch (error: any) {
        console.error('Create question error:', error);
        return res.status(500).json({ error: 'Failed to create question' });
    }
});

// ============================================================
// POST /api/recruiter/interviews
// ============================================================
recruiterRouter.post('/interviews', async (req: Request, res: Response) => {
    try {
        const {
            recruiterId,
            title,
            jobRole,
            description,
            difficulty,
            questionMode,
            questionCount,
            deadline,
            presetQuestionIds,
            candidates,
        } = req.body;

        if (!recruiterId || !title || !jobRole) {
            return res.status(400).json({ error: 'recruiterId, title, and jobRole are required' });
        }

        // 1. Create the interview
        const { data: interview, error: createError } = await supabase
            .from('recruiter_interviews')
            .insert({
                recruiter_id: recruiterId,
                title,
                job_role: jobRole,
                description: description || null,
                difficulty: difficulty || 'medium',
                question_mode: questionMode || 'ai',
                question_count: questionCount || 5,
                deadline: deadline || null,
                status: 'draft',
            })
            .select()
            .single();

        if (createError || !interview) {
            console.error('Create interview error:', createError);
            return res.status(500).json({ error: 'Failed to create interview', details: createError?.message });
        }

        // 2. Add preset questions if provided
        if (presetQuestionIds && presetQuestionIds.length > 0) {
            const presetRows = presetQuestionIds.map((qId: string, index: number) => ({
                interview_id: interview.id,
                question_id: qId,
                question_order: index,
            }));

            await supabase.from('interview_preset_questions').insert(presetRows);
        }

        // 3. Add candidates if provided
        if (candidates && candidates.length > 0) {
            await addCandidatesToInterview(interview.id, candidates);
        }

        console.log(`✅ Recruiter interview created: ${interview.id} — "${title}" for ${jobRole}`);

        return res.json(interview);
    } catch (error: any) {
        console.error('Create interview error:', error);
        return res.status(500).json({ error: 'Failed to create interview', details: error?.message });
    }
});

// ============================================================
// GET /api/recruiter/interviews/:id
// ============================================================
recruiterRouter.get('/interviews/:id', async (req: Request, res: Response) => {
    try {
        const interviewId = req.params.id;

        const { data: interview, error } = await supabase
            .from('recruiter_interviews')
            .select('*')
            .eq('id', interviewId)
            .single();

        if (error || !interview) {
            return res.status(404).json({ error: 'Interview not found' });
        }

        // Get candidates with their session scores
        const { data: candidates } = await supabase
            .from('interview_candidates')
            .select('*')
            .eq('interview_id', interviewId)
            .order('created_at', { ascending: true });

        // Enrich candidates with scores from their sessions
        const enrichedCandidates = await Promise.all((candidates || []).map(async (candidate: any) => {
            let overallScore = null;
            if (candidate.session_id) {
                const { data: session } = await supabase
                    .from('interview_sessions')
                    .select('overall_score, status')
                    .eq('id', candidate.session_id)
                    .single();
                overallScore = session?.overall_score || null;
            }
            return { ...candidate, overallScore };
        }));

        // Get preset questions
        const { data: presetQuestions } = await supabase
            .from('interview_preset_questions')
            .select(`
                *,
                questions (
                    id, question_text, question_type, difficulty, category
                )
            `)
            .eq('interview_id', interviewId)
            .order('question_order', { ascending: true });

        return res.json({
            ...interview,
            candidates: enrichedCandidates,
            presetQuestions: presetQuestions || [],
        });
    } catch (error: any) {
        console.error('Get interview error:', error);
        return res.status(500).json({ error: 'Failed to fetch interview' });
    }
});

// ============================================================
// POST /api/recruiter/interviews/:id/candidates
// ============================================================
recruiterRouter.post('/interviews/:id/candidates', async (req: Request, res: Response) => {
    try {
        const interviewId = req.params.id as string;
        const { candidates } = req.body;

        if (!candidates || !Array.isArray(candidates) || candidates.length === 0) {
            return res.status(400).json({ error: 'candidates array is required' });
        }

        const results = await addCandidatesToInterview(interviewId, candidates);
        return res.json({ added: results });
    } catch (error: any) {
        console.error('Add candidates error:', error);
        return res.status(500).json({ error: 'Failed to add candidates' });
    }
});

// ============================================================
// POST /api/recruiter/interviews/:id/start
// ============================================================
recruiterRouter.post('/interviews/:id/start', async (req: Request, res: Response) => {
    try {
        const interviewId = req.params.id;

        // Update interview status to active
        const { data: interview, error } = await supabase
            .from('recruiter_interviews')
            .update({ status: 'active' })
            .eq('id', interviewId)
            .select()
            .single();

        if (error || !interview) {
            return res.status(500).json({ error: 'Failed to activate interview' });
        }

        // Get all candidates and log invitation emails
        const { data: candidates } = await supabase
            .from('interview_candidates')
            .select('*')
            .eq('interview_id', interviewId);

        for (const candidate of (candidates || [])) {
            const isNewUser = candidate.status === 'account_pending';
            await sendInterviewInvite(candidate.candidate_email, interview.title, isNewUser);
        }

        console.log(`🚀 Interview "${interview.title}" activated with ${(candidates || []).length} candidates`);

        return res.json({ ...interview, candidatesNotified: (candidates || []).length });
    } catch (error: any) {
        console.error('Start interview error:', error);
        return res.status(500).json({ error: 'Failed to start interview' });
    }
});

// ============================================================
// GET /api/recruiter/interviews/:id/candidates/:candidateId/report
// ============================================================
recruiterRouter.get('/interviews/:id/candidates/:candidateId/report', async (req: Request, res: Response) => {
    try {
        const { id: interviewId, candidateId } = req.params;

        // Get candidate record
        const { data: candidate, error: candidateError } = await supabase
            .from('interview_candidates')
            .select('*')
            .eq('interview_id', interviewId)
            .eq('id', candidateId)
            .single();

        if (candidateError || !candidate) {
            return res.status(404).json({ error: 'Candidate not found' });
        }

        if (!candidate.session_id) {
            return res.json({
                candidate,
                session: null,
                responses: [],
                overallScore: null,
                message: 'Candidate has not completed the interview yet',
            });
        }

        // Get session
        const { data: session } = await supabase
            .from('interview_sessions')
            .select('*')
            .eq('id', candidate.session_id)
            .single();

        // Get responses with question data
        const { data: responses } = await supabase
            .from('responses')
            .select(`
                *,
                questions (
                    id, question_text, question_type, difficulty, expected_keywords, category
                )
            `)
            .eq('session_id', candidate.session_id)
            .order('created_at', { ascending: true });

        // Calculate averages
        const completedResponses = (responses || []).filter((r: any) => r.total_score !== null);
        const overallScore = completedResponses.length > 0
            ? Math.round(completedResponses.reduce((sum: number, r: any) => sum + (r.total_score || 0), 0) / completedResponses.length)
            : null;

        const avgContentScore = completedResponses.length > 0
            ? Math.round(completedResponses.reduce((sum: number, r: any) => sum + (r.content_score || 0), 0) / completedResponses.length)
            : null;

        const avgFluencyScore = completedResponses.length > 0
            ? Math.round(completedResponses.reduce((sum: number, r: any) => sum + (r.fluency_score || 0), 0) / completedResponses.length)
            : null;

        const avgSemanticScore = completedResponses.length > 0
            ? Math.round(completedResponses.reduce((sum: number, r: any) => sum + (r.semantic_score || 0), 0) / completedResponses.length)
            : null;

        // Build per-question report
        const questionReports = (responses || []).map((r: any) => ({
            questionId: r.question_id,
            questionText: r.questions?.question_text || '',
            questionType: r.questions?.question_type || '',
            difficulty: r.questions?.difficulty || '',
            candidateAnswer: r.response_text || 'No response provided',
            expectedKeywords: r.questions?.expected_keywords || [],
            matchedKeywords: r.keyword_hits || [],
            missingKeywords: ((r.questions?.expected_keywords || []) as string[]).filter(
                (kw: string) => !(r.keyword_hits || []).includes(kw)
            ),
            scores: {
                content: r.content_score,
                fluency: r.fluency_score,
                semantic: r.semantic_score,
                total: r.total_score,
            },
            videoUrl: r.video_url || null,
            modelAnswer: generateModelAnswerText(r.questions?.question_text, r.questions?.expected_keywords),
        }));

        // Determine strengths/weaknesses
        const strengths: string[] = [];
        const weaknesses: string[] = [];

        if ((avgContentScore || 0) >= 70) strengths.push('Strong content coverage');
        else if ((avgContentScore || 0) < 50) weaknesses.push('Needs improvement in content coverage');

        if ((avgFluencyScore || 0) >= 70) strengths.push('Clear and fluent delivery');
        else if ((avgFluencyScore || 0) < 50) weaknesses.push('Speaking fluency needs work');

        if ((avgSemanticScore || 0) >= 70) strengths.push('Relevant and focused responses');
        else if ((avgSemanticScore || 0) < 50) weaknesses.push('Responses not fully relevant to questions');

        return res.json({
            candidate,
            session,
            overallScore,
            averageScores: {
                content: avgContentScore,
                fluency: avgFluencyScore,
                semantic: avgSemanticScore,
            },
            strengths,
            weaknesses,
            totalQuestions: (responses || []).length,
            completedQuestions: completedResponses.length,
            questionReports,
        });
    } catch (error: any) {
        console.error('Candidate report error:', error);
        return res.status(500).json({ error: 'Failed to fetch candidate report' });
    }
});

// ============================================================
// POST /api/recruiter/interviews/:id/candidates/:candidateId/approve
// ============================================================
recruiterRouter.post('/interviews/:id/candidates/:candidateId/approve', async (req: Request, res: Response) => {
    try {
        const { id: interviewId, candidateId } = req.params;
        const { recruiterId, notes } = req.body;

        const { data, error } = await supabase
            .from('interview_candidates')
            .update({
                status: 'approved',
                approved_at: new Date().toISOString(),
                approved_by: recruiterId,
                notes: notes || null,
            })
            .eq('interview_id', interviewId)
            .eq('id', candidateId)
            .select()
            .single();

        if (error) throw error;

        console.log(`✅ Candidate ${candidateId} approved for interview ${interviewId}`);
        return res.json(data);
    } catch (error: any) {
        console.error('Approve candidate error:', error);
        return res.status(500).json({ error: 'Failed to approve candidate' });
    }
});

// ============================================================
// POST /api/recruiter/interviews/:id/candidates/:candidateId/reject
// ============================================================
recruiterRouter.post('/interviews/:id/candidates/:candidateId/reject', async (req: Request, res: Response) => {
    try {
        const { id: interviewId, candidateId } = req.params;
        const { recruiterId, notes } = req.body;

        const { data, error } = await supabase
            .from('interview_candidates')
            .update({
                status: 'rejected',
                approved_at: new Date().toISOString(),
                approved_by: recruiterId,
                notes: notes || null,
            })
            .eq('interview_id', interviewId)
            .eq('id', candidateId)
            .select()
            .single();

        if (error) throw error;

        console.log(`❌ Candidate ${candidateId} rejected for interview ${interviewId}`);
        return res.json(data);
    } catch (error: any) {
        console.error('Reject candidate error:', error);
        return res.status(500).json({ error: 'Failed to reject candidate' });
    }
});

// ============================================================
// Helper: Add candidates to an interview
// ============================================================
async function addCandidatesToInterview(
    interviewId: string,
    candidates: Array<{ email: string; name?: string }>
): Promise<any[]> {
    const results: any[] = [];

    for (const candidate of candidates) {
        // Check if user exists
        const { data: existingProfile } = await supabase
            .from('profiles')
            .select('user_id, full_name, email')
            .eq('email', candidate.email)
            .single();

        const status = existingProfile ? 'invited' : 'account_pending';
        const candidateId = existingProfile?.user_id || null;
        const candidateName = candidate.name || existingProfile?.full_name || null;

        // Check for duplicate
        const { data: existing } = await supabase
            .from('interview_candidates')
            .select('id')
            .eq('interview_id', interviewId)
            .eq('candidate_email', candidate.email)
            .single();

        if (existing) {
            results.push({ email: candidate.email, status: 'already_added' });
            continue;
        }

        const { data: inserted, error } = await supabase
            .from('interview_candidates')
            .insert({
                interview_id: interviewId,
                candidate_id: candidateId,
                candidate_email: candidate.email,
                candidate_name: candidateName,
                status,
            })
            .select()
            .single();

        if (error) {
            console.error(`Failed to add candidate ${candidate.email}:`, error.message);
            results.push({ email: candidate.email, status: 'error', error: error.message });
        } else {
            // If account_pending, create user invite
            if (status === 'account_pending') {
                await supabase.from('user_invites').upsert({
                    email: candidate.email,
                    full_name: candidate.name || null,
                    role: 'candidate',
                    status: 'pending',
                }, { onConflict: 'email' });

                await sendAccountInvite(candidate.email);
            }

            results.push({ email: candidate.email, status, candidateId: inserted.id });
        }
    }

    return results;
}

// ============================================================
// Helper: Generate model answer text
// ============================================================
function generateModelAnswerText(questionText: string | undefined, expectedKeywords: string[] | undefined): string {
    if (!expectedKeywords || expectedKeywords.length === 0) {
        return `A strong answer to "${questionText || 'this question'}" would directly address the question with specific examples and clear reasoning.`;
    }

    const keyParts = expectedKeywords.map((kw: string) => kw.charAt(0).toUpperCase() + kw.slice(1));
    return `A strong answer should cover: ${keyParts.join(', ')}. Structure your response with an introduction, key points with examples, and a conclusion.`;
}
