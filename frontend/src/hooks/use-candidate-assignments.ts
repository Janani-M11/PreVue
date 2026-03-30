import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface CandidateAssignment {
  id: string;
  candidate_id: string;
  job_role: string;
  interview_type: string | null;
  round: string | null;
  position: string | null;
  assigned_by: string | null;
  is_active: boolean | null;
  created_at: string;
  updated_at: string;
  candidate_name?: string;
  candidate_email?: string;
}

export function useCandidateAssignments(candidateId?: string | null) {
  const queryClient = useQueryClient();

  const { data: assignments = [], isLoading, error, refetch } = useQuery({
    queryKey: ["candidate-assignments", candidateId ?? "all"],
    queryFn: async (): Promise<CandidateAssignment[]> => {
      let query = supabase
        .from("candidate_interview_assignments")
        .select("*")
        .eq("is_active", true)
        .order("created_at", { ascending: false });

      if (candidateId) {
        query = query.eq("candidate_id", candidateId);
      }

      const { data, error: fetchError } = await query;

      if (fetchError) throw fetchError;

      if (!data?.length) return [];

      const userIds = [...new Set(data.map((a) => a.candidate_id))];
      const { data: profiles } = await supabase
        .from("profiles")
        .select("user_id, full_name, email")
        .in("user_id", userIds);

      const profileMap = new Map(
        profiles?.map((p) => [p.user_id, { name: p.full_name, email: p.email }]) ?? []
      );

      return data.map((a) => ({
        ...a,
        candidate_name: profileMap.get(a.candidate_id)?.name ?? "Unknown",
        candidate_email: profileMap.get(a.candidate_id)?.email ?? "",
      }));
    },
    enabled: true,
  });

  const createAssignment = useMutation({
    mutationFn: async ({
      candidate_id,
      job_role,
      interview_type,
      round,
      position,
    }: {
      candidate_id: string;
      job_role: string;
      interview_type?: string;
      round?: string;
      position?: string;
    }) => {
      const { data: { user } } = await supabase.auth.getUser();
      const { error } = await supabase.from("candidate_interview_assignments").insert({
        candidate_id,
        job_role,
        interview_type: interview_type || "mock",
        round: round || null,
        position: position || null,
        assigned_by: user?.id,
        is_active: true,
      });

      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["candidate-assignments"] }),
  });

  const updateAssignment = useMutation({
    mutationFn: async ({
      id,
      job_role,
      interview_type,
      round,
      position,
      is_active,
    }: {
      id: string;
      job_role?: string;
      interview_type?: string;
      round?: string;
      position?: string;
      is_active?: boolean;
    }) => {
      const { error } = await supabase
        .from("candidate_interview_assignments")
        .update({
          ...(job_role !== undefined && { job_role }),
          ...(interview_type !== undefined && { interview_type }),
          ...(round !== undefined && { round }),
          ...(position !== undefined && { position }),
          ...(is_active !== undefined && { is_active }),
        })
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["candidate-assignments"] }),
  });

  const deleteAssignment = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("candidate_interview_assignments")
        .delete()
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["candidate-assignments"] }),
  });

  return {
    assignments,
    isLoading,
    error,
    refetch,
    createAssignment,
    updateAssignment,
    deleteAssignment,
  };
}
