import { getPool } from '../db/pool.js';

/**
 * Queries live, non-expired, in-stock listings from verified businesses
 * using a bounding-box filter + Haversine distance in kilometres.
 * @param {object} filters
 * @param {import('pg').Pool} [pool]
 * @returns {Promise<object[]>}
 */
export async function findPublicListings(filters, pool = getPool()) {
  const { lat, lng, radiusKm, diet, maxPrice, pickupBefore, category, limit, offset } = filters;

  const latDelta = radiusKm / 111.0;
  const lngDelta = radiusKm / (111.0 * Math.max(0.2, Math.cos((lat * Math.PI) / 180)));

  const { rows } = await pool.query(
    `SELECT
       l.id, l.business_id, l.title, l.description, l.category, l.diet_type,
       l.allergens, l.image_url, l.original_price, l.start_price, l.floor_price,
       l.quantity_total, l.quantity_left, l.made_at, l.best_before,
       l.drop_start, l.pickup_start, l.pickup_end,
       b.name AS business_name, b.address AS business_address,
       b.lat AS business_lat, b.lng AS business_lng,
       b.fssai_number AS business_fssai, b.cancel_cutoff_minutes,
       (
         6371 * acos(
           LEAST(1.0, GREATEST(-1.0,
             cos(radians($1)) * cos(radians(b.lat)) *
             cos(radians(b.lng) - radians($2)) +
             sin(radians($1)) * sin(radians(b.lat))
           ))
         )
       ) AS distance_km
     FROM listings l
     JOIN businesses b ON b.id = l.business_id
     WHERE b.verified = true
       AND l.status = 'live'
       AND l.quantity_left > 0
       AND l.pickup_end > now()
       AND l.best_before > now()
       AND b.lat BETWEEN ($1 - $3) AND ($1 + $3)
       AND b.lng BETWEEN ($2 - $4) AND ($2 + $4)
       AND ($5::text IS NULL OR l.diet_type = $5)
       AND ($6::text IS NULL OR l.category = $6)
       AND ($7::int IS NULL OR l.floor_price <= $7)
       AND ($8::timestamptz IS NULL OR l.pickup_end <= $8)
     ORDER BY distance_km ASC, l.pickup_end ASC
     LIMIT $9 OFFSET $10`,
    [
      lat,
      lng,
      latDelta,
      lngDelta,
      diet || null,
      category || null,
      maxPrice ?? null,
      pickupBefore || null,
      limit,
      offset,
    ]
  );

  return rows.filter((r) => r.distance_km <= radiusKm);
}

/**
 * Fetches total rescued meals count for the marketing impact strip.
 * @param {import('pg').Pool} [pool]
 * @returns {Promise<number>}
 */
export async function getTotalMealsRescued(pool = getPool()) {
  const { rows } = await pool.query(
    `SELECT COALESCE(SUM(quantity), 0)::int AS meals_rescued
     FROM reservations
     WHERE status = 'collected'`
  );
  return rows[0]?.meals_rescued || 0;
}

/**
 * Fetches a single public listing detail with business FSSAI & location.
 * @param {string} listingId
 * @param {import('pg').Pool} [pool]
 * @returns {Promise<object | null>}
 */
export async function findPublicListingById(listingId, pool = getPool()) {
  const { rows } = await pool.query(
    `SELECT
       l.id, l.business_id, l.title, l.description, l.category, l.diet_type,
       l.allergens, l.image_url, l.original_price, l.start_price, l.floor_price,
       l.quantity_total, l.quantity_left, l.made_at, l.best_before,
       l.drop_start, l.pickup_start, l.pickup_end, l.status,
       b.name AS business_name, b.address AS business_address,
       b.lat AS business_lat, b.lng AS business_lng,
       b.fssai_number AS business_fssai, b.cancel_cutoff_minutes
     FROM listings l
     JOIN businesses b ON b.id = l.business_id
     WHERE l.id = $1
       AND b.verified = true
       AND l.status = 'live'
       AND l.quantity_left > 0
       AND l.pickup_end > now()
       AND l.best_before > now()`,
    [listingId]
  );
  return rows[0] || null;
}

/**
 * Atomically reserves quantity inside a transaction, preventing overselling
 * and respecting idempotency keys.
 * @param {object} params
 * @param {import('pg').Pool} [pool]
 * @returns {Promise<{ reservation: object, idempotentHit: boolean }>}
 */
