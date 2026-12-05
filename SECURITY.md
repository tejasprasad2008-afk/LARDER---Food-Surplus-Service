# Security Threat Model & Controls

## 1. Assets & Trust Boundaries

- **User identities & roles:** Managed by Supabase Auth (`auth.users`) and `public.profiles`.
- **Business verification & FSSAI:** `businesses.verified` defaults to `false`; only verified businesses can publish listings.
- **Inventory & pricing:** `listings.quantity_left` and dynamic `current_price` are authoritative on the server and database only.
- **Pickup codes:** 6-character codes (`server/src/utils/pickupCode.js`) grant counter collection.

## 2. Threats & Mitigations

| Threat                                  | Mitigation                                                                                                                          | Implementation                                                              |
| --------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| **Forged JWT / unauthenticated access** | Server verifies Supabase JWT on every protected route                                                                               | `server/src/middleware/auth.js`                                             |
| **Privilege escalation / IDOR**         | `requireRole()` + ownership checks (`owner_id = req.user.id`, `customer_id = req.user.id`) + RLS on all 7 tables                    | `server/src/middleware/auth.js`, `supabase/migrations/002_rls_policies.sql` |
| **Overselling / race condition**        | Atomic `UPDATE ... WHERE quantity_left >= qty AND status = 'live' AND now() < pickup_end` inside a DB transaction                   | `server/src/data/customerData.js`, `server/tests/concurrency.test.js`       |
| **Client price / quantity tampering**   | Server computes `price_locked` via `computeCurrentPrice` inside transaction; `zod` validates all inputs                             | `server/src/services/customerService.js`                                    |
| **Brute-force / DoS on serverless**     | Postgres-backed fixed-window rate limiter (`rate_limits` table) on auth, upload, Gemini, reservation, and pickup verification       | `server/src/middleware/rateLimit.js`                                        |
| **Predictable pickup codes**            | Cryptographically random `crypto.randomInt` excluding `0/O/1/I`                                                                     | `server/src/utils/pickupCode.js`                                            |
| **XSS, clickjacking, CORS abuse**       | `helmet` CSP, env-driven CORS allowlist, `100kb` JSON body limit (except explicit 7 MB upload route)                                | `server/src/app.js`                                                         |
| **Malicious file uploads**              | Strict MIME (`image/jpeg`, `image/png`, `image/webp`) + 5 MB size check + server-generated UUID path                                | `server/src/services/businessService.js`                                    |
| **Secret leaks**                        | `SUPABASE_SERVICE_ROLE_KEY` & `GEMINI_API_KEY` are server-only; `.env` gitignored; `gitleaks` in pre-commit & CI; `npm audit` in CI | `.husky/pre-commit`, `.github/workflows/ci.yml`                             |
| **PII in logs / stack traces**          | Central `errorHandler` scrubs internals in production and logs error code/message only                                              | `server/src/middleware/errorHandler.js`                                     |
