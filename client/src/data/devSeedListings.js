/**
 * Isolated development-only sample deals with future pickup windows so local UI
 * previews show realistic Hyderabad listings even without a seeded database.
 * Never used in production builds (gated by import.meta.env.DEV).
 */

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

  const base = [
    {
      id: 'dev-seed-1',
      title: 'Multigrain Sourdough & Rosemary Focaccia',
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
      fssai_number: '13624011000412',
      made_at: new Date(now - 3 * hour).toISOString(),
      made_at_label: 'Baked 3h ago',
      pickup_end: new Date(now + 45 * min).toISOString(),
      freshness: { code: 'last_call', label: 'Last call' },
    },
    {
      id: 'dev-seed-2',
      title: 'Butter Croissant & Pistachio Bun Box',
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
      fssai_number: '13624011000845',
      made_at: new Date(now - 2 * hour).toISOString(),
      made_at_label: 'Baked 2h ago',
      pickup_end: new Date(now + 95 * min).toISOString(),
      freshness: { code: 'eat_soon', label: 'Eat soon' },
    },
    {
      id: 'dev-seed-3',
      title: 'Dark Chocolate Truffle Slice & Berry Tart',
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
      fssai_number: '13624011001102',
      made_at: new Date(now - 4 * hour).toISOString(),
      made_at_label: 'Prepared 4h ago',
      pickup_end: new Date(now + 130 * min).toISOString(),
      freshness: { code: 'fresh', label: 'Fresh' },
    },
    {
      id: 'dev-seed-4',
      title: 'Grilled Paneer Pesto Sourdough Club',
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
      fssai_number: '13624011001498',
      made_at: new Date(now - 2 * hour).toISOString(),
      made_at_label: 'Made 2h ago',
      pickup_end: new Date(now + 75 * min).toISOString(),
      freshness: { code: 'eat_soon', label: 'Eat soon' },
    },
    {
      id: 'dev-seed-5',
      title: 'Warm Spiced Millet & Roasted Cashew Bowl',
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
      fssai_number: '13624011001730',
      made_at: new Date(now - 1 * hour).toISOString(),
      made_at_label: 'Cooked 1h ago',
      pickup_end: new Date(now + 150 * min).toISOString(),
      freshness: { code: 'fresh', label: 'Fresh' },
    },
    {
      id: 'dev-seed-6',
      title: 'Closing-Time Bakery Box & Iced Coffee',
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
      fssai_number: '13624011002011',
      made_at: new Date(now - 3 * hour).toISOString(),
      made_at_label: 'Baked 3h ago',
      pickup_end: new Date(now + 55 * min).toISOString(),
      freshness: { code: 'last_call', label: 'Last call' },
    },
  ];

  return base.map((item) => ({
    ...item,
    distance_km: haversineKm(
      center.lat ?? 17.4483,
      center.lng ?? 78.3489,
      item.business_lat,
      item.business_lng
    ),
  }));
}
