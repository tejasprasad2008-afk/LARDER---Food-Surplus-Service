# CODEBASE_EXPLAINED.md

## Big Picture

Local Surplus Marketplace is a mobile-first web app where bakeries, cafés, and restaurants in Hyderabad sell end-of-day surplus food at a discount before closing. The React frontend (in `/client`) lets customers browse nearby deals on a map or list and reserve items, while businesses list surplus food and verify pickup codes. All data requests go through an Express API (in `/server`), which talks to PostgreSQL and verifies user identity using Supabase Auth JWTs. Prices drop automatically over time using timestamp math at request time, so the backend needs no background timers and runs cleanly as Vercel serverless functions via `/api/index.js`. Every table, route, and UI component is designed so food waste is reduced while helping people get affordable meals.

---

## Folder Map

```
foodapp/
├── api/                  # Vercel serverless wrapper exporting the Express app
├── client/               # React + Vite frontend (mobile-first, plain JS + CSS tokens)
│   ├── src/
│   │   ├── components/ui/# Thin UI wrappers (Button, etc.)
│   │   ├── constants/    # Shared UI strings
│   │   ├── services/     # Central API client
│   │   └── styles/       # Design tokens & global base styles
│   └── tests/            # Client component & accessibility tests
├── docs/                 # Traceability matrix & documentation
├── server/               # Node.js + Express API (layered: routes -> controllers -> services -> data)
│   ├── src/
│   │   ├── config/       # Startup env validation
│   │   ├── controllers/  # HTTP request/response handlers
│   │   ├── middleware/   # asyncHandler & central errorHandler
│   │   ├── routes/       # Express route definitions
│   │   └── utils/        # AppError & shared pure helpers
│   └── tests/            # Server unit & Supertest integration tests
├── supabase/             # Plain-SQL migrations and Hyderabad seed data (Phase 1+)
├── .github/              # GitHub Actions CI workflow & Dependabot config
└── (root configs)        # package.json, eslint, prettier, vitest, vercel.json, docker-compose.yml
```

---

## API Map

| Method   | Route                            | What it does                                        | Handler file                                   | Frontend caller                                          |
| -------- | -------------------------------- | --------------------------------------------------- | ---------------------------------------------- | -------------------------------------------------------- |
| `GET`    | `/api/health`                    | Returns `{ status: 'ok', timestamp, env }`          | `server/src/controllers/healthController.js`   | `client/src/App.jsx`                                     |
| `GET`    | `/api/auth/me`                   | Returns verified user identity & profile            | `server/src/controllers/authController.js`     | `client/src/features/auth/useAuth.js`                    |
| `POST`   | `/api/auth/onboard`              | Saves role, display name, and privacy consent       | `server/src/controllers/authController.js`     | `client/src/features/auth/AuthPage.jsx`                  |
| `DELETE` | `/api/account`                   | Deletes user profile, data, and Supabase Auth user  | `server/src/controllers/authController.js`     | `client/src/features/auth/AccountPage.jsx`               |
| `GET`    | `/api/business/me`               | Gets authenticated owner's business profile         | `server/src/controllers/businessController.js` | `client/src/features/business/BusinessDashboardPage.jsx` |
| `PUT`    | `/api/business/me`               | Creates/updates business profile + 14-digit FSSAI   | `server/src/controllers/businessController.js` | `client/src/features/business/BusinessProfileForm.jsx`   |
| `GET`    | `/api/business/listings`         | Lists paginated listings owned by the business      | `server/src/controllers/businessController.js` | `client/src/features/business/BusinessDashboardPage.jsx` |
| `POST`   | `/api/listings`                  | Publishes a new listing (verified business only)    | `server/src/controllers/businessController.js` | `client/src/features/business/QuickListingForm.jsx`      |
| `PATCH`  | `/api/listings/:id`              | Edits live quantity, pause/resume, or prices (IDOR) | `server/src/controllers/businessController.js` | `client/src/features/business/BusinessDashboardPage.jsx` |
| `POST`   | `/api/listings/:id/repeat`       | Repeats a previous listing for today                | `server/src/controllers/businessController.js` | `client/src/features/business/BusinessDashboardPage.jsx` |
| `POST`   | `/api/listings/:id/cancel`       | Cancels an owned listing                            | `server/src/controllers/businessController.js` | `client/src/features/business/BusinessDashboardPage.jsx` |
| `GET`    | `/api/business/templates`        | Lists saved listing templates                       | `server/src/controllers/businessController.js` | `client/src/features/business/BusinessDashboardPage.jsx` |
| `POST`   | `/api/business/templates`        | Saves a reusable listing template                   | `server/src/controllers/businessController.js` | `client/src/features/business/QuickListingForm.jsx`      |
| `POST`   | `/api/business/upload`           | Validates & uploads photo to Supabase Storage       | `server/src/controllers/businessController.js` | `client/src/features/business/QuickListingForm.jsx`      |
| `POST`   | `/api/business/draft-from-photo` | Gemini AI suggests draft listing from food photo    | `server/src/controllers/businessController.js` | `client/src/features/business/QuickListingForm.jsx`      |
| `GET`    | `/api/business/reservations`     | Lists paginated customer reservations for business  | `server/src/controllers/businessController.js` | `client/src/features/business/BusinessDashboardPage.jsx` |
| `POST`   | `/api/pickup/verify`             | Verifies 6-char pickup code & marks collected       | `server/src/controllers/businessController.js` | `client/src/features/business/BusinessDashboardPage.jsx` |
| `GET`    | `/api/listings`                  | Browses live nearby deals with filters & distance   | `server/src/controllers/customerController.js` | `client/src/features/customer/BrowsePage.jsx`            |
| `GET`    | `/api/listings/:id`              | Returns live listing detail + business FSSAI        | `server/src/controllers/customerController.js` | `client/src/features/customer/ListingDetailPage.jsx`     |
| `POST`   | `/api/reservations`              | Atomically reserves quantity with idempotency key   | `server/src/controllers/customerController.js` | `client/src/features/customer/ListingDetailPage.jsx`     |
| `GET`    | `/api/reservations/mine`         | Lists customer reservations (runs lazy no-show)     | `server/src/controllers/customerController.js` | `client/src/features/customer/MyReservationsPage.jsx`    |
| `POST`   | `/api/reservations/:id/cancel`   | Cancels reservation within cut-off & restores qty   | `server/src/controllers/customerController.js` | `client/src/features/customer/MyReservationsPage.jsx`    |
| `GET`    | `/api/business/analytics`        | Sales, sell-through, no-show & waste-avoided trend  | `server/src/controllers/businessController.js` | `client/src/features/business/AnalyticsPanel.jsx`        |

