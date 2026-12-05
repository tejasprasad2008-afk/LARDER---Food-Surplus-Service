import express from 'express';
import request from 'supertest';
import app from '../src/app.js';
import { config } from '../src/config/env.js';
import { getPool, closePool } from '../src/db/pool.js';
import { runMigrations } from '../src/db/migrate.js';
import { requireAuth, requireRole, setTokenVerifier } from '../src/middleware/auth.js';
import { rateLimit } from '../src/middleware/rateLimit.js';
import { errorHandler } from '../src/middleware/errorHandler.js';

const hasDb = Boolean(config.databaseUrl);
const TEST_USER_ID = '33333333-3333-3333-3333-333333333301';

describe('Auth middleware & RBAC', () => {
  afterEach(() => {
    setTokenVerifier(null);
  });

  it('rejects missing Authorization header with 401', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  it('rejects invalid Bearer token with 401', async () => {
    setTokenVerifier(async () => null);
    const res = await request(app).get('/api/auth/me').set('Authorization', 'Bearer bad-token');
    expect(res.status).toBe(401);
  });

  it('blocks customer role from business-only routes with 403', async () => {
    const testApp = express();
    testApp.use((req, _res, next) => {
      req.user = { id: TEST_USER_ID, role: 'customer' };
      next();
    });
    testApp.get('/biz-only', requireRole('business'), (_req, res) => res.json({ ok: true }));
    testApp.use(errorHandler);

    const res = await request(testApp).get('/biz-only');
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });
});

describe.skipIf(!hasDb)('Auth onboarding, rate limiting, and account deletion', () => {
  let pool;

  beforeAll(async () => {
    pool = getPool();
    await runMigrations(pool);
    await pool.query('INSERT INTO auth.users (id, email) VALUES ($1, $2) ON CONFLICT DO NOTHING', [
      TEST_USER_ID,
      'phase2-test@example.com',
    ]);
  });

  beforeEach(() => {
    setTokenVerifier(async (token) =>
      token === 'valid-test-token' ? { id: TEST_USER_ID, email: 'phase2-test@example.com' } : null
    );
  });

  afterEach(async () => {
    setTokenVerifier(null);
    await pool.query('DELETE FROM rate_limits WHERE key LIKE $1', ['test_rl:%']);
  });

  afterAll(async () => {
    await pool.query('DELETE FROM profiles WHERE id = $1', [TEST_USER_ID]);
    await pool.query('DELETE FROM auth.users WHERE id = $1', [TEST_USER_ID]);
    await closePool();
  });

  it('rejects onboarding when privacy consent is false', async () => {
    const res = await request(app)
      .post('/api/auth/onboard')
      .set('Authorization', 'Bearer valid-test-token')
      .send({ role: 'customer', displayName: 'Test User', consentAccepted: false });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('onboards a user with consent and returns profile on GET /api/auth/me', async () => {
    const onboardRes = await request(app)
      .post('/api/auth/onboard')
      .set('Authorization', 'Bearer valid-test-token')
      .send({ role: 'business', displayName: 'Test Bakery', consentAccepted: true });

    expect(onboardRes.status).toBe(200);
    expect(onboardRes.body.data.profile.role).toBe('business');

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer valid-test-token');

    expect(meRes.status).toBe(200);
    expect(meRes.body.data.user.role).toBe('business');
    expect(meRes.body.data.user.onboarded).toBe(true);
  });

  it('enforces Postgres-backed rate limiting after maxRequests', async () => {
    const rlApp = express();
    rlApp.use(requireAuth);
    rlApp.get(
      '/limited',
      rateLimit({ keyPrefix: 'test_rl', windowSeconds: 60, maxRequests: 2 }),
      (_req, res) => res.json({ success: true })
    );
    rlApp.use(errorHandler);

    const r1 = await request(rlApp).get('/limited').set('Authorization', 'Bearer valid-test-token');
    const r2 = await request(rlApp).get('/limited').set('Authorization', 'Bearer valid-test-token');
    const r3 = await request(rlApp).get('/limited').set('Authorization', 'Bearer valid-test-token');

    expect(r1.status).toBe(200);
    expect(r2.status).toBe(200);
    expect(r3.status).toBe(429);
    expect(r3.body.error.code).toBe('RATE_LIMITED');
  });

  it('deletes account data and logs account_deleted security event', async () => {
    const res = await request(app)
      .delete('/api/account')
      .set('Authorization', 'Bearer valid-test-token');

    expect(res.status).toBe(200);
    expect(res.body.data.deleted).toBe(true);

    const profileCheck = await pool.query('SELECT id FROM profiles WHERE id = $1', [TEST_USER_ID]);
    expect(profileCheck.rows).toHaveLength(0);

    const eventCheck = await pool.query(
      "SELECT type FROM security_events WHERE type = 'account_deleted' ORDER BY created_at DESC LIMIT 1"
    );
    expect(eventCheck.rows[0]?.type).toBe('account_deleted');
  });
});
