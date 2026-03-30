import { useEffect, useState } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
    ArrowLeft,
    Trophy,
    CheckCircle,
    XCircle,
    ChevronDown,
    ChevronUp,
    Play,
    Lightbulb,
    Download,
    Loader2,
    AlertTriangle,
    BookOpen,
    Target,
    TrendingUp,
    Shield,
    Eye,
} from 'lucide-react';
import RadarChart from '@/components/interview/RadarChart';

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:3001';

interface SessionResults {
    session: {
        id: string;
        title: string;
        jobRole: string;
        difficulty: string;
        sessionType: string;
        status: string;
        startedAt: string;
        completedAt: string;
    };
    overallScore: number | null;
    averageScores: {
        content: number | null;
        fluency: number | null;
        semantic: number | null;
    };
    totalQuestions: number;
    completedQuestions: number;
    questions: Array<{
        questionId: string;
        questionText: string;
        questionType: string;
        difficulty: string;
        transcript: string;
        videoUrl: string;
        scores: {
            content: number;
            fluency: number;
            semantic: number;
            total: number;
        };
        keywords: {
            expected: string[];
            matched: string[];
        };
    }>;
}

interface FeedbackReport {
    overallRating: string;
    overallSummary: string;
    strengths: string[];
    weaknesses: string[];
    recommendations: string[];
    questionFeedback: Array<{
        questionId: string;
        questionText: string;
        overallRating: string;
        feedbackParagraph: string;
        strengths: string[];
        improvements: string[];
        modelAnswer: string;
    }>;
}

