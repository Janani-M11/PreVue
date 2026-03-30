import { 
  LayoutDashboard, 
  Users, 
  Briefcase, 
  BarChart3, 
  Settings,
  Plus,
  ArrowRight,
  UserCheck,
  Clock,
  TrendingUp,
  Calendar
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import { useNavigate } from "react-router-dom";

const navItems = [
  { icon: LayoutDashboard, label: "Dashboard", href: "/dashboard/recruiter" },
  { icon: Briefcase, label: "Interview Sessions", href: "/dashboard/recruiter/sessions" },
  { icon: Users, label: "Candidates", href: "/dashboard/recruiter/candidates" },
  { icon: BarChart3, label: "Analytics", href: "/dashboard/recruiter/analytics" },
  { icon: Settings, label: "Settings", href: "/dashboard/recruiter/settings" },
];

const recentSessions = [
  { 
    role: "Senior Frontend Developer", 
    candidates: 12, 
    completed: 8, 
    status: "active",
    deadline: "Dec 20, 2024"
  },
  { 
    role: "Product Manager", 
    candidates: 8, 
    completed: 8, 
    status: "completed",
    deadline: "Dec 15, 2024"
  },
  { 
    role: "Backend Engineer", 
    candidates: 15, 
    completed: 3, 
    status: "active",
    deadline: "Dec 25, 2024"
  },
];

const topCandidates = [
  { name: "Sarah Chen", role: "Senior Frontend Developer", score: 94, status: "shortlisted" },
  { name: "James Wilson", role: "Senior Frontend Developer", score: 89, status: "pending" },
  { name: "Maria Garcia", role: "Product Manager", score: 87, status: "shortlisted" },
  { name: "David Kim", role: "Backend Engineer", score: 85, status: "pending" },
];

const RecruiterDashboard = () => {
  const navigate = useNavigate();

  return (
    <DashboardLayout navItems={navItems} userRole="recruiter" userName="Emily Parker">
      <div className="space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Recruiter Dashboard</h1>
            <p className="text-muted-foreground mt-1">
              Manage interviews, track candidates, and make data-driven hiring decisions.
            </p>
          </div>
          <Button variant="hero" onClick={() => navigate("/dashboard/recruiter/sessions/new")}>
            <Plus className="w-4 h-4 mr-2" />
            New Interview Session
          </Button>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-lg bg-indigo-muted flex items-center justify-center">
                  <Briefcase className="w-5 h-5 text-indigo" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Active Sessions</p>
                  <p className="text-2xl font-bold text-foreground">5</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-lg bg-secondary flex items-center justify-center">
                  <Users className="w-5 h-5 text-foreground" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Total Candidates</p>
                  <p className="text-2xl font-bold text-foreground">47</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-lg bg-secondary flex items-center justify-center">
                  <UserCheck className="w-5 h-5 text-foreground" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Shortlisted</p>
                  <p className="text-2xl font-bold text-foreground">12</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-lg bg-secondary flex items-center justify-center">
                  <TrendingUp className="w-5 h-5 text-foreground" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Avg. Score</p>
                  <p className="text-2xl font-bold text-foreground">76%</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Sessions & Candidates */}
        <div className="grid lg:grid-cols-2 gap-6">
          {/* Interview Sessions */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Interview Sessions</CardTitle>
                <CardDescription>Active and recent hiring campaigns</CardDescription>
              </div>
              <Button variant="ghost" size="sm" onClick={() => navigate("/dashboard/recruiter/sessions")}>
                View all
                <ArrowRight className="w-4 h-4 ml-1" />
              </Button>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {recentSessions.map((session, index) => (
                  <div key={index} className="p-4 rounded-lg border border-border hover:border-indigo/20 hover:shadow-soft transition-all cursor-pointer">
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <p className="font-medium text-foreground">{session.role}</p>
                        <div className="flex items-center gap-2 mt-1">
                          <Calendar className="w-3 h-3 text-muted-foreground" />
                          <span className="text-xs text-muted-foreground">{session.deadline}</span>
                        </div>
                      </div>
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        session.status === "active" 
                          ? "bg-emerald-500/10 text-emerald-600" 
                          : "bg-secondary text-muted-foreground"
                      }`}>
                        {session.status}
                      </span>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="flex-1 h-2 bg-secondary rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-indigo rounded-full transition-all"
                          style={{ width: `${(session.completed / session.candidates) * 100}%` }}
                        />
                      </div>
                      <span className="text-sm text-muted-foreground whitespace-nowrap">
                        {session.completed}/{session.candidates}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Top Candidates */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Top Candidates</CardTitle>
                <CardDescription>Highest scoring candidates across all sessions</CardDescription>
              </div>
              <Button variant="ghost" size="sm" onClick={() => navigate("/dashboard/recruiter/candidates")}>
                View all
                <ArrowRight className="w-4 h-4 ml-1" />
              </Button>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {topCandidates.map((candidate, index) => (
                  <div key={index} className="flex items-center justify-between p-3 rounded-lg bg-secondary/50">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-secondary flex items-center justify-center text-sm font-medium text-foreground">
                        {candidate.name.split(' ').map(n => n[0]).join('')}
                      </div>
                      <div>
                        <p className="font-medium text-foreground">{candidate.name}</p>
                        <p className="text-xs text-muted-foreground">{candidate.role}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-foreground">{candidate.score}%</p>
                      <span className={`text-xs ${
                        candidate.status === "shortlisted" 
                          ? "text-emerald-600" 
                          : "text-muted-foreground"
                      }`}>
                        {candidate.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions */}
        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Button variant="outline" className="h-auto py-4 flex-col gap-2" onClick={() => navigate("/dashboard/recruiter/sessions/new")}>
                <Plus className="w-5 h-5" />
                <span>Create Session</span>
              </Button>
              <Button variant="outline" className="h-auto py-4 flex-col gap-2" onClick={() => navigate("/dashboard/recruiter/candidates")}>
                <Users className="w-5 h-5" />
                <span>Invite Candidates</span>
              </Button>
              <Button variant="outline" className="h-auto py-4 flex-col gap-2" onClick={() => navigate("/dashboard/recruiter/analytics")}>
                <BarChart3 className="w-5 h-5" />
                <span>View Reports</span>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default RecruiterDashboard;
