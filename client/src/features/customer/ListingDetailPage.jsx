import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, MapPin, Navigation, ShieldCheck } from 'lucide-react';
import { apiRequest } from '../../services/apiClient.js';
import { getDevSeedListingById, reserveDevSeedListing } from '../../data/devSeedListings.js';
import { useCountdownNow } from '../../hooks/useCountdownNow.js';
import { Badge } from '../../components/ui/Badge.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Card } from '../../components/ui/Card.jsx';
import { CountdownChip } from '../../components/ui/CountdownChip.jsx';
import { Input } from '../../components/ui/Input.jsx';
import { Skeleton } from '../../components/ui/Skeleton.jsx';
import { Toast } from '../../components/ui/Toast.jsx';

/**
 * Listing detail page with photo, business FSSAI, honest surplus disclaimer,
 * and atomic reservation (plus dev-seed simulation in local development).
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
    setError('');

    const devItem = getDevSeedListingById(id);
    if (devItem) {
      setListing(devItem);
      setLoading(false);
      return () => {
        active = false;
      };
    }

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
      if (id?.startsWith('dev-seed-') && import.meta.env.DEV) {
        reserveDevSeedListing(id, Number(quantity));
        navigate('/reservations');
        return;
      }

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

  if (loading) return <Skeleton height="340px" />;
  if (error && !listing) {
    return (
      <Card className="mx-auto max-w-xl">
        <Toast tone="error">{error}</Toast>
        <Link className="text-base font-semibold text-[#14532D] underline" to="/browse">
          Back to deals
        </Link>
      </Card>
    );
  }
  if (!listing) return null;

  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${listing.business_lat},${listing.business_lng}`;
  const totalPayable = listing.current_price * Math.max(1, Number(quantity) || 1);

  return (
    <section className="mx-auto max-w-3xl space-y-6" aria-labelledby="detail-heading">
      <Link
        className="inline-flex min-h-[48px] items-center gap-2 text-base font-semibold text-[#14532D] no-underline hover:underline"
        to="/browse"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to nearby deals
      </Link>

      <Card className="overflow-hidden p-0">
        {listing.image_url ? (
          <div className="aspect-[16/9] w-full overflow-hidden bg-[#F3F6F1]">
            <img
              src={listing.image_url}
              alt={`${listing.title} from ${listing.business_name}`}
              className="h-full w-full object-cover"
            />
          </div>
        ) : null}

        <div className="space-y-6 p-6 md:p-8">
          <div className="flex flex-wrap gap-2">
            <Badge tone="neutral">{listing.diet_type}</Badge>
            <Badge tone={listing.freshness?.code === 'last_call' ? 'danger' : 'success'}>
              {listing.freshness?.label || 'Fresh'}
            </Badge>
          </div>

          <div className="space-y-2">
            <h1 id="detail-heading" className="m-0 text-3xl font-bold text-[#1C1917] md:text-4xl">
              {listing.title}
            </h1>
            {listing.description ? (
              <p className="m-0 text-base text-[#57534e]">{listing.description}</p>
            ) : null}
            <p className="m-0 text-sm font-medium text-[#57534e]">{listing.made_at_label}</p>
          </div>

          {listing.allergens?.length > 0 ? (
            <p className="m-0 rounded-xl bg-[#fef5e4] px-4 py-3 text-sm font-semibold text-[#7c4d03]">
              <strong>Allergens:</strong> {listing.allergens.join(', ')}
            </p>
          ) : null}

          <div className="flex flex-wrap items-baseline justify-between gap-4 border-y border-[#dce3d8] py-4">
            <div className="flex items-baseline gap-3">
              <span className="text-4xl font-bold text-[#14532D]">₹{listing.current_price}</span>
              <span className="text-lg text-[#57534e] line-through">₹{listing.original_price}</span>
            </div>
            <span className="text-base font-bold text-[#1C1917]">{listing.quantity_left} left</span>
          </div>

          <CountdownChip pickupEnd={listing.pickup_end} nowMs={nowMs} itemLabel={listing.title} />

          {/* LEGAL-REVIEW: Display seller business name and 14-digit FSSAI number */}
          <div className="space-y-2.5 rounded-2xl bg-[#F3F6F1] p-5 text-base text-[#1C1917]">
            <p className="m-0 flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 shrink-0 text-[#14532D]" aria-hidden="true" />
              <span>
                <strong>Sold by:</strong> {listing.business_name}
              </span>
            </p>
            <p className="m-0 text-sm text-[#57534e]">
              <strong>FSSAI Licence No:</strong> {listing.business_fssai || listing.fssai_number}
            </p>
            <p className="m-0 flex flex-wrap items-center gap-2 text-sm text-[#57534e]">
              <MapPin className="h-4 w-4 shrink-0 text-[#14532D]" aria-hidden="true" />
              <span>{listing.business_address}</span>
              <a
                className="inline-flex items-center gap-1 font-semibold text-[#14532D] underline"
                href={directionsUrl}
                target="_blank"
                rel="noreferrer"
              >
                <Navigation className="h-4 w-4" aria-hidden="true" />
                Get directions
              </a>
            </p>
            <p className="m-0 pt-1 text-sm text-[#57534e]">
              Surplus food. Pickup only. Eat within the best-before time.
            </p>
          </div>

          <Toast tone="error">{error}</Toast>

          <form onSubmit={handleReserve} className="space-y-4">
            <Input
              label="Quantity"
              type="number"
              min={1}
              max={Math.max(1, listing.quantity_left)}
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              required
            />
            <Button
              type="submit"
              className="w-full"
              disabled={submitting || listing.quantity_left < 1}
            >
              {listing.quantity_left < 1
                ? 'Sold out'
                : submitting
                  ? 'Reserving...'
                  : `Reserve · Pay ₹${totalPayable} at counter`}
            </Button>
          </form>
        </div>
      </Card>
    </section>
  );
}
