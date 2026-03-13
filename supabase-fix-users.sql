-- ============================================================
-- RESTORE USERS & FIX CLERK INTEGRATION
-- Run this in Supabase SQL Editor
-- ============================================================

-- 1. First, check if users table exists and has data
SELECT COUNT(*) as user_count FROM public.users;

-- 2. If users were deleted, this will help you track Clerk users
-- Create a function to manually sync a Clerk user
CREATE OR REPLACE FUNCTION public.sync_clerk_user(
  p_user_id UUID,
  p_email TEXT,
  p_name TEXT,
  p_role user_role DEFAULT 'Recruiter',
  p_region office_region DEFAULT NULL,
  p_is_national BOOLEAN DEFAULT false
)
RETURNS UUID AS $$
BEGIN
  -- Insert or update user
  INSERT INTO public.users (id, email, name, role, region, is_national)
  VALUES (p_user_id, p_email, p_name, p_role, p_region, p_is_national)
  ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    name = EXCLUDED.name,
    role = EXCLUDED.role,
    region = EXCLUDED.region,
    is_national = EXCLUDED.is_national;
  
  RETURN p_user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 3. Grant permissions
GRANT EXECUTE ON FUNCTION public.sync_clerk_user TO authenticated, anon;

-- 4. Example: Manually add your first user
-- Replace with your actual Clerk user ID and email
-- SELECT public.sync_clerk_user(
--   'user_2abc123xyz'::UUID,  -- Your Clerk user ID
--   'your@email.com',
--   'Your Name',
--   'HR_Manager',
--   NULL,
--   true
-- );

-- 5. View all users with their Clerk IDs
SELECT 
  id as clerk_user_id,
  email,
  name,
  role,
  region,
  is_national,
  created_at
FROM public.users
ORDER BY created_at DESC;

-- 6. Find your user by email and update to HR_Manager
-- UPDATE public.users 
-- SET role = 'HR_Manager', is_national = true 
-- WHERE email = 'your@email.com';

-- 7. Verify webhook is working by checking recent inserts
-- (Run this after signing up via Clerk)
-- SELECT * FROM public.users ORDER BY created_at DESC LIMIT 5;
