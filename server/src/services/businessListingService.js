import { z } from 'zod';
import { findBusinessByOwnerId } from '../data/businessData.js';
import {
  findListingsByBusinessId,
  findListingWithOwner,
  insertListing,
  updateListingById,
} from '../data/listingData.js';
import { AppError } from '../utils/AppError.js';

const createListingSchema = z
  .object({
    title: z.string().trim().min(2, 'Title is required').max(100),
    description: z.string().trim().max(400).default(''),
    category: z.enum(['bread', 'pastry', 'cake', 'sandwich', 'meal', 'other']),
    dietType: z.enum(['veg', 'egg', 'non-veg']),
    allergens: z.array(z.string().trim().max(30)).max(10).default([]),
    imageUrl: z.string().url().nullable().optional(),
    originalPrice: z.coerce.number().int().positive(),
    startPrice: z.coerce.number().int().positive().optional(),
    floorPrice: z.coerce.number().int().positive().optional(),
    quantityTotal: z.coerce.number().int().min(1).max(500),
    madeAt: z.coerce.date(),
    bestBefore: z.coerce.date(),
    pickupStart: z.coerce.date(),
    pickupEnd: z.coerce.date(),
    dropStart: z.coerce.date().optional(),
  })
  .refine((d) => d.pickupEnd > d.pickupStart, {
    message: 'Pickup end must be after pickup start',
  })
  .refine((d) => d.bestBefore >= d.pickupStart, {
    message: 'Best-before time must not be before pickup start',
  });

const updateListingSchema = z.object({
  quantityLeft: z.coerce.number().int().min(0).max(500).optional(),
  status: z.enum(['live', 'paused']).optional(),
  startPrice: z.coerce.number().int().positive().optional(),
  floorPrice: z.coerce.number().int().positive().optional(),
});

const uuidSchema = z.string().uuid('Invalid listing ID');

/**
 * Ensures the caller owns a verified business before publishing listings.
 * @param {string} ownerId
 * @returns {Promise<object>}
 */
async function requireVerifiedBusiness(ownerId) {
  const business = await findBusinessByOwnerId(ownerId);
  if (!business) {
    throw new AppError('Complete your business profile first', 403, 'BUSINESS_REQUIRED');
  }
  if (!business.verified) {
    throw new AppError(
      'Your business is pending verification and cannot publish listings yet',
      403,
      'BUSINESS_UNVERIFIED'
    );
  }
  return business;
}

/**
 * Lists paginated listings owned by the authenticated business.
 * @param {object} params
 * @param {string} params.ownerId
 * @param {number} [params.page=1]
 * @param {number} [params.limit=20]
 */
export async function listMyBusinessListings({ ownerId, page = 1, limit = 20 }) {
  const business = await findBusinessByOwnerId(ownerId);
  if (!business) return [];
  const safeLimit = Math.min(Math.max(1, Number(limit) || 20), 50);
  const safePage = Math.max(1, Number(page) || 1);
  return findListingsByBusinessId({
    businessId: business.id,
    limit: safeLimit,
    offset: (safePage - 1) * safeLimit,
  });
}

/**
 * Creates a new live listing for a verified business, applying sensible <30s defaults.
 * @param {object} params
 * @param {string} params.ownerId
 * @param {unknown} params.body
 */
export async function createBusinessListing({ ownerId, body }) {
  const business = await requireVerifiedBusiness(ownerId);
  const parsed = createListingSchema.safeParse(body);
  if (!parsed.success) {
    throw new AppError('Validation failed', 400, 'VALIDATION_ERROR', parsed.error.flatten());
  }

  const d = parsed.data;
  const startPrice = d.startPrice ?? Math.max(1, Math.round(d.originalPrice * 0.65));
  const floorPrice = d.floorPrice ?? Math.max(1, Math.round(d.originalPrice * 0.4));
  if (startPrice > d.originalPrice || floorPrice > startPrice) {
    throw new AppError(
      'Prices must satisfy: floorPrice <= startPrice <= originalPrice',
      400,
      'VALIDATION_ERROR'
    );
  }

  return insertListing({
    businessId: business.id,
    title: d.title,
    description: d.description,
    category: d.category,
    dietType: d.dietType,
    allergens: d.allergens,
    imageUrl: d.imageUrl || null,
    originalPrice: d.originalPrice,
    startPrice,
    floorPrice,
    quantityTotal: d.quantityTotal,
    madeAt: d.madeAt,
    bestBefore: d.bestBefore,
    dropStart: d.dropStart ?? d.pickupStart,
    pickupStart: d.pickupStart,
    pickupEnd: d.pickupEnd,
    status: 'live',
  });
}

