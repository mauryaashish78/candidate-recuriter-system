-- ============================================================
-- RECRUITMENT CRM - CLERK + RLS SETUP
-- Run this ENTIRE script ONCE in Supabase SQL Editor
-- ============================================================
-- This script:
-- 1. Removes Supabase Auth dependencies
-- 2. Sets up Clerk-compatible users table
-- 3. Enables Row Level Security (RLS)
-- 4. Creates policies for CEO, HR_Manager, Recruiter roles
-- ============================================================

-- ============================================================
-- PART 1: CLEANUP OLD SETUP
-- ============================================================

-- Delete existing users (Clerk will create new ones)
DELETE FROM public.users;

-- Drop old Supabase Auth trigger
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP FUNCTION IF EXISTS public.handle_new_user();

-- Remove auth.users foreign key constraint
ALTER TABLE public.users DROP CONSTRAINT IF EXISTS users_id_fkey;

-- ============================================================
-- PART 2: RECREATE USERS TABLE (Clerk-compatible)
-- ============================================================

CREATE TABLE IF NOT EXISTS public.users_new (
  id          TEXT PRIMARY KEY,
  email       TEXT UNIQUE NOT NULL,
  name        TEXT NOT NULL,
  role        user_role NOT NULL DEFAULT 'Recruiter',
  region      office_region,
  is_national BOOLEAN NOT NULL DEFAULT false,
  created_at  TIMESTAMPTZ DEFAULT now()
);

-- Copy existing data if any
INSERT INTO public.users_new 
SELECT * FROM public.users 
ON CONFLICT (id) DO NOTHING;

-- Drop old and rename
DROP TABLE IF EXISTS public.users;
ALTER TABLE public.users_new RENAME TO users;

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_users_email ON public.users(email);
CREATE INDEX IF NOT EXISTS idx_users_role ON public.users(role);
CREATE INDEX IF NOT EXISTS idx_users_region ON public.users(region);

-- ============================================================
-- PART 3: ENABLE ROW LEVEL SECURITY
-- ============================================================

ALTER TABLE public.users          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.candidates     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_log   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.import_presets ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- PART 4: CREATE HELPER FUNCTIONS (Clerk-compatible)
-- ============================================================

-- Get current user ID from Clerk JWT
CREATE OR REPLACE FUNCTION public.my_user_id() 
RETURNS TEXT LANGUAGE sql STABLE AS $$ 
  SELECT NULLIF(
    current_setting('request.jwt.claims', true)::json->>'sub', 
    ''
  )::TEXT;
$$;

-- Get current user role
CREATE OR REPLACE FUNCTION public.my_role() 
RETURNS user_role LANGUAGE sql STABLE SECURITY DEFINER AS $$ 
  SELECT role FROM public.users WHERE id = my_user_id();
$$;

-- Get current user region
CREATE OR REPLACE FUNCTION public.my_region() 
RETURNS office_region LANGUAGE sql STABLE SECURITY DEFINER AS $$ 
  SELECT region FROM public.users WHERE id = my_user_id();
$$;

-- Check if user is national (can access all regions)
CREATE OR REPLACE FUNCTION public.my_is_national() 
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER AS $$ 
  SELECT COALESCE(is_national, false) FROM public.users WHERE id = my_user_id();
$$;

-- ============================================================
-- PART 5: RLS POLICIES - USERS TABLE
-- ============================================================

DROP POLICY IF EXISTS "users_read_all" ON public.users;
CREATE POLICY "users_read_all" ON public.users 
  FOR SELECT 
  USING (true);

DROP POLICY IF EXISTS "users_update_own" ON public.users;
CREATE POLICY "users_update_own" ON public.users 
  FOR UPDATE 
  USING (id = my_user_id());

-- ============================================================
-- PART 6: RLS POLICIES - CANDIDATES TABLE
-- ============================================================

-- CEO: Full access to all candidates
DROP POLICY IF EXISTS "candidates_ceo_all" ON public.candidates;
CREATE POLICY "candidates_ceo_all" ON public.candidates 
  FOR ALL 
  USING (my_role() = 'CEO');

-- HR_Manager: Access based on region
DROP POLICY IF EXISTS "candidates_hr_all" ON public.candidates;
CREATE POLICY "candidates_hr_all" ON public.candidates 
  FOR ALL 
  USING (
    my_role() = 'HR_Manager' AND (
      my_is_national() OR 
      region = my_region() OR 
      region IS NULL
    )
  );

