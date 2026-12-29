/**
 * In-browser stand-in for the Express API, used only in mock mode. Implements the
 * same routes and response shapes, persisting to localStorage so the customer and
 * kitchen sides of one browser see the same orders.
 */
import { computeCurrentPrice } from '../../../server/src/utils/pricing.js';
import { formatMadeAt, getFreshnessStatus } from '../../../server/src/utils/freshness.js';
import { BUSINESSES, DEMO_CUSTOMER, DEMO_KITCHEN, HISTORY, LISTINGS } from './seed.js';

const DB_KEY = 'larder_mock_db_v1';
const CODE_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
const MIN = 60_000;
const DAY = 24 * 60 * MIN;

const fail = (message) => {
  throw new Error(message);
};
const iso = (ms) => new Date(ms).toISOString();
const newId = (prefix) => `${prefix}-${crypto.randomUUID().slice(0, 8)}`;

function pickupCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  return Array.from(bytes, (b) => CODE_ALPHABET[b % CODE_ALPHABET.length]).join('');
}

function windowFor(endsInMin, now) {
  return {
    made_at: iso(now - 150 * MIN),
    drop_start: iso(now - 30 * MIN),
    pickup_start: iso(now - 30 * MIN),
    pickup_end: iso(now + endsInMin * MIN),
    best_before: iso(now + (endsInMin + 360) * MIN),
  };
}

function seedDb(now) {
  const listings = LISTINGS.map(
    ([
      id,
      businessId,
      title,
      category,
      diet,
      allergens,
      image,
      original,
      start,
      floor,
      qty,
      ends,
      description,
    ]) => ({
      id,
      business_id: businessId,
      title,
      description,
      category,
      diet_type: diet,
      allergens,
      image_url: image,
      original_price: original,
      start_price: start,
      floor_price: floor,
      quantity_total: qty,
      quantity_left: qty,
      status: 'live',
      ends_in_min: ends,
      created_at: iso(now),
      ...windowFor(ends, now),
    })
  );

  const reservations = HISTORY.map(
    ([listingId, customerId, quantity, daysAgo, status, paid], i) => ({
      id: `mock-r${i + 1}`,
      listing_id: listingId,
      customer_id: customerId,
      quantity,
      price_locked: paid,
      pickup_code: pickupCode(),
      status,
      created_at: iso(now - daysAgo * DAY),
      collected_at: status === 'collected' ? iso(now - daysAgo * DAY + 60 * MIN) : null,
      pickup_end: iso(now - daysAgo * DAY + 120 * MIN),
    })
  );

  // One open order from another customer so the kitchen has something to verify.
  const open = listings[0];
  open.quantity_left -= 1;
  reservations.unshift({
    id: 'mock-r-open',
    listing_id: open.id,
    customer_id: 'mock-c2',
    quantity: 1,
    price_locked: 130,
    pickup_code: 'LARDER',
    status: 'reserved',
    created_at: iso(now - 20 * MIN),
    collected_at: null,
    pickup_end: open.pickup_end,
  });

  return { businesses: structuredClone(BUSINESSES), listings, reservations, templates: [] };
}

/** Loads the store, restocking expired seed listings and expiring missed pickups. */
function load(now = Date.now()) {
  let db = null;
  try {
    db = JSON.parse(localStorage.getItem(DB_KEY));
  } catch {
    // Corrupt store: reseed below
  }
  if (!db) db = seedDb(now);

  db.listings.forEach((l) => {
    if (l.ends_in_min && Date.parse(l.pickup_end) <= now) {
      Object.assign(l, windowFor(l.ends_in_min, now), {
        quantity_left: l.quantity_total,
        status: 'live',
      });
    }
  });
  db.reservations.forEach((r) => {
    if (r.status === 'reserved' && Date.parse(r.pickup_end) <= now) r.status = 'no_show';
  });
  save(db);
  return db;
}

function save(db) {
  localStorage.setItem(DB_KEY, JSON.stringify(db));
}

/** Clears all demo orders and listings back to the seed. */
export function resetMockData() {
  localStorage.removeItem(DB_KEY);
}

const businessOf = (db, listing) => db.businesses.find((b) => b.id === listing.business_id);

function distanceKm(aLat, aLng, bLat, bLng) {
  const rad = (d) => (d * Math.PI) / 180;
  const h =
    Math.sin(rad(bLat - aLat) / 2) ** 2 +
    Math.cos(rad(aLat)) * Math.cos(rad(bLat)) * Math.sin(rad(bLng - aLng) / 2) ** 2;
  return Number((2 * 6371 * Math.asin(Math.sqrt(h))).toFixed(2));
}

