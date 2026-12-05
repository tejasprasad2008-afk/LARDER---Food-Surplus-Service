# Scorecard — Local Surplus Marketplace

Tracks every acceptance criterion across the seven evaluation metrics.
Status legend: `[ ]` not started · `[~]` partial / in progress · `[x]` implemented & verified.

---

## 1. Code Quality

| Status | Criterion                                                                                                          | Evidence                                                                                                         |
| ------ | ------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------- |
| [x]    | ESLint (flat config) + Prettier at root; `npm run lint` and `npm run format:check` pass with 0 warnings            | `eslint.config.js`, `.prettierrc`, `package.json`                                                                |
| [x]    | Husky + lint-staged run on commit                                                                                  | `.husky/pre-commit`, `package.json`                                                                              |
| [x]    | `.editorconfig` present                                                                                            | `.editorconfig`                                                                                                  |
| [x]    | Server layered: routes → controllers → services → data access (no SQL in routes/controllers)                       | `server/src/{routes,controllers,services,data}/`                                                                 |
| [x]    | Config module validates env vars at startup and fails loudly                                                       | `server/src/config/env.js`                                                                                       |
| [x]    | Central error middleware with typed `AppError` + `asyncHandler` + consistent JSON error shape                      | `server/src/middleware/errorHandler.js`, `server/src/utils/AppError.js`, `server/src/middleware/asyncHandler.js` |
| [x]    | Client organised by feature folders, single API client, custom hooks, shared constants                             | `client/src/features/auth/`, `services/apiClient.js`, `constants/strings.js`                                     |
| [x]    | Small functions (<= 40 lines), focused files (<= 300 lines), JSDoc on exported functions, no dead code/console.log | All Phase 0 source files                                                                                         |
| [x]    | Pure business logic (pricing, freshness, pickup code) in one shared, well-tested place                             | `server/src/utils/pricing.js`, `freshness.js`, `pickupCode.js`                                                   |
| [x]    | Conventional commits, clear git history, complete `README.md`                                                      | `README.md`, `git log`                                                                                           |

## 2. Security

| Status | Criterion                                                                                  | Evidence                                                                                                          |
| ------ | ------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------- |
| [x]    | `helmet` with sensible CSP, CORS allowlist from env, request body size limits              | `server/src/app.js`                                                                                               |
| [x]    | Postgres-backed rate limiting on auth, reservation, pickup-verify + brute-force protection | `server/src/middleware/rateLimit.js`, `routes/{auth,pickup,reservations}.js`                                      |
| [x]    | Schema validation (`zod`) on params, query, body; parameterised queries only               | `server/src/services/{auth,business,businessListing,customer}Service.js`                                          |
| [x]    | Supabase JWT verification on protected routes + role & ownership checks (no IDOR) + tests  | `server/src/middleware/auth.js`, `server/tests/{auth,business}.test.js`                                           |
| [x]    | RLS enabled on every table + tested                                                        | `supabase/migrations/002_rls_policies.sql`, `server/tests/db.test.js`                                             |
| [x]    | Service-role key server-only; `.env.example` placeholders only                             | `.env.example`                                                                                                    |
| [~]    | `gitleaks` in pre-commit and CI; `npm audit --audit-level=high` in CI; Dependabot config   | `.husky/pre-commit`, `.github/workflows/ci.yml` (`gitleaks` 0 leaks; `npm audit` flags `zod` & `vitest/tinypool`) |
| [x]    | Upload validation (type, size, bucket policies, safe filenames)                            | `server/src/services/businessService.js`, `server/tests/business.test.js`                                         |
| [x]    | Cryptographically secure pickup codes (`crypto`)                                           | `server/src/utils/pickupCode.js`                                                                                  |
| [x]    | No PII in logs; safe error messages                                                        | `server/src/middleware/errorHandler.js`                                                                           |
| [x]    | `SECURITY.md` threat model                                                                 | `SECURITY.md`                                                                                                     |

## 3. Efficiency

| Status | Criterion                                                                                                                                                  | Evidence                                                                         |
| ------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| [x]    | DB indexes (location, `(status, pickup_end)`, reservations by customer/business), no N+1, column selection, pagination, `EXPLAIN` in `docs/PERFORMANCE.md` | `supabase/migrations/001_initial_schema.sql`, `docs/PERFORMANCE.md`              |
| [x]    | Gzip/brotli compression, short-TTL cache headers on public listings, idempotency keys on reservations                                                      | `server/src/app.js`, `controllers/customerController.js`, `data/customerData.js` |
| [x]    | Client route-level code splitting, lazy-loaded map & charts, lazy images, debounced filters                                                                | `client/src/App.jsx`, `BrowsePage.jsx`, `AnalyticsPanel.jsx`, `ListingCard.jsx`  |
| [x]    | Single shared countdown ticking hook (paused when hidden)                                                                                                  | `client/src/hooks/useCountdownNow.js`                                            |
| [~]    | Initial JS <= 200 KB gzipped (excluding map); Lighthouse mobile perf >= 90 in `docs/PERFORMANCE.md`                                                        | `docs/PERFORMANCE.md` (`89.51 kB` gzipped; Lighthouse pending live deploy)       |