---

## Database Map

All tables live in `public` (with `profiles.id` referencing `auth.users(id)`):

- `profiles` (`id`, `role` [`customer`/`business`], `display_name`, `consent_accepted_at`, `created_at`) — 1:1 with Supabase Auth users.
- `businesses` (`id`, `owner_id -> profiles.id`, `name`, `address`, `lat`, `lng`, `phone`, `fssai_number`, `verified`, `cancel_cutoff_minutes`, `created_at`) — indexed on `(lat, lng)`.
- `listings` (`id`, `business_id -> businesses.id`, `title`, `description`, `category`, `diet_type`, `allergens[]`, `image_url`, `original_price`, `start_price`, `floor_price`, `quantity_total`, `quantity_left`, `made_at`, `best_before`, `drop_start`, `pickup_start`, `pickup_end`, `status`, `created_at`) — indexed on `(status, pickup_end)` and `(business_id, created_at)`.
- `reservations` (`id`, `listing_id -> listings.id`, `customer_id -> profiles.id`, `quantity`, `price_locked`, `pickup_code`, `status`, `idempotency_key`, `created_at`, `collected_at`) — indexed on `(customer_id, created_at)` and `(listing_id, status)`.
- `listing_templates` (`id`, `business_id -> businesses.id`, `name`, `payload`, `created_at`) — saved templates for <30s repeat listings.
- `security_events` (`id`, `user_id -> profiles.id`, `type`, `meta`, `created_at`) — security audit log.
- `rate_limits` (`key`, `window_start`, `count`) — Postgres-backed rate-limit counters for serverless routes.

---

## Environment Variables

| Variable                    | Purpose                                                              |
| --------------------------- | -------------------------------------------------------------------- |
| `NODE_ENV`                  | Runtime mode (`development`, `test`, or `production`)                |
| `PORT`                      | Local Express server port (default `4000`)                           |
| `CORS_ORIGINS`              | Comma-separated list of allowed frontend origins                     |
| `DATABASE_URL`              | PostgreSQL connection string (local Postgres or Supabase pooled URL) |
| `SUPABASE_URL`              | Supabase project URL (server)                                        |
| `SUPABASE_ANON_KEY`         | Supabase public anonymous key (server)                               |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase admin key (server-only, never exposed to client)            |
| `VITE_SUPABASE_URL`         | Supabase project URL exposed to Vite client                          |
| `VITE_SUPABASE_ANON_KEY`    | Supabase anon key exposed to Vite client                             |
| `VITE_GOOGLE_MAPS_API_KEY`  | Browser-restricted Google Maps JavaScript API key                    |
| `GOOGLE_GEOCODING_API_KEY`  | Server-side Google Geocoding API key                                 |
| `GEMINI_API_KEY`            | Server-side Google Gemini API key for photo-to-draft-listing         |
| `GEMINI_MODEL`              | Gemini model name (default `gemini-3.8-flash`)                       |

