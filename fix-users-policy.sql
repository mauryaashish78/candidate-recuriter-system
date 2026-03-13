-- ============================================================
-- FIX: Add missing INSERT policy for users table
-- Run this in Supabase SQL Editor to fix webhook issues
-- ============================================================

-- This fixes the issue where Clerk webhooks cannot create users

-- 1. Drop old restrictive policies
DROP POLICY IF EXISTS "users_update_own" ON public.users;

-- 2. Create new permissive policies for webhook to work
DROP POLICY IF EXISTS "users_insert_all" ON public.users;
CREATE POLICY "users_insert_all" ON public.users
  FOR INSERT
  WITH CHECK (true);

DROP POLICY IF EXISTS "users_update_all" ON public.users;
CREATE POLICY "users_update_all" ON public.users
  FOR UPDATE
  USING (true);

DROP POLICY IF EXISTS "users_delete_all" ON public.users;
CREATE POLICY "users_delete_all" ON public.users
  FOR DELETE
  USING (true);

-- 3. Verify policies
SELECT policyname, cmd, qual, with_check 
FROM pg_policies 
WHERE tablename = 'users'
ORDER BY cmd, policyname;

-- ============================================================
-- TEST: Try inserting a user (should work now)
-- ============================================================

INSERT INTO public.users (id, email, name, role, region, is_national)
VALUES (
  'test_clerk_user_123',
  'test@clerk.dev',
  'Test Clerk User',
  'Recruiter',
  NULL,
  false
)
ON CONFLICT (id) DO UPDATE SET
  email = EXCLUDED.email,
  name = EXCLUDED.name;

-- Verify it worked
SELECT * FROM public.users WHERE id = 'test_clerk_user_123';

-- Clean up
DELETE FROM public.users WHERE id = 'test_clerk_user_123';

-- ============================================================
-- After running this, Clerk webhooks should work!
-- ============================================================
