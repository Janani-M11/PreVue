-- ============================================================
-- PREVUE AI INTERVIEWS - COMPLETE DATABASE SCHEMA
-- Run this entire SQL in Supabase SQL Editor for a fresh setup
-- ============================================================

-- ============================================================
-- PART 1: CORE ENUMS AND FUNCTIONS
-- ============================================================

-- Create app role enum
CREATE TYPE public.app_role AS ENUM ('admin', 'recruiter', 'candidate');

-- Function to update timestamps
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- ============================================================
-- PART 2: CORE TABLES
-- ============================================================

-- User roles table (separate from profiles for security)
CREATE TABLE public.user_roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    role app_role NOT NULL DEFAULT 'candidate',
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    UNIQUE (user_id, role)
);

-- Profiles table
CREATE TABLE public.profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
    full_name TEXT,
    email TEXT,
    avatar_url TEXT,
    is_approved BOOLEAN DEFAULT false,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Questions table for interview question bank
CREATE TABLE public.questions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    question_text TEXT NOT NULL,
    question_type TEXT DEFAULT 'behavioral',
    difficulty TEXT DEFAULT 'medium',
    category TEXT,
    created_by UUID REFERENCES auth.users(id),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Interview sessions table
CREATE TABLE public.interview_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    description TEXT,
    recruiter_id UUID REFERENCES auth.users(id),
    candidate_id UUID REFERENCES auth.users(id),
    job_role TEXT,
    difficulty TEXT DEFAULT 'medium',
    session_type TEXT DEFAULT 'mock',
    status TEXT DEFAULT 'pending',
    scheduled_at TIMESTAMP WITH TIME ZONE,
    started_at TIMESTAMP WITH TIME ZONE,
    completed_at TIMESTAMP WITH TIME ZONE,
    overall_score INTEGER,
    feedback TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Session questions (linking questions to sessions)
CREATE TABLE public.session_questions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID REFERENCES public.interview_sessions(id) ON DELETE CASCADE NOT NULL,
    question_id UUID REFERENCES public.questions(id) ON DELETE CASCADE NOT NULL,
    question_order INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Responses table for candidate answers
CREATE TABLE public.responses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID REFERENCES public.interview_sessions(id) ON DELETE CASCADE NOT NULL,
    question_id UUID REFERENCES public.questions(id) ON DELETE CASCADE NOT NULL,
    candidate_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    response_text TEXT,
    audio_url TEXT,
    score INTEGER,
    feedback TEXT,
    semantic_score DECIMAL(5,2),
    fluency_score DECIMAL(5,2),
    engagement_score DECIMAL(5,2),
    recorded_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Recruiter invitations for approval workflow
CREATE TABLE public.recruiter_invitations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
    company_name TEXT,
    reason TEXT,
    status TEXT DEFAULT 'pending',
    reviewed_by UUID REFERENCES auth.users(id),
    reviewed_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Candidate interview assignments for admin-assigned interview roles
CREATE TABLE public.candidate_interview_assignments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    candidate_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    job_role TEXT NOT NULL,
    interview_type TEXT DEFAULT 'mock',
    round TEXT,
    position TEXT,
    assigned_by UUID REFERENCES auth.users(id),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- User invites for admin user creation flow
CREATE TABLE public.user_invites (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email TEXT NOT NULL UNIQUE,
    full_name TEXT,
    role public.app_role NOT NULL DEFAULT 'candidate',
    invited_by UUID REFERENCES auth.users(id),
    status TEXT DEFAULT 'pending',
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    expires_at TIMESTAMP WITH TIME ZONE
);

-- Learning materials for candidates
CREATE TABLE public.learning_materials (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    description TEXT,
    content_type TEXT DEFAULT 'link' CHECK (content_type IN ('video', 'document', 'link', 'article')),
    content_url TEXT,
    thumbnail_url TEXT,
    category TEXT,
    is_active BOOLEAN DEFAULT true,
    display_order INTEGER DEFAULT 0,
    created_by UUID REFERENCES auth.users(id),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- ============================================================
-- PART 3: ENABLE RLS ON ALL TABLES
-- ============================================================

ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.interview_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.session_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.responses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recruiter_invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.candidate_interview_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_invites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_materials ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- PART 4: SECURITY DEFINER FUNCTIONS
-- ============================================================

-- Check user role (SECURITY DEFINER bypasses RLS)
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  )
$$;

