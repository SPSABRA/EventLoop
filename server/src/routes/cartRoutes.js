
import { Router } from 'express';

import {
  getCartItems,
  addCartItem,
  updateCartItem,
  removeCartItem
} from '../controllers/cartController.js';

import {
  requireAuth,
  requireRole
} from '../middleware/authMiddleware.js';

import { ROLES } from '../models/index.js';

const router = Router();

// Only logged-in customers can access cart
router.use(requireAuth);
router.use(requireRole(ROLES.CUSTOMER));

// View cart
router.get('/items', getCartItems);

// Add product
router.post('/items', addCartItem);

// Update quantity
router.patch('/items/:lineId', updateCartItem);

// Remove product
router.delete('/items/:lineId', removeCartItem);

export default router;
