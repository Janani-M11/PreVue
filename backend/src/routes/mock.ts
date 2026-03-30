import { Router, Request, Response } from 'express';
import multer from 'multer';
import { PDFParse } from 'pdf-parse';
import { supabase } from '../lib/supabase.js';
import {
    calculateKeywordCoverage,
    calculateSemanticSimilarity,
    calculateContentScore,
} from '../services/evaluation.js';
import { calculateFluency } from '../services/fluency.js';
import { getNextDifficulty, getInitialDifficulty, type DifficultyLevel } from '../services/adaptive.js';
import { generateSessionReport } from '../services/feedback.js';
import {
    generateRoleQuestions,
    generateResumeQuestions,
    type QuestionMode,
    type GeneratedQuestion,
} from '../services/gemini.js';

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 50 * 1024 * 1024 } });

export const mockRouter = Router();

// ============================================================
// POST /api/mock/resume-start
// Extract resume text and generate custom mock interview
// ============================================================
mockRouter.post('/resume-start', upload.single('resume'), async (req: Request, res: Response): Promise<any> => {
    try {
        const { candidateId } = req.body;
        const file = req.file;

        if (!candidateId || !file) {
            return res.status(400).json({ error: 'Candidate ID and resume file are required' });
        }

        console.log(`📄 Resume upload received: ${file.originalname} (${file.mimetype}, ${file.size} bytes)`);

        // 1. Extract text from file
        let resumeText = '';
        if (file.mimetype === 'application/pdf') {
            try {
                const parser = new PDFParse({ data: file.buffer });
                const pdfData = await parser.getText();
                resumeText = pdfData.text;
                await parser.destroy();
            } catch (pdfErr: any) {
                console.error('PDF parsing error:', pdfErr.message);
                // Try treating as raw text as fallback
                resumeText = file.buffer.toString('utf-8');
            }
        } else {
            resumeText = file.buffer.toString('utf-8');
        }

        console.log(`📄 Extracted resume text: ${resumeText.length} chars, preview: "${resumeText.substring(0, 200)}..."`);

        if (!resumeText || resumeText.trim().length < 20) {
            return res.status(400).json({ error: 'Could not extract text from the uploaded file. Please upload a valid PDF or text resume.' });
        }

        // 2. Generate AI-powered resume questions via Gemini (with built-in fallback)
        const aiQuestions = await generateResumeQuestions(resumeText, 5);

        // 3. Insert generated questions into questions table
        const questionsToInsert = aiQuestions.map(q => ({
            question_text: q.text,
            expected_keywords: q.keywords,
            difficulty: q.difficulty || 'adaptive',
            question_type: q.type,
            category: 'Resume-Based'
        }));

        const { data: insertedQuestions, error: insertError } = await supabase
            .from('questions')
            .insert(questionsToInsert)
            .select();

        if (insertError || !insertedQuestions) {
            throw new Error(`Failed to insert generated questions: ${insertError?.message}`);
        }

        // 4. Create interview session
        const { data: session, error: sessionError } = await supabase
            .from('interview_sessions')
            .insert({
                title: 'Resume-Based Mock Interview',
                candidate_id: candidateId,
                job_role: 'Resume-Based',
                difficulty: 'adaptive',
                session_type: 'mock',
                status: 'in_progress',
                started_at: new Date().toISOString(),
            })
            .select()
            .single();

        if (sessionError) throw sessionError;

        // 5. Link questions and create response placeholders
        const sessionQuestions = insertedQuestions.map((q, index) => ({
            session_id: session.id,
            question_id: q.id,
            question_order: index,
        }));
        await supabase.from('session_questions').insert(sessionQuestions);

        const responsePlaceholders = insertedQuestions.map((q: any) => ({
            session_id: session.id,
            question_id: q.id,
            candidate_id: candidateId,
        }));
        await supabase.from('responses').insert(responsePlaceholders);

        console.log(`✅ Resume-based interview started: session ${session.id}, ${insertedQuestions.length} questions`);

        return res.json({
            sessionId: session.id,
            totalQuestions: insertedQuestions.length,
            currentDifficulty: 'adaptive',
            isAdaptive: true,
            firstQuestion: insertedQuestions.length > 0 ? {
                id: insertedQuestions[0].id,
                questionText: insertedQuestions[0].question_text,
                questionType: insertedQuestions[0].question_type,
                difficulty: insertedQuestions[0].difficulty,
                expectedKeywords: insertedQuestions[0].expected_keywords || [],
            } : null,
        });

    } catch (error: any) {
        console.error('Resume Start API error:', error);
        return res.status(500).json({ error: 'Failed to process resume and start interview', details: error?.message });
    }
});

