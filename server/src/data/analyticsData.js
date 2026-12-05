import { getPool } from '../db/pool.js';

/**
 * Fetches business analytics metrics, best-sellers, and daily/weekly trend
 * after lazily marking any overdue reservations as no_show.
 * @param {object} params
 * @param {string} params.businessId
 * @param {Date} params.fromDate
 * @param {Date} params.toDate
 * @param {'day' | 'week'} params.groupBy
 * @param {import('pg').Pool} [pool]
 * @returns {Promise<object>}
 */
export async function fetchBusinessAnalytics(
  { businessId, fromDate, toDate, groupBy },
  pool = getPool()
) {
  await pool.query('SELECT mark_expired_no_shows()');

  const summaryRes = await pool.query(
    `SELECT
       COALESCE(SUM(CASE WHEN r.status = 'collected' THEN r.quantity ELSE 0 END), 0)::int AS items_rescued,
       COALESCE(SUM(CASE WHEN r.status = 'collected' THEN r.quantity * r.price_locked ELSE 0 END), 0)::int AS revenue_inr,
       COALESCE(SUM(CASE WHEN r.status = 'collected' THEN r.quantity * l.original_price ELSE 0 END), 0)::int AS original_value_recovered_inr,
       COUNT(CASE WHEN r.status = 'collected' THEN 1 END)::int AS collected_orders,
       COUNT(CASE WHEN r.status = 'no_show' THEN 1 END)::int AS no_show_orders
     FROM reservations r
     JOIN listings l ON l.id = r.listing_id
     WHERE l.business_id = $1
       AND r.created_at BETWEEN $2 AND $3`,
    [businessId, fromDate, toDate]
  );

  const listedRes = await pool.query(
    `SELECT COALESCE(SUM(quantity_total), 0)::int AS total_listed
     FROM listings
     WHERE business_id = $1
       AND created_at BETWEEN $2 AND $3
       AND status != 'cancelled'`,
    [businessId, fromDate, toDate]
  );

  const bestSellersRes = await pool.query(
    `SELECT
       l.id, l.title,
       COALESCE(SUM(r.quantity), 0)::int AS units_rescued,
       COALESCE(SUM(r.quantity * r.price_locked), 0)::int AS revenue_inr
     FROM reservations r
     JOIN listings l ON l.id = r.listing_id
     WHERE l.business_id = $1
       AND r.status = 'collected'
       AND r.created_at BETWEEN $2 AND $3
     GROUP BY l.id, l.title
     ORDER BY units_rescued DESC
     LIMIT 5`,
    [businessId, fromDate, toDate]
  );

  const truncUnit = groupBy === 'week' ? 'week' : 'day';
  const trendRes = await pool.query(
    `SELECT
       to_char(date_trunc($4, r.created_at AT TIME ZONE 'Asia/Kolkata'), 'YYYY-MM-DD') AS period,
       COALESCE(SUM(r.quantity), 0)::int AS items_rescued,
       COALESCE(SUM(r.quantity * r.price_locked), 0)::int AS revenue_inr
     FROM reservations r
     JOIN listings l ON l.id = r.listing_id
     WHERE l.business_id = $1
       AND r.status = 'collected'
       AND r.created_at BETWEEN $2 AND $3
     GROUP BY date_trunc($4, r.created_at AT TIME ZONE 'Asia/Kolkata')
     ORDER BY period ASC`,
    [businessId, fromDate, toDate, truncUnit]
  );

  return {
    summary: summaryRes.rows[0],
    totalListed: listedRes.rows[0]?.total_listed || 0,
    bestSellers: bestSellersRes.rows,
    trend: trendRes.rows,
  };
}
