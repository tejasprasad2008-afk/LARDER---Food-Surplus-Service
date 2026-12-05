import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getPool, closePool } from './pool.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SEED_PATH = path.resolve(__dirname, '../../../supabase/seed.sql');

/**
 * Loads Hyderabad demo businesses and surplus listings from supabase/seed.sql.
 * @param {import('pg').Pool} [pool] - Optional PostgreSQL pool.
 */
export async function runSeed(pool = getPool()) {
  const sql = await fs.readFile(SEED_PATH, 'utf8');
  const client = await pool.connect();
  try {
    await client.query('SELECT pg_advisory_lock(742911)');
    await client.query(sql);
  } finally {
    await client.query('SELECT pg_advisory_unlock(742911)').catch(() => {});
    client.release();
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  runSeed()
    .then(() => {
      console.warn('Seeded Hyderabad demo data successfully.');
      return closePool();
    })
    .catch(async (err) => {
      console.error('Seed failed:', err.message);
      await closePool();
      process.exit(1);
    });
}
