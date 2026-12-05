import { getPool } from '../db/pool.js';

/**
 * Atomically increments and returns the request count for a rate-limit window.
 * @param {object} params
 * @param {string} params.key - Scoped rate-limit key (e.g. route + IP/userId).
 * @param {Date} params.windowStart - Start of current fixed window.
 * @param {import('pg').Pool} [pool]
 * @returns {Promise<number>} Current count in this window.
 */
export async function incrementRateLimit({ key, windowStart }, pool = getPool()) {
  const { rows } = await pool.query(
    `INSERT INTO rate_limits (key, window_start, count)
     VALUES ($1, $2, 1)
     ON CONFLICT (key, window_start) DO UPDATE SET
       count = rate_limits.count + 1
     RETURNING count`,
    [key, windowStart]
  );
  return rows[0].count;
}
