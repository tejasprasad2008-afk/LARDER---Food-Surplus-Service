import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Compass, MapPin } from 'lucide-react';
import { apiRequest } from '../../services/apiClient.js';
import { Badge } from '../../components/ui/Badge.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Card } from '../../components/ui/Card.jsx';
import { Skeleton } from '../../components/ui/Skeleton.jsx';
import { Toast } from '../../components/ui/Toast.jsx';

export const HYDERABAD_AREAS = [
  { id: 'gachibowli', label: 'Gachibowli (Default)', lat: 17.4483, lng: 78.3489 },
  { id: 'madhapur', label: 'Madhapur', lat: 17.4486, lng: 78.3908 },
  { id: 'hitec', label: 'HITEC City', lat: 17.4432, lng: 78.3772 },
  { id: 'banjara', label: 'Banjara Hills', lat: 17.4156, lng: 78.4347 },
];

/**
 * Location checking page shown after sign-in (or via nav).
 * Defaults to Gachibowli and suggests nearby restaurants/bakeries.
 */
export function LocationPage() {
  const navigate = useNavigate();
  const [selected, setSelected] = useState(() => {
    try {
      const saved = sessionStorage.getItem('surplus_location');
      if (saved) return JSON.parse(saved);
    } catch {
      // Ignore storage errors
    }
    return HYDERABAD_AREAS[0];
  });
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    try {
      sessionStorage.setItem('surplus_location', JSON.stringify(selected));
    } catch {
      // Ignore storage errors
    }

    let active = true;
    setLoading(true);
    apiRequest(`/listings?lat=${selected.lat}&lng=${selected.lng}&limit=6`)
      .then((data) => {
        if (active) {
          setListings(data.listings || []);
          setErrorMsg('');
        }
      })
      .catch((err) => {
        if (active) setErrorMsg(err.message || 'Could not load nearby suggestions');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selected]);

  const handleUseMyLocation = () => {
    setErrorMsg('');
    setStatusMsg('');
    if (!navigator.geolocation) {
      setErrorMsg('Browser location is unavailable. Using Gachibowli as default.');
      return;
    }
    setStatusMsg('Checking your location...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setSelected({
          id: 'current',
          label: 'Your Current Location',
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
        setStatusMsg('Location updated for this search (not stored on our servers).');
      },
      () => {
        setStatusMsg('');
        setErrorMsg('Location permission denied. Using Gachibowli as default.');
        setSelected(HYDERABAD_AREAS[0]);
      },
      { timeout: 8000 }
    );
  };

  return (
    <section aria-labelledby="location-heading" className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 id="location-heading" className="text-2xl font-extrabold text-slate-900">
              Check Your Location
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Showing restaurant suggestions near{' '}
              <strong className="text-emerald-800">{selected.label}</strong>.
            </p>
          </div>
          <Button onClick={handleUseMyLocation}>
            <Compass className="h-4 w-4" aria-hidden="true" />
            Use my current location
          </Button>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {HYDERABAD_AREAS.map((area) => (
            <Button
              key={area.id}
              variant={selected.id === area.id ? 'primary' : 'secondary'}
              onClick={() => setSelected(area)}
            >
              <MapPin className="h-4 w-4" aria-hidden="true" />
              {area.label}
            </Button>
          ))}
        </div>
      </div>

      <Toast tone="success">{statusMsg}</Toast>
      <Toast tone="error">{errorMsg}</Toast>

      <div>
        <h2 className="mb-4 text-xl font-bold text-slate-900">
          Suggested Restaurants &amp; Bakeries Nearby
        </h2>
        {loading ? <Skeleton height="160px" /> : null}
        {!loading && listings.length === 0 ? (
          <Card>
            <p className="text-slate-600">
              No live deals found right now in this radius. Try another area or open Browse.
            </p>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {listings.map((item) => (
              <Card key={item.id} className="flex flex-col justify-between gap-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <strong className="text-base text-slate-900">{item.business_name}</strong>
                  <Badge tone="success">{item.distance_km} km away</Badge>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <Link
                    to={`/listings/${item.id}`}
                    className="font-semibold text-emerald-800 hover:underline"
                  >
                    {item.title}
                  </Link>
                  <div className="text-right">
                    <span className="text-lg font-extrabold text-emerald-700">
                      ₹{item.current_price}
                    </span>{' '}
                    <span className="text-xs text-slate-500 line-through">
                      ₹{item.original_price}
                    </span>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      <Button onClick={() => navigate('/browse')}>
        Browse all deals here
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </Button>
    </section>
  );
}
