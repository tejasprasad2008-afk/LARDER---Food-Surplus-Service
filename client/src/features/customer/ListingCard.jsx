import { Link } from 'react-router-dom';
import { AlertTriangle, MapPin, Navigation } from 'lucide-react';
import { Badge } from '../../components/ui/Badge.jsx';
import { Card } from '../../components/ui/Card.jsx';
import { CountdownChip } from '../../components/ui/CountdownChip.jsx';

const DIET_LABELS = {
  veg: '🟢 Veg',
  egg: '🟡 Egg',
  'non-veg': '🔴 Non-Veg',
};

/**
 * Customer deal card showing dynamic price, discount, freshness, diet, allergens, and countdown.
 * @param {object} props
 * @param {object} props.listing
 * @param {number} props.nowMs
 */
export function ListingCard({ listing, nowMs }) {
  const freshnessTone =
    listing.freshness?.code === 'last_call'
      ? 'danger'
      : listing.freshness?.code === 'eat_soon'
        ? 'warning'
        : 'success';

  const discountPct =
    listing.original_price > 0
      ? Math.round(
          ((listing.original_price - listing.current_price) / listing.original_price) * 100
        )
      : 0;

  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${listing.business_lat},${listing.business_lng}`;

  return (
    <Card className="overflow-hidden p-0">
      <article className="flex flex-col" aria-label={listing.title}>
        {listing.image_url ? (
          <img
            className="h-44 w-full bg-slate-100 object-cover"
            src={listing.image_url}
            alt={`${listing.title} (indicative photo)`}
            loading="lazy"
          />
        ) : null}

        <div className="flex flex-col gap-3 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-2">
              <Badge tone="neutral">{DIET_LABELS[listing.diet_type] || listing.diet_type}</Badge>
              <Badge tone={freshnessTone}>{listing.freshness?.label || 'Fresh'}</Badge>
            </div>
            {discountPct > 0 ? <Badge tone="success">{discountPct}% OFF</Badge> : null}
          </div>

          <h2 className="m-0 text-lg font-extrabold text-slate-900">
            <Link className="hover:text-emerald-700 hover:underline" to={`/listings/${listing.id}`}>
              {listing.title}
            </Link>
          </h2>

          <p className="m-0 flex items-center gap-1.5 text-sm text-slate-600">
            <MapPin className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
            <strong className="text-slate-800">{listing.business_name}</strong>
            {listing.distance_km !== undefined ? ` · ${listing.distance_km} km away` : ''}
          </p>

          <p className="m-0 text-xs font-medium text-slate-500">{listing.made_at_label}</p>

          {listing.allergens?.length > 0 ? (
            <p className="m-0 flex items-center gap-1.5 rounded-lg bg-amber-50 px-2.5 py-1.5 text-xs font-semibold text-amber-900">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Allergens: {listing.allergens.join(', ')}
            </p>
          ) : null}

          <div className="flex items-baseline justify-between border-t border-slate-100 pt-3">
            <div>
              <span className="text-2xl font-extrabold text-emerald-700">
                ₹{listing.current_price}
              </span>
              <span className="ml-2 text-sm text-slate-500 line-through">
                ₹{listing.original_price}
              </span>
            </div>
            <span className="text-sm font-bold text-slate-700">{listing.quantity_left} left</span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <CountdownChip pickupEnd={listing.pickup_end} nowMs={nowMs} itemLabel={listing.title} />
            <a
              className="inline-flex min-h-10 items-center gap-1 text-sm font-bold text-emerald-800 hover:underline"
              href={directionsUrl}
              target="_blank"
              rel="noreferrer"
            >
              <Navigation className="h-3.5 w-3.5" aria-hidden="true" />
              Get directions
            </a>
          </div>
        </div>
      </article>
    </Card>
  );
}
