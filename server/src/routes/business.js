import express, { Router } from 'express';
import {
  getAnalytics,
  getBusinessListings,
  getBusinessMe,
  getReservations,
  getTemplates,
  postDraftFromPhoto,
  postTemplate,
  postUploadPhoto,
  putBusinessMe,
} from '../controllers/businessController.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { rateLimit } from '../middleware/rateLimit.js';

const router = Router();
const largeJson = express.json({ limit: '7mb' });

router.use(requireAuth, requireRole('business'));

router.get('/me', asyncHandler(getBusinessMe));
router.put('/me', asyncHandler(putBusinessMe));
router.get('/listings', asyncHandler(getBusinessListings));
router.get('/templates', asyncHandler(getTemplates));
router.post('/templates', asyncHandler(postTemplate));
router.get('/reservations', asyncHandler(getReservations));
router.get('/analytics', asyncHandler(getAnalytics));

router.post(
  '/upload',
  largeJson,
  rateLimit({ keyPrefix: 'biz_upload', windowSeconds: 60, maxRequests: 15 }),
  asyncHandler(postUploadPhoto)
);

router.post(
  '/draft-from-photo',
  largeJson,
  rateLimit({ keyPrefix: 'biz_gemini', windowSeconds: 60, maxRequests: 10 }),
  asyncHandler(postDraftFromPhoto)
);

export default router;
