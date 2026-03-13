-- ============================================================
-- RECRUITMENT CRM — CLERK-COMPATIBLE SUPABASE SCHEMA
-- Run this ENTIRE script ONCE in Supabase SQL Editor
-- ============================================================
-- This schema:
-- 1. Uses TEXT for user IDs (Clerk-compatible)
-- 2. Properly configures RLS with Clerk JWT claims
-- 3. Sets up all tables, policies, and views
-- ============================================================

-- ============================================================
-- PART 1: CLEANUP (IF EXISTING)
-- ============================================================

-- Drop all views first (they depend on tables)
DROP VIEW IF EXISTS public.dashboard_metrics CASCADE;
DROP VIEW IF EXISTS public.region_performance CASCADE;
DROP VIEW IF EXISTS public.recruiter_performance CASCADE;
DROP VIEW IF EXISTS public.source_performance CASCADE;

-- Drop tables if they exist (to start fresh)
DROP TABLE IF EXISTS public.activity_log CASCADE;
DROP TABLE IF EXISTS public.import_presets CASCADE;
DROP TABLE IF EXISTS public.candidates CASCADE;
DROP TABLE IF EXISTS public.users CASCADE;

-- Drop types if they exist
DROP TYPE IF EXISTS user_role CASCADE;
DROP TYPE IF EXISTS candidate_status CASCADE;
DROP TYPE IF EXISTS office_region CASCADE;
DROP TYPE IF EXISTS candidate_source CASCADE;

-- Drop existing functions
DROP FUNCTION IF EXISTS public.my_user_id() CASCADE;
DROP FUNCTION IF EXISTS public.my_role() CASCADE;
DROP FUNCTION IF EXISTS public.my_region() CASCADE;
DROP FUNCTION IF EXISTS public.my_is_national() CASCADE;
DROP FUNCTION IF EXISTS public.sync_clerk_user() CASCADE;
DROP FUNCTION IF EXISTS public.handle_new_user() CASCADE;
DROP FUNCTION IF EXISTS public.set_updated_at() CASCADE;
DROP FUNCTION IF EXISTS public.log_candidate_changes() CASCADE;

-- ============================================================
-- PART 2: CREATE ENUMS
-- ============================================================

CREATE TYPE user_role        AS ENUM ('CEO', 'HR_Manager', 'Recruiter');
CREATE TYPE candidate_status AS ENUM ('New','Called','No Answer','Interested','Not Interested','Call Later','Wrong Number');
CREATE TYPE office_region    AS ENUM ('NCR','Kolkata','Bangalore','Hyderabad');
CREATE TYPE candidate_source AS ENUM ('Naukri','LinkedIn','Apna','Referral','Other');

-- ============================================================
-- PART 3: CREATE USERS TABLE (CLERK-COMPATIBLE)
-- ============================================================

