-- ============================================================
-- DEBUG: CHECK WEBHOOK & RLS SETUP
-- Run this in Supabase SQL Editor to verify setup
-- ============================================================

-- 1. Check if users table exists and has correct structure
SELECT column_name, data_type, is_nullable 
FROM information_schema.columns 
WHERE table_schema = 'public' AND table_name = 'users'
ORDER BY ordinal_position;

-- 2. Check if RLS is enabled
SELECT tablename, rowsecurity 
FROM pg_tables 
WHERE schemaname = 'public' AND tablename = 'users';

-- 3. Check existing policies on users table
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check 
FROM pg_policies 
WHERE tablename = 'users';

-- 4. Check if users table has any data
SELECT COUNT(*) as user_count FROM public.users;

-- 5. View all users (if any)
SELECT id, email, name, role, region, is_national, created_at 
FROM public.users 
ORDER BY created_at DESC;

-- 6. Test inserting a user manually (simulates webhook)
INSERT INTO public.users (id, email, name, role, region, is_national)
VALUES (
  'test_user_123',
  'test@example.com',
  'Test User',
  'Recruiter',
  NULL,
  false
)
ON CONFLICT (id) DO UPDATE SET
  email = EXCLUDED.email,
  name = EXCLUDED.name;

-- Verify insert worked
SELECT * FROM public.users WHERE id = 'test_user_123';

-- Clean up test user
DELETE FROM public.users WHERE id = 'test_user_123';

-- 7. Check helper functions exist
SELECT routine_name, routine_type 
FROM information_schema.routines 
WHERE routine_schema = 'public' 
AND routine_name IN ('my_user_id', 'my_role', 'my_region', 'my_is_national', 'sync_clerk_user');

-- 8. Test helper function
SELECT my_user_id() as current_user_id;

-- ============================================================
-- FIX: If policies are missing, run this:
-- ============================================================

-- Ensure INSERT policy exists for users table
DROP POLICY IF EXISTS "users_insert_anon" ON public.users;
CREATE POLICY "users_insert_anon" ON public.users
  FOR INSERT
  WITH CHECK (true);

-- Ensure UPDATE policy exists
DROP POLICY IF EXISTS "users_update_all" ON public.users;
CREATE POLICY "users_update_all" ON public.users
  FOR UPDATE
  USING (true);

-- Ensure DELETE policy exists
DROP POLICY IF EXISTS "users_delete_admin" ON public.users;
CREATE POLICY "users_delete_admin" ON public.users
  FOR DELETE
  USING (true);

-- Verify policies
SELECT policyname, cmd 
FROM pg_policies 
WHERE tablename = 'users';