-- Recruiter: Access only assigned candidates
DROP POLICY IF EXISTS "candidates_recruiter_read" ON public.candidates;
CREATE POLICY "candidates_recruiter_read" ON public.candidates 
  FOR SELECT 
  USING (
    my_role() = 'Recruiter' AND 
    assigned_to = my_user_id()
  );

DROP POLICY IF EXISTS "candidates_recruiter_update" ON public.candidates;
CREATE POLICY "candidates_recruiter_update" ON public.candidates 
  FOR UPDATE 
  USING (
    my_role() = 'Recruiter' AND 
    assigned_to = my_user_id()
  )
  WITH CHECK (
    my_role() = 'Recruiter' AND 
    assigned_to = my_user_id()
  );

-- ============================================================
-- PART 7: RLS POLICIES - ACTIVITY LOG TABLE
-- ============================================================

-- Admin can read all logs
DROP POLICY IF EXISTS "activity_admin_read" ON public.activity_log;
CREATE POLICY "activity_admin_read" ON public.activity_log 
  FOR SELECT 
  USING (my_role() IN ('CEO', 'HR_Manager'));

-- Recruiter can read own logs
DROP POLICY IF EXISTS "activity_recruiter_read" ON public.activity_log;
CREATE POLICY "activity_recruiter_read" ON public.activity_log 
  FOR SELECT 
  USING (
    my_role() = 'Recruiter' AND 
    performed_by = my_user_id()
  );

-- Anyone can insert logs
DROP POLICY IF EXISTS "activity_insert" ON public.activity_log;
CREATE POLICY "activity_insert" ON public.activity_log 
  FOR INSERT 
  WITH CHECK (true);

-- ============================================================
-- PART 8: RLS POLICIES - IMPORT PRESETS TABLE
-- ============================================================

-- Admin can manage all presets
DROP POLICY IF EXISTS "presets_admin_all" ON public.import_presets;
CREATE POLICY "presets_admin_all" ON public.import_presets 
  FOR ALL 
  USING (my_role() IN ('CEO', 'HR_Manager'));

-- Recruiter can read all presets
DROP POLICY IF EXISTS "presets_recruiter_read" ON public.import_presets;
CREATE POLICY "presets_recruiter_read" ON public.import_presets 
  FOR SELECT 
  USING (my_role() = 'Recruiter');

-- Recruiter can create own presets
DROP POLICY IF EXISTS "presets_recruiter_create" ON public.import_presets;
CREATE POLICY "presets_recruiter_create" ON public.import_presets 
  FOR INSERT 
  WITH CHECK (created_by = my_user_id());

-- Recruiter can manage own presets
DROP POLICY IF EXISTS "presets_recruiter_own" ON public.import_presets;
CREATE POLICY "presets_recruiter_own" ON public.import_presets 
  FOR UPDATE 
  USING (created_by = my_user_id());

DROP POLICY IF EXISTS "presets_recruiter_delete" ON public.import_presets;
CREATE POLICY "presets_recruiter_delete" ON public.import_presets 
  FOR DELETE 
  USING (created_by = my_user_id());

-- ============================================================
-- PART 9: RECREATE VIEWS
-- ============================================================

DROP VIEW IF EXISTS public.dashboard_metrics;
DROP VIEW IF EXISTS public.region_performance;
DROP VIEW IF EXISTS public.recruiter_performance;
DROP VIEW IF EXISTS public.source_performance;

-- Dashboard metrics
CREATE VIEW public.dashboard_metrics AS
SELECT
  COUNT(*)                                                              AS total_candidates,
  COUNT(*) FILTER(WHERE status='New')                                   AS new_count,
  COUNT(*) FILTER(WHERE status!='New')                                  AS called_count,
  COUNT(*) FILTER(WHERE status='Interested')                            AS interested_count,
  COUNT(*) FILTER(WHERE status='Not Interested')                        AS not_interested_count,
  COUNT(*) FILTER(WHERE status='No Answer')                             AS no_answer_count,
  COUNT(*) FILTER(WHERE status='Wrong Number')                          AS wrong_number_count,
  COUNT(*) FILTER(WHERE status='Call Later')                            AS call_later_count,
  COUNT(*) FILTER(WHERE assigned_to IS NULL)                            AS unassigned_count,
  COUNT(*) FILTER(WHERE follow_up_date<CURRENT_DATE AND status='Call Later') AS overdue_count
FROM public.candidates;

