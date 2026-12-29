import { useEffect, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { apiRequest } from '../../services/apiClient.js';
import { Card } from '../../components/ui/Card.jsx';
import { Skeleton } from '../../components/ui/Skeleton.jsx';
import { Toast } from '../../components/ui/Toast.jsx';
import { PickupDetails, PickupQr } from '../customer/PickupPass.jsx';

/** Pickup passes for the reservations just placed. */
export function ConfirmationPage({ auth }) {
  const [params] = useSearchParams();
  const { state } = useLocation();
  const ids = params.get('ids') || '';
  const [orders, setOrders] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const wanted = ids.split(',');
    apiRequest('/reservations/mine', { token: auth.accessToken })
      .then((data) => {
        if (active) setOrders((data.reservations || []).filter((r) => wanted.includes(r.id)));
      })
      .catch((err) => {
        if (active) setError(err.message || 'Could not load your pickup pass');
      });
    return () => {
      active = false;
    };
  }, [ids, auth.accessToken]);

  if (error) return <Toast tone="error">{error}</Toast>;
  if (!orders) return <Skeleton height="240px" />;

  return (
    <section className="mx-auto max-w-2xl space-y-5" aria-labelledby="confirm-heading">
      <div className="text-center">
        <CheckCircle2 className="mx-auto h-12 w-12 text-[#14532D]" aria-hidden="true" />
        <h1 id="confirm-heading" className="mb-1 text-3xl font-bold text-[#1C1917]">
          {orders.length ? 'Order confirmed' : 'Order not found'}
        </h1>
        {orders.length ? (
          <p className="m-0 text-base text-[#57534e]">
            Show each code at the counter and pay there.
          </p>
        ) : null}
      </div>

      {state?.partial ? (
        <Toast tone="error">Some items could not be reserved and are still in your bag.</Toast>
      ) : null}

      {orders.map((r) => (
        <Card key={r.id}>
          <h2 className="m-0 text-xl font-bold text-[#1C1917]">{r.listing_title}</h2>
          <p className="m-0 text-sm text-[#57534e]">
            {r.business_name} · Qty {r.quantity} · ₹{r.price_locked * r.quantity} at counter
          </p>
          <PickupQr code={r.pickup_code} />
          <PickupDetails reservation={r} />
        </Card>
      ))}

      <div className="flex flex-wrap justify-center gap-6 text-base font-semibold">
        <Link className="text-[#14532D] underline" to="/reservations">
          View my orders
        </Link>
        <Link className="text-[#14532D] underline" to="/browse">
          Keep browsing
        </Link>
      </div>
    </section>
  );
}
