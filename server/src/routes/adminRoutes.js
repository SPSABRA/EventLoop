
import { Router } from 'express';

import {
  getAdminDashboard,
  getAdminProducts,
  updateAdminProductStatus,
  getAdminOrders,
  getAdminRentals
} from '../controllers/adminController.js';

import {
  requireAuth,
  requireRole
} from '../middleware/authMiddleware.js';

import { ROLES } from '../models/index.js';

const router = Router();

// All admin routes require administrator authentication.
router.use(requireAuth);
router.use(requireRole(ROLES.ADMIN));

router.get('/dashboard', getAdminDashboard);

router.get('/products', getAdminProducts);

router.patch('/products/:id/status', updateAdminProductStatus);

router.get('/orders', getAdminOrders);

router.get('/rentals', getAdminRentals);

export default router;
