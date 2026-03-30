import { useState, useEffect } from "react";
import {
    BarChart3,
    Users,
    Video,
    TrendingUp,
    Target,
    Calendar,
    Award,
    FileQuestion,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    PieChart,
    Pie,
    Cell,
    LineChart,
    Line,
    Legend,
    Area,
    AreaChart,
} from "recharts";

const COLORS = ["#6366f1", "#22c55e", "#f59e0b", "#ef4444", "#8b5cf6"];

interface AnalyticsData {
    totalUsers: number;
    totalCandidates: number;
    totalRecruiters: number;
    totalAdmins: number;
    totalSessions: number;
    completedSessions: number;
    averageScore: number;
    totalQuestions: number;
    userGrowth: Array<{ date: string; count: number }>;
    sessionsByStatus: Array<{ status: string; count: number }>;
    scoreDistribution: Array<{ range: string; count: number }>;
    roleDistribution: Array<{ role: string; count: number }>;
    sessionsOverTime: Array<{ date: string; completed: number; pending: number }>;
}

const PlatformAnalytics = () => {
    const [timeRange, setTimeRange] = useState<string>("30");
    const [loading, setLoading] = useState(true);
    const [data, setData] = useState<AnalyticsData>({
        totalUsers: 0,
        totalCandidates: 0,
        totalRecruiters: 0,
        totalAdmins: 0,
        totalSessions: 0,
        completedSessions: 0,
        averageScore: 0,
        totalQuestions: 0,
        userGrowth: [],
        sessionsByStatus: [],
        scoreDistribution: [],
        roleDistribution: [],
        sessionsOverTime: [],
    });

    useEffect(() => {
        fetchAnalytics();
    }, [timeRange]);

    const fetchAnalytics = async () => {
        setLoading(true);
        try {
            // Fetch all data in parallel
            const [profilesRes, rolesRes, sessionsRes, questionsRes] = await Promise.all([
                supabase.from("profiles").select("*"),
                supabase.from("user_roles").select("*"),
                supabase.from("interview_sessions").select("*"),
                supabase.from("questions").select("id", { count: "exact" }),
            ]);

            const profiles = profilesRes.data || [];
            const roles = rolesRes.data || [];
            const sessions = sessionsRes.data || [];

            // Calculate role counts
            const roleCounts = roles.reduce((acc, r) => {
                acc[r.role] = (acc[r.role] || 0) + 1;
                return acc;
            }, {} as Record<string, number>);

            // Calculate session stats
            const completedSessions = sessions.filter(s => s.status === "completed");
            const scores = completedSessions
                .map(s => s.overall_score)
                .filter((s): s is number => s !== null);
            const avgScore = scores.length > 0
                ? Math.round(scores.reduce  ((a, b) => a + b, 0) / scores.length)
                : 0;

            // Session status distribution
            const statusCounts = sessions.reduce((acc, s) => {
                const status = s.status || "pending";
                acc[status] = (acc[status] || 0) + 1;
                return acc;
            }, {} as Record<string, number>);

            const sessionsByStatus = Object.entries(statusCounts).map(([status, count]) => ({
                status: status.charAt(0).toUpperCase() + status.slice(1).replace("_", " "),
                count: count as number,
            }));

            // Score distribution
            const scoreRanges = [
                { range: "0-20", min: 0, max: 20 },
                { range: "21-40", min: 21, max: 40 },
                { range: "41-60", min: 41, max: 60 },
                { range: "61-80", min: 61, max: 80 },
                { range: "81-100", min: 81, max: 100 },
            ];
            const scoreDistribution = scoreRanges.map(range => ({
                range: range.range,
                count: scores.filter(s => s >= range.min && s <= range.max).length,
            }));

            // Role distribution for pie chart
            const roleDistribution = [
                { role: "Candidates", count: roleCounts.candidate || 0 },
                { role: "Recruiters", count: roleCounts.recruiter || 0 },
                { role: "Admins", count: roleCounts.admin || 0 },
            ].filter(r => r.count > 0);

            // User growth over time (last N days)
            const days = parseInt(timeRange);
            const userGrowth: Array<{ date: string; count: number }> = [];
            const now = new Date();

            for (let i = days - 1; i >= 0; i--) {
                const date = new Date(now);
                date.setDate(date.getDate() - i);
                const dateStr = date.toISOString().split("T")[0];
                const count = profiles.filter(p => {
                    const createdDate = new Date(p.created_at).toISOString().split("T")[0];
                    return createdDate <= dateStr;
                }).length;
                userGrowth.push({
                    date: date.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
                    count,
                });
            }

            // Sessions over time
            const sessionsOverTime: Array<{ date: string; completed: number; pending: number }> = [];
            for (let i = Math.min(days, 14) - 1; i >= 0; i--) {
                const date = new Date(now);
                date.setDate(date.getDate() - i);
                const dateStr = date.toISOString().split("T")[0];

                const daySessions = sessions.filter(s => {
                    const sessionDate = new Date(s.created_at).toISOString().split("T")[0];
                    return sessionDate === dateStr;
                });

                sessionsOverTime.push({
                    date: date.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
                    completed: daySessions.filter(s => s.status === "completed").length,
                    pending: daySessions.filter(s => s.status !== "completed").length,
                });
            }

            setData({
                totalUsers: profiles.length,
                totalCandidates: roleCounts.candidate || 0,
                totalRecruiters: roleCounts.recruiter || 0,
                totalAdmins: roleCounts.admin || 0,
                totalSessions: sessions.length,
                completedSessions: completedSessions.length,
                averageScore: avgScore,
                totalQuestions: questionsRes.count || 0,
                userGrowth,
                sessionsByStatus,
                scoreDistribution,
                roleDistribution,
                sessionsOverTime,
            });
        } catch (error) {
            console.error("Error fetching analytics:", error);
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="space-y-6">
                <div className="flex items-center justify-center min-h-[400px]">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h2 className="text-2xl font-bold text-foreground">Platform Analytics</h2>
                    <p className="text-muted-foreground">
                        Overview of platform performance and user engagement
                    </p>
                </div>
                <Select value={timeRange} onValueChange={setTimeRange}>
                    <SelectTrigger className="w-[180px]">
                        <Calendar className="w-4 h-4 mr-2" />
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="7">Last 7 days</SelectItem>
                        <SelectItem value="30">Last 30 days</SelectItem>
                        <SelectItem value="90">Last 90 days</SelectItem>
                    </SelectContent>
                </Select>
            </div>

            {/* Key Metrics */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <Card className="border-indigo/20 bg-gradient-to-br from-background to-indigo/5">
                    <CardContent className="pt-6">
                        <div className="flex items-center gap-4">
                            <div className="w-12 h-12 rounded-xl bg-indigo/10 border border-indigo/20 flex items-center justify-center">
                                <Users className="w-6 h-6 text-indigo" />
                            </div>
                            <div>
                                <p className="text-sm text-muted-foreground">Total Users</p>
                                <p className="text-3xl font-bold">{data.totalUsers}</p>
                            </div>
                        </div>
                    </CardContent>
                </Card>
                <Card className="border-emerald/20 bg-gradient-to-br from-background to-emerald/5">
                    <CardContent className="pt-6">
                        <div className="flex items-center gap-4">
                            <div className="w-12 h-12 rounded-xl bg-emerald/10 border border-emerald/20 flex items-center justify-center">
                                <Video className="w-6 h-6 text-emerald-600" />
                            </div>
                            <div>
                                <p className="text-sm text-muted-foreground">Sessions</p>
                                <p className="text-3xl font-bold">{data.totalSessions}</p>
                            </div>
                        </div>
                    </CardContent>
                </Card>
                <Card className="border-amber/20 bg-gradient-to-br from-background to-amber/5">
                    <CardContent className="pt-6">
                        <div className="flex items-center gap-4">
                            <div className="w-12 h-12 rounded-xl bg-amber/10 border border-amber/20 flex items-center justify-center">
                                <Award className="w-6 h-6 text-amber-600" />
                            </div>
                            <div>
                                <p className="text-sm text-muted-foreground">Avg Score</p>
                                <p className="text-3xl font-bold">{data.averageScore}%</p>
                            </div>
                        </div>
                    </CardContent>
                </Card>
                <Card className="border-rose/20 bg-gradient-to-br from-background to-rose/5">
                    <CardContent className="pt-6">
                        <div className="flex items-center gap-4">
                            <div className="w-12 h-12 rounded-xl bg-rose/10 border border-rose/20 flex items-center justify-center">
                                <FileQuestion className="w-6 h-6 text-rose-600" />
                            </div>
                            <div>
                                <p className="text-sm text-muted-foreground">Questions</p>
                                <p className="text-3xl font-bold">{data.totalQuestions}</p>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Charts Row 1 */}
            <div className="grid lg:grid-cols-2 gap-6">
                {/* User Growth */}
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <TrendingUp className="w-5 h-5 text-indigo" />
                            User Growth
                        </CardTitle>
                        <CardDescription>Total registered users over time</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="h-[300px]">
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={data.userGrowth}>
                                    <defs>
                                        <linearGradient id="colorUsers" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                                            <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                                    <XAxis dataKey="date" className="text-xs" />
                                    <YAxis className="text-xs" />
                                    <Tooltip
                                        contentStyle={{
                                            backgroundColor: "hsl(var(--popover))",
                                            border: "1px solid hsl(var(--border))",
                                            borderRadius: "8px",
                                        }}
                                    />
                                    <Area
                                        type="monotone"
                                        dataKey="count"
                                        stroke="#6366f1"
                                        fillOpacity={1}
                                        fill="url(#colorUsers)"
                                        strokeWidth={2}
                                    />
                                </AreaChart>
                            </ResponsiveContainer>
                        </div>
                    </CardContent>
                </Card>

                {/* Role Distribution */}
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <Users className="w-5 h-5 text-emerald-600" />
                            User Distribution
                        </CardTitle>
                        <CardDescription>Breakdown by role type</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="h-[300px]">
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie
                                        data={data.roleDistribution}
                                        cx="50%"
                                        cy="50%"
                                        innerRadius={60}
                                        outerRadius={100}
                                        paddingAngle={5}
                                        dataKey="count"
                                        label={({ role, count }) => `${role}: ${count}`}
                                    >
                                        {data.roleDistribution.map((_, index) => (
                                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                        ))}
                                    </Pie>
                                    <Tooltip
                                        contentStyle={{
                                            backgroundColor: "hsl(var(--popover))",
                                            border: "1px solid hsl(var(--border))",
                                            borderRadius: "8px",
                                        }}
                                    />
                                    <Legend />
                                </PieChart>
                            </ResponsiveContainer>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Charts Row 2 */}
            <div className="grid lg:grid-cols-2 gap-6">
                {/* Sessions by Status */}
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <Video className="w-5 h-5 text-amber-600" />
                            Sessions by Status
                        </CardTitle>
                        <CardDescription>Interview session status breakdown</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="h-[300px]">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={data.sessionsByStatus}>
                                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                                    <XAxis dataKey="status" className="text-xs" />
                                    <YAxis className="text-xs" />
                                    <Tooltip
                                        contentStyle={{
                                            backgroundColor: "hsl(var(--popover))",
                                            border: "1px solid hsl(var(--border))",
                                            borderRadius: "8px",
                                        }}
                                    />
                                    <Bar dataKey="count" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </CardContent>
                </Card>

                {/* Score Distribution */}
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <Target className="w-5 h-5 text-rose-600" />
                            Score Distribution
                        </CardTitle>
                        <CardDescription>How candidates are performing</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="h-[300px]">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={data.scoreDistribution}>
                                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                                    <XAxis dataKey="range" className="text-xs" />
                                    <YAxis className="text-xs" />
                                    <Tooltip
                                        contentStyle={{
                                            backgroundColor: "hsl(var(--popover))",
                                            border: "1px solid hsl(var(--border))",
                                            borderRadius: "8px",
                                        }}
                                    />
                                    <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                                        {data.scoreDistribution.map((_, index) => (
                                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                        ))}
                                    </Bar>
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Sessions Over Time */}
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <BarChart3 className="w-5 h-5 text-indigo" />
                        Session Activity
                    </CardTitle>
                    <CardDescription>Daily session activity over the past 2 weeks</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="h-[300px]">
                        <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={data.sessionsOverTime}>
                                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                                <XAxis dataKey="date" className="text-xs" />
                                <YAxis className="text-xs" />
                                <Tooltip
                                    contentStyle={{
                                        backgroundColor: "hsl(var(--popover))",
                                        border: "1px solid hsl(var(--border))",
                                        borderRadius: "8px",
                                    }}
                                />
                                <Legend />
                                <Line
                                    type="monotone"
                                    dataKey="completed"
                                    stroke="#22c55e"
                                    strokeWidth={2}
                                    dot={{ r: 4 }}
                                    name="Completed"
                                />
                                <Line
                                    type="monotone"
                                    dataKey="pending"
                                    stroke="#f59e0b"
                                    strokeWidth={2}
                                    dot={{ r: 4 }}
                                    name="Pending"
                                />
                            </LineChart>
                        </ResponsiveContainer>
                    </div>
                </CardContent>
            </Card>

            {/* Summary Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <Card>
                    <CardContent className="pt-4 pb-4">
                        <p className="text-sm text-muted-foreground">Candidates</p>
                        <p className="text-2xl font-bold">{data.totalCandidates}</p>
                    </CardContent>
                </Card>
                <Card>
                    <CardContent className="pt-4 pb-4">
                        <p className="text-sm text-muted-foreground">Recruiters</p>
                        <p className="text-2xl font-bold">{data.totalRecruiters}</p>
                    </CardContent>
                </Card>
                <Card>
                    <CardContent className="pt-4 pb-4">
                        <p className="text-sm text-muted-foreground">Completed Sessions</p>
                        <p className="text-2xl font-bold">{data.completedSessions}</p>
                    </CardContent>
                </Card>
                <Card>
                    <CardContent className="pt-4 pb-4">
                        <p className="text-sm text-muted-foreground">Completion Rate</p>
                        <p className="text-2xl font-bold">
                            {data.totalSessions > 0
                                ? Math.round((data.completedSessions / data.totalSessions) * 100)
                                : 0}%
                        </p>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
};

export default PlatformAnalytics;