function publicListing(db, l, now = new Date()) {
  const b = businessOf(db, l);
  return {
    ...l,
    business_name: b.name,
    business_area: b.area,
    business_address: b.address,
    business_lat: b.lat,
    business_lng: b.lng,
    business_fssai: b.fssai_number,
    cancel_cutoff_minutes: b.cancel_cutoff_minutes,
    current_price: computeCurrentPrice({
      startPrice: l.start_price,
      floorPrice: l.floor_price,
      dropStart: l.drop_start,
      pickupEnd: l.pickup_end,
      now,
    }),
    made_at_label: formatMadeAt(l.made_at, now),
    freshness: getFreshnessStatus({ bestBefore: l.best_before, pickupEnd: l.pickup_end, now }),
  };
}

const isAvailable = (l) =>
  l.status === 'live' && l.quantity_left > 0 && Date.parse(l.pickup_end) > Date.now();

function joinedReservation(db, r) {
  const l = db.listings.find((x) => x.id === r.listing_id);
  const b = businessOf(db, l);
  return {
    ...r,
    listing_title: l.title,
    original_price: l.original_price,
    business_name: b.name,
    business_address: b.address,
    business_lat: b.lat,
    business_lng: b.lng,
    business_fssai: b.fssai_number,
    cancel_cutoff_minutes: b.cancel_cutoff_minutes,
    customer_name: r.customer_id === DEMO_CUSTOMER.id ? DEMO_CUSTOMER.display_name : 'Guest',
  };
}

function browse(db, query) {
  const lat = Number(query.get('lat') || 17.4483);
  const lng = Number(query.get('lng') || 78.3489);
  const radius = Number(query.get('radius') || 15);
  const sort = query.get('budget') === 'true' ? 'price_asc' : query.get('sort') || 'distance';

  const listings = db.listings
    .filter(isAvailable)
    .map((l) => publicListing(db, l))
    .map((l) => ({ ...l, distance_km: distanceKm(lat, lng, l.business_lat, l.business_lng) }))
    .filter(
      (l) =>
        l.distance_km <= radius &&
        (!query.get('diet') || l.diet_type === query.get('diet')) &&
        (!query.get('category') || l.category === query.get('category')) &&
        (query.get('budget') !== 'true' || l.current_price <= 150)
    )
    .sort((a, b) => {
      if (sort === 'price_asc') return a.current_price - b.current_price;
      if (sort === 'ending_soon') return Date.parse(a.pickup_end) - Date.parse(b.pickup_end);
      return a.distance_km - b.distance_km;
    })
    .slice(0, Number(query.get('limit') || 20));

  const mealsRescued = db.reservations
    .filter((r) => r.status === 'collected')
    .reduce((sum, r) => sum + r.quantity, 0);

  return { listings, mealsRescued };
}

function reserve(db, user, body, idempotencyKey) {
  const hit = db.reservations.find(
    (r) => r.customer_id === user.id && idempotencyKey && r.idempotency_key === idempotencyKey
  );
  if (hit) return { reservation: joinedReservation(db, hit), idempotentHit: true };

  const l = db.listings.find((x) => x.id === body.listingId);
  const qty = Number(body.quantity);
  if (!Number.isInteger(qty) || qty < 1 || qty > 10) fail('Choose a quantity from 1 to 10.');
  if (!l || !isAvailable(l) || qty > l.quantity_left) {
    fail('This item is sold out, expired, or does not have enough quantity left.');
  }

  const reservation = {
    id: newId('mock-res'),
    listing_id: l.id,
    customer_id: user.id,
    quantity: qty,
    price_locked: publicListing(db, l).current_price,
    pickup_code: pickupCode(),
    status: 'reserved',
    created_at: iso(Date.now()),
    collected_at: null,
    pickup_end: l.pickup_end,
    idempotency_key: idempotencyKey,
  };
  l.quantity_left -= qty;
  if (l.quantity_left === 0) l.status = 'sold_out';
  db.reservations.unshift(reservation);
  return { reservation: joinedReservation(db, reservation), idempotentHit: false };
}

