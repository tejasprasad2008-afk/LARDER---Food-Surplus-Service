import crypto from 'node:crypto';
import { z } from 'zod';
import { getSupabaseAdmin } from '../config/supabase.js';
import { findBusinessByOwnerId, upsertBusiness } from '../data/businessData.js';
import { findTemplatesByBusinessId, insertListingTemplate } from '../data/listingData.js';
import { findReservationsByBusinessId, verifyAndCollectByCode } from '../data/reservationData.js';
import { insertSecurityEvent } from '../data/securityEventData.js';
import { AppError } from '../utils/AppError.js';
import { draftListingFromPhoto, geocodeAddress } from './googleService.js';

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

// LEGAL-REVIEW: FSSAI 14-digit licence/registration number is mandatory for food businesses.
const businessSchema = z.object({
  name: z.string().trim().min(2, 'Business name is required').max(100),
  address: z.string().trim().min(5, 'Address is required').max(250),
  lat: z.number().min(-90).max(90).optional(),
  lng: z.number().min(-180).max(180).optional(),
  phone: z.string().trim().min(8, 'Valid phone number is required').max(20),
  fssaiNumber: z
    .string()
    .trim()
    .regex(/^[0-9]{14}$/, 'FSSAI number must be exactly 14 digits'),
  cancelCutoffMinutes: z.coerce.number().int().min(0).max(240).default(30),
});

const uploadSchema = z.object({
  mimeType: z.enum(['image/jpeg', 'image/png', 'image/webp']),
  base64: z.string().min(10),
});

const templateSchema = z.object({
  name: z.string().trim().min(1).max(60),
  payload: z.record(z.unknown()),
});

const verifyPickupSchema = z.object({
  pickupCode: z
    .string()
    .trim()
    .length(6, 'Pickup code must be 6 characters')
    .regex(/^[A-Za-z0-9]{6}$/, 'Invalid pickup code format'),
});

/**
 * Loads the authenticated owner's business profile.
 * @param {string} ownerId
 * @returns {Promise<object | null>}
 */
export async function getMyBusiness(ownerId) {
  return findBusinessByOwnerId(ownerId);
}

/**
 * Creates or updates the business profile, geocoding the address if coordinates are omitted.
 * @param {object} params
 * @param {string} params.ownerId
 * @param {unknown} params.body
 * @returns {Promise<object>}
 */
export async function saveMyBusiness({ ownerId, body }) {
  const parsed = businessSchema.safeParse(body);
  if (!parsed.success) {
    throw new AppError('Validation failed', 400, 'VALIDATION_ERROR', parsed.error.flatten());
  }

  const data = parsed.data;
  let { lat, lng } = data;
  if (lat === undefined || lng === undefined) {
    const geo = await geocodeAddress(data.address);
    lat = geo.lat;
    lng = geo.lng;
  }

  return upsertBusiness({
    ownerId,
    name: data.name,
    address: data.address,
    lat,
    lng,
    phone: data.phone,
    fssaiNumber: data.fssaiNumber,
    cancelCutoffMinutes: data.cancelCutoffMinutes,
  });
}

/**
 * Validates image type/size and uploads it to Supabase Storage with a safe UUID filename.
 * @param {object} params
 * @param {string} params.ownerId
 * @param {unknown} params.body
 * @returns {Promise<{ imageUrl: string | null, storageAvailable: boolean }>}
 */
