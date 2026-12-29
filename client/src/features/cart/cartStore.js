/** Bag of listings waiting for checkout, persisted to localStorage. */
import { useSyncExternalStore } from 'react';

const KEY = 'larder_cart';
const MAX_PER_LINE = 10;
const listeners = new Set();
let cachedRaw;
let cachedItems = [];

function read() {
  let raw = null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    // Storage unavailable: empty bag
  }
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    try {
      cachedItems = JSON.parse(raw) || [];
    } catch {
      cachedItems = [];
    }
  }
  return cachedItems;
}

function write(items) {
  try {
    localStorage.setItem(KEY, JSON.stringify(items));
  } catch {
    // Ignore storage errors
  }
  listeners.forEach((fn) => fn());
}

function subscribe(fn) {
  listeners.add(fn);
  window.addEventListener('storage', fn);
  return () => {
    listeners.delete(fn);
    window.removeEventListener('storage', fn);
  };
}

export const clampQuantity = (qty, available = MAX_PER_LINE) =>
  Math.max(1, Math.min(Math.floor(Number(qty)) || 1, available, MAX_PER_LINE));

/** Sets the quantity for a listing, adding the line if it is new. */
export function setCartQuantity(listingId, quantity) {
  const items = read();
  const line = { listingId, quantity: clampQuantity(quantity) };
  write(
    items.some((i) => i.listingId === listingId)
      ? items.map((i) => (i.listingId === listingId ? line : i))
      : [...items, line]
  );
}

export function removeFromCart(listingId) {
  write(read().filter((i) => i.listingId !== listingId));
}

export const clearCart = () => write([]);

export const useCart = () => useSyncExternalStore(subscribe, read);