CREATE TABLE public.users (
  id          TEXT PRIMARY KEY,  -- Clerk user ID (e.g., 'user_2abc123xyz')
  email       TEXT UNIQUE NOT NULL,
  name        TEXT NOT NULL,
  role        user_role NOT NULL DEFAULT 'Recruiter',
  region      office_region,
  is_national BOOLEAN NOT NULL DEFAULT false,
  created_at  TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_users_email ON public.users(email);
CREATE INDEX idx_users_role ON public.users(role);
CREATE INDEX idx_users_region ON public.users(region);

-- ============================================================
-- PART 4: CREATE CANDIDATES TABLE
-- ============================================================

CREATE TABLE public.candidates (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name           TEXT NOT NULL,
  phone          TEXT UNIQUE NOT NULL,
  email          TEXT UNIQUE,
  source         candidate_source DEFAULT 'Other',
  region         office_region,
  status         candidate_status NOT NULL DEFAULT 'New',
  assigned_to    TEXT REFERENCES public.users(id) ON DELETE SET NULL,
  remarks        TEXT,
  follow_up_date DATE,
  created_at     TIMESTAMPTZ DEFAULT now(),
  created_by     TEXT REFERENCES public.users(id),
  updated_at     TIMESTAMPTZ DEFAULT now(),
  updated_by     TEXT REFERENCES public.users(id)
);

CREATE INDEX idx_cand_assigned  ON public.candidates(assigned_to);
CREATE INDEX idx_cand_status    ON public.candidates(status);
CREATE INDEX idx_cand_region    ON public.candidates(region);
CREATE INDEX idx_cand_source    ON public.candidates(source);
CREATE INDEX idx_cand_followup  ON public.candidates(follow_up_date);
CREATE INDEX idx_cand_created   ON public.candidates(created_at DESC);

-- ============================================================
-- PART 5: CREATE ACTIVITY LOG TABLE
-- ============================================================

CREATE TABLE public.activity_log (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  candidate_id UUID REFERENCES public.candidates(id) ON DELETE CASCADE,
  action       TEXT NOT NULL,
  old_value    TEXT,
  new_value    TEXT,
  performed_by TEXT REFERENCES public.users(id),
  timestamp    TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_act_candidate ON public.activity_log(candidate_id);

-- ============================================================
-- PART 6: CREATE IMPORT PRESETS TABLE
-- ============================================================

CREATE TABLE public.import_presets (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name       TEXT NOT NULL,
  source     candidate_source,
  mapping    JSONB NOT NULL,
  created_by TEXT REFERENCES public.users(id),
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================================
-- PART 7: HELPER FUNCTIONS
-- ============================================================

-- Set updated_at timestamp
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN 
  NEW.updated_at = now(); 
  RETURN NEW; 
END;$$;

-- Log candidate changes
CREATE OR REPLACE FUNCTION public.log_candidate_changes()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  IF OLD.status IS DISTINCT FROM NEW.status THEN
    INSERT INTO public.activity_log(candidate_id,action,old_value,new_value,performed_by)
    VALUES(NEW.id,'status_changed',OLD.status::TEXT,NEW.status::TEXT,NEW.updated_by);
  END IF;
  IF OLD.assigned_to IS DISTINCT FROM NEW.assigned_to THEN
    INSERT INTO public.activity_log(candidate_id,action,old_value,new_value,performed_by)
    VALUES(NEW.id,'assigned',OLD.assigned_to::TEXT,NEW.assigned_to::TEXT,NEW.updated_by);
  END IF;
  IF OLD.follow_up_date IS DISTINCT FROM NEW.follow_up_date THEN
    INSERT INTO public.activity_log(candidate_id,action,old_value,new_value,performed_by)
    VALUES(NEW.id,'followup_set',OLD.follow_up_date::TEXT,NEW.follow_up_date::TEXT,NEW.updated_by);
  END IF;
  RETURN NEW;
END;$$;

-- Get current user ID from Clerk JWT (extracts 'sub' claim)
CREATE OR REPLACE FUNCTION public.my_user_id()
RETURNS TEXT LANGUAGE sql STABLE AS $$
  SELECT NULLIF(
    current_setting('request.jwt.claims', true)::json->>'sub',
    ''
  );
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

-- Sync Clerk user (for manual setup or webhook)
CREATE OR REPLACE FUNCTION public.sync_clerk_user(
  p_user_id TEXT,
  p_email TEXT,
  p_name TEXT,
  p_role user_role DEFAULT 'Recruiter',
  p_region office_region DEFAULT NULL,
  p_is_national BOOLEAN DEFAULT false
)
RETURNS TEXT AS $$
BEGIN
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

-- ============================================================
-- PART 8: TRIGGERS
-- ============================================================

-- Auto-update updated_at on candidates
CREATE TRIGGER candidates_updated_at
  BEFORE UPDATE ON public.candidates 
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Auto-log candidate changes
CREATE TRIGGER on_candidate_change
  AFTER UPDATE ON public.candidates 
  FOR EACH ROW EXECUTE FUNCTION public.log_candidate_changes();

-- ============================================================
-- PART 9: ENABLE ROW LEVEL SECURITY
-- ============================================================

ALTER TABLE public.users          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.candidates     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_log   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.import_presets ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- PART 10: RLS POLICIES - USERS TABLE
-- ============================================================

-- Allow anyone to read users (needed for UI and lookups)
DROP POLICY IF EXISTS "users_read_all" ON public.users;
CREATE POLICY "users_read_all" ON public.users
  FOR SELECT
  USING (true);

-- Allow webhook/service to insert users (Clerk webhook creates users)
DROP POLICY IF EXISTS "users_insert_all" ON public.users;
CREATE POLICY "users_insert_all" ON public.users
  FOR INSERT
  WITH CHECK (true);

-- Allow anyone to update users (webhook updates, users can update own)
DROP POLICY IF EXISTS "users_update_all" ON public.users;
CREATE POLICY "users_update_all" ON public.users
  FOR UPDATE
  USING (true);

-- Allow admin to delete users (cleanup)
DROP POLICY IF EXISTS "users_delete_all" ON public.users;
CREATE POLICY "users_delete_all" ON public.users
  FOR DELETE
  USING (true);

-- ============================================================
-- PART 11: RLS POLICIES - CANDIDATES TABLE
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
-- PART 12: RLS POLICIES - ACTIVITY LOG TABLE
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

-- Anyone can insert logs (trigger does this)
DROP POLICY IF EXISTS "activity_insert" ON public.activity_log;
CREATE POLICY "activity_insert" ON public.activity_log
  FOR INSERT
  WITH CHECK (true);

-- ============================================================
-- PART 13: RLS POLICIES - IMPORT PRESETS TABLE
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
-- PART 14: CREATE VIEWS
-- ============================================================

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
-- PART 15: WEBHOOK LOGS TABLE (MONITORING)
-- ============================================================

CREATE TABLE IF NOT EXISTS public.webhook_logs (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_type   TEXT NOT NULL,
  clerk_user_id TEXT NOT NULL,
  status       TEXT NOT NULL CHECK (status IN ('success', 'failed', 'retry')),
  error_message TEXT,
  payload      JSONB,
  attempt_count INTEGER DEFAULT 1,
  created_at   TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_webhook_logs_status ON public.webhook_logs(status);
CREATE INDEX idx_webhook_logs_created ON public.webhook_logs(created_at DESC);
CREATE INDEX idx_webhook_logs_user ON public.webhook_logs(clerk_user_id);

-- Enable RLS
ALTER TABLE public.webhook_logs ENABLE ROW LEVEL SECURITY;

-- Admin can read logs
DROP POLICY IF EXISTS "webhook_logs_admin_read" ON public.webhook_logs;
CREATE POLICY "webhook_logs_admin_read" ON public.webhook_logs
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.users 
      WHERE id = current_setting('app.current_user_id', true)::text
      AND role IN ('CEO', 'HR_Manager')
    )
  );

-- Insert logs (anyone can insert logs)
DROP POLICY IF EXISTS "webhook_logs_insert" ON public.webhook_logs;
CREATE POLICY "webhook_logs_insert" ON public.webhook_logs
  FOR INSERT
  WITH CHECK (true);

-- Webhook stats view
CREATE OR REPLACE VIEW public.webhook_stats AS
SELECT
  DATE(created_at) as log_date,
  event_type,
  status,
  COUNT(*) as count,
  COUNT(*) FILTER (WHERE status = 'success') as successes,
  COUNT(*) FILTER (WHERE status = 'failed') as failures,
  ROUND(COUNT(*) FILTER (WHERE status = 'success')::NUMERIC / COUNT(*) * 100, 2) as success_rate
FROM public.webhook_logs
GROUP BY DATE(created_at), event_type, status
ORDER BY log_date DESC, event_type;

-- Recent failures view
CREATE OR REPLACE VIEW public.webhook_failures AS
SELECT
  id,
  event_type,
  clerk_user_id,
  error_message,
  attempt_count,
  created_at
FROM public.webhook_logs
WHERE status = 'failed'
ORDER BY created_at DESC
LIMIT 100;

-- Cleanup old logs function
CREATE OR REPLACE FUNCTION public.cleanup_old_webhook_logs(days_to_keep INTEGER DEFAULT 30)
RETURNS INTEGER AS $$
DECLARE
  deleted_count INTEGER;
BEGIN
  DELETE FROM public.webhook_logs
  WHERE created_at < NOW() - (days_to_keep || ' days')::INTERVAL;
  
  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  RETURN deleted_count;
END;
$$ LANGUAGE plpgsql;

-- ============================================================
-- PART 16: GRANT PERMISSIONS
-- ============================================================

-- Grant usage on helper functions
GRANT EXECUTE ON FUNCTION public.my_user_id() TO authenticated, anon;
GRANT EXECUTE ON FUNCTION public.my_role() TO authenticated, anon;
GRANT EXECUTE ON FUNCTION public.my_region() TO authenticated, anon;
GRANT EXECUTE ON FUNCTION public.my_is_national() TO authenticated, anon;
GRANT EXECUTE ON FUNCTION public.sync_clerk_user TO authenticated, anon;
GRANT EXECUTE ON FUNCTION public.cleanup_old_webhook_logs TO authenticated, anon;

-- Grant access to tables (RLS will filter)
GRANT SELECT ON public.users TO authenticated, anon;
GRANT SELECT, INSERT, UPDATE ON public.candidates TO authenticated, anon;
GRANT SELECT, INSERT ON public.activity_log TO authenticated, anon;
GRANT SELECT, INSERT ON public.webhook_logs TO authenticated, anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.import_presets TO authenticated, anon;
GRANT SELECT ON public.dashboard_metrics TO authenticated, anon;
GRANT SELECT ON public.region_performance TO authenticated, anon;
GRANT SELECT ON public.source_performance TO authenticated, anon;
GRANT SELECT ON public.recruiter_performance TO authenticated, anon;
GRANT SELECT ON public.webhook_stats TO authenticated, anon;
GRANT SELECT ON public.webhook_failures TO authenticated, anon;

-- ============================================================
-- SCHEMA SETUP COMPLETE!
-- ============================================================
-- Your intern should now:
-- 1. Configure Clerk webhook (see INTERN_SETUP_GUIDE.md)
-- 2. Make themselves CEO (see Step 7 in guide)
-- 3. Start adding users via /admin/users
-- ============================================================