// ============================================================
// POST /api/mock/start
// Create a new mock interview session and assign questions
// ============================================================
mockRouter.post('/start', async (req: Request, res: Response) => {
    try {
        const {
            candidateId,
            roleSelected,
            difficulty,
            questionCount = 5,
            questionMode = 'dynamic',   // 'static' | 'dynamic' | 'mixed'
        } = req.body;

        if (!candidateId) {
            return res.status(400).json({ error: 'candidateId is required' });
        }

        const effectiveDifficulty = difficulty === 'adaptive'
            ? getInitialDifficulty()
            : (difficulty || 'medium');

        const mode: QuestionMode = (['static', 'dynamic', 'mixed'].includes(questionMode))
            ? questionMode as QuestionMode
            : 'dynamic';

        console.log(`🎯 Starting interview — role: ${roleSelected || 'General'}, mode: ${mode}, difficulty: ${effectiveDifficulty}`);

        // 1. Create interview session
        const { data: session, error: sessionError } = await supabase
            .from('interview_sessions')
            .insert({
                title: `Mock Interview - ${roleSelected || 'General'}`,
                candidate_id: candidateId,
                job_role: roleSelected || 'General',
                difficulty: difficulty || 'medium',
                session_type: 'mock',
                status: 'in_progress',
                started_at: new Date().toISOString(),
            })
            .select()
            .single();

        if (sessionError) {
            console.error('Session creation error:', JSON.stringify(sessionError, null, 2));
            return res.status(500).json({
                error: 'Failed to create session',
                details: sessionError.message,
                code: sessionError.code,
                hint: sessionError.hint || sessionError.details,
            });
        }

        // 2. Build questions based on the selected mode
        let selectedQuestions: any[] = [];

        if (mode === 'static') {
            // ── STATIC: pull existing questions from the DB ──
            selectedQuestions = await fetchStaticQuestions(effectiveDifficulty, questionCount);

        } else if (mode === 'dynamic') {
            // ── DYNAMIC: generate ALL questions via Gemini AI ──
            const aiQuestions = await generateRoleQuestions(
                roleSelected || 'General',
                effectiveDifficulty,
                questionCount
            );
            selectedQuestions = await insertGeneratedQuestions(aiQuestions, roleSelected || 'General');

        } else {
            // ── MIXED: half static from DB + half AI-generated ──
            const staticCount = Math.floor(questionCount / 2);
            const dynamicCount = questionCount - staticCount;

            const staticQs = await fetchStaticQuestions(effectiveDifficulty, staticCount);
            const aiQuestions = await generateRoleQuestions(
                roleSelected || 'General',
                effectiveDifficulty,
                dynamicCount
            );
            const dynamicQs = await insertGeneratedQuestions(aiQuestions, roleSelected || 'General');

            // Interleave static and dynamic for variety
            selectedQuestions = interleaveArrays(staticQs, dynamicQs);
        }

        // 3. Link questions to session + create response placeholders
        const sessionQuestions = selectedQuestions.map((q, index) => ({
            session_id: session.id,
            question_id: q.id,
            question_order: index,
        }));

        if (sessionQuestions.length > 0) {
            await supabase.from('session_questions').insert(sessionQuestions);
        }

        const responsePlaceholders = selectedQuestions.map(q => ({
            session_id: session.id,
            question_id: q.id,
            candidate_id: candidateId,
        }));

        if (responsePlaceholders.length > 0) {
            await supabase.from('responses').insert(responsePlaceholders);
        }

        return res.json({
            sessionId: session.id,
            totalQuestions: selectedQuestions.length,
            currentDifficulty: effectiveDifficulty,
            isAdaptive: difficulty === 'adaptive',
            questionMode: mode,
            firstQuestion: selectedQuestions.length > 0 ? {
                id: selectedQuestions[0].id,
                questionText: selectedQuestions[0].question_text,
                questionType: selectedQuestions[0].question_type,
                difficulty: selectedQuestions[0].difficulty,
                expectedKeywords: selectedQuestions[0].expected_keywords || [],
            } : null,
        });
    } catch (error: any) {
        console.error('Start mock error:', error);
        return res.status(500).json({ error: 'Internal server error', details: error?.message });
    }
});

