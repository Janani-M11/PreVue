import { useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Clock, ArrowLeft, Mail, LogOut, CheckCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useRecruiterStatus } from "@/hooks/use-recruiter-status";
import { useProfile } from "@/hooks/use-profile";
import heroBg from "@/assets/hero-bg.jpg";

const PendingApproval = () => {
  const navigate = useNavigate();
  const { profile, loading: profileLoading } = useProfile();
  const { isApproved, isLoading: statusLoading } = useRecruiterStatus(profile?.user_id);

  // Auto-redirect when approved
  useEffect(() => {
    if (!profileLoading && !statusLoading && isApproved) {
      navigate("/dashboard/recruiter");
    }
  }, [isApproved, profileLoading, statusLoading, navigate]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate("/");
  };

  return (
    <div className="min-h-screen relative flex items-center justify-center p-6">
      {/* Background */}
      <div
        className="absolute inset-0 bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: `url(${heroBg})` }}
      />
      <div className="absolute inset-0 bg-navy/90" />

      <div className="max-w-md w-full text-center relative z-10">
        {/* Icon - Glassmorphic */}
        <div className="w-20 h-20 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center mx-auto mb-8">
          <Clock className="w-10 h-10 text-amber-400" />
        </div>

        {/* Content */}
        <h1 className="text-3xl font-bold text-white mb-3">
          Account Pending Approval
        </h1>
        <p className="text-white/70 mb-8 leading-relaxed">
          Thank you for registering as a recruiter. Your account is currently under review.
          Our admin team will verify your information and approve your account within 24-48 hours.
        </p>

        {/* Info Card - Glassmorphic */}
        <div className="p-6 rounded-xl bg-white/5 backdrop-blur-md border border-white/10 mb-8 text-left">
          <h3 className="font-medium text-white mb-4">What happens next?</h3>
          <ul className="space-y-3 text-sm text-white/70">
            <li className="flex items-start gap-3">
              <Mail className="w-4 h-4 text-indigo shrink-0 mt-0.5" />
              <span>You'll receive an email once your account is approved</span>
            </li>
            <li className="flex items-start gap-3">
              <Clock className="w-4 h-4 text-indigo shrink-0 mt-0.5" />
              <span>Approval typically takes 24-48 business hours</span>
            </li>
          </ul>
        </div>

        {/* Actions */}
        <div className="space-y-3">
          <Link to="/">
            <Button variant="hero" className="w-full bg-indigo hover:bg-indigo/90">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Home
            </Button>
          </Link>
          <Button
            variant="ghost"
            className="w-full text-white/70 hover:text-white hover:bg-white/10"
            onClick={handleLogout}
          >
            <LogOut className="w-4 h-4 mr-2" />
            Sign Out
          </Button>
          <p className="text-sm text-white/50">
            Questions? <a href="mailto:support@prevue.ai" className="text-indigo hover:underline">Contact Support</a>
          </p>
        </div>
      </div>
    </div>
  );
};

export default PendingApproval;
