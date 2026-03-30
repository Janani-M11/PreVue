import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  Award,
  Target,
  Mic2,
  Brain,
  Video,
  AlertTriangle,
  Loader2,
  ChevronDown,
  ChevronUp,
  FileText,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  useCandidateReport,
  useApproveCandidate,
  useRejectCandidate,
} from "@/hooks/use-recruiter-dashboard";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";

function ScoreRing({ score, size = 80, label }: { score: number | null; size?: number; label: string }) {
  const s = score ?? 0;
  const circumference = 2 * Math.PI * (size / 2 - 6);
  const strokeDashoffset = circumference - (s / 100) * circumference;
  const color = s >= 70 ? "#22c55e" : s >= 50 ? "#f59e0b" : "#ef4444";

  return (
    <div className="flex flex-col items-center gap-2">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle cx={size / 2} cy={size / 2} r={size / 2 - 6} fill="none" stroke="currentColor" className="text-border" strokeWidth="4" />
        <circle cx={size / 2} cy={size / 2} r={size / 2 - 6} fill="none" stroke={color} strokeWidth="4" strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={strokeDashoffset} transform={`rotate(-90 ${size / 2} ${size / 2})`} className="transition-all duration-1000" />
        <text x="50%" y="50%" dominantBaseline="central" textAnchor="middle" className="fill-foreground text-lg font-bold" fontSize="18">
          {score !== null ? `${s}%` : "—"}
        </text>
      </svg>
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
    </div>
  );
}