// ============================================================
// Helper: Fetch static questions from the DB
// ============================================================
async function fetchStaticQuestions(difficulty: string, count: number): Promise<any[]> {
    let query = supabase
        .from('questions')
        .select('*')
        .limit(count);

    if (difficulty !== 'all') {
        query = query.eq('difficulty', difficulty);
    }

    const { data: questions } = await query;
    let result = questions || [];

    // Fallback: if not enough, fetch without difficulty filter
    if (result.length < count) {
        const { data: fallback } = await supabase
            .from('questions')
            .select('*')
            .limit(count - result.length);
        result = [...result, ...(fallback || [])];
    }

    return result;
}

// ============================================================
// Helper: Insert AI-generated questions into the DB
// ============================================================
async function insertGeneratedQuestions(aiQuestions: GeneratedQuestion[], role: string): Promise<any[]> {
    const rows = aiQuestions.map(q => ({
        question_text: q.text,
        expected_keywords: q.keywords,
        difficulty: q.difficulty || 'medium',
        question_type: q.type || 'general',
        category: `AI-Generated (${role})`,
    }));

    const { data: inserted, error } = await supabase
        .from('questions')
        .insert(rows)
        .select();

    if (error || !inserted) {
        console.error('Failed to insert AI questions:', error?.message);
        return [];
    }
    return inserted;
}

// ============================================================
// Helper: Interleave two arrays for mixed mode
// ============================================================
function interleaveArrays<T>(a: T[], b: T[]): T[] {
    const result: T[] = [];
    const maxLen = Math.max(a.length, b.length);
    for (let i = 0; i < maxLen; i++) {
        if (i < a.length) result.push(a[i]);
        if (i < b.length) result.push(b[i]);
    }
    return result;
}

// ============================================================
// POST /api/mock/question
// Get the next question in the sequence (with adaptive difficulty)
// ============================================================
mockRouter.post('/question', async (req: Request, res: Response) => {
    try {
        const { sessionId, currentQuestionIndex, lastScore, isAdaptive } = req.body;

        if (!sessionId) {
            return res.status(400).json({ error: 'sessionId is required' });
        }

        // Get all session questions ordered
        const { data: sessionQuestions, error } = await supabase
            .from('session_questions')
            .select(`
        question_order,
        question_id,
        questions (
          id,
          question_text,
          question_type,
          difficulty,
          expected_keywords,
          category
        )
      `)
            .eq('session_id', sessionId)
            .order('question_order', { ascending: true });

        if (error || !sessionQuestions) {
            return res.status(500).json({ error: 'Failed to fetch session questions' });
        }

        const nextIndex = (currentQuestionIndex || 0) + 1;

        if (nextIndex >= sessionQuestions.length) {
            return res.json({ complete: true, nextIndex });
        }

        // Adaptive logic: if score triggers a difficulty change, swap the next question
        let nextQuestion = (sessionQuestions[nextIndex] as any).questions;
        let adjustedDifficulty = nextQuestion?.difficulty || 'medium';

        if (isAdaptive && lastScore !== undefined && nextQuestion) {
            const currentDiff = nextQuestion.difficulty as DifficultyLevel || 'medium';
            const newDifficulty = getNextDifficulty(currentDiff, lastScore);

            if (newDifficulty !== currentDiff) {
                // Try to find a question at the new difficulty that isn't already in this session
                const usedQuestionIds = sessionQuestions.map((sq: any) => sq.question_id);

                const { data: replacementQuestions } = await supabase
                    .from('questions')
                    .select('*')
                    .eq('difficulty', newDifficulty)
                    .not('id', 'in', `(${usedQuestionIds.join(',')})`)
                    .limit(1);

                if (replacementQuestions && replacementQuestions.length > 0) {
                    const replacement = replacementQuestions[0];

                    // Update the session_question to point to the new question
                    await supabase
                        .from('session_questions')
                        .update({ question_id: replacement.id })
                        .eq('session_id', sessionId)
                        .eq('question_order', nextIndex);

                    // Update the response placeholder
                    await supabase
                        .from('responses')
                        .update({ question_id: replacement.id })
                        .eq('session_id', sessionId)
                        .eq('question_id', nextQuestion.id);

                    nextQuestion = replacement;
                    adjustedDifficulty = newDifficulty;
                }
            }
        }

        return res.json({
            complete: false,
            nextIndex,
            adjustedDifficulty,
            question: {
                id: nextQuestion.id,
                questionText: nextQuestion.question_text,
                questionType: nextQuestion.question_type,
                difficulty: nextQuestion.difficulty,
                expectedKeywords: nextQuestion.expected_keywords || [],
            },
        });
    } catch (error: any) {
        console.error('Next question error:', error);
        return res.status(500).json({ error: 'Internal server error' });
    }
});