---

## Changelog

- **Repository & README Gallery:** Added `docs/screenshots/` (maximalist `00-larder-banner.jpg` + 6 UI captures), updated `README.md` with banner header, 2×3 screenshot grid, live Vercel URL (`https://foodapp-one-jet.vercel.app`), and updated remote to `LARDER---Food-Surplus-Service.git`.
- **Dev-Seed Listing Detail & Buy Simulation:** Updated `devSeedListings.js`, `ListingDetailPage.jsx`, `MyReservationsPage.jsx`, and `CustomerHomePage.jsx` so `dev-seed-*` deals render full details (photo, FSSAI, countdown, allergens) and simulate reservation, QR pickup code, and cancellation in local dev.
- **8-Bit Chef Cat Mascot:** Sliced 8 transparent pixel-art poses (`client/public/mascot/cat-1.png`–`cat-8.png`) and added lazy-loaded `LarderCatMascot.jsx` (sit, walk, float/fly, steal bread, eat with crumbs, wriggle).
- **Larder Frontend Redesign & Role Routing:** Implemented Larder design tokens (`#14532D`, `#F2A10B`, `#C2371B`, `#1C1917`, `#F3F6F1`, `Bricolage Grotesque`, `Figtree`), `LarderLogo` + `favicon.svg`, transparent-to-white scroll header (`88px`/`68px`), role redirects (`/` -> `/home` or `/dashboard`) with loading skeleton, `CustomerHomePage.jsx`, `BrowsePage.jsx` chip filters + mobile bottom sheet, isolated `devSeedListings.js`, server-side `requireRole('customer')` on reservations, and role/sign-out tests.
- **Gallery Studio Photos:** Sliced the 3×2 studio food sheet into `client/public/images/gallery-1.jpg` through `gallery-6.jpg` and wired them into `LandingPage.jsx`.
- **Brand & Editorial UI:** Named the service **Larder**, added geometric `BrandMark` logo, stretched header/footer full-width edge-to-edge, and redesigned scrolled sections with warm `#faf8f5` / `#ffffff` studio bands and `#e6e2dc` hairline dividers.
- **Phase 7:** Finalized `README.md` with Vercel + Supabase deployment guide, enforced `NODE_ENV=production` on `npm run build` (`153.04 kB` gzipped initial JS), completed 7-metric `SCORECARD.md` & `REQUIREMENTS_TRACE.md` audit, and tagged `phase-7-done`.
- **Phase 6:** Fixed HeroSlider container-query scaling & dark-mode link contrast, added draft compliance pages (`/legal/privacy`, `/legal/terms`, `/legal/refunds`, `/legal/grievance`) with `jest-axe` tests, ran `EXPLAIN ANALYZE` on the browse query, and wrote `SECURITY.md`, `docs/PERFORMANCE.md`, `docs/ACCESSIBILITY.md`, `docs/GOOGLE_SERVICES.md`, and `docs/DEMO.md`.
- **Phase 5:** Added `GET /api/business/analytics` (`analyticsData.js`, `analyticsService.js`), lazy-loaded `AnalyticsPanel.jsx` with SVG bar chart + accessible table, 5-way simultaneous last-unit concurrency test (`concurrency.test.js`), lazy no-show & analytics test (`analytics.test.js`), and Playwright E2E + `@axe-core/playwright` suite (`e2e/marketplace.spec.js`).
- **Phase 4:** Added customer browse (`GET /api/listings`, `GET /api/listings/:id`) with distance/diet/category/Budget-picks filters, `payments.js` pay-at-counter interface, atomic `POST /api/reservations` with idempotency keys, `POST /api/reservations/:id/cancel` with cut-off & quantity restore, shared `useCountdownNow` hook, `CountdownChip` (threshold-only polite live region), `Modal`, lazy `MapView` (graceful fallback), QR pickup codes (`qrcode`), mobile bottom nav, and customer/a11y tests.
- **Phase 3:** Added business profile + 14-digit FSSAI, verified-only listing creation (<30s defaults, templates, repeat yesterday's listing, pause/cancel/qty edit), Supabase Storage upload validation, Google Geocoding + Places Autocomplete + Gemini photo-to-draft with graceful fallback, reservation inbox, brute-force-protected pickup verification, and IDOR/validation/axe tests.
- **Phase 2:** Added Supabase JWT verification middleware (`auth.js`), `requireRole` RBAC, Postgres-backed serverless rate limiter (`rateLimit.js`), `security_events` logging, `GET /api/auth/me`, `POST /api/auth/onboard`, `DELETE /api/account`, client `supabaseClient.js`, `AuthPage` (email, magic link, Google Sign-In, role, consent), `AccountPage`, UI primitives (`Input`, `Card`, `Badge`, `Toast`), and auth/RBAC/rate-limit/axe tests.
- **Phase 1:** Added plain-SQL schema migrations (`001_initial_schema.sql`, `002_rls_policies.sql`, `003_functions.sql`), Hyderabad demo seed (`seed.sql`), `pg` pool + migration/seed runners, pure `pricing.js`, `freshness.js`, and `pickupCode.js` utilities with unit and RLS tests; updated default `GEMINI_MODEL` to `gemini-3.8-flash`.
- **Phase 0:** Initialized git repository, monorepo skeleton (`client`, `server`, `api`), quality gates (ESLint, Prettier, Vitest, Husky, GitHub Actions CI, Gitleaks), `GET /api/health`, accessible client shell, `SCORECARD.md`, `PROBLEM_STATEMENT.md`, `AGENT_BRIEF.md`, and `docs/REQUIREMENTS_TRACE.md`.

---

## File-by-File Explanations

### Root & Governance Files

#### `.gitignore` (line-by-line)

- **What it is:** Tells Git which files and folders should never be tracked or committed.
- **Why it exists:** Prevents secrets (`.env`), huge dependency folders (`node_modules/`), and generated build/test outputs from polluting git history.
- **Line-by-line:**
  - `node_modules/` — ignores installed npm packages.
  - `.env`, `.env.local`, `.env.*.local` — protects secret keys and local passwords from ever being committed.
  - `client/dist/`, `dist/`, `build/` — ignores compiled production bundles.
  - `coverage/`, `playwright-report/`, `test-results/` — ignores generated test reports.
  - `*.log`, `npm-debug.log*`, `.DS_Store` — ignores log files and macOS folder metadata.
  - `.vscode/*`, `!.vscode/extensions.json`, `.idea/`, `*.swp` — ignores personal editor settings except recommended extensions.

#### `package.json`

- **What it is:** Root npm workspace manifest defining shared scripts (`dev`, `build`, `lint`, `format`, `test`, `test:coverage`) and dev tools.
- **Why it exists:** Lets the whole monorepo (`client` and `server`) be installed, linted, formatted, built, and tested from one place.
- **Connects to:** Workspaces `client/package.json` and `server/package.json`; `lint-staged` runs `prettier` and `eslint`.

#### `.editorconfig`

- **What it is:** Cross-editor formatting defaults (2 spaces, UTF-8, LF line endings).
- **Why it exists:** Ensures every contributor's editor formats files consistently.

#### `.prettierrc` & `.prettierignore`

- **What it is:** Code formatting rules (single quotes, semicolons, 2-space indent, 100-char width) and ignored build/lock paths.
- **Why it exists:** Keeps code style uniform and verified by `npm run format:check`.

#### `eslint.config.js`

- **What it is:** ESLint 9 flat configuration for Node server files, React/JSX client files (including `jsx-a11y` accessibility rules), and Vitest test files.
- **Why it exists:** Catches bugs, unused variables, stray `console.log`, and accessibility mistakes automatically.

#### `vitest.config.js`

- **What it is:** Root Vitest test runner configuration with two projects (`server` in Node, `client` in jsdom) and v8 coverage settings.
- **Why it exists:** Runs all unit, integration, and component accessibility tests with one `npm test` command.

#### `.env.example`

- **What it is:** Template listing every environment variable name with safe placeholder values.
- **Why it exists:** Documents required configuration without ever storing real secrets.

#### `vercel.json`

- **What it is:** Vercel deployment configuration routing `/api/*` to `/api/index.js` and all other paths to the built React SPA (`client/dist/index.html`).
- **Why it exists:** Allows frontend and Express serverless API to deploy together on Vercel.

#### `docker-compose.yml`

- **What it is:** Local PostgreSQL 16 container definition for development.
- **Why it exists:** Provides an easy local database before connecting Supabase.

#### `.github/workflows/ci.yml` & `.github/dependabot.yml`

- **What it is:** GitHub Actions CI pipeline (Gitleaks secret scan, lint, format check, tests with coverage, build, npm audit) and weekly Dependabot updates.
- **Why it exists:** Verifies quality, security, and tests on every push from a clean clone.

#### `AGENT_BRIEF.md`, `PROBLEM_STATEMENT.md`, `SCORECARD.md`, `README.md`, `docs/REQUIREMENTS_TRACE.md`

- **What they are:** Project specification, verbatim problem statement, 7-metric acceptance scorecard, onboarding README, and requirements traceability matrix.
- **Why they exist:** Keep engineering work aligned with the brief and provide auditable evidence of every requirement.

---

### Vercel Entry

#### `api/index.js`

- **What it is:** A 3-line wrapper that imports and exports the Express `app` for Vercel serverless functions.
- **Why it exists:** Vercel expects serverless handlers inside `/api`; keeping it thin lets the same Express app run both locally and on Vercel.
- **Connects to:** Imports `server/src/app.js`.

---

### Server (`/server`)

#### `server/package.json`

- **What it is:** Server workspace dependencies (`express`, `cors`, `helmet`, `compression`, `dotenv`, `zod`).
- **Why it exists:** Separates backend runtime packages from frontend packages.

#### `server/src/config/env.js`

- **What it is:** Reads `.env` and validates all environment variables using `zod`.
- **Why it exists:** Fails loudly at startup if configuration is invalid instead of crashing mysteriously later.
- **Connects to:** Imported by `server/src/app.js`, `server/src/server.js`, `server/src/middleware/errorHandler.js`, `server/src/controllers/healthController.js`, and tested in `server/tests/health.test.js`.

#### `server/src/utils/AppError.js`

- **What it is:** A custom `Error` class carrying `statusCode`, `code`, and optional `details`.
- **Why it exists:** Gives controllers and services a standard way to throw expected HTTP errors (like 404 or 400).
- **Connects to:** Used by `server/src/app.js` and `server/src/middleware/errorHandler.js`.

#### `server/src/middleware/asyncHandler.js`

- **What it is:** A tiny wrapper around async route handlers that forwards rejected promises to Express `next(err)`.
- **Why it exists:** Prevents unhandled promise rejections from crashing or hanging requests.
- **Connects to:** Used by `server/src/routes/health.js`.

#### `server/src/middleware/errorHandler.js`

- **What it is:** Central Express error middleware returning `{ success: false, error: { code, message } }`.
- **Why it exists:** Guarantees one consistent JSON error format and hides internal details in production.
- **Connects to:** Registered last in `server/src/app.js`; uses `AppError` and `config`.

#### `server/src/controllers/healthController.js` & `server/src/routes/health.js`

- **What they are:** Controller and router for `GET /api/health`.
- **Why they exist:** Lets developers, tests, and monitoring verify the API is alive.
- **Connects to:** Mounted in `server/src/app.js`; tested in `server/tests/health.test.js`.

#### `server/src/app.js` & `server/src/server.js`

- **What they are:** `app.js` configures security (`helmet` CSP, `cors` allowlist, `compression`, 100 KB JSON limit) and routes; `server.js` starts the HTTP listener locally.
- **Why they exist:** Separating `app` from `listen()` lets Supertest and Vercel (`api/index.js`) import `app` without binding a port.

#### `server/tests/health.test.js`

- **What it is:** Vitest + Supertest tests for `GET /api/health`, 404 error shape, and `loadConfig` validation.
- **Why it exists:** Verifies the server layer and error handling work from Phase 0.

#### `server/src/db/pool.js`, `server/src/db/migrate.js`, `server/src/db/seed.js`

- **What they are:** PostgreSQL connection pool (`pg`), SQL migration runner (`npm run db:migrate`), and Hyderabad demo seed runner (`npm run db:seed`).
- **Why they exist:** Connect the Express API and tests to local Postgres or Supabase's pooled `DATABASE_URL` without keeping in-memory state.
- **Connects to:** Reads `config.databaseUrl` from `server/src/config/env.js`; executes SQL files in `supabase/migrations/` and `supabase/seed.sql`.

#### `server/src/utils/pricing.js` & `server/tests/pricing.test.js`

- **What it is:** Shared pure function `computeCurrentPrice` that linearly drops price from `startPrice` at `dropStart` down to `floorPrice` at `pickupEnd`, plus unit tests.
- **Why they exist:** Computes time-based price drops at request time so no background timers are needed.

#### `server/src/utils/freshness.js` & `server/tests/freshness.test.js`

- **What it is:** Shared pure functions `formatMadeAt` (IST 12-hour "Made today at ...") and `getFreshnessStatus` (`Fresh`, `Eat soon`, `Last call`, `Expired`), plus unit tests.
- **Why they exist:** Gives customers clear, honest freshness labels without hardcoded dates.

#### `server/src/utils/pickupCode.js` & `server/tests/pickupCode.test.js`

- **What it is:** Cryptographically random 6-character pickup code generator (`crypto.randomInt`) excluding ambiguous characters (`0/O/1/I`), plus unit tests.
- **Why they exist:** Ensures pickup codes are unpredictable and easy to read aloud at the counter.

#### `supabase/migrations/001_initial_schema.sql`, `002_rls_policies.sql`, `003_functions.sql`, `supabase/seed.sql`, & `server/tests/db.test.js`

- **What they are:** Plain-SQL schema, indexes, Row Level Security policies, lazy `mark_expired_no_shows()` function, 8 seeded Hyderabad businesses/listings, and integration tests verifying RLS.
- **Why they exist:** Works identically on both Supabase and plain PostgreSQL (including CI) and proves RLS isolates user data.

---

### Client (`/client`)

#### `client/package.json` & `client/vite.config.js`

- **What they are:** Frontend dependencies (`react`, `react-dom`, `react-router-dom`, `tailwindcss`, `@tailwindcss/vite`, `lucide-react`, `qrcode`, `@supabase/supabase-js`) and Vite dev proxy (`/api` -> `http://localhost:4000`).
- **Why they exist:** Provides Tailwind CSS utility styling, Lucide icons, and fast local React development without CORS issues.

#### `client/index.html`

- **What it is:** HTML shell with `lang="en"`, mobile viewport meta, and `#root` mount point.
- **Why it exists:** Entry document for Vite and required for document language accessibility.

#### `client/src/styles/tokens.css` & `client/src/styles/global.css`

- **What they are:** Design tokens (colours, spacing, typography, radii, shadows, z-index, 44px touch targets, dark mode, reduced motion) and base semantic styles (skip link, focus rings, layout shell).
- **Why they exist:** Keeps styling library-agnostic so a UI library can be swapped in later.

#### `client/src/constants/strings.js`

- **What it is:** Centralized UI text strings.
- **Why it exists:** Avoids hardcoded copy across components and prepares for future multi-language support.

#### `client/src/services/apiClient.js`

- **What it is:** Central `fetch` wrapper (`apiRequest`) targeting `/api` and unwrapping `{ success, data, error }`.
- **Why it exists:** Ensures every frontend feature handles API responses and errors consistently.
- **Connects to:** Called by `client/src/App.jsx`.

#### `client/src/components/ui/Button.jsx` & `Button.css`

- **What they are:** Thin accessible button component enforcing >= 44px touch targets and design tokens.
- **Why it exists:** Pages only use UI wrappers from `components/ui/` so a UI library can be dropped in later.

#### `client/src/App.jsx` & `client/src/main.jsx`

- **What they are:** `main.jsx` mounts React; `App.jsx` (`AppShell`, `RootRoute`, `ProtectedRoute`, `AvatarMenu`, `LarderLogo`) enforces role-based redirects (`/` -> `/home` or `/dashboard`), renders a loading skeleton before session resolution, switches between a transparent-over-hero and solid scrolled header, and provides role-specific desktop and mobile bottom navigation.
- **Why it exists:** Establishes accessible routing and API connectivity from Phase 0.

#### `client/tests/setup.js` & `client/tests/App.test.jsx`

- **What they are:** Vitest + React Testing Library + `jest-axe` setup and tests verifying the home shell renders and has zero accessibility violations.
- **Why they exist:** Enforces accessibility and UI tests in the same phase as code.

---

### Phase 2 Auth & Account Files

#### `server/src/config/supabase.js`

- **What it is:** Server-only Supabase admin client using `SUPABASE_SERVICE_ROLE_KEY`.
- **Why it exists:** Verifies user JWTs and deletes Supabase Auth users without ever exposing the service key to the client.

#### `server/src/data/profileData.js`, `rateLimitData.js`, `securityEventData.js`

- **What they are:** Pure SQL data-access modules for `profiles`, `rate_limits`, and `security_events`.
- **Why they exist:** Keeps all SQL out of routes, controllers, and services.

#### `server/src/middleware/auth.js` & `server/src/middleware/rateLimit.js`

- **What they are:** `requireAuth` (JWT verification), `requireRole` (RBAC), and `rateLimit` (Postgres-backed serverless rate limiter).
- **Why they exist:** Protects routes against unauthorized access, role escalation, and request floods.

#### `server/src/services/authService.js`, `server/src/controllers/authController.js`, `server/src/routes/auth.js`, `server/src/routes/account.js`, & `server/tests/auth.test.js`

- **What they are:** Layered onboarding, profile lookup, and account deletion endpoints plus Vitest + Supertest tests for JWT, RBAC, validation, rate limiting, and deletion.
- **Why they exist:** Implements secure authentication and data-deletion compliance.

#### `client/src/services/supabaseClient.js`, `client/src/features/auth/*`, `client/src/components/ui/{Input,Card,Badge,Toast}.*`, & `client/tests/AuthPage.test.jsx`

- **What they are:** Client Supabase login/logout helper, `useAuth` hook, `AuthPage` (email, magic link, Google Sign-In, role, consent), `AccountPage`, accessible UI wrappers, and `jest-axe` tests.
- **Why they exist:** Gives customers and businesses a fast, accessible sign-in and account management flow.

---

### Phase 3 Business Flow Files

#### `server/src/data/{businessData,listingData,reservationData}.js`

- **What they are:** Parameterized SQL data-access modules for businesses, listings, templates, and business reservation inbox/pickup verification.
- **Why they exist:** Keeps SQL isolated in the data layer with pagination and single-JOIN queries (no N+1).

#### `server/src/services/{googleService,businessService,businessListingService}.js`

- **What they are:** Business logic for 14-digit FSSAI profile, Google Geocoding + Gemini photo-to-draft (graceful fallback), image upload validation, <30s listing defaults, repeat/cancel/edit, and pickup verification.
- **Why they exist:** Enforces verification, ownership (no IDOR), and input validation on the server.

#### `server/src/controllers/businessController.js`, `server/src/routes/{business,listings,pickup}.js`, & `server/tests/business.test.js`

- **What they are:** Express routes/controllers for all business endpoints plus integration tests proving FSSAI validation, pending-verification blocking, IDOR protection, upload checks, Gemini fallback, and pickup verification.
- **Why they exist:** Exposes the business API securely with rate limiting on write/verify endpoints.

#### `client/src/features/business/*`, `client/src/components/ui/{Select,Skeleton}.*`, & `client/tests/BusinessDashboard.test.jsx`

- **What they are:** Mobile-first `BusinessDashboardPage`, `BusinessProfileForm` (Places Autocomplete), `QuickListingForm` (<30s defaults, templates, photo draft), `Select`/`Skeleton` UI wrappers, and `jest-axe` tests.
- **Why they exist:** Lets busy staff list surplus food in under 30 seconds and verify customer pickups.

---

### Phase 4 Customer Flow Files

#### `server/src/data/customerData.js`, `server/src/services/{customerService,payments}.js`, `server/src/controllers/customerController.js`, & `server/src/routes/reservations.js`

- **What they are:** Public nearby-deal browse (bounding-box + Haversine distance, server-enforced expiry/sold-out exclusion), pay-at-counter `payments.js` abstraction, atomic reservation creation with idempotency keys, and cut-off-checked cancellation.
- **Why they exist:** Prevents overselling, isolates payment logic for future gateways, and never trusts client prices.

#### `client/src/hooks/useCountdownNow.js`, `client/src/components/ui/{CountdownChip,Modal}.*`, `client/src/features/customer/*`, & `client/tests/CustomerFlow.test.jsx`

- **What they are:** Single shared countdown timer hook (paused when hidden), accessible `CountdownChip` (threshold-only `aria-live`), `Modal`, `BrowsePage` (impact strip, Budget picks, mobile map/list toggle, desktop split layout), lazy `MapView` (graceful fallback), `ListingDetailPage` (FSSAI + Directions), `MyReservationsPage` (QR + text pickup code), and `jest-axe` tests.
- **Why they exist:** Delivers a fast, mobile-first, accessible customer discovery and reservation experience.

---

### Phase 5 Analytics, Concurrency & E2E Files

#### `server/src/data/analyticsData.js`, `server/src/services/analyticsService.js`, & `server/tests/analytics.test.js`

- **What they are:** SQL aggregation queries and service for business analytics (items rescued, revenue, original value recovered, sell-through, no-show rate, best-sellers, daily/weekly trend) plus tests verifying lazy `mark_expired_no_shows()`.
- **Why they exist:** Gives businesses clear visibility into revenue and food waste avoided without background timers.

#### `client/src/features/business/AnalyticsPanel.jsx`

- **What it is:** Lazy-loaded analytics tab with date-range pickers, metric cards, SVG bar chart, and an accessible HTML table.
- **Why it exists:** Keeps the initial JS bundle small while giving businesses readable charts.

#### `server/tests/concurrency.test.js`, `playwright.config.js`, & `e2e/marketplace.spec.js`

- **What they are:** 5-way simultaneous last-unit reservation race test and Playwright E2E + `@axe-core/playwright` mobile/desktop accessibility checks.
- **Why they exist:** Proves zero overselling under concurrency and end-to-end accessibility.

---

### Phase 6 Compliance, Security & Polish Files

#### `client/src/features/legal/LegalPages.jsx` & `client/tests/LegalPages.test.jsx`

- **What they are:** Draft Privacy Notice, Terms of Use, Refund & Cancellation Policy, and Grievance Contact pages (marked "Draft — Needs legal review") plus `jest-axe` tests.
- **Why they exist:** Satisfies transparency, consent, and legal-disclosure requirements.

#### `client/src/features/landing/{LandingPage,HeroVideoSection}.jsx`, `client/public/video/*`, `client/public/images/*.svg`, & `client/src/features/customer/LocationPage.jsx`

- **What they are:** Scroll-scrubbed 3D exploded-view video hero (`HeroVideoSection.jsx` + `surplus-hero.mp4` + `surplus-hero-poster.jpg`), 8-section Landing Page (`/`), and Location Checking Page (`/location` — Gachibowli default + geolocation).
- **Why they exist:** Separates marketing/onboarding from location selection and deals browsing (`/browse`).

#### `SECURITY.md`, `docs/PERFORMANCE.md`, `docs/ACCESSIBILITY.md`, `docs/GOOGLE_SERVICES.md`, & `docs/DEMO.md`

- **What they are:** Threat model, real `EXPLAIN ANALYZE` & bundle-size notes, WCAG 2.2 AA checklist, Google Services fallback guide, and Hyderabad demo walkthrough.
- **Why they exist:** Provides auditable documentation across all seven evaluation metrics.

---

### Larder Frontend Redesign & Role Routing

#### `client/public/favicon.svg`, `client/index.html`, `client/src/styles/tokens.css`, & `client/src/styles/global.css`

- **What they are:** Bold storage-jar-and-leaf favicon, Google Fonts (`Bricolage Grotesque` + `Figtree`), and Larder CSS custom properties (`#14532D`, `#F2A10B`, `#C2371B`, `#1C1917`, `#FFFFFF`, `#F3F6F1`, `8px` spacing scale, `52px` buttons, `48px` touch targets).
- **Why they exist:** Keeps colour, typography, and spacing consistent across every screen and UI primitive (`Button`, `Badge`, `Card`, `Input`, `Select`, `CountdownChip`).

#### `client/src/features/customer/CustomerHomePage.jsx` & `client/src/data/devSeedListings.js`

- **What they are:** Signed-in customer home (`/home`) with greeting, area selector, active reservation banner + pickup code + countdown, closing-soon deals, nearby deals, category chips, past orders, and real savings counters (`> 0`). `devSeedListings.js` provides isolated `import.meta.env.DEV`-only sample Hyderabad deals with future pickup windows.
- **Why they exist:** Gives signed-in customers an actionable pickup-first home screen and ensures local development shows realistic deals without leaking test data into production.

#### `server/src/routes/reservations.js`

- **What it is:** Enforces `requireAuth` and `requireRole('customer')` on `POST /api/reservations`, `GET /api/reservations/mine`, and `POST /api/reservations/:id/cancel`.
- **Why it exists:** Ensures role boundaries are enforced on the Express API as well as in React routes.

#### `client/src/components/LarderCatMascot.jsx` & `client/public/mascot/cat-1.png`–`cat-8.png`

- **What they are:** Lazy-loaded interactive 8-bit ginger chef cat mascot (`LARDER` apron, chef hat) with 8 transparent pixel-art frames: sit, blink, walk, carry croissant, fly/float, steal bread, eat with crumbs, and wriggle crumbs off.
- **Why they exist:** Adds playful personality without blocking navigation or hurting initial bundle size, and respects `prefers-reduced-motion`.
