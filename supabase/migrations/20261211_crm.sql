-- Sales & marketing CRM — schema
--
-- One row per guest phone number (crm_leads), with everything that happens to
-- that guest on one timeline (crm_activities): form fills, missed/incoming
-- calls, WhatsApp messages, notes, stage changes and booking attempts.
--
-- Run this once in the Supabase SQL editor. Every statement is idempotent, so
-- re-running it is safe. Nothing here touches the booking tables.
--
-- Access: every table has RLS switched on and NO policies. Only the server
-- (service-role key) reads or writes them; the browser never queries these
-- tables directly. Who may see what is enforced in src/lib/crm/permissions.js.

-- ── 1. CRM team roles ───────────────────────────────────────────────────────
-- Panel access still comes from user_profiles (admin / front_desk / read_only).
-- This table adds the CRM role on top. A panel admin with no row here is a CRM
-- owner; front desk with no row gets the front-desk CRM view.
CREATE TABLE IF NOT EXISTS crm_members (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL,
  crm_role text NOT NULL CHECK (crm_role IN ('owner', 'manager', 'sales', 'marketing', 'front_desk')),
  -- Sales staff who receive new leads in turn.
  receives_leads boolean NOT NULL DEFAULT false,
  -- Interests this person is assigned (empty = all). e.g. {resort,day_outing}
  lead_interests text[] NOT NULL DEFAULT '{}',
  is_active boolean NOT NULL DEFAULT true,
  last_assigned_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ── 2. Leads ────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS crm_leads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL DEFAULT 'Unknown',
  -- Digits only with country code, e.g. 919827041210. The matching key for
  -- calls, WhatsApp and forms, so the same person is one lead, not three.
  phone text,
  email text,
  city text,
  interest text NOT NULL DEFAULT 'other'
    CHECK (interest IN ('resort', 'day_outing', 'hiking', 'event', 'other')),
  source text NOT NULL DEFAULT 'manual'
    CHECK (source IN ('meta', 'website', 'google_ads', 'booking_abandoned', 'call', 'whatsapp', 'manual', 'import', 'referral', 'walk_in', 'ota')),
  -- Campaign / form / page name, free text.
  source_detail text,
  utm jsonb NOT NULL DEFAULT '{}'::jsonb,
  stage text NOT NULL DEFAULT 'new'
    CHECK (stage IN ('new', 'contacted', 'interested', 'quote_sent', 'booked', 'not_answering', 'lost')),
  lost_reason text,
  owner_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  next_follow_up_at timestamptz,
  last_contacted_at timestamptz,
  call_attempts integer NOT NULL DEFAULT 0,
  -- Answers from the lead form: [{ "q": "People", "a": "4" }, ...]
  form_answers jsonb NOT NULL DEFAULT '[]'::jsonb,
  -- Meta lead id, Google lead id, import row key, etc. Used to skip duplicates.
  external_ids jsonb NOT NULL DEFAULT '{}'::jsonb,
  booking_id uuid,
  marketing_opt_out boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS crm_leads_phone_key ON crm_leads (phone) WHERE phone IS NOT NULL;
CREATE INDEX IF NOT EXISTS crm_leads_stage_idx ON crm_leads (stage);
CREATE INDEX IF NOT EXISTS crm_leads_owner_idx ON crm_leads (owner_id);
CREATE INDEX IF NOT EXISTS crm_leads_follow_up_idx ON crm_leads (next_follow_up_at);
CREATE INDEX IF NOT EXISTS crm_leads_created_idx ON crm_leads (created_at DESC);
CREATE INDEX IF NOT EXISTS crm_leads_external_ids_idx ON crm_leads USING gin (external_ids);

-- ── 3. Timeline ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS crm_activities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id uuid NOT NULL REFERENCES crm_leads(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN (
    'form', 'note', 'call_missed', 'call_incoming', 'call_outcome',
    'whatsapp_in', 'whatsapp_out', 'booking', 'stage', 'assign', 'follow_up', 'system', 'import'
  )),
  body text NOT NULL DEFAULT '',
  meta jsonb NOT NULL DEFAULT '{}'::jsonb,
  actor_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  actor_name text,
  occurred_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS crm_activities_lead_idx ON crm_activities (lead_id, occurred_at DESC);

-- ── 4. Calls on the business phone (no recordings) ──────────────────────────
CREATE TABLE IF NOT EXISTS crm_calls (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  phone text NOT NULL,
  lead_id uuid REFERENCES crm_leads(id) ON DELETE SET NULL,
  direction text NOT NULL CHECK (direction IN ('missed', 'incoming', 'outgoing')),
  occurred_at timestamptz NOT NULL DEFAULT now(),
  -- A missed call stays on the Today screen until someone calls back.
  handled_at timestamptz,
  handled_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  device text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- The phone app can retry; the same number at the same minute is one call.
CREATE UNIQUE INDEX IF NOT EXISTS crm_calls_dedupe_key ON crm_calls (phone, direction, date_trunc('minute', occurred_at AT TIME ZONE 'UTC'));
CREATE INDEX IF NOT EXISTS crm_calls_open_missed_idx ON crm_calls (occurred_at DESC) WHERE direction = 'missed' AND handled_at IS NULL;

-- ── 5. WhatsApp messages ────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS crm_wa_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  wa_message_id text UNIQUE,
  lead_id uuid REFERENCES crm_leads(id) ON DELETE SET NULL,
  phone text NOT NULL,
  direction text NOT NULL CHECK (direction IN ('in', 'out')),
  msg_type text NOT NULL DEFAULT 'text',
  body text NOT NULL DEFAULT '',
  template_name text,
  status text NOT NULL DEFAULT 'sent' CHECK (status IN ('received', 'queued', 'sent', 'delivered', 'read', 'failed')),
  error text,
  -- Which feature sent it: inbox, auto_not_answering, journey, campaign.
  origin text NOT NULL DEFAULT 'inbox',
  sent_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  read_by_staff_at timestamptz,
  occurred_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS crm_wa_messages_phone_idx ON crm_wa_messages (phone, occurred_at DESC);
CREATE INDEX IF NOT EXISTS crm_wa_messages_lead_idx ON crm_wa_messages (lead_id, occurred_at DESC);

-- ── 6. Campaigns (bulk WhatsApp) ────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS crm_campaigns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  template_name text NOT NULL,
  template_language text NOT NULL DEFAULT 'en',
  -- Filter used to pick recipients: { interest, stage, source, created_within_days, booked }
  audience jsonb NOT NULL DEFAULT '{}'::jsonb,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'scheduled', 'sending', 'done', 'cancelled')),
  scheduled_at timestamptz,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS crm_campaign_recipients (
  campaign_id uuid NOT NULL REFERENCES crm_campaigns(id) ON DELETE CASCADE,
  lead_id uuid NOT NULL REFERENCES crm_leads(id) ON DELETE CASCADE,
  phone text NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'delivered', 'read', 'replied', 'failed', 'skipped')),
  wa_message_id text,
  error text,
  sent_at timestamptz,
  PRIMARY KEY (campaign_id, lead_id)
);

