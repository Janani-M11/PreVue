import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Users,
  UserCheck,
  UserX,
  Clock,
  Mail,
  Loader2,
  Eye,
  CheckCircle2,
  XCircle,
  ArrowUpDown,
  Rocket,
  Plus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  useRecruiterInterviewDetail,
  useApproveCandidate,
  useRejectCandidate,
  useStartInterview,
  useAddCandidates,
} from "@/hooks/use-recruiter-dashboard";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";

const statusConfig: Record<string, { color: string; icon: any; label: string }> = {
  invited: { color: "bg-blue-500/10 text-blue-600", icon: Mail, label: "Invited" },
  account_pending: { color: "bg-amber-500/10 text-amber-600", icon: Clock, label: "Account Pending" },
  in_progress: { color: "bg-indigo/10 text-indigo", icon: Clock, label: "In Progress" },
  completed: { color: "bg-emerald-500/10 text-emerald-600", icon: CheckCircle2, label: "Completed" },
  approved: { color: "bg-emerald-500/10 text-emerald-600", icon: UserCheck, label: "Approved" },
  rejected: { color: "bg-destructive/10 text-destructive", icon: UserX, label: "Rejected" },
};

const CandidatesList = () => {
  const { interviewId } = useParams<{ interviewId: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { data: interview, isLoading } = useRecruiterInterviewDetail(interviewId);
  const approveCandidate = useApproveCandidate();
  const rejectCandidate = useRejectCandidate();
  const startInterview = useStartInterview();
  const addCandidates = useAddCandidates();

  const [sortBy, setSortBy] = useState<"score" | "name" | "status">("score");
  const [candidateEmail, setCandidateEmail] = useState("");

  const handleApprove = async (e: React.MouseEvent, candidateId: string) => {
    e.stopPropagation();
    if (!interviewId) return;
    try {
      await approveCandidate.mutateAsync({ interviewId, candidateId });
      toast({ title: "Candidate Approved", description: "The result has been verified and approved." });
    } catch (err: any) {
      toast({ variant: "destructive", title: "Error", description: err.message });
    }
  };

  const handleReject = async (e: React.MouseEvent, candidateId: string) => {
    e.stopPropagation();
    if (!interviewId) return;
    try {
      await rejectCandidate.mutateAsync({ interviewId, candidateId });
      toast({ title: "Candidate Rejected", description: "The candidate has been rejected." });
    } catch (err: any) {
      toast({ variant: "destructive", title: "Error", description: err.message });
    }
  };

  const handleAddCandidate = async () => {
    if (!candidateEmail.trim() || !interviewId) return;
    try {
      await addCandidates.mutateAsync({
        interviewId,
        candidates: [{ email: candidateEmail.trim() }],
      });
      toast({ title: "Candidate Added", description: `${candidateEmail} has been invited.` });
      setCandidateEmail("");
    } catch (err: any) {
      toast({ variant: "destructive", title: "Error", description: err.message });
    }
  };

  const handleLaunch = async () => {
    if (!interviewId) return;
    try {
      await startInterview.mutateAsync(interviewId);
      toast({ title: "Interview Launched!", description: "All candidates have been notified." });
    } catch (err: any) {
      toast({ variant: "destructive", title: "Error", description: err.message });
    }
  };

  if (isLoading || !interview) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 animate-spin text-indigo" />
      </div>
    );
  }

  const sortedCandidates = [...(interview.candidates || [])].sort((a, b) => {
    if (sortBy === "score") return (b.overallScore || 0) - (a.overallScore || 0);
    if (sortBy === "name") return (a.candidate_name || a.candidate_email).localeCompare(b.candidate_name || b.candidate_email);
    return (a.status || "").localeCompare(b.status || "");
  });

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div className="flex items-start gap-4">
          <Button variant="ghost" size="icon-sm" onClick={() => navigate("/dashboard/recruiter/sessions")}>
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-foreground">{interview.title}</h1>
            <div className="flex items-center gap-3 mt-1">
              <span className="text-sm text-muted-foreground">{interview.job_role}</span>
              <Badge className={`${interview.status === "active" ? "bg-emerald-500/10 text-emerald-600" : "bg-secondary text-muted-foreground"} uppercase text-[10px] font-bold border-none`}>
                {interview.status}
              </Badge>
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          {interview.status === "draft" && (
            <Button variant="hero" onClick={handleLaunch} disabled={startInterview.isPending} className="shadow-glow">
              <Rocket className="w-4 h-4 mr-2" />
              Launch Interview
            </Button>
          )}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: "Total", value: interview.candidates?.length || 0, color: "text-indigo" },
          { label: "Completed", value: interview.candidates?.filter((c: any) => ["completed", "approved", "rejected"].includes(c.status)).length || 0, color: "text-emerald-600" },
          { label: "Approved", value: interview.candidates?.filter((c: any) => c.status === "approved").length || 0, color: "text-emerald-600" },
          { label: "Pending", value: interview.candidates?.filter((c: any) => ["invited", "account_pending", "in_progress"].includes(c.status)).length || 0, color: "text-amber-600" },
        ].map((stat, i) => (
          <Card key={i} className="bg-background/40 border-indigo/5">
            <CardContent className="pt-4 pb-4 text-center">
              <p className={`text-2xl font-bold ${stat.color}`}>{stat.value}</p>
              <p className="text-xs text-muted-foreground">{stat.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Add Candidate */}
      <div className="flex gap-3">
        <Input
          placeholder="Add candidate by email..."
          value={candidateEmail}
          onChange={(e) => setCandidateEmail(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleAddCandidate()}
          className="flex-1"
        />
        <Button variant="outline" onClick={handleAddCandidate} disabled={addCandidates.isPending}>
          <Plus className="w-4 h-4 mr-2" />
          Add
        </Button>
      </div>

      {/* Sort Controls */}
      <div className="flex items-center gap-2">
        <ArrowUpDown className="w-4 h-4 text-muted-foreground" />
        <span className="text-sm text-muted-foreground">Sort by:</span>
        {(["score", "name", "status"] as const).map((s) => (
          <Button key={s} variant={sortBy === s ? "default" : "outline"} size="sm" onClick={() => setSortBy(s)} className={sortBy === s ? "bg-indigo hover:bg-indigo/90" : ""}>
            {s.charAt(0).toUpperCase() + s.slice(1)}
          </Button>
        ))}
      </div>

      {/* Candidates Table */}
      {sortedCandidates.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-12 text-muted-foreground">
            <Users className="w-10 h-10 mb-3 opacity-50" />
            <p>No candidates yet</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {sortedCandidates.map((candidate, index) => {
            const config = statusConfig[candidate.status] || statusConfig.invited;
            const StatusIcon = config.icon;

            return (
              <Card
                key={candidate.id}
                className="border-indigo/5 hover:border-indigo/20 transition-all cursor-pointer group bg-background/40"
                onClick={() => {
                  if (candidate.session_id) {
                    navigate(`/dashboard/recruiter/sessions/${interviewId}/report/${candidate.id}`);
                  }
                }}
              >
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      {/* Rank */}
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${
                        index < 3 && candidate.overallScore ? "bg-indigo/10 text-indigo" : "bg-secondary text-muted-foreground"
                      }`}>
                        {index + 1}
                      </div>

                      {/* Avatar */}
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo/20 to-accent/20 border border-indigo/10 flex items-center justify-center text-sm font-bold text-indigo">
                        {(candidate.candidate_name || candidate.candidate_email)[0].toUpperCase()}
                      </div>

                      {/* Info */}
                      <div>
                        <p className="font-semibold text-foreground group-hover:text-indigo transition-colors">
                          {candidate.candidate_name || candidate.candidate_email}
                        </p>
                        {candidate.candidate_name && (
                          <p className="text-xs text-muted-foreground">{candidate.candidate_email}</p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-4">
                      {/* Score */}
                      {candidate.overallScore !== null && (
                        <div className="text-right mr-2">
                          <p className={`text-xl font-bold ${
                            (candidate.overallScore || 0) >= 70 ? "text-emerald-600" :
                            (candidate.overallScore || 0) >= 50 ? "text-amber-600" : "text-destructive"
                          }`}>
                            {candidate.overallScore}%
                          </p>
                        </div>
                      )}

                      {/* Status */}
                      <Badge className={`${config.color} border-none text-[10px] font-bold uppercase min-w-[90px] justify-center`}>
                        <StatusIcon className="w-3 h-3 mr-1" />
                        {config.label}
                      </Badge>

                      {/* Actions */}
                      {candidate.status === "completed" && (
                        <div className="flex gap-1.5">
                          <Button variant="ghost" size="icon-sm" onClick={(e) => handleApprove(e, candidate.id)} className="text-emerald-600 hover:bg-emerald-500/10" title="Approve">
                            <CheckCircle2 className="w-4 h-4" />
                          </Button>
                          <Button variant="ghost" size="icon-sm" onClick={(e) => handleReject(e, candidate.id)} className="text-destructive hover:bg-destructive/10" title="Reject">
                            <XCircle className="w-4 h-4" />
                          </Button>
                        </div>
                      )}

                      {candidate.session_id && (
                        <Button variant="ghost" size="icon-sm" className="text-muted-foreground hover:text-indigo" title="View Report">
                          <Eye className="w-4 h-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default CandidatesList;