-- Get current user's role
CREATE OR REPLACE FUNCTION public.get_user_role(_user_id UUID)
RETURNS app_role
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.user_roles WHERE user_id = _user_id LIMIT 1
$$;

-- ============================================================
-- PART 5: TRIGGERS FOR UPDATED_AT
-- ============================================================

CREATE TRIGGER update_profiles_updated_at
    BEFORE UPDATE ON public.profiles
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_questions_updated_at
    BEFORE UPDATE ON public.questions
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_sessions_updated_at
    BEFORE UPDATE ON public.interview_sessions
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_candidate_assignments_updated_at
    BEFORE UPDATE ON public.candidate_interview_assignments
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_learning_materials_updated_at
    BEFORE UPDATE ON public.learning_materials
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ============================================================
-- PART 6: HANDLE NEW USER SIGNUP
-- ============================================================

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
    _role public.app_role;
    _invite public.user_invites;
BEGIN
    -- Check for pending invite
    SELECT * INTO _invite
    FROM public.user_invites
    WHERE email = NEW.email AND status = 'pending' AND (expires_at IS NULL OR expires_at > now())
    LIMIT 1;

    IF _invite.id IS NOT NULL THEN
        _role := _invite.role;
        UPDATE public.user_invites SET status = 'accepted' WHERE id = _invite.id;
    ELSE
        _role := COALESCE((NEW.raw_user_meta_data->>'role')::public.app_role, 'candidate');
    END IF;

    INSERT INTO public.profiles (user_id, email, full_name, is_approved, is_active)
    VALUES (
        NEW.id, 
        NEW.email, 
        COALESCE(_invite.full_name, NEW.raw_user_meta_data->>'full_name'),
        CASE WHEN _role = 'candidate' THEN true ELSE false END,
        true
    );
    
    INSERT INTO public.user_roles (user_id, role)
    VALUES (NEW.id, _role);
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Trigger to auto-create profile on signup
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============================================================
-- PART 7: RLS POLICIES - USER_ROLES
-- ============================================================

CREATE POLICY "Users can view their own roles"
    ON public.user_roles FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all roles"
    ON public.user_roles FOR SELECT
    USING (public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE POLICY "Admins can insert roles"
    ON public.user_roles FOR INSERT
    WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE POLICY "Admins can update roles"
    ON public.user_roles FOR UPDATE
    USING (public.has_role(auth.uid(), 'admin'::public.app_role))
    WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE POLICY "Admins can delete roles"
    ON public.user_roles FOR DELETE
    USING (public.has_role(auth.uid(), 'admin'::public.app_role));

-- ============================================================
-- PART 8: RLS POLICIES - PROFILES
-- ============================================================

CREATE POLICY "Anyone can view profiles"
    ON public.profiles FOR SELECT
    USING (true);

CREATE POLICY "Users can update their own profile"
    ON public.profiles FOR UPDATE
    USING (auth.uid() = user_id);

CREATE POLICY "Admins can manage all profiles"
    ON public.profiles FOR ALL
    USING (public.has_role(auth.uid(), 'admin'::public.app_role))
    WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

-- ============================================================
-- PART 9: RLS POLICIES - QUESTIONS
-- ============================================================

CREATE POLICY "Anyone authenticated can view questions"
    ON public.questions FOR SELECT
    TO authenticated
    USING (true);

CREATE POLICY "Admins can manage questions"
    ON public.questions FOR ALL
    USING (public.has_role(auth.uid(), 'admin'::public.app_role))
    WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

-- ============================================================
-- PART 10: RLS POLICIES - INTERVIEW_SESSIONS
-- ============================================================

CREATE POLICY "Users can view their own sessions"
    ON public.interview_sessions FOR SELECT
    USING (auth.uid() = candidate_id OR auth.uid() = recruiter_id OR public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE POLICY "Recruiters can create sessions"
    ON public.interview_sessions FOR INSERT
    TO authenticated
    WITH CHECK (public.has_role(auth.uid(), 'recruiter'::public.app_role) OR public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE POLICY "Session owners can update"
    ON public.interview_sessions FOR UPDATE
    USING (auth.uid() = recruiter_id OR auth.uid() = candidate_id OR public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE POLICY "Admins can manage all sessions"
    ON public.interview_sessions FOR ALL
    USING (public.has_role(auth.uid(), 'admin'::public.app_role))
    WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

-- ============================================================
-- PART 11: RLS POLICIES - SESSION_QUESTIONS
-- ============================================================

CREATE POLICY "Session participants can view session questions"
    ON public.session_questions FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM public.interview_sessions s
            WHERE s.id = session_id
            AND (s.candidate_id = auth.uid() OR s.recruiter_id = auth.uid() OR public.has_role(auth.uid(), 'admin'::public.app_role))
        )
    );

CREATE POLICY "Recruiters and admins can manage session questions"
    ON public.session_questions FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM public.interview_sessions s
            WHERE s.id = session_id
            AND (s.recruiter_id = auth.uid() OR public.has_role(auth.uid(), 'admin'::public.app_role))
        )
    );