// ============================================================
// POST /api/mock/evaluate
// Accept transcript (from Web Speech API) and evaluate — FREE
// Also accepts audio file as fallback
// ============================================================
mockRouter.post('/evaluate', upload.single('audio'), async (req: Request, res: Response) => {
    try {
        const { sessionId, questionId, candidateId, videoUrl, durationSeconds, transcript: clientTranscript } = req.body;

        if (!sessionId || !questionId || !candidateId) {
            return res.status(400).json({ error: 'sessionId, questionId, and candidateId are required' });
        }

        // Use client-side transcript from Web Speech API (FREE)
        let transcript = clientTranscript || '';

        // If no transcript provided and audio file exists, return a note
        if (!transcript && req.file) {
            console.warn('Audio file received but no transcript from Web Speech API. Scoring with empty transcript.');
        }

        // Get the question's expected keywords
        const { data: question } = await supabase
            .from('questions')
            .select('question_text, expected_keywords')
            .eq('id', questionId)
            .single();

        const expectedKeywords: string[] = (question?.expected_keywords as string[]) || [];

        // Word count for empty-check
        const words = transcript.trim().split(/\s+/).filter((w: string) => w.length > 0);
        const wordCount = words.length;

        // Keyword coverage
        const keywordResult = calculateKeywordCoverage(transcript, expectedKeywords);

        // Semantic similarity (TF-IDF — free)
        const referenceText = `${question?.question_text || ''} ${expectedKeywords.join(' ')}`;
        const semanticScore = calculateSemanticSimilarity(transcript, referenceText);

        // Content score (0 if < 5 words)
        const contentScore = calculateContentScore(keywordResult.coverage, semanticScore, wordCount);

        // Fluency score
        const duration = parseInt(durationSeconds) || 120;
        const fluencyResult = calculateFluency(transcript, duration);

        // Total score: 0.5 * content + 0.3 * fluency + 0.2 * engagement (engagement added client-side)
        const totalScore = wordCount < 5
            ? 0
            : Math.round(0.6 * contentScore + 0.4 * fluencyResult.fluencyScore);

        // Store results in database
        const { error: updateError } = await supabase
            .from('responses')
            .update({
                response_text: transcript || null,
                video_url: videoUrl || null,
                semantic_score: semanticScore,
                fluency_score: fluencyResult.fluencyScore,
                content_score: contentScore,
                total_score: totalScore,
                keyword_hits: keywordResult.matched,
                score: totalScore,
                audio_url: videoUrl || null,
                recorded_at: new Date().toISOString(),
            })
            .eq('session_id', sessionId)
            .eq('question_id', questionId)
            .eq('candidate_id', candidateId);

        if (updateError) {
            console.error('Response update error:', updateError);
            return res.status(500).json({ error: 'Failed to save evaluation results' });
        }

        return res.json({
            transcript,
            scores: {
                contentScore,
                fluencyScore: fluencyResult.fluencyScore,
                semanticScore,
                totalScore,
                keywordCoverage: Math.round(keywordResult.coverage),
            },
            keywords: {
                expected: expectedKeywords,
                matched: keywordResult.matched,
                missing: keywordResult.missing,
            },
            fluencyDetails: {
                wordsPerMinute: fluencyResult.wordsPerMinute,
                fillerWordCount: fluencyResult.fillerWordCount,
                totalWords: fluencyResult.totalWords,
            },
        });
    } catch (error: any) {
        console.error('Evaluate error:', error);
        return res.status(500).json({ error: 'Evaluation failed', details: error?.message });
    }
});

