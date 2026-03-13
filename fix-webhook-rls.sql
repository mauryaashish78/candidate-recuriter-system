-- ============================================================
-- FIX: Allow Webhook to Insert Users
-- ============================================================
-- The webhook needs to INSERT users into the users table
-- This policy allows anon/authenticated users to insert
-- (Safe because Clerk webhook verifies signature before inserting)

-- Drop existing policies on users table
DROP POLICY IF EXISTS "users_insert_webhook" ON public.users;

-- Create policy to allow inserts (webhook uses this)
CREATE POLICY "users_insert_webhook" ON public.users 
  FOR INSERT 
  WITH CHECK (true);

-- Ensure SELECT policy exists
DROP POLICY IF EXISTS "users_read_all" ON public.users;
CREATE POLICY "users_read_all" ON public.users 
  FOR SELECT 
  USING (true);

-- Ensure UPDATE policy exists (for own record)
DROP POLICY IF EXISTS "users_update_own" ON public.users;
CREATE POLICY "users_update_own" ON public.users 
  FOR UPDATE 
  USING (id = my_user_id() OR my_role() = 'CEO');

-- Also ensure candidates table has proper INSERT policy for webhooks
DROP POLICY IF EXISTS "candidates_insert_auth" ON public.candidates;
CREATE POLICY "candidates_insert_auth" ON public.candidates 
  FOR INSERT 
  WITH CHECK (true);
