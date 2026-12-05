
import { Router } from 'express';

import {
  checkRentalAvailability,
  createRentalRequest,
  getRentalRequests,
  cancelRentalRequest,
  approveRentalRequest,
  rejectRentalRequest,
  updateRentalLifecycle,
  refundRentalDeposit
} from '../controllers/rentalController.js';

import {
  requireAuth,
  requireRole,
  requireVerifiedSupplier
} from '../middleware/authMiddleware.js';

import { ROLES } from '../models/index.js';

const router = Router();

router.get('/availability', checkRentalAvailability);

router.get('/', requireAuth, getRentalRequests);

router.post(
  '/',
  requireAuth,
  requireRole(ROLES.CUSTOMER),
  createRentalRequest
);

router.patch(
  '/:id/cancel',
  requireAuth,
  requireRole(ROLES.CUSTOMER),
  cancelRentalRequest
);

router.patch(
  '/:id/approve',
  requireAuth,
  requireVerifiedSupplier,
  approveRentalRequest
);

router.patch(
  '/:id/reject',
  requireAuth,
  requireVerifiedSupplier,
  rejectRentalRequest
);

router.patch(
  '/:id/lifecycle',
  requireAuth,
  requireVerifiedSupplier,
  updateRentalLifecycle
);

router.patch(
  '/:id/refund',
  requireAuth,
  requireVerifiedSupplier,
  refundRentalDeposit
);

export default router;