## 4. Testing

| Status | Criterion                                                                         | Evidence                                                                  |
| ------ | --------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| [x]    | Vitest (server & client), Supertest, React Testing Library, Playwright configured | `package.json`, `vitest.config.js`, `playwright.config.js`                |
| [~]    | E2E journeys at mobile & desktop viewports                                        | `e2e/marketplace.spec.js` (full journey + axe scan)                       |
| [x]    | Unit tests for pricing, freshness status, pickup-code generation                  | `server/tests/pricing.test.js`, `freshness.test.js`, `pickupCode.test.js` |
| [x]    | Concurrency test on last unit                                                     | `server/tests/concurrency.test.js`                                        |
| [x]    | Permission, validation, and RLS policy tests                                      | `server/tests/{auth,business,customer,db}.test.js`                        |
| [~]    | >= 80% line coverage on server services and utils reported in CI                  | `.github/workflows/ci.yml` (`utils` 95.45%; `services` ~78.4%)            |
| [x]    | GitHub Actions runs lint, tests, build, audit, e2e on every push from clean clone | `.github/workflows/ci.yml`                                                |

## 5. Accessibility (WCAG 2.2 AA)

| Status | Criterion                                                                                                                             | Evidence                                                                           |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| [x]    | Semantic HTML, landmarks, heading order, `lang="en"`, skip link                                                                       | `client/index.html`, `client/src/App.jsx`                                          |
| [x]    | Input labels, error text with `aria-describedby` & `aria-invalid`                                                                     | `client/src/components/ui/Input.jsx`                                               |
| [x]    | Focus trap in modals/sheets, Escape to close, focus return, visible focus rings, full keyboard support                                | `client/src/components/ui/Modal.jsx`, `styles/global.css`                          |
| [x]    | Map always has full list alternative                                                                                                  | `client/src/features/customer/BrowsePage.jsx`, `MapView.jsx`                       |
| [x]    | Countdown live region announces only at meaningful thresholds                                                                         | `client/src/components/ui/CountdownChip.jsx`                                       |
| [x]    | Never colour alone for meaning                                                                                                        | `client/src/components/ui/Badge.jsx`, `ListingCard.jsx`                            |
| [x]    | Contrast >= 4.5:1 text / >= 3:1 UI, >= 44px touch targets, 320px reflow, 200% zoom, `prefers-reduced-motion` & `prefers-color-scheme` | `client/src/styles/tokens.css`                                                     |
| [x]    | Useful image alt text, QR paired with text code, toasts use `role="status"`                                                           | `ListingCard.jsx`, `MyReservationsPage.jsx`, `Toast.jsx`                           |
| [~]    | `jest-axe` on components & `@axe-core/playwright` on every page (0 violations); Lighthouse a11y >= 95; `docs/ACCESSIBILITY.md`        | `docs/ACCESSIBILITY.md`, `jest-axe` (0 violations); Lighthouse pending live deploy |

## 6. Google Services

| Status | Criterion                                                                         | Evidence                                                     |
| ------ | --------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| [x]    | Google Maps JavaScript API (map, markers, clustering) with graceful fallback      | `client/src/features/customer/MapView.jsx`                   |
| [x]    | Places Autocomplete for business address entry                                    | `client/src/features/business/BusinessProfileForm.jsx`       |
| [x]    | Geocoding for address → coordinates                                               | `server/src/services/googleService.js`                       |
| [x]    | Directions deep link on every listing                                             | `ListingCard.jsx`, `ListingDetailPage.jsx`                   |
| [x]    | Google Sign-In via Supabase Auth                                                  | `client/src/features/auth/AuthPage.jsx`                      |
| [x]    | Gemini API ("photo → draft listing") server-side, rate limited, graceful fallback | `server/src/services/googleService.js`, `routes/business.js` |
| [x]    | API key restrictions documented; `docs/GOOGLE_SERVICES.md`                        | `docs/GOOGLE_SERVICES.md`                                    |

## 7. Problem Statement Alignment

| Status | Criterion                                                                                                                      | Evidence                               |
| ------ | ------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------- |
| [x]    | `PROBLEM_STATEMENT.md` with original brief verbatim                                                                            | `PROBLEM_STATEMENT.md`                 |
| [x]    | `docs/REQUIREMENTS_TRACE.md` mapping every line of brief                                                                       | `docs/REQUIREMENTS_TRACE.md`           |
| [x]    | `README.md` opens with problem, users, solution, and industries (FoodTech, RetailTech, Sustainability)                         | `README.md`                            |
| [x]    | Marketing angle visible in UI ("meals rescued" impact strip, "Budget picks" filter/lowest-price sort, waste avoided analytics) | `BrowsePage.jsx`, `AnalyticsPanel.jsx` |
| [x]    | `docs/DEMO.md` with seeded demo accounts & full journey                                                                        | `docs/DEMO.md`                         |
