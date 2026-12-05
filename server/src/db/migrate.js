import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getPool, closePool } from './pool.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MIGRATIONS_DIR = path.resolve(__dirname, '../../../supabase/migrations');

/**
 * Executes all SQL migration files in supabase/migrations/ in sorted order.
 * @param {import('pg').Pool} [pool] - Optional PostgreSQL pool.
 * @returns {Promise<string[]>} List of executed migration filenames.
 */
export async function runMigrations(pool = getPool()) {
  const entries = await fs.readdir(MIGRATIONS_DIR);
  const sqlFiles = entries.filter((name) => name.endsWith('.sql')).sort();

  const client = await pool.connect();
  try {
    await client.query('SELECT pg_advisory_lock(742910)');
    for (const file of sqlFiles) {
      const sql = await fs.readFile(path.join(MIGRATIONS_DIR, file), 'utf8');
      await client.query(sql);
    }
  } finally {
    await client.query('SELECT pg_advisory_unlock(742910)').catch(() => {});
    client.release();
  }

  return sqlFiles;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  runMigrations()
    .then((files) => {
      console.warn(`Applied ${files.length} migration(s): ${files.join(', ')}`);
      return closePool();
    })
    .catch(async (err) => {
      console.error('Migration failed:', err.message);
      await closePool();
      process.exit(1);
    });
}