CREATE INDEX IF NOT EXISTS crm_campaign_recipients_pending_idx ON crm_campaign_recipients (campaign_id) WHERE status = 'pending';

-- ── 7. Guest messages (automatic WhatsApp journey per booking) ──────────────
CREATE TABLE IF NOT EXISTS crm_journey_steps (
  step_key text PRIMARY KEY CHECK (step_key IN ('confirmation', 'reminder', 'welcome', 'review')),
  label text NOT NULL,
  template_name text NOT NULL,
  template_language text NOT NULL DEFAULT 'en',
  enabled boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO crm_journey_steps (step_key, label, template_name) VALUES
  ('confirmation', 'Booking confirmation', 'booking_confirmation'),
  ('reminder', 'Stay reminder (2 days before)', 'stay_reminder'),
  ('welcome', 'Check-in morning welcome + location', 'checkin_welcome'),
  ('review', 'Check-out evening: reached home + review', 'checkout_review')
ON CONFLICT (step_key) DO NOTHING;

CREATE TABLE IF NOT EXISTS crm_journey_log (
  booking_id uuid NOT NULL,
  step_key text NOT NULL REFERENCES crm_journey_steps(step_key) ON DELETE CASCADE,
  status text NOT NULL CHECK (status IN ('sent', 'failed', 'skipped')),
  wa_message_id text,
  error text,
  -- Staff can skip a step for one booking before it goes out.
  skipped_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (booking_id, step_key)
);

-- ── 8. Settings (single row) ────────────────────────────────────────────────
-- Everything that talks to the outside world starts switched OFF. The owner
-- turns each part on from CRM › Settings once its account is connected.
CREATE TABLE IF NOT EXISTS crm_settings (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  meta_leads_enabled boolean NOT NULL DEFAULT false,
  google_ads_enabled boolean NOT NULL DEFAULT false,
  website_leads_enabled boolean NOT NULL DEFAULT true,
  abandoned_bookings_enabled boolean NOT NULL DEFAULT true,
  call_log_enabled boolean NOT NULL DEFAULT false,
  whatsapp_enabled boolean NOT NULL DEFAULT false,
  auto_whatsapp_not_answering boolean NOT NULL DEFAULT false,
  not_answering_template text NOT NULL DEFAULT 'missed_your_call',
  journey_enabled boolean NOT NULL DEFAULT false,
  campaigns_enabled boolean NOT NULL DEFAULT false,
  -- 'round_robin' | 'by_interest' | 'none'
  assignment_mode text NOT NULL DEFAULT 'round_robin' CHECK (assignment_mode IN ('round_robin', 'by_interest', 'none')),
  manager_can_export boolean NOT NULL DEFAULT false,
  google_review_url text,
  tripadvisor_review_url text,
  maps_url text,
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO crm_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

-- ── 9. updated_at triggers ──────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION crm_touch_updated_at() RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['crm_members', 'crm_leads', 'crm_campaigns', 'crm_journey_steps', 'crm_settings'] LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS %I_touch ON %I', t, t);
    EXECUTE format('CREATE TRIGGER %I_touch BEFORE UPDATE ON %I FOR EACH ROW EXECUTE FUNCTION crm_touch_updated_at()', t, t);
  END LOOP;
END $$;

-- ── 10. Row level security: server only ─────────────────────────────────────
ALTER TABLE crm_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE crm_leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE crm_activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE crm_calls ENABLE ROW LEVEL SECURITY;
ALTER TABLE crm_wa_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE crm_campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE crm_campaign_recipients ENABLE ROW LEVEL SECURITY;
ALTER TABLE crm_journey_steps ENABLE ROW LEVEL SECURITY;
ALTER TABLE crm_journey_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE crm_settings ENABLE ROW LEVEL SECURITY;
