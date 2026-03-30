import {
  LayoutDashboard,
  Users,
  Shield,
  Settings,
  FileQuestion,
  BarChart3,
  Video,
  Target,
  BookOpen,
} from "lucide-react";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import { useLocation } from "react-router-dom";
import UserManagement from "@/components/admin/UserManagement";
import RecruiterApprovals from "@/components/admin/RecruiterApprovals";
import SessionManagement from "@/components/admin/SessionManagement";
import AdminOverview from "@/components/admin/AdminOverview";
import CandidateRoleAssignments from "@/components/admin/CandidateRoleAssignments";
import QuestionBank from "@/components/admin/QuestionBank";
import PlatformAnalytics from "@/components/admin/PlatformAnalytics";
import LearningMaterials from "@/components/admin/LearningMaterials";

import { useProfile } from "@/hooks/use-profile";

const navItems = [
  { icon: LayoutDashboard, label: "Dashboard", href: "/dashboard/admin" },
  { icon: Users, label: "User Management", href: "/dashboard/admin/users" },
  { icon: Target, label: "Role Assignments", href: "/dashboard/admin/assignments" },
  { icon: Shield, label: "Recruiter Approvals", href: "/dashboard/admin/approvals" },
  { icon: Video, label: "Sessions", href: "/dashboard/admin/sessions" },
  { icon: FileQuestion, label: "Question Bank", href: "/dashboard/admin/questions" },
  { icon: BarChart3, label: "Platform Analytics", href: "/dashboard/admin/analytics" },
  { icon: BookOpen, label: "Learning Materials", href: "/dashboard/admin/materials" },
  { icon: Settings, label: "Settings", href: "/dashboard/admin/settings" },
];

const AdminDashboard = () => {
  const location = useLocation();
  const currentPath = location.pathname;
  const { profile, loading } = useProfile();

  if (loading) {
    return (
      <DashboardLayout navItems={navItems} userRole="admin" userName="Loading...">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      </DashboardLayout>
    );
  }

  const userName = profile?.full_name || "Admin";

  const renderContent = () => {
    switch (currentPath) {
      case '/dashboard/admin/users':
        return <UserManagement />;
      case '/dashboard/admin/assignments':
        return <CandidateRoleAssignments />;
      case '/dashboard/admin/approvals':
        return <RecruiterApprovals />;
      case '/dashboard/admin/sessions':
        return <SessionManagement />;
      case '/dashboard/admin/questions':
        return <QuestionBank />;
      case '/dashboard/admin/analytics':
        return <PlatformAnalytics />;
      case '/dashboard/admin/materials':
        return <LearningMaterials />;
      case '/dashboard/admin/settings':
        return (
          <div className="text-center py-12 text-muted-foreground">
            <Settings className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p className="text-lg font-medium">Settings</p>
            <p className="text-sm">Platform settings coming soon</p>
          </div>
        );
      default:
        return <AdminOverview />;
    }
  };

  return (
    <DashboardLayout navItems={navItems} userRole="admin" userName={userName}>
      {renderContent()}
    </DashboardLayout>
  );
};

export default AdminDashboard;
