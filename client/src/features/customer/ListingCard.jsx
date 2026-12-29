import { Link } from 'react-router-dom';
import { AlertTriangle, MapPin, Navigation } from 'lucide-react';
import { Badge } from '../../components/ui/Badge.jsx';
import { Card } from '../../components/ui/Card.jsx';
import { CountdownChip } from '../../components/ui/CountdownChip.jsx';
import { setCartQuantity, useCart } from '../cart/cartStore.js';

const DIET_LABELS = {
  veg: 'Veg',
  egg: 'Contains Egg',
  'non-veg': 'Non-Veg',
};

/**
 * Customer deal card showing photo, kitchen, area, dynamic price,
 * discount, freshness, diet, allergens, quantity left, and countdown.
 * @param {object} props
 * @param {object} props.listing
 * @param {number} props.nowMs
 */
export function ListingCard({ listing, nowMs }) {
  const inBag = useCart().find((i) => i.listingId === listing.id)?.quantity || 0;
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
    <Card className="flex flex-col overflow-hidden p-0">
      <article className="flex flex-1 flex-col" aria-label={listing.title}>
        {listing.image_url ? (
          <div className="aspect-[16/10] w-full overflow-hidden bg-[#F3F6F1]">
            <img
              className="h-full w-full object-cover"
              src={listing.image_url}
              alt={`${listing.title} from ${listing.business_name}`}
              width={400}
              height={250}
              loading="lazy"
            />
          </div>
        ) : null}

        <div className="flex flex-1 flex-col justify-between gap-4 p-5">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-2">
                <Badge tone="neutral">{DIET_LABELS[listing.diet_type] || listing.diet_type}</Badge>
                <Badge tone={freshnessTone}>{listing.freshness?.label || 'Fresh'}</Badge>
              </div>
              {discountPct > 0 ? <Badge tone="success">{discountPct}% off</Badge> : null}
            </div>

            <h3 className="m-0 text-xl font-bold text-[#1C1917]">
              <Link
                className="text-[#1C1917] no-underline hover:text-[#14532D] hover:underline"
                to={`/listings/${listing.id}`}
              >
                {listing.title}
              </Link>
            </h3>

            <p className="m-0 flex items-start gap-1.5 text-sm text-[#57534e]">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#14532D]" aria-hidden="true" />
              <span>
                <strong className="text-[#1C1917]">{listing.business_name}</strong>
                {listing.business_area ? ` · ${listing.business_area}` : ''}
                {listing.distance_km !== undefined ? ` · ${listing.distance_km} km` : ''}
              </span>
            </p>

            {listing.made_at_label ? (
              <p className="m-0 text-sm font-medium text-[#57534e]">{listing.made_at_label}</p>
            ) : null}

            {listing.allergens?.length > 0 ? (
              <p className="m-0 flex items-center gap-1.5 rounded-xl bg-[#fef5e4] px-3 py-2 text-sm font-medium text-[#7c4d03]">
                <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                Allergens: {listing.allergens.join(', ')}
              </p>
            ) : null}
          </div>

          <div className="space-y-3 border-t border-[#dce3d8] pt-4">
            <div className="flex items-baseline justify-between">
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-bold text-[#14532D]">₹{listing.current_price}</span>
                <span className="text-base text-[#57534e] line-through">
                  ₹{listing.original_price}
                </span>
              </div>
              <span className="text-sm font-semibold text-[#1C1917]">
                {listing.quantity_left} left
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <CountdownChip
                pickupEnd={listing.pickup_end}
                nowMs={nowMs}
                itemLabel={listing.title}
              />
              <a
                className="inline-flex min-h-[48px] items-center gap-1.5 text-sm font-semibold text-[#14532D] hover:underline"
                href={directionsUrl}
                target="_blank"
                rel="noreferrer"
              >
                <Navigation className="h-4 w-4" aria-hidden="true" />
                Get directions
              </a>
            </div>

            <button
              type="button"
              className="inline-flex min-h-[48px] w-full items-center justify-center rounded-full bg-[#F2A10B] px-4 font-semibold text-[#1C1917] hover:bg-[#d98e07] disabled:cursor-not-allowed disabled:opacity-55"
              onClick={() => setCartQuantity(listing.id, inBag + 1)}
              disabled={inBag >= Math.min(10, listing.quantity_left)}
            >
              {inBag > 0 ? `In bag (${inBag}) · add one more` : 'Add to bag'}
            </button>
          </div>
        </div>
      </article>
    </Card>
  );
}
