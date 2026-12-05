import { useCallback, useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { apiRequest } from '../../services/apiClient.js';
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
    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-4)' }}>
      {dataUrl ? (
        <img src={dataUrl} alt={`QR code for pickup code ${code}`} width={100} height={100} />
      ) : null}
      <div>
        <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-muted)' }}>
          Pickup code
        </div>
        <strong style={{ fontSize: 'var(--text-xl)', letterSpacing: '0.15em' }}>{code}</strong>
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
      setItems(data.reservations || []);
    } catch (err) {
      setError(err.message || 'Could not load reservations');
    } finally {
      setLoading(false);
    }
  }, [auth.accessToken]);

  useEffect(() => {
    loadMine();
  }, [loadMine]);

  if (!auth.user) {
    return (
      <Card>
        <h1>My Reservations</h1>
        <p>Please sign in to view your pickup codes and order history.</p>
      </Card>
    );
  }

  const handleCancel = async (id) => {
    setError('');
    setStatusMsg('');
    try {
      await apiRequest(`/reservations/${id}/cancel`, {
        method: 'POST',
        token: auth.accessToken,
      });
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
    <section aria-labelledby="res-heading">
      <h1 id="res-heading">My Reservations</h1>
      <div style={{ display: 'flex', gap: 'var(--space-2)', marginBottom: 'var(--space-4)' }}>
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
          <p>No reservations in this tab.</p>
        </Card>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
          {filtered.map((r) => (
            <Card key={r.id}>
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap' }}>
                <strong>{r.listing_title}</strong>
                <Badge tone={r.status === 'collected' ? 'success' : 'neutral'}>{r.status}</Badge>
              </div>
              <p>
                {r.business_name} · FSSAI: {r.business_fssai}
              </p>
              <p>
                Qty {r.quantity} · ₹{r.price_locked * r.quantity} (Pay at counter)
              </p>
              {r.status === 'reserved' ? (
                <>
                  <PickupQr code={r.pickup_code} />
                  <div style={{ marginTop: 'var(--space-3)' }}>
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
