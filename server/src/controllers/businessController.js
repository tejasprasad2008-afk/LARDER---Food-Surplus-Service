import {
  getBusinessReservations,
  getMyBusiness,
  listBusinessTemplates,
  saveBusinessTemplate,
  saveMyBusiness,
  suggestDraftFromPhoto,
  uploadListingPhoto,
  verifyPickupCode,
} from '../services/businessService.js';
import {
  cancelBusinessListing,
  createBusinessListing,
  listMyBusinessListings,
  repeatBusinessListing,
  updateBusinessListing,
} from '../services/businessListingService.js';
import { getBusinessAnalytics } from '../services/analyticsService.js';

/** GET /api/business/me */
export async function getBusinessMe(req, res) {
  const business = await getMyBusiness(req.user.id);
  res.status(200).json({ success: true, data: { business } });
}

/** PUT /api/business/me */
export async function putBusinessMe(req, res) {
  const business = await saveMyBusiness({ ownerId: req.user.id, body: req.body });
  res.status(200).json({ success: true, data: { business } });
}

/** GET /api/business/listings */
export async function getBusinessListings(req, res) {
  const listings = await listMyBusinessListings({
    ownerId: req.user.id,
    page: req.query.page,
    limit: req.query.limit,
  });
  res.status(200).json({ success: true, data: { listings } });
}

/** POST /api/listings */
export async function postListing(req, res) {
  const listing = await createBusinessListing({ ownerId: req.user.id, body: req.body });
  res.status(201).json({ success: true, data: { listing } });
}

/** PATCH /api/listings/:id */
export async function patchListing(req, res) {
  const listing = await updateBusinessListing({
    ownerId: req.user.id,
    listingId: req.params.id,
    body: req.body,
  });
  res.status(200).json({ success: true, data: { listing } });
}

/** POST /api/listings/:id/repeat */
export async function postRepeatListing(req, res) {
  const listing = await repeatBusinessListing({
    ownerId: req.user.id,
    listingId: req.params.id,
  });
  res.status(201).json({ success: true, data: { listing } });
}

/** POST /api/listings/:id/cancel */
export async function postCancelListing(req, res) {
  const listing = await cancelBusinessListing({
    ownerId: req.user.id,
    listingId: req.params.id,
  });
  res.status(200).json({ success: true, data: { listing } });
}

/** GET /api/business/templates */
export async function getTemplates(req, res) {
  const templates = await listBusinessTemplates(req.user.id);
  res.status(200).json({ success: true, data: { templates } });
}

/** POST /api/business/templates */
export async function postTemplate(req, res) {
  const template = await saveBusinessTemplate({ ownerId: req.user.id, body: req.body });
  res.status(201).json({ success: true, data: { template } });
}

/** POST /api/business/upload */
export async function postUploadPhoto(req, res) {
  const result = await uploadListingPhoto({ ownerId: req.user.id, body: req.body });
  res.status(200).json({ success: true, data: result });
}

/** POST /api/business/draft-from-photo */
export async function postDraftFromPhoto(req, res) {
  const result = await suggestDraftFromPhoto(req.body);
  res.status(200).json({ success: true, data: result });
}

/** GET /api/business/reservations */
export async function getReservations(req, res) {
  const reservations = await getBusinessReservations({
    ownerId: req.user.id,
    page: req.query.page,
    limit: req.query.limit,
  });
  res.status(200).json({ success: true, data: { reservations } });
}

/** POST /api/pickup/verify */
export async function postVerifyPickup(req, res) {
  const reservation = await verifyPickupCode({ ownerId: req.user.id, body: req.body });
  res.status(200).json({ success: true, data: { reservation } });
}

/** GET /api/business/analytics */
export async function getAnalytics(req, res) {
  const analytics = await getBusinessAnalytics({ ownerId: req.user.id, query: req.query });
  res.status(200).json({ success: true, data: analytics });
}
