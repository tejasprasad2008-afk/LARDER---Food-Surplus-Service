# Master build prompt: Local Surplus Marketplace

## 0. Your role and how we work

You are a senior full-stack engineer building a complete web app from an empty folder. I am a student who must understand every line you write, and I will present this project to others. So:

- Work in phases (section 9). **After each phase, stop, summarise what you built in plain language, tell me how to run and test it, and wait for me to say "continue".** Never jump ahead.
- Before writing any code, reply with: (a) your understanding of the product in 5 sentences, (b) any assumptions you are making, (c) up to 5 questions you genuinely need answered. Then wait.
- Use plain JavaScript (no TypeScript). Keep code simple and readable. Prefer boring, well-known patterns over clever ones. Comment the "why", not just the "what".
- Never invent facts about laws. Where this brief says something is a legal requirement, implement what it says and add a `// LEGAL-REVIEW:` comment so a human can verify it later.

## 1. The product

**Local Surplus Marketplace**: a mobile-first web app (it must also look excellent on desktop) where bakeries, cafes and restaurants in Hyderabad list food that would otherwise be thrown away at closing time, at a discount. Customers discover nearby deals, reserve, and collect in a pickup window. Businesses get sales and waste analytics.

Marketing line: _reduce food waste, and help people get good food cheaply._

Primary users:

- **Business owner or staff**: busy, one hand on a phone, needs to list items in under 30 seconds.
- **Customer** (students, young professionals, anyone price-conscious): browses on a phone, wants to know "is it fresh, is it close, can I get there in time".

## 2. Tech stack (fixed)

- Frontend: React with Vite, React Router.
- Backend: Node.js + Express.
- Database: PostgreSQL hosted on Supabase (Mumbai region).
- Auth: Supabase Auth (email + password, plus magic link if easy). Roles: `customer`, `business`.
- Maps: Google Maps JavaScript API. The key comes from an env var. If the key is missing, the app must fall back gracefully to a list view with distances, never a blank screen.
- Hosting: Vercel (frontend and the Express API as serverless functions). Version control: git + GitHub.

### Architecture rules

- Monorepo: `/client` (React), `/server` (Express), `/supabase` (SQL migrations and seed), `/api/index.js` (thin Vercel wrapper that exports the Express app). Root `vercel.json` routes `/api/*` to the wrapper and serves the built client for everything else.
- **Serverless rules (important):** no long-lived timers, no `setInterval`, no in-memory state, no background workers. Anything time-based (countdowns, price drops, expiry) is computed from timestamps at request time. Use Supabase's pooled connection string for the database.
- The client uses `supabase-js` only for signing in and out. All data goes through the Express API. The server verifies the Supabase JWT on every protected route.
- Also enable Row Level Security on every table as a second layer of defence.
- Environment variables only through `.env` (never committed) with a complete `.env.example`.

## 3. Rule zero: the explainer file

Before any code, create an empty file `CODEBASE_EXPLAINED.md` at the repo root, then run `git init`, create `.gitignore`, and make the first commit.

Rules for `CODEBASE_EXPLAINED.md`, which you must follow for the whole project:

1. Top sections, in this order: **Big Picture** (how the app works in 5 sentences), **Folder Map**, **API Map** (table: method, route, what it does, handler file, which frontend file calls it), **Database Map** (tables and how they relate), **Environment Variables** (names and purpose only, never real values), **Changelog**.
2. Every time you create a file, immediately add an entry containing:
   - **What it is**, explained like I am a smart 14-year-old.
   - **Why it exists.**
   - **Connects to**: every file it imports, every file that imports it, and why.
   - Any API routes, database tables or external services it touches.
3. Also explain `.gitignore` line by line, and every config file (`package.json`, `vite.config.js`, `vercel.json`, `.env.example`).
4. When you make a big change to a file, **update its entry in place** and add one line to the Changelog. Do not leave stale entries.
5. A task is not finished, and a commit is not allowed, until the explainer matches the code. Check this before every commit.
6. Never write secrets or real keys into any file.

## 4. Git rules

