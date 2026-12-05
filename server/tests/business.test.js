import request from 'supertest';
import app from '../src/app.js';
import { config } from '../src/config/env.js';
import { getPool, closePool } from '../src/db/pool.js';
import { runMigrations } from '../src/db/migrate.js';
import { setTokenVerifier } from '../src/middleware/auth.js';

const hasDb = Boolean(config.databaseUrl);
const BIZ_A_USER = '44444444-4444-4444-4444-444444444401';
const BIZ_B_USER = '44444444-4444-4444-4444-444444444402';
const CUST_USER = '44444444-4444-4444-4444-444444444403';

describe.skipIf(!hasDb)('Business flow, FSSAI, IDOR, upload, Gemini, and pickup', () => {
  let pool;
  let listingId;

  beforeAll(async () => {
    pool = getPool();
    await runMigrations(pool);
    for (const [id, role, name] of [
      [BIZ_A_USER, 'business', 'Biz A'],
      [BIZ_B_USER, 'business', 'Biz B'],
      [CUST_USER, 'customer', 'Cust'],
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
  });

  beforeEach(() => {
    setTokenVerifier(async (token) => {
      if (token === 'biz-a') return { id: BIZ_A_USER };
      if (token === 'biz-b') return { id: BIZ_B_USER };
      if (token === 'cust') return { id: CUST_USER };
      return null;
    });
  });

  afterEach(() => {
    setTokenVerifier(null);
  });

  afterAll(async () => {
    await pool.query('DELETE FROM rate_limits WHERE key LIKE $1', ['pickup_verify:%']);
    await pool.query('DELETE FROM profiles WHERE id = ANY($1)', [
      [BIZ_A_USER, BIZ_B_USER, CUST_USER],
    ]);
    await pool.query('DELETE FROM auth.users WHERE id = ANY($1)', [
      [BIZ_A_USER, BIZ_B_USER, CUST_USER],
    ]);
    await closePool();
  });

  it('blocks customers from business routes (403)', async () => {
    const res = await request(app).get('/api/business/me').set('Authorization', 'Bearer cust');
    expect(res.status).toBe(403);
  });

  it('rejects invalid FSSAI number (must be 14 digits)', async () => {
    const res = await request(app)
      .put('/api/business/me')
      .set('Authorization', 'Bearer biz-a')
      .send({
        name: 'Test Cafe',
        address: 'Madhapur, Hyderabad',
        phone: '+919849001122',
        fssaiNumber: '12345',
      });
    expect(res.status).toBe(400);
  });

  it('creates pending business and blocks listing until verified', async () => {
    const saveRes = await request(app)
      .put('/api/business/me')
      .set('Authorization', 'Bearer biz-a')
      .send({
        name: 'Test Cafe',
        address: 'Madhapur, Hyderabad',
        lat: 17.4486,
        lng: 78.3908,
        phone: '+919849001122',
        fssaiNumber: '99990000001122',
      });
    expect(saveRes.status).toBe(200);
    expect(saveRes.body.data.business.verified).toBe(false);

    const now = Date.now();
    const listRes = await request(app)
      .post('/api/listings')
      .set('Authorization', 'Bearer biz-a')
      .send({
        title: 'Brioche Loaf',
        category: 'bread',
        dietType: 'veg',
        originalPrice: 200,
        quantityTotal: 5,
        madeAt: new Date(now - 3600_000).toISOString(),
        bestBefore: new Date(now + 10 * 3600_000).toISOString(),
        pickupStart: new Date(now).toISOString(),
        pickupEnd: new Date(now + 3 * 3600_000).toISOString(),
      });
    expect(listRes.status).toBe(403);
    expect(listRes.body.error.code).toBe('BUSINESS_UNVERIFIED');
  });

  it('allows verified business to create, edit, repeat, and enforces IDOR against other businesses', async () => {
    await pool.query('UPDATE businesses SET verified = true WHERE owner_id = $1', [BIZ_A_USER]);

    const now = Date.now();
    const createRes = await request(app)
      .post('/api/listings')
      .set('Authorization', 'Bearer biz-a')
      .send({
        title: 'Brioche Loaf',
        category: 'bread',
        dietType: 'veg',
        allergens: ['gluten'],
        originalPrice: 200,
        quantityTotal: 5,
        madeAt: new Date(now - 3600_000).toISOString(),
        bestBefore: new Date(now + 10 * 3600_000).toISOString(),
        pickupStart: new Date(now).toISOString(),
        pickupEnd: new Date(now + 3 * 3600_000).toISOString(),
      });
    expect(createRes.status).toBe(201);
    listingId = createRes.body.data.listing.id;
    expect(createRes.body.data.listing.start_price).toBe(130);
    expect(createRes.body.data.listing.floor_price).toBe(80);

    // IDOR check: Business B cannot edit Business A's listing
    const idorRes = await request(app)
      .patch(`/api/listings/${listingId}`)
      .set('Authorization', 'Bearer biz-b')
      .send({ quantityLeft: 1 });
    expect(idorRes.status).toBe(403);

    // Repeat yesterday's listing
    const repeatRes = await request(app)
      .post(`/api/listings/${listingId}/repeat`)
      .set('Authorization', 'Bearer biz-a');
    expect(repeatRes.status).toBe(201);
    expect(repeatRes.body.data.listing.title).toBe('Brioche Loaf');
  });

  it('validates upload mimeType and degrades Gemini draft gracefully when unconfigured', async () => {
    const badUpload = await request(app)
      .post('/api/business/upload')
      .set('Authorization', 'Bearer biz-a')
      .send({ mimeType: 'application/pdf', base64: 'JVBERi0xLjQK' });
    expect(badUpload.status).toBe(400);

    const draftRes = await request(app)
      .post('/api/business/draft-from-photo')
      .set('Authorization', 'Bearer biz-a')
      .send({ mimeType: 'image/jpeg', base64: '/9j/4AAQSkZJRgABAQAAAQABAAD/' });
    expect(draftRes.status).toBe(200);
    expect(typeof draftRes.body.data.available).toBe('boolean');
  });

  it('verifies a valid pickup code and marks reservation collected', async () => {
    await pool.query(
      `INSERT INTO reservations (listing_id, customer_id, quantity, price_locked, pickup_code, status)
       VALUES ($1, $2, 1, 130, 'ABC234', 'reserved')`,
      [listingId, CUST_USER]
    );

    const verifyRes = await request(app)
      .post('/api/pickup/verify')
      .set('Authorization', 'Bearer biz-a')
      .send({ pickupCode: 'abc234' });

    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body.data.reservation.status).toBe('collected');
  });
});
