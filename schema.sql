-- ================================================================
-- PolitIQ — schema.sql
-- Full production database schema
-- Run in: Supabase Dashboard → SQL Editor
-- Safe to re-run: all statements use IF NOT EXISTS
-- ================================================================

-- Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ─────────────────────────────────────────────────────
-- 1. PROFILES
-- ─────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS profiles (
  id            UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email         TEXT,
  display_name  TEXT,
  role          TEXT NOT NULL DEFAULT 'analyst'
                CHECK (role IN ('analyst','journalist','lobbyist','consultant','staff','admin','enterprise')),
  plan          TEXT NOT NULL DEFAULT 'free'
                CHECK (plan IN ('free','premium','pro','enterprise')),
  organisation  TEXT,
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "profiles_own_access" ON profiles;
CREATE POLICY "profiles_own_access" ON profiles
  FOR ALL USING (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_admin_access" ON profiles;
CREATE POLICY "profiles_admin_access" ON profiles
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid() AND p.role = 'admin'
    )
  );

-- Auto-create profile on user signup
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  INSERT INTO profiles (id, email, display_name, role, plan)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'display_name', split_part(NEW.email,'@',1)),
    COALESCE(NEW.raw_user_meta_data->>'role', 'analyst'),
    'free'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE handle_new_user();

-- ─────────────────────────────────────────────────────
-- 2. SITE SETTINGS
-- ─────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS site_settings (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key         TEXT UNIQUE NOT NULL,
  value       TEXT,
  updated_by  UUID REFERENCES auth.users(id),
  updated_at  TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE site_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "settings_admin_only" ON site_settings;
CREATE POLICY "settings_admin_only" ON site_settings
  FOR ALL USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

DROP POLICY IF EXISTS "settings_read_all" ON site_settings;
CREATE POLICY "settings_read_all" ON site_settings
  FOR SELECT USING (true);

-- Default settings
INSERT INTO site_settings (key, value) VALUES
  ('maintenance',         'false'),
  ('registrations_open',  'true'),
  ('beta_mode',           'false'),
  ('ai_features',         'true'),
  ('sms_alerts',          'false'),
  ('public_briefings',    'false'),
  ('trial_days',          '14'),
  ('report_limit',        '10'),
  ('max_users',           '500')
ON CONFLICT (key) DO NOTHING;

-- ─────────────────────────────────────────────────────
-- 3. INTELLIGENCE REPORTS
-- ─────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS intelligence_reports (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_by    UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  topic         TEXT NOT NULL,
  title         TEXT,
  type          TEXT DEFAULT 'analysis'
                CHECK (type IN ('analysis','briefing','forecast','crisis','debate','influence','sentiment')),
  content       JSONB DEFAULT '{}',
  threat_score  NUMERIC(4,1) DEFAULT 0,
  urgency_level TEXT DEFAULT 'INFO',
  is_public     BOOLEAN DEFAULT FALSE,
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE intelligence_reports ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "reports_own_access" ON intelligence_reports;
CREATE POLICY "reports_own_access" ON intelligence_reports
  FOR ALL USING (auth.uid() = created_by);

DROP POLICY IF EXISTS "reports_admin_access" ON intelligence_reports;
CREATE POLICY "reports_admin_access" ON intelligence_reports
  FOR ALL USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

DROP POLICY IF EXISTS "reports_public_read" ON intelligence_reports;
CREATE POLICY "reports_public_read" ON intelligence_reports
  FOR SELECT USING (is_public = TRUE);

-- ─────────────────────────────────────────────────────
-- 4. SAVED ANALYSES
-- ─────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS saved_analyses (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  title       TEXT,
  topic       TEXT,
  type        TEXT DEFAULT 'analysis',
  content     JSONB DEFAULT '{}',
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE saved_analyses ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "analyses_own_access" ON saved_analyses;
CREATE POLICY "analyses_own_access" ON saved_analyses
  FOR ALL USING (auth.uid() = user_id);

-- ─────────────────────────────────────────────────────
-- 5. WATCHLISTS
-- ─────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS watchlists (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  name        TEXT NOT NULL,
  type        TEXT DEFAULT 'topic'
              CHECK (type IN ('politician','topic','party','journalist','policy','other')),
  notes       TEXT,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE watchlists ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "watchlists_own_access" ON watchlists;
CREATE POLICY "watchlists_own_access" ON watchlists
  FOR ALL USING (auth.uid() = user_id);

-- ─────────────────────────────────────────────────────
-- 6. ALERTS
-- ─────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS alerts (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  title       TEXT NOT NULL,
  message     TEXT,
  type        TEXT DEFAULT 'info'
              CHECK (type IN ('info','warning','critical','sms')),
  read        BOOLEAN DEFAULT FALSE,
  source      TEXT,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE alerts ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "alerts_own_access" ON alerts;
CREATE POLICY "alerts_own_access" ON alerts
  FOR ALL USING (auth.uid() = user_id);

-- ─────────────────────────────────────────────────────
-- 7. ADMIN LOGS
-- ─────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS admin_logs (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id      UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  admin_email   TEXT,
  action        TEXT NOT NULL,
  target_id     UUID,
  target_email  TEXT,
  details       TEXT,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE admin_logs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "logs_admin_only" ON admin_logs;
CREATE POLICY "logs_admin_only" ON admin_logs
  FOR ALL USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- ─────────────────────────────────────────────────────
-- 8. INDEXES
-- ─────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_reports_user    ON intelligence_reports (created_by);
CREATE INDEX IF NOT EXISTS idx_reports_type    ON intelligence_reports (type);
CREATE INDEX IF NOT EXISTS idx_reports_created ON intelligence_reports (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_alerts_user     ON alerts (user_id, read);
CREATE INDEX IF NOT EXISTS idx_watchlist_user  ON watchlists (user_id);
CREATE INDEX IF NOT EXISTS idx_admin_logs_date ON admin_logs (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_analyses_user   ON saved_analyses (user_id);

-- ─────────────────────────────────────────────────────
-- DONE
-- ─────────────────────────────────────────────────────
-- Run this entire file once in Supabase SQL Editor.
-- Then set your first user's role to 'admin' manually:
--
--   UPDATE profiles SET role = 'admin' WHERE email = 'your@email.com';
--
-- Then configure all API keys via the Admin Portal → API Config tab.
-- ─────────────────────────────────────────────────────
