import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Index from "./pages/Index";
import Auth from "./pages/Auth";
import PendingApproval from "./pages/PendingApproval";
import CandidateDashboard from "./pages/dashboard/CandidateDashboard";
import RecruiterDashboard from "./pages/dashboard/RecruiterDashboard";
import AdminDashboard from "./pages/dashboard/AdminDashboard";
import InterviewSession from "./pages/interview/InterviewSession";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/auth" element={<Auth />} />
          <Route path="/admin/login" element={<Auth />} />
          <Route path="/pending-approval" element={<PendingApproval />} />
          
          {/* Candidate Routes */}
          <Route path="/dashboard/candidate" element={<CandidateDashboard />} />
          <Route path="/dashboard/candidate/interview" element={<InterviewSession />} />
          <Route path="/dashboard/candidate/history" element={<CandidateDashboard />} />
          <Route path="/dashboard/candidate/performance" element={<CandidateDashboard />} />
          <Route path="/dashboard/candidate/resources" element={<CandidateDashboard />} />
          <Route path="/dashboard/candidate/settings" element={<CandidateDashboard />} />
          
          {/* Recruiter Routes */}
          <Route path="/dashboard/recruiter" element={<RecruiterDashboard />} />
          <Route path="/dashboard/recruiter/sessions" element={<RecruiterDashboard />} />
          <Route path="/dashboard/recruiter/sessions/new" element={<RecruiterDashboard />} />
          <Route path="/dashboard/recruiter/candidates" element={<RecruiterDashboard />} />
          <Route path="/dashboard/recruiter/analytics" element={<RecruiterDashboard />} />
          <Route path="/dashboard/recruiter/settings" element={<RecruiterDashboard />} />
          
          {/* Admin Routes */}
          <Route path="/dashboard/admin" element={<AdminDashboard />} />
          <Route path="/dashboard/admin/users" element={<AdminDashboard />} />
          <Route path="/dashboard/admin/approvals" element={<AdminDashboard />} />
          <Route path="/dashboard/admin/sessions" element={<AdminDashboard />} />
          <Route path="/dashboard/admin/questions" element={<AdminDashboard />} />
          <Route path="/dashboard/admin/analytics" element={<AdminDashboard />} />
          <Route path="/dashboard/admin/settings" element={<AdminDashboard />} />
          
          {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
