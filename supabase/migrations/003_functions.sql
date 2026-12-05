-- 003_functions.sql
-- Lazy no-show transition (never via a background timer).

CREATE OR REPLACE FUNCTION mark_expired_no_shows()
RETURNS INTEGER
LANGUAGE plpgsql
AS $$
DECLARE
  updated_count INTEGER;
BEGIN
  UPDATE reservations r
  SET status = 'no_show'
  FROM listings l
  WHERE r.listing_id = l.id
    AND r.status = 'reserved'
    AND l.pickup_end < now();

  GET DIAGNOSTICS updated_count = ROW_COUNT;
  RETURN updated_count;
END;
$$;
