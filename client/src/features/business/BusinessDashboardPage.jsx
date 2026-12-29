import { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus, Repeat, ShieldCheck } from 'lucide-react';
import { apiRequest } from '../../services/apiClient.js';
import { useCountdownNow } from '../../hooks/useCountdownNow.js';
import { Badge } from '../../components/ui/Badge.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Card } from '../../components/ui/Card.jsx';
import { CountdownChip } from '../../components/ui/CountdownChip.jsx';
import { Input } from '../../components/ui/Input.jsx';
import { Skeleton } from '../../components/ui/Skeleton.jsx';
import { Toast } from '../../components/ui/Toast.jsx';
import { BusinessProfileForm } from './BusinessProfileForm.jsx';
import { QuickListingForm } from './QuickListingForm.jsx';
import './BusinessDashboard.css';

const AnalyticsPanel = lazy(() => import('./AnalyticsPanel.jsx'));

/**
 * Business Dashboard (/dashboard): List surplus, Repeat yesterday, live listings
 * with quantity & time left, pickup verification, today's reservations, and analytics.
 * @param {object} props
 * @param {object} props.auth
 */
export function BusinessDashboardPage({ auth }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get('tab') || 'listings';
  const [tab, setTab] = useState(initialTab);
  const nowMs = useCountdownNow();

  const [business, setBusiness] = useState(null);
  const [listings, setListings] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [pickupCode, setPickupCode] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');

  useEffect(() => {
    const paramTab = searchParams.get('tab');
    if (paramTab && paramTab !== tab) {
      setTab(paramTab);
    }
  }, [searchParams, tab]);

  const switchTab = (nextTab) => {
    setTab(nextTab);
    setSearchParams(nextTab === 'listings' ? {} : { tab: nextTab });
  };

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
      <Card className="mx-auto max-w-lg">
        <h1 className="mt-0 text-3xl font-bold text-[#1C1917]">Kitchen dashboard</h1>
        <p className="text-base text-[#57534e]">
          Please sign in with a kitchen account to manage surplus listings.
        </p>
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
      setStatus('Repeated yesterday’s listing for today.');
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

  const latestListing = listings[0] || null;

  return (
    <section aria-labelledby="biz-heading" className="space-y-8">
      {/* Top kitchen summary + primary actions */}
      <div className="rounded-3xl bg-[#F3F6F1] p-6 md:p-10">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-3">
              <h1 id="biz-heading" className="m-0 text-3xl font-bold text-[#1C1917] md:text-5xl">
                {business?.name || 'Kitchen dashboard'}
              </h1>
              {business ? (
                <Badge tone={business.verified ? 'success' : 'warning'}>
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  {business.verified ? `FSSAI ${business.fssai_number}` : 'Pending verification'}
                </Badge>
              ) : null}
            </div>
            <p className="m-0 text-base text-[#57534e]">
              Publish closing-time surplus in under 30 seconds and verify counter pickups.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Button onClick={() => switchTab('create')} className="min-h-[56px] px-7">
              <Plus className="h-5 w-5" aria-hidden="true" />
              List surplus
            </Button>
            {latestListing ? (
              <Button variant="leaf" onClick={() => handleRepeat(latestListing.id)}>
                <Repeat className="h-5 w-5" aria-hidden="true" />
                Repeat yesterday
              </Button>
            ) : null}
          </div>
        </div>
      </div>

      {/* Navigation tabs */}
      <div className="flex flex-wrap gap-3" role="tablist" aria-label="Kitchen sections">
        {[
          { id: 'listings', label: 'Live listings' },
          { id: 'create', label: 'List surplus' },
          { id: 'inbox', label: `Orders & pickup (${reservations.length})` },
          { id: 'analytics', label: 'Sales & waste' },
          { id: 'profile', label: 'Kitchen profile' },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            onClick={() => switchTab(item.id)}
            className={`min-h-[48px] rounded-full border px-5 text-base font-semibold transition-colors ${
              tab === item.id
                ? 'border-[#14532D] bg-[#14532D] text-[#FFFFFF]'
                : 'border-[#dce3d8] bg-[#FFFFFF] text-[#1C1917] hover:bg-[#F3F6F1]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <Toast tone="error">{error}</Toast>
      <Toast tone="success">{status}</Toast>

      {loading ? <Skeleton height="180px" /> : null}

      {!loading && tab === 'analytics' ? (
        <Suspense fallback={<Skeleton height="240px" />}>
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
            switchTab('listings');
          }}
          onTemplateSaved={(tpl) => setTemplates((prev) => [tpl, ...prev])}
        />
      ) : null}

      {!loading && tab === 'listings' ? (
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {listings.length === 0 ? (
            <Card className="bg-[#F3F6F1] md:col-span-2">
              <p className="m-0 text-base text-[#1C1917]">
                No listings yet. Tap <strong>List surplus</strong> above to publish your first
                batch.
              </p>
            </Card>
          ) : (
            listings.map((item) => (
              <Card key={item.id} className="space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <h2 className="m-0 text-xl font-bold text-[#1C1917]">{item.title}</h2>
                  <Badge tone={item.status === 'live' ? 'success' : 'warning'}>{item.status}</Badge>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 text-base text-[#57534e]">
                  <span>
                    ₹{item.start_price} → ₹{item.floor_price} ·{' '}
                    <strong className="text-[#1C1917]">
                      {item.quantity_left}/{item.quantity_total} left
                    </strong>
                  </span>
                  {item.pickup_end ? (
                    <CountdownChip
                      pickupEnd={item.pickup_end}
                      nowMs={nowMs}
                      itemLabel={item.title}
                    />
                  ) : null}
                </div>

                <div className="flex flex-wrap gap-3 border-t border-[#dce3d8] pt-4">
                  <Button variant="secondary" onClick={() => handleUpdateQty(item, -1)}>
                    -1 qty
                  </Button>
                  <Button variant="secondary" onClick={() => handleUpdateQty(item, 1)}>
                    +1 qty
                  </Button>
                  <Button variant="secondary" onClick={() => handleTogglePause(item)}>
                    {item.status === 'live' ? 'Pause' : 'Resume'}
                  </Button>
                  <Button variant="secondary" onClick={() => handleRepeat(item.id)}>
                    Repeat yesterday
                  </Button>
                </div>
              </Card>
            ))
          )}
        </div>
      ) : null}

      {!loading && tab === 'inbox' ? (
        <div className="grid gap-8 lg:grid-cols-12">
          <Card className="lg:col-span-5">
            <h2 className="mt-0 mb-4 text-2xl font-bold text-[#1C1917]">Verify pickup code</h2>
            <form onSubmit={handleVerifyPickup}>
              <Input
                label="6-character pickup code"
                value={pickupCode}
                onChange={(e) => setPickupCode(e.target.value.toUpperCase())}
                maxLength={6}
                required
              />
              <Button type="submit" className="w-full">
                Mark collected
              </Button>
            </form>
          </Card>

          <div className="space-y-4 lg:col-span-7">
            <h2 className="m-0 text-2xl font-bold text-[#1C1917]">Today&apos;s reservations</h2>
            {reservations.length === 0 ? (
              <Card className="bg-[#F3F6F1]">
                <p className="m-0 text-base text-[#57534e]">No reservations yet today.</p>
              </Card>
            ) : (
              reservations.map((r) => (
                <Card key={r.id} className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <div className="text-lg font-bold text-[#1C1917]">{r.listing_title}</div>
                    <div className="text-base text-[#57534e]">
                      Qty {r.quantity} · ₹{r.price_locked * r.quantity} · Code:{' '}
                      <strong className="tracking-wider text-[#14532D]">{r.pickup_code}</strong>
                    </div>
                  </div>
                  <Badge tone={r.status === 'collected' ? 'success' : 'neutral'}>{r.status}</Badge>
                </Card>
              ))
            )}
          </div>
        </div>
      ) : null}
    </section>
  );
}
