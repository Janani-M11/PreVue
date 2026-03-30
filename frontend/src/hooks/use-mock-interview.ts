import { useState, useRef, useCallback } from 'react';

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:3001';

// ============================================================
// Types
// ============================================================

export interface MockQuestion {
    id: string;
    questionText: string;
    questionType: string;
    difficulty: string;
    expectedKeywords: string[];
}

export interface EvaluationResult {
    transcript: string;
    scores: {
        contentScore: number;
        fluencyScore: number;
        semanticScore: number;
        totalScore: number;
        keywordCoverage: number;
    };
    keywords: {
        expected: string[];
        matched: string[];
        missing: string[];
    };
    fluencyDetails: {
        wordsPerMinute: number;
        fillerWordCount: number;
        totalWords: number;
    };
}

export interface QuestionResult extends EvaluationResult {
    questionId: string;
    questionText: string;
    videoUrl: string | null;
}

export interface EngagementData {
    tabSwitchCount: number;
    blurCount: number;
    totalAwaySeconds: number;
    cameraAbsenceCount: number;
    engagementScore: number;
}

export type InterviewPhase =
    | 'setup'
    | 'ready'
    | 'recording'
    | 'uploading'
    | 'evaluating'
    | 'feedback'
    | 'complete';

// ============================================================
// Hook
// ============================================================

