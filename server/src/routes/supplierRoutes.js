import { Router } from 'express'
import { ROLES } from '../models/index.js'
import {
  getMySupplierProfile,
  listSuppliers,
  updateSupplierVerification,
} from '../controllers/supplierController.js'
import {
  optionalAuth,
  requireAuth,
  requireRole,
  requireVerifiedSupplier,
} from '../middleware/authMiddleware.js'


import { getMySupplierProducts } from '../controllers/productController.js';

import {
  getSupplierOrders,
  getSupplierOrderById,
  updateSupplierOrderStatus
} from '../controllers/supplierOrderController.js';


const router = Router()

// Public sees verified active suppliers; admin sees full list incl. Pending Review
router.get('/', optionalAuth, listSuppliers)

// Supplier-only profile access (Pending Review or Verified)
router.get('/me', requireAuth, requireRole(ROLES.SUPPLIER), getMySupplierProfile)

// Verified-supplier-only workspace gate (ready for M07 listing/order/rental ops)
router.get(
  '/workspace',
  requireAuth,
  requireRole(ROLES.SUPPLIER),
  requireVerifiedSupplier,
  (req, res) => {
    res.status(200).json({
      ok: true,
      supplierId: String(req.supplierProfile._id),
      businessName: req.supplierProfile.businessName,
      status: req.supplierProfile.status,
    })
  }
)

// Admin-only supplier verification control
router.patch(
  '/:id/verification',
  requireAuth,
  requireRole(ROLES.ADMIN),
  updateSupplierVerification
)


router.get(
  '/me/products',
  requireAuth,
  requireRole(ROLES.SUPPLIER),
  requireVerifiedSupplier,
  getMySupplierProducts
);

router.get(
  '/me/orders',
  requireAuth,
  requireRole(ROLES.SUPPLIER),
  requireVerifiedSupplier,
  getSupplierOrders
);

router.get(
  '/me/orders/:id',
  requireAuth,
  requireRole(ROLES.SUPPLIER),
  requireVerifiedSupplier,
  getSupplierOrderById
);

router.patch(
  '/me/orders/:id/status',
  requireAuth,
  requireRole(ROLES.SUPPLIER),
  requireVerifiedSupplier,
  updateSupplierOrderStatus
);


export default router
