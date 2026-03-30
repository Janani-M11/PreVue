import { 
  LayoutDashboard, 
  Play, 
  History, 
  BarChart3, 
  BookOpen,
  Settings,
  ArrowRight,
  Clock,
  TrendingUp,
  Target,
  Zap
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import { useNavigate } from "react-router-dom";

const navItems = [
  { icon: LayoutDashboard, label: "Dashboard", href: "/dashboard/candidate" },
  { icon: Play, label: "Start Interview", href: "/dashboard/candidate/interview" },
  { icon: History, label: "Interview History", href: "/dashboard/candidate/history" },
  { icon: BarChart3, label: "Performance", href: "/dashboard/candidate/performance" },
  { icon: BookOpen, label: "Resources", href: "/dashboard/candidate/resources" },
  { icon: Settings, label: "Settings", href: "/dashboard/candidate/settings" },
];

const difficultyLevels = [
  { 
    level: "Easy", 
    description: "Great for beginners or warm-up practice",
    color: "bg-emerald-500/10 text-emerald-600 border-emerald-200"
  },
  { 
    level: "Medium", 
    description: "Standard interview difficulty",
    color: "bg-amber-500/10 text-amber-600 border-amber-200"
  },
  { 
    level: "Hard", 
    description: "Challenging questions for experienced candidates",
    color: "bg-rose-500/10 text-rose-600 border-rose-200"
  },
  { 
    level: "Adaptive", 
    description: "AI adjusts difficulty based on your responses",
    color: "bg-indigo/10 text-indigo border-indigo/20"
  },
];

const recentInterviews = [
  { role: "Software Engineer", date: "2 days ago", score: 85, status: "completed" },
  { role: "Product Manager", date: "5 days ago", score: 72, status: "completed" },
  { role: "Data Analyst", date: "1 week ago", score: 91, status: "completed" },
];

const CandidateDashboard = () => {
  const navigate = useNavigate();

  return (
    <DashboardLayout navItems={navItems} userRole="candidate" userName="Alex Johnson">
      <div className="space-y-8">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold text-foreground">Welcome back, Alex</h1>
          <p className="text-muted-foreground mt-1">
            Ready to practice? Your next interview is just a click away.
          </p>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-lg bg-indigo-muted flex items-center justify-center">
                  <Target className="w-5 h-5 text-indigo" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Interviews Completed</p>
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
                  <p className="text-sm text-muted-foreground">Average Score</p>
                  <p className="text-2xl font-bold text-foreground">82%</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-lg bg-secondary flex items-center justify-center">
                  <Clock className="w-5 h-5 text-foreground" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Practice Time</p>
                  <p className="text-2xl font-bold text-foreground">4.5h</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-lg bg-secondary flex items-center justify-center">
                  <Zap className="w-5 h-5 text-foreground" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Current Streak</p>
                  <p className="text-2xl font-bold text-foreground">5 days</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Start Interview Section */}
        <Card>
          <CardHeader>
            <CardTitle>Start Mock Interview</CardTitle>
            <CardDescription>Choose your difficulty level and begin practicing</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {difficultyLevels.map((item) => (
                <button
                  key={item.level}
                  onClick={() => navigate(`/dashboard/candidate/interview?difficulty=${item.level.toLowerCase()}`)}
                  className={`p-4 rounded-xl border-2 text-left transition-all hover:shadow-medium ${item.color}`}
                >
                  <h3 className="font-semibold mb-1">{item.level}</h3>
                  <p className="text-xs opacity-80">{item.description}</p>
                </button>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Recent Interviews & Recommendations */}
        <div className="grid lg:grid-cols-2 gap-6">
          {/* Recent Interviews */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Recent Interviews</CardTitle>
                <CardDescription>Your latest practice sessions</CardDescription>
              </div>
              <Button variant="ghost" size="sm" onClick={() => navigate("/dashboard/candidate/history")}>
                View all
                <ArrowRight className="w-4 h-4 ml-1" />
              </Button>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {recentInterviews.map((interview, index) => (
                  <div key={index} className="flex items-center justify-between p-3 rounded-lg bg-secondary/50">
                    <div>
                      <p className="font-medium text-foreground">{interview.role}</p>
                      <p className="text-sm text-muted-foreground">{interview.date}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-foreground">{interview.score}%</p>
                      <p className="text-xs text-muted-foreground capitalize">{interview.status}</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Improvement Tips */}
          <Card>
            <CardHeader>
              <CardTitle>Improvement Insights</CardTitle>
              <CardDescription>Areas to focus on based on your performance</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="p-4 rounded-lg border border-border">
                  <div className="flex items-start gap-3">
                    <div className="w-2 h-2 rounded-full bg-amber-500 mt-2" />
                    <div>
                      <p className="font-medium text-foreground">Technical Depth</p>
                      <p className="text-sm text-muted-foreground">
                        Consider providing more detailed explanations in system design questions.
                      </p>
                    </div>
                  </div>
                </div>
                <div className="p-4 rounded-lg border border-border">
                  <div className="flex items-start gap-3">
                    <div className="w-2 h-2 rounded-full bg-emerald-500 mt-2" />
                    <div>
                      <p className="font-medium text-foreground">Communication</p>
                      <p className="text-sm text-muted-foreground">
                        Great job with structured responses! Keep using the STAR method.
                      </p>
                    </div>
                  </div>
                </div>
                <div className="p-4 rounded-lg border border-border">
                  <div className="flex items-start gap-3">
                    <div className="w-2 h-2 rounded-full bg-indigo mt-2" />
                    <div>
                      <p className="font-medium text-foreground">Problem Solving</p>
                      <p className="text-sm text-muted-foreground">
                        Practice edge cases and error handling scenarios.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default CandidateDashboard;