function cancel(db, user, id) {
  const r = db.reservations.find((x) => x.id === id && x.customer_id === user.id);
  if (!r) fail('Reservation not found');
  if (r.status !== 'reserved') fail('Only active reservations can be cancelled');
  const l = db.listings.find((x) => x.id === r.listing_id);
  const cutoff = businessOf(db, l).cancel_cutoff_minutes;
  if (Date.now() > Date.parse(r.pickup_end) - cutoff * MIN) {
    fail(`Cancellation cut-off (${cutoff} min before pickup end) has passed`);
  }
  r.status = 'cancelled';
  l.quantity_left += r.quantity;
  if (l.status === 'sold_out') l.status = 'live';
  return joinedReservation(db, r);
}

function analytics(db, business, query) {
  const from = Date.parse(query.get('from')) || Date.now() - 30 * DAY;
  const to = Date.parse(query.get('to')) || Date.now();
  const mine = db.listings.filter((l) => l.business_id === business.id);
  const orders = db.reservations
    .map((r) => joinedReservation(db, r))
    .filter(
      (r) =>
        mine.some((l) => l.id === r.listing_id) &&
        Date.parse(r.created_at) >= from &&
        Date.parse(r.created_at) <= to
    );
  const collected = orders.filter((r) => r.status === 'collected');
  const noShows = orders.filter((r) => r.status === 'no_show').length;
  const sum = (rows, fn) => rows.reduce((total, r) => total + fn(r), 0);
  const items = sum(collected, (r) => r.quantity);
  const listed = sum(mine, (l) => l.quantity_total);

  const trend = {};
  const best = {};
  collected.forEach((r) => {
    const d = new Date(r.created_at);
    if (query.get('groupBy') === 'week') d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    const period = d.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
    trend[period] ||= { period, items_rescued: 0, revenue_inr: 0 };
    trend[period].items_rescued += r.quantity;
    trend[period].revenue_inr += r.quantity * r.price_locked;
    best[r.listing_id] ||= {
      id: r.listing_id,
      title: r.listing_title,
      units_rescued: 0,
      revenue_inr: 0,
    };
    best[r.listing_id].units_rescued += r.quantity;
    best[r.listing_id].revenue_inr += r.quantity * r.price_locked;
  });

  return {
    itemsRescued: items,
    revenueInr: sum(collected, (r) => r.quantity * r.price_locked),
    originalValueRecoveredInr: sum(collected, (r) => r.quantity * r.original_price),
    sellThroughRate: listed ? Math.min(100, Math.round((items / listed) * 100)) : 0,
    noShowRate:
      collected.length + noShows ? Math.round((noShows / (collected.length + noShows)) * 100) : 0,
    bestSellers: Object.values(best)
      .sort((a, b) => b.units_rescued - a.units_rescued)
      .slice(0, 5),
    trend: Object.values(trend).sort((a, b) => a.period.localeCompare(b.period)),
  };
}

function createListing(db, business, d) {
  const start = Number(d.startPrice);
  const floor = Number(d.floorPrice);
  const original = Number(d.originalPrice);
  if (floor > start || start > original) {
    fail('Prices must satisfy: floorPrice <= startPrice <= originalPrice');
  }
  if (Date.parse(d.pickupEnd) <= Date.parse(d.pickupStart)) {
    fail('Pickup end must be after pickup start');
  }
  const listing = {
    id: newId('mock-l'),
    business_id: business.id,
    title: d.title,
    description: d.description || '',
    category: d.category,
    diet_type: d.dietType,
    allergens: d.allergens || [],
    image_url: d.imageUrl || null,
    original_price: original,
    start_price: start,
    floor_price: floor,
    quantity_total: Number(d.quantityTotal),
    quantity_left: Number(d.quantityTotal),
    status: 'live',
    created_at: iso(Date.now()),
    made_at: d.madeAt,
    drop_start: d.pickupStart,
    pickup_start: d.pickupStart,
    pickup_end: d.pickupEnd,
    best_before: d.bestBefore,
  };
  db.listings.unshift(listing);
  return listing;
}

