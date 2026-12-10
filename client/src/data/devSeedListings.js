/**
 * Isolated development-only sample deals with future pickup windows so local UI
 * previews show realistic Hyderabad listings and allow full end-to-end
 * reservation simulation even without a seeded database.
 * Never used in production builds (gated by import.meta.env.DEV).
 */

const DEV_RES_KEY = 'larder_dev_reservations';
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/**
 * Computes Haversine distance in km between two coordinates.
 * @param {number} lat1
 * @param {number} lng1
 * @param {number} lat2
 * @param {number} lng2
 * @returns {number}
 */
function haversineKm(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const r = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return Number((2 * r * Math.asin(Math.sqrt(a))).toFixed(2));
}

function readDevReservationsRaw() {
  if (!import.meta.env.DEV) return [];
  try {
    const raw = sessionStorage.getItem(DEV_RES_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function writeDevReservationsRaw(list) {
  if (!import.meta.env.DEV) return;
  try {
    sessionStorage.setItem(DEV_RES_KEY, JSON.stringify(list));
  } catch {
    // Ignore storage errors
  }
}

/**
 * Generates fresh development seed deals relative to the current clock.
 * @param {{ lat?: number, lng?: number }} [center]
 * @returns {object[]}
 */
export function getDevSeedListings(center = { lat: 17.4483, lng: 78.3489 }) {
  if (!import.meta.env.DEV) return [];

  const now = Date.now();
  const hour = 3600_000;
  const min = 60_000;
  const activeRes = readDevReservationsRaw().filter((r) => r.status === 'reserved');

  const base = [
    {
      id: 'dev-seed-1',
      title: 'Multigrain Sourdough & Rosemary Focaccia',
      description:
        'Naturally leavened sourdough loaf paired with olive-oil rosemary focaccia baked fresh this afternoon.',
      category: 'bread',
      diet_type: 'veg',
      allergens: ['gluten'],
      image_url: '/images/gallery-1.jpg',
      original_price: 260,
      current_price: 120,
      quantity_left: 4,
      business_name: 'Deccan Oven Bakery',
      business_area: 'Gachibowli',
      business_address: 'DLF Cyber City Rd, Gachibowli, Hyderabad',
      business_lat: 17.4483,
      business_lng: 78.3489,
      business_fssai: '13624011000412',
      fssai_number: '13624011000412',
      made_at: new Date(now - 3 * hour).toISOString(),
      made_at_label: 'Baked 3h ago',
      best_before: new Date(now + 10 * hour).toISOString(),
      pickup_end: new Date(now + 45 * min).toISOString(),
      freshness: { code: 'last_call', label: 'Last call' },
    },
    {
      id: 'dev-seed-2',
      title: 'Butter Croissant & Pistachio Bun Box',
      description:
        'Assorted laminated butter croissants, pain au chocolat, and roasted pistachio morning buns.',
      category: 'pastry',
      diet_type: 'egg',
      allergens: ['gluten', 'dairy', 'egg', 'nuts'],
      image_url: '/images/gallery-2.jpg',
      original_price: 340,
      current_price: 165,
      quantity_left: 3,
      business_name: 'Chai & Crumb Café',
      business_area: 'Madhapur',
      business_address: 'Ayyappa Society Main Rd, Madhapur, Hyderabad',
      business_lat: 17.4486,
      business_lng: 78.3908,
      business_fssai: '13624011000845',
      fssai_number: '13624011000845',
      made_at: new Date(now - 2 * hour).toISOString(),
      made_at_label: 'Baked 2h ago',
      best_before: new Date(now + 8 * hour).toISOString(),
      pickup_end: new Date(now + 95 * min).toISOString(),
      freshness: { code: 'eat_soon', label: 'Eat soon' },
    },
    {
      id: 'dev-seed-3',
      title: 'Dark Chocolate Truffle Slice & Berry Tart',
      description:
        'Single-origin dark chocolate truffle pastry paired with a custard & seasonal berry tart.',
      category: 'cake',
      diet_type: 'egg',
      allergens: ['gluten', 'dairy', 'egg'],
      image_url: '/images/gallery-3.jpg',
      original_price: 380,
      current_price: 180,
      quantity_left: 2,
      business_name: 'Banjara Hills Patisserie',
      business_area: 'Banjara Hills',
      business_address: 'Road No. 12, Banjara Hills, Hyderabad',
      business_lat: 17.4156,
      business_lng: 78.4347,
      business_fssai: '13624011001102',
      fssai_number: '13624011001102',
      made_at: new Date(now - 4 * hour).toISOString(),
      made_at_label: 'Prepared 4h ago',
      best_before: new Date(now + 8 * hour).toISOString(),
      pickup_end: new Date(now + 130 * min).toISOString(),
      freshness: { code: 'fresh', label: 'Fresh' },
    },
    {
      id: 'dev-seed-4',
      title: 'Grilled Paneer Pesto Sourdough Club',
      description:
        'Two-piece toasted sourdough sandwich filled with herb-grilled paneer, basil pesto, and greens.',
      category: 'sandwich',
      diet_type: 'veg',
      allergens: ['gluten', 'dairy'],
      image_url: '/images/gallery-4.jpg',
      original_price: 240,
      current_price: 115,
      quantity_left: 5,
      business_name: 'HITEC Craft Deli',
      business_area: 'HITEC City',
      business_address: 'Inorbit Mall Rd, HITEC City, Hyderabad',
      business_lat: 17.4359,
      business_lng: 78.3826,
      business_fssai: '13624011001498',
      fssai_number: '13624011001498',
      made_at: new Date(now - 2 * hour).toISOString(),
      made_at_label: 'Made 2h ago',
      best_before: new Date(now + 6 * hour).toISOString(),
      pickup_end: new Date(now + 75 * min).toISOString(),
      freshness: { code: 'eat_soon', label: 'Eat soon' },
    },
    {
      id: 'dev-seed-5',
      title: 'Warm Spiced Millet & Roasted Cashew Bowl',
      description:
        'Wholesome foxtail millet cooked with caramelized onions, whole spices, and roasted cashews.',
      category: 'meal',
      diet_type: 'veg',
      allergens: ['nuts'],
      image_url: '/images/gallery-5.jpg',
      original_price: 220,
      current_price: 99,
      quantity_left: 6,
      business_name: 'Madhapur Millet Kitchen',
      business_area: 'Madhapur',
      business_address: '100 Feet Rd, Madhapur, Hyderabad',
      business_lat: 17.4435,
      business_lng: 78.3872,
      business_fssai: '13624011001730',
      fssai_number: '13624011001730',
      made_at: new Date(now - 1 * hour).toISOString(),
      made_at_label: 'Cooked 1h ago',
      best_before: new Date(now + 6 * hour).toISOString(),
      pickup_end: new Date(now + 150 * min).toISOString(),
      freshness: { code: 'fresh', label: 'Fresh' },
    },
    {
      id: 'dev-seed-6',
      title: 'Closing-Time Bakery Box & Iced Coffee',
      description:
        'Curated kraft box with two pastries, a wrapped sourdough sandwich, and a chilled cold brew bottle.',
      category: 'pastry',
      diet_type: 'veg',
      allergens: ['gluten', 'dairy'],
      image_url: '/images/gallery-6.jpg',
      original_price: 320,
      current_price: 149,
      quantity_left: 3,
      business_name: 'Gachibowli Crust & Loaf',
      business_area: 'Gachibowli',
      business_address: 'Telecom Nagar, Gachibowli, Hyderabad',
      business_lat: 17.4401,
      business_lng: 78.3596,
      business_fssai: '13624011002011',
      fssai_number: '13624011002011',
      made_at: new Date(now - 3 * hour).toISOString(),
      made_at_label: 'Baked 3h ago',
      best_before: new Date(now + 8 * hour).toISOString(),
      pickup_end: new Date(now + 55 * min).toISOString(),
      freshness: { code: 'last_call', label: 'Last call' },
    },
  ];

  return base.map((item) => {
    const reservedQty = activeRes
      .filter((r) => r.listing_id === item.id)
      .reduce((sum, r) => sum + Number(r.quantity || 0), 0);
    return {
      ...item,
      quantity_left: Math.max(0, item.quantity_left - reservedQty),
      distance_km: haversineKm(
        center.lat ?? 17.4483,
        center.lng ?? 78.3489,
        item.business_lat,
        item.business_lng
      ),
    };
  });
}

/**
 * Finds a single development seed listing by ID.
 * @param {string} id
 * @returns {object | null}
 */
export function getDevSeedListingById(id) {
  if (!import.meta.env.DEV || !id?.startsWith('dev-seed-')) return null;
  return getDevSeedListings().find((item) => item.id === id) || null;
}

/**
 * Simulates an atomic reservation for a dev-seed listing and stores it in sessionStorage.
 * @param {string} id
 * @param {number} quantity
 * @returns {object}
 */
export function reserveDevSeedListing(id, quantity) {
  const item = getDevSeedListingById(id);
  if (!item) throw new Error('Listing unavailable');
  const qty = Number(quantity);
  if (!Number.isInteger(qty) || qty < 1 || qty > item.quantity_left) {
    throw new Error('Requested quantity is no longer available');
  }

  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  const pickupCode = Array.from(bytes, (b) => CODE_ALPHABET[b % CODE_ALPHABET.length]).join('');

  const reservation = {
    id: `dev-res-${Date.now()}`,
    listing_id: item.id,
    title: item.title,
    business_name: item.business_name,
    business_fssai: item.business_fssai,
    original_price: item.original_price,
    price_locked: item.current_price,
    quantity: qty,
    pickup_code: pickupCode,
    pickup_end: item.pickup_end,
    status: 'reserved',
    created_at: new Date().toISOString(),
  };

  const existing = readDevReservationsRaw();
  writeDevReservationsRaw([reservation, ...existing]);
  return reservation;
}

/**
 * Returns development seed reservations stored in sessionStorage.
 * @returns {object[]}
 */
export function getDevSeedReservations() {
  return readDevReservationsRaw();
}

/**
 * Cancels a development seed reservation stored in sessionStorage.
 * @param {string} id
 */
export function cancelDevSeedReservation(id) {
  const existing = readDevReservationsRaw();
  writeDevReservationsRaw(existing.map((r) => (r.id === id ? { ...r, status: 'cancelled' } : r)));
}
