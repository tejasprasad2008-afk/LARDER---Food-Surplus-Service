import { getPool } from '../db/pool.js';

/**
 * Records a security event without storing personal data.
 * @param {object} params
 * @param {string | null} params.userId
 * @param {string} params.type
 * @param {object} [params.meta={}]
 * @param {import('pg').Pool} [pool]
 */
export async function insertSecurityEvent({ userId, type, meta = {} }, pool = getPool()) {
  await pool.query(
    `INSERT INTO security_events (user_id, type, meta)
     VALUES ($1, $2, $3::jsonb)`,
    [userId, type, JSON.stringify(meta)]
  );
}
