-- Migration to automatically link newly registered candidates to their recruiter interview invitations
-- and update RLS policies to allow querying by email to be safe.

-- 1. Create a function to link the candidate_id in interview_candidates when a user registers
CREATE OR REPLACE FUNCTION public.link_candidate_on_signup()
RETURNS TRIGGER AS $$
BEGIN
    -- Update any existing interview_candidates records that match this new user's email
    UPDATE public.interview_candidates
    SET candidate_id = NEW.id,
        status = 'invited'
    WHERE candidate_email = NEW.email
      AND candidate_id IS NULL;
      
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 2. Create the trigger on auth.users
DROP TRIGGER IF EXISTS on_auth_user_created_link_candidate ON auth.users;
CREATE TRIGGER on_auth_user_created_link_candidate
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.link_candidate_on_signup();

-- 3. Retroactively link any existing candidates that might have registered but missed the trigger
UPDATE public.interview_candidates ic
SET candidate_id = u.id,
    status = CASE WHEN ic.status = 'account_pending' THEN 'invited' ELSE ic.status END
FROM auth.users u
WHERE ic.candidate_email = u.email
  AND ic.candidate_id IS NULL;

-- 4. Update RLS on interview_candidates to allow candidates to read their own invites by email just in case
DROP POLICY IF EXISTS "Candidates can view their own invites by email" ON public.interview_candidates;
CREATE POLICY "Candidates can view their own invites by email"
    ON public.interview_candidates FOR SELECT
    USING (
        auth.uid() = candidate_id 
        OR (auth.jwt() ->> 'email') = candidate_email
    );
