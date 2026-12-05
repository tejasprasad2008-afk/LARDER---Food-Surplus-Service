import { Suspense, lazy, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Leaf, List, Map as MapIcon, Sparkles } from 'lucide-react';
import { apiRequest } from '../../services/apiClient.js';
import { useCountdownNow } from '../../hooks/useCountdownNow.js';
import { Button } from '../../components/ui/Button.jsx';
import { Card } from '../../components/ui/Card.jsx';
import { Input } from '../../components/ui/Input.jsx';
import { Select } from '../../components/ui/Select.jsx';
import { Skeleton } from '../../components/ui/Skeleton.jsx';
import { Toast } from '../../components/ui/Toast.jsx';
import { ListingCard } from './ListingCard.jsx';
import { HYDERABAD_AREAS } from './LocationPage.jsx';

const MapView = lazy(() => import('./MapView.jsx'));

/**
 * Customer browse page with debounced filters, Budget picks, mobile map/list toggle,
 * and desktop split layout.
 */
export function BrowsePage() {
  const nowMs = useCountdownNow();
  const [area] = useState(() => {
    try {
      const saved = sessionStorage.getItem('surplus_location');
      if (saved) return JSON.parse(saved);
    } catch {
      // Ignore storage errors
    }
    return HYDERABAD_AREAS[0];
  });
  const [listings, setListings] = useState([]);
  const [mealsRescued, setMealsRescued] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [mobileView, setMobileView] = useState('list');

  const [diet, setDiet] = useState('');
  const [category, setCategory] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [budgetOnly, setBudgetOnly] = useState(false);
  const [sort, setSort] = useState('distance');

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      const params = new URLSearchParams({
        lat: String(area.lat),
        lng: String(area.lng),
        sort: budgetOnly ? 'price_asc' : sort,
      });
      if (diet) params.set('diet', diet);
      if (category) params.set('category', category);
      if (maxPrice) params.set('maxPrice', maxPrice);
      if (budgetOnly) params.set('budget', 'true');

      setLoading(true);
      apiRequest(`/listings?${params.toString()}`)
        .then((data) => {
          if (!active) return;
          setListings(data.listings || []);
          setMealsRescued(data.mealsRescued || 0);
          setError('');
        })
        .catch((err) => {
          if (!active) return;
          setError(err.message || 'Could not load nearby deals');
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 250);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [area.lat, area.lng, diet, category, maxPrice, budgetOnly, sort]);

  return (
    <section aria-labelledby="browse-heading" className="space-y-6">
      <div
        id="deals-section"
        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-950"
        role="region"
        aria-label="Community impact"
      >
        <span className="inline-flex items-center gap-2">
          <Leaf className="h-4 w-4 text-emerald-700" aria-hidden="true" />
          <strong>{mealsRescued}</strong> meals rescued · Near <strong>{area.label}</strong>
        </span>
        <Link className="font-bold text-emerald-800 underline" to="/location">
          Change area
        </Link>
      </div>

      <h1 id="browse-heading" className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
        Nearby Surplus Deals
      </h1>

      <Card>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Select label="Diet" value={diet} onChange={(e) => setDiet(e.target.value)}>
            <option value="">All diets</option>
            <option value="veg">Veg</option>
            <option value="egg">Contains Egg</option>
            <option value="non-veg">Non-Veg</option>
          </Select>
          <Select label="Category" value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">All categories</option>
            <option value="bread">Bread</option>
            <option value="pastry">Pastry</option>
            <option value="cake">Cake</option>
            <option value="sandwich">Sandwich</option>
            <option value="meal">Meal</option>
          </Select>
          <Input
            label="Max price (₹)"
            type="number"
            min={10}
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            placeholder="e.g. 120"
          />
          <Select label="Sort by" value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="distance">Nearest first</option>
            <option value="price_asc">Lowest price</option>
            <option value="ending_soon">Ending soon</option>
          </Select>
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-3">
          <Button
            variant={budgetOnly ? 'primary' : 'secondary'}
            onClick={() => setBudgetOnly((prev) => !prev)}
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            Budget picks (lowest price)
          </Button>
          <div className="flex gap-2 lg:hidden">
            <Button
              variant={mobileView === 'list' ? 'primary' : 'secondary'}
              onClick={() => setMobileView('list')}
            >
              <List className="h-4 w-4" aria-hidden="true" />
              List
            </Button>
            <Button
              variant={mobileView === 'map' ? 'primary' : 'secondary'}
              onClick={() => setMobileView('map')}
            >
              <MapIcon className="h-4 w-4" aria-hidden="true" />
              Map
            </Button>
          </div>
        </div>
      </Card>

      <Toast tone="error">{error}</Toast>

      <div className="grid gap-6 lg:grid-cols-[1.25fr_1fr] lg:items-start">
        <div
          className={
            mobileView === 'map' ? 'hidden lg:flex lg:flex-col lg:gap-4' : 'flex flex-col gap-4'
          }
        >
          {loading ? (
            <>
              <Skeleton height="200px" />
              <Skeleton height="200px" />
            </>
          ) : listings.length === 0 ? (
            <Card>
              <p className="text-slate-600">
                No live deals match your filters right now. Try clearing a filter.
              </p>
            </Card>
          ) : (
            listings.map((item) => <ListingCard key={item.id} listing={item} nowMs={nowMs} />)
          )}
        </div>

        <div className={mobileView === 'map' ? 'block' : 'hidden lg:sticky lg:top-20 lg:block'}>
          <Suspense fallback={<Skeleton height="360px" />}>
            <MapView listings={listings} center={{ lat: area.lat, lng: area.lng }} />
          </Suspense>
        </div>
      </div>
    </section>
  );
}
