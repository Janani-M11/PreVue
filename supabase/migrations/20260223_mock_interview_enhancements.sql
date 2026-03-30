-- ============================================================
-- PHASE 1: MOCK INTERVIEW ENHANCEMENTS
-- Adds columns for AI evaluation, video storage, and keywords
-- ============================================================

-- 1. Add expected_keywords to questions table
ALTER TABLE public.questions
ADD COLUMN IF NOT EXISTS expected_keywords JSONB DEFAULT '[]'::jsonb;

-- 2. Add new columns to responses table
ALTER TABLE public.responses
ADD COLUMN IF NOT EXISTS video_url TEXT,
ADD COLUMN IF NOT EXISTS keyword_hits JSONB DEFAULT '[]'::jsonb,
ADD COLUMN IF NOT EXISTS content_score DECIMAL(5,2),
ADD COLUMN IF NOT EXISTS total_score DECIMAL(5,2);

-- Note: semantic_score and fluency_score already exist in responses table

-- 3. Allow candidates to create their own mock interview sessions
CREATE POLICY "Candidates can create mock sessions"
    ON public.interview_sessions FOR INSERT
    TO authenticated
    WITH CHECK (
        auth.uid() = candidate_id
        AND session_type = 'mock'
    );

-- 4. Allow candidates to insert session_questions for their own sessions
CREATE POLICY "Candidates can add questions to their sessions"
    ON public.session_questions FOR INSERT
    TO authenticated
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.interview_sessions s
            WHERE s.id = session_id
            AND s.candidate_id = auth.uid()
            AND s.session_type = 'mock'
        )
    );

-- 5. Allow candidates to update their own responses
CREATE POLICY "Candidates can update their responses"
    ON public.responses FOR UPDATE
    TO authenticated
    USING (auth.uid() = candidate_id);

-- 6. Allow candidates to update their own mock sessions
CREATE POLICY "Candidates can update their mock sessions"
    ON public.interview_sessions FOR UPDATE
    TO authenticated
    USING (auth.uid() = candidate_id AND session_type = 'mock');

-- ============================================================
-- SEED: Add expected_keywords to existing questions
-- ============================================================

UPDATE public.questions SET expected_keywords = '["background", "experience", "skills", "education", "career goals"]'::jsonb
WHERE question_text ILIKE '%Tell me about yourself%';

UPDATE public.questions SET expected_keywords = '["challenge", "problem-solving", "solution", "outcome", "teamwork", "leadership"]'::jsonb
WHERE question_text ILIKE '%challenging project%';

UPDATE public.questions SET expected_keywords = '["conflict resolution", "communication", "empathy", "collaboration", "patience"]'::jsonb
WHERE question_text ILIKE '%difficult team member%';

UPDATE public.questions SET expected_keywords = '["prioritization", "time management", "planning", "deadline", "organization", "results"]'::jsonb
WHERE question_text ILIKE '%tight deadline%';

UPDATE public.questions SET expected_keywords = '["failure", "learning", "growth", "accountability", "improvement", "resilience"]'::jsonb
WHERE question_text ILIKE '%time you failed%';

UPDATE public.questions SET expected_keywords = '["REST", "GraphQL", "API", "endpoints", "query", "mutation", "schema", "stateless"]'::jsonb
WHERE question_text ILIKE '%REST and GraphQL%';

UPDATE public.questions SET expected_keywords = '["SQL", "NoSQL", "relational", "document", "schema", "scalability", "ACID", "consistency"]'::jsonb
WHERE question_text ILIKE '%SQL and NoSQL%';

UPDATE public.questions SET expected_keywords = '["closure", "scope", "lexical", "function", "variable", "memory", "callback"]'::jsonb
WHERE question_text ILIKE '%closures in JavaScript%';

UPDATE public.questions SET expected_keywords = '["SOLID", "single responsibility", "open-closed", "liskov", "interface segregation", "dependency inversion"]'::jsonb
WHERE question_text ILIKE '%SOLID principles%';

UPDATE public.questions SET expected_keywords = '["virtual DOM", "reconciliation", "diffing", "render", "component", "state", "performance"]'::jsonb
WHERE question_text ILIKE '%virtual DOM%';

UPDATE public.questions SET expected_keywords = '["hashing", "database", "redirect", "collision", "scalability", "analytics", "short code"]'::jsonb
WHERE question_text ILIKE '%URL shortening%';

UPDATE public.questions SET expected_keywords = '["WebSocket", "real-time", "messaging", "scaling", "database", "authentication", "notification"]'::jsonb
WHERE question_text ILIKE '%real-time chat%';

UPDATE public.questions SET expected_keywords = '["notification", "push", "queue", "pub-sub", "delivery", "priority", "real-time"]'::jsonb
WHERE question_text ILIKE '%notification system%';

UPDATE public.questions SET expected_keywords = '["metrics", "data analysis", "user research", "A/B testing", "retention", "engagement"]'::jsonb
WHERE question_text ILIKE '%declining user engagement%';

UPDATE public.questions SET expected_keywords = '["prioritization", "impact", "effort", "stakeholders", "MVP", "roadmap", "user feedback"]'::jsonb
WHERE question_text ILIKE '%prioritize features%';

UPDATE public.questions SET expected_keywords = '["self-awareness", "stress management", "coping", "composure", "mindfulness"]'::jsonb
WHERE question_text ILIKE '%manage your emotions%';

UPDATE public.questions SET expected_keywords = '["adaptability", "flexibility", "respect", "understanding", "compromise", "diversity"]'::jsonb
WHERE question_text ILIKE '%personality was very different%';

UPDATE public.questions SET expected_keywords = '["receptiveness", "growth mindset", "constructive", "improvement", "self-reflection"]'::jsonb
WHERE question_text ILIKE '%handle criticism%';

UPDATE public.questions SET expected_keywords = '["empathy", "motivation", "support", "encouragement", "listening", "leadership"]'::jsonb
WHERE question_text ILIKE '%motivate a team member%';

UPDATE public.questions SET expected_keywords = '["accountability", "honesty", "learning", "corrective action", "emotional awareness"]'::jsonb
WHERE question_text ILIKE '%made a mistake at work%';

-- ============================================================
-- STORAGE BUCKET
-- Run this in Supabase SQL Editor or create via dashboard:
-- ============================================================
-- INSERT INTO storage.buckets (id, name, public)
-- VALUES ('mock-recordings', 'mock-recordings', false);
--
-- CREATE POLICY "Candidates can upload recordings"
-- ON storage.objects FOR INSERT
-- TO authenticated
-- WITH CHECK (bucket_id = 'mock-recordings' AND auth.uid()::text = (storage.foldername(name))[1]);
--
-- CREATE POLICY "Candidates can read their own recordings"
-- ON storage.objects FOR SELECT
-- TO authenticated
-- USING (bucket_id = 'mock-recordings' AND auth.uid()::text = (storage.foldername(name))[1]);
