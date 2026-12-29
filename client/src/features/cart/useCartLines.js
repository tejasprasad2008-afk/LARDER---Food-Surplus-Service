import { useEffect, useState } from 'react';
import { apiRequest } from '../../services/apiClient.js';
import { useCart, clampQuantity } from './cartStore.js';

/**
 * Joins bag entries with live listing data so price and stock are always current.
 * A line whose listing is gone comes back with `listing: null`.
 */
export function useCartLines() {
  const items = useCart();
  const [listings, setListings] = useState({});
  const ids = items.map((i) => i.listingId).join(',');

  useEffect(() => {
    let active = true;
    const wanted = ids ? ids.split(',') : [];
    Promise.all(
      wanted.map((id) =>
        apiRequest(`/listings/${id}`)
          .then((data) => [id, data.listing])
          .catch(() => [id, null])
      )
    ).then((entries) => {
      if (active) setListings(Object.fromEntries(entries));
    });
    return () => {
      active = false;
    };
  }, [ids]);

  const lines = items.map((item) => {
    const listing = listings[item.listingId] || null;
    return {
      ...item,
      listing,
      quantity: listing ? clampQuantity(item.quantity, listing.quantity_left) : item.quantity,
    };
  });
  const loading = items.some((i) => !(i.listingId in listings));
  const available = lines.filter((l) => l.listing);
  const total = available.reduce((sum, l) => sum + l.listing.current_price * l.quantity, 0);
  const originalTotal = available.reduce(
    (sum, l) => sum + l.listing.original_price * l.quantity,
    0
  );

  return { lines, available, loading, total, savings: originalTotal - total };
}