// ============================================================
// POST /api/mock/generate-feedback
// Generate rule-based AI feedback for a completed session
// ============================================================
mockRouter.post('/generate-feedback', async (req: Request, res: Response) => {
    try {
        const { sessionId, candidateId, engagementData } = req.body;

        if (!sessionId) {
            return res.status(400).json({ error: 'sessionId is required' });
        }

        // Fetch full session data with responses
        const { data: responses, error: responsesError } = await supabase
            .from('responses')
            .select(`
                *,
                questions (
                    id,
                    question_text,
                    question_type,
                    difficulty,
                    expected_keywords,
                    category
                )
            `)
            .eq('session_id', sessionId)
            .order('created_at', { ascending: true });

        if (responsesError || !responses) {
            return res.status(500).json({ error: 'Failed to fetch session data' });
        }

        // Build question data array
        const questionData = responses.map((r: any) => ({
            questionId: r.question_id,
            questionText: r.questions?.question_text || '',
            transcript: r.response_text,
            contentScore: r.content_score,
            fluencyScore: r.fluency_score,
            semanticScore: r.semantic_score,
            totalScore: r.total_score,
            expectedKeywords: r.questions?.expected_keywords || [],
            matchedKeywords: r.keyword_hits || [],
            missingKeywords: (r.questions?.expected_keywords || []).filter(
                (kw: string) => !(r.keyword_hits || []).includes(kw)
            ),
        }));

        // Calculate overall score
        const completedResponses = responses.filter((r: any) => r.total_score !== null);
        const overallScore = completedResponses.length > 0
            ? Math.round(
                completedResponses.reduce((sum: number, r: any) => sum + (r.total_score || 0), 0) /
                completedResponses.length
            )
            : 0;

        // Generate report
        const report = generateSessionReport(questionData, overallScore, engagementData);

        // Update session status
        await supabase
            .from('interview_sessions')
            .update({
                overall_score: overallScore,
                status: 'completed',
                completed_at: new Date().toISOString(),
            })
            .eq('id', sessionId);

        // Update candidate status if it belongs to a recruiter interview
        await supabase
            .from('interview_candidates')
            .update({
                status: 'completed',
                completed_at: new Date().toISOString(),
            })
            .eq('session_id', sessionId);

        return res.json(report);
    } catch (error: any) {
        console.error('Generate feedback error:', error);
        return res.status(500).json({ error: 'Failed to generate feedback' });
    }
});

