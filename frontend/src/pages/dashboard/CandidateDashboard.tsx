import {
  LayoutDashboard,
  Play,
  History,
  BarChart3,
  BookOpen,
  Settings,
  ArrowRight,
  Target,
  Briefcase,
  Zap,
  Clock,
  Upload,
  FileText,
  Loader2,
  TrendingUp,
} from "lucide-react";
import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import { useNavigate, useLocation } from "react-router-dom";
import { useProfile } from "@/hooks/use-profile";
import { useCandidateDashboard } from "@/hooks/use-candidate-dashboard";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import CandidateResources from "@/components/candidate/CandidateResources";

const navItems = [
  { icon: LayoutDashboard, label: "Dashboard", href: "/dashboard/candidate" },
  { icon: Play, label: "Start Interview", href: "/dashboard/candidate/interview" },
  { icon: History, label: "Interview History", href: "/dashboard/candidate/history" },
  { icon: BarChart3, label: "Performance", href: "/dashboard/candidate/performance" },
  { icon: BookOpen, label: "Resources", href: "/dashboard/candidate/resources" },
  { icon: Settings, label: "Settings", href: "/dashboard/candidate/settings" },
];

const difficultyLevels = [
  { level: "Easy", description: "Great for beginners or warm-up practice", color: "bg-emerald-500/10 text-emerald-600 border-emerald-200" },
  { level: "Medium", description: "Standard interview difficulty", color: "bg-amber-500/10 text-amber-600 border-amber-200" },
  { level: "Hard", description: "Challenging questions for experienced candidates", color: "bg-rose-500/10 text-rose-600 border-rose-200" },
  { level: "Adaptive", description: "AI adjusts difficulty based on your responses", color: "bg-indigo/10 text-indigo border-indigo/20" },
];

