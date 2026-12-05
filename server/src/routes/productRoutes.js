
import { Router } from 'express';

import {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct
} from '../controllers/productController.js';

import reviewRoutes from './reviewRoutes.js';

import {
  requireAuth,
  requireVerifiedSupplier
} from '../middleware/authMiddleware.js';

const router = Router();

// PUBLIC PRODUCT APIs
router.get('/', getProducts);
router.get('/:productId', getProductById);

// PRODUCT REVIEW APIs
router.use('/:productId/reviews', reviewRoutes);

// VERIFIED SUPPLIER APIs
router.post(
  '/',
  requireAuth,
  requireVerifiedSupplier,
  createProduct
);

router.patch(
  '/:productId',
  requireAuth,
  requireVerifiedSupplier,
  updateProduct
);

router.delete(
  '/:productId',
  requireAuth,
  requireVerifiedSupplier,
  deleteProduct
);

export default router;
