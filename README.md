![Larder — Hyderabad Surplus Food Marketplace](docs/screenshots/00-larder-banner.jpg)

# Larder — Hyderabad Surplus Food Marketplace

**Live App:** [https://foodapp-one-jet.vercel.app](https://foodapp-one-jet.vercel.app)  
**Repository:** [https://github.com/tejasprasad2008-afk/LARDER---Food-Surplus-Service](https://github.com/tejasprasad2008-afk/LARDER---Food-Surplus-Service)

A mobile-first web marketplace where local bakeries, cafés, and kitchens in Hyderabad sell freshly made surplus food at discounted prices before closing time — **reducing food waste and helping people get good food cheaply.**

**Industries:** FoodTech · RetailTech · Sustainability

---

## Watch the ad

<p align="center">
  <a href="https://foodapp-one-jet.vercel.app/video/larder-ad.mp4">
    <img src="docs/screenshots/larder-ad-preview.gif" alt="Larder ad: a chef cat in drag says to put the delivery app down" width="270" />
  </a>
  <br />
  <a href="https://foodapp-one-jet.vercel.app/video/larder-ad.mp4"><strong>▶ Watch with sound (32 s)</strong></a>
  · <a href="client/public/video/larder-ad.mp4">file in repo</a>
</p>

---

## Screenshots

<table>
  <tr>
    <td width="50%" valign="top">
      <strong>1. Scroll-Scrubbed 3D Food Hero &amp; Mascot</strong><br />
      <sub>Edge-to-edge 3D food hero with glass CTAs, transparent-to-white scroll header, and the 8-bit Larder chef cat.</sub><br /><br />
      <img src="docs/screenshots/01-landing-hero.jpg" alt="Larder landing page hero with 3D food animation and glass CTAs" width="100%" />
    </td>
    <td width="50%" valign="top">
      <strong>2. Signed-In Customer Home</strong><br />
      <sub>Area selector, category chips, closing-soon deals, nearby kitchens, and active pickup pass.</sub><br /><br />
      <img src="docs/screenshots/02-customer-home.jpg" alt="Customer home page with area selector, category chips, and closing-soon deals" width="100%" />
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <strong>3. Listing Detail &amp; FSSAI Disclosure</strong><br />
      <sub>Live countdown, allergens, dynamic price drop, 14-digit FSSAI number, and pay-at-counter reservation.</sub><br /><br />
      <img src="docs/screenshots/03-listing-detail.jpg" alt="Listing detail page showing FSSAI number, allergens, countdown, and price" width="100%" />
    </td>
    <td width="50%" valign="top">
      <strong>4. QR Pickup Code &amp; Reservations</strong><br />
      <sub>Unambiguous 6-character pickup code paired with a QR pass and one-tap cancellation.</sub><br /><br />
      <img src="docs/screenshots/04-reservation-qr.png" alt="My Reservations screen displaying a 6-character pickup code and QR pass" width="100%" />
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <strong>5. For Hyderabad Kitchens &amp; Contact</strong><br />
      <sub>Dedicated partner onboarding callout and direct Hyderabad support &amp; grievance channels.</sub><br /><br />
      <img src="docs/screenshots/05-kitchen-partner-contact.png" alt="Kitchen partner section and contact form" width="100%" />
    </td>
    <td width="50%" valign="top">
      <strong>6. Role-Based Auth &amp; Google Sign-In</strong><br />
      <sub>Customer and business sign-up with consent notice, magic link, and Google OAuth.</sub><br /><br />
      <img src="docs/screenshots/06-auth-signup.png" alt="Sign up form with customer or business role selector and Google Sign-In" width="100%" />
    </td>
  </tr>
</table>

---

## Users & How It Works

- **Customers (students, young professionals, price-conscious diners):** Browse nearby deals in Gachibowli, Madhapur, HITEC City, and Banjara Hills, filter by diet, category, and closing time, reserve without overselling for pay-at-counter pickup, and collect with a 6-character QR code.
- **Kitchens (bakeries, cafés, restaurants):** Verify with a 14-digit FSSAI registration number, publish surplus items in under 30 seconds (with category defaults, templates, and optional Gemini photo-to-draft), repeat yesterday's listing, verify customer pickup codes, and track revenue and waste avoided.

## Architecture

```
+---------------------+        HTTPS / JSON        +----------------------+
|  React + Vite       |  ----------------------->  |  Express API         |
|  (/client)          |                            |  (/server)           |
|  - Bricolage +      |  <-----------------------  |  - Vercel (/api)     |
|    Figtree + CSS    |                            |  - Layered:          |
|  - Supabase Auth    |                            |    routes->ctrl->    |
|  - 8-bit Cat Mascot |                            |    service->data     |
+---------------------+                            +----------+-----------+
                                                              |
                                                              v
                                                   +----------------------+
                                                   |  PostgreSQL          |
                                                   |  (Supabase / Local)  |
                                                   +----------------------+
```

## Folder Map

- `client/` — React + Vite frontend (`src/features/`, `src/components/ui/`, `src/hooks/`, `src/services/`, `public/images/`, `public/mascot/`, `public/video/`).
- `server/` — Node.js + Express API (`routes/`, `controllers/`, `services/`, `data/`, `utils/`, `middleware/`, `config/`, `db/`).
- `api/` — Thin Vercel serverless wrapper (`api/index.js`) exporting the Express app.
- `supabase/` — Plain-SQL migrations (`001_initial_schema.sql`, `002_rls_policies.sql`, `003_functions.sql`) and Hyderabad seed (`seed.sql`).
- `e2e/` — Playwright + `@axe-core/playwright` mobile and desktop accessibility tests.
- `docs/` — `screenshots/`, `REQUIREMENTS_TRACE.md`, `PERFORMANCE.md`, `ACCESSIBILITY.md`, `GOOGLE_SERVICES.md`, `DEMO.md`.

## Quick Start (Clone, Install & Run in One Command)

```bash
git clone https://github.com/tejasprasad2008-afk/LARDER---Food-Surplus-Service.git && cd LARDER---Food-Surplus-Service && npm run setup:run
```

- Frontend: `http://localhost:5173`
- API Health: `http://localhost:4000/api/health`

_(To enable database & auth features, add your `DATABASE_URL` and Supabase keys to `.env`, then run `npm run db:migrate && npm run db:seed`.)_

## Test & Quality Scripts

- `npm run lint` — Run ESLint (flat config + `jsx-a11y`, 0 warnings).
- `npm run format:check` — Verify Prettier formatting.
- `npm test` — Run all Vitest server & client unit/integration/axe tests.
- `npm run test:coverage` — Run Vitest with V8 line coverage report.
- `npm run test:e2e` — Run Playwright E2E + `@axe-core/playwright` checks.
- `npm run build` — Build production bundle in `client/dist/`.

## Deploy to Production (Vercel + Supabase)

1. **Database (Supabase Mumbai `ap-south-1`):**
   - Run `supabase/migrations/001_initial_schema.sql`, `002_rls_policies.sql`, and `003_functions.sql` (or `DATABASE_URL=<pooled-uri> npm run db:migrate && npm run db:seed`).
   - In **Supabase Auth → Providers**, enable Email/Password, Magic Link, and Google OAuth, and add your Vercel domain (`https://foodapp-one-jet.vercel.app`) to **URL Configuration → Redirect URLs**.
   - Create a public Storage bucket named `listing-photos`.
2. **Vercel:**
   - Import the GitHub repository (`vercel.json` builds `client/` and routes `/api/*` to `api/index.js`).
   - Set Environment Variables in Vercel Project Settings (`NODE_ENV=production`, `CORS_ORIGINS`, `DATABASE_URL`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, and optional Google keys).
   - Deploy from `main` (`vercel --prod` or GitHub auto-deploy).
