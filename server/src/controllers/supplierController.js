import mongoose from 'mongoose'
import {
  Product,
  ROLES,
  SUPPLIER_STATUS,
  USER_STATUS,
  SupplierProfile,
  User,
} from '../models/index.js'
import { formatSupplierProfileResponse } from '../utils/auth.js'

/**
 * GET /api/suppliers
 * Public/customers see verified active suppliers.
 * Admins see all suppliers including Pending Review and Suspended, enriched with user status.
 */
export async function listSuppliers(req, res, next) {
  try {
    const isAdmin = req.user?.role === ROLES.ADMIN
    const query = isAdmin ? {} : { status: SUPPLIER_STATUS.VERIFIED }

    const [profiles, listingCounts, supplierUsers] = await Promise.all([
      SupplierProfile.find(query).sort({ createdAt: -1 }),
      Product.aggregate([{ $group: { _id: '$supplier', count: { $sum: 1 } } }]),
      isAdmin ? User.find({ role: ROLES.SUPPLIER }) : Promise.resolve([]),
    ])

    const countMap = new Map(listingCounts.map((c) => [String(c._id), c.count]))
    const userMap = new Map(supplierUsers.map((u) => [String(u._id), u]))

    const suppliers = profiles
      .map((profile) => {
        const dto = formatSupplierProfileResponse(profile)
        const ownerUser = userMap.get(String(profile.user))
        if (!isAdmin && ownerUser && ownerUser.status !== USER_STATUS.ACTIVE) {
          return null
        }
        return {
          ...dto,
          ownerName: ownerUser?.name || dto.businessName,
          listingCount: countMap.get(String(profile._id)) || 0,
          verification: dto.status,
          accountStatus: ownerUser?.status || USER_STATUS.ACTIVE,
        }
      })
      .filter(Boolean)

    return res.status(200).json({ suppliers })
  } catch (err) {
    return next(err)
  }
}

/**
 * GET /api/suppliers/me (Supplier only)
 */
export async function getMySupplierProfile(req, res) {
  return res.status(200).json({
    supplier: formatSupplierProfileResponse(req.supplierProfile),
  })
}

/**
 * PATCH /api/suppliers/:id/verification (Admin only)
 * Approves a Pending Review supplier (`Verified`), returns to `Pending Review`,
 * or marks `Suspended`.
 */
export async function updateSupplierVerification(req, res, next) {
  try {
    const { id } = req.params
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid supplier profile ID.' })
    }

    const { status, verification } = req.body || {}
    const nextStatus = status ?? verification
    if (!Object.values(SUPPLIER_STATUS).includes(nextStatus)) {
      return res.status(400).json({
        error: 'Verification status must be Pending Review, Verified, or Suspended.',
      })
    }

    // Support lookup by either SupplierProfile._id or User._id for convenience
    let profile = await SupplierProfile.findById(id)
    if (!profile) {
      profile = await SupplierProfile.findOne({ user: id })
    }
    if (!profile) {
      return res.status(404).json({ error: 'Supplier profile not found.' })
    }

    profile.status = nextStatus
    await profile.save()

    return res.status(200).json({
      supplier: formatSupplierProfileResponse(profile),
    })
  } catch (err) {
    return next(err)
  }
}
