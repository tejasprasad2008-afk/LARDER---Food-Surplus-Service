import request from 'supertest';
import app from '../src/app.js';
import { config } from '../src/config/env.js';
import { getPool, closePool } from '../src/db/pool.js';
import { runMigrations } from '../src/db/migrate.js';
import { setTokenVerifier } from '../src/middleware/auth.js';

const hasDb = Boolean(config.databaseUrl);
const BIZ_USER = '77777777-7777-7777-7777-777777777701';
const CUST_USER = '77777777-7777-7777-7777-777777777702';

describe.skipIf(!hasDb)('Business analytics & lazy no-show handling', () => {
  let pool;

  beforeAll(async () => {
    pool = getPool();
    await runMigrations(pool);

    for (const [id, role, name] of [
      [BIZ_USER, 'business', 'Analytics Bakery'],
      [CUST_USER, 'customer', 'Analytics Customer'],
    ]) {
      await pool.query(
        'INSERT INTO auth.users (id, email) VALUES ($1, $2) ON CONFLICT DO NOTHING',
        [id, `${id}@example.com`]
      );
      await pool.query(
        'INSERT INTO profiles (id, role, display_name, consent_accepted_at) VALUES ($1, $2, $3, now()) ON CONFLICT DO NOTHING',
        [id, role, name]
      );
    }

    const bizRes = await pool.query(
      `INSERT INTO businesses (owner_id, name, address, lat, lng, phone, fssai_number, verified)
       VALUES ($1, 'Analytics Bakery', 'HITEC City', 17.44, 78.38, '+919849009999', '99990000009999', true)
       ON CONFLICT (owner_id) DO UPDATE SET name = EXCLUDED.name
       RETURNING id`,
      [BIZ_USER]
    );
    const bizId = bizRes.rows[0].id;

    const now = Date.now();
    // 1 collected order (qty 2, price 100, orig 200) and 1 overdue reserved order (should become no_show lazily)
    const listingRes = await pool.query(
      `INSERT INTO listings (
         business_id, title, category, diet_type, allergens,
         original_price, start_price, floor_price, quantity_total, quantity_left,
         made_at, best_before, drop_start, pickup_start, pickup_end, status
       ) VALUES (
         $1, 'Analytics Loaf', 'bread', 'veg', '{}',
         200, 100, 80, 4, 1,
         $2, $3, $2, $2, $3, 'live'
       ) RETURNING id`,
      [bizId, new Date(now - 4 * 3600_000), new Date(now - 60_000)]
    );
    const listingId = listingRes.rows[0].id;

    await pool.query(
      `INSERT INTO reservations (listing_id, customer_id, quantity, price_locked, pickup_code, status, collected_at)
       VALUES
         ($1, $2, 2, 100, 'ANL234', 'collected', now()),
         ($1, $2, 1, 100, 'ANL567', 'reserved', NULL)`,
      [listingId, CUST_USER]
    );
  });

  beforeEach(() => {
    setTokenVerifier(async (token) => (token === 'biz-analytics' ? { id: BIZ_USER } : null));
  });

  afterEach(() => {
    setTokenVerifier(null);
  });

  afterAll(async () => {
    await pool.query('DELETE FROM profiles WHERE id = ANY($1)', [[BIZ_USER, CUST_USER]]);
    await pool.query('DELETE FROM auth.users WHERE id = ANY($1)', [[BIZ_USER, CUST_USER]]);
    await closePool();
  });

  it('computes items rescued, revenue, sell-through, best-sellers, and marks overdue reservations as no_show lazily', async () => {
    const res = await request(app)
      .get('/api/business/analytics')
      .set('Authorization', 'Bearer biz-analytics');

    expect(res.status).toBe(200);
    expect(res.body.data.itemsRescued).toBe(2);
    expect(res.body.data.revenueInr).toBe(200);
    expect(res.body.data.originalValueRecoveredInr).toBe(400);
    expect(res.body.data.sellThroughRate).toBe(50);
    expect(res.body.data.noShowRate).toBe(50); // 1 collected + 1 lazy no_show
    expect(res.body.data.bestSellers[0].title).toBe('Analytics Loaf');
    expect(res.body.data.trend.length).toBeGreaterThanOrEqual(1);
  });
});
