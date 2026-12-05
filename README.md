# Local Surplus Marketplace

A mobile-first marketplace where local bakeries, cafés, and restaurants in Hyderabad sell surplus food at discounted prices before closing — **reducing food waste and helping people get good food cheaply.**

**Industries:** FoodTech · RetailTech · Sustainability

## Users & How It Works

- **Businesses (bakeries, cafés, restaurants):** List end-of-day surplus food in under 30 seconds, manage live quantities, verify customer pickup codes, and track sales and waste avoided.
- **Customers (students, young professionals, price-conscious diners):** Discover nearby deals on a map or distance-sorted list, filter by diet and budget, reserve for pay-at-counter pickup, and collect within the pickup window.

## Architecture

```
+-------------------+        HTTPS / JSON        +----------------------+
|  React + Vite     |  ----------------------->  |  Express API         |
|  (/client)        |                            |  (/server)           |
|  - Mobile-first   |  <-----------------------  |  - Vercel (/api)     |
|  - Supabase Auth  |                            |  - Layered:          |
+-------------------+                            |    routes->ctrl->    |
                                                 |    service->data     |
                                                 +----------+-----------+
                                                            |
                                                            v
                                                 +----------------------+
                                                 |  PostgreSQL          |
                                                 |  (Supabase / Local)  |
                                                 +----------------------+
```

## Folder Map

- `client/` — React + Vite frontend (feature folders, `src/components/ui/`, `src/styles/tokens.css`).
- `server/` — Node.js + Express backend (layered: `routes/`, `controllers/`, `services/`, `data/`, `utils/`, `middleware/`, `config/`).
- `api/` — Thin Vercel serverless wrapper (`api/index.js`) exporting the Express app.
- `supabase/` — Plain-SQL migrations, Row Level Security policies, and Hyderabad demo seed data.
- `docs/` — Traceability matrix, performance notes, accessibility checklist, Google services docs, demo script.

## Getting Started (Local)

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Set up environment variables:**
   ```bash
   cp .env.example .env
   ```
3. **Run in development (client + server):**
   ```bash
   npm run dev
   ```
   - Frontend: `http://localhost:5173`
   - API Health: `http://localhost:4000/api/health`

## Scripts

- `npm run dev` — Run client and server concurrently.
- `npm run build` — Build the client for production (`client/dist`).
- `npm run lint` — Run ESLint across the repo (zero warnings allowed).
- `npm run format:check` — Verify Prettier formatting.
- `npm test` — Run all Vitest server and client tests.
- `npm run test:coverage` — Run tests with coverage report.

## Deployment (Vercel)

`vercel.json` routes `/api/*` to `api/index.js` and serves the built React app from `client/dist` for all other routes.
