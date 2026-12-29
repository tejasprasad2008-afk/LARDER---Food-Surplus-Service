import { useRef, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { apiRequest } from '../../services/apiClient.js';
import { Button } from '../../components/ui/Button.jsx';
import { Card } from '../../components/ui/Card.jsx';
import { Skeleton } from '../../components/ui/Skeleton.jsx';
import { Toast } from '../../components/ui/Toast.jsx';
import { removeFromCart, useCart } from './cartStore.js';
import { useCartLines } from './useCartLines.js';

const timeText = (iso) =>
  new Date(iso).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });

/** Order review. Each bag line becomes one reservation; payment is at the counter. */
export function CheckoutPage({ auth }) {
  const navigate = useNavigate();
  const items = useCart();
  const { available, loading, total } = useCartLines();
  const [accepted, setAccepted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const keys = useRef({});

  if (items.length === 0 && !submitting) return <Navigate to="/cart" replace />;
  if (loading && !submitting) return <Skeleton height="240px" />;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    const placed = [];
    const placedLines = [];
    try {
      for (const line of available) {
        // Reused on retry so a dropped response never books twice.
        const keyId = `${line.listingId}:${line.quantity}`;
        keys.current[keyId] ||= crypto.randomUUID();
        const data = await apiRequest('/reservations', {
          method: 'POST',
          token: auth.accessToken,
          headers: { 'Idempotency-Key': keys.current[keyId] },
          body: JSON.stringify({ listingId: line.listingId, quantity: line.quantity }),
        });
        placed.push(data.reservation.id);
        placedLines.push(line.listingId);
      }
    } catch (err) {
      setError(err.message || 'Could not complete reservation');
    }
    if (placed.length > 0) {
      navigate(`/confirmation?ids=${placed.join(',')}`, {
        state: { partial: placed.length < available.length },
      });
      placedLines.forEach(removeFromCart);
    } else {
      setSubmitting(false);
    }
  };

  return (
    <section className="mx-auto max-w-2xl space-y-5" aria-labelledby="checkout-heading">
      <h1 id="checkout-heading" className="m-0 text-3xl font-bold text-[#1C1917]">
        Checkout
      </h1>

      <Card className="space-y-4">
        {available.map(({ listingId, listing, quantity }) => (
          <div key={listingId} className="flex justify-between gap-4">
            <div>
              <p className="m-0 font-bold text-[#1C1917]">
                {quantity} × {listing.title}
              </p>
              <p className="m-0 text-sm text-[#57534e]">
                {listing.business_name} · collect by {timeText(listing.pickup_end)} · FSSAI{' '}
                {listing.business_fssai}
              </p>
            </div>
            <strong className="shrink-0">₹{listing.current_price * quantity}</strong>
          </div>
        ))}
        <p className="m-0 flex justify-between border-t border-[#dce3d8] pt-4 text-xl font-bold">
          <span>Total, paid at counter</span>
          <span>₹{total}</span>
        </p>
      </Card>

      <Card>
        <form onSubmit={handleSubmit} className="space-y-4">
          <p className="m-0 text-base text-[#57534e]">
            Booking as{' '}
            <strong className="text-[#1C1917]">
              {auth.profile?.display_name || auth.user?.email}
            </strong>
            . Each item gets its own pickup code.
          </p>
          <label className="flex items-start gap-3 text-base text-[#1C1917]">
            <input
              type="checkbox"
              className="mt-1 h-5 w-5"
              checked={accepted}
              onChange={(e) => setAccepted(e.target.checked)}
              required
            />
            <span>
              I understand this is surplus food, pickup only, to be eaten within the best-before
              time.{' '}
              <Link className="font-semibold text-[#14532D] underline" to="/legal/refunds">
                Cancellation policy
              </Link>
            </span>
          </label>
          <Toast tone="error">{error}</Toast>
          <Button type="submit" className="w-full" disabled={submitting || available.length === 0}>
            {submitting ? 'Placing order...' : `Place order · Pay ₹${total} at counter`}
          </Button>
        </form>
      </Card>
    </section>
  );
}
