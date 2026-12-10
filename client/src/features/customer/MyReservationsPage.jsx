import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import QRCode from 'qrcode';
import { apiRequest } from '../../services/apiClient.js';
import { cancelDevSeedReservation, getDevSeedReservations } from '../../data/devSeedListings.js';
import { Badge } from '../../components/ui/Badge.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Card } from '../../components/ui/Card.jsx';
import { Skeleton } from '../../components/ui/Skeleton.jsx';
import { Toast } from '../../components/ui/Toast.jsx';

/**
 * Renders a QR code paired with the 6-character text pickup code.
 * @param {object} props
 * @param {string} props.code
 */
function PickupQr({ code }) {
  const [dataUrl, setDataUrl] = useState('');

  useEffect(() => {
    QRCode.toDataURL(code, { width: 120, margin: 1 })
      .then(setDataUrl)
      .catch(() => setDataUrl(''));
  }, [code]);

  return (
    <div className="mt-3 flex items-center gap-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3">
      {dataUrl ? (
        <img
          src={dataUrl}
          alt={`QR code for pickup code ${code}`}
          width={96}
          height={96}
          className="rounded-lg bg-white p-1"
        />
      ) : null}
      <div>
        <div className="text-xs font-semibold text-emerald-900">Pickup code</div>
        <strong className="text-2xl font-extrabold tracking-widest text-emerald-950">{code}</strong>
      </div>
    </div>
  );
}

/**
 * Customer reservations list (Upcoming, Collected, Missed/Cancelled) with QR and cancel.
 * @param {object} props
 * @param {object} props.auth
 */
export function MyReservationsPage({ auth }) {
  const [tab, setTab] = useState('upcoming');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  const loadMine = useCallback(async () => {
    if (!auth.accessToken) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const data = await apiRequest('/reservations/mine', { token: auth.accessToken });
      setItems([...getDevSeedReservations(), ...(data.reservations || [])]);
    } catch (err) {
      const devRes = getDevSeedReservations();
      if (devRes.length > 0) {
        setItems(devRes);
      } else {
        setError(err.message || 'Could not load reservations');
      }
    } finally {
      setLoading(false);
    }
  }, [auth.accessToken]);

  useEffect(() => {
    loadMine();
  }, [loadMine]);

  if (!auth.user) {
    return (
      <Card className="mx-auto max-w-lg">
        <h1 className="text-2xl font-extrabold text-slate-900">My Reservations</h1>
        <p className="mt-2 text-slate-600">
          Please sign in to view your pickup codes and order history.
        </p>
        <Link
          className="mt-4 inline-flex min-h-11 items-center rounded-xl bg-emerald-700 px-4 font-bold text-white hover:bg-emerald-800"
          to="/auth"
        >
          Sign in
        </Link>
      </Card>
    );
  }

  const handleCancel = async (id) => {
    setError('');
    setStatusMsg('');
    try {
      if (id?.startsWith('dev-res-') && import.meta.env.DEV) {
        cancelDevSeedReservation(id);
      } else {
        await apiRequest(`/reservations/${id}/cancel`, {
          method: 'POST',
          token: auth.accessToken,
        });
      }
      setItems((prev) => prev.map((r) => (r.id === id ? { ...r, status: 'cancelled' } : r)));
      setStatusMsg('Reservation cancelled.');
    } catch (err) {
      setError(err.message);
    }
  };

  const filtered = items.filter((r) => {
    if (tab === 'upcoming') return r.status === 'reserved';
    if (tab === 'collected') return r.status === 'collected';
    return r.status === 'no_show' || r.status === 'cancelled';
  });

  return (
    <section aria-labelledby="res-heading" className="space-y-5">
      <h1 id="res-heading" className="text-2xl font-extrabold text-slate-900">
        My Reservations
      </h1>
      <div className="flex flex-wrap gap-2">
        <Button
          variant={tab === 'upcoming' ? 'primary' : 'secondary'}
          onClick={() => setTab('upcoming')}
        >
          Upcoming
        </Button>
        <Button
          variant={tab === 'collected' ? 'primary' : 'secondary'}
          onClick={() => setTab('collected')}
        >
          Collected
        </Button>
        <Button
          variant={tab === 'missed' ? 'primary' : 'secondary'}
          onClick={() => setTab('missed')}
        >
          Missed / Cancelled
        </Button>
      </div>

      <Toast tone="error">{error}</Toast>
      <Toast tone="success">{statusMsg}</Toast>

      {loading ? <Skeleton height="160px" /> : null}
      {!loading && filtered.length === 0 ? (
        <Card>
          <p className="text-slate-600">No reservations in this tab.</p>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((r) => (
            <Card key={r.id}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <strong className="text-lg text-slate-900">{r.listing_title}</strong>
                <Badge tone={r.status === 'collected' ? 'success' : 'neutral'}>{r.status}</Badge>
              </div>
              <p className="mt-1 text-sm text-slate-600">
                {r.business_name} · FSSAI: {r.business_fssai}
              </p>
              <p className="mt-1 text-sm font-semibold text-slate-800">
                Qty {r.quantity} · ₹{r.price_locked * r.quantity} (Pay at counter)
              </p>
              {r.status === 'reserved' ? (
                <>
                  <PickupQr code={r.pickup_code} />
                  <div className="mt-4">
                    <Button variant="secondary" onClick={() => handleCancel(r.id)}>
                      Cancel reservation
                    </Button>
                  </div>
                </>
              ) : null}
            </Card>
          ))}
        </div>
      )}
    </section>
  );
}
