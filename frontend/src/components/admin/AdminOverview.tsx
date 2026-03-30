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
    TrendingUp,
    Target,
    BookOpen,
    Bell
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAdminNotifications } from "@/hooks/use-admin-notifications";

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
            const [profilesRes, rolesRes, invitationsRes, sessionsRes, questionsRes] = await Promise.all([
                supabase.from('profiles').select('user_id', { count: 'exact' }),
                supabase.from('user_roles').select('user_id').eq('role', 'admin'),
                supabase.from('recruiter_invitations').select('id', { count: 'exact' }).eq('status', 'pending'),
                supabase.from('interview_sessions').select('id', { count: 'exact' }),
                supabase.from('questions').select('id', { count: 'exact' })
            ]);
        
            const adminIds = new Set((rolesRes.data || []).map(r => r.user_id));
            const totalUsers = (profilesRes.count || 0) - adminIds.size;

            setStats({
                totalUsers: totalUsers > 0 ? totalUsers : 0,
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
        // Navigate to approvals page for role selection
        navigate("/dashboard/admin/approvals");
    };

    const handleReject = async (id: string) => {
        try {
            const { data: { user } } = await supabase.auth.getUser();

            const { error } = await supabase
                .from('recruiter_invitations')
                .update({
                    status: 'rejected',
                    reviewed_at: new Date().toISOString(),
                    reviewed_by: user?.id || null
                })
                .eq('id', id);

            if (error) throw error;

            setPendingRecruiters(pendingRecruiters.filter(r => r.id !== id));
            setStats(prev => ({ ...prev, pendingApprovals: prev.pendingApprovals - 1 }));
        } catch (error) {
            console.error('Error rejecting recruiter:', error);
        }
    };

    return (
        <div className="space-y-8">
            {/* Header with gradient */}
            <div className="relative">
                <div className="absolute inset-0 bg-gradient-to-r from-indigo/10 via-accent/5 to-transparent rounded-2xl blur-3xl -z-10" />
                <div className="relative flex items-center justify-between">
                    <div>
                        <h1 className="text-3xl sm:text-4xl font-bold text-foreground bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text">
                            Admin Dashboard
                        </h1>
                        <p className="text-muted-foreground mt-2 text-lg">
                            Manage users, approvals, and platform settings.
                        </p>
                    </div>
                    {stats.pendingApprovals > 0 && (
                        <div className="flex items-center gap-2 bg-amber-500/10 border border-amber-500/20 px-4 py-2 rounded-full animate-pulse">
                            <Bell className="w-4 h-4 text-amber-600" />
                            <span className="text-sm font-medium text-amber-700">
                                {stats.pendingApprovals} Recruiter Approval{stats.pendingApprovals !== 1 ? 's' : ''} Pending
                            </span>
                        </div>
                    )}
                </div>
            </div>

            {/* Quick Stats with glass effect */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <Card className="hover:shadow-large transition-all duration-300 border-indigo/20 bg-gradient-to-br from-background to-indigo/5 backdrop-blur-sm">
                    <CardContent className="pt-6">
                        <div className="flex items-center gap-4">
                            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-indigo/20 to-indigo/10 border border-indigo/20 flex items-center justify-center shadow-glow-sm">
                                <Users className="w-6 h-6 text-indigo" />
                            </div>
                            <div>
                                <p className="text-sm text-muted-foreground font-medium">Total Users</p>
                                <p className="text-3xl font-bold text-foreground mt-1">{stats.totalUsers}</p>
                            </div>
                        </div>
                    </CardContent>
                </Card>
                <Card className="hover:shadow-large transition-all duration-300 border-amber/20 bg-gradient-to-br from-background to-amber/5 backdrop-blur-sm">
                    <CardContent className="pt-6">
                        <div className="flex items-center gap-4">
                            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-amber/20 to-amber/10 border border-amber/20 flex items-center justify-center shadow-glow-sm">
                                <Clock className="w-6 h-6 text-amber-600" />
                            </div>
                            <div>
                                <p className="text-sm text-muted-foreground font-medium">Pending Approvals</p>
                                <p className="text-3xl font-bold text-foreground mt-1">{stats.pendingApprovals}</p>
                            </div>
                        </div>
                    </CardContent>
                </Card>
                <Card className="hover:shadow-large transition-all duration-300 border-accent/20 bg-gradient-to-br from-background to-accent/5 backdrop-blur-sm">
                    <CardContent className="pt-6">
                        <div className="flex items-center gap-4">
                            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-accent/20 to-accent/10 border border-accent/20 flex items-center justify-center shadow-glow-sm">
                                <Video className="w-6 h-6 text-accent-foreground" />
                            </div>
                            <div>
                                <p className="text-sm text-muted-foreground font-medium">Total Sessions</p>
                                <p className="text-3xl font-bold text-foreground mt-1">{stats.totalSessions}</p>
                            </div>
                        </div>
                    </CardContent>
                </Card>
                <Card className="hover:shadow-large transition-all duration-300 border-emerald/20 bg-gradient-to-br from-background to-emerald/5 backdrop-blur-sm">
                    <CardContent className="pt-6">
                        <div className="flex items-center gap-4">
                            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald/20 to-emerald/10 border border-emerald/20 flex items-center justify-center shadow-glow-sm">
                                <FileQuestion className="w-6 h-6 text-emerald-600" />
                            </div>
                            <div>
                                <p className="text-sm text-muted-foreground font-medium">Questions</p>
                                <p className="text-3xl font-bold text-foreground mt-1">{stats.totalQuestions}</p>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Pending Approvals & Quick Actions */}
            <div className="grid lg:grid-cols-2 gap-6">
                {/* Pending Recruiter Approvals */}
                <Card className="border-indigo/10 bg-background/40 backdrop-blur-md overflow-hidden relative">
                    <div className="absolute inset-0 bg-gradient-to-br from-indigo/5 via-transparent to-transparent pointer-events-none" />
                    <CardHeader className="flex flex-row items-center justify-between border-b border-indigo/5 pb-4">
                        <div>
                            <CardTitle className="text-xl font-bold">Pending Recruiter Approvals</CardTitle>
                            <CardDescription className="text-muted-foreground">Review and approve new accounts</CardDescription>
                        </div>
                        <Button variant="ghost" size="sm" className="hover:bg-indigo/10 hover:text-indigo" onClick={() => navigate("/dashboard/admin/approvals")}>
                            View all
                            <ArrowRight className="w-4 h-4 ml-1" />
                        </Button>
                    </CardHeader>
                    <CardContent className="pt-6 relative z-10">
                        {pendingRecruiters.length === 0 ? (
                            <div className="text-center py-12 text-muted-foreground">
                                <div className="w-16 h-16 rounded-full bg-emerald-500/5 border border-emerald-500/10 flex items-center justify-center mx-auto mb-4">
                                    <CheckCircle className="w-8 h-8 text-emerald-500 opacity-30" />
                                </div>
                                <p className="font-bold text-foreground/70">No pending approvals</p>
                                <p className="text-sm mt-1">All requests have been processed</p>
                            </div>
                        ) : (
                            <div className="space-y-4">
                                {pendingRecruiters.map((recruiter) => (
                                    <div
                                        key={recruiter.id}
                                        className="p-5 rounded-xl border border-indigo/5 bg-background/50 backdrop-blur-sm hover:border-indigo/20 hover:shadow-soft transition-all duration-300 group"
                                    >
                                        <div className="flex items-start justify-between mb-4">
                                            <div>
                                                <p className="font-bold text-foreground text-lg group-hover:text-indigo transition-colors">{recruiter.name}</p>
                                                <p className="text-sm text-muted-foreground mt-1 font-medium">{recruiter.email}</p>
                                                {recruiter.company_name && (
                                                    <div className="mt-3 inline-flex items-center gap-2 px-2 py-0.5 rounded bg-indigo/5 text-[10px] font-bold text-indigo uppercase tracking-wider">
                                                        <Shield className="w-3 h-3" />
                                                        {recruiter.company_name}
                                                    </div>
                                                )}
                                            </div>
                                            <span className="text-[11px] font-bold text-muted-foreground/50 uppercase tracking-tighter">
                                                {new Date(recruiter.created_at).toLocaleDateString()}
                                            </span>
                                        </div>
                                        <div className="flex gap-4">
                                            <Button
                                                variant="hero"
                                                size="sm"
                                                className="flex-1 shadow-glow font-bold"
                                                onClick={() => handleApprove(recruiter.id, recruiter.user_id)}
                                            >
                                                <CheckCircle className="w-4 h-4 mr-2" />
                                                Approve
                                            </Button>
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                className="flex-1 border-indigo/10 hover:bg-destructive/10 hover:text-destructive hover:border-destructive/30 font-bold"
                                                onClick={() => handleReject(recruiter.id)}
                                            >
                                                <XCircle className="w-4 h-4 mr-2" />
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
                <Card className="border-indigo/10 bg-background/40 backdrop-blur-md overflow-hidden relative">
                    <div className="absolute inset-0 bg-gradient-to-tr from-accent/5 via-transparent to-transparent pointer-events-none" />
                    <CardHeader className="border-b border-indigo/5 pb-4">
                        <CardTitle className="text-xl font-bold">Quick Actions</CardTitle>
                        <CardDescription className="text-muted-foreground">Manage platform resources</CardDescription>
                    </CardHeader>
                    <CardContent className="pt-6 relative z-10">
                        <div className="grid grid-cols-2 gap-4">
                            {[
                                { label: "Manage Users", icon: Users, path: "/dashboard/admin/users" },
                                { label: "Role Assignments", icon: Target, path: "/dashboard/admin/assignments" },
                                { label: "View Sessions", icon: Video, path: "/dashboard/admin/sessions" },
                                { label: "Question Bank", icon: FileQuestion, path: "/dashboard/admin/questions" },
                                { label: "Learning Materials", icon: BookOpen, path: "/dashboard/admin/materials" },
                                { label: "Platform Analytics", icon: BarChart3, path: "/dashboard/admin/analytics", span: "col-span-2" }
                            ].map((action) => (
                                <Button
                                    key={action.label}
                                    variant="outline"
                                    className={`h-auto py-8 flex-col gap-3 border-indigo/10 bg-background/50 hover:bg-indigo-muted hover:border-indigo/30 hover:shadow-glow transition-all duration-300 group ${action.span || ""}`}
                                    onClick={() => navigate(action.path)}
                                >
                                    <div className="w-12 h-12 rounded-xl bg-indigo/5 border border-indigo/10 flex items-center justify-center group-hover:bg-indigo/10 group-hover:scale-110 transition-all">
                                        <action.icon className="w-6 h-6 text-indigo" />
                                    </div>
                                    <span className="font-bold tracking-tight text-foreground/80 group-hover:text-indigo transition-colors">{action.label}</span>
                                </Button>
                            ))}
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Recent Platform Activity */}
            <Card className="border-border/50 bg-gradient-to-br from-background via-background to-indigo/5 backdrop-blur-sm">
                <CardHeader>
                    <CardTitle className="text-xl">Platform Overview</CardTitle>
                    <CardDescription>Key metrics and recent activity</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div className="p-6 rounded-xl bg-gradient-to-br from-emerald/10 to-emerald/5 border border-emerald/20 backdrop-blur-sm hover:shadow-medium transition-all duration-300">
                            <div className="flex items-center gap-3 mb-3">
                                <div className="w-10 h-10 rounded-lg bg-emerald/20 border border-emerald/30 flex items-center justify-center">
                                    <TrendingUp className="w-5 h-5 text-emerald-600" />
                                </div>
                                <span className="text-sm font-semibold text-foreground">User Growth</span>
                            </div>
                            <p className="text-3xl font-bold text-foreground mb-1">{stats.totalUsers}</p>
                            <p className="text-xs text-muted-foreground">Total registered users</p>
                        </div>
                        <div className="p-6 rounded-xl bg-gradient-to-br from-indigo/10 to-indigo/5 border border-indigo/20 backdrop-blur-sm hover:shadow-medium transition-all duration-300">
                            <div className="flex items-center gap-3 mb-3">
                                <div className="w-10 h-10 rounded-lg bg-indigo/20 border border-indigo/30 flex items-center justify-center">
                                    <Video className="w-5 h-5 text-indigo" />
                                </div>
                                <span className="text-sm font-semibold text-foreground">Interview Sessions</span>
                            </div>
                            <p className="text-3xl font-bold text-foreground mb-1">{stats.totalSessions}</p>
                            <p className="text-xs text-muted-foreground">Total sessions conducted</p>
                        </div>
                        <div className="p-6 rounded-xl bg-gradient-to-br from-amber/10 to-amber/5 border border-amber/20 backdrop-blur-sm hover:shadow-medium transition-all duration-300">
                            <div className="flex items-center gap-3 mb-3">
                                <div className="w-10 h-10 rounded-lg bg-amber/20 border border-amber/30 flex items-center justify-center">
                                    <Shield className="w-5 h-5 text-amber-600" />
                                </div>
                                <span className="text-sm font-semibold text-foreground">Pending Reviews</span>
                            </div>
                            <p className="text-3xl font-bold text-foreground mb-1">{stats.pendingApprovals}</p>
                            <p className="text-xs text-muted-foreground">Recruiter applications</p>
                        </div>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
};

export default AdminOverview;