// ============================================================
// GET /api/mock/:id/results
// Get full session results with per-question breakdown
// ============================================================
mockRouter.get('/:id/results', async (req: Request, res: Response) => {
    try {
        const sessionId = req.params.id;
        const candidateId = req.query.candidateId as string;

        // 1. Get session info
        const { data: session, error: sessionError } = await supabase
            .from('interview_sessions')
            .select('*')
            .eq('id', sessionId)
            .single();

        if (sessionError || !session) {
            return res.status(404).json({ error: 'Session not found' });
        }

        // Validate ownership if candidateId provided
        if (candidateId && session.candidate_id !== candidateId) {
            return res.status(403).json({ error: 'Access denied' });
        }

        // 2. Get all responses with question data
        const { data: responses, error: responsesError } = await supabase
            .from('responses')
            .select(`
        *,
        questions (
          id,
          question_text,
          question_type,
          difficulty,
          expected_keywords,
          category
        )
      `)
            .eq('session_id', sessionId)
            .order('created_at', { ascending: true });

        if (responsesError) {
            return res.status(500).json({ error: 'Failed to fetch responses' });
        }

        // 3. Calculate overall scores
        const completedResponses = (responses || []).filter((r: any) => r.total_score !== null);
        const overallScore = completedResponses.length > 0
            ? Math.round(
                completedResponses.reduce((sum: number, r: any) => sum + (r.total_score || 0), 0) /
                completedResponses.length
            )
            : null;

        const avgContentScore = completedResponses.length > 0
            ? Math.round(
                completedResponses.reduce((sum: number, r: any) => sum + (r.content_score || 0), 0) /
                completedResponses.length
            )
            : null;

        const avgFluencyScore = completedResponses.length > 0
            ? Math.round(
                completedResponses.reduce((sum: number, r: any) => sum + (r.fluency_score || 0), 0) /
                completedResponses.length
            )
            : null;

        const avgSemanticScore = completedResponses.length > 0
            ? Math.round(
                completedResponses.reduce((sum: number, r: any) => sum + (r.semantic_score || 0), 0) /
                completedResponses.length
            )
            : null;

        // 4. Update session with overall score
        if (overallScore !== null) {
            await supabase
                .from('interview_sessions')
                .update({
                    overall_score: overallScore,
                    status: 'completed',
                    completed_at: new Date().toISOString(),
                })
                .eq('id', sessionId);
        }

        return res.json({
            session: {
                id: session.id,
                title: session.title,
                jobRole: session.job_role,
                difficulty: session.difficulty,
                sessionType: session.session_type,
                status: session.status,
                startedAt: session.started_at,
                completedAt: session.completed_at,
            },
            overallScore,
            averageScores: {
                content: avgContentScore,
                fluency: avgFluencyScore,
                semantic: avgSemanticScore,
            },
            totalQuestions: (responses || []).length,
            completedQuestions: completedResponses.length,
            questions: (responses || []).map((r: any) => ({
                questionId: r.question_id,
                questionText: r.questions?.question_text,
                questionType: r.questions?.question_type,
                difficulty: r.questions?.difficulty,
                transcript: r.response_text,
                videoUrl: r.video_url,
                scores: {
                    content: r.content_score,
                    fluency: r.fluency_score,
                    semantic: r.semantic_score,
                    total: r.total_score,
                },
                keywords: {
                    expected: r.questions?.expected_keywords || [],
                    matched: r.keyword_hits || [],
                },
            })),
        });
    } catch (error: any) {
        console.error('Results error:', error);
        return res.status(500).json({ error: 'Internal server error' });
    }
});

