import { getPool } from '../db/pool.js';

/**
 * Lazily marks expired uncollected reservations as no_show, then fetches
 * paginated reservations for a business using a single JOIN query.
 * @param {object} params
 * @param {string} params.businessId
 * @param {number} params.limit
 * @param {number} params.offset
 * @param {import('pg').Pool} [pool]
 * @returns {Promise<object[]>}
 */
export async function findReservationsByBusinessId(
  { businessId, limit, offset },
  pool = getPool()
) {
  await pool.query('SELECT mark_expired_no_shows()');
  const { rows } = await pool.query(
    `SELECT r.id, r.listing_id, r.customer_id, r.quantity, r.price_locked,
            r.pickup_code, r.status, r.created_at, r.collected_at,
            l.title AS listing_title, l.pickup_start, l.pickup_end,
            p.display_name AS customer_name
     FROM reservations r
     JOIN listings l ON l.id = r.listing_id
     JOIN profiles p ON p.id = r.customer_id
     WHERE l.business_id = $1
     ORDER BY r.created_at DESC
     LIMIT $2 OFFSET $3`,
    [businessId, limit, offset]
  );
  return rows;
}

/**
 * Marks a matching active reservation for this business as collected using its pickup code.
 * @param {object} params
 * @param {string} params.businessId
 * @param {string} params.pickupCode
 * @param {import('pg').Pool} [pool]
 * @returns {Promise<object | null>}
 */
export async function verifyAndCollectByCode({ businessId, pickupCode }, pool = getPool()) {
  await pool.query('SELECT mark_expired_no_shows()');
  const { rows } = await pool.query(
    `UPDATE reservations r
     SET status = 'collected',
         collected_at = now()
     FROM listings l
     WHERE r.listing_id = l.id
       AND l.business_id = $1
       AND r.pickup_code = $2
       AND r.status = 'reserved'
     RETURNING r.id, r.listing_id, r.quantity, r.price_locked, r.pickup_code,
               r.status, r.collected_at, l.title AS listing_title`,
    [businessId, pickupCode.toUpperCase()]
  );
  return rows[0] || null;
}
