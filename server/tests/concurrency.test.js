import request from 'supertest';
import app from '../src/app.js';
import { config } from '../src/config/env.js';
import { getPool, closePool } from '../src/db/pool.js';
import { runMigrations } from '../src/db/migrate.js';
import { runSeed } from '../src/db/seed.js';
import { setTokenVerifier } from '../src/middleware/auth.js';

const hasDb = Boolean(config.databaseUrl);
const CONCURRENT_CUSTOMERS = [
  '66666666-6666-6666-6666-666666666601',
  '66666666-6666-6666-6666-666666666602',
  '66666666-6666-6666-6666-666666666603',
  '66666666-6666-6666-6666-666666666604',
  '66666666-6666-6666-6666-666666666605',
];

describe.skipIf(!hasDb)('Concurrency: simultaneous reservations on the last unit', () => {
  let pool;
  let lastUnitListingId;

  beforeAll(async () => {
    pool = getPool();
    await runMigrations(pool);
    await runSeed(pool);

    for (const id of CONCURRENT_CUSTOMERS) {
      await pool.query(
        'INSERT INTO auth.users (id, email) VALUES ($1, $2) ON CONFLICT DO NOTHING',
        [id, `${id}@example.com`]
      );
      await pool.query(
        "INSERT INTO profiles (id, role, display_name, consent_accepted_at) VALUES ($1, 'customer', 'Race Tester', now()) ON CONFLICT DO NOTHING",
        [id]
      );
    }

    const now = Date.now();
    const res = await pool.query(
      `INSERT INTO listings (
         business_id, title, category, diet_type, allergens,
         original_price, start_price, floor_price, quantity_total, quantity_left,
         made_at, best_before, drop_start, pickup_start, pickup_end, status
       ) VALUES (
         'aaaa1111-1111-1111-1111-111111111101', 'Last Unit Croissant', 'pastry', 'egg', '{}',
         200, 120, 80, 1, 1,
         $1, $2, $3, $3, $4, 'live'
       ) RETURNING id`,
      [
        new Date(now - 3600_000),
        new Date(now + 6 * 3600_000),
        new Date(now),
        new Date(now + 3 * 3600_000),
      ]
    );
    lastUnitListingId = res.rows[0].id;
  });

  beforeEach(() => {
    setTokenVerifier(async (token) => {
      if (CONCURRENT_CUSTOMERS.includes(token)) return { id: token };
      return null;
    });
  });

  afterEach(() => {
    setTokenVerifier(null);
  });

  afterAll(async () => {
    await pool.query('DELETE FROM rate_limits WHERE key LIKE $1', ['reserve_create:%']);
    await pool.query('DELETE FROM listings WHERE id = $1', [lastUnitListingId]);
    await pool.query('DELETE FROM profiles WHERE id = ANY($1)', [CONCURRENT_CUSTOMERS]);
    await pool.query('DELETE FROM auth.users WHERE id = ANY($1)', [CONCURRENT_CUSTOMERS]);
    await closePool();
  });

  it('allows exactly 1 reservation out of 5 simultaneous requests on the last unit', async () => {
    const responses = await Promise.all(
      CONCURRENT_CUSTOMERS.map((custId, idx) =>
        request(app)
          .post('/api/reservations')
          .set('Authorization', `Bearer ${custId}`)
          .set('Idempotency-Key', `race-${idx}`)
          .send({ listingId: lastUnitListingId, quantity: 1 })
      )
    );

    const successes = responses.filter((r) => r.status === 201);
    const conflicts = responses.filter((r) => r.status === 409);

    expect(successes).toHaveLength(1);
    expect(conflicts).toHaveLength(4);

    const check = await pool.query('SELECT quantity_left, status FROM listings WHERE id = $1', [
      lastUnitListingId,
    ]);
    expect(check.rows[0].quantity_left).toBe(0);
    expect(check.rows[0].status).toBe('sold_out');
  });
});
