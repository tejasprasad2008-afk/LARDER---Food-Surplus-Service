import { Router } from 'express';
import {
  patchListing,
  postCancelListing,
  postListing,
  postRepeatListing,
} from '../controllers/businessController.js';
import { getPublicListing, getPublicListings } from '../controllers/customerController.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { rateLimit } from '../middleware/rateLimit.js';

const router = Router();

router.get('/', asyncHandler(getPublicListings));
router.get('/:id', asyncHandler(getPublicListing));

router.post(
  '/',
  requireAuth,
  requireRole('business'),
  rateLimit({ keyPrefix: 'biz_listing_create', windowSeconds: 60, maxRequests: 20 }),
  asyncHandler(postListing)
);
router.patch('/:id', requireAuth, requireRole('business'), asyncHandler(patchListing));
router.post('/:id/repeat', requireAuth, requireRole('business'), asyncHandler(postRepeatListing));
router.post('/:id/cancel', requireAuth, requireRole('business'), asyncHandler(postCancelListing));

export default router;
