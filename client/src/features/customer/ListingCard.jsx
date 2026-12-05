import { Link } from 'react-router-dom';
import { Badge } from '../../components/ui/Badge.jsx';
import { Card } from '../../components/ui/Card.jsx';
import { CountdownChip } from '../../components/ui/CountdownChip.jsx';
import './ListingCard.css';

const DIET_LABELS = {
  veg: '🟢 Veg',
  egg: '🟡 Egg',
  'non-veg': '🔴 Non-Veg',
};

/**
 * Customer deal card showing dynamic price, freshness, diet, allergens, and countdown.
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

  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${listing.business_lat},${listing.business_lng}`;

  return (
    <Card>
      <article className="listing-card-grid" aria-label={listing.title}>
        {listing.image_url ? (
          <img
            className="listing-img"
            src={listing.image_url}
            alt={`${listing.title} (indicative photo)`}
            loading="lazy"
          />
        ) : null}

        <div className="listing-row">
          <Badge tone="neutral">{DIET_LABELS[listing.diet_type] || listing.diet_type}</Badge>
          <Badge tone={freshnessTone}>{listing.freshness?.label || 'Fresh'}</Badge>
        </div>

        <h2 style={{ margin: 0, fontSize: 'var(--text-lg)' }}>
          <Link to={`/listings/${listing.id}`}>{listing.title}</Link>
        </h2>

        <p className="listing-meta">
          <strong>{listing.business_name}</strong>
          {listing.distance_km !== undefined ? ` · ${listing.distance_km} km away` : ''}
        </p>

        <p className="listing-meta">{listing.made_at_label}</p>

        {listing.allergens?.length > 0 ? (
          <p className="listing-allergens">Allergens: {listing.allergens.join(', ')}</p>
        ) : null}

        <div className="listing-row">
          <div>
            <span className="listing-price-now">₹{listing.current_price}</span>
            <span className="listing-price-orig">₹{listing.original_price}</span>
          </div>
          <span>{listing.quantity_left} left</span>
        </div>

        <div className="listing-row">
          <CountdownChip pickupEnd={listing.pickup_end} nowMs={nowMs} itemLabel={listing.title} />
          <a href={directionsUrl} target="_blank" rel="noreferrer">
            Get directions
          </a>
        </div>
      </article>
    </Card>
  );
}
