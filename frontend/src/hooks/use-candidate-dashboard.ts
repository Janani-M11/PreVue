import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface RecentSession {
  id: string;
  title: string;
  job_role: string | null;
  overall_score: number | null;
  status: string | null;
  completed_at: string | null;
  created_at: string;
}

export interface AssignedRole {
  id: string;
  job_role: string;
  interview_type: string | null;
  round: string | null;
  position: string | null;
  interview_id?: string;
}

export interface CandidateDashboardData {
  recentSessions: RecentSession[];
  assignments: AssignedRole[];
  stats: {
    interviewsCompleted: number;
    averageScore: number | null;
    totalSessions: number;
    assignedRoles: number;
  };
}

export function useCandidateDashboard(userId: string | undefined, userEmail?: string | null) {
  const queryClient = useQueryClient();

  // On mount, sync any pre-registration invitations by calling the backend
  useEffect(() => {
    if (!userId || !userEmail) return;
    const BACKEND_URL = (import.meta as any).env?.VITE_BACKEND_URL || 'http://localhost:3001';
    fetch(`${BACKEND_URL}/api/recruiter/sync-candidate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, email: userEmail }),
    }).then(() => {
      // Invalidate cache so newly-linked recruiter invitations appear immediately
      queryClient.invalidateQueries({ queryKey: ["candidate-dashboard", userId] });
    }).catch(() => { /* non-critical */ });
  }, [userId, userEmail]);

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["candidate-dashboard", userId],
    queryFn: async (): Promise<CandidateDashboardData> => {
      if (!userId) {
        return {
          recentSessions: [],
          assignments: [],
          stats: {
            interviewsCompleted: 0,
            averageScore: null,
            totalSessions: 0,
            assignedRoles: 0,
          },
        };
      }

      const BACKEND_URL = (import.meta as any).env?.VITE_BACKEND_URL || 'http://localhost:3001';
      const response = await fetch(`${BACKEND_URL}/api/recruiter/candidate/dashboard?userId=${userId}${userEmail ? `&email=${userEmail}` : ''}`);
      
      if (!response.ok) {
        throw new Error('Failed to fetch dashboard data');
      }

      const result = await response.json();
      
      console.log(`📊 Candidate dashboard: ${result.inviteCount} invites found in DB.`);
      console.log(`📊 Active recruiter interviews visible: ${result.recruiterAssignments.length}`);
      
      const sessions = result.sessions || [];
      const adminAssignments = result.adminAssignments || [];
      const recruiterAssignments = result.recruiterAssignments || [];

      // Merge admin assignments and recruiter assignments into one view for the dashboard
      const combinedAssignments: AssignedRole[] = [
        ...adminAssignments.map((a: any) => ({
          id: a.id,
          job_role: a.job_role,
          interview_type: a.interview_type,
          round: a.round,
          position: a.position,
        })),
        ...recruiterAssignments.map((rc: any) => ({
          id: rc.id,
          job_role: rc.recruiter_interviews?.job_role || rc.recruiter_interviews?.title || "Recruiter Interview",
          interview_type: "Recruiter Campaign",
          round: rc.recruiter_interviews?.difficulty || "medium",
          position: null,
          interview_id: rc.recruiter_interviews?.id,
        }))
      ];

      const completedSessions = sessions.filter((s: any) => s.status === "completed" && s.overall_score !== null);
      const avgScore =
        completedSessions.length > 0
          ? Math.round(
              completedSessions.reduce((sum, s) => sum + (s.overall_score ?? 0), 0) / completedSessions.length
            )
          : null;

      return {
        recentSessions: sessions.map((s) => ({
          id: s.id,
          title: s.title,
          job_role: s.job_role,
          overall_score: s.overall_score,
          status: s.status,
          completed_at: s.completed_at,
          created_at: s.created_at,
        })),
        assignments: combinedAssignments,
        stats: {
          interviewsCompleted: completedSessions.length,
          averageScore: avgScore,
          totalSessions: sessions.length,
          assignedRoles: combinedAssignments.length,
        },
      };
    },
    enabled: !!userId,
  });

  useEffect(() => {
    if (!userId) return;

    // Listen for admin assignment changes
    const adminChannel = supabase
      .channel("candidate-assignments-changes")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "candidate_interview_assignments",
          filter: `candidate_id=eq.${userId}`,
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ["candidate-dashboard", userId] });
        }
      )
      .subscribe();

    // Listen for recruiter interview invitation changes (launched, updated, etc.)
    const recruiterChannel = supabase
      .channel("candidate-recruiter-invites")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "interview_candidates",
          filter: `candidate_id=eq.${userId}`,
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ["candidate-dashboard", userId] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(adminChannel);
      supabase.removeChannel(recruiterChannel);
    };
  }, [userId, queryClient]);

  return {
    data: data ?? {
      recentSessions: [],
      assignments: [],
      stats: {
        interviewsCompleted: 0,
        averageScore: null,
        totalSessions: 0,
        assignedRoles: 0,
      },
    },
    isLoading,
    error,
    refetch,
  };
}

