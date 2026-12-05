import { Router } from 'express';
import { getMe, postOnboard } from '../controllers/authController.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { requireAuth } from '../middleware/auth.js';
import { rateLimit } from '../middleware/rateLimit.js';

const router = Router();

router.get('/me', requireAuth, asyncHandler(getMe));
router.post(
  '/onboard',
  requireAuth,
  rateLimit({ keyPrefix: 'auth_onboard', windowSeconds: 60, maxRequests: 15 }),
  asyncHandler(postOnboard)
);

export default router;
