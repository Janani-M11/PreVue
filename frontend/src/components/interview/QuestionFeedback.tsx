import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { CheckCircle, XCircle, Lightbulb } from 'lucide-react';
import type { EvaluationResult } from '@/hooks/use-mock-interview';

interface QuestionFeedbackProps {
    evaluation: EvaluationResult;
    questionText: string;
    videoUrl: string | null;
}

const QuestionFeedback = ({ evaluation, questionText, videoUrl }: QuestionFeedbackProps) => {
    const { scores, keywords, fluencyDetails, transcript } = evaluation;

    const getScoreColor = (score: number) => {
        if (score >= 75) return 'text-emerald-600';
        if (score >= 50) return 'text-amber-600';
        return 'text-rose-600';
    };

    const getScoreBg = (score: number) => {
        if (score >= 75) return 'bg-emerald-500';
        if (score >= 50) return 'bg-amber-500';
        return 'bg-rose-500';
    };

    return (
        <div className="space-y-6 animate-fade-in">
            {/* Score Summary */}
            <Card className="border-indigo/10 bg-background/40 backdrop-blur-md">
                <CardContent className="p-8">
                    <div className="flex items-start gap-4 mb-6">
                        <div className="w-10 h-10 rounded-lg bg-emerald-500/10 flex items-center justify-center">
                            <CheckCircle className="w-5 h-5 text-emerald-600" />
                        </div>
                        <div>
                            <h3 className="font-semibold text-foreground mb-1">Response Evaluated</h3>
                            <p className="text-sm text-muted-foreground">
                                AI analysis of your answer is complete.
                            </p>
                        </div>
                    </div>

                    {/* Score Bars */}
                    <div className="space-y-4 p-4 rounded-lg bg-secondary/50">
                        <div>
                            <div className="flex items-center justify-between mb-2">
                                <span className="text-sm font-medium">Content Score</span>
                                <span className={`text-sm font-bold ${getScoreColor(scores.contentScore)}`}>
                                    {scores.contentScore}%
                                </span>
                            </div>
                            <Progress value={scores.contentScore} className="h-2" />
                        </div>
                        <div>
                            <div className="flex items-center justify-between mb-2">
                                <span className="text-sm font-medium">Fluency Score</span>
                                <span className={`text-sm font-bold ${getScoreColor(scores.fluencyScore)}`}>
                                    {scores.fluencyScore}%
                                </span>
                            </div>
                            <Progress value={scores.fluencyScore} className="h-2" />
                        </div>
                        <div>
                            <div className="flex items-center justify-between mb-2">
                                <span className="text-sm font-medium">Semantic Relevance</span>
                                <span className={`text-sm font-bold ${getScoreColor(scores.semanticScore)}`}>
                                    {scores.semanticScore}%
                                </span>
                            </div>
                            <Progress value={scores.semanticScore} className="h-2" />
                        </div>

                        <div className="pt-3 border-t border-border">
                            <div className="flex items-center justify-between">
                                <span className="text-base font-bold">Total Score</span>
                                <span className={`text-2xl font-bold ${getScoreColor(scores.totalScore)}`}>
                                    {scores.totalScore}%
                                </span>
                            </div>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Transcript */}
            {transcript && (
                <Card className="border-indigo/10 bg-background/40 backdrop-blur-md">
                    <CardContent className="p-6">
                        <h4 className="font-semibold text-foreground mb-3 flex items-center gap-2">
                            <Lightbulb className="w-4 h-4 text-indigo" />
                            Your Transcript
                        </h4>
                        <p className="text-sm text-muted-foreground leading-relaxed bg-secondary/30 rounded-lg p-4">
                            {transcript}
                        </p>
                    </CardContent>
                </Card>
            )}

            {/* Keyword Coverage */}
            <Card className="border-indigo/10 bg-background/40 backdrop-blur-md">
                <CardContent className="p-6">
                    <div className="flex items-center justify-between mb-4">
                        <h4 className="font-semibold text-foreground">Keyword Coverage</h4>
                        <Badge variant="secondary" className="bg-indigo/10 text-indigo border-none font-bold">
                            {scores.keywordCoverage}%
                        </Badge>
                    </div>

                    {keywords.matched.length > 0 && (
                        <div className="mb-3">
                            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">
                                Matched Keywords
                            </p>
                            <div className="flex flex-wrap gap-2">
                                {keywords.matched.map((kw) => (
                                    <Badge
                                        key={kw}
                                        variant="secondary"
                                        className="bg-emerald-500/10 text-emerald-600 border-none text-xs"
                                    >
                                        <CheckCircle className="w-3 h-3 mr-1" />
                                        {kw}
                                    </Badge>
                                ))}
                            </div>
                        </div>
                    )}

                    {keywords.missing.length > 0 && (
                        <div>
                            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">
                                Missing Keywords
                            </p>
                            <div className="flex flex-wrap gap-2">
                                {keywords.missing.map((kw) => (
                                    <Badge
                                        key={kw}
                                        variant="secondary"
                                        className="bg-rose-500/10 text-rose-600 border-none text-xs"
                                    >
                                        <XCircle className="w-3 h-3 mr-1" />
                                        {kw}
                                    </Badge>
                                ))}
                            </div>
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Fluency Details */}
            <Card className="border-indigo/10 bg-background/40 backdrop-blur-md">
                <CardContent className="p-6">
                    <h4 className="font-semibold text-foreground mb-4">Fluency Details</h4>
                    <div className="grid grid-cols-3 gap-4">
                        <div className="text-center p-3 rounded-xl bg-secondary/30">
                            <p className="text-2xl font-bold text-foreground">{fluencyDetails.wordsPerMinute}</p>
                            <p className="text-xs text-muted-foreground mt-1">Words/min</p>
                        </div>
                        <div className="text-center p-3 rounded-xl bg-secondary/30">
                            <p className="text-2xl font-bold text-foreground">{fluencyDetails.fillerWordCount}</p>
                            <p className="text-xs text-muted-foreground mt-1">Filler Words</p>
                        </div>
                        <div className="text-center p-3 rounded-xl bg-secondary/30">
                            <p className="text-2xl font-bold text-foreground">{fluencyDetails.totalWords}</p>
                            <p className="text-xs text-muted-foreground mt-1">Total Words</p>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Video Playback */}
            {videoUrl && (
                <Card className="border-indigo/10 bg-background/40 backdrop-blur-md">
                    <CardContent className="p-6">
                        <h4 className="font-semibold text-foreground mb-3">Your Recording</h4>
                        <video
                            src={videoUrl}
                            controls
                            className="w-full rounded-xl border border-border"
                            style={{ maxHeight: '400px' }}
                        />
                    </CardContent>
                </Card>
            )}
        </div>
    );
};

export default QuestionFeedback;
