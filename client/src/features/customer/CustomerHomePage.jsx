import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, MapPin, ShoppingBag } from 'lucide-react';
import { apiRequest } from '../../services/apiClient.js';
import { getDevSeedListings, getDevSeedReservations } from '../../data/devSeedListings.js';
import { useCountdownNow } from '../../hooks/useCountdownNow.js';
import { Badge } from '../../components/ui/Badge.jsx';
import { Card } from '../../components/ui/Card.jsx';
import { CountdownChip } from '../../components/ui/CountdownChip.jsx';
import { Skeleton } from '../../components/ui/Skeleton.jsx';
import { Toast } from '../../components/ui/Toast.jsx';
import { ListingCard } from './ListingCard.jsx';
import { HYDERABAD_AREAS } from './LocationPage.jsx';

const CATEGORIES = [
  { id: '', label: 'All' },
  { id: 'bread', label: 'Bread' },
  { id: 'pastry', label: 'Pastries' },
  { id: 'cake', label: 'Cakes' },
  { id: 'sandwich', label: 'Sandwiches' },
  { id: 'meal', label: 'Meals' },
];

/**
 * Signed-in customer home: greeting, area selector, active pickup code,
 * closing-soon deals, nearby deals, category chips, past orders, and savings.
 * @param {object} props
 * @param {object} props.auth
 */
