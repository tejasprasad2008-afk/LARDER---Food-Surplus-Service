import { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../../services/apiClient.js';
import { Badge } from '../../components/ui/Badge.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Card } from '../../components/ui/Card.jsx';
import { Input } from '../../components/ui/Input.jsx';
import { Skeleton } from '../../components/ui/Skeleton.jsx';
import { Toast } from '../../components/ui/Toast.jsx';
import { BusinessProfileForm } from './BusinessProfileForm.jsx';
import { QuickListingForm } from './QuickListingForm.jsx';
import './BusinessDashboard.css';

const AnalyticsPanel = lazy(() => import('./AnalyticsPanel.jsx'));

/**
 * Mobile-first Business Dashboard: listings, <30s creation, inbox/pickup verification, profile.
 * @param {object} props
 * @param {object} props.auth
 */
export function BusinessDashboardPage({ auth }) {
  const [tab, setTab] = useState('listings');
  const [business, setBusiness] = useState(null);
  const [listings, setListings] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [pickupCode, setPickupCode] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');

  const loadDashboard = useCallback(async () => {
    if (!auth.accessToken) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [meRes, listRes] = await Promise.all([
        apiRequest('/business/me', { token: auth.accessToken }),
        apiRequest('/business/listings', { token: auth.accessToken }),
      ]);
      setBusiness(meRes.business || null);
      setListings(listRes.listings || []);
      if (meRes.business) {
        const [tplRes, resRes] = await Promise.all([
          apiRequest('/business/templates', { token: auth.accessToken }),
          apiRequest('/business/reservations', { token: auth.accessToken }),
        ]);
        setTemplates(tplRes.templates || []);
        setReservations(resRes.reservations || []);
      }
    } catch (err) {
      setError(err.message || 'Could not load business dashboard');
    } finally {
      setLoading(false);
    }
  }, [auth.accessToken]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  if (!auth.user) {
    return (
      <Card>
        <h1>Business Dashboard</h1>
        <p>Please sign in with a business account to manage surplus listings.</p>
      </Card>
    );
  }

  const handleUpdateQty = async (listing, delta) => {
    const nextQty = Math.max(0, listing.quantity_left + delta);
    try {
      const data = await apiRequest(`/listings/${listing.id}`, {
        method: 'PATCH',
        token: auth.accessToken,
        body: JSON.stringify({ quantityLeft: nextQty }),
      });
      setListings((prev) => prev.map((l) => (l.id === listing.id ? data.listing : l)));
    } catch (err) {
      setError(err.message);
    }
  };

  const handleTogglePause = async (listing) => {
    const nextStatus = listing.status === 'live' ? 'paused' : 'live';
    try {
      const data = await apiRequest(`/listings/${listing.id}`, {
        method: 'PATCH',
        token: auth.accessToken,
        body: JSON.stringify({ status: nextStatus }),
      });
      setListings((prev) => prev.map((l) => (l.id === listing.id ? data.listing : l)));
    } catch (err) {
      setError(err.message);
    }
  };

  const handleRepeat = async (listingId) => {
    try {
      const data = await apiRequest(`/listings/${listingId}/repeat`, {
        method: 'POST',
        token: auth.accessToken,
      });
      setListings((prev) => [data.listing, ...prev]);
      setStatus('Repeated listing for today!');
    } catch (err) {
      setError(err.message);
    }
  };

  const handleVerifyPickup = async (e) => {
    e.preventDefault();
    setError('');
    setStatus('');
    try {
      const data = await apiRequest('/pickup/verify', {
        method: 'POST',
        token: auth.accessToken,
        body: JSON.stringify({ pickupCode }),
      });
      setReservations((prev) =>
        prev.map((r) => (r.id === data.reservation.id ? { ...r, status: 'collected' } : r))
      );
      setPickupCode('');
      setStatus(`Marked "${data.reservation.listing_title}" as collected.`);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <section aria-labelledby="biz-heading">
      <h1 id="biz-heading">Business Dashboard</h1>
      <div className="biz-tabs" role="tablist" aria-label="Business sections">
        <Button
          variant={tab === 'listings' ? 'primary' : 'secondary'}
          onClick={() => setTab('listings')}
        >
          My Listings
        </Button>
        <Button
          variant={tab === 'create' ? 'primary' : 'secondary'}
          onClick={() => setTab('create')}
        >
          + New Listing
        </Button>
        <Button variant={tab === 'inbox' ? 'primary' : 'secondary'} onClick={() => setTab('inbox')}>
          Inbox & Pickup
        </Button>
        <Button
          variant={tab === 'analytics' ? 'primary' : 'secondary'}
          onClick={() => setTab('analytics')}
        >
          Analytics
        </Button>
        <Button
          variant={tab === 'profile' ? 'primary' : 'secondary'}
          onClick={() => setTab('profile')}
        >
          Profile
        </Button>
      </div>

      <Toast tone="error">{error}</Toast>
      <Toast tone="success">{status}</Toast>

      {loading ? <Skeleton height="160px" /> : null}

      {!loading && tab === 'analytics' ? (
        <Suspense fallback={<Skeleton height="200px" />}>
          <AnalyticsPanel token={auth.accessToken} />
        </Suspense>
      ) : null}

      {!loading && tab === 'profile' ? (
        <BusinessProfileForm token={auth.accessToken} business={business} onSaved={setBusiness} />
      ) : null}

      {!loading && tab === 'create' ? (
        <QuickListingForm
          token={auth.accessToken}
          verified={Boolean(business?.verified)}
          templates={templates}
          onCreated={(item) => {
            setListings((prev) => [item, ...prev]);
            setTab('listings');
          }}
          onTemplateSaved={(tpl) => setTemplates((prev) => [tpl, ...prev])}
        />
      ) : null}

      {!loading && tab === 'listings' ? (
        <div className="biz-list">
          {listings.length === 0 ? (
            <Card>
              <p>No listings yet. Create your first surplus listing in under 30 seconds.</p>
            </Card>
          ) : (
            listings.map((item) => (
              <Card key={item.id}>
                <div className="biz-header-row">
                  <strong>{item.title}</strong>
                  <Badge tone={item.status === 'live' ? 'success' : 'warning'}>{item.status}</Badge>
                </div>
                <p>
                  ₹{item.start_price} → ₹{item.floor_price} · Left: {item.quantity_left}/
                  {item.quantity_total}
                </p>
                <div className="biz-sticky-bar">
                  <Button variant="secondary" onClick={() => handleUpdateQty(item, -1)}>
                    -1 Qty
                  </Button>
                  <Button variant="secondary" onClick={() => handleUpdateQty(item, 1)}>
                    +1 Qty
                  </Button>
                  <Button variant="secondary" onClick={() => handleTogglePause(item)}>
                    {item.status === 'live' ? 'Pause' : 'Resume'}
                  </Button>
                  <Button variant="secondary" onClick={() => handleRepeat(item.id)}>
                    Repeat yesterday&apos;s listing
                  </Button>
                </div>
              </Card>
            ))
          )}
        </div>
      ) : null}

      {!loading && tab === 'inbox' ? (
        <div className="biz-list">
          <Card>
            <h2>Verify Pickup Code</h2>
            <form onSubmit={handleVerifyPickup}>
              <Input
                label="6-character pickup code"
                value={pickupCode}
                onChange={(e) => setPickupCode(e.target.value.toUpperCase())}
                maxLength={6}
                required
              />
              <Button type="submit">Mark Collected</Button>
            </form>
          </Card>
          {reservations.map((r) => (
            <Card key={r.id}>
              <div className="biz-header-row">
                <strong>{r.listing_title}</strong>
                <Badge tone={r.status === 'collected' ? 'success' : 'neutral'}>{r.status}</Badge>
              </div>
              <p>
                Qty {r.quantity} · ₹{r.price_locked} · Code: <strong>{r.pickup_code}</strong>
              </p>
            </Card>
          ))}
        </div>
      ) : null}
    </section>
  );
}