-- Region performance
CREATE VIEW public.region_performance AS
SELECT
  COALESCE(region::TEXT,'Unassigned')                                   AS region,
  COUNT(*)                                                              AS total,
  COUNT(*) FILTER(WHERE status!='New')                                  AS called,
  COUNT(*) FILTER(WHERE status='Interested')                            AS interested,
  COUNT(*) FILTER(WHERE status='Not Interested')                        AS not_interested,
  COUNT(*) FILTER(WHERE status='No Answer')                             AS no_answer,
  COUNT(*) FILTER(WHERE status='Wrong Number')                          AS wrong_number,
  CASE WHEN COUNT(*) FILTER(WHERE status!='New')>0
    THEN ROUND(COUNT(*) FILTER(WHERE status='Interested')::NUMERIC/COUNT(*) FILTER(WHERE status!='New')*100,1)
    ELSE 0 END                                                           AS conversion_pct
FROM public.candidates 
GROUP BY region;

-- Source performance
CREATE VIEW public.source_performance AS
SELECT
  COALESCE(source::TEXT,'Other')                                        AS source,
  COUNT(*)                                                              AS total,
  COUNT(*) FILTER(WHERE status!='New')                                  AS called,
  COUNT(*) FILTER(WHERE status='Interested')                            AS interested,
  COUNT(*) FILTER(WHERE status='Not Interested')                        AS not_interested,
  COUNT(*) FILTER(WHERE status='No Answer')                             AS no_answer,
  CASE WHEN COUNT(*) FILTER(WHERE status!='New')>0
    THEN ROUND(COUNT(*) FILTER(WHERE status='Interested')::NUMERIC/COUNT(*) FILTER(WHERE status!='New')*100,1)
    ELSE 0 END                                                           AS conversion_pct
FROM public.candidates 
GROUP BY source;

-- Recruiter performance
CREATE VIEW public.recruiter_performance AS
SELECT
  u.id, u.name, u.email, u.region::TEXT                                 AS region,
  COUNT(c.id)                                                           AS total_assigned,
  COUNT(c.id) FILTER(WHERE c.status!='New')                            AS total_called,
  COUNT(c.id) FILTER(WHERE c.status='Interested')                      AS interested,
  COUNT(c.id) FILTER(WHERE c.status='Not Interested')                  AS not_interested,
  COUNT(c.id) FILTER(WHERE c.status='No Answer')                       AS no_answer,
  COUNT(c.id) FILTER(WHERE c.status='Wrong Number')                    AS wrong_number,
  COUNT(c.id) FILTER(WHERE c.status='Call Later')                      AS call_later,
  COUNT(c.id) FILTER(WHERE c.follow_up_date<CURRENT_DATE AND c.status='Call Later') AS overdue,
  CASE WHEN COUNT(c.id) FILTER(WHERE c.status!='New')>0
    THEN ROUND(COUNT(c.id) FILTER(WHERE c.status='Interested')::NUMERIC/COUNT(c.id) FILTER(WHERE c.status!='New')*100,1)
    ELSE 0 END                                                           AS conversion_pct
FROM public.users u
LEFT JOIN public.candidates c ON c.assigned_to=u.id
WHERE u.role='Recruiter'
GROUP BY u.id,u.name,u.email,u.region;

-- ============================================================
-- PART 10: GRANT PERMISSIONS
-- ============================================================

-- Grant usage on helper functions
GRANT EXECUTE ON FUNCTION public.my_user_id() TO authenticated, anon;
GRANT EXECUTE ON FUNCTION public.my_role() TO authenticated, anon;
GRANT EXECUTE ON FUNCTION public.my_region() TO authenticated, anon;
GRANT EXECUTE ON FUNCTION public.my_is_national() TO authenticated, anon;

-- Grant access to tables (RLS will filter)
GRANT SELECT ON public.users TO authenticated, anon;
GRANT SELECT, INSERT, UPDATE ON public.candidates TO authenticated, anon;
GRANT SELECT, INSERT ON public.activity_log TO authenticated, anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.import_presets TO authenticated, anon;
GRANT SELECT ON public.dashboard_metrics TO authenticated, anon;
GRANT SELECT ON public.region_performance TO authenticated, anon;
GRANT SELECT ON public.source_performance TO authenticated, anon;
GRANT SELECT ON public.recruiter_performance TO authenticated, anon;

-- ============================================================
-- SETUP COMPLETE!
-- ============================================================
-- Next steps:
-- 1. Set up Clerk (see CLERK_RLS_SETUP.md)
-- 2. Create first user via /login
-- 3. Update user role in Supabase:
--    UPDATE public.users SET role='HR_Manager', is_national=true 
--    WHERE email='your@email.com';
-- ============================================================
