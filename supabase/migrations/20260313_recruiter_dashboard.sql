-- ============================================================
-- RECRUITER DASHBOARD — AI Interview Management
-- New tables for recruiter interview campaigns
-- ============================================================

-- 1. Recruiter Interviews (top-level campaign)
CREATE TABLE IF NOT EXISTS public.recruiter_interviews (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    recruiter_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    title TEXT NOT NULL,
    job_role TEXT NOT NULL,
    description TEXT,
    difficulty TEXT DEFAULT 'medium',
    question_mode TEXT DEFAULT 'ai' CHECK (question_mode IN ('preset', 'ai', 'combined')),
    question_count INTEGER DEFAULT 5,
    deadline TIMESTAMP WITH TIME ZONE,
    status TEXT DEFAULT 'draft' CHECK (status IN ('draft', 'active', 'completed', 'archived')),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- 2. Interview Candidates (candidates invited to a recruiter interview)
CREATE TABLE IF NOT EXISTS public.interview_candidates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    interview_id UUID REFERENCES public.recruiter_interviews(id) ON DELETE CASCADE NOT NULL,
    candidate_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    candidate_email TEXT NOT NULL,
    candidate_name TEXT,
    status TEXT DEFAULT 'invited' CHECK (status IN ('invited', 'account_pending', 'in_progress', 'completed', 'approved', 'rejected')),
    session_id UUID REFERENCES public.interview_sessions(id) ON DELETE SET NULL,
    invited_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    completed_at TIMESTAMP WITH TIME ZONE,
    approved_at TIMESTAMP WITH TIME ZONE,
    approved_by UUID REFERENCES auth.users(id),
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- 3. Interview Preset Questions (HR-selected questions for a specific interview)
CREATE TABLE IF NOT EXISTS public.interview_preset_questions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    interview_id UUID REFERENCES public.recruiter_interviews(id) ON DELETE CASCADE NOT NULL,
    question_id UUID REFERENCES public.questions(id) ON DELETE CASCADE NOT NULL,
    question_order INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- ============================================================
-- TRIGGERS
-- ============================================================

CREATE TRIGGER update_recruiter_interviews_updated_at
    BEFORE UPDATE ON public.recruiter_interviews
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_interview_candidates_updated_at
    BEFORE UPDATE ON public.interview_candidates
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ============================================================
-- ENABLE RLS
-- ============================================================

ALTER TABLE public.recruiter_interviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.interview_candidates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.interview_preset_questions ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- RLS POLICIES — recruiter_interviews
-- ============================================================

CREATE POLICY "Recruiters can view their own interviews"
    ON public.recruiter_interviews FOR SELECT
    USING (auth.uid() = recruiter_id OR public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE POLICY "Recruiters can create interviews"
    ON public.recruiter_interviews FOR INSERT
    TO authenticated
    WITH CHECK (
        auth.uid() = recruiter_id
        AND (public.has_role(auth.uid(), 'recruiter'::public.app_role) OR public.has_role(auth.uid(), 'admin'::public.app_role))
    );

CREATE POLICY "Recruiters can update their own interviews"
    ON public.recruiter_interviews FOR UPDATE
    USING (auth.uid() = recruiter_id OR public.has_role(auth.uid(), 'admin'::public.app_role))
    WITH CHECK (auth.uid() = recruiter_id OR public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE POLICY "Recruiters can delete their own interviews"
    ON public.recruiter_interviews FOR DELETE
    USING (auth.uid() = recruiter_id OR public.has_role(auth.uid(), 'admin'::public.app_role));

-- ============================================================
-- RLS POLICIES — interview_candidates
-- ============================================================

CREATE POLICY "Recruiters can view candidates for their interviews"
    ON public.interview_candidates FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM public.recruiter_interviews ri
            WHERE ri.id = interview_id AND ri.recruiter_id = auth.uid()
        )
        OR auth.uid() = candidate_id
        OR public.has_role(auth.uid(), 'admin'::public.app_role)
    );

CREATE POLICY "Recruiters can add candidates to their interviews"
    ON public.interview_candidates FOR INSERT
    TO authenticated
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.recruiter_interviews ri
            WHERE ri.id = interview_id AND ri.recruiter_id = auth.uid()
        )
        OR public.has_role(auth.uid(), 'admin'::public.app_role)
    );

CREATE POLICY "Recruiters can update candidates in their interviews"
    ON public.interview_candidates FOR UPDATE
    USING (
        EXISTS (
            SELECT 1 FROM public.recruiter_interviews ri
            WHERE ri.id = interview_id AND ri.recruiter_id = auth.uid()
        )
        OR auth.uid() = candidate_id
        OR public.has_role(auth.uid(), 'admin'::public.app_role)
    );

CREATE POLICY "Recruiters can delete candidates from their interviews"
    ON public.interview_candidates FOR DELETE
    USING (
        EXISTS (
            SELECT 1 FROM public.recruiter_interviews ri
            WHERE ri.id = interview_id AND ri.recruiter_id = auth.uid()
        )
        OR public.has_role(auth.uid(), 'admin'::public.app_role)
    );

-- ============================================================
-- RLS POLICIES — interview_preset_questions
-- ============================================================

CREATE POLICY "Recruiters can manage preset questions for their interviews"
    ON public.interview_preset_questions FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM public.recruiter_interviews ri
            WHERE ri.id = interview_id AND ri.recruiter_id = auth.uid()
        )
        OR public.has_role(auth.uid(), 'admin'::public.app_role)
    );

CREATE POLICY "Candidates can view preset questions for their assigned interviews"
    ON public.interview_preset_questions FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM public.interview_candidates ic
            WHERE ic.interview_id = interview_preset_questions.interview_id
            AND ic.candidate_id = auth.uid()
        )
    );

-- ============================================================
-- Allow recruiters to create questions (for preset mode)
-- ============================================================

CREATE POLICY "Recruiters can create questions"
    ON public.questions FOR INSERT
    TO authenticated
    WITH CHECK (
        public.has_role(auth.uid(), 'recruiter'::public.app_role)
        OR public.has_role(auth.uid(), 'admin'::public.app_role)
    );