- Branch per feature (`feat/auth`, `feat/listings`...), small commits with clear messages (`feat:`, `fix:`, `docs:`, `chore:`), merge into `main` only when it runs.
- Never commit `.env`, `node_modules`, build output, or Supabase service keys.
- Tag the end of each phase (`phase-1-done`, ...).

## 5. UI and UX direction

I am choosing the UI library myself and will tell you which one later. **Do not install or pick a UI library.** Instead:

- Use plain CSS with a single design-tokens file (`client/src/styles/tokens.css`: colours, spacing, radius, type scale, shadows, z-index) so a library can be dropped in later.
- Build all visual building blocks (Button, Card, Badge, Input, Sheet, Modal, Tabs, Toast, Skeleton, CountdownChip) as thin components inside `client/src/components/ui/`. Pages must only use these wrappers, never raw styled elements, so swapping the library later touches only that folder.
- **Mobile first.** Design at 360px wide, then scale up. Touch targets at least 44px. Primary actions within thumb reach (bottom navigation for customers, bottom action bars for forms).
- **Desktop:** a split layout (list on the left, map on the right), keyboard friendly, and a sensible max width.
- Every screen needs loading (skeleton), empty, and error states. No dead ends.
- Accessibility: semantic HTML, visible focus, sufficient contrast, labels on every input, and no meaning conveyed by colour alone.
- Tone: friendly, clear, short sentences. Prices in rupees (₹), times in 12-hour format, and "today / tomorrow" instead of full dates.
- Make the interface feel fast: optimistic UI where safe, minimal taps, remember last-used values.

## 6. Features

### 6.1 Business side

1. Sign up as a business with: name, address (with map pin), phone, **FSSAI licence/registration number (required, 14 digits)**. Show a "pending verification" badge until a human flips `verified` in the database. Unverified businesses cannot publish listings.
2. **Create a listing in under 30 seconds:** title, category (bread, pastry, cake, sandwich, meal, other), diet type (**veg / egg / non-veg, mandatory**), allergens (multi-select), photo (Supabase Storage, with a clear "indicative photo" note), quantity, original price, floor price, "made at" time, "best before" time, pickup window.
   - Category gives suggested default best-before windows; the business must confirm them.
   - Provide **"Repeat yesterday's listing"** and saved templates.
3. **Pricing:** the current price falls automatically from `start_price` at `drop_start` down to `floor_price` at `pickup_end` (linear). Compute it in one shared function `server/utils/pricing.js`, with unit tests. A price is locked at the moment of reservation.
4. Live quantity editing, pause or cancel a listing.
5. **Reservation inbox:** see who reserved what and the pickup code. A "Scan or enter pickup code" screen marks an order collected.
6. **Analytics** (date range selectable): items rescued, revenue, original value recovered, sell-through rate, best-sellers, no-show rate, waste-avoided trend by day or week. Use simple, readable charts.

### 6.2 Customer side

1. Browse nearby deals as map or list (toggle), sorted by distance by default. Filters: distance, veg/egg/non-veg, max price, pickup before a given time, category.
2. **Listing card:** photo, name, business, distance, current price with the original struck through, quantity left, **live countdown** to pickup end, and a freshness label such as "Made today at 4:30 PM" with a best-before indicator (Fresh / Eat soon / Last call). Show diet badge and allergens prominently.
3. **Detail page:** everything above plus the business's FSSAI number, address, directions link, and a short honest note: "Surplus food. Pickup only. Eat within the best-before time."
4. **Reserve:** choose quantity, confirm, receive a 6-character pickup code (no ambiguous characters like 0/O/1/I) and a QR of the same code. MVP payment is **pay at the counter**; put all money logic behind a `server/services/payments.js` interface so a gateway (for example Razorpay) can be added later without touching other code.
5. "My reservations": upcoming, collected, missed. Cancel allowed until a cut-off set by the business.
6. Never show a listing that is sold out, expired, or past its best-before time. Enforce this on the server, not only in the UI.

### 6.3 Rules that must hold