export async function createAtomicReservation(
  { listingId, customerId, quantity, computePriceFn, generateCodeFn, idempotencyKey },
  pool = getPool()
) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    if (idempotencyKey) {
      const existing = await client.query(
        `SELECT id, listing_id, customer_id, quantity, price_locked, pickup_code, status, created_at
         FROM reservations
         WHERE customer_id = $1 AND idempotency_key = $2`,
        [customerId, idempotencyKey]
      );
      if (existing.rows[0]) {
        await client.query('COMMIT');
        return { reservation: existing.rows[0], idempotentHit: true };
      }
    }

    const updated = await client.query(
      `UPDATE listings
       SET quantity_left = quantity_left - $2,
           status = CASE WHEN quantity_left - $2 = 0 THEN 'sold_out' ELSE 'live' END
       WHERE id = $1
         AND status = 'live'
         AND quantity_left >= $2
         AND now() < pickup_end
         AND now() < best_before
       RETURNING id, start_price, floor_price, drop_start, pickup_end`,
      [listingId, quantity]
    );

    if (!updated.rows[0]) {
      await client.query('ROLLBACK');
      return { reservation: null, idempotentHit: false };
    }

    const row = updated.rows[0];
    const priceLocked = computePriceFn({
      startPrice: row.start_price,
      floorPrice: row.floor_price,
      dropStart: row.drop_start,
      pickupEnd: row.pickup_end,
    });
    const pickupCode = generateCodeFn();

    const inserted = await client.query(
      `INSERT INTO reservations (
         listing_id, customer_id, quantity, price_locked, pickup_code, status, idempotency_key
       )
       VALUES ($1, $2, $3, $4, $5, 'reserved', $6)
       RETURNING id, listing_id, customer_id, quantity, price_locked, pickup_code, status, created_at`,
      [listingId, customerId, quantity, priceLocked, pickupCode, idempotencyKey || null]
    );

    await client.query('COMMIT');
    return { reservation: inserted.rows[0], idempotentHit: false };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

/**
 * Lazily marks expired uncollected reservations as no_show, then fetches
 * paginated reservations for the authenticated customer.
 * @param {object} params
 * @param {import('pg').Pool} [pool]
 * @returns {Promise<object[]>}
 */
export async function findReservationsByCustomerId(
  { customerId, limit, offset },
  pool = getPool()
) {
  await pool.query('SELECT mark_expired_no_shows()');
  const { rows } = await pool.query(
    `SELECT
       r.id, r.listing_id, r.quantity, r.price_locked, r.pickup_code,
       r.status, r.created_at, r.collected_at,
       l.title AS listing_title, l.original_price, l.pickup_start, l.pickup_end, l.best_before,
       b.name AS business_name, b.address AS business_address,
       b.lat AS business_lat, b.lng AS business_lng,
       b.fssai_number AS business_fssai, b.cancel_cutoff_minutes
     FROM reservations r
     JOIN listings l ON l.id = r.listing_id
     JOIN businesses b ON b.id = l.business_id
     WHERE r.customer_id = $1
     ORDER BY r.created_at DESC
     LIMIT $2 OFFSET $3`,
    [customerId, limit, offset]
  );
  return rows;
}

/**
 * Fetches a single reservation with business cutoff & owner info for cancellation checks.
 * @param {string} reservationId
 * @param {import('pg').Pool} [pool]
 * @returns {Promise<object | null>}
 */
export async function findReservationForCancel(reservationId, pool = getPool()) {
  const { rows } = await pool.query(
    `SELECT r.id, r.listing_id, r.customer_id, r.quantity, r.status,
            l.pickup_end, b.cancel_cutoff_minutes
     FROM reservations r
     JOIN listings l ON l.id = r.listing_id
     JOIN businesses b ON b.id = l.business_id
     WHERE r.id = $1`,
    [reservationId]
  );
  return rows[0] || null;
}

/**
 * Atomically cancels a reservation and restores listing quantity_left.
 * @param {object} params
 * @param {import('pg').Pool} [pool]
 * @returns {Promise<object | null>}
 */
export async function cancelReservationTransaction(
  { reservationId, customerId },
  pool = getPool()
) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const cancelled = await client.query(
      `UPDATE reservations
       SET status = 'cancelled'
       WHERE id = $1 AND customer_id = $2 AND status = 'reserved'
       RETURNING id, listing_id, quantity, status`,
      [reservationId, customerId]
    );
    if (!cancelled.rows[0]) {
      await client.query('ROLLBACK');
      return null;
    }

    const { listing_id: listingId, quantity } = cancelled.rows[0];
    await client.query(
      `UPDATE listings
       SET quantity_left = LEAST(quantity_total, quantity_left + $2),
           status = CASE WHEN status = 'sold_out' AND now() < pickup_end THEN 'live' ELSE status END
       WHERE id = $1`,
      [listingId, quantity]
    );

    await client.query('COMMIT');
    return cancelled.rows[0];
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}
