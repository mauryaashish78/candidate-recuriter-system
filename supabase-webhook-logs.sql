-- ============================================================
-- WEBHOOK LOGS TABLE - Track all webhook attempts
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

-- ============================================================
-- WEBHOOK STATS VIEW
-- ============================================================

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

-- ============================================================
-- RECENT FAILURES VIEW (for admin dashboard)
-- ============================================================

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

-- ============================================================
-- CLEANUP OLD LOGS (run weekly via cron)
-- ============================================================

-- Function to cleanup logs older than 30 days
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
-- USAGE:
-- ============================================================
-- View recent failures: SELECT * FROM public.webhook_failures;
-- View stats: SELECT * FROM public.webhook_stats;
-- Cleanup old logs: SELECT public.cleanup_old_webhook_logs(30);