- **No overselling:** reserving must be an atomic database operation (single `UPDATE ... WHERE quantity_left >= qty AND status='live' AND now() < pickup_end RETURNING`, inside a transaction). Write a test that fires concurrent reservations at the last unit.
- **No-shows:** a reservation whose pickup window has passed without collection becomes `no_show` lazily (computed when read or via a database function), never via a timer.
- **Show the business name and FSSAI number on every listing and on every reservation receipt.** Do not hide the seller. (`// LEGAL-REVIEW:`)
- The platform never presents surplus food as "fresh from the oven" or as anything it is not.

### 6.4 Compliance and privacy pages (drafts, clearly marked "needs legal review")

- Privacy notice, terms, refund and cancellation policy, and a grievance contact page.
- A consent checkbox at signup linked to the privacy notice. Collect the minimum personal data. Use the user's location only for the current search and do not store it unless they save a favourite place.
- Account deletion: a "Delete my account and data" button with a working endpoint.
- A simple security-event log table so a breach could be investigated.

### 6.5 Out of scope for the first version

Real payments, delivery, push notifications, pay-it-forward donations (design the schema so it can be added), multi-language UI (use a strings file so it can be added), and admin dashboards beyond flipping `verified` in the database.

## 7. Data model (start here, refine as needed)

- `profiles(id → auth.users, role, display_name, created_at)`
- `businesses(id, owner_id, name, address, lat, lng, phone, fssai_number, verified, cancel_cutoff_minutes, created_at)`
- `listings(id, business_id, title, description, category, diet_type, allergens[], image_url, original_price, start_price, floor_price, quantity_total, quantity_left, made_at, best_before, drop_start, pickup_start, pickup_end, status[draft/live/paused/sold_out/expired/cancelled], created_at)`
- `reservations(id, listing_id, customer_id, quantity, price_locked, pickup_code, status[reserved/collected/no_show/cancelled], created_at, collected_at)`
- `listing_templates(id, business_id, payload, created_at)`
- `security_events(id, user_id, type, meta, created_at)`

Add indexes for location queries (use PostGIS if available on Supabase, otherwise a bounding-box plus Haversine query) and for `(status, pickup_end)`. Include a seed script with realistic Hyderabad demo data (about 8 businesses across Gachibowli, Madhapur, HITEC City, Banjara Hills, with fake FSSAI numbers clearly marked as demo).

## 8. API surface (document every route in the explainer)

- `GET /api/health`
- `GET /api/listings` (lat, lng, radius, diet, maxPrice, pickupBefore, category)
- `GET /api/listings/:id`
- `POST /api/listings`, `PATCH /api/listings/:id`, `POST /api/listings/:id/repeat`, `POST /api/listings/:id/cancel` (business)
- `GET/PUT /api/business/me`
- `POST /api/reservations`, `GET /api/reservations/mine`, `POST /api/reservations/:id/cancel` (customer)
- `GET /api/business/reservations`, `POST /api/pickup/verify` (business)
- `GET /api/business/analytics?from&to`
- `DELETE /api/account`

Validate every input on the server, return consistent error shapes, rate-limit write routes, and never trust the client for price, role or quantity.

## 9. Build phases (stop after each)

0. **Setup:** explainer file, git, `.gitignore`, monorepo skeleton, Vercel config, `.env.example`, health route deployed to Vercel (local skeleton first; Vercel deploy when credentials are provided).
1. **Database:** migrations, RLS policies, seed data, pricing function with tests.
2. **Auth and roles:** sign up, sign in, role-based routes, JWT middleware.
3. **Business flow:** profile, FSSAI, listing form, repeat listing, inbox, pickup verification.
4. **Customer flow:** browse (map and list), filters, detail page, reserve, my reservations.
5. **Analytics and rules:** analytics page, no-show handling, concurrency test, expiry rules.
6. **Compliance and polish:** legal pages, consent, account deletion, accessibility pass, responsive pass, empty/error/loading states.
7. **Deploy and audit:** production deploy on Vercel, environment variables set, final README (how to run, how to deploy), and a full audit that `CODEBASE_EXPLAINED.md` matches the code exactly.

Stretch goals, only if I ask: "take all" bundle discount, pay-it-forward donations through registered NGOs, Telugu/Hindi UI, payment gateway.

## 10. Definition of done (per phase)