export function CustomerHomePage({ auth }) {
  const nowMs = useCountdownNow();
  const [area, setArea] = useState(() => {
    try {
      const saved = sessionStorage.getItem('surplus_location');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed?.lat && parsed?.lng && parsed?.label) return parsed;
        return HYDERABAD_AREAS.find((a) => a.id === parsed?.id) || HYDERABAD_AREAS[0];
      }
    } catch {
      // Ignore storage errors
    }
    return HYDERABAD_AREAS[0];
  });
  const [category, setCategory] = useState('');
  const [listings, setListings] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    try {
      sessionStorage.setItem('surplus_location', JSON.stringify(area));
    } catch {
      // Ignore storage errors
    }
  }, [area]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const params = new URLSearchParams({
      lat: String(area.lat),
      lng: String(area.lng),
      sort: 'distance',
      limit: '12',
    });
    if (category) params.set('category', category);

    Promise.all([
      apiRequest(`/listings?${params.toString()}`),
      auth.accessToken
        ? apiRequest('/reservations/mine', { token: auth.accessToken }).catch(() => ({
            reservations: [],
          }))
        : Promise.resolve({ reservations: [] }),
    ])
      .then(([listRes, resRes]) => {
        if (!active) return;
        const apiListings = listRes.listings || [];
        const fallback =
          apiListings.length > 0
            ? apiListings
            : getDevSeedListings(area).filter((d) => !category || d.category === category);
        setListings(fallback);
        setReservations([...getDevSeedReservations(), ...(resRes.reservations || [])]);
        setError('');
      })
      .catch((err) => {
        if (!active) return;
        const fallback = getDevSeedListings(area).filter(
          (d) => !category || d.category === category
        );
        if (fallback.length > 0) {
          setListings(fallback);
          setError('');
        } else {
          setError(err.message || 'Could not load your home feed');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [area, category, auth.accessToken]);

  const activeReservation = useMemo(
    () => reservations.find((r) => r.status === 'reserved') || null,
    [reservations]
  );

  const pastOrders = useMemo(
    () => reservations.filter((r) => r.status !== 'reserved').slice(0, 4),
    [reservations]
  );

  const savings = useMemo(() => {
    const collected = reservations.filter((r) => r.status === 'collected');
    const meals = collected.reduce((sum, r) => sum + Number(r.quantity || 0), 0);
    const money = collected.reduce((sum, r) => {
      const orig = Number(r.original_price || 0);
      const paid = Number(r.price_locked || 0);
      return sum + Math.max(0, orig - paid) * Number(r.quantity || 1);
    }, 0);
    return { meals, money };
  }, [reservations]);

  const closingSoonDeals = useMemo(() => {
    return [...listings]
      .sort((a, b) => new Date(a.pickup_end).getTime() - new Date(b.pickup_end).getTime())
      .slice(0, 3);
  }, [listings]);

  const firstName = auth.profile?.display_name?.split(' ')[0] || 'there';

  return (
    <div className="space-y-12">
      {/* Greeting + Area selector */}
      <section aria-labelledby="home-greeting" className="rounded-3xl bg-[#F3F6F1] p-6 md:p-10">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="space-y-2">
            <h1
              id="home-greeting"
              className="m-0 text-3xl font-bold tracking-tight text-[#1C1917] md:text-5xl"
            >
              Good evening, {firstName}
            </h1>
            <p className="m-0 text-base text-[#57534e] md:text-lg">
              Fresh surplus near {(area?.label || 'Hyderabad').replace(' (Default)', '')} before
              closing time.
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:min-w-[260px]">
            <label htmlFor="home-area-select" className="text-sm font-semibold text-[#1C1917]">
              Pickup area
            </label>
            <div className="relative flex items-center">
              <MapPin
                className="pointer-events-none absolute left-3.5 h-4 w-4 text-[#14532D]"
                aria-hidden="true"
              />
              <select
                id="home-area-select"
                value={area.id}
                onChange={(e) => {
                  const found = HYDERABAD_AREAS.find((a) => a.id === e.target.value);
                  if (found) setArea(found);
                }}
                className="min-h-[48px] w-full rounded-full border border-[#dce3d8] bg-[#FFFFFF] pr-4 pl-10 text-base font-medium text-[#1C1917]"
              >
                {HYDERABAD_AREAS.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.label.replace(' (Default)', '')}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Real impact counters — shown only when > 0 */}
        {savings.meals > 0 || savings.money > 0 ? (
          <div className="mt-6 flex flex-wrap gap-6 border-t border-[#dce3d8] pt-6">
            {savings.meals > 0 ? (
              <div>
                <div className="text-2xl font-bold text-[#14532D]">{savings.meals}</div>
                <div className="text-sm text-[#57534e]">Meals rescued</div>
              </div>
            ) : null}
            {savings.money > 0 ? (
              <div>
                <div className="text-2xl font-bold text-[#14532D]">₹{savings.money}</div>
                <div className="text-sm text-[#57534e]">Saved on food</div>
              </div>
            ) : null}
          </div>
        ) : null}
      </section>

      <Toast tone="error">{error}</Toast>

      {/* Active reservation banner at top */}
      {activeReservation ? (
        <section aria-labelledby="active-pickup-heading">
          <Card className="border-2 border-[#14532D] bg-[#FFFFFF]">
            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
              <div className="space-y-2">
                <Badge tone="success">Active reservation</Badge>
                <h2 id="active-pickup-heading" className="m-0 text-2xl font-bold text-[#1C1917]">
                  {activeReservation.title}
                </h2>
                <p className="m-0 text-base text-[#57534e]">
                  {activeReservation.business_name} · {activeReservation.quantity} × ₹
                  {activeReservation.price_locked} (pay at counter)
                </p>
                {activeReservation.pickup_end ? (
                  <CountdownChip
                    pickupEnd={activeReservation.pickup_end}
                    nowMs={nowMs}
                    itemLabel={activeReservation.title}
                  />
                ) : null}
              </div>

              <div className="flex flex-col items-start gap-3 md:items-end">
                <div className="rounded-2xl bg-[#F3F6F1] px-5 py-3 text-center">
                  <div className="text-sm font-medium text-[#57534e]">Pickup code</div>
                  <strong className="text-3xl font-bold tracking-[0.2em] text-[#14532D]">
                    {activeReservation.pickup_code}
                  </strong>
                </div>
                <Link
                  to="/reservations"
                  className="inline-flex min-h-[48px] items-center gap-2 text-base font-semibold text-[#14532D] hover:underline"
                >
                  Show QR &amp; directions
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </Card>
        </section>
      ) : null}

      {/* Category chips */}
      <section aria-label="Filter by food category" className="flex flex-wrap items-center gap-3">
        {CATEGORIES.map((cat) => {
          const active = category === cat.id;
          return (
            <button
              key={cat.label}
              type="button"
              onClick={() => setCategory(cat.id)}
              aria-pressed={active}
              className={`min-h-[48px] rounded-full border px-5 text-base font-semibold transition-colors ${
                active
                  ? 'border-[#14532D] bg-[#14532D] text-[#FFFFFF]'
                  : 'border-[#dce3d8] bg-[#FFFFFF] text-[#1C1917] hover:bg-[#F3F6F1]'
              }`}
            >
              {cat.label}
            </button>
          );
        })}
      </section>

      {/* Closing soon */}
      <section aria-labelledby="closing-soon-heading" className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2
            id="closing-soon-heading"
            className="m-0 text-3xl font-bold text-[#1C1917] md:text-4xl"
          >
            Closing soon
          </h2>
          <Link
            to="/browse?sort=ending_soon"
            className="inline-flex min-h-[48px] items-center gap-2 text-base font-semibold text-[#14532D] hover:underline"
          >
            See all deals
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        {loading ? (
          <div className="grid gap-6 md:grid-cols-3">
            <Skeleton height="320px" />
            <Skeleton height="320px" />
            <Skeleton height="320px" />
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-3">
            {closingSoonDeals.map((item) => (
              <ListingCard key={item.id} listing={item} nowMs={nowMs} />
            ))}
          </div>
        )}
      </section>

      {/* Near you */}
      <section aria-labelledby="near-you-heading" className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 id="near-you-heading" className="m-0 text-3xl font-bold text-[#1C1917] md:text-4xl">
            Near you
          </h2>
          <Link
            to="/browse"
            className="inline-flex min-h-[48px] items-center gap-2 text-base font-semibold text-[#14532D] hover:underline"
          >
            Open full browse
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        {!loading && listings.length === 0 ? (
          <Card className="bg-[#F3F6F1] text-center">
            <p className="m-0 text-base text-[#1C1917]">
              No surplus deals match this filter right now.
            </p>
            <button
              type="button"
              onClick={() => setCategory('')}
              className="mt-4 inline-flex min-h-[52px] items-center rounded-full bg-[#F2A10B] px-6 text-[17px] font-semibold text-[#1C1917]"
            >
              Show all categories
            </button>
          </Card>
        ) : (
          <div className="grid gap-6 md:grid-cols-3">
            {listings.slice(0, 6).map((item) => (
              <ListingCard key={item.id} listing={item} nowMs={nowMs} />
            ))}
          </div>
        )}
      </section>

      {/* Past orders */}
      <section aria-labelledby="past-orders-heading" className="space-y-4">
        <h2 id="past-orders-heading" className="m-0 text-2xl font-bold text-[#1C1917] md:text-3xl">
          Past orders
        </h2>
        {pastOrders.length === 0 ? (
          <Card className="bg-[#F3F6F1]">
            <p className="m-0 flex items-center gap-3 text-base text-[#57534e]">
              <ShoppingBag className="h-5 w-5 text-[#14532D]" aria-hidden="true" />
              Your collected and past reservations will appear here after your first pickup.
            </p>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {pastOrders.map((order) => (
              <Card key={order.id} className="flex items-center justify-between gap-4">
                <div>
                  <div className="text-lg font-semibold text-[#1C1917]">{order.title}</div>
                  <div className="text-sm text-[#57534e]">
                    {order.business_name} · {order.quantity} × ₹{order.price_locked}
                  </div>
                </div>
                <Badge tone={order.status === 'collected' ? 'success' : 'neutral'}>
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  {order.status}
                </Badge>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