const InterviewResults = () => {
    const { sessionId } = useParams<{ sessionId: string }>();
    const navigate = useNavigate();
    const location = useLocation();
    const [results, setResults] = useState<SessionResults | null>(null);
    const [feedback, setFeedback] = useState<FeedbackReport | null>(null);
    const [loading, setLoading] = useState(true);
    const [feedbackLoading, setFeedbackLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [expandedQuestions, setExpandedQuestions] = useState<Set<number>>(new Set());
    const [isPrinting, setIsPrinting] = useState(false);

    // Get engagement data from navigation state
    const engagementData = (location.state as any)?.engagementData;

    useEffect(() => {
        if (!sessionId) return;

        const fetchResults = async () => {
            try {
                const res = await fetch(`${BACKEND_URL}/api/mock/${sessionId}/results`);
                const data = await res.json();
                if (!res.ok) throw new Error(data.error || 'Failed to fetch results');
                setResults(data);
            } catch (err: any) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        };

        fetchResults();
    }, [sessionId]);

    // Auto-generate feedback when results load
    useEffect(() => {
        if (results && !feedback && sessionId) {
            generateFeedback();
        }
    }, [results, sessionId]);

    const generateFeedback = async () => {
        if (!sessionId || feedbackLoading) return;
        setFeedbackLoading(true);
        try {
            const res = await fetch(`${BACKEND_URL}/api/mock/generate-feedback`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    sessionId,
                    engagementData: engagementData ? {
                        tabSwitchCount: engagementData.tabSwitchCount || 0,
                        blurCount: engagementData.blurCount || 0,
                        cameraAbsenceCount: engagementData.cameraAbsenceCount || 0,
                    } : undefined,
                }),
            });
            const data = await res.json();
            if (res.ok) setFeedback(data);
        } catch (err) {
            console.error('Feedback generation error:', err);
        } finally {
            setFeedbackLoading(false);
        }
    };

    const handleDownloadPDF = () => {
        // Expand all questions before printing
        const allIndices = new Set(results!.questions.map((_, i) => i));
        setExpandedQuestions(allIndices);
        setIsPrinting(true);
        // Wait for DOM to update then print
        setTimeout(() => {
            window.print();
            setIsPrinting(false);
        }, 300);
    };

    const getScoreColor = (score: number) => {
        if (score >= 75) return 'text-emerald-600';
        if (score >= 50) return 'text-amber-600';
        return 'text-rose-600';
    };

    const getScoreLabel = (score: number) => {
        if (score >= 90) return 'Excellent';
        if (score >= 75) return 'Good';
        if (score >= 50) return 'Average';
        return 'Needs Improvement';
    };

    const getRatingColor = (rating: string) => {
        if (rating.includes('Excellent')) return 'bg-emerald-500/10 text-emerald-600';
        if (rating.includes('Good')) return 'bg-blue-500/10 text-blue-600';
        if (rating.includes('Average')) return 'bg-amber-500/10 text-amber-600';
        return 'bg-rose-500/10 text-rose-600';
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-background">
                <div className="container mx-auto px-4 py-8 max-w-4xl">
                    <Skeleton className="h-8 w-64 mb-6" />
                    <Skeleton className="h-80 w-full rounded-2xl mb-6" />
                    <Skeleton className="h-40 w-full rounded-2xl" />
                </div>
            </div>
        );
    }

    if (error || !results) {
        return (
            <div className="min-h-screen bg-background flex items-center justify-center">
                <Card className="max-w-md">
                    <CardContent className="p-8 text-center">
                        <p className="text-destructive font-medium mb-4">{error || 'Results not found'}</p>
                        <Button onClick={() => navigate('/dashboard/candidate')}>Back to Dashboard</Button>
                    </CardContent>
                </Card>
            </div>
        );
    }

    const radarData = [
        { label: 'Content', value: results.averageScores.content || 0 },
        { label: 'Fluency', value: results.averageScores.fluency || 0 },
        { label: 'Relevance', value: results.averageScores.semantic || 0 },
    ];

    const isRecruiterSession = results.session.sessionType === 'recruiter';

    return (
        <div className="min-h-screen bg-background print:bg-white">
            {/* Print-only header */}
            <div className="hidden print:block p-8 border-b-2 border-indigo">
                <div className="flex items-center gap-3 mb-4">
                    <div className="w-10 h-10 bg-indigo rounded-lg flex items-center justify-center">
                        <span className="text-white font-bold text-lg">P</span>
                    </div>
                    <span className="text-2xl font-bold">PreVue AI Interviews</span>
                </div>
                <h1 className="text-xl font-semibold">Interview Performance Report</h1>
                <p className="text-sm text-gray-500 mt-1">
                    {results.session.title} · {new Date(results.session.startedAt).toLocaleDateString()}
                </p>
            </div>

            {/* Header */}
            <header className="sticky top-0 z-40 h-16 flex items-center justify-between px-4 sm:px-6 border-b border-border bg-background/80 backdrop-blur-lg print:hidden">
                <Button variant="ghost" onClick={() => navigate('/dashboard/candidate')}>
                    <ArrowLeft className="w-4 h-4 mr-2" />
                    Back to Dashboard
                </Button>
                <div className="flex items-center gap-2">
                    {!isRecruiterSession && (
                        <Button variant="outline" size="sm" onClick={handleDownloadPDF}>
                            <Download className="w-4 h-4 mr-2" />
                            Download PDF
                        </Button>
                    )}
                    <Badge variant="secondary" className="bg-indigo/10 text-indigo border-none font-bold capitalize">
                        {results.session.difficulty} Mode
                    </Badge>
                </div>
            </header>

            <main className="container mx-auto px-4 py-8 max-w-4xl space-y-8">
                {/* Overall Score Hero */}
                <Card className="border-indigo/10 bg-gradient-to-br from-indigo/5 via-background to-accent/5 backdrop-blur-md overflow-hidden print:border print:border-gray-200">
                    <CardContent className="p-8">
                        <div className="text-center mb-8">
                            <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-indigo/10 mb-4 print:bg-gray-100">
                                {isRecruiterSession ? (
                                    <CheckCircle className="w-10 h-10 text-indigo" />
                                ) : (
                                    <Trophy className="w-10 h-10 text-indigo" />
                                )}
                            </div>
                            <h1 className="text-3xl font-bold text-foreground mb-2">
                                {isRecruiterSession ? 'Interview Submitted!' : 'Interview Complete!'}
                            </h1>
                            <p className="text-muted-foreground">
                                {results.session.title} · {results.completedQuestions}/{results.totalQuestions} questions answered
                            </p>
                        </div>

                        {!isRecruiterSession ? (
                            <>
                                <div className="flex flex-col md:flex-row items-center justify-center gap-8">
                                    <div className="text-center">
                                        <div className={`text-7xl font-bold ${getScoreColor(results.overallScore || 0)}`}>
                                            {results.overallScore || 0}%
                                        </div>
                                        <p className="text-lg text-muted-foreground mt-2 font-medium">
                                            {getScoreLabel(results.overallScore || 0)}
                                        </p>
                                    </div>

                                    <div className="w-[280px] print:hidden">
                                        <RadarChart data={radarData} size={280} />
                                    </div>
                                </div>

                                {/* Score breakdown */}
                                <div className="grid grid-cols-3 gap-4 mt-8 max-w-lg mx-auto">
                                    <div className="text-center p-4 rounded-xl bg-background/60 border border-indigo/10">
                                        <p className="text-2xl font-bold text-foreground">{results.averageScores.content || 0}%</p>
                                        <p className="text-xs text-muted-foreground mt-1">Content</p>
                                    </div>
                                    <div className="text-center p-4 rounded-xl bg-background/60 border border-indigo/10">
                                        <p className="text-2xl font-bold text-foreground">{results.averageScores.fluency || 0}%</p>
                                        <p className="text-xs text-muted-foreground mt-1">Fluency</p>
                                    </div>
                                    <div className="text-center p-4 rounded-xl bg-background/60 border border-indigo/10">
                                        <p className="text-2xl font-bold text-foreground">{results.averageScores.semantic || 0}%</p>
                                        <p className="text-xs text-muted-foreground mt-1">Relevance</p>
                                    </div>
                                </div>
                            </>
                        ) : (
                            <div className="max-w-md mx-auto text-center p-6 bg-indigo/5 rounded-2xl border border-indigo/10 space-y-4">
                                <p className="text-indigo/80 font-medium">
                                    Your interview has been successfully submitted to the recruiter.
                                </p>
                                <p className="text-sm text-muted-foreground leading-relaxed">
                                    The recruitment team will review your performance and contact you regarding the next steps in the hiring process. Thank you for your time and effort!
                                </p>
                            </div>
                        )}
                    </CardContent>
                </Card>

                {/* Engagement Score - Only for mock or print/admin contexts */}
                {!isRecruiterSession && engagementData && (
                    <Card className="border-indigo/10 bg-background/40 backdrop-blur-md">
                        <CardContent className="p-6">
                            <div className="flex items-center gap-3 mb-4">
                                <Shield className="w-5 h-5 text-indigo" />
                                <h3 className="font-semibold text-foreground">Engagement & Proctoring</h3>
                            </div>
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                                <div className="text-center p-3 rounded-xl bg-secondary/30">
                                    <p className={`text-2xl font-bold ${engagementData.engagementScore >= 80 ? 'text-emerald-600' : engagementData.engagementScore >= 50 ? 'text-amber-600' : 'text-rose-600'}`}>
                                        {engagementData.engagementScore}%
                                    </p>
                                    <p className="text-xs text-muted-foreground mt-1">Engagement</p>
                                </div>
                                <div className="text-center p-3 rounded-xl bg-secondary/30">
                                    <p className={`text-2xl font-bold ${engagementData.tabSwitchCount === 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                                        {engagementData.tabSwitchCount}
                                    </p>
                                    <p className="text-xs text-muted-foreground mt-1">Tab Switches</p>
                                </div>
                                <div className="text-center p-3 rounded-xl bg-secondary/30">
                                    <p className="text-2xl font-bold text-foreground">{engagementData.blurCount}</p>
                                    <p className="text-xs text-muted-foreground mt-1">Focus Losses</p>
                                </div>
                                <div className="text-center p-3 rounded-xl bg-secondary/30">
                                    <p className="text-2xl font-bold text-foreground">{engagementData.cameraAbsenceCount}</p>
                                    <p className="text-xs text-muted-foreground mt-1">Camera Alerts</p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                )}

                {/* AI Feedback Summary - Only for mock */}
                {!isRecruiterSession && (
                    feedbackLoading ? (
                        <Card className="border-indigo/10 bg-background/40 backdrop-blur-md">
                            <CardContent className="p-8 text-center">
                                <Loader2 className="w-8 h-8 animate-spin text-indigo mx-auto mb-3" />
                                <p className="text-muted-foreground">Generating AI Feedback Report...</p>
                            </CardContent>
                        </Card>
                    ) : feedback ? (
                        <Card className="border-indigo/10 bg-background/40 backdrop-blur-md">
                            <CardContent className="p-8">
                                <div className="flex items-center gap-3 mb-6">
                                    <div className="w-10 h-10 rounded-xl bg-indigo/10 flex items-center justify-center">
                                        <Lightbulb className="w-5 h-5 text-indigo" />
                                    </div>
                                    <div>
                                        <h2 className="text-xl font-bold text-foreground">AI Feedback Report</h2>
                                        <Badge className={`mt-1 border-none text-xs ${getRatingColor(feedback.overallRating)}`}>
                                            {feedback.overallRating}
                                        </Badge>
                                    </div>
                                </div>

                                {/* Summary */}
                                <p className="text-sm text-muted-foreground leading-relaxed mb-6 bg-secondary/30 rounded-xl p-4">
                                    {feedback.overallSummary}
                                </p>

                                <div className="grid md:grid-cols-3 gap-4">
                                    {/* Strengths */}
                                    <div className="p-4 rounded-xl bg-emerald-500/5 border border-emerald-500/10">
                                        <h4 className="text-sm font-semibold text-emerald-700 dark:text-emerald-400 mb-3 flex items-center gap-2">
                                            <TrendingUp className="w-4 h-4" />
                                            Strengths
                                        </h4>
                                        <ul className="space-y-2">
                                            {feedback.strengths.map((s, i) => (
                                                <li key={i} className="text-xs text-muted-foreground flex items-start gap-2">
                                                    <CheckCircle className="w-3 h-3 text-emerald-500 shrink-0 mt-0.5" />
                                                    {s}
                                                </li>
                                            ))}
                                        </ul>
                                    </div>

                                    {/* Weaknesses */}
                                    <div className="p-4 rounded-xl bg-rose-500/5 border border-rose-500/10">
                                        <h4 className="text-sm font-semibold text-rose-700 dark:text-rose-400 mb-3 flex items-center gap-2">
                                            <AlertTriangle className="w-4 h-4" />
                                            Areas to Improve
                                        </h4>
                                        <ul className="space-y-2">
                                            {feedback.weaknesses.map((w, i) => (
                                                <li key={i} className="text-xs text-muted-foreground flex items-start gap-2">
                                                    <XCircle className="w-3 h-3 text-rose-500 shrink-0 mt-0.5" />
                                                    {w}
                                                </li>
                                            ))}
                                        </ul>
                                    </div>

                                    {/* Recommendations */}
                                    <div className="p-4 rounded-xl bg-blue-500/5 border border-blue-500/10">
                                        <h4 className="text-sm font-semibold text-blue-700 dark:text-blue-400 mb-3 flex items-center gap-2">
                                            <Target className="w-4 h-4" />
                                            Recommendations
                                        </h4>
                                        <ul className="space-y-2">
                                            {feedback.recommendations.map((r, i) => (
                                                <li key={i} className="text-xs text-muted-foreground flex items-start gap-2">
                                                    <Lightbulb className="w-3 h-3 text-blue-500 shrink-0 mt-0.5" />
                                                    {r}
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    ) : null
                )}

                {/* Per-Question Breakdown - Only for mock */}
                {!isRecruiterSession && (
                    <div>
                        <h2 className="text-2xl font-bold text-foreground mb-4">Question-by-Question Breakdown</h2>
                        <div className="space-y-4">
                            {results.questions.map((q, index) => {
                                const qFeedback = feedback?.questionFeedback?.find(f => f.questionId === q.questionId);
                                return (
                                    <Card
                                        key={q.questionId}
                                        className="border-indigo/10 bg-background/40 backdrop-blur-md transition-all hover:border-indigo/20"
                                    >
                                        <CardContent className="p-0">
                                            {/* Question header */}
                                            <button
                                                className="w-full p-6 text-left flex items-center justify-between"
                                                onClick={() => {
                                                    setExpandedQuestions(prev => {
                                                        const next = new Set(prev);
                                                        if (next.has(index)) next.delete(index);
                                                        else next.add(index);
                                                        return next;
                                                    });
                                                }}
                                            >
                                                <div className="flex items-center gap-4">
                                                    <div className="w-10 h-10 rounded-xl bg-indigo/10 flex items-center justify-center text-indigo font-bold">
                                                        {index + 1}
                                                    </div>
                                                    <div>
                                                        <p className="font-medium text-foreground text-sm leading-snug line-clamp-1">
                                                            {q.questionText}
                                                        </p>
                                                        <div className="flex items-center gap-2 mt-1">
                                                            <Badge variant="secondary" className="text-[10px] capitalize">
                                                                {q.difficulty}
                                                            </Badge>
                                                            <Badge variant="secondary" className="text-[10px] capitalize">
                                                                {q.questionType}
                                                            </Badge>
                                                            {qFeedback && (
                                                                <Badge className={`text-[10px] border-none ${getRatingColor(qFeedback.overallRating)}`}>
                                                                    {qFeedback.overallRating}
                                                                </Badge>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                                <div className="flex items-center gap-3">
                                                    <span className={`text-xl font-bold ${getScoreColor(q.scores.total)}`}>
                                                        {q.scores.total ?? 0}%
                                                    </span>
                                                    {expandedQuestions.has(index) || isPrinting ? (
                                                        <ChevronUp className="w-5 h-5 text-muted-foreground" />
                                                    ) : (
                                                        <ChevronDown className="w-5 h-5 text-muted-foreground" />
                                                    )}
                                                </div>
                                            </button>

                                            {/* Expanded details */}
                                            {(expandedQuestions.has(index) || isPrinting) && (
                                                <div className="px-6 pb-6 space-y-4 border-t border-border pt-4">
                                                    {/* Score bars */}
                                                    <div className="grid grid-cols-3 gap-4">
                                                        <div>
                                                            <div className="flex justify-between text-xs mb-1">
                                                                <span className="text-muted-foreground">Content</span>
                                                                <span className="font-bold">{q.scores.content ?? 0}%</span>
                                                            </div>
                                                            <Progress value={q.scores.content ?? 0} className="h-1.5" />
                                                        </div>
                                                        <div>
                                                            <div className="flex justify-between text-xs mb-1">
                                                                <span className="text-muted-foreground">Fluency</span>
                                                                <span className="font-bold">{q.scores.fluency ?? 0}%</span>
                                                            </div>
                                                            <Progress value={q.scores.fluency ?? 0} className="h-1.5" />
                                                        </div>
                                                        <div>
                                                            <div className="flex justify-between text-xs mb-1">
                                                                <span className="text-muted-foreground">Relevance</span>
                                                                <span className="font-bold">{q.scores.semantic ?? 0}%</span>
                                                            </div>
                                                            <Progress value={q.scores.semantic ?? 0} className="h-1.5" />
                                                        </div>
                                                    </div>

                                                    {/* AI Feedback */}
                                                    {qFeedback && (
                                                        <div className="bg-indigo/5 rounded-xl p-4 space-y-3">
                                                            <h5 className="text-xs font-bold text-indigo flex items-center gap-2">
                                                                <Lightbulb className="w-3.5 h-3.5" />
                                                                AI Feedback
                                                            </h5>
                                                            <p className="text-sm text-muted-foreground leading-relaxed">
                                                                {qFeedback.feedbackParagraph}
                                                            </p>

                                                            {qFeedback.strengths.length > 0 && (
                                                                <div>
                                                                    <p className="text-[10px] font-bold text-emerald-600 uppercase mb-1">✓ Strengths</p>
                                                                    <div className="flex flex-wrap gap-1">
                                                                        {qFeedback.strengths.map((s, i) => (
                                                                            <Badge key={i} variant="secondary" className="text-[10px] bg-emerald-500/10 text-emerald-600 border-none">
                                                                                {s}
                                                                            </Badge>
                                                                        ))}
                                                                    </div>
                                                                </div>
                                                            )}

                                                            {qFeedback.improvements.length > 0 && (
                                                                <div>
                                                                    <p className="text-[10px] font-bold text-amber-600 uppercase mb-1">↗ Improve</p>
                                                                    <div className="flex flex-wrap gap-1">
                                                                        {qFeedback.improvements.map((imp, i) => (
                                                                            <Badge key={i} variant="secondary" className="text-[10px] bg-amber-500/10 text-amber-600 border-none">
                                                                                {imp}
                                                                            </Badge>
                                                                        ))}
                                                                    </div>
                                                                </div>
                                                            )}
                                                        </div>
                                                    )}

                                                    {/* Model Answer */}
                                                    {qFeedback && (
                                                        <div className="bg-blue-500/5 rounded-xl p-4">
                                                            <h5 className="text-xs font-bold text-blue-600 flex items-center gap-2 mb-2">
                                                                <BookOpen className="w-3.5 h-3.5" />
                                                                Model Answer Guide
                                                            </h5>
                                                            <p className="text-sm text-muted-foreground leading-relaxed">
                                                                {qFeedback.modelAnswer}
                                                            </p>
                                                        </div>
                                                    )}

                                                    {/* Transcript */}
                                                    {q.transcript && (
                                                        <div>
                                                            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">
                                                                <Eye className="w-3 h-3 inline mr-1" />
                                                                Your Transcript
                                                            </p>
                                                            <p className="text-sm text-muted-foreground bg-secondary/30 rounded-lg p-3 leading-relaxed">
                                                                {q.transcript}
                                                            </p>
                                                        </div>
                                                    )}

                                                    {/* Keywords */}
                                                    {q.keywords.expected.length > 0 && (
                                                        <div>
                                                            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">
                                                                Keywords
                                                            </p>
                                                            <div className="flex flex-wrap gap-1.5">
                                                                {q.keywords.expected.map((kw) => {
                                                                    const isMatched = q.keywords.matched.includes(kw);
                                                                    return (
                                                                        <Badge
                                                                            key={kw}
                                                                            variant="secondary"
                                                                            className={`text-[10px] ${isMatched
                                                                                ? 'bg-emerald-500/10 text-emerald-600'
                                                                                : 'bg-rose-500/10 text-rose-600'
                                                                                } border-none`}
                                                                        >
                                                                            {isMatched ? (
                                                                                <CheckCircle className="w-2.5 h-2.5 mr-1" />
                                                                            ) : (
                                                                                <XCircle className="w-2.5 h-2.5 mr-1" />
                                                                            )}
                                                                            {kw}
                                                                        </Badge>
                                                                    );
                                                                })}
                                                            </div>
                                                        </div>
                                                    )}

                                                    {/* Video */}
                                                    {q.videoUrl && (
                                                        <div className="print:hidden">
                                                            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">
                                                                <Play className="w-3 h-3 inline mr-1" />
                                                                Recording
                                                            </p>
                                                            <video
                                                                src={q.videoUrl}
                                                                controls
                                                                className="w-full rounded-xl border border-border"
                                                                style={{ maxHeight: '300px' }}
                                                            />
                                                        </div>
                                                    )}
                                                </div>
                                            )}
                                        </CardContent>
                                    </Card>
                                );
                            })}
                        </div>
                    </div>
                )}

                {/* Actions */}
                <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4 pb-8 print:hidden">
                    {!isRecruiterSession ? (
                        <>
                            <Button variant="outline" size="lg" onClick={handleDownloadPDF}>
                                <Download className="w-4 h-4 mr-2" />
                                Download as PDF
                            </Button>
                            <Button variant="hero" size="lg" onClick={() => navigate('/dashboard/candidate/interview')}>
                                <Play className="w-4 h-4 mr-2" />
                                Practice Again
                            </Button>
                        </>
                    ) : null}
                    <Button variant="outline" size="lg" onClick={() => navigate('/dashboard/candidate')}>
                        Back to Dashboard
                    </Button>
                </div>
            </main>

            {/* Print CSS — comprehensive fix for blank pages */}
            <style>{`
                @media print {
                    /* Base reset */
                    html, body {
                        background: white !important;
                        color: black !important;
                        margin: 0 !important;
                        padding: 0 !important;
                        -webkit-print-color-adjust: exact !important;
                        print-color-adjust: exact !important;
                    }

                    /* Remove fixed/sticky elements that cause blank pages */
                    header[class*="sticky"],
                    header[class*="fixed"],
                    .sticky, .fixed {
                        position: static !important;
                    }

                    /* Remove backdrop-blur and gradients that create empty layers */
                    * {
                        backdrop-filter: none !important;
                        -webkit-backdrop-filter: none !important;
                    }

                    [class*="backdrop-blur"],
                    [class*="bg-gradient"],
                    [class*="bg-background/"] {
                        background: white !important;
                        backdrop-filter: none !important;
                    }

                    /* Hide interactive elements */
                    .print\\:hidden,
                    video,
                    button:not([data-print]),
                    [class*="print:hidden"] {
                        display: none !important;
                    }

                    .print\\:block,
                    [class*="print:block"] {
                        display: block !important;
                    }

                    /* Force cards to have visible borders and white background */
                    [class*="Card"],
                    [class*="card"],
                    [class*="rounded-xl"],
                    [class*="rounded-2xl"] {
                        background: white !important;
                        border: 1px solid #e5e7eb !important;
                        box-shadow: none !important;
                        break-inside: avoid !important;
                        page-break-inside: avoid !important;
                    }

                    /* Auto-expand all question sections for print */
                    [class*="CardContent"] > div[class*="px-6"][class*="pb-6"] {
                        display: block !important;
                        max-height: none !important;
                        overflow: visible !important;
                    }

                    /* Prevent page breaks inside content blocks */
                    .space-y-4 > *,
                    .space-y-6 > *,
                    .space-y-8 > * {
                        break-inside: avoid !important;
                        page-break-inside: avoid !important;
                    }

                    /* Ensure text is readable */
                    [class*="text-muted"],
                    [class*="text-foreground"] {
                        color: #1a1a1a !important;
                    }

                    [class*="text-muted-foreground"] {
                        color: #666 !important;
                    }

                    /* Score colors */
                    .text-emerald-600 { color: #059669 !important; }
                    .text-amber-600 { color: #d97706 !important; }
                    .text-rose-600 { color: #e11d48 !important; }

                    /* Container sizing */
                    main {
                        max-width: 100% !important;
                        padding: 0.5cm !important;
                    }

                    /* Remove min-h-screen causing extra page */
                    .min-h-screen {
                        min-height: auto !important;
                    }

                    /* Badges should be visible */
                    [class*="Badge"],
                    [class*="badge"] {
                        border: 1px solid #d1d5db !important;
                        background: #f3f4f6 !important;
                        color: #374151 !important;
                        print-color-adjust: exact !important;
                    }

                    /* Progress bars */
                    [role="progressbar"] {
                        border: 1px solid #e5e7eb !important;
                    }
                }
            `}</style>
        </div>
    );
};

export default InterviewResults;
