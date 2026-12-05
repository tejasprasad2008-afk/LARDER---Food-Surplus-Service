import {
  browsePublicListings,
  cancelCustomerReservation,
  createCustomerReservation,
  getMyReservations,
  getPublicListingDetail,
} from '../services/customerService.js';

/** GET /api/listings */
export async function getPublicListings(req, res) {
  const data = await browsePublicListings(req.query);
  res.set('Cache-Control', 'public, max-age=15, stale-while-revalidate=30');
  res.status(200).json({ success: true, data });
}

/** GET /api/listings/:id */
export async function getPublicListing(req, res) {
  const listing = await getPublicListingDetail(req.params.id);
  res.set('Cache-Control', 'public, max-age=15, stale-while-revalidate=30');
  res.status(200).json({ success: true, data: { listing } });
}

/** POST /api/reservations */
export async function postReservation(req, res) {
  const idempotencyKey = req.get('Idempotency-Key') || req.body?.idempotencyKey;
  const result = await createCustomerReservation({
    customerId: req.user.id,
    body: req.body,
    idempotencyKey,
  });
  res.status(result.idempotentHit ? 200 : 201).json({ success: true, data: result });
}

/** GET /api/reservations/mine */
export async function getMine(req, res) {
  const reservations = await getMyReservations({
    customerId: req.user.id,
    page: req.query.page,
    limit: req.query.limit,
  });
  res.status(200).json({ success: true, data: { reservations } });
}

/** POST /api/reservations/:id/cancel */
export async function postCancelReservation(req, res) {
  const reservation = await cancelCustomerReservation({
    customerId: req.user.id,
    reservationId: req.params.id,
  });
  res.status(200).json({ success: true, data: { reservation } });
}
