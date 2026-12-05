
import { Router } from 'express';

import {
  checkout,
  getMyOrders,
  getOrderById,
  cancelOrder
} from '../controllers/orderController.js';

import {
  requireAuth,
  requireRole
} from '../middleware/authMiddleware.js';

import { ROLES } from '../models/index.js';

const router = Router();

router.use(requireAuth);
router.use(requireRole(ROLES.CUSTOMER));

router.post('/checkout', checkout);
router.get('/', getMyOrders);
router.get('/:id', getOrderById);
router.patch('/:id/cancel', cancelOrder);

export default router;
