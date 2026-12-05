import { Router } from 'express';
import { postVerifyPickup } from '../controllers/businessController.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { rateLimit } from '../middleware/rateLimit.js';

const router = Router();

router.post(
  '/verify',
  requireAuth,
  requireRole('business'),
  rateLimit({ keyPrefix: 'pickup_verify', windowSeconds: 60, maxRequests: 10 }),
  asyncHandler(postVerifyPickup)
);

export default router;