const CandidateReport = () => {
  const { interviewId, candidateId } = useParams<{ interviewId: string; candidateId: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { data: report, isLoading } = useCandidateReport(interviewId, candidateId);
  const approveCandidate = useApproveCandidate();
  const rejectCandidate = useRejectCandidate();
  const [expandedQuestions, setExpandedQuestions] = useState<Set<number>>(new Set([0]));

  const toggleQuestion = (index: number) => {
    setExpandedQuestions((prev) => {
      const next = new Set(prev);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  };

  const handleApprove = async () => {
    if (!interviewId || !candidateId) return;
    try {
      await approveCandidate.mutateAsync({ interviewId, candidateId });
      toast({ title: "Candidate Approved ✅", description: "Result has been cross-checked and approved." });
    } catch (err: any) {
      toast({ variant: "destructive", title: "Error", description: err.message });
    }
  };

  const handleReject = async () => {
    if (!interviewId || !candidateId) return;
    try {
      await rejectCandidate.mutateAsync({ interviewId, candidateId });
      toast({ title: "Candidate Rejected", description: "The candidate has been rejected." });
    } catch (err: any) {
      toast({ variant: "destructive", title: "Error", description: err.message });
    }
  };

  if (isLoading || !report) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 animate-spin text-indigo" />
      </div>
    );
  }

  const canApprove = report.candidate.status === "completed";
  const isDecided = ["approved", "rejected"].includes(report.candidate.status);

  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div className="flex items-start gap-4">
          <Button variant="ghost" size="icon-sm" onClick={() => navigate(`/dashboard/recruiter/sessions/${interviewId}`)}>
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-foreground">
              {report.candidate.candidate_name || report.candidate.candidate_email}
            </h1>
            <p className="text-sm text-muted-foreground">
              {report.candidate.candidate_email} • Detailed Interview Report
            </p>
          </div>
        </div>
        {canApprove && (
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={handleReject}
              disabled={rejectCandidate.isPending}
              className="border-destructive/20 text-destructive hover:bg-destructive/10"
            >
              <XCircle className="w-4 h-4 mr-2" />
              Reject
            </Button>
            <Button
              variant="hero"
              onClick={handleApprove}
              disabled={approveCandidate.isPending}
              className="bg-emerald-600 hover:bg-emerald-700 shadow-glow"
            >
              <CheckCircle2 className="w-4 h-4 mr-2" />
              Approve Result
            </Button>
          </div>
        )}
        {isDecided && (
          <Badge className={`${report.candidate.status === "approved" ? "bg-emerald-500/10 text-emerald-600" : "bg-destructive/10 text-destructive"} px-4 py-2 text-sm font-bold border-none`}>
            {report.candidate.status === "approved" ? <CheckCircle2 className="w-4 h-4 mr-1" /> : <XCircle className="w-4 h-4 mr-1" />}
            {report.candidate.status.charAt(0).toUpperCase() + report.candidate.status.slice(1)}
          </Badge>
        )}
      </div>

      {/* Score Overview */}
      <Card className="border-indigo/10 bg-gradient-to-br from-indigo/5 via-transparent to-accent/5">
        <CardContent className="pt-6">
          <div className="flex flex-col sm:flex-row items-center gap-8">
            <ScoreRing score={report.overallScore} size={120} label="Overall Score" />
            <div className="flex gap-6">
              <ScoreRing score={report.averageScores.content} label="Content" />
              <ScoreRing score={report.averageScores.fluency} label="Fluency" />
              <ScoreRing score={report.averageScores.semantic} label="Relevance" />
            </div>
            <div className="flex-1 space-y-3">
              <div>
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-1">Questions</p>
                <p className="text-sm font-medium text-foreground">{report.completedQuestions}/{report.totalQuestions} answered</p>
              </div>
              {report.strengths.length > 0 && (
                <div>
                  <p className="text-xs font-medium text-emerald-600 uppercase tracking-wider mb-1">Strengths</p>
                  {report.strengths.map((s, i) => (
                    <p key={i} className="text-sm text-foreground">✅ {s}</p>
                  ))}
                </div>
              )}
              {report.weaknesses.length > 0 && (
                <div>
                  <p className="text-xs font-medium text-amber-600 uppercase tracking-wider mb-1">Areas for Improvement</p>
                  {report.weaknesses.map((w, i) => (
                    <p key={i} className="text-sm text-foreground">⚠️ {w}</p>
                  ))}
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Question-by-Question Breakdown */}
      <div>
        <h2 className="text-xl font-bold text-foreground mb-4 flex items-center gap-2">
          <FileText className="w-5 h-5 text-indigo" />
          Question-by-Question Report
        </h2>
        <div className="space-y-4">
          {report.questionReports.map((q, index) => {
            const isExpanded = expandedQuestions.has(index);
            const totalScore = q.scores.total ?? 0;
            const scoreColor = totalScore >= 70 ? "text-emerald-600" : totalScore >= 50 ? "text-amber-600" : "text-destructive";

            return (
              <Card key={index} className="border-indigo/5 overflow-hidden bg-background/40">
                {/* Question Header */}
                <button
                  className="w-full text-left p-4 flex items-center justify-between hover:bg-secondary/30 transition-colors"
                  onClick={() => toggleQuestion(index)}
                >
                  <div className="flex items-center gap-4">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${
                      totalScore >= 70 ? "bg-emerald-500/10 text-emerald-600" :
                      totalScore >= 50 ? "bg-amber-500/10 text-amber-600" : "bg-destructive/10 text-destructive"
                    }`}>
                      Q{index + 1}
                    </div>
                    <div>
                      <p className="font-semibold text-foreground text-sm">{q.questionText}</p>
                      <div className="flex gap-2 mt-1">
                        <Badge variant="secondary" className="text-[10px]">{q.difficulty}</Badge>
                        <Badge variant="secondary" className="text-[10px]">{q.questionType}</Badge>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`text-lg font-bold ${scoreColor}`}>{totalScore}%</span>
                    {isExpanded ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
                  </div>
                </button>

                {/* Expanded Details */}
                {isExpanded && (
                  <CardContent className="pt-0 pb-6 border-t border-border/50">
                    <div className="grid lg:grid-cols-2 gap-6 mt-4">
                      {/* Candidate's Answer */}
                      <div className="space-y-3">
                        <h4 className="text-sm font-bold text-foreground flex items-center gap-2">
                          <Mic2 className="w-4 h-4 text-indigo" />
                          Candidate's Answer
                        </h4>
                        <div className="p-4 rounded-lg bg-secondary/30 border border-border">
                          <p className="text-sm text-foreground leading-relaxed whitespace-pre-wrap">
                            {q.candidateAnswer || "No response provided"}
                          </p>
                        </div>
                        {q.videoUrl && (
                          <a
                            href={q.videoUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-2 text-sm text-indigo hover:underline"
                          >
                            <Video className="w-4 h-4" />
                            Watch Recording
                          </a>
                        )}
                      </div>

                      {/* Expected Answer */}
                      <div className="space-y-3">
                        <h4 className="text-sm font-bold text-foreground flex items-center gap-2">
                          <Target className="w-4 h-4 text-emerald-600" />
                          Expected Answer / Model Answer
                        </h4>
                        <div className="p-4 rounded-lg bg-emerald-500/5 border border-emerald-500/10">
                          <p className="text-sm text-foreground leading-relaxed">
                            {q.modelAnswer}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Score Breakdown */}
                    <div className="mt-6 grid grid-cols-3 gap-4">
                      <div className="p-3 rounded-lg bg-secondary/30 text-center">
                        <Brain className="w-4 h-4 text-indigo mx-auto mb-1" />
                        <p className="text-lg font-bold text-foreground">{q.scores.content ?? "—"}%</p>
                        <p className="text-xs text-muted-foreground">Content</p>
                      </div>
                      <div className="p-3 rounded-lg bg-secondary/30 text-center">
                        <Mic2 className="w-4 h-4 text-accent mx-auto mb-1" />
                        <p className="text-lg font-bold text-foreground">{q.scores.fluency ?? "—"}%</p>
                        <p className="text-xs text-muted-foreground">Fluency</p>
                      </div>
                      <div className="p-3 rounded-lg bg-secondary/30 text-center">
                        <Target className="w-4 h-4 text-emerald-600 mx-auto mb-1" />
                        <p className="text-lg font-bold text-foreground">{q.scores.semantic ?? "—"}%</p>
                        <p className="text-xs text-muted-foreground">Relevance</p>
                      </div>
                    </div>

                    {/* Keywords */}
                    {(q.matchedKeywords.length > 0 || q.missingKeywords.length > 0) && (
                      <div className="mt-4 space-y-2">
                        <h4 className="text-sm font-bold text-foreground">Keyword Analysis</h4>
                        <div className="flex flex-wrap gap-2">
                          {q.matchedKeywords.map((kw, i) => (
                            <Badge key={`m-${i}`} className="bg-emerald-500/10 text-emerald-600 border-none text-xs">
                              ✓ {kw}
                            </Badge>
                          ))}
                          {q.missingKeywords.map((kw, i) => (
                            <Badge key={`x-${i}`} className="bg-destructive/10 text-destructive border-none text-xs">
                              ✗ {kw}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}
                  </CardContent>
                )}
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default CandidateReport;
