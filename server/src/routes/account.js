import { Router } from 'express';
import { deleteMe } from '../controllers/authController.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { requireAuth } from '../middleware/auth.js';
import { rateLimit } from '../middleware/rateLimit.js';

const router = Router();

router.delete(
  '/',
  requireAuth,
  rateLimit({ keyPrefix: 'account_delete', windowSeconds: 60, maxRequests: 5 }),
  asyncHandler(deleteMe)
);

export default router;
