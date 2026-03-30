import { useState, useEffect } from "react";
import { 
  Users, 
  Shield, 
  FileQuestion,
  BarChart3,
  CheckCircle,
  XCircle,
  Clock,
  ArrowRight,
  Video,
  TrendingUp
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";

const AdminOverview = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    totalUsers: 0,
    pendingApprovals: 0,
    totalSessions: 0,
    totalQuestions: 0
  });
  const [recentActivity, setRecentActivity] = useState<any[]>([]);
  const [pendingRecruiters, setPendingRecruiters] = useState<any[]>([]);

  useEffect(() => {
    fetchStats();
    fetchPendingRecruiters();
  }, []);

  const fetchStats = async () => {
    try {
      const [profilesRes, invitationsRes, sessionsRes, questionsRes] = await Promise.all([
        supabase.from('profiles').select('id', { count: 'exact' }),
        supabase.from('recruiter_invitations').select('id', { count: 'exact' }).eq('status', 'pending'),
        supabase.from('interview_sessions').select('id', { count: 'exact' }),
        supabase.from('questions').select('id', { count: 'exact' })
      ]);

      setStats({
        totalUsers: profilesRes.count || 0,
        pendingApprovals: invitationsRes.count || 0,
        totalSessions: sessionsRes.count || 0,
        totalQuestions: questionsRes.count || 0
      });
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  const fetchPendingRecruiters = async () => {
    try {
      const { data: invitations } = await supabase
        .from('recruiter_invitations')
        .select('*')
        .eq('status', 'pending')
        .limit(3)
        .order('created_at', { ascending: false });

      if (invitations) {
        const { data: profiles } = await supabase
          .from('profiles')
          .select('user_id, full_name, email');

        const profileMap = new Map(profiles?.map(p => [p.user_id, { name: p.full_name, email: p.email }]) || []);

        const enriched = invitations.map(inv => ({
          ...inv,
          name: profileMap.get(inv.user_id)?.name || 'Unknown',
          email: profileMap.get(inv.user_id)?.email || 'Unknown'
        }));

        setPendingRecruiters(enriched);
      }
    } catch (error) {
      console.error('Error fetching pending recruiters:', error);
    }
  };

  const handleApprove = async (id: string, userId: string) => {
    try {
      await supabase
        .from('recruiter_invitations')
        .update({ status: 'approved', reviewed_at: new Date().toISOString() })
        .eq('id', id);

      await supabase
        .from('user_roles')
        .update({ role: 'recruiter' })
        .eq('user_id', userId);

      await supabase
        .from('profiles')
        .update({ is_approved: true })
        .eq('user_id', userId);

      setPendingRecruiters(pendingRecruiters.filter(r => r.id !== id));
      setStats(prev => ({ ...prev, pendingApprovals: prev.pendingApprovals - 1 }));
    } catch (error) {
      console.error('Error approving recruiter:', error);
    }
  };

  const handleReject = async (id: string) => {
    try {
      await supabase
        .from('recruiter_invitations')
        .update({ status: 'rejected', reviewed_at: new Date().toISOString() })
        .eq('id', id);

      setPendingRecruiters(pendingRecruiters.filter(r => r.id !== id));
      setStats(prev => ({ ...prev, pendingApprovals: prev.pendingApprovals - 1 }));
    } catch (error) {
      console.error('Error rejecting recruiter:', error);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-foreground">Admin Dashboard</h1>
        <p className="text-muted-foreground mt-1">
          Manage users, approvals, and platform settings.
        </p>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="hover:shadow-medium transition-shadow">
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-lg bg-indigo-muted flex items-center justify-center">
                <Users className="w-5 h-5 text-indigo" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total Users</p>
                <p className="text-2xl font-bold text-foreground">{stats.totalUsers}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="hover:shadow-medium transition-shadow">
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-lg bg-amber-500/10 flex items-center justify-center">
                <Clock className="w-5 h-5 text-amber-600" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Pending Approvals</p>
                <p className="text-2xl font-bold text-foreground">{stats.pendingApprovals}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="hover:shadow-medium transition-shadow">
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-lg bg-secondary flex items-center justify-center">
                <Video className="w-5 h-5 text-foreground" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total Sessions</p>
                <p className="text-2xl font-bold text-foreground">{stats.totalSessions}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="hover:shadow-medium transition-shadow">
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-lg bg-secondary flex items-center justify-center">
                <FileQuestion className="w-5 h-5 text-foreground" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Questions</p>
                <p className="text-2xl font-bold text-foreground">{stats.totalQuestions}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Pending Approvals & Quick Actions */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Pending Recruiter Approvals */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Pending Recruiter Approvals</CardTitle>
              <CardDescription>Review and approve new recruiter accounts</CardDescription>
            </div>
            <Button variant="ghost" size="sm" onClick={() => navigate("/dashboard/admin/approvals")}>
              View all
              <ArrowRight className="w-4 h-4 ml-1" />
            </Button>
          </CardHeader>
          <CardContent>
            {pendingRecruiters.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <CheckCircle className="w-10 h-10 mx-auto mb-3 opacity-50" />
                <p>No pending approvals</p>
              </div>
            ) : (
              <div className="space-y-4">
                {pendingRecruiters.map((recruiter) => (
                  <div key={recruiter.id} className="p-4 rounded-lg border border-border">
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <p className="font-medium text-foreground">{recruiter.name}</p>
                        <p className="text-sm text-muted-foreground">{recruiter.email}</p>
                        {recruiter.company_name && (
                          <p className="text-xs text-muted-foreground mt-1">{recruiter.company_name}</p>
                        )}
                      </div>
                      <span className="text-xs text-muted-foreground">
                        {new Date(recruiter.created_at).toLocaleDateString()}
                      </span>
                    </div>
                    <div className="flex gap-2">
                      <Button 
                        variant="hero" 
                        size="sm" 
                        className="flex-1"
                        onClick={() => handleApprove(recruiter.id, recruiter.user_id)}
                      >
                        <CheckCircle className="w-4 h-4 mr-1" />
                        Approve
                      </Button>
                      <Button 
                        variant="outline" 
                        size="sm" 
                        className="flex-1"
                        onClick={() => handleReject(recruiter.id)}
                      >
                        <XCircle className="w-4 h-4 mr-1" />
                        Reject
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
            <CardDescription>Manage platform resources</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4">
              <Button 
                variant="outline" 
                className="h-auto py-6 flex-col gap-2 hover:bg-indigo-muted hover:border-indigo/30" 
                onClick={() => navigate("/dashboard/admin/users")}
              >
                <Users className="w-6 h-6" />
                <span>Manage Users</span>
              </Button>
              <Button 
                variant="outline" 
                className="h-auto py-6 flex-col gap-2 hover:bg-indigo-muted hover:border-indigo/30" 
                onClick={() => navigate("/dashboard/admin/sessions")}
              >
                <Video className="w-6 h-6" />
                <span>View Sessions</span>
              </Button>
              <Button 
                variant="outline" 
                className="h-auto py-6 flex-col gap-2 hover:bg-indigo-muted hover:border-indigo/30" 
                onClick={() => navigate("/dashboard/admin/questions")}
              >
                <FileQuestion className="w-6 h-6" />
                <span>Question Bank</span>
              </Button>
              <Button 
                variant="outline" 
                className="h-auto py-6 flex-col gap-2 hover:bg-indigo-muted hover:border-indigo/30" 
                onClick={() => navigate("/dashboard/admin/analytics")}
              >
                <BarChart3 className="w-6 h-6" />
                <span>Analytics</span>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Platform Activity */}
      <Card>
        <CardHeader>
          <CardTitle>Platform Overview</CardTitle>
          <CardDescription>Key metrics and recent activity</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-4 rounded-lg bg-secondary/50">
              <div className="flex items-center gap-2 mb-2">
                <TrendingUp className="w-4 h-4 text-emerald-500" />
                <span className="text-sm font-medium text-foreground">User Growth</span>
              </div>
              <p className="text-2xl font-bold text-foreground">{stats.totalUsers}</p>
              <p className="text-xs text-muted-foreground">Total registered users</p>
            </div>
            <div className="p-4 rounded-lg bg-secondary/50">
              <div className="flex items-center gap-2 mb-2">
                <Video className="w-4 h-4 text-indigo" />
                <span className="text-sm font-medium text-foreground">Interview Sessions</span>
              </div>
              <p className="text-2xl font-bold text-foreground">{stats.totalSessions}</p>
              <p className="text-xs text-muted-foreground">Total sessions conducted</p>
            </div>
            <div className="p-4 rounded-lg bg-secondary/50">
              <div className="flex items-center gap-2 mb-2">
                <Shield className="w-4 h-4 text-amber-500" />
                <span className="text-sm font-medium text-foreground">Pending Reviews</span>
              </div>
              <p className="text-2xl font-bold text-foreground">{stats.pendingApprovals}</p>
              <p className="text-xs text-muted-foreground">Recruiter applications</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminOverview;
