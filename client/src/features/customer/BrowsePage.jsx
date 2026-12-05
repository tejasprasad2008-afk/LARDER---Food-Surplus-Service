import { Suspense, lazy, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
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
import './BrowsePage.css';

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
    <section aria-labelledby="browse-heading">
      <div id="deals-section" className="impact-strip" role="region" aria-label="Community impact">
        🌱 <strong>{mealsRescued}</strong> meals rescued · Showing deals near{' '}
        <strong>{area.label}</strong> (<Link to="/location">Change area</Link>)
      </div>

      <h1 id="browse-heading">Nearby Surplus Deals</h1>

      <div className="browse-filters">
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

      <div className="browse-toggle-bar">
        <Button
          variant={budgetOnly ? 'primary' : 'secondary'}
          onClick={() => setBudgetOnly((prev) => !prev)}
        >
          Budget picks (lowest price)
        </Button>
        <div className="browse-mobile-toggle">
          <Button
            variant={mobileView === 'list' ? 'primary' : 'secondary'}
            onClick={() => setMobileView('list')}
          >
            List
          </Button>
          <Button
            variant={mobileView === 'map' ? 'primary' : 'secondary'}
            onClick={() => setMobileView('map')}
          >
            Map
          </Button>
        </div>
      </div>

      <Toast tone="error">{error}</Toast>

      <div className="browse-split">
        <div className={mobileView === 'map' ? 'browse-map-pane' : 'browse-list'}>
          {loading ? (
            <>
              <Skeleton height="180px" />
              <Skeleton height="180px" />
            </>
          ) : listings.length === 0 ? (
            <Card>
              <p>No live deals match your filters right now. Try clearing a filter.</p>
            </Card>
          ) : (
            listings.map((item) => <ListingCard key={item.id} listing={item} nowMs={nowMs} />)
          )}
        </div>

        <div
          className={`browse-map-pane ${mobileView === 'map' ? 'browse-map-pane--active' : ''}`.trim()}
        >
          <Suspense fallback={<Skeleton height="360px" />}>
            <MapView listings={listings} center={{ lat: area.lat, lng: area.lng }} />
          </Suspense>
        </div>
      </div>
    </section>
  );
}
