# Demo Script — Local Surplus Marketplace (Hyderabad)

## 1. Prerequisites

```bash
npm install
cp .env.example .env   # Fill in DATABASE_URL & Supabase keys
npm run db:migrate
npm run db:seed
npm run dev
```

## 2. Seeded Hyderabad Demo Data (`supabase/seed.sql`)

- 8 verified demo bakeries, cafés, and kitchens across **Gachibowli**, **Madhapur**, **HITEC City**, and **Banjara Hills** (demo FSSAI numbers `99990000000001`–`99990000000008`).
- 8 live surplus food listings with staggered pickup windows and dynamic pricing.

## 3. End-to-End Walkthrough

1. **Customer Discovery (`/`):**
   - Open `http://localhost:5173/` on mobile (`390px`) or desktop (`1280px`).
   - Observe the `"meals rescued"` impact strip, **Budget picks (lowest price)** filter, diet/category filters, and Map/List toggle.
   - Open any listing card to see the business name, **14-digit FSSAI number**, **Get directions** link, honest surplus note, and live dynamic price.
2. **Sign Up / Sign In (`/auth`):**
   - Create a Customer or Business account (with required Privacy Notice consent checkbox) or sign in.
3. **Reserve & QR Pickup Code (`/listings/:id` → `/reservations`):**
   - Choose quantity and click **Reserve (Pay at counter)**.
   - View your 6-character pickup code (e.g. `ABC234`) alongside its QR code in **My Orders**.
4. **Business Dashboard (`/business`):**
   - Create/save a business profile (14-digit FSSAI), publish a listing in under 30 seconds, use **Repeat yesterday's listing**, verify a customer's 6-character pickup code in **Inbox & Pickup**, and view **Analytics**.
