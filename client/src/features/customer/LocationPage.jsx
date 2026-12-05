import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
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
    <section aria-labelledby="location-heading">
      <h1 id="location-heading">Check Your Location</h1>
      <p>
        Showing surplus food suggestions near <strong>{selected.label}</strong>.
      </p>

      <Toast tone="success">{statusMsg}</Toast>
      <Toast tone="error">{errorMsg}</Toast>

      <div
        style={{
          display: 'flex',
          gap: 'var(--space-2)',
          flexWrap: 'wrap',
          marginBottom: 'var(--space-4)',
        }}
      >
        <Button onClick={handleUseMyLocation}>Use my current location</Button>
        {HYDERABAD_AREAS.map((area) => (
          <Button
            key={area.id}
            variant={selected.id === area.id ? 'primary' : 'secondary'}
            onClick={() => setSelected(area)}
          >
            {area.label}
          </Button>
        ))}
      </div>

      <h2>Suggested Restaurants &amp; Bakeries Nearby</h2>
      {loading ? <Skeleton height="160px" /> : null}
      {!loading && listings.length === 0 ? (
        <Card>
          <p>No live deals found right now in this radius. Try another area or open Browse.</p>
        </Card>
      ) : (
        <div className="biz-grid-2" style={{ marginBottom: 'var(--space-4)' }}>
          {listings.map((item) => (
            <Card key={item.id}>
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap' }}>
                <strong>{item.business_name}</strong>
                <Badge tone="success">{item.distance_km} km away</Badge>
              </div>
              <p>
                <Link to={`/listings/${item.id}`}>{item.title}</Link> — ₹{item.current_price}{' '}
                <span style={{ textDecoration: 'line-through', color: 'var(--color-text-muted)' }}>
                  ₹{item.original_price}
                </span>
              </p>
            </Card>
          ))}
        </div>
      )}

      <Button onClick={() => navigate('/browse')}>Browse all deals here →</Button>
    </section>
  );
}
