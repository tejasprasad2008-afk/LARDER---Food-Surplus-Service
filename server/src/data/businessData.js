import { getPool } from '../db/pool.js';

/**
 * Finds the business owned by a given user ID.
 * @param {string} ownerId
 * @param {import('pg').Pool} [pool]
 * @returns {Promise<object | null>}
 */
export async function findBusinessByOwnerId(ownerId, pool = getPool()) {
  const { rows } = await pool.query(
    `SELECT id, owner_id, name, address, lat, lng, phone, fssai_number,
            verified, cancel_cutoff_minutes, created_at
     FROM businesses
     WHERE owner_id = $1`,
    [ownerId]
  );
  return rows[0] || null;
}

/**
 * Creates or updates a business profile. New businesses default to verified = false.
 * @param {object} params
 * @param {import('pg').Pool} [pool]
 * @returns {Promise<object>}
 */
export async function upsertBusiness(
  { ownerId, name, address, lat, lng, phone, fssaiNumber, cancelCutoffMinutes },
  pool = getPool()
) {
  const { rows } = await pool.query(
    `INSERT INTO businesses (
       owner_id, name, address, lat, lng, phone, fssai_number, cancel_cutoff_minutes
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     ON CONFLICT (owner_id) DO UPDATE SET
       name = EXCLUDED.name,
       address = EXCLUDED.address,
       lat = EXCLUDED.lat,
       lng = EXCLUDED.lng,
       phone = EXCLUDED.phone,
       fssai_number = EXCLUDED.fssai_number,
       cancel_cutoff_minutes = EXCLUDED.cancel_cutoff_minutes
     RETURNING id, owner_id, name, address, lat, lng, phone, fssai_number,
               verified, cancel_cutoff_minutes, created_at`,
    [ownerId, name, address, lat, lng, phone, fssaiNumber, cancelCutoffMinutes]
  );
  return rows[0];
}
