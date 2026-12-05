-- 002_rls_policies.sql
-- Enables Row Level Security on every table as a second layer of defence.

-- Create non-superuser role for RLS verification in plain Postgres environments
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'app_user') THEN
    CREATE ROLE app_user NOLOGIN;
  END IF;
END
$$;

GRANT USAGE ON SCHEMA public TO app_user;
GRANT USAGE ON SCHEMA auth TO app_user;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO app_user;

-- Enable RLS on all tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE businesses ENABLE ROW LEVEL SECURITY;
ALTER TABLE listings ENABLE ROW LEVEL SECURITY;
ALTER TABLE reservations ENABLE ROW LEVEL SECURITY;
ALTER TABLE listing_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE security_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE rate_limits ENABLE ROW LEVEL SECURITY;

-- Profiles: users can read and update only their own profile
DROP POLICY IF EXISTS profiles_select_own ON profiles;
CREATE POLICY profiles_select_own ON profiles
  FOR SELECT USING (id = auth.uid());

DROP POLICY IF EXISTS profiles_insert_own ON profiles;
CREATE POLICY profiles_insert_own ON profiles
  FOR INSERT WITH CHECK (id = auth.uid());

DROP POLICY IF EXISTS profiles_update_own ON profiles;
CREATE POLICY profiles_update_own ON profiles
  FOR UPDATE USING (id = auth.uid()) WITH CHECK (id = auth.uid());

-- Businesses: anyone can read verified businesses; owner can read/manage own
DROP POLICY IF EXISTS businesses_select_public_or_owner ON businesses;
CREATE POLICY businesses_select_public_or_owner ON businesses
  FOR SELECT USING (verified = true OR owner_id = auth.uid());

DROP POLICY IF EXISTS businesses_insert_owner ON businesses;
CREATE POLICY businesses_insert_owner ON businesses
  FOR INSERT WITH CHECK (owner_id = auth.uid());

DROP POLICY IF EXISTS businesses_update_owner ON businesses;
CREATE POLICY businesses_update_owner ON businesses
  FOR UPDATE USING (owner_id = auth.uid()) WITH CHECK (owner_id = auth.uid());

-- Listings: anyone can read live listings of verified businesses; owner manages own
DROP POLICY IF EXISTS listings_select_live_or_owner ON listings;
CREATE POLICY listings_select_live_or_owner ON listings
  FOR SELECT USING (
    (
      status = 'live'
      AND EXISTS (
        SELECT 1 FROM businesses b
        WHERE b.id = listings.business_id AND b.verified = true
      )
    )
    OR EXISTS (
      SELECT 1 FROM businesses b
      WHERE b.id = listings.business_id AND b.owner_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS listings_manage_owner ON listings;
CREATE POLICY listings_manage_owner ON listings
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM businesses b
      WHERE b.id = listings.business_id AND b.owner_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM businesses b
      WHERE b.id = listings.business_id AND b.owner_id = auth.uid()
    )
  );

-- Reservations: customers see/manage own; business owners see/verify their listings' reservations
DROP POLICY IF EXISTS reservations_select_participant ON reservations;
CREATE POLICY reservations_select_participant ON reservations
  FOR SELECT USING (
    customer_id = auth.uid()
    OR EXISTS (
      SELECT 1
      FROM listings l
      JOIN businesses b ON b.id = l.business_id
      WHERE l.id = reservations.listing_id AND b.owner_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS reservations_insert_customer ON reservations;
CREATE POLICY reservations_insert_customer ON reservations
  FOR INSERT WITH CHECK (customer_id = auth.uid());

DROP POLICY IF EXISTS reservations_update_participant ON reservations;
CREATE POLICY reservations_update_participant ON reservations
  FOR UPDATE USING (
    customer_id = auth.uid()
    OR EXISTS (
      SELECT 1
      FROM listings l
      JOIN businesses b ON b.id = l.business_id
      WHERE l.id = reservations.listing_id AND b.owner_id = auth.uid()
    )
  );

-- Listing templates: business owner only
DROP POLICY IF EXISTS listing_templates_owner ON listing_templates;
CREATE POLICY listing_templates_owner ON listing_templates
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM businesses b
      WHERE b.id = listing_templates.business_id AND b.owner_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM businesses b
      WHERE b.id = listing_templates.business_id AND b.owner_id = auth.uid()
    )
  );

-- Security events: users can read their own events
DROP POLICY IF EXISTS security_events_select_own ON security_events;
CREATE POLICY security_events_select_own ON security_events
  FOR SELECT USING (user_id = auth.uid());
