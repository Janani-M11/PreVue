import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:3001";

// ── Types ──

export interface RecruiterStats {
  totalInterviews: number;
  activeInterviews: number;
  totalCandidates: number;
  completedCandidates: number;
  shortlistedCandidates: number;
  avgScore: number | null;
}

export interface RecruiterInterview {
  id: string;
  recruiter_id: string;
  title: string;
  job_role: string;
  description: string | null;
  difficulty: string;
  question_mode: string;
  question_count: number;
  deadline: string | null;
  status: string;
  created_at: string;
  totalCandidates: number;
  completedCandidates: number;
}

export interface InterviewCandidate {
  id: string;
  interview_id: string;
  candidate_id: string | null;
  candidate_email: string;
  candidate_name: string | null;
  status: string;
  session_id: string | null;
  invited_at: string;
  completed_at: string | null;
  approved_at: string | null;
  notes: string | null;
  overallScore: number | null;
}

export interface InterviewDetail extends RecruiterInterview {
  candidates: InterviewCandidate[];
  presetQuestions: any[];
}

export interface QuestionReport {
  questionId: string;
  questionText: string;
  questionType: string;
  difficulty: string;
  candidateAnswer: string;
  expectedKeywords: string[];
  matchedKeywords: string[];
  missingKeywords: string[];
  scores: {
    content: number | null;
    fluency: number | null;
    semantic: number | null;
    total: number | null;
  };
  videoUrl: string | null;
  modelAnswer: string;
}

export interface CandidateReportData {
  candidate: InterviewCandidate;
  session: any;
  overallScore: number | null;
  averageScores: {
    content: number | null;
    fluency: number | null;
    semantic: number | null;
  };
  strengths: string[];
  weaknesses: string[];
  totalQuestions: number;
  completedQuestions: number;
  questionReports: QuestionReport[];
}

// ── Helper ──

async function getRecruiterId(): Promise<string | null> {
  const { data: { user } } = await supabase.auth.getUser();
  return user?.id || null;
}

// ── Hooks ──

export function useRecruiterStats() {
  return useQuery({
    queryKey: ["recruiter-stats"],
    queryFn: async (): Promise<RecruiterStats> => {
      const recruiterId = await getRecruiterId();
      if (!recruiterId) throw new Error("Not authenticated");

      const res = await fetch(`${API_BASE}/api/recruiter/dashboard/stats?recruiterId=${recruiterId}`);
      if (!res.ok) throw new Error("Failed to fetch stats");
      return res.json();
    },
  });
}

export function useRecruiterInterviews() {
  return useQuery({
    queryKey: ["recruiter-interviews"],
    queryFn: async (): Promise<RecruiterInterview[]> => {
      const recruiterId = await getRecruiterId();
      if (!recruiterId) throw new Error("Not authenticated");

      const res = await fetch(`${API_BASE}/api/recruiter/interviews?recruiterId=${recruiterId}`);
      if (!res.ok) throw new Error("Failed to fetch interviews");
      return res.json();
    },
  });
}

export function useRecruiterInterviewDetail(interviewId: string | undefined) {
  return useQuery({
    queryKey: ["recruiter-interview", interviewId],
    queryFn: async (): Promise<InterviewDetail> => {
      if (!interviewId) throw new Error("No interview ID");
      const res = await fetch(`${API_BASE}/api/recruiter/interviews/${interviewId}`);
      if (!res.ok) throw new Error("Failed to fetch interview");
      return res.json();
    },
    enabled: !!interviewId,
  });
}

export function useCandidateReport(interviewId: string | undefined, candidateId: string | undefined) {
  return useQuery({
    queryKey: ["candidate-report", interviewId, candidateId],
    queryFn: async (): Promise<CandidateReportData> => {
      if (!interviewId || !candidateId) throw new Error("Missing IDs");
      const res = await fetch(`${API_BASE}/api/recruiter/interviews/${interviewId}/candidates/${candidateId}/report`);
      if (!res.ok) throw new Error("Failed to fetch report");
      return res.json();
    },
    enabled: !!interviewId && !!candidateId,
  });
}

