import { getPool } from '../db/pool.js';

/**
 * Fetches a user profile by ID.
 * @param {string} userId - UUID of the user.
 * @param {import('pg').Pool} [pool]
 * @returns {Promise<object | null>} Profile row or null.
 */
export async function findProfileById(userId, pool = getPool()) {
  const { rows } = await pool.query(
    `SELECT id, role, display_name, consent_accepted_at, created_at
     FROM profiles
     WHERE id = $1`,
    [userId]
  );
  return rows[0] || null;
}

/**
 * Creates or updates a user's profile and consent timestamp.
 * @param {object} params
 * @param {string} params.userId
 * @param {'customer' | 'business'} params.role
 * @param {string} params.displayName
 * @param {Date} params.consentAcceptedAt
 * @param {import('pg').Pool} [pool]
 * @returns {Promise<object>} Upserted profile row.
 */
export async function upsertProfile(
  { userId, role, displayName, consentAcceptedAt },
  pool = getPool()
) {
  const { rows } = await pool.query(
    `INSERT INTO profiles (id, role, display_name, consent_accepted_at)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (id) DO UPDATE SET
       role = EXCLUDED.role,
       display_name = EXCLUDED.display_name,
       consent_accepted_at = COALESCE(profiles.consent_accepted_at, EXCLUDED.consent_accepted_at)
     RETURNING id, role, display_name, consent_accepted_at, created_at`,
    [userId, role, displayName, consentAcceptedAt]
  );
  return rows[0];
}

/**
 * Deletes a user's profile and cascades owned businesses/listings/reservations.
 * @param {string} userId
 * @param {import('pg').Pool} [pool]
 * @returns {Promise<boolean>} True if a profile row was deleted.
 */
export async function deleteProfileById(userId, pool = getPool()) {
  const { rowCount } = await pool.query('DELETE FROM profiles WHERE id = $1', [userId]);
  return rowCount > 0;
}
