# Local Surplus Marketplace

A marketplace where local bakeries, cafés, and restaurants in Hyderabad sell surplus food at discounted prices before closing — **reducing food waste and helping people get good food cheaply.**

**Industries:** FoodTech · RetailTech · Sustainability

## Users & How It Works

- **Businesses (bakeries, cafés, restaurants):** Verify with a 14-digit FSSAI number, publish surplus items in under 30 seconds (with templates, category best-before defaults, and optional Gemini photo-to-draft), repeat yesterday's listing, verify 6-character customer pickup codes, and track sales and waste avoided.
- **Customers (students, young professionals, price-conscious diners):** Check their area (defaulting to Gachibowli), discover nearby deals on a distance-sorted list or map, filter by diet, category, and **Budget picks**, reserve atomically for pay-at-counter pickup, and collect with a QR code.

## Architecture

```
+-------------------+        HTTPS / JSON        +----------------------+
|  React + Vite     |  ----------------------->  |  Express API         |
|  (/client)        |                            |  (/server)           |
|  - Host Grotesk   |  <-----------------------  |  - Vercel (/api)     |
|  - Tailwind +     |                            |  - Layered:          |
|    Lucide Icons   |                            |    routes->ctrl->    |
|  - Supabase Auth  |                            |    service->data     |
+-------------------+                            +----------+-----------+
                                                            |
                                                            v
                                                 +----------------------+
                                                 |  PostgreSQL          |
                                                 |  (Supabase / Local)  |
                                                 +----------------------+
```

## Folder Map

- `client/` — React + Vite frontend (`src/features/`, `src/components/ui/`, `src/hooks/`, `src/services/`, `public/images/`).
- `server/` — Node.js + Express API (`routes/`, `controllers/`, `services/`, `data/`, `utils/`, `middleware/`, `config/`, `db/`).
- `api/` — Thin Vercel serverless wrapper (`api/index.js`) exporting the Express app.
- `supabase/` — Plain-SQL migrations (`001_initial_schema.sql`, `002_rls_policies.sql`, `003_functions.sql`) and Hyderabad demo seed (`seed.sql`).
- `e2e/` — Playwright + `@axe-core/playwright` mobile and desktop accessibility tests.
- `docs/` — `REQUIREMENTS_TRACE.md`, `PERFORMANCE.md`, `ACCESSIBILITY.md`, `GOOGLE_SERVICES.md`, `DEMO.md`.

## Quick Start (Clone, Install & Run in One Command)

```bash
git clone https://github.com/tejasprasad2008-afk/local-surplus-marketplace.git && cd local-surplus-marketplace && npm run setup:run
```

- Frontend: `http://localhost:5173`
- API Health: `http://localhost:4000/api/health`

_(To enable database & auth features, add your `DATABASE_URL` and Supabase keys to `.env`, then run `npm run db:migrate && npm run db:seed`.)_

## Run Locally (Step by Step)

1. **Install & configure:**
   ```bash
   npm install
   cp .env.example .env
   # Fill in DATABASE_URL and Supabase keys in .env
   npm run db:migrate && npm run db:seed
   ```
2. **Start client & API:**
   ```bash
   npm run dev
   ```
   - Frontend: `http://localhost:5173`
   - API Health: `http://localhost:4000/api/health`

## Test & Quality Scripts

- `npm run lint` — Run ESLint (flat config + `jsx-a11y`, 0 warnings).
- `npm run format:check` — Verify Prettier formatting.
- `npm test` — Run all Vitest server & client unit/integration/axe tests.
- `npm run test:coverage` — Run Vitest with V8 line coverage report.
- `npm run test:e2e` — Run Playwright E2E + `@axe-core/playwright` checks (requires `npx playwright install chromium`).
- `npm run build` — Build production bundle in `client/dist/`.

## Deploy to Production (Vercel + Supabase)

1. **Database (Supabase Mumbai `ap-south-1`):**
   - Run `supabase/migrations/001_initial_schema.sql`, `002_rls_policies.sql`, and `003_functions.sql` (or `DATABASE_URL=<pooled-uri> npm run db:migrate && npm run db:seed`).
   - In **Supabase Auth → Providers**, enable Email/Password, Magic Link, and Google OAuth, and add your Vercel domain to **URL Configuration → Redirect URLs**.
   - Create a public Storage bucket named `listing-photos` for indicative food photos.
2. **Vercel:**
   - Import the GitHub repository into Vercel (`vercel.json` automatically builds `client/` and routes `/api/*` to `api/index.js`).
   - Set these Environment Variables in Vercel Project Settings:
     - `NODE_ENV=production`
     - `CORS_ORIGINS=https://your-app.vercel.app`
     - `DATABASE_URL` (Supabase Transaction Pooler URI, port `6543`)
     - `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` (server-only)
     - `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`
     - Optional Google Services: `VITE_GOOGLE_MAPS_API_KEY`, `GOOGLE_GEOCODING_API_KEY`, `GEMINI_API_KEY`, `GEMINI_MODEL=gemini-3.8-flash`
   - Deploy from `main` (`vercel --prod` or GitHub auto-deploy).