// ============================================================
// POST /api/mock/recruiter-start
// Create an interview session from a recruiter interview definition
// ============================================================
mockRouter.post('/recruiter-start', async (req: Request, res: Response) => {
    try {
        const { interviewId, candidateId } = req.body;

        if (!interviewId || !candidateId) {
            return res.status(400).json({ error: 'interviewId and candidateId are required' });
        }

        // 1. Get recruiter interview details
        const { data: recInterview, error: recError } = await supabase
            .from('recruiter_interviews')
            .select('*')
            .eq('id', interviewId)
            .single();

        if (recError || !recInterview) {
            return res.status(404).json({ error: 'Recruiter interview not found' });
        }

        // 2. Check if candidate is invited
        const { data: candidateLink, error: candError } = await supabase
            .from('interview_candidates')
            .select('*')
            .eq('interview_id', interviewId)
            .eq('candidate_id', candidateId)
            .single();

        if (candError || !candidateLink) {
            return res.status(403).json({ error: 'You are not invited to this interview' });
        }

        if (candidateLink.status === 'completed' || candidateLink.status === 'approved' || candidateLink.status === 'rejected') {
            return res.status(400).json({ error: 'You have already completed this interview' });
        }

        // Check if candidate already has an active session for this interview
        if (candidateLink.session_id) {
            return res.json({ existingSessionId: candidateLink.session_id });
        }

        console.log(`🎯 Starting recruiter interview for candidate ${candidateId}, interview ${interviewId}`);

        // 3. Create interview session
        const { data: session, error: sessionError } = await supabase
            .from('interview_sessions')
            .insert({
                title: recInterview.title,
                candidate_id: candidateId,
                job_role: recInterview.job_role,
                difficulty: recInterview.difficulty,
                session_type: 'recruiter',
                status: 'in_progress',
                started_at: new Date().toISOString(),
            })
            .select()
            .single();

        if (sessionError) throw sessionError;

        // 4. Update candidate link with session ID and status
        await supabase
            .from('interview_candidates')
            .update({
                session_id: session.id,
                status: 'in_progress'
            })
            .eq('id', candidateLink.id);

        // 5. Gather questions based on mode
        let selectedQuestions: any[] = [];
        const questionMode = recInterview.question_mode;
        const totalCount = recInterview.question_count;

        // Fetch preset questions if mode is static or combined
        let presetQuestions: any[] = [];
        if (questionMode === 'preset' || questionMode === 'combined') {
            const { data: presetData } = await supabase
                .from('interview_preset_questions')
                .select(`
                    question_order,
                    questions (*)
                `)
                .eq('interview_id', interviewId)
                .order('question_order', { ascending: true });
            
            if (presetData) {
                presetQuestions = presetData.map(p => p.questions).filter(q => q !== null);
            }
        }

        if (questionMode === 'preset') {
            selectedQuestions = presetQuestions.slice(0, totalCount);
        } else if (questionMode === 'ai') {
            const aiQuestions = await generateRoleQuestions(recInterview.job_role, recInterview.difficulty, totalCount);
            selectedQuestions = await insertGeneratedQuestions(aiQuestions, recInterview.job_role);
        } else if (questionMode === 'combined') {
            const presetCount = presetQuestions.length;
            const remainingCount = Math.max(0, totalCount - presetCount);
            
            selectedQuestions = [...presetQuestions];
            
            if (remainingCount > 0) {
                const aiQuestions = await generateRoleQuestions(recInterview.job_role, recInterview.difficulty, remainingCount);
                const generatedQs = await insertGeneratedQuestions(aiQuestions, recInterview.job_role);
                selectedQuestions = [...selectedQuestions, ...generatedQs];
            }
            
            selectedQuestions = selectedQuestions.slice(0, totalCount);
        }

        // 6. Link questions to session + create response placeholders
        const sessionQuestions = selectedQuestions.map((q, index) => ({
            session_id: session.id,
            question_id: q.id,
            question_order: index,
        }));

        if (sessionQuestions.length > 0) {
            await supabase.from('session_questions').insert(sessionQuestions);
        }

        const responsePlaceholders = selectedQuestions.map((q: any) => ({
            session_id: session.id,
            question_id: q.id,
            candidate_id: candidateId,
        }));

        if (responsePlaceholders.length > 0) {
            await supabase.from('responses').insert(responsePlaceholders);
        }

        return res.json({
            sessionId: session.id,
            totalQuestions: selectedQuestions.length,
            currentDifficulty: recInterview.difficulty,
            isAdaptive: recInterview.difficulty === 'adaptive',
            questionMode: questionMode,
            firstQuestion: selectedQuestions.length > 0 ? {
                id: selectedQuestions[0].id,
                questionText: selectedQuestions[0].question_text,
                questionType: selectedQuestions[0].question_type,
                difficulty: selectedQuestions[0].difficulty,
                expectedKeywords: selectedQuestions[0].expected_keywords || [],
            } : null,
        });

    } catch (error: any) {
        console.error('Recruiter Start API error:', error);
        return res.status(500).json({ error: 'Failed to start recruiter interview', details: error?.message });
    }
});

