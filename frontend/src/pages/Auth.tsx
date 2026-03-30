import { useState, useEffect } from "react";
import { Link, useSearchParams, useNavigate, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  ArrowLeft,
  Mail,
  Lock,
  User,
  Building2,
  GraduationCap,
  Eye,
  EyeOff,
  AlertCircle,
  Loader2
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import heroBg from "@/assets/hero-bg.jpg";

type AuthMode = "signin" | "signup";
type UserRole = "candidate" | "recruiter";

const Auth = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();
  const isAdminLogin = location.pathname === "/admin/login";

  const [mode, setMode] = useState<AuthMode>(
    searchParams.get("mode") === "signup" ? "signup" : "signin"
  );
  const [role, setRole] = useState<UserRole>(
    (searchParams.get("role") as UserRole) || "candidate"
  );
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isCheckingSession, setIsCheckingSession] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Form state
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    company: "",
    reason: ""
  });

  useEffect(() => {
    const modeParam = searchParams.get("mode");
    const roleParam = searchParams.get("role") as UserRole;
    if (modeParam === "signup") setMode("signup");
    if (roleParam) setRole(roleParam);
  }, [searchParams]);

  // Check for existing session — only redirect if user didn't intentionally log out
  useEffect(() => {
    const checkSession = async () => {
      // If user just logged out, don't auto-redirect
      const justLoggedOut = sessionStorage.getItem('prevue_logged_out');
      if (justLoggedOut) {
        sessionStorage.removeItem('prevue_logged_out');
        setIsCheckingSession(false);
        return;
      }

      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        redirectToCorrectDashboard(session.user.id);
      } else {
        setIsCheckingSession(false);
      }
    };
    checkSession();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (event === 'SIGNED_IN' && session) {
          redirectToCorrectDashboard(session.user.id);
        } else if (event === 'SIGNED_OUT') {
          setIsCheckingSession(false);
        }
      }
    );

    return () => subscription.unsubscribe();
  }, []);

  const redirectToCorrectDashboard = async (userId: string) => {
    try {
      const { data: roles, error } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', userId);

      if (error) throw error;

      if (roles && roles.length > 0) {
        // Prioritize roles: highest (admin) to lowest (candidate)
        const rolePriority: Record<string, number> = { admin: 3, recruiter: 2, candidate: 1 };
        const bestRole = roles.reduce((prev, curr) =>
          (rolePriority[curr.role] || 0) > (rolePriority[prev.role] || 0) ? curr : prev
        );

        const rolePath = bestRole.role === 'admin' ? 'admin' : bestRole.role === 'recruiter' ? 'recruiter' : 'candidate';

        // Check if recruiter is approved
        if (bestRole.role === 'recruiter') {
          const { data: profile } = await supabase
            .from('profiles')
            .select('is_approved')
            .eq('user_id', userId)
            .single();

          if (!profile?.is_approved) {
            navigate('/pending-approval');
            return;
          }
        }

        navigate(`/dashboard/${rolePath}`);
      } else {
        navigate('/dashboard/candidate');
      }
    } catch (error) {
      console.error('Error getting user role:', error);
      navigate('/dashboard/candidate');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      if (mode === "signup") {
        // Sign up
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: formData.email,
          password: formData.password,
          options: {
            emailRedirectTo: `${window.location.origin}/`,
            data: {
              full_name: formData.name,
              role: role
            }
          }
        });

        if (signUpError) {
          if (signUpError.message.includes('already registered')) {
            throw new Error('This email is already registered. Please sign in instead.');
          }
          throw signUpError;
        }

        if (data.user) {
          // Update profile with name
          await supabase
            .from('profiles')
            .update({ full_name: formData.name })
            .eq('user_id', data.user.id);

          // If recruiter, create invitation request
          if (role === "recruiter") {
            await supabase
              .from('recruiter_invitations')
              .insert({
                user_id: data.user.id,
                company_name: formData.company,
                reason: formData.reason,
                status: 'pending'
              });

            toast({
              title: "Account Created",
              description: "Your recruiter account is pending admin approval.",
            });
            navigate("/pending-approval");
          } else {
            toast({
              title: "Account Created",
              description: "Welcome to PreVue!",
            });
            navigate("/dashboard/candidate");
          }
        }
      } else {
        // Sign in
        const { data, error: signInError } = await supabase.auth.signInWithPassword({
          email: formData.email,
          password: formData.password
        });

        if (signInError) {
          if (signInError.message.includes('Invalid login credentials')) {
            throw new Error('Invalid email or password. Please try again.');
          }
          throw signInError;
        }

        if (data.user) {
          // Check role and redirect
          const { data: userRole } = await supabase
            .from('user_roles')
            .select('role')
            .eq('user_id', data.user.id)
            .single();

          // Admin login validation
          if (isAdminLogin) {
            if (!userRole) {
              await supabase.auth.signOut();
              throw new Error('Your account has no role assigned. Please contact a system administrator.');
            }
            if (userRole.role !== 'admin') {
              await supabase.auth.signOut();
              throw new Error(`Access denied. Your account has the '${userRole.role}' role, but 'admin' is required for this portal.`);
            }
          }

          toast({
            title: "Welcome back!",
            description: "Successfully signed in.",
          });

          await redirectToCorrectDashboard(data.user.id);
        }
      }
    } catch (err: any) {
      console.error('Auth error:', err);
      setError(err.message || "Authentication failed. Please try again.");
    } finally {
      setIsLoading(false);
    }

  };

  if (isCheckingSession) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center space-y-4">
          <Loader2 className="w-8 h-8 animate-spin text-indigo mx-auto" />
          <p className="text-muted-foreground text-sm">Checking session...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex">
      {/* Left Panel - Branding with background image */}
      <div className="hidden lg:flex lg:w-1/2 relative p-12 flex-col justify-between overflow-hidden">
        <div
          className="absolute inset-0 bg-cover bg-center bg-no-repeat"
          style={{ backgroundImage: `url(${heroBg})` }}
        />
        <div className="absolute inset-0 bg-navy/80" />

        <div className="relative z-10">
          <Link to="/" className="inline-flex items-center gap-2 text-white/80 hover:text-white transition-colors">
            <ArrowLeft className="w-4 h-4" />
            <span className="text-sm font-medium">Back to home</span>
          </Link>
        </div>

        <div className="max-w-md relative z-10">
          <div className="flex items-center gap-3 mb-8">
            <div className="w-14 h-14 bg-white/10 backdrop-blur-md rounded-xl flex items-center justify-center border border-white/20">
              <span className="text-white font-bold text-2xl">P</span>
            </div>
            <span className="text-3xl font-bold text-white">PreVue</span>
          </div>

          <h1 className="text-4xl font-bold text-white mb-4 leading-tight">
            {isAdminLogin ? "Admin Portal" : "AI-Driven Interview Intelligence"}
          </h1>
          <p className="text-white/70 leading-relaxed text-lg">
            {isAdminLogin
              ? "Secure access for platform administrators to manage users, sessions, and system settings."
              : "Experience adaptive, fair, and data-driven interview simulations. Join thousands of candidates and recruiters transforming the hiring process."}
          </p>

          {/* Stats */}
          {!isAdminLogin && (
            <div className="mt-10 grid grid-cols-3 gap-4">
              {[
                { value: '10+', label: 'Users' },
                { value: '50+', label: 'Interviews' },
                { value: '95%', label: 'Satisfaction' }
              ].map((stat, idx) => (
                <div key={idx} className="p-3 rounded-lg bg-white/5 backdrop-blur-sm border border-white/10">
                  <p className="text-xl font-bold text-white">{stat.value}</p>
                  <p className="text-xs text-white/50">{stat.label}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="text-sm text-white/40 relative z-10">
          © {new Date().getFullYear()} PreVue. All rights reserved.
        </div>
      </div>

      {/* Right Panel - Auth Form */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-12 bg-background">
        <div className="w-full max-w-md">
          {/* Mobile Logo */}
          <div className="lg:hidden mb-8">
            <Link to="/" className="inline-flex items-center gap-2 mb-6 text-muted-foreground hover:text-foreground transition-colors">
              <ArrowLeft className="w-4 h-4" />
              <span className="text-sm font-medium">Back to home</span>
            </Link>
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 bg-indigo rounded-lg flex items-center justify-center">
                <span className="text-white font-bold">P</span>
              </div>
              <span className="text-xl font-semibold text-foreground">PreVue</span>
            </div>
          </div>

          {/* Header */}
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-foreground mb-2">
              {isAdminLogin ? "Admin Sign In" : mode === "signin" ? "Welcome back" : "Create your account"}
            </h2>
            <p className="text-muted-foreground">
              {isAdminLogin
                ? "Enter your admin credentials to continue"
                : mode === "signin"
                  ? "Sign in to continue to your dashboard"
                  : "Get started with PreVue today"}
            </p>
          </div>

          {/* Role Selection (Signup only, non-admin) */}
          {mode === "signup" && !isAdminLogin && (
            <div className="mb-6">
              <Label className="text-sm font-medium text-foreground mb-3 block">
                I am a
              </Label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setRole("candidate")}
                  className={`p-4 rounded-xl border-2 transition-all ${role === "candidate"
                    ? "border-indigo bg-indigo-muted"
                    : "border-border hover:border-muted-foreground/30"
                    }`}
                >
                  <GraduationCap className={`w-6 h-6 mx-auto mb-2 ${role === "candidate" ? "text-indigo" : "text-muted-foreground"
                    }`} />
                  <div className={`text-sm font-medium ${role === "candidate" ? "text-foreground" : "text-muted-foreground"
                    }`}>
                    Candidate
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setRole("recruiter")}
                  className={`p-4 rounded-xl border-2 transition-all ${role === "recruiter"
                    ? "border-indigo bg-indigo-muted"
                    : "border-border hover:border-muted-foreground/30"
                    }`}
                >
                  <Building2 className={`w-6 h-6 mx-auto mb-2 ${role === "recruiter" ? "text-indigo" : "text-muted-foreground"
                    }`} />
                  <div className={`text-sm font-medium ${role === "recruiter" ? "text-foreground" : "text-muted-foreground"
                    }`}>
                    Recruiter
                  </div>
                </button>
              </div>
              {role === "recruiter" && (
                <p className="mt-3 text-xs text-muted-foreground">
                  Recruiter accounts require admin approval before activation.
                </p>
              )}
            </div>
          )}

          {/* Error Message */}
          {error && (
            <div className="mb-6 p-4 rounded-lg bg-destructive/10 border border-destructive/20 flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-destructive shrink-0 mt-0.5" />
              <p className="text-sm text-destructive">{error}</p>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "signup" && !isAdminLogin && (
              <div className="space-y-2">
                <Label htmlFor="name">Full Name</Label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    id="name"
                    type="text"
                    placeholder="John Doe"
                    className="pl-10"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                  />
                </div>
              </div>
            )}

            {mode === "signup" && role === "recruiter" && !isAdminLogin && (
              <>
                <div className="space-y-2">
                  <Label htmlFor="company">Company Name</Label>
                  <div className="relative">
                    <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      id="company"
                      type="text"
                      placeholder="Acme Inc."
                      className="pl-10"
                      value={formData.company}
                      onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                      required
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="reason">Why do you want to use PreVue?</Label>
                  <Textarea
                    id="reason"
                    placeholder="Briefly describe your hiring needs..."
                    value={formData.reason}
                    onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                    className="min-h-[80px]"
                  />
                </div>
              </>
            )}

            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  id="email"
                  type="email"
                  placeholder="you@example.com"
                  className="pl-10"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  className="pl-10 pr-10"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  required
                  minLength={6}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <Button
              type="submit"
              variant="hero"
              className="w-full"
              size="lg"
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Please wait...
                </>
              ) : (
                mode === "signin" ? "Sign In" : "Create Account"
              )}
            </Button>
          </form>

          {/* Toggle Mode */}
          {!isAdminLogin && (
            <p className="mt-6 text-center text-sm text-muted-foreground">
              {mode === "signin" ? (
                <>
                  Don't have an account?{" "}
                  <button
                    type="button"
                    onClick={() => setMode("signup")}
                    className="text-indigo hover:underline font-medium"
                  >
                    Sign up
                  </button>
                </>
              ) : (
                <>
                  Already have an account?{" "}
                  <button
                    type="button"
                    onClick={() => setMode("signin")}
                    className="text-indigo hover:underline font-medium"
                  >
                    Sign in
                  </button>
                </>
              )}
            </p>
          )}

          {/* Admin Login Link */}
          {mode === "signin" && !isAdminLogin && (
            <p className="mt-4 text-center text-xs text-muted-foreground">
              <Link to="/admin/login" className="hover:underline">
                Admin login
              </Link>
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default Auth;
