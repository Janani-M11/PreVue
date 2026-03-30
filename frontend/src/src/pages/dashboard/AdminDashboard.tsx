import { 
  LayoutDashboard, 
  Users, 
  Shield, 
  Settings,
  FileQuestion,
  BarChart3,
  Video
} from "lucide-react";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import { useLocation } from "react-router-dom";
import UserManagement from "@/components/admin/UserManagement";
import RecruiterApprovals from "@/components/admin/RecruiterApprovals";
import SessionManagement from "@/components/admin/SessionManagement";
import AdminOverview from "@/components/admin/AdminOverview";

const navItems = [
  { icon: LayoutDashboard, label: "Dashboard", href: "/dashboard/admin" },
  { icon: Users, label: "User Management", href: "/dashboard/admin/users" },
  { icon: Shield, label: "Recruiter Approvals", href: "/dashboard/admin/approvals" },
  { icon: Video, label: "Sessions", href: "/dashboard/admin/sessions" },
  { icon: FileQuestion, label: "Question Bank", href: "/dashboard/admin/questions" },
  { icon: BarChart3, label: "Platform Analytics", href: "/dashboard/admin/analytics" },
  { icon: Settings, label: "Settings", href: "/dashboard/admin/settings" },
];

const AdminDashboard = () => {
  const location = useLocation();
  const currentPath = location.pathname;

  const renderContent = () => {
    switch (currentPath) {
      case '/dashboard/admin/users':
        return <UserManagement />;
      case '/dashboard/admin/approvals':
        return <RecruiterApprovals />;
      case '/dashboard/admin/sessions':
        return <SessionManagement />;
      case '/dashboard/admin/questions':
        return (
          <div className="text-center py-12 text-muted-foreground">
            <FileQuestion className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p className="text-lg font-medium">Question Bank</p>
            <p className="text-sm">Manage interview questions coming soon</p>
          </div>
        );
      case '/dashboard/admin/analytics':
        return (
          <div className="text-center py-12 text-muted-foreground">
            <BarChart3 className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p className="text-lg font-medium">Platform Analytics</p>
            <p className="text-sm">Analytics dashboard coming soon</p>
          </div>
        );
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
    <DashboardLayout navItems={navItems} userRole="admin" userName="System Admin">
      {renderContent()}
    </DashboardLayout>
  );
};

export default AdminDashboard;
