-- 001_initial_schema.sql
-- Plain-SQL schema compatible with both Supabase and standard PostgreSQL 16+.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Stub auth schema/table/uid() when running outside Supabase (e.g. local Postgres or CI)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.schemata WHERE schema_name = 'auth'
  ) THEN
    CREATE SCHEMA auth;
    CREATE TABLE auth.users (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      email TEXT UNIQUE
    );
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_proc p
    JOIN pg_namespace n ON p.pronamespace = n.oid
    WHERE n.nspname = 'auth' AND p.proname = 'uid'
  ) THEN
    CREATE FUNCTION auth.uid() RETURNS UUID
    LANGUAGE sql STABLE
    AS $fn$
      SELECT NULLIF(current_setting('request.jwt.claim.sub', true), '')::UUID;
    $fn$;
  END IF;
END
$$;

-- User profiles linked 1:1 with auth.users
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'business')),
  display_name TEXT NOT NULL DEFAULT '',
  consent_accepted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Businesses (bakeries, cafes, restaurants)
-- LEGAL-REVIEW: 14-digit FSSAI registration/licence number required before publishing listings.
CREATE TABLE IF NOT EXISTS businesses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL UNIQUE REFERENCES profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  address TEXT NOT NULL,
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL,
  phone TEXT NOT NULL,
  fssai_number TEXT NOT NULL CHECK (fssai_number ~ '^[0-9]{14}$'),
  verified BOOLEAN NOT NULL DEFAULT false,
  cancel_cutoff_minutes INTEGER NOT NULL DEFAULT 30 CHECK (
    cancel_cutoff_minutes >= 0 AND cancel_cutoff_minutes <= 240
  ),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Surplus food listings
CREATE TABLE IF NOT EXISTS listings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL CHECK (
    category IN ('bread', 'pastry', 'cake', 'sandwich', 'meal', 'other')
  ),
  diet_type TEXT NOT NULL CHECK (diet_type IN ('veg', 'egg', 'non-veg')),
  allergens TEXT[] NOT NULL DEFAULT '{}',
  image_url TEXT,
  original_price INTEGER NOT NULL CHECK (original_price > 0),
  start_price INTEGER NOT NULL CHECK (start_price > 0 AND start_price <= original_price),
  floor_price INTEGER NOT NULL CHECK (floor_price > 0 AND floor_price <= start_price),
  quantity_total INTEGER NOT NULL CHECK (quantity_total > 0),
  quantity_left INTEGER NOT NULL CHECK (quantity_left >= 0 AND quantity_left <= quantity_total),
  made_at TIMESTAMPTZ NOT NULL,
  best_before TIMESTAMPTZ NOT NULL,
  drop_start TIMESTAMPTZ NOT NULL,
  pickup_start TIMESTAMPTZ NOT NULL,
  pickup_end TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL DEFAULT 'live' CHECK (
    status IN ('draft', 'live', 'paused', 'sold_out', 'expired', 'cancelled')
  ),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (pickup_end > pickup_start),
  CHECK (best_before >= pickup_start)
);

-- Customer reservations (pay-at-counter MVP; designed for future payment/donation extensions)
CREATE TABLE IF NOT EXISTS reservations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id UUID NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  customer_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  price_locked INTEGER NOT NULL CHECK (price_locked > 0),
  pickup_code TEXT NOT NULL CHECK (char_length(pickup_code) = 6),
  status TEXT NOT NULL DEFAULT 'reserved' CHECK (
    status IN ('reserved', 'collected', 'no_show', 'cancelled')
  ),
  idempotency_key TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  collected_at TIMESTAMPTZ
);

-- Saved listing templates for <30s repeat creation
CREATE TABLE IF NOT EXISTS listing_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  name TEXT NOT NULL DEFAULT '',
  payload JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Security audit log
CREATE TABLE IF NOT EXISTS security_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  type TEXT NOT NULL,
  meta JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Postgres-backed rate limiter for serverless routes
CREATE TABLE IF NOT EXISTS rate_limits (
  key TEXT NOT NULL,
  window_start TIMESTAMPTZ NOT NULL,
  count INTEGER NOT NULL DEFAULT 1,
  PRIMARY KEY (key, window_start)
);

-- Performance indexes
CREATE INDEX IF NOT EXISTS idx_businesses_lat_lng ON businesses (lat, lng);
CREATE INDEX IF NOT EXISTS idx_listings_status_pickup_end ON listings (status, pickup_end);
CREATE INDEX IF NOT EXISTS idx_listings_business_created ON listings (business_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reservations_customer_created ON reservations (customer_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reservations_listing_status ON reservations (listing_id, status);
CREATE UNIQUE INDEX IF NOT EXISTS idx_reservations_idempotency
  ON reservations (customer_id, idempotency_key)
  WHERE idempotency_key IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_security_events_user_created ON security_events (user_id, created_at DESC);
