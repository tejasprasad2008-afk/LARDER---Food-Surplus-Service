import { config } from '../src/config/env.js';
import { getPool, closePool } from '../src/db/pool.js';
import { runMigrations } from '../src/db/migrate.js';
import { runSeed } from '../src/db/seed.js';

const hasDb = Boolean(config.databaseUrl);

describe.skipIf(!hasDb)('Database migrations, seed, and RLS policies', () => {
  let pool;

  beforeAll(async () => {
    pool = getPool();
    await runMigrations(pool);
    await runSeed(pool);
  });

  afterAll(async () => {
    await closePool();
  });

  it('seeds 8 Hyderabad businesses and live listings', async () => {
    const bizRes = await pool.query('SELECT count(*)::int AS total FROM businesses');
    const listRes = await pool.query(
      "SELECT count(*)::int AS total FROM listings WHERE status = 'live'"
    );
    expect(bizRes.rows[0].total).toBeGreaterThanOrEqual(8);
    expect(listRes.rows[0].total).toBeGreaterThanOrEqual(8);
  });

  it('enforces RLS: a user can only read their own profile', async () => {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query('SET LOCAL ROLE app_user');
      await client.query(
        "SELECT set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222201', true)"
      );

      const res = await client.query('SELECT id FROM profiles');
      expect(res.rows).toHaveLength(1);
      expect(res.rows[0].id).toBe('22222222-2222-2222-2222-222222222201');
      await client.query('ROLLBACK');
    } finally {
      client.release();
    }
  });

  it('enforces RLS: public can read live listings from verified businesses', async () => {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query('SET LOCAL ROLE app_user');
      await client.query("SELECT set_config('request.jwt.claim.sub', '', true)");

      const res = await client.query('SELECT id FROM listings');
      expect(res.rows.length).toBeGreaterThanOrEqual(8);
      await client.query('ROLLBACK');
    } finally {
      client.release();
    }
  });
});
