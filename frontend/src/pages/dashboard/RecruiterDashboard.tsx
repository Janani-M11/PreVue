import { useLocation, useNavigate, useParams } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  Briefcase,
  BarChart3,
  Settings,
  Plus,
  ArrowRight,
  UserCheck,
  TrendingUp,
  Calendar,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import { useProfile } from "@/hooks/use-profile";
import {
  useRecruiterStats,
  useRecruiterInterviews,
} from "@/hooks/use-recruiter-dashboard";

// Sub-views
import CreateInterview from "@/components/recruiter/CreateInterview";
import InterviewSessionsList from "@/components/recruiter/InterviewSessionsList";
import CandidatesList from "@/components/recruiter/CandidatesList";
import CandidateReport from "@/components/recruiter/CandidateReport";

const navItems = [
  { icon: LayoutDashboard, label: "Dashboard", href: "/dashboard/recruiter" },
  { icon: Briefcase, label: "Interview Sessions", href: "/dashboard/recruiter/sessions" },
  { icon: Users, label: "Candidates", href: "/dashboard/recruiter/candidates" },
  { icon: BarChart3, label: "Analytics", href: "/dashboard/recruiter/analytics" },
  { icon: Settings, label: "Settings", href: "/dashboard/recruiter/settings" },
];

// ── Overview Panel (default view) ──
const RecruiterOverview = () => {
  const navigate = useNavigate();
  const { data: stats, isLoading: statsLoading } = useRecruiterStats();
  const { data: interviews = [], isLoading: interviewsLoading } = useRecruiterInterviews();

  const recentInterviews = interviews.slice(0, 3);

  return (
    <div className="space-y-10">
      {/* Quick Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {[
          { icon: Briefcase, label: "Active Sessions", value: stats?.activeInterviews ?? 0, iconColor: "text-indigo", bgColor: "bg-indigo/10", borderColor: "border-indigo/20" },
          { icon: Users, label: "Total Candidates", value: stats?.totalCandidates ?? 0, iconColor: "text-accent", bgColor: "bg-accent/10", borderColor: "border-accent/20" },
          { icon: UserCheck, label: "Shortlisted", value: stats?.shortlistedCandidates ?? 0, iconColor: "text-emerald-600", bgColor: "bg-emerald-500/10", borderColor: "border-emerald-500/20" },
          { icon: TrendingUp, label: "Avg. Score", value: stats?.avgScore !== null ? `${stats?.avgScore}%` : "—", iconColor: "text-indigo", bgColor: "bg-indigo/10", borderColor: "border-indigo/20" },
        ].map((stat, i) => (
          <Card key={i} className={`bg-background/60 backdrop-blur-sm ${stat.borderColor} hover:shadow-medium transition-all duration-300 group`}>
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className={`w-12 h-12 rounded-xl ${stat.bgColor} border ${stat.borderColor} flex items-center justify-center group-hover:scale-105 transition-transform`}>
                  <stat.icon className={`w-6 h-6 ${stat.iconColor}`} />
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">{stat.label}</p>
                  <p className="text-3xl font-bold text-foreground">
                    {statsLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : stat.value}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Sessions & Quick Actions */}
      <div className="grid lg:grid-cols-2 gap-8">
        {/* Recent Interview Sessions */}
        <Card className="border-indigo/10 overflow-hidden bg-background/40 backdrop-blur-md">
          <CardHeader className="flex flex-row items-center justify-between border-b border-indigo/5 pb-4">
            <div>
              <CardTitle className="text-xl">Recent Interviews</CardTitle>
              <CardDescription>Active hiring campaigns</CardDescription>
            </div>
            <Button variant="ghost" size="sm" className="hover:bg-indigo/10 hover:text-indigo" onClick={() => navigate("/dashboard/recruiter/sessions")}>
              View all <ArrowRight className="w-4 h-4 ml-1" />
            </Button>
          </CardHeader>
          <CardContent className="pt-6">
            {interviewsLoading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
              </div>
            ) : recentInterviews.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Briefcase className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <p className="text-sm">No interviews yet. Create your first one!</p>
              </div>
            ) : (
              <div className="space-y-4">
                {recentInterviews.map((interview) => (
                  <div
                    key={interview.id}
                    onClick={() => navigate(`/dashboard/recruiter/sessions/${interview.id}`)}
                    className="p-4 rounded-xl border border-indigo/5 bg-background/50 hover:border-indigo/20 hover:shadow-soft transition-all cursor-pointer group"
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <p className="font-semibold text-foreground group-hover:text-indigo transition-colors">
                          {interview.title}
                        </p>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-xs text-muted-foreground">{interview.job_role}</span>
                          {interview.deadline && (
                            <span className="flex items-center gap-1 text-xs text-muted-foreground">
                              <Calendar className="w-3 h-3" />
                              {new Date(interview.deadline).toLocaleDateString()}
                            </span>
                          )}
                        </div>
                      </div>
                      <Badge className={`text-[10px] font-bold uppercase tracking-wider border-none ${
                        interview.status === "active" ? "bg-emerald-500/10 text-emerald-600" : "bg-secondary text-muted-foreground"
                      }`}>
                        {interview.status}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="flex-1 h-2 bg-secondary rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-indigo to-accent rounded-full transition-all duration-1000"
                          style={{ width: `${interview.totalCandidates > 0 ? (interview.completedCandidates / interview.totalCandidates) * 100 : 0}%` }}
                        />
                      </div>
                      <span className="text-xs font-bold text-muted-foreground whitespace-nowrap">
                        {interview.completedCandidates}/{interview.totalCandidates}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <Card className="border-indigo/10 bg-gradient-to-br from-indigo/5 via-transparent to-accent/5 overflow-hidden">
          <CardHeader>
            <CardTitle className="text-xl">Quick Actions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <Button
                variant="outline"
                className="h-auto py-8 flex-col gap-4 hover:bg-indigo-muted hover:border-indigo/30 hover:shadow-glow transition-all duration-300 group"
                onClick={() => navigate("/dashboard/recruiter/sessions/new")}
              >
                <div className="w-12 h-12 rounded-xl bg-indigo/10 flex items-center justify-center group-hover:scale-110 transition-transform">
                  <Plus className="w-6 h-6 text-indigo" />
                </div>
                <span className="font-bold tracking-tight">Create Interview</span>
              </Button>
              <Button
                variant="outline"
                className="h-auto py-8 flex-col gap-4 hover:bg-indigo-muted hover:border-indigo/30 hover:shadow-glow transition-all duration-300 group"
                onClick={() => navigate("/dashboard/recruiter/sessions")}
              >
                <div className="w-12 h-12 rounded-xl bg-indigo/10 flex items-center justify-center group-hover:scale-110 transition-transform">
                  <Briefcase className="w-6 h-6 text-indigo" />
                </div>
                <span className="font-bold tracking-tight">View Sessions</span>
              </Button>
              <Button
                variant="outline"
                className="h-auto py-8 flex-col gap-4 hover:bg-indigo-muted hover:border-indigo/30 hover:shadow-glow transition-all duration-300 group"
                onClick={() => navigate("/dashboard/recruiter/candidates")}
              >
                <div className="w-12 h-12 rounded-xl bg-indigo/10 flex items-center justify-center group-hover:scale-110 transition-transform">
                  <Users className="w-6 h-6 text-indigo" />
                </div>
                <span className="font-bold tracking-tight">All Candidates</span>
              </Button>
              <Button
                variant="outline"
                className="h-auto py-8 flex-col gap-4 hover:bg-indigo-muted hover:border-indigo/30 hover:shadow-glow transition-all duration-300 group"
                onClick={() => navigate("/dashboard/recruiter/analytics")}
              >
                <div className="w-12 h-12 rounded-xl bg-indigo/10 flex items-center justify-center group-hover:scale-110 transition-transform">
                  <BarChart3 className="w-6 h-6 text-indigo" />
                </div>
                <span className="font-bold tracking-tight">Analytics</span>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

// ── Main Dashboard Component ──
const RecruiterDashboard = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { profile, loading } = useProfile();

  if (loading) {
    return (
      <DashboardLayout navItems={navItems} userRole="recruiter" userName="Loading...">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      </DashboardLayout>
    );
  }

  if (profile && !profile.is_approved) {
    navigate("/pending-approval");
    return null;
  }

  const userName = profile?.full_name || "Recruiter";
  const path = location.pathname;

  // Determine which sub-view to render
  const renderContent = () => {
    // /dashboard/recruiter/sessions/new
    if (path === "/dashboard/recruiter/sessions/new") {
      return <CreateInterview />;
    }
    // /dashboard/recruiter/sessions/:id/report/:candidateId
    if (path.match(/\/dashboard\/recruiter\/sessions\/[^/]+\/report\/[^/]+$/)) {
      return <CandidateReport />;
    }
    // /dashboard/recruiter/sessions/:id (interview detail with candidates)
    if (path.match(/\/dashboard\/recruiter\/sessions\/[^/]+$/) && path !== "/dashboard/recruiter/sessions") {
      return <CandidatesList />;
    }
    // /dashboard/recruiter/sessions
    if (path === "/dashboard/recruiter/sessions") {
      return <InterviewSessionsList />;
    }
    // /dashboard/recruiter/candidates
    if (path === "/dashboard/recruiter/candidates") {
      return <InterviewSessionsList />;
    }
    // /dashboard/recruiter/analytics
    if (path === "/dashboard/recruiter/analytics") {
      return (
        <div className="text-center py-16 text-muted-foreground">
          <BarChart3 className="w-12 h-12 mx-auto mb-4 opacity-50" />
          <p className="text-lg font-semibold">Analytics Coming Soon</p>
          <p className="text-sm mt-1">Advanced analytics and reporting will be available here.</p>
        </div>
      );
    }

    // Default: Overview
    return (
      <>
        {/* Header */}
        <div className="relative mb-10">
          <div className="absolute inset-0 bg-gradient-to-r from-indigo/10 via-accent/5 to-transparent rounded-2xl blur-3xl -z-10" />
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6 relative">
            <div>
              <h1 className="text-3xl sm:text-4xl font-bold text-foreground bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text">
                Welcome, {userName.split(' ')[0]}
              </h1>
              <p className="text-muted-foreground mt-2 text-lg">
                Manage AI-powered interviews, track candidates, and make data-driven hiring decisions.
              </p>
            </div>
            <Button variant="hero" size="lg" className="shadow-glow transition-all hover:scale-105 active:scale-95" onClick={() => navigate("/dashboard/recruiter/sessions/new")}>
              <Plus className="w-5 h-5 mr-2" />
              New Interview
            </Button>
          </div>
        </div>
        <RecruiterOverview />
      </>
    );
  };

  return (
    <DashboardLayout navItems={navItems} userRole="recruiter" userName={userName}>
      {renderContent()}
    </DashboardLayout>
  );
};

export default RecruiterDashboard;