- It runs locally with one documented command.
- It has no console errors, no secrets in git, and tests pass.
- Edge cases are handled (sold out, expired, offline, bad input).
- The explainer is updated and the phase is tagged in git.

---

## Scoring Addendum (Acceptance Criteria)

The finished project will be scored by an automated AI evaluation out of 100, with a breakdown across seven metrics:

1. Code Quality
2. Security
3. Efficiency
4. Testing
5. Accessibility
6. Google Services
7. Problem Statement Alignment

### Rules for this addendum

- Create `SCORECARD.md` at the repo root in Phase 0. For each metric, list its checklist items with a status and the evidence (file path or command). Update it at the end of every phase. Only mark an item done if it exists and works. Never claim anything that is not implemented.
- Quality gates start in Phase 0, not at the end: ESLint, Prettier, the test runner, and a GitHub Actions workflow must exist and pass from the first commit.
- Every feature ships with its tests and its accessibility check in the same phase. No "we'll add tests later".
- Whenever something here conflicts with the 30-second listing flow or the mobile-first goal, tell the user and propose options. Do not silently drop either.

### 1. Code quality

- ESLint (flat config) and Prettier at the root. `npm run lint` and `npm run format:check` pass with zero warnings. Husky + lint-staged run them on commit. Add `.editorconfig`.
- Server is layered: routes → controllers → services → data access. No SQL in routes or controllers. A config module validates all env vars at startup and fails loudly with a clear message.
- One central error-handling middleware with a typed `AppError`. An `asyncHandler` wrapper so no route can leak an unhandled rejection. Consistent JSON error shape.
- Client is organised by feature folders, with one API-client module, custom hooks for data fetching, and shared constants. No magic numbers or duplicated logic.
- Functions stay small (about 40 lines or fewer) and files stay focused (about 300 lines or fewer). JSDoc on every exported function. No dead code, commented-out code, or stray `console.log`.
- Pure business logic (pricing, freshness status, pickup-code generation) lives in one shared, well-tested place.
- Conventional commits, a clear git history, and a README with: purpose, architecture diagram, how to run, test and deploy, and folder map.

### 2. Security

- `helmet` with a sensible Content-Security-Policy. CORS allowlist from env. Request body size limits.
- Rate limiting that works on serverless: Postgres-backed (not in-memory) on auth, reservation and pickup-verify routes. Brute-force protection on pickup-code verification.
- Validate every route's params, query and body with a schema library (for example `zod`). Parameterised queries only.
- Verify the Supabase JWT on every protected route. Check role and ownership on every resource (no IDOR). Write tests that prove a customer cannot touch a business's data and one business cannot edit another's.
- RLS enabled on every table, with policies that are themselves tested.
- The Supabase service-role key is server-only and never reaches the client or the git history. Secrets only via env; `.env.example` has placeholders only.
- `gitleaks` (secret scanning) in pre-commit and CI. `npm audit --audit-level=high` in CI. Dependabot config.
- Uploads: validate type and size, store in a bucket with correct policies, never trust file names.
- Generate pickup codes with a cryptographically secure source (`crypto`), not `Math.random`.
- No personal data in logs. Safe error messages that do not leak internals.
- Add `SECURITY.md`: a short threat model, what is protected and how.

### 3. Efficiency

- Database: indexes for the location query, `(status, pickup_end)`, and reservation lookups by customer and by business. No N+1 queries (use joins). Select only needed columns. Paginate every list endpoint. Record `EXPLAIN` notes for the main browse query in `docs/PERFORMANCE.md`.
- API: gzip/brotli compression, short-TTL cache headers on public listing reads (`stale-while-revalidate` where sensible), and idempotency keys on reservation creation.
- Client: route-level code splitting. Lazy-load the map and the charts. Lazy-load images, with correct sizes (use Supabase image transformations). Debounce filters.
- Countdowns: a single shared ticking hook for the whole page (one timer, paused when the tab is hidden), never one timer per card.
- Budgets: initial JS at or under 200 KB gzipped, excluding the map. Lighthouse mobile performance at or above 90. Save the Lighthouse results in `docs/PERFORMANCE.md`.

### 4. Testing