/**
 * Updates live quantity, pause/resume status, or prices for an owned listing.
 * @param {object} params
 * @param {string} params.ownerId
 * @param {string} params.listingId
 * @param {unknown} params.body
 */
export async function updateBusinessListing({ ownerId, listingId, body }) {
  if (!uuidSchema.safeParse(listingId).success) {
    throw new AppError('Invalid listing ID', 400, 'VALIDATION_ERROR');
  }
  const existing = await findListingWithOwner(listingId);
  if (!existing) throw new AppError('Listing not found', 404, 'NOT_FOUND');
  if (existing.owner_id !== ownerId) {
    throw new AppError('You do not own this listing', 403, 'FORBIDDEN');
  }

  const parsed = updateListingSchema.safeParse(body);
  if (!parsed.success) {
    throw new AppError('Validation failed', 400, 'VALIDATION_ERROR', parsed.error.flatten());
  }

  return updateListingById({
    listingId,
    businessId: existing.business_id,
    ...parsed.data,
  });
}

/**
 * Repeats an existing listing with today's shifted timestamps ("Repeat yesterday's listing").
 * @param {object} params
 * @param {string} params.ownerId
 * @param {string} params.listingId
 */
export async function repeatBusinessListing({ ownerId, listingId }) {
  if (!uuidSchema.safeParse(listingId).success) {
    throw new AppError('Invalid listing ID', 400, 'VALIDATION_ERROR');
  }
  await requireVerifiedBusiness(ownerId);
  const existing = await findListingWithOwner(listingId);
  if (!existing) throw new AppError('Listing not found', 404, 'NOT_FOUND');
  if (existing.owner_id !== ownerId) {
    throw new AppError('You do not own this listing', 403, 'FORBIDDEN');
  }

  const now = new Date();
  const pickupDurationMs = Math.max(
    60 * 60 * 1000,
    new Date(existing.pickup_end).getTime() - new Date(existing.pickup_start).getTime()
  );
  const bestBeforeOffsetMs = Math.max(
    pickupDurationMs,
    new Date(existing.best_before).getTime() - new Date(existing.pickup_start).getTime()
  );

  return insertListing({
    businessId: existing.business_id,
    title: existing.title,
    description: existing.description,
    category: existing.category,
    dietType: existing.diet_type,
    allergens: existing.allergens,
    imageUrl: existing.image_url,
    originalPrice: existing.original_price,
    startPrice: existing.start_price,
    floorPrice: existing.floor_price,
    quantityTotal: existing.quantity_total,
    madeAt: now,
    bestBefore: new Date(now.getTime() + bestBeforeOffsetMs),
    dropStart: now,
    pickupStart: now,
    pickupEnd: new Date(now.getTime() + pickupDurationMs),
    status: 'live',
  });
}

/**
 * Cancels an owned listing.
 * @param {object} params
 * @param {string} params.ownerId
 * @param {string} params.listingId
 */
export async function cancelBusinessListing({ ownerId, listingId }) {
  if (!uuidSchema.safeParse(listingId).success) {
    throw new AppError('Invalid listing ID', 400, 'VALIDATION_ERROR');
  }
  const existing = await findListingWithOwner(listingId);
  if (!existing) throw new AppError('Listing not found', 404, 'NOT_FOUND');
  if (existing.owner_id !== ownerId) {
    throw new AppError('You do not own this listing', 403, 'FORBIDDEN');
  }

  return updateListingById({
    listingId,
    businessId: existing.business_id,
    status: 'cancelled',
  });
}
