import { useEffect, useRef, useState } from 'react';
import { Card } from '../../components/ui/Card.jsx';

/**
 * Lazy-loaded Google Maps view with graceful fallback when API key is missing.
 * @param {object} props
 * @param {object[]} props.listings
 * @param {{ lat: number, lng: number }} props.center
 */
export default function MapView({ listings, center }) {
  const mapRef = useRef(null);
  const [mapReady, setMapReady] = useState(Boolean(window.google?.maps));
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;

  useEffect(() => {
    if (!apiKey || window.google?.maps) return undefined;
    const script = document.createElement('script');
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}`;
    script.async = true;
    script.onload = () => setMapReady(true);
    document.head.appendChild(script);
    return undefined;
  }, [apiKey]);

  useEffect(() => {
    if (!mapReady || !mapRef.current || !window.google?.maps) return;
    const map = new window.google.maps.Map(mapRef.current, {
      center,
      zoom: 12,
    });
    listings.forEach((item) => {
      new window.google.maps.Marker({
        position: { lat: item.business_lat, lng: item.business_lng },
        map,
        title: `${item.title} — ₹${item.current_price}`,
      });
    });
  }, [mapReady, listings, center]);

  if (!apiKey) {
    return (
      <Card>
        <h2>Nearby Locations (List Mode)</h2>
        <p>
          Interactive map is unavailable (Google Maps API key not configured). Showing{' '}
          {listings.length} nearby deals sorted by distance:
        </p>
        <ul>
          {listings.map((item) => (
            <li key={item.id}>
              <strong>{item.business_name}</strong> — {item.title} (₹{item.current_price})
              {item.distance_km !== undefined ? ` · ${item.distance_km} km` : ''}
            </li>
          ))}
        </ul>
      </Card>
    );
  }

  return (
    <div
      ref={mapRef}
      style={{ width: '100%', height: '420px', borderRadius: 'var(--radius-lg)' }}
      aria-label="Map of nearby surplus food deals"
    />
  );
}