-- ============================================================
-- PART 12: RLS POLICIES - RESPONSES
-- ============================================================

CREATE POLICY "Users can view their own responses"
    ON public.responses FOR SELECT
    USING (auth.uid() = candidate_id OR public.has_role(auth.uid(), 'admin'::public.app_role) OR
        EXISTS (
            SELECT 1 FROM public.interview_sessions s
            WHERE s.id = session_id AND s.recruiter_id = auth.uid()
        )
    );

CREATE POLICY "Candidates can create their own responses"
    ON public.responses FOR INSERT
    TO authenticated
    WITH CHECK (auth.uid() = candidate_id);

CREATE POLICY "Users can update their own responses"
    ON public.responses FOR UPDATE
    USING (auth.uid() = candidate_id);

CREATE POLICY "Admins can view all responses"
    ON public.responses FOR SELECT
    USING (public.has_role(auth.uid(), 'admin'::public.app_role));

-- ============================================================
-- PART 13: RLS POLICIES - RECRUITER_INVITATIONS
-- ============================================================

CREATE POLICY "Users can view their own invitations"
    ON public.recruiter_invitations FOR SELECT
    USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE POLICY "Authenticated users can create invitations"
    ON public.recruiter_invitations FOR INSERT
    TO authenticated
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins can manage all invitations"
    ON public.recruiter_invitations FOR ALL
    USING (public.has_role(auth.uid(), 'admin'::public.app_role))
    WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

-- ============================================================
-- PART 14: RLS POLICIES - CANDIDATE_INTERVIEW_ASSIGNMENTS
-- ============================================================

CREATE POLICY "Candidates can view their own assignments"
    ON public.candidate_interview_assignments FOR SELECT
    USING (auth.uid() = candidate_id);

CREATE POLICY "Admins can manage all assignments"
    ON public.candidate_interview_assignments FOR ALL
    USING (public.has_role(auth.uid(), 'admin'::public.app_role))
    WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

-- ============================================================
-- PART 15: RLS POLICIES - USER_INVITES
-- ============================================================

CREATE POLICY "Admins can manage invites"
    ON public.user_invites FOR ALL
    USING (public.has_role(auth.uid(), 'admin'::public.app_role))
    WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE POLICY "Anyone can view pending invites by email"
    ON public.user_invites FOR SELECT
    USING (status = 'pending' AND (auth.jwt()->>'email' = email OR public.has_role(auth.uid(), 'admin'::public.app_role)));

-- ============================================================
-- PART 16: RLS POLICIES - LEARNING_MATERIALS
-- ============================================================

