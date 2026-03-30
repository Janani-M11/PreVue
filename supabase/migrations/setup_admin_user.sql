-- ============================================================
-- SQL SCRIPT: PROMOTE USER TO ADMIN
-- ============================================================

-- 1. Create the helper function (safe to run multiple times)
CREATE OR REPLACE FUNCTION public.make_admin_by_email(_email TEXT)
RETURNS TEXT AS $$
DECLARE
    _user_id UUID;
BEGIN
    -- Get the user_id from profiles
    SELECT user_id INTO _user_id FROM public.profiles WHERE email = _email LIMIT 1;
    
    IF _user_id IS NULL THEN
        RETURN 'ERROR: User with email ' || _email || ' not found in profiles table. Make sure they have signed up first!';
    END IF;
    
    -- Ensure user has a row in user_roles (update if exists, insert if not)
    INSERT INTO public.user_roles (user_id, role)
    VALUES (_user_id, 'admin')
    ON CONFLICT (user_id, role) DO NOTHING;
    
    UPDATE public.user_roles SET role = 'admin' WHERE user_id = _user_id;
    
    -- Also approve the profile
    UPDATE public.profiles SET is_approved = true, is_active = true WHERE user_id = _user_id;
    
    RETURN 'SUCCESS: ' || _email || ' is now an ADMIN. User ID: ' || _user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================
-- HOW TO USE:
-- 1. Sign up on the app using the standard signup page
-- 2. Open Supabase SQL Editor
-- 3. Copy and run the FUNCTION above
-- 4. Run the command below (REPLACE with your email):
-- ============================================================

-- SELECT public.make_admin_by_email('admin@gmail.com');