export async function uploadListingPhoto({ ownerId, body }) {
  const parsed = uploadSchema.safeParse(body);
  if (!parsed.success) {
    throw new AppError(
      'Invalid image upload. Allowed types: JPEG, PNG, WebP.',
      400,
      'VALIDATION_ERROR'
    );
  }

  const buffer = Buffer.from(parsed.data.base64, 'base64');
  if (!ALLOWED_IMAGE_TYPES.includes(parsed.data.mimeType) || buffer.length > MAX_IMAGE_BYTES) {
    throw new AppError('Image must be JPEG/PNG/WebP and under 5 MB.', 400, 'INVALID_UPLOAD');
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return { imageUrl: null, storageAvailable: false };
  }

  const ext = parsed.data.mimeType.split('/')[1];
  const safePath = `${ownerId}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage
    .from('listing-photos')
    .upload(safePath, buffer, { contentType: parsed.data.mimeType, upsert: false });

  if (error) {
    throw new AppError('Photo upload failed', 502, 'UPLOAD_FAILED');
  }

  const { data: urlData } = supabase.storage.from('listing-photos').getPublicUrl(safePath);
  return { imageUrl: urlData?.publicUrl || null, storageAvailable: true };
}

/**
 * Generates an un-published draft listing suggestion from a food photo using Gemini.
 * @param {unknown} body
 */
export async function suggestDraftFromPhoto(body) {
  const parsed = uploadSchema.safeParse(body);
  if (!parsed.success) {
    throw new AppError('Invalid image payload', 400, 'VALIDATION_ERROR');
  }
  const buffer = Buffer.from(parsed.data.base64, 'base64');
  if (buffer.length > MAX_IMAGE_BYTES) {
    throw new AppError('Image exceeds 5 MB limit', 400, 'INVALID_UPLOAD');
  }
  return draftListingFromPhoto({
    imageBase64: parsed.data.base64,
    mimeType: parsed.data.mimeType,
  });
}

/**
 * Lists saved templates for the authenticated owner's business.
 * @param {string} ownerId
 */
export async function listBusinessTemplates(ownerId) {
  const business = await findBusinessByOwnerId(ownerId);
  if (!business) throw new AppError('Business profile required', 404, 'BUSINESS_NOT_FOUND');
  return findTemplatesByBusinessId(business.id);
}

/**
 * Saves a reusable listing template for the authenticated owner's business.
 * @param {object} params
 * @param {string} params.ownerId
 * @param {unknown} params.body
 */
export async function saveBusinessTemplate({ ownerId, body }) {
  const business = await findBusinessByOwnerId(ownerId);
  if (!business) throw new AppError('Business profile required', 404, 'BUSINESS_NOT_FOUND');

  const parsed = templateSchema.safeParse(body);
  if (!parsed.success) {
    throw new AppError('Validation failed', 400, 'VALIDATION_ERROR', parsed.error.flatten());
  }

  return insertListingTemplate({
    businessId: business.id,
    name: parsed.data.name,
    payload: parsed.data.payload,
  });
}

/**
 * Fetches paginated reservation inbox for the business.
 * @param {object} params
 * @param {string} params.ownerId
 * @param {number} [params.page=1]
 * @param {number} [params.limit=20]
 */
export async function getBusinessReservations({ ownerId, page = 1, limit = 20 }) {
  const business = await findBusinessByOwnerId(ownerId);
  if (!business) throw new AppError('Business profile required', 404, 'BUSINESS_NOT_FOUND');

  const safeLimit = Math.min(Math.max(1, Number(limit) || 20), 50);
  const safePage = Math.max(1, Number(page) || 1);
  return findReservationsByBusinessId({
    businessId: business.id,
    limit: safeLimit,
    offset: (safePage - 1) * safeLimit,
  });
}

/**
 * Verifies a 6-character pickup code and marks the matching reservation collected.
 * @param {object} params
 * @param {string} params.ownerId
 * @param {unknown} params.body
 */
export async function verifyPickupCode({ ownerId, body }) {
  const business = await findBusinessByOwnerId(ownerId);
  if (!business) throw new AppError('Business profile required', 404, 'BUSINESS_NOT_FOUND');

  const parsed = verifyPickupSchema.safeParse(body);
  if (!parsed.success) {
    throw new AppError('Invalid pickup code format', 400, 'VALIDATION_ERROR');
  }

  const collected = await verifyAndCollectByCode({
    businessId: business.id,
    pickupCode: parsed.data.pickupCode,
  });

  if (!collected) {
    await insertSecurityEvent({
      userId: ownerId,
      type: 'pickup_verify_failed',
      meta: { businessId: business.id },
    });
    throw new AppError('No active reservation found for this pickup code', 404, 'CODE_NOT_FOUND');
  }

  return collected;
}