CREATE POLICY "Admins can manage learning materials"
    ON public.learning_materials FOR ALL
    USING (public.has_role(auth.uid(), 'admin'::public.app_role))
    WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE POLICY "Authenticated users can view active materials"
    ON public.learning_materials FOR SELECT
    TO authenticated
    USING (is_active = true);

-- ============================================================
-- PART 17: SAMPLE DATA - QUESTIONS
-- ============================================================

INSERT INTO public.questions (question_text, question_type, difficulty, category) VALUES
-- Behavioral Questions
('Tell me about yourself and your background.', 'behavioral', 'easy', 'introduction'),
('Describe a challenging project you worked on.', 'behavioral', 'medium', 'experience'),
('Tell me about a time you had to work with a difficult team member.', 'behavioral', 'medium', 'teamwork'),
('Describe a situation where you had to meet a tight deadline.', 'behavioral', 'medium', 'time_management'),
('Tell me about a time you failed and what you learned from it.', 'behavioral', 'hard', 'self_reflection'),

-- Technical Questions
('Explain the difference between REST and GraphQL APIs.', 'technical', 'medium', 'api_design'),
('What is the difference between SQL and NoSQL databases?', 'technical', 'medium', 'databases'),
('Explain the concept of closures in JavaScript.', 'technical', 'medium', 'javascript'),
('What are the SOLID principles in software design?', 'technical', 'hard', 'design_patterns'),
('Explain how React''s virtual DOM works.', 'technical', 'medium', 'react'),

-- System Design Questions
('Design a URL shortening service like bit.ly.', 'system_design', 'medium', 'web_systems'),
('How would you design a real-time chat application?', 'system_design', 'hard', 'real_time'),
('Design a notification system for a social media platform.', 'system_design', 'hard', 'distributed_systems'),

-- Case Study Questions
('A company is seeing declining user engagement. How would you investigate?', 'case_study', 'medium', 'product_analysis'),
('How would you prioritize features for a new product launch?', 'case_study', 'hard', 'product_management'),

-- Emotional Intelligence Questions
('Describe a time when you had to manage your emotions in a stressful work situation.', 'emotional', 'medium', 'emotional_intelligence'),
('Tell me about a time when you worked with someone whose personality was very different from yours.', 'emotional', 'medium', 'emotional_intelligence'),
('How do you handle criticism or negative feedback?', 'emotional', 'easy', 'emotional_intelligence'),
('Describe a situation where you had to motivate a team member who was going through a difficult time.', 'emotional', 'hard', 'emotional_intelligence'),
('Tell me about a time when you made a mistake at work. How did you feel and what did you do?', 'emotional', 'medium', 'emotional_intelligence');

-- ============================================================
-- PART 18: SAMPLE DATA - LEARNING MATERIALS
-- ============================================================

INSERT INTO public.learning_materials (title, description, content_type, content_url, category, is_active, display_order) VALUES
('STAR Method for Behavioral Interviews', 'Learn the Situation-Task-Action-Result framework for answering behavioral questions effectively.', 'article', 'https://www.themuse.com/advice/star-interview-method', 'interview_prep', true, 1),
('System Design Interview Basics', 'A comprehensive guide to approaching system design questions in technical interviews.', 'video', 'https://www.youtube.com/watch?v=UzLMhqg3_Wc', 'technical', true, 2),
('Top 50 Behavioral Interview Questions', 'Common behavioral questions and tips on how to answer them effectively.', 'article', 'https://www.indeed.com/career-advice/interviewing/behavioral-interview-questions', 'interview_prep', true, 3),
('Data Structures and Algorithms', 'Essential DSA concepts for technical interviews with practice problems.', 'link', 'https://leetcode.com/explore/', 'technical', true, 4),
('Communication Skills for Interviews', 'Improve your verbal and non-verbal communication during interviews.', 'article', 'https://www.indeed.com/career-advice/interviewing/communication-interview-tips', 'soft_skills', true, 5);

-- ============================================================
-- SETUP COMPLETE!
-- After running this SQL, sign up with your admin email.
-- Then run this to make yourself an admin:
-- UPDATE user_roles SET role = 'admin' WHERE user_id = '<your-user-id>';
-- ============================================================
