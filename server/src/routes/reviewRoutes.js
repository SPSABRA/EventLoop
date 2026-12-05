
import { Router } from 'express';

import {
  getProductReviews,
  createProductReview
} from '../controllers/reviewController.js';

import {
  requireAuth,
  requireRole
} from '../middleware/authMiddleware.js';

import { ROLES } from '../models/index.js';

const router = Router({ mergeParams: true });

router.get('/', getProductReviews);

router.post(
  '/',
  requireAuth,
  requireRole(ROLES.CUSTOMER),
  createProductReview
);

export default router;