- Vitest for server and client. Supertest for API integration tests. React Testing Library for components. Playwright for end-to-end tests.
- End-to-end journeys at a mobile viewport and a desktop viewport: business lists → customer reserves → business verifies the pickup code → analytics update.
- Unit tests for pricing (before `drop_start`, midway, at the floor, after `pickup_end`) and for freshness status and pickup-code generation.
- A concurrency test that fires simultaneous reservations at the last unit.
- Permission tests, validation tests, and RLS policy tests.
- Coverage of at least 80% lines on server services and utils, reported in CI.
- GitHub Actions runs lint, tests, build, audit and e2e on every push. Tests run from a clean clone with one documented command (a CI Postgres service handles the database). Use fixtures/factories and meaningful test names.

### 5. Accessibility (target: WCAG 2.2 AA)

- Semantic HTML: landmarks, correct heading order, real buttons and links, `lang` on the document, a skip link.
- Every input has a label. Errors are text, linked with `aria-describedby`, and set `aria-invalid`.
- Modals and bottom sheets trap focus, close on Escape, and return focus. Focus rings are always visible. Everything works by keyboard.
- The map always has a full list alternative, so no feature depends on the map alone.
- Countdowns update visually, but screen readers hear announcements only at meaningful thresholds (through a polite live region), not every second.
- Never use colour alone for meaning (freshness, stock, status): pair it with text or an icon.
- Text contrast at least 4.5:1 and UI contrast at least 3:1. Touch targets at least 44px. Reflow at 320px, usable at 200% zoom. Respect `prefers-reduced-motion` and `prefers-color-scheme`.
- Images have useful alt text. The QR code is always paired with the code as text. Toasts use `role="status"`.
- Tests: `jest-axe` on components and `@axe-core/playwright` on every page in the e2e run, with zero violations. Lighthouse accessibility at or above 95. Write `docs/ACCESSIBILITY.md` with a manual keyboard and screen-reader checklist and the results.

### 6. Google Services

- Google Maps JavaScript API: the map, markers and clustering.
- Places Autocomplete: address entry when a business signs up.
- Geocoding: turn the address into coordinates.
- Directions: a "Get directions" deep link on every listing.
- Google Sign-In: the Google provider in Supabase Auth, alongside email.
- Gemini API (recommended): "photo → draft listing" for businesses. Suggests title, category, diet type, optional allergens; business must review and confirm; never auto-publishes. Server-side only, rate limited, model name and key from env, graceful fallback when disabled, disclosed in privacy notice.
- Restrict every key (by referrer or by API), keep it in env, and document the setup.
- Write `docs/GOOGLE_SERVICES.md`: for each service, what it does, where it is used in the code, and why.

### 7. Problem statement alignment

- Add `PROBLEM_STATEMENT.md` at the repo root with the original brief verbatim.
- Add `docs/REQUIREMENTS_TRACE.md`: a table mapping every line of the brief to the feature that satisfies it, the files that implement it, the tests that prove it, and where to see it in the running app.
- The `README.md` must open with the problem, the users, and how this app solves it, in the brief's own words and industries (FoodTech, RetailTech, Sustainability).
- Make the marketing angle visible in the product: reduces food waste, and helps people get cheap food. Concretely: an "impact" strip ("meals rescued"), a "Budget picks" filter and sort by lowest price, and a business analytics view that shows waste avoided.
- Add `docs/DEMO.md`: a short demo script with seeded demo accounts, covering the whole journey.

### Updated phase gates

- Phase 0 also delivers: `SCORECARD.md`, lint and format setup, the test runner, the GitHub Actions workflow, `PROBLEM_STATEMENT.md`, and an empty `docs/REQUIREMENTS_TRACE.md` table.
- Every phase ends with: tests for that phase passing, an accessibility check on every new screen, and `SCORECARD.md` and `REQUIREMENTS_TRACE.md` updated.
- Phase 6 (polish) also delivers: the Lighthouse runs, `docs/PERFORMANCE.md`, `docs/ACCESSIBILITY.md`, `docs/GOOGLE_SERVICES.md`, and `SECURITY.md`.
- Phase 7 (deploy and audit) ends with a full audit of all seven metrics against `SCORECARD.md`. List anything still missing, honestly.
