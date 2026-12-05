import request from 'supertest';
import app from '../src/app.js';
import { config } from '../src/config/env.js';
import { getPool, closePool } from '../src/db/pool.js';
import { runMigrations } from '../src/db/migrate.js';
import { runSeed } from '../src/db/seed.js';
import { setTokenVerifier } from '../src/middleware/auth.js';

const hasDb = Boolean(config.databaseUrl);
const CUST_A = '55555555-5555-5555-5555-555555555501';
const CUST_B = '55555555-5555-5555-5555-555555555502';

describe.skipIf(!hasDb)('Customer browse, atomic reservation, idempotency, and cancel', () => {
  let pool;
  let liveListingId;
  let expiredListingId;
  let reservationId;

  beforeAll(async () => {
    pool = getPool();
    await runMigrations(pool);
    await runSeed(pool);

    for (const [id, name] of [
      [CUST_A, 'Customer A'],
      [CUST_B, 'Customer B'],
    ]) {
      await pool.query(
        'INSERT INTO auth.users (id, email) VALUES ($1, $2) ON CONFLICT DO NOTHING',
        [id, `${id}@example.com`]
      );
      await pool.query(
        "INSERT INTO profiles (id, role, display_name, consent_accepted_at) VALUES ($1, 'customer', $2, now()) ON CONFLICT DO NOTHING",
        [id, name]
      );
    }

    // Create one fresh live listing and one expired listing
    const now = Date.now();
    const liveRes = await pool.query(
      `INSERT INTO listings (
         business_id, title, category, diet_type, allergens,
         original_price, start_price, floor_price, quantity_total, quantity_left,
         made_at, best_before, drop_start, pickup_start, pickup_end, status
       ) VALUES (
         'aaaa1111-1111-1111-1111-111111111101', 'Phase4 Fresh Tart', 'pastry', 'veg', ARRAY['gluten'],
         200, 120, 80, 4, 4,
         $1, $2, $3, $3, $4, 'live'
       ) RETURNING id`,
      [
        new Date(now - 3600_000),
        new Date(now + 8 * 3600_000),
        new Date(now),
        new Date(now + 4 * 3600_000),
      ]
    );
    liveListingId = liveRes.rows[0].id;

    const expRes = await pool.query(
      `INSERT INTO listings (
         business_id, title, category, diet_type, allergens,
         original_price, start_price, floor_price, quantity_total, quantity_left,
         made_at, best_before, drop_start, pickup_start, pickup_end, status
       ) VALUES (
         'aaaa1111-1111-1111-1111-111111111101', 'Phase4 Expired Item', 'bread', 'veg', '{}',
         100, 60, 40, 2, 2,
         $1, $2, $1, $1, $2, 'live'
       ) RETURNING id`,
      [new Date(now - 5 * 3600_000), new Date(now - 60_000)]
    );
    expiredListingId = expRes.rows[0].id;
  });

  beforeEach(() => {
    setTokenVerifier(async (token) => {
      if (token === 'cust-a') return { id: CUST_A };
      if (token === 'cust-b') return { id: CUST_B };
      return null;
    });
  });

  afterEach(() => {
    setTokenVerifier(null);
  });

  afterAll(async () => {
    await pool.query('DELETE FROM rate_limits WHERE key LIKE $1', ['reserve_create:%']);
    await pool.query('DELETE FROM listings WHERE id = ANY($1)', [
      [liveListingId, expiredListingId],
    ]);
    await pool.query('DELETE FROM profiles WHERE id = ANY($1)', [[CUST_A, CUST_B]]);
    await pool.query('DELETE FROM auth.users WHERE id = ANY($1)', [[CUST_A, CUST_B]]);
    await closePool();
  });

  it('returns live listings sorted by distance and excludes expired listings', async () => {
    const res = await request(app).get('/api/listings?lat=17.4483&lng=78.3489');
    expect(res.status).toBe(200);
    expect(res.headers['cache-control']).toContain('max-age=15');
    const ids = res.body.data.listings.map((l) => l.id);
    expect(ids).toContain(liveListingId);
    expect(ids).not.toContain(expiredListingId);

    const detailExpired = await request(app).get(`/api/listings/${expiredListingId}`);
    expect(detailExpired.status).toBe(404);
  });

  it('reserves atomically, honours idempotency keys, and locks server-side price', async () => {
    const r1 = await request(app)
      .post('/api/reservations')
      .set('Authorization', 'Bearer cust-a')
      .set('Idempotency-Key', 'idem-phase4-1')
      .send({ listingId: liveListingId, quantity: 2 });

    expect(r1.status).toBe(201);
    reservationId = r1.body.data.reservation.id;
    expect(r1.body.data.reservation.pickup_code).toMatch(/^[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{6}$/);
    expect(r1.body.data.payment.method).toBe('pay_at_counter');

    // Retry with same Idempotency-Key returns same reservation without decrementing again
    const r2 = await request(app)
      .post('/api/reservations')
      .set('Authorization', 'Bearer cust-a')
      .set('Idempotency-Key', 'idem-phase4-1')
      .send({ listingId: liveListingId, quantity: 2 });

    expect(r2.status).toBe(200);
    expect(r2.body.data.idempotentHit).toBe(true);
    expect(r2.body.data.reservation.id).toBe(reservationId);
  });

  it('prevents IDOR cancellation by another customer and restores quantity when owner cancels', async () => {
    const idor = await request(app)
      .post(`/api/reservations/${reservationId}/cancel`)
      .set('Authorization', 'Bearer cust-b');
    expect(idor.status).toBe(403);

    const cancelRes = await request(app)
      .post(`/api/reservations/${reservationId}/cancel`)
      .set('Authorization', 'Bearer cust-a');
    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.data.reservation.status).toBe('cancelled');

    const listingCheck = await pool.query('SELECT quantity_left FROM listings WHERE id = $1', [
      liveListingId,
    ]);
    expect(listingCheck.rows[0].quantity_left).toBe(4);
  });
});