/** Kitchen-only routes. Returns undefined when the path does not match. */
function kitchenRoute(db, user, method, path, query, body) {
  if (user?.role !== 'business') fail('Sign in with a kitchen account.');
  const business = db.businesses.find((b) => b.owner_id === user.id);
  const mine = db.listings.filter((l) => l.business_id === business.id);
  const owned = (id) => mine.find((l) => l.id === id) || fail('Listing not found');
  const orders = () =>
    db.reservations
      .filter((r) => mine.some((l) => l.id === r.listing_id))
      .map((r) => joinedReservation(db, r));

  if (path === '/business/me') {
    if (method === 'PUT') {
      Object.assign(business, {
        name: body.name,
        address: body.address,
        phone: body.phone,
        fssai_number: body.fssaiNumber,
        cancel_cutoff_minutes: body.cancelCutoffMinutes,
      });
    }
    return { business };
  }
  if (path === '/business/listings') return { listings: mine };
  if (path === '/business/reservations') return { reservations: orders() };
  if (path === '/business/analytics') return analytics(db, business, query);
  if (path === '/business/templates') {
    if (method !== 'POST') return { templates: db.templates };
    const template = { id: newId('mock-t'), name: body.name, payload: body.payload };
    db.templates.unshift(template);
    return { template };
  }
  if (path === '/business/upload') {
    return { imageUrl: `data:${body.mimeType};base64,${body.base64}` };
  }
  if (path === '/business/draft-from-photo') return { available: false };
  if (path === '/pickup/verify') {
    const code = String(body.pickupCode || '').toUpperCase();
    const r = db.reservations.find(
      (x) =>
        x.pickup_code === code && x.status === 'reserved' && mine.some((l) => l.id === x.listing_id)
    );
    if (!r) fail('No active reservation found for this pickup code');
    r.status = 'collected';
    r.collected_at = iso(Date.now());
    return { reservation: joinedReservation(db, r) };
  }
  if (path === '/listings' && method === 'POST') {
    return { listing: createListing(db, business, body) };
  }

  const repeat = path.match(/^\/listings\/([^/]+)\/repeat$/);
  if (repeat) {
    const src = owned(repeat[1]);
    const now = Date.now();
    const copy = {
      ...src,
      ...windowFor(180, now),
      id: newId('mock-l'),
      ends_in_min: undefined,
      quantity_left: src.quantity_total,
      status: 'live',
      created_at: iso(now),
    };
    db.listings.unshift(copy);
    return { listing: copy };
  }

  const patch = path.match(/^\/listings\/([^/]+)$/);
  if (patch && method === 'PATCH') {
    const l = owned(patch[1]);
    if (body.quantityLeft !== undefined) {
      l.quantity_left = body.quantityLeft;
      l.quantity_total = Math.max(l.quantity_total, body.quantityLeft);
      if (l.quantity_left > 0 && l.status === 'sold_out') l.status = 'live';
    }
    if (body.status) l.status = body.status;
    return { listing: l };
  }
  return undefined;
}

/**
 * Handles one API call. Same contract as `apiRequest`: resolves to the `data`
 * payload or throws an Error with a user-facing message.
 * @param {string} url - API path with optional query string.
 * @param {{ method?: string, body?: string, headers?: Record<string, string> }} options
 * @param {object | null} user - Signed-in demo user.
 */
export function mockRequest(url, options, user) {
  const method = options.method || 'GET';
  const [path, search] = url.split('?');
  const query = new URLSearchParams(search);
  const body = options.body ? JSON.parse(options.body) : {};
  const db = load();
  let data;

  const detail = path.match(/^\/listings\/([^/]+)$/);
  const cancelMatch = path.match(/^\/reservations\/([^/]+)\/cancel$/);

  if (path === '/listings' && method === 'GET') {
    data = browse(db, query);
  } else if (detail && method === 'GET') {
    const l = db.listings.find((x) => x.id === detail[1]);
    if (!l || !isAvailable(l)) fail('Listing is unavailable or expired');
    data = { listing: publicListing(db, l) };
  } else if (path === '/auth/me') {
    data = { profile: user };
  } else if (path.startsWith('/reservations')) {
    if (user?.role !== 'customer') fail('Sign in with a customer account.');
    if (path === '/reservations' && method === 'POST') {
      data = reserve(db, user, body, options.headers?.['Idempotency-Key']);
    } else if (path === '/reservations/mine') {
      data = {
        reservations: db.reservations
          .filter((r) => r.customer_id === user.id)
          .map((r) => joinedReservation(db, r)),
      };
    } else if (cancelMatch) {
      data = { reservation: cancel(db, user, cancelMatch[1]) };
    }
  } else if (path === '/account' && method === 'DELETE') {
    resetMockData();
    return {};
  } else {
    data = kitchenRoute(db, user, method, path, query, body);
  }

  if (data === undefined) fail('Route not found');
  save(db);
  return structuredClone(data);
}

export { DEMO_CUSTOMER, DEMO_KITCHEN };
