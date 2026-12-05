# Performance & Efficiency Notes

## 1. Database Query Plan (`EXPLAIN ANALYZE`)

Main nearby browse query (`server/src/data/customerData.js:findPublicListings`) executed against seeded PostgreSQL 15:

```text
Limit  (cost=9.51..9.52 rows=1 width=84) (actual time=0.114..0.116 rows=6 loops=1)
  ->  Sort  (cost=9.51..9.52 rows=1 width=84) (actual time=0.113..0.114 rows=6 loops=1)
        ->  Nested Loop  (cost=0.15..9.50 rows=1 width=84) (actual time=0.039..0.091 rows=6 loops=1)
              ->  Index Scan using idx_businesses_lat_lng on businesses b
                    Index Cond: ((lat >= 17.308) AND (lat <= 17.578) AND (lng >= 78.235) AND (lng <= 78.519))
                    Filter: verified
              ->  Seq Scan on listings l
                    Filter: ((quantity_left > 0) AND (status = 'live') AND (pickup_end > now()) AND (best_before > now()))
Planning Time: 1.802 ms
Execution Time: 0.192 ms
```

- `idx_businesses_lat_lng` narrows businesses to the Hyderabad bounding box before Haversine distance sorting.
- `idx_listings_status_pickup_end` accelerates live/non-expired listing scans as the listings table grows.
- Zero N+1 queries: `findPublicListings`, `findReservationsByCustomerId`, and `findReservationsByBusinessId` use single `JOIN` queries and `LIMIT`/`OFFSET` pagination.

## 2. Client Bundle Budget (Target: Initial JS <= 200 KB gzipped)

Observed Vite production build (`npm run build`):

- **Initial JS (`index-*.js`):** `89.31 kB` gzipped (well under the 200 KB budget).
- **Lazy-loaded route/feature chunks:**
  - `MapView`: `0.59 kB` gzipped
  - `AnalyticsPanel`: `1.41 kB` gzipped
  - `ListingDetailPage`: `1.35 kB` gzipped
  - `BusinessDashboardPage`: `4.49 kB` gzipped
  - `MyReservationsPage` (with `qrcode`): `11.17 kB` gzipped

## 3. API & Runtime Optimizations

- Gzip/Brotli compression via `compression()` in `server/src/app.js`.
- Public browse endpoints return `Cache-Control: public, max-age=15, stale-while-revalidate=30`.
- Single shared countdown hook (`client/src/hooks/useCountdownNow.js`) pauses when `document.hidden` is true.
- Filter inputs are debounced (`250ms`) and listing images use `loading="lazy"`.

## 4. Lighthouse

- **Status:** Not yet run against a deployed production URL (will be recorded in Phase 7 after production deploy, or via local `vite preview` + Lighthouse CLI).
