import { Router } from 'express';
import {
  getMine,
  postCancelReservation,
  postReservation,
} from '../controllers/customerController.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { rateLimit } from '../middleware/rateLimit.js';

const router = Router();

router.use(requireAuth, requireRole('customer'));

router.post(
  '/',
  rateLimit({ keyPrefix: 'reserve_create', windowSeconds: 60, maxRequests: 20 }),
  asyncHandler(postReservation)
);
router.get('/mine', asyncHandler(getMine));
router.post('/:id/cancel', asyncHandler(postCancelReservation));

export default router;