const CandidateDashboard = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const currentPath = location.pathname;
  const { profile, loading: profileLoading } = useProfile();
  const { data, isLoading } = useCandidateDashboard(profile?.user_id, profile?.email);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleResumeUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !profile?.user_id) return;

    // Check file type
    if (file.type !== "application/pdf" && file.type !== "text/plain") {
      alert("Please upload a PDF or Text file.");
      return;
    }

    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append("resume", file);
      formData.append("candidateId", profile.user_id);

      const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:3001';
      const res = await fetch(`${BACKEND_URL}/api/mock/resume-start`, {
        method: "POST",
        body: formData,
      });

      if (!res.ok) throw new Error("Failed to start resume-based interview");

      const sessionData = await res.json();
      if (sessionData.sessionId) {
        navigate(`/dashboard/candidate/interview?sessionId=${sessionData.sessionId}`);
      }
    } catch (error) {
      console.error(error);
      alert("Error parsing resume. Please try again.");
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  if (profileLoading) {
    return (
      <DashboardLayout navItems={navItems} userRole="candidate" userName="Loading...">
        <div className="flex items-center justify-center min-h-[400px]">
          <Skeleton className="h-8 w-48" />
        </div>
      </DashboardLayout>
    );
  }

  // Auth guard: redirect to /auth if not logged in
  if (!profile) {
    navigate("/auth?mode=signin");
    return null;
  }


  const userName = profile?.full_name || "Candidate";

  const recruiterInterviews = data?.assignments?.filter(a => a.interview_type === "Recruiter Campaign") || [];
  const adminPracticeRoles = data?.assignments?.filter(a => a.interview_type !== "Recruiter Campaign") || [];

  const renderContent = () => {
    switch (currentPath) {
      case '/dashboard/candidate/resources':
        return (
          <div className="space-y-10">
            <div className="relative">
              <div className="absolute inset-0 bg-gradient-to-r from-indigo/10 via-accent/5 to-transparent rounded-2xl blur-3xl -z-10" />
              <div className="relative">
                <h1 className="text-3xl sm:text-4xl font-bold text-foreground bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text">
                  Learning Resources
                </h1>
                <p className="text-muted-foreground mt-2 text-lg">
                  Prep materials and sessions to help you ace your interviews.
                </p>
              </div>
            </div>
            <CandidateResources />
          </div>
        );
      case '/dashboard/candidate/history':
        return (
          <div className="space-y-10">
            <div className="relative">
              <div className="absolute inset-0 bg-gradient-to-r from-indigo/10 via-accent/5 to-transparent rounded-2xl blur-3xl -z-10" />
              <div className="relative">
                <h1 className="text-3xl sm:text-4xl font-bold text-foreground bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text">
                  Interview History
                </h1>
                <p className="text-muted-foreground mt-2 text-lg">
                  Review your past performances and track your progress over time.
                </p>
              </div>
            </div>
            {isLoading ? (
              <div className="space-y-4">
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-24 w-full rounded-xl" />
                ))}
              </div>
            ) : data.recentSessions.length === 0 ? (
              <Card className="bg-background/40 backdrop-blur-md border-indigo/10 py-20">
                <div className="text-center text-muted-foreground">
                  <div className="w-16 h-16 rounded-full bg-indigo/5 flex items-center justify-center mx-auto mb-6">
                    <History className="w-8 h-8 opacity-50 text-indigo" />
                  </div>
                  <p className="text-xl font-bold text-foreground">No History Yet</p>
                  <p className="text-sm mt-1 max-w-xs mx-auto">Detailed interview history and session replays will appear here once you complete a session.</p>
                  <Button variant="outline" className="mt-8 border-indigo/20 hover:bg-indigo/5 text-indigo" onClick={() => navigate("/dashboard/candidate/interview")}>
                    Start Your First Interview
                  </Button>
                </div>
              </Card>
            ) : (
              <div className="space-y-4">
                {data.recentSessions.map((session) => {
                  const scoreColor = session.overall_score !== null
                    ? session.overall_score >= 75 ? 'text-emerald-600' : session.overall_score >= 50 ? 'text-amber-600' : 'text-rose-600'
                    : 'text-muted-foreground';
                  const statusColor = session.status === 'completed'
                    ? 'bg-emerald-500/10 text-emerald-600'
                    : session.status === 'in_progress'
                      ? 'bg-amber-500/10 text-amber-600'
                      : 'bg-secondary text-muted-foreground';
                  return (
                    <Card
                      key={session.id}
                      className="bg-background/40 backdrop-blur-md border-indigo/10 hover:border-indigo/30 transition-all cursor-pointer group"
                      onClick={() => {
                        if (session.status === 'completed' && session.overall_score !== null) {
                          navigate(`/dashboard/candidate/interview/results/${session.id}`);
                        }
                      }}
                    >
                      <CardContent className="p-5">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-4">
                            <div className="w-12 h-12 rounded-xl bg-indigo/5 flex items-center justify-center text-indigo group-hover:bg-indigo/10 transition-colors">
                              <Play className="w-6 h-6 fill-current" />
                            </div>
                            <div>
                              <p className="font-bold text-foreground text-lg leading-tight group-hover:text-indigo transition-colors">
                                {session.job_role || session.title}
                              </p>
                              <div className="flex items-center gap-3 mt-1.5">
                                <span className="text-xs text-muted-foreground">
                                  {new Date(session.created_at).toLocaleDateString()}
                                </span>
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-4">
                            {session.overall_score !== null && (
                              <p className={`text-2xl font-bold ${scoreColor} leading-none`}>
                                {session.overall_score}%
                              </p>
                            )}
                            <Badge variant="secondary" className={`text-[10px] uppercase font-bold tracking-tight border-none ${statusColor}`}>
                              {session.status || 'pending'}
                            </Badge>
                            {session.status === 'completed' && (
                              <ArrowRight className="w-4 h-4 text-muted-foreground group-hover:text-indigo transition-colors" />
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
      case '/dashboard/candidate/performance':
        return (
          <div className="space-y-10">
            <div className="relative">
              <div className="absolute inset-0 bg-gradient-to-r from-indigo/10 via-accent/5 to-transparent rounded-2xl blur-3xl -z-10" />
              <div className="relative">
                <h1 className="text-3xl sm:text-4xl font-bold text-foreground bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text">
                  Performance Analytics
                </h1>
                <p className="text-muted-foreground mt-2 text-lg">
                  Deep dive into your communication skills and technical proficiency.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
              <Card className="bg-background/60 backdrop-blur-sm border-indigo/10 hover:border-indigo/30 transition-all">
                <CardContent className="pt-6">
                  <div className="text-center">
                    <div className="w-12 h-12 rounded-xl bg-indigo/10 flex items-center justify-center text-indigo mx-auto mb-4">
                      <Target className="w-6 h-6" />
                    </div>
                    <p className="text-sm font-medium text-muted-foreground">Completed Interviews</p>
                    <p className="text-3xl font-bold text-foreground mt-2">{data.stats.interviewsCompleted}</p>
                  </div>
                </CardContent>
              </Card>
              <Card className="bg-background/60 backdrop-blur-sm border-indigo/10 hover:border-indigo/30 transition-all">
                <CardContent className="pt-6">
                  <div className="text-center">
                    <div className="w-12 h-12 rounded-xl bg-accent/10 flex items-center justify-center text-accent mx-auto mb-4">
                      <TrendingUp className="w-6 h-6" />
                    </div>
                    <p className="text-sm font-medium text-muted-foreground">Average Score</p>
                    <p className="text-3xl font-bold text-foreground mt-2">
                      {data.stats.averageScore !== null ? `${data.stats.averageScore}%` : "—"}
                    </p>
                  </div>
                </CardContent>
              </Card>
              <Card className="bg-background/60 backdrop-blur-sm border-indigo/10 hover:border-indigo/30 transition-all">
                <CardContent className="pt-6">
                  <div className="text-center">
                    <div className="w-12 h-12 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-600 mx-auto mb-4">
                      <Zap className="w-6 h-6" />
                    </div>
                    <p className="text-sm font-medium text-muted-foreground">Total Sessions</p>
                    <p className="text-3xl font-bold text-foreground mt-2">{data.stats.totalSessions}</p>
                  </div>
                </CardContent>
              </Card>
            </div>

            {data.stats.interviewsCompleted === 0 && (
              <Card className="bg-background/40 backdrop-blur-md border-indigo/10 py-12">
                <div className="text-center text-muted-foreground">
                  <p className="text-lg font-medium text-foreground">Analytics Pending</p>
                  <p className="text-sm mt-1 max-w-xs mx-auto">Complete more interviews to unlock comprehensive AI-driven performance insights.</p>
                </div>
              </Card>
            )}

            {/* Future: Add charts here as more interviews are completed */}
          </div>
        );
      case '/dashboard/candidate/settings':
        return (
          <div className="space-y-10">
            <div className="relative">
              <div className="absolute inset-0 bg-gradient-to-r from-indigo/10 via-accent/5 to-transparent rounded-2xl blur-3xl -z-10" />
              <div className="relative">
                <h1 className="text-3xl sm:text-4xl font-bold text-foreground bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text">
                  Settings
                </h1>
                <p className="text-muted-foreground mt-2 text-lg">
                  Manage your account preferences and profile details.
                </p>
              </div>
            </div>
            <Card className="bg-background/40 backdrop-blur-md border-indigo/10 py-20">
              <div className="text-center text-muted-foreground">
                <div className="w-16 h-16 rounded-full bg-charcoal-muted/5 flex items-center justify-center mx-auto mb-6">
                  <Settings className="w-8 h-8 opacity-50" />
                </div>
                <p className="text-xl font-bold text-foreground">Customization Settings</p>
                <p className="text-sm mt-1">Profile settings and preferences coming soon.</p>
              </div>
            </Card>
          </div>
        );
      default:
        return (
          <div className="space-y-10">
            {/* Header */}
            <div className="relative">
              <div className="absolute inset-0 bg-gradient-to-r from-indigo/10 via-accent/5 to-transparent rounded-2xl blur-3xl -z-10" />
              <div className="relative">
                <h1 className="text-3xl sm:text-4xl font-bold text-foreground bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text">
                  Welcome back, {userName.split(" ")[0]}
                </h1>
                <p className="text-muted-foreground mt-2 text-lg">
                  Ready to practice? Your next interview is just a click away.
                </p>
              </div>
            </div>

            {/* Official Recruiter Interviews */}
            {recruiterInterviews.length > 0 && (
              <Card className="border-emerald-500/30 bg-gradient-to-br from-emerald-500/10 via-transparent to-emerald-500/5 backdrop-blur-sm overflow-hidden relative group">
                <div className="absolute top-0 right-0 p-8 opacity-10 group-hover:scale-110 transition-transform -z-10">
                  <Briefcase className="w-24 h-24 text-emerald-600" />
                </div>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-xl font-bold text-emerald-700 dark:text-emerald-400">
                    <div className="p-2 rounded-lg bg-emerald-500/20 text-emerald-600">
                      <Briefcase className="w-5 h-5" />
                    </div>
                    Official Recruiter Interviews
                  </CardTitle>
                  <CardDescription className="text-base text-emerald-800/70 dark:text-emerald-200/70">
                    Actual interview campaigns you've been invited to by a recruiter. Read instructions carefully.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 pt-2">
                    {recruiterInterviews.map((a) => (
                      <div
                        key={a.id}
                        className="p-5 rounded-xl border border-emerald-500/20 bg-background/80 hover:border-emerald-500/50 hover:shadow-[0_0_15px_rgba(16,185,129,0.2)] transition-all duration-300 group/card"
                      >
                        <div className="flex items-start gap-4">
                          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-600 group-hover/card:bg-emerald-500/20 transition-colors">
                            <Target className="w-5 h-5" />
                          </div>
                          <div>
                            <p className="font-bold text-foreground text-lg leading-tight group-hover/card:text-emerald-600 transition-colors">{a.job_role}</p>
                            <div className="flex flex-wrap items-center gap-2 mt-2">
                              <Badge variant="secondary" className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-none text-[10px] uppercase font-bold tracking-wider">
                                Recruiter Campaign
                              </Badge>
                              {a.round && (
                                <span className="text-[11px] font-bold text-muted-foreground/60 uppercase tracking-tight"> {a.round}</span>
                              )}
                            </div>
                          </div>
                        </div>
                        <Button
                          variant="default"
                          size="sm"
                          className="mt-6 w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
                          onClick={() =>
                            navigate(
                              `/dashboard/candidate/interview?interviewId=${a.interview_id}`
                            )
                          }
                        >
                          <Play className="w-4 h-4 mr-2" />
                          Begin Official Interview
                        </Button>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Assigned Roles - from Admin */}
            {adminPracticeRoles.length > 0 && (
              <Card className="border-indigo/20 bg-gradient-to-br from-indigo/5 via-transparent to-accent/5 backdrop-blur-sm overflow-hidden relative group">
                <div className="absolute top-0 right-0 p-8 opacity-10 group-hover:scale-110 transition-transform -z-10">
                  <Target className="w-24 h-24 text-indigo" />
                </div>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-xl font-bold">
                    <div className="p-2 rounded-lg bg-indigo/10 text-indigo">
                      <Target className="w-5 h-5" />
                    </div>
                    Assigned Practice Roles
                  </CardTitle>
                  <CardDescription className="text-base text-muted-foreground">
                    Mock roles assigned by your admin. Practice for these specific positions.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 pt-2">
                    {adminPracticeRoles.map((a) => (
                      <div
                        key={a.id}
                        className="p-5 rounded-xl border border-indigo/10 bg-background/60 hover:border-indigo/30 hover:shadow-glow transition-all duration-300 group/card"
                      >
                        <div className="flex items-start gap-4">
                          <div className="w-10 h-10 rounded-xl bg-indigo/5 flex items-center justify-center text-indigo group-hover/card:bg-indigo/10 transition-colors">
                            <Briefcase className="w-5 h-5" />
                          </div>
                          <div>
                            <p className="font-bold text-foreground text-lg leading-tight group-hover/card:text-indigo transition-colors">{a.job_role}</p>
                            <div className="flex flex-wrap items-center gap-2 mt-2">
                              <Badge variant="secondary" className="bg-indigo/10 text-indigo border-none text-[10px] uppercase font-bold tracking-wider">
                                {a.interview_type?.replace("_", " ") || "Mock"}
                              </Badge>
                              {a.round && (
                                <span className="text-[11px] font-bold text-muted-foreground/60 uppercase tracking-tight"> {a.round}</span>
                              )}
                            </div>
                          </div>
                        </div>
                        <Button
                          variant="hero"
                          size="sm"
                          className="mt-6 w-full shadow-glow font-bold"
                          onClick={() =>
                            navigate(
                              `/dashboard/candidate/interview?difficulty=adaptive&role=${encodeURIComponent(a.job_role)}`
                            )
                          }
                        >
                          <Play className="w-4 h-4 mr-2" />
                          Practice Session
                        </Button>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Quick Stats */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {isLoading ? (
                [1, 2, 3, 4].map((i) => (
                  <Card key={i} className="animate-pulse border-indigo/5">
                    <CardContent className="pt-6">
                      <Skeleton className="h-16 w-full rounded-xl" />
                    </CardContent>
                  </Card>
                ))
              ) : (
                <>
                  <Card className="bg-background/60 backdrop-blur-sm border-indigo/10 hover:border-indigo/30 transition-all group">
                    <CardContent className="pt-6">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-xl bg-indigo/10 flex items-center justify-center text-indigo group-hover:bg-indigo/20 transition-colors">
                          <Target className="w-6 h-6" />
                        </div>
                        <div>
                          <p className="text-sm font-medium text-muted-foreground">Completed</p>
                          <p className="text-2xl font-bold text-foreground">{data.stats.interviewsCompleted}</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                  <Card className="bg-background/60 backdrop-blur-sm border-indigo/10 hover:border-indigo/30 transition-all group">
                    <CardContent className="pt-6">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-xl bg-accent/10 flex items-center justify-center text-accent group-hover:bg-accent/20 transition-colors">
                          <TrendingUp className="w-6 h-6" />
                        </div>
                        <div>
                          <p className="text-sm font-medium text-muted-foreground">Avg. Score</p>
                          <p className="text-2xl font-bold text-foreground">
                            {data.stats.averageScore !== null ? `${data.stats.averageScore}%` : "—"}
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                  <Card className="bg-background/60 backdrop-blur-sm border-indigo/10 hover:border-indigo/30 transition-all group">
                    <CardContent className="pt-6">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-xl bg-indigo/10 flex items-center justify-center text-indigo group-hover:bg-indigo/20 transition-colors">
                          <Clock className="w-6 h-6" />
                        </div>
                        <div>
                          <p className="text-sm font-medium text-muted-foreground">Total Sessions</p>
                          <p className="text-2xl font-bold text-foreground">{data.stats.totalSessions}</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                  <Card className="bg-background/60 backdrop-blur-sm border-indigo/10 hover:border-indigo/30 transition-all group">
                    <CardContent className="pt-6">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-xl bg-accent/10 flex items-center justify-center text-accent group-hover:bg-accent/20 transition-colors">
                          <Zap className="w-6 h-6" />
                        </div>
                        <div>
                          <p className="text-sm font-medium text-muted-foreground">Assigned</p>
                          <p className="text-2xl font-bold text-foreground">{data.stats.assignedRoles}</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </>
              )}
            </div>

            {/* Start Interview Section */}
            <Card className="border-indigo/10 bg-background/40 backdrop-blur-md overflow-hidden relative">
              <div className="absolute inset-0 bg-gradient-to-br from-indigo/5 via-transparent to-transparent pointer-events-none" />
              <CardHeader>
                <CardTitle className="text-2xl font-bold">Start Mock Interview</CardTitle>
                <CardDescription className="text-base">Choose your difficulty level and begin practicing</CardDescription>
              </CardHeader>
              <CardContent className="relative z-10">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                  {difficultyLevels.map((item) => (
                    <button
                      key={item.level}
                      onClick={() => navigate(`/dashboard/candidate/interview?difficulty=${item.level.toLowerCase()}`)}
                      className={`p-6 rounded-2xl border-2 text-left transition-all duration-300 hover:shadow-glow hover:-translate-y-1 group active:scale-95 ${item.color.replace('border-', 'hover:border-')}`}
                    >
                      <h3 className="text-xl font-bold mb-2 group-hover:scale-105 transition-transform origin-left">{item.level}</h3>
                      <p className="text-sm opacity-80 leading-snug">{item.description}</p>
                    </button>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Resume-Based Interview Section */}
            <Card className="border-indigo/10 bg-background/40 backdrop-blur-md overflow-hidden relative">
              <div className="absolute inset-0 bg-gradient-to-bl from-accent/5 via-transparent to-transparent pointer-events-none" />
              <CardHeader>
                <CardTitle className="text-2xl font-bold flex items-center gap-2">
                  <FileText className="w-6 h-6 text-accent" />
                  Resume-Based Mock Interview
                </CardTitle>
                <CardDescription className="text-base">
                  Upload your resume to generate hyper-personalized interview questions based on your experience.
                </CardDescription>
              </CardHeader>
              <CardContent className="relative z-10">
                <input
                  type="file"
                  accept=".pdf,.txt"
                  className="hidden"
                  ref={fileInputRef}
                  onChange={handleResumeUpload}
                />
                <div
                  className={`p-10 border-2 border-dashed rounded-2xl flex flex-col items-center justify-center transition-all duration-300 ${isUploading ? 'border-indigo/50 bg-indigo/5' : 'border-border/50 hover:border-indigo/30 hover:bg-background/50 cursor-pointer'}`}
                  onClick={() => !isUploading && fileInputRef.current?.click()}
                >
                  {isUploading ? (
                    <>
                      <Loader2 className="w-12 h-12 text-indigo animate-spin mb-4" />
                      <p className="font-bold text-lg">Parsing Resume...</p>
                      <p className="text-sm text-muted-foreground mt-1 text-center">AI is analyzing your experience and generating custom questions.</p>
                    </>
                  ) : (
                    <>
                      <div className="w-16 h-16 rounded-full bg-indigo/5 flex items-center justify-center text-indigo mb-4 group-hover:scale-110 transition-transform">
                        <Upload className="w-8 h-8" />
                      </div>
                      <p className="font-bold text-lg text-foreground">Click or drag resume to upload</p>
                      <p className="text-sm text-muted-foreground mt-2">Supports PDF and TXT (Max 5MB)</p>
                      <Button variant="hero" size="sm" className="mt-6" disabled={isUploading}>
                        Generate Custom Interview
                      </Button>
                    </>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Recent Interviews & Recommendations */}
            <div className="grid lg:grid-cols-2 gap-8">
              <Card className="border-indigo/10 bg-background/40 backdrop-blur-md overflow-hidden">
                <CardHeader className="flex flex-row items-center justify-between border-b border-indigo/5 pb-4">
                  <div>
                    <CardTitle className="text-xl font-bold">Recent Interviews</CardTitle>
                    <CardDescription>Your latest practice sessions</CardDescription>
                  </div>
                  <Button variant="ghost" size="sm" className="hover:bg-indigo/10 hover:text-indigo" onClick={() => navigate("/dashboard/candidate/history")}>
                    View all
                    <ArrowRight className="w-4 h-4 ml-1" />
                  </Button>
                </CardHeader>
                <CardContent className="pt-6">
                  {isLoading ? (
                    <div className="space-y-4">
                      {[1, 2, 3].map((i) => (
                        <Skeleton key={i} className="h-20 w-full rounded-xl" />
                      ))}
                    </div>
                  ) : data.recentSessions.length === 0 ? (
                    <div className="text-center py-12 text-muted-foreground">
                      <div className="w-16 h-16 rounded-full bg-indigo/5 flex items-center justify-center mx-auto mb-4">
                        <History className="w-8 h-8 opacity-30 text-indigo" />
                      </div>
                      <p className="font-bold text-foreground/70">No interviews yet</p>
                      <p className="text-sm">Start your first mock interview above</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {data.recentSessions.slice(0, 5).map((session) => (
                        <div
                          key={session.id}
                          className="flex items-center justify-between p-4 rounded-xl bg-background/50 border border-indigo/5 hover:border-indigo/20 transition-all group cursor-pointer"
                        >
                          <div className="flex items-center gap-4">
                            <div className="w-10 h-10 rounded-xl bg-indigo/5 flex items-center justify-center text-indigo group-hover:bg-indigo/10 transition-colors">
                              <Play className="w-5 h-5 fill-current" />
                            </div>
                            <div>
                              <p className="font-bold text-foreground leading-tight group-hover:text-indigo transition-colors">
                                {session.job_role || session.title}
                              </p>
                              <p className="text-xs text-muted-foreground mt-1 font-medium">
                                {new Date(session.created_at).toLocaleDateString()}
                                {session.completed_at && " · Completed"}
                              </p>
                            </div>
                          </div>
                          <div className="text-right">
                            {session.overall_score !== null ? (
                              <>
                                <p className="text-lg font-bold text-indigo leading-none">{session.overall_score}%</p>
                                <Badge variant="secondary" className="mt-1 text-[10px] uppercase font-bold tracking-tight bg-emerald-500/10 text-emerald-600 border-none">
                                  {session.status || "completed"}
                                </Badge>
                              </>
                            ) : (
                              <Badge variant="secondary" className="text-[10px] uppercase font-bold tracking-tight bg-secondary text-muted-foreground border-none">
                                {session.status || "pending"}
                              </Badge>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card className="border-indigo/10 bg-background/40 backdrop-blur-md overflow-hidden">
                <CardHeader className="border-b border-indigo/5 pb-4">
                  <CardTitle className="text-xl font-bold">Quick Tips</CardTitle>
                  <CardDescription>Tips for better performance</CardDescription>
                </CardHeader>
                <CardContent className="pt-6">
                  <div className="space-y-4">
                    <div className="p-5 rounded-2xl border border-indigo/5 bg-background/50 hover:bg-indigo/5 transition-colors group">
                      <div className="flex items-start gap-4">
                        <div className="w-2.5 h-2.5 rounded-full bg-amber-500 mt-2 shadow-[0_0_10px_rgba(245,158,11,0.5)] group-hover:scale-125 transition-transform" />
                        <div>
                          <p className="font-bold text-foreground text-lg">Technical Depth</p>
                          <p className="text-sm text-muted-foreground mt-1 leading-relaxed">
                            Provide detailed explanations. Use structural examples from your past experience.
                          </p>
                        </div>
                      </div>
                    </div>
                    <div className="p-5 rounded-2xl border border-indigo/5 bg-background/50 hover:bg-emerald-500/5 transition-colors group">
                      <div className="flex items-start gap-4">
                        <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 mt-2 shadow-[0_0_10px_rgba(16,185,129,0.5)] group-hover:scale-125 transition-transform" />
                        <div>
                          <p className="font-bold text-foreground text-lg">Communication</p>
                          <p className="text-sm text-muted-foreground mt-1 leading-relaxed">
                            Use the **STAR** method: Situation, Task, Action, Result.
                          </p>
                        </div>
                      </div>
                    </div>
                    <div className="p-5 rounded-2xl border border-indigo/5 bg-background/50 hover:bg-indigo/5 transition-colors group">
                      <div className="flex items-start gap-4">
                        <div className="w-2.5 h-2.5 rounded-full bg-indigo mt-2 shadow-[0_0_10px_rgba(99,102,241,0.5)] group-hover:scale-125 transition-transform" />
                        <div>
                          <p className="font-bold text-foreground text-lg">Core Practice</p>
                          <p className="text-sm text-muted-foreground mt-1 leading-relaxed">
                            Consistent daily practice improves confidence and fluency.
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        );
    }
  };

  return (
    <DashboardLayout navItems={navItems} userRole="candidate" userName={userName}>
      {renderContent()}
    </DashboardLayout>
  );
};

export default CandidateDashboard;
