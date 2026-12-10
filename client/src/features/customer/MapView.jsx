import { useEffect, useRef, useState } from 'react';
import { MapPin } from 'lucide-react';
import { Card } from '../../components/ui/Card.jsx';

/**
 * Lazy-loaded Google Maps view with a clean distance-sorted list fallback when
 * VITE_GOOGLE_MAPS_API_KEY is not configured.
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
      <Card className="bg-[#F3F6F1]">
        <h2 className="mt-0 mb-3 text-xl font-bold text-[#1C1917]">Nearby kitchen distances</h2>
        <ul className="m-0 list-none divide-y divide-[#dce3d8] p-0">
          {listings.map((item) => (
            <li key={item.id} className="flex items-center justify-between gap-4 py-3 text-base">
              <span className="flex items-center gap-2 text-[#1C1917]">
                <MapPin className="h-4 w-4 shrink-0 text-[#14532D]" aria-hidden="true" />
                <span>
                  <strong>{item.business_name}</strong> — {item.title}
                </span>
              </span>
              <span className="shrink-0 font-semibold text-[#14532D]">
                {item.distance_km !== undefined
                  ? `${item.distance_km} km`
                  : `₹${item.current_price}`}
              </span>
            </li>
          ))}
        </ul>
      </Card>
    );
  }

  return (
    <div
      ref={mapRef}
      style={{ width: '100%', height: '420px', borderRadius: '16px' }}
      aria-label="Map of nearby surplus food deals"
    />
  );
}