export function useCreateInterview() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: {
      title: string;
      jobRole: string;
      description?: string;
      difficulty?: string;
      questionMode?: string;
      questionCount?: number;
      deadline?: string;
      presetQuestionIds?: string[];
      candidates?: Array<{ email: string; name?: string }>;
    }) => {
      const recruiterId = await getRecruiterId();
      if (!recruiterId) throw new Error("Not authenticated");

      const res = await fetch(`${API_BASE}/api/recruiter/interviews`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, recruiterId }),
      });
      if (!res.ok) throw new Error("Failed to create interview");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["recruiter-interviews"] });
      queryClient.invalidateQueries({ queryKey: ["recruiter-stats"] });
    },
  });
}

export function useAddCandidates() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: {
      interviewId: string;
      candidates: Array<{ email: string; name?: string }>;
    }) => {
      const res = await fetch(`${API_BASE}/api/recruiter/interviews/${data.interviewId}/candidates`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ candidates: data.candidates }),
      });
      if (!res.ok) throw new Error("Failed to add candidates");
      return res.json();
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["recruiter-interview", variables.interviewId] });
      queryClient.invalidateQueries({ queryKey: ["recruiter-stats"] });
    },
  });
}

export function useStartInterview() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (interviewId: string) => {
      const res = await fetch(`${API_BASE}/api/recruiter/interviews/${interviewId}/start`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });
      if (!res.ok) throw new Error("Failed to start interview");
      return res.json();
    },
    onSuccess: (_, interviewId) => {
      queryClient.invalidateQueries({ queryKey: ["recruiter-interview", interviewId] });
      queryClient.invalidateQueries({ queryKey: ["recruiter-interviews"] });
      queryClient.invalidateQueries({ queryKey: ["recruiter-stats"] });
    },
  });
}

export function useApproveCandidate() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: { interviewId: string; candidateId: string; notes?: string }) => {
      const recruiterId = await getRecruiterId();
      const res = await fetch(
        `${API_BASE}/api/recruiter/interviews/${data.interviewId}/candidates/${data.candidateId}/approve`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ recruiterId, notes: data.notes }),
        }
      );
      if (!res.ok) throw new Error("Failed to approve candidate");
      return res.json();
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["recruiter-interview", variables.interviewId] });
      queryClient.invalidateQueries({ queryKey: ["candidate-report", variables.interviewId, variables.candidateId] });
      queryClient.invalidateQueries({ queryKey: ["recruiter-stats"] });
    },
  });
}

export function useRejectCandidate() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: { interviewId: string; candidateId: string; notes?: string }) => {
      const recruiterId = await getRecruiterId();
      const res = await fetch(
        `${API_BASE}/api/recruiter/interviews/${data.interviewId}/candidates/${data.candidateId}/reject`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ recruiterId, notes: data.notes }),
        }
      );
      if (!res.ok) throw new Error("Failed to reject candidate");
      return res.json();
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["recruiter-interview", variables.interviewId] });
      queryClient.invalidateQueries({ queryKey: ["candidate-report", variables.interviewId, variables.candidateId] });
      queryClient.invalidateQueries({ queryKey: ["recruiter-stats"] });
    },
  });
}

export function useCreateQuestion() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: {
      questionText: string;
      questionType?: string;
      difficulty?: string;
      expectedKeywords?: string[];
      category?: string;
    }) => {
      const res = await fetch(`${API_BASE}/api/recruiter/questions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error("Failed to create question");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["question-bank"] });
    },
  });
}

export function useQuestionBank() {
  return useQuery({
    queryKey: ["question-bank"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("questions")
        .select("id, question_text, question_type, difficulty, category")
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data || [];
    },
  });
}

export function useCandidateSearch(searchQuery: string) {
  return useQuery({
    queryKey: ["candidate-search", searchQuery],
    queryFn: async () => {
      const recruiterId = await getRecruiterId();
      if (!recruiterId) throw new Error("Not authenticated");

      const res = await fetch(`${API_BASE}/api/recruiter/candidates/search?q=${encodeURIComponent(searchQuery)}`);
      if (!res.ok) throw new Error("Failed to search candidates");
      return res.json();
    },
    // Don't run query if search is too short, but run it if empty to show recently active or all candidates
    enabled: true, 
  });
}
