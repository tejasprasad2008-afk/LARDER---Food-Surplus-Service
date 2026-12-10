import { Suspense, lazy, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { List, Map as MapIcon, SlidersHorizontal, X } from 'lucide-react';
import { apiRequest } from '../../services/apiClient.js';
import { getDevSeedListings } from '../../data/devSeedListings.js';
import { useCountdownNow } from '../../hooks/useCountdownNow.js';
import { Button } from '../../components/ui/Button.jsx';
import { Card } from '../../components/ui/Card.jsx';
import { Skeleton } from '../../components/ui/Skeleton.jsx';
import { Toast } from '../../components/ui/Toast.jsx';
import { ListingCard } from './ListingCard.jsx';
import { HYDERABAD_AREAS } from './LocationPage.jsx';

const MapView = lazy(() => import('./MapView.jsx'));

const DIET_CHIPS = [
  { id: '', label: 'All diets' },
  { id: 'veg', label: 'Veg' },
  { id: 'egg', label: 'Contains egg' },
  { id: 'non-veg', label: 'Non-veg' },
];

const CATEGORY_CHIPS = [
  { id: '', label: 'All food' },
  { id: 'bread', label: 'Bread' },
  { id: 'pastry', label: 'Pastries' },
  { id: 'cake', label: 'Cakes' },
  { id: 'sandwich', label: 'Sandwiches' },
  { id: 'meal', label: 'Meals' },
];

/**
 * Customer browse page: 3-column desktop / 1-column mobile deal grid,
 * single-row filter chips on desktop, bottom-sheet filters on phones,
 * and a clear "Show all areas" empty state.
 */
export function BrowsePage() {
  const [searchParams] = useSearchParams();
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
  const [allAreas, setAllAreas] = useState(false);
  const [listings, setListings] = useState([]);
  const [mealsRescued, setMealsRescued] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [viewMode, setViewMode] = useState('list');
  const [sheetOpen, setSheetOpen] = useState(false);

  const [diet, setDiet] = useState('');
  const [category, setCategory] = useState(() => searchParams.get('category') || '');
  const [budgetOnly, setBudgetOnly] = useState(false);
  const [sort, setSort] = useState(() => searchParams.get('sort') || 'distance');

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      const params = new URLSearchParams({
        lat: String(area.lat),
        lng: String(area.lng),
        radius: allAreas ? '50' : '15',
        sort: budgetOnly ? 'price_asc' : sort,
      });
      if (diet) params.set('diet', diet);
      if (category) params.set('category', category);
      if (budgetOnly) params.set('budget', 'true');

      setLoading(true);
      apiRequest(`/listings?${params.toString()}`)
        .then((data) => {
          if (!active) return;
          const apiDeals = data.listings || [];
          const fallback =
            apiDeals.length > 0
              ? apiDeals
              : getDevSeedListings(area).filter(
                  (d) =>
                    (!diet || d.diet_type === diet) &&
                    (!category || d.category === category) &&
                    (!budgetOnly || d.current_price <= 150)
                );
          setListings(fallback);
          setMealsRescued(Number(data.mealsRescued || 0));
          setError('');
        })
        .catch((err) => {
          if (!active) return;
          const fallback = getDevSeedListings(area).filter(
            (d) => (!diet || d.diet_type === diet) && (!category || d.category === category)
          );
          if (fallback.length > 0) {
            setListings(fallback);
            setError('');
          } else {
            setError(err.message || 'Could not load nearby deals');
          }
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 200);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [area, allAreas, diet, category, budgetOnly, sort]);

  const handleShowAllAreas = () => {
    setAllAreas(true);
    setDiet('');
    setCategory('');
    setBudgetOnly(false);
    setArea(HYDERABAD_AREAS[0]);
  };

  const renderFilterChips = () => (
    <div className="flex flex-wrap items-center gap-2.5">
      {CATEGORY_CHIPS.map((chip) => {
        const active = category === chip.id;
        return (
          <button
            key={chip.label}
            type="button"
            onClick={() => setCategory(chip.id)}
            aria-pressed={active}
            className={`min-h-[48px] shrink-0 rounded-full border px-4 text-sm font-semibold transition-colors ${
              active
                ? 'border-[#14532D] bg-[#14532D] text-[#FFFFFF]'
                : 'border-[#dce3d8] bg-[#FFFFFF] text-[#1C1917] hover:bg-[#F3F6F1]'
            }`}
          >
            {chip.label}
          </button>
        );
      })}

      {DIET_CHIPS.slice(1).map((chip) => {
        const active = diet === chip.id;
        return (
          <button
            key={chip.id}
            type="button"
            onClick={() => setDiet(active ? '' : chip.id)}
            aria-pressed={active}
            className={`min-h-[48px] shrink-0 rounded-full border px-4 text-sm font-semibold transition-colors ${
              active
                ? 'border-[#14532D] bg-[#14532D] text-[#FFFFFF]'
                : 'border-[#dce3d8] bg-[#FFFFFF] text-[#1C1917] hover:bg-[#F3F6F1]'
            }`}
          >
            {chip.label}
          </button>
        );
      })}

      <button
        type="button"
        onClick={() => setBudgetOnly((v) => !v)}
        aria-pressed={budgetOnly}
        className={`min-h-[48px] shrink-0 rounded-full border px-4 text-sm font-semibold transition-colors ${
          budgetOnly
            ? 'border-[#F2A10B] bg-[#F2A10B] text-[#1C1917]'
            : 'border-[#dce3d8] bg-[#FFFFFF] text-[#1C1917] hover:bg-[#F3F6F1]'
        }`}
      >
        Under ₹150
      </button>

      <button
        type="button"
        onClick={() => setSort((s) => (s === 'ending_soon' ? 'distance' : 'ending_soon'))}
        aria-pressed={sort === 'ending_soon'}
        className={`min-h-[48px] shrink-0 rounded-full border px-4 text-sm font-semibold transition-colors ${
          sort === 'ending_soon'
            ? 'border-[#C2371B] bg-[#fdece8] text-[#C2371B]'
            : 'border-[#dce3d8] bg-[#FFFFFF] text-[#1C1917] hover:bg-[#F3F6F1]'
        }`}
      >
        Closing soon
      </button>
    </div>
  );

  return (
    <section aria-labelledby="browse-heading" className="space-y-8">
      <div className="flex flex-col justify-between gap-4 border-b border-[#dce3d8] pb-6 md:flex-row md:items-end">
        <div className="space-y-2">
          <h1
            id="browse-heading"
            className="m-0 text-[30px] leading-tight font-bold text-[#1C1917] md:text-[48px]"
          >
            Nearby surplus deals
          </h1>
          <p className="m-0 text-base text-[#57534e] md:text-lg">
            {allAreas ? 'All Hyderabad areas' : area.label.replace(' (Default)', '')}
            {mealsRescued > 0 ? ` · ${mealsRescued} meals rescued` : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            to="/location"
            className="inline-flex min-h-[48px] items-center rounded-full border border-[#dce3d8] bg-[#FFFFFF] px-5 text-base font-semibold text-[#14532D] hover:bg-[#F3F6F1]"
          >
            Change area
          </Link>

          <button
            type="button"
            onClick={() => setViewMode((v) => (v === 'list' ? 'map' : 'list'))}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-full border border-[#dce3d8] bg-[#FFFFFF] px-5 text-base font-semibold text-[#1C1917] hover:bg-[#F3F6F1]"
          >
            {viewMode === 'list' ? (
              <>
                <MapIcon className="h-4 w-4" aria-hidden="true" />
                Map view
              </>
            ) : (
              <>
                <List className="h-4 w-4" aria-hidden="true" />
                List view
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setSheetOpen(true)}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-[#14532D] px-5 text-base font-semibold text-[#FFFFFF] md:hidden"
          >
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            Filters
          </button>
        </div>
      </div>

      {/* Desktop single-row filter chips */}
      <div className="hidden md:block" role="region" aria-label="Deal filters">
        {renderFilterChips()}
      </div>

      {/* Mobile bottom-sheet filters */}
      {sheetOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-end bg-[#1C1917]/60 md:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Filter deals"
        >
          <div className="w-full rounded-t-3xl bg-[#FFFFFF] p-6 pb-8 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="m-0 text-xl font-bold text-[#1C1917]">Filter deals</h2>
              <button
                type="button"
                aria-label="Close filters"
                onClick={() => setSheetOpen(false)}
                className="inline-flex min-h-[48px] min-w-[48px] items-center justify-center rounded-full border border-[#dce3d8] text-[#1C1917]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            {renderFilterChips()}
            <Button className="mt-6 w-full" onClick={() => setSheetOpen(false)}>
              Show results
            </Button>
          </div>
        </div>
      ) : null}

      <Toast tone="error">{error}</Toast>

      {loading ? (
        <div className="grid gap-6 md:grid-cols-3">
          <Skeleton height="320px" />
          <Skeleton height="320px" />
          <Skeleton height="320px" />
        </div>
      ) : viewMode === 'map' ? (
        <Suspense fallback={<Skeleton height="420px" />}>
          <MapView listings={listings} center={{ lat: area.lat, lng: area.lng }} />
        </Suspense>
      ) : listings.length === 0 ? (
        <Card className="bg-[#F3F6F1] py-12 text-center">
          <h2 className="mt-0 mb-2 text-2xl font-bold text-[#1C1917]">
            No matching deals in {area.label.replace(' (Default)', '')}
          </h2>
          <p className="mx-auto mb-6 max-w-md text-base text-[#57534e]">
            Either kitchens in this neighbourhood have sold out for now, or your active filters are
            too narrow.
          </p>
          <Button onClick={handleShowAllAreas}>Show all areas</Button>
        </Card>
      ) : (
        <div className="grid gap-6 md:grid-cols-3">
          {listings.map((item) => (
            <ListingCard key={item.id} listing={item} nowMs={nowMs} />
          ))}
        </div>
      )}
    </section>
  );
}
