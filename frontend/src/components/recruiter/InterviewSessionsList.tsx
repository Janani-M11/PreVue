import { useNavigate } from "react-router-dom";
import {
  Plus,
  Calendar,
  ArrowRight,
  Briefcase,
  Loader2,
  Search,
  Rocket,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useRecruiterInterviews, useStartInterview } from "@/hooks/use-recruiter-dashboard";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";

const statusColors: Record<string, string> = {
  draft: "bg-secondary text-muted-foreground",
  active: "bg-emerald-500/10 text-emerald-600",
  completed: "bg-indigo/10 text-indigo",
  archived: "bg-secondary text-muted-foreground",
};

const InterviewSessionsList = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { data: interviews = [], isLoading } = useRecruiterInterviews();
  const startInterview = useStartInterview();

  const [filter, setFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  const filteredInterviews = interviews.filter((interview) => {
    const matchesFilter = filter === "all" || interview.status === filter;
    const matchesSearch =
      interview.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      interview.job_role.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  const handleStart = async (e: React.MouseEvent, interviewId: string) => {
    e.stopPropagation();
    try {
      await startInterview.mutateAsync(interviewId);
      toast({ title: "Interview Activated!", description: "Candidates have been notified." });
    } catch (err: any) {
      toast({ variant: "destructive", title: "Error", description: err.message });
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 animate-spin text-indigo" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Interview Sessions</h1>
          <p className="text-muted-foreground">Manage your AI-conducted interview campaigns</p>
        </div>
        <Button variant="hero" onClick={() => navigate("/dashboard/recruiter/sessions/new")} className="shadow-glow">
          <Plus className="w-5 h-5 mr-2" />
          New Interview
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Search interviews..." className="pl-10" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
        </div>
        <div className="flex gap-2">
          {["all", "draft", "active", "completed"].map((f) => (
            <Button
              key={f}
              variant={filter === f ? "default" : "outline"}
              size="sm"
              onClick={() => setFilter(f)}
              className={filter === f ? "bg-indigo hover:bg-indigo/90" : ""}
            >
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </Button>
          ))}
        </div>
      </div>

      {/* Interview List */}
      {filteredInterviews.length === 0 ? (
        <Card className="border-dashed border-2 border-indigo/20 bg-indigo/5">
          <CardContent className="flex flex-col items-center justify-center py-16">
            <Briefcase className="w-12 h-12 text-indigo/40 mb-4" />
            <p className="text-lg font-semibold text-foreground mb-1">No interviews yet</p>
            <p className="text-sm text-muted-foreground mb-6">Create your first AI-powered interview campaign</p>
            <Button variant="hero" onClick={() => navigate("/dashboard/recruiter/sessions/new")}>
              <Plus className="w-5 h-5 mr-2" />
              Create Interview
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {filteredInterviews.map((interview) => (
            <Card
              key={interview.id}
              className="border-indigo/5 hover:border-indigo/20 transition-all cursor-pointer group bg-background/40 backdrop-blur-md"
              onClick={() => navigate(`/dashboard/recruiter/sessions/${interview.id}`)}
            >
              <CardContent className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="text-lg font-bold text-foreground group-hover:text-indigo transition-colors">
                      {interview.title}
                    </h3>
                    <div className="flex items-center gap-3 mt-1">
                      <span className="text-sm text-muted-foreground">{interview.job_role}</span>
                      {interview.deadline && (
                        <span className="flex items-center gap-1 text-xs text-muted-foreground">
                          <Calendar className="w-3 h-3" />
                          {new Date(interview.deadline).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge className={`${statusColors[interview.status] || statusColors.draft} uppercase text-[10px] font-bold tracking-wider border-none`}>
                      {interview.status}
                    </Badge>
                    {interview.status === "draft" && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={(e) => handleStart(e, interview.id)}
                        disabled={startInterview.isPending}
                        className="text-emerald-600 border-emerald-500/20 hover:bg-emerald-500/10"
                      >
                        <Rocket className="w-3.5 h-3.5 mr-1" />
                        Launch
                      </Button>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-6">
                  <div className="flex-1">
                    <div className="h-2 bg-secondary rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-indigo to-accent rounded-full transition-all duration-700"
                        style={{
                          width: `${interview.totalCandidates > 0 ? (interview.completedCandidates / interview.totalCandidates) * 100 : 0}%`,
                        }}
                      />
                    </div>
                  </div>
                  <span className="text-sm font-bold text-muted-foreground whitespace-nowrap">
                    {interview.completedCandidates}/{interview.totalCandidates} completed
                  </span>
                  <ArrowRight className="w-4 h-4 text-muted-foreground group-hover:text-indigo transition-colors" />
                </div>
                <div className="flex gap-2 mt-3">
                  <Badge variant="secondary" className="text-[10px]">{interview.difficulty}</Badge>
                  <Badge variant="secondary" className="text-[10px]">{interview.question_mode} mode</Badge>
                  <Badge variant="secondary" className="text-[10px]">{interview.question_count} questions</Badge>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default InterviewSessionsList;
