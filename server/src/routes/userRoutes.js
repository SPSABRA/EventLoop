import { Router } from 'express'
import { ROLES } from '../models/index.js'
import {
  changeMyPassword,
  getMyProfile,
  getUserById,
  listUsers,
  updateMyProfile,
  updateUserStatus,
} from '../controllers/userController.js'
import {
  requireAuth,
  requireOwnershipOrAdmin,
  requireRole,
} from '../middleware/authMiddleware.js'

const router = Router()

// Authenticated self-service profile routes
router.get('/me', requireAuth, getMyProfile)
router.patch('/me', requireAuth, updateMyProfile)
router.patch('/me/password', requireAuth, changeMyPassword)

// Admin-only user management routes
router.get('/', requireAuth, requireRole(ROLES.ADMIN), listUsers)
router.patch('/:id/status', requireAuth, requireRole(ROLES.ADMIN), updateUserStatus)

// Owner-or-admin user lookup
router.get('/:id', requireAuth, requireOwnershipOrAdmin((req) => req.params.id), getUserById)

export default router
