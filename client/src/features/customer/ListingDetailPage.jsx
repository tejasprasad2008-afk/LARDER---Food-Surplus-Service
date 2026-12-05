import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, MapPin, Navigation, ShieldCheck } from 'lucide-react';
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
        <Link className="font-bold text-emerald-800 underline" to="/browse">
          Back to deals
        </Link>
      </Card>
    );
  }
  if (!listing) return null;

  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${listing.business_lat},${listing.business_lng}`;

  return (
    <section className="mx-auto max-w-2xl space-y-4" aria-labelledby="detail-heading">
      <Link
        className="inline-flex min-h-10 items-center gap-1.5 text-sm font-bold text-emerald-800 hover:underline"
        to="/browse"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to nearby deals
      </Link>

      <Card className="space-y-4">
        <div className="flex flex-wrap gap-2">
          <Badge>{listing.diet_type}</Badge>
          <Badge tone="success">{listing.freshness?.label}</Badge>
        </div>

        <h1 id="detail-heading" className="text-2xl font-extrabold text-slate-900">
          {listing.title}
        </h1>
        <p className="text-sm text-slate-600">{listing.made_at_label}</p>

        {listing.allergens?.length > 0 ? (
          <p className="rounded-xl bg-amber-50 px-3 py-2 text-sm font-semibold text-amber-950">
            <strong>Allergens:</strong> {listing.allergens.join(', ')}
          </p>
        ) : null}

        <div className="flex flex-wrap items-baseline justify-between gap-3 border-y border-slate-200 py-3">
          <div>
            <span className="text-3xl font-extrabold text-emerald-700">
              ₹{listing.current_price}
            </span>{' '}
            <span className="ml-2 text-base text-slate-500 line-through">
              ₹{listing.original_price}
            </span>
          </div>
          <span className="text-sm font-bold text-slate-700">{listing.quantity_left} left</span>
        </div>

        <CountdownChip pickupEnd={listing.pickup_end} nowMs={nowMs} itemLabel={listing.title} />

        {/* LEGAL-REVIEW: Display seller business name and 14-digit FSSAI number */}
        <div className="space-y-2 rounded-xl bg-slate-50 p-4 text-sm text-slate-800">
          <p className="m-0 flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-700" aria-hidden="true" />
            <strong>Sold by:</strong> {listing.business_name}
          </p>
          <p className="m-0">
            <strong>FSSAI Licence No:</strong> {listing.business_fssai}
          </p>
          <p className="m-0 flex flex-wrap items-center gap-2">
            <MapPin className="h-4 w-4 text-emerald-700" aria-hidden="true" />
            <span>{listing.business_address}</span>
            <a
              className="inline-flex items-center gap-1 font-bold text-emerald-800 underline"
              href={directionsUrl}
              target="_blank"
              rel="noreferrer"
            >
              <Navigation className="h-3.5 w-3.5" aria-hidden="true" />
              Get directions
            </a>
          </p>
          <p className="m-0 pt-1 text-xs italic text-slate-600">
            Surplus food. Pickup only. Eat within the best-before time.
          </p>
        </div>

        <Toast tone="error">{error}</Toast>

        <form onSubmit={handleReserve} className="space-y-3">
          <Input
            label="Quantity"
            type="number"
            min={1}
            max={Math.min(10, listing.quantity_left)}
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            required
          />
          <Button type="submit" className="w-full" disabled={submitting}>
            {submitting ? 'Reserving...' : 'Reserve (Pay at counter)'}
          </Button>
        </form>
      </Card>
    </section>
  );
}
