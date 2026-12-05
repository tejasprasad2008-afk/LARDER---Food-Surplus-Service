import { z } from 'zod';
import {
  cancelReservationTransaction,
  createAtomicReservation,
  findPublicListingById,
  findPublicListings,
  findReservationForCancel,
  findReservationsByCustomerId,
  getTotalMealsRescued,
} from '../data/customerData.js';
import { AppError } from '../utils/AppError.js';
import { formatMadeAt, getFreshnessStatus } from '../utils/freshness.js';
import { generatePickupCode } from '../utils/pickupCode.js';
import { computeCurrentPrice } from '../utils/pricing.js';
import { createPaymentIntent, refundPayment } from './payments.js';

const DEFAULT_HYDERABAD_LAT = 17.4435;
const DEFAULT_HYDERABAD_LNG = 78.3772;

const browseSchema = z.object({
  lat: z.coerce.number().min(-90).max(90).default(DEFAULT_HYDERABAD_LAT),
  lng: z.coerce.number().min(-180).max(180).default(DEFAULT_HYDERABAD_LNG),
  radius: z.coerce.number().min(0.5).max(50).default(15),
  diet: z.enum(['veg', 'egg', 'non-veg']).optional(),
  category: z.enum(['bread', 'pastry', 'cake', 'sandwich', 'meal', 'other']).optional(),
  maxPrice: z.coerce.number().int().positive().optional(),
  pickupBefore: z.coerce.date().optional(),
  budget: z.enum(['true', 'false']).optional(),
  sort: z.enum(['distance', 'price_asc', 'ending_soon']).default('distance'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

const reserveSchema = z.object({
  listingId: z.string().uuid('Invalid listing ID'),
  quantity: z.coerce.number().int().min(1).max(10),
});

const uuidSchema = z.string().uuid('Invalid ID');

/**
 * Enriches a raw listing row with computed current price and freshness labels.
 * @param {object} row
 * @param {Date} [now]
 * @returns {object}
 */
function enrichListing(row, now = new Date()) {
  const currentPrice = computeCurrentPrice({
    startPrice: row.start_price,
    floorPrice: row.floor_price,
    dropStart: row.drop_start,
    pickupEnd: row.pickup_end,
    now,
  });
  const freshness = getFreshnessStatus({
    bestBefore: row.best_before,
    pickupEnd: row.pickup_end,
    now,
  });
  return {
    ...row,
    current_price: currentPrice,
    made_at_label: formatMadeAt(row.made_at, now),
    freshness,
    distance_km: row.distance_km !== undefined ? Number(row.distance_km.toFixed(2)) : undefined,
  };
}

/**
 * Browses nearby live deals with dynamic pricing, filtering, sorting, and impact count.
 * @param {Record<string, unknown>} query
 */
export async function browsePublicListings(query) {
  const parsed = browseSchema.safeParse(query);
  if (!parsed.success) {
    throw new AppError('Invalid browse filters', 400, 'VALIDATION_ERROR', parsed.error.flatten());
  }

  const f = parsed.data;
  const rows = await findPublicListings({
    lat: f.lat,
    lng: f.lng,
    radiusKm: f.radius,
    diet: f.diet,
    category: f.category,
    maxPrice: f.maxPrice,
    pickupBefore: f.pickupBefore,
    limit: f.limit,
    offset: (f.page - 1) * f.limit,
  });

  const now = new Date();
  let listings = rows.map((row) => enrichListing(row, now));

  if (f.maxPrice !== undefined) {
    listings = listings.filter((l) => l.current_price <= f.maxPrice);
  }
  if (f.budget === 'true' || f.sort === 'price_asc') {
    listings.sort((a, b) => a.current_price - b.current_price);
  } else if (f.sort === 'ending_soon') {
    listings.sort((a, b) => new Date(a.pickup_end) - new Date(b.pickup_end));
  }

  const mealsRescued = await getTotalMealsRescued();
  return { listings, mealsRescued };
}

/**
 * Fetches a single live listing with business FSSAI, address, and dynamic price.
 * @param {string} listingId
 */
export async function getPublicListingDetail(listingId) {
  if (!uuidSchema.safeParse(listingId).success) {
    throw new AppError('Invalid listing ID', 400, 'VALIDATION_ERROR');
  }
  const row = await findPublicListingById(listingId);
  if (!row) {
    throw new AppError('Listing is unavailable or expired', 404, 'NOT_FOUND');
  }
  return enrichListing(row);
}

/**
 * Atomically reserves quantity of a live listing, locking price server-side.
 * @param {object} params
 * @param {string} params.customerId
 * @param {unknown} params.body
 * @param {string} [params.idempotencyKey]
 */
export async function createCustomerReservation({ customerId, body, idempotencyKey }) {
  const parsed = reserveSchema.safeParse(body);
  if (!parsed.success) {
    throw new AppError('Validation failed', 400, 'VALIDATION_ERROR', parsed.error.flatten());
  }

  const { reservation, idempotentHit } = await createAtomicReservation({
    listingId: parsed.data.listingId,
    customerId,
    quantity: parsed.data.quantity,
    computePriceFn: computeCurrentPrice,
    generateCodeFn: generatePickupCode,
    idempotencyKey,
  });

  if (!reservation) {
    throw new AppError(
      'This item is sold out, expired, or does not have enough quantity left.',
      409,
      'UNAVAILABLE'
    );
  }

  const payment = await createPaymentIntent({
    amountInr: reservation.price_locked * reservation.quantity,
    reservationRef: reservation.id,
  });

  return { reservation, payment, idempotentHit };
}

/**
 * Lists paginated reservations for the authenticated customer.
 * @param {object} params
 * @param {string} params.customerId
 * @param {number} [params.page=1]
 * @param {number} [params.limit=20]
 */
export async function getMyReservations({ customerId, page = 1, limit = 20 }) {
  const safeLimit = Math.min(Math.max(1, Number(limit) || 20), 50);
  const safePage = Math.max(1, Number(page) || 1);
  return findReservationsByCustomerId({
    customerId,
    limit: safeLimit,
    offset: (safePage - 1) * safeLimit,
  });
}

/**
 * Cancels a customer's reservation if within the business's cancellation cut-off.
 * @param {object} params
 * @param {string} params.customerId
 * @param {string} params.reservationId
 */
export async function cancelCustomerReservation({ customerId, reservationId }) {
  if (!uuidSchema.safeParse(reservationId).success) {
    throw new AppError('Invalid reservation ID', 400, 'VALIDATION_ERROR');
  }

  const existing = await findReservationForCancel(reservationId);
  if (!existing) throw new AppError('Reservation not found', 404, 'NOT_FOUND');
  if (existing.customer_id !== customerId) {
    throw new AppError('You do not own this reservation', 403, 'FORBIDDEN');
  }
  if (existing.status !== 'reserved') {
    throw new AppError('Only active reservations can be cancelled', 400, 'INVALID_STATE');
  }

  const cutoffMs = existing.cancel_cutoff_minutes * 60_000;
  const deadlineMs = new Date(existing.pickup_end).getTime() - cutoffMs;
  if (Date.now() > deadlineMs) {
    throw new AppError(
      `Cancellation cut-off (${existing.cancel_cutoff_minutes} min before pickup end) has passed`,
      400,
      'CUTOFF_PASSED'
    );
  }

  const cancelled = await cancelReservationTransaction({ reservationId, customerId });
  if (!cancelled) {
    throw new AppError('Could not cancel reservation', 409, 'INVALID_STATE');
  }

  await refundPayment(`COUNTER-${reservationId}`);
  return cancelled;
}