export function useMockInterview() {
    const [phase, setPhase] = useState<InterviewPhase>('setup');
    const [sessionId, setSessionId] = useState<string | null>(null);
    const [isAdaptive, setIsAdaptive] = useState(false);
    const [currentQuestion, setCurrentQuestion] = useState<MockQuestion | null>(null);
    const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
    const [totalQuestions, setTotalQuestions] = useState(0);
    const [currentDifficulty, setCurrentDifficulty] = useState('medium');
    const [questionResults, setQuestionResults] = useState<QuestionResult[]>([]);
    const [currentEvaluation, setCurrentEvaluation] = useState<EvaluationResult | null>(null);
    const [currentVideoUrl, setCurrentVideoUrl] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [sessionType, setSessionType] = useState<'mock' | 'recruiter'>('mock');
    const [isLoading, setIsLoading] = useState(false);
    const [engagementData, setEngagementData] = useState<EngagementData>({
        tabSwitchCount: 0,
        blurCount: 0,
        totalAwaySeconds: 0,
        cameraAbsenceCount: 0,
        engagementScore: 100,
    });

    const candidateIdRef = useRef<string>('');

    // ── Update engagement data ──
    const updateEngagement = useCallback((data: Partial<EngagementData>) => {
        setEngagementData(prev => {
            const updated = { ...prev, ...data };
            // Calculate engagement score
            updated.engagementScore = Math.max(0, Math.min(100,
                100
                - (updated.tabSwitchCount * 5)
                - (updated.blurCount * 3)
                - (updated.cameraAbsenceCount * 5)
                - (updated.totalAwaySeconds * 2)
            ));
            return updated;
        });
    }, []);

    // ── Start interview ──
    const startInterview = useCallback(async (
        candidateId: string,
        roleSelected: string,
        difficulty: string,
        questionMode: 'static' | 'dynamic' | 'mixed' = 'dynamic'
    ) => {
        try {
            setIsLoading(true);
            setError(null);
            candidateIdRef.current = candidateId;

            const res = await fetch(`${BACKEND_URL}/api/mock/start`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    candidateId,
                    roleSelected,
                    difficulty,
                    questionCount: 5,
                    questionMode,
                }),
            });

            const data = await res.json();
            if (!res.ok) throw new Error(data.details || data.error || 'Failed to start interview');

            setSessionId(data.sessionId);
            setSessionType('mock');
            setTotalQuestions(data.totalQuestions);
            setIsAdaptive(data.isAdaptive);
            setCurrentDifficulty(data.currentDifficulty);
            setCurrentQuestionIndex(0);

            if (data.firstQuestion) {
                setCurrentQuestion(data.firstQuestion);
                setPhase('ready');
            }
        } catch (err: any) {
            setError(err.message);
            console.error('Start interview error:', err);
        } finally {
            setIsLoading(false);
        }
    }, []);

    // ── Start recruiter-assigned interview ──
    const startRecruiterInterview = useCallback(async (
        interviewId: string,
        candidateId: string
    ) => {
        try {
            setIsLoading(true);
            setError(null);
            candidateIdRef.current = candidateId;

            const res = await fetch(`${BACKEND_URL}/api/mock/recruiter-start`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ interviewId, candidateId }),
            });

            const data = await res.json();
            if (!res.ok) throw new Error(data.details || data.error || 'Failed to start recruiter interview');

            if (data.existingSessionId) {
                // Already started, load the session instead
                await loadSession(data.existingSessionId, candidateId);
                return;
            }

            setSessionId(data.sessionId);
            setSessionType('recruiter');
            setTotalQuestions(data.totalQuestions);
            setIsAdaptive(data.isAdaptive);
            setCurrentDifficulty(data.currentDifficulty);
            setCurrentQuestionIndex(0);

            if (data.firstQuestion) {
                setCurrentQuestion(data.firstQuestion);
                setPhase('ready');
            }
        } catch (err: any) {
            setError(err.message);
            console.error('Start recruiter interview error:', err);
        } finally {
            setIsLoading(false);
        }
    }, []);

    // ── Load existing session (used by resume-based interviews) ──
    const loadSession = useCallback(async (existingSessionId: string, candidateId: string) => {
        try {
            setIsLoading(true);
            setError(null);
            candidateIdRef.current = candidateId;
            setSessionId(existingSessionId);

            // Fetch session info + first question directly
            const { supabase } = await import('@/integrations/supabase/client');
            const [sessionRes, questionsRes] = await Promise.all([
                supabase.from('interview_sessions').select('*').eq('id', existingSessionId).single(),
                supabase.from('session_questions')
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
                    .eq('session_id', existingSessionId)
                    .order('question_order', { ascending: true })
            ]);

            if (sessionRes.error) throw new Error('Session not found');
            if (questionsRes.error) throw new Error('Failed to load session questions');

            const isAdaptiveSession = sessionRes.data.difficulty === 'adaptive';
            setSessionType((sessionRes.data.session_type as 'mock' | 'recruiter') || 'mock');
            setIsAdaptive(isAdaptiveSession);
            setCurrentDifficulty(sessionRes.data.difficulty);
            setTotalQuestions(questionsRes.data?.length || 5);
            setCurrentQuestionIndex(0);

            // Get the first question directly (no +1 offset issue)
            const firstQ = (questionsRes.data?.[0] as any)?.questions;
            if (firstQ) {
                setCurrentQuestion({
                    id: firstQ.id,
                    questionText: firstQ.question_text,
                    questionType: firstQ.question_type,
                    difficulty: firstQ.difficulty,
                    expectedKeywords: firstQ.expected_keywords || [],
                });
                setPhase('ready');
            } else {
                throw new Error('No questions found for this session');
            }
        } catch (err: any) {
            setError(err.message);
            console.error('Load session error:', err);
        } finally {
            setIsLoading(false);
        }
    }, []);

    // ── Upload video to Supabase Storage & evaluate ──
    const submitRecording = useCallback(async (
        videoBlob: Blob,
        audioBlob: Blob,
        durationSeconds: number,
        transcript: string
    ) => {
        if (!sessionId || !currentQuestion) return;

        try {
            setPhase('uploading');
            setError(null);

            // 1. Upload video to Supabase Storage (non-blocking)
            let videoUrl: string | null = null;
            try {
                const { supabase } = await import('@/integrations/supabase/client');
                const fileName = `${candidateIdRef.current}/${sessionId}/${currentQuestion.id}.webm`;

                const { error: uploadError } = await supabase.storage
                    .from('mockrecordings')
                    .upload(fileName, videoBlob, {
                        contentType: 'video/webm',
                        upsert: true,
                    });

                if (!uploadError) {
                    const { data: urlData } = await supabase.storage
                        .from('mockrecordings')
                        .createSignedUrl(fileName, 60 * 60 * 24 * 7); // 7 day signed URL
                    videoUrl = urlData?.signedUrl || null;
                } else {
                    console.warn('Video upload failed, continuing without video URL:', uploadError.message);
                }
            } catch (uploadErr: any) {
                console.warn('Video upload failed (non-blocking):', uploadErr.message);
            }

            setCurrentVideoUrl(videoUrl);
            setPhase('evaluating');

            // 2. Send transcript + metadata to backend for evaluation (FREE — no audio upload needed)
            const res = await fetch(`${BACKEND_URL}/api/mock/evaluate`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    sessionId,
                    questionId: currentQuestion.id,
                    candidateId: candidateIdRef.current,
                    videoUrl: videoUrl || '',
                    durationSeconds: Math.round(durationSeconds),
                    transcript,
                }),
            });

            const evaluation = await res.json();
            if (!res.ok) throw new Error(evaluation.error || 'Evaluation failed');

            setCurrentEvaluation(evaluation);

            // Store result for this question
            const result: QuestionResult = {
                ...evaluation,
                questionId: currentQuestion.id,
                questionText: currentQuestion.questionText,
                videoUrl,
            };
            setQuestionResults(prev => [...prev, result]);

            setPhase('feedback');
        } catch (err: any) {
            setError(err.message);
            setPhase('feedback');
            console.error('Submit recording error:', err);
        }
    }, [sessionId, currentQuestion]);

    // ── Next question ──
    const nextQuestion = useCallback(async () => {
        if (!sessionId) return;

        try {
            setIsLoading(true);
            setError(null);
            setCurrentEvaluation(null);
            setCurrentVideoUrl(null);

            const lastScore = currentEvaluation?.scores?.totalScore;

            const res = await fetch(`${BACKEND_URL}/api/mock/question`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    sessionId,
                    currentQuestionIndex,
                    lastScore,
                    isAdaptive,
                }),
            });

            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Failed to fetch next question');

            if (data.complete) {
                setPhase('complete');
                return;
            }

            setCurrentQuestion(data.question);
            setCurrentQuestionIndex(data.nextIndex);
            if (data.adjustedDifficulty) {
                setCurrentDifficulty(data.adjustedDifficulty);
            }
            setPhase('ready');
        } catch (err: any) {
            setError(err.message);
            console.error('Next question error:', err);
        } finally {
            setIsLoading(false);
        }
    }, [sessionId, currentQuestionIndex, isAdaptive, currentEvaluation]);

    // ── Complete interview ──
    const completeInterview = useCallback(() => {
        setPhase('complete');
    }, []);

    // ── Progress ──
    const progress = totalQuestions > 0
        ? ((currentQuestionIndex) / totalQuestions) * 100
        : 0;

    return {
        // State
        sessionType,
        phase,
        sessionId,
        currentQuestion,
        currentQuestionIndex,
        totalQuestions,
        currentDifficulty,
        isAdaptive,
        questionResults,
        currentEvaluation,
        currentVideoUrl,
        error,
        isLoading,
        progress,
        engagementData,

        // Actions
        startInterview,
        startRecruiterInterview,
        loadSession,
        submitRecording,
        nextQuestion,
        completeInterview,
        setPhase,
        updateEngagement,
    };
}
