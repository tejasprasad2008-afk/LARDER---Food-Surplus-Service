import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { apiRequest } from '../../services/apiClient.js';
import { useCountdownNow } from '../../hooks/useCountdownNow.js';
import { Badge } from '../../components/ui/Badge.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Card } from '../../components/ui/Card.jsx';
import { CountdownChip } from '../../components/ui/CountdownChip.jsx';
import { Input } from '../../components/ui/Input.jsx';
import { Skeleton } from '../../components/ui/Skeleton.jsx';
import { Toast } from '../../components/ui/Toast.jsx';

/**
 * Listing detail page with business FSSAI, honest surplus disclaimer, and atomic reservation.
 * @param {object} props
 * @param {object} props.auth
 */
export function ListingDetailPage({ auth }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const nowMs = useCountdownNow();
  const [listing, setListing] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    apiRequest(`/listings/${id}`)
      .then((data) => {
        if (active) setListing(data.listing);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Listing unavailable');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  const handleReserve = async (e) => {
    e.preventDefault();
    if (!auth.accessToken) {
      navigate('/auth');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const idempotencyKey = crypto.randomUUID();
      await apiRequest('/reservations', {
        method: 'POST',
        token: auth.accessToken,
        headers: { 'Idempotency-Key': idempotencyKey },
        body: JSON.stringify({ listingId: id, quantity: Number(quantity) }),
      });
      navigate('/reservations');
    } catch (err) {
      setError(err.message || 'Could not complete reservation');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <Skeleton height="280px" />;
  if (error && !listing) {
    return (
      <Card>
        <Toast tone="error">{error}</Toast>
        <Link to="/">Back to deals</Link>
      </Card>
    );
  }
  if (!listing) return null;

  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${listing.business_lat},${listing.business_lng}`;

  return (
    <section aria-labelledby="detail-heading">
      <p>
        <Link to="/">← Back to nearby deals</Link>
      </p>
      <Card>
        <h1 id="detail-heading">{listing.title}</h1>
        <p>
          <Badge>{listing.diet_type}</Badge>{' '}
          <Badge tone="success">{listing.freshness?.label}</Badge>
        </p>
        <p>{listing.made_at_label}</p>
        {listing.allergens?.length > 0 ? (
          <p>
            <strong>Allergens:</strong> {listing.allergens.join(', ')}
          </p>
        ) : null}
        <p>
          <strong style={{ fontSize: 'var(--text-2xl)' }}>₹{listing.current_price}</strong>{' '}
          <span style={{ textDecoration: 'line-through', color: 'var(--color-text-muted)' }}>
            ₹{listing.original_price}
          </span>{' '}
          · {listing.quantity_left} left
        </p>
        <CountdownChip pickupEnd={listing.pickup_end} nowMs={nowMs} itemLabel={listing.title} />

        <hr />
        {/* LEGAL-REVIEW: Display seller business name and 14-digit FSSAI number */}
        <p>
          <strong>Sold by:</strong> {listing.business_name}
        </p>
        <p>
          <strong>FSSAI Licence No:</strong> {listing.business_fssai}
        </p>
        <p>
          <strong>Pickup address:</strong> {listing.business_address} ·{' '}
          <a href={directionsUrl} target="_blank" rel="noreferrer">
            Get directions
          </a>
        </p>
        <p>
          <em>Surplus food. Pickup only. Eat within the best-before time.</em>
        </p>

        <Toast tone="error">{error}</Toast>

        <form onSubmit={handleReserve}>
          <Input
            label="Quantity"
            type="number"
            min={1}
            max={Math.min(10, listing.quantity_left)}
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            required
          />
          <Button type="submit" disabled={submitting}>
            {submitting ? 'Reserving...' : 'Reserve (Pay at counter)'}
          </Button>
        </form>
      </Card>
    </section>
  );
}
