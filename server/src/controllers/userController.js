import mongoose from 'mongoose'
import {
  Product,
  ROLES,
  SupplierProfile,
  USER_STATUS,
  User,
} from '../models/index.js'
import {
  formatUserResponse,
  hashPassword,
  signAccessToken,
  validateEmail,
  validatePhone,
  verifyPassword,
} from '../utils/auth.js'

/**
 * GET /api/users/me
 */
export async function getMyProfile(req, res) {
  const user = formatUserResponse(req.user, req.supplierProfile)
  return res.status(200).json({ user, supplierProfile: user.supplierProfile || null })
}

/**
 * PATCH /api/users/me
 * Updates the authenticated user's own profile information.
 * Role, status, and supplier verification status cannot be self-modified.
 */
export async function updateMyProfile(req, res, next) {
  try {
    const body = req.body || {}
    const user = await User.findById(req.user._id)
    if (!user) {
      return res.status(404).json({ error: 'User not found.' })
    }

    if (body.name !== undefined || body.ownerName !== undefined) {
      const nextName = String(body.name ?? body.ownerName ?? '').trim()
      if (nextName.length < 2 || nextName.length > 80) {
        return res.status(400).json({ error: 'Name must be between 2 and 80 characters.' })
      }
      user.name = nextName
    }

    if (body.email !== undefined && user.role !== ROLES.SUPPLIER) {
      const emailCheck = validateEmail(body.email)
      if (!emailCheck.valid) {
        return res.status(400).json({ error: emailCheck.error })
      }
      if (emailCheck.value !== user.email) {
        const duplicate = await User.findOne({ email: emailCheck.value, _id: { $ne: user._id } })
        if (duplicate) {
          return res.status(409).json({ error: 'That email address is already in use.' })
        }
        user.email = emailCheck.value
      }
    }

    if (body.phone !== undefined) {
      const phoneCheck = validatePhone(body.phone)
      if (!phoneCheck.valid) {
        return res.status(400).json({ error: phoneCheck.error })
      }
      user.phone = phoneCheck.value || undefined
    }

    // Customer address fields
    if (
      body.address !== undefined ||
      body.addressLine !== undefined ||
      body.city !== undefined ||
      body.district !== undefined ||
      body.postalCode !== undefined
    ) {
      const currentAddr = user.address?.toObject ? user.address.toObject() : { ...(user.address || {}) }
      const addrObj = body.address && typeof body.address === 'object' ? body.address : {}
      user.address = {
        addressLine: String(
          addrObj.addressLine ??
            (typeof body.address === 'string' ? body.address : body.addressLine) ??
            currentAddr.addressLine ??
            ''
        ).trim(),
        city: String(addrObj.city ?? body.city ?? currentAddr.city ?? '').trim(),
        district: String(addrObj.district ?? body.district ?? currentAddr.district ?? '').trim(),
        postalCode: String(addrObj.postalCode ?? body.postalCode ?? currentAddr.postalCode ?? '').trim(),
      }
    }

    await user.save()

    let supplierProfile = req.supplierProfile
    if (user.role === ROLES.SUPPLIER) {
      supplierProfile = await SupplierProfile.findOne({ user: user._id })
      if (supplierProfile) {
        if (body.businessName !== undefined) {
          const nextBiz = String(body.businessName || '').trim()
          if (nextBiz.length < 2) {
            return res.status(400).json({ error: 'Business name must be at least 2 characters.' })
          }
          supplierProfile.businessName = nextBiz
        }
        if (body.businessEmail !== undefined || body.email !== undefined) {
          const emailCheck = validateEmail(body.businessEmail ?? body.email)
          if (!emailCheck.valid) {
            return res.status(400).json({ error: emailCheck.error })
          }
          supplierProfile.email = emailCheck.value
        }
        if (body.phone !== undefined) {
          supplierProfile.phone = user.phone || ''
        }
        if (body.description !== undefined) {
          supplierProfile.description = String(body.description || '').trim()
        }
        await supplierProfile.save()
      }
    }

    const formatted = formatUserResponse(user, supplierProfile)
    return res.status(200).json({
      user: formatted,
      supplierProfile: formatted.supplierProfile || null,
    })
  } catch (err) {
    return next(err)
  }
}

/**
 * PATCH /api/users/me/password
 * Verifies current password, hashes new password, increments tokenVersion,
 * and returns a fresh access token so the active session remains authenticated.
 */
export async function changeMyPassword(req, res, next) {
  try {
    const { currentPassword, newPassword } = req.body || {}
    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        error: 'Both currentPassword and newPassword are required.',
      })
    }

    const user = await User.findById(req.user._id).select('+password +tokenVersion')
    if (!user) {
      return res.status(404).json({ error: 'User not found.' })
    }

    const matches = await verifyPassword(currentPassword, user.password)
    if (!matches) {
      return res.status(401).json({ error: 'Current password is incorrect.' })
    }

    user.password = await hashPassword(newPassword)
    user.tokenVersion = (user.tokenVersion ?? 0) + 1
    await user.save()

    const token = signAccessToken(user)
    return res.status(200).json({
      ok: true,
      token,
      message: 'Password updated successfully.',
    })
  } catch (err) {
    return next(err)
  }
}

/**
 * GET /api/users (Admin only)
 * Returns all users along with supplier profile summary & listing counts.
 */
export async function listUsers(req, res, next) {
  try {
    const { role, status, search } = req.query || {}
    const filter = {}
    if (role && Object.values(ROLES).includes(String(role).toLowerCase())) {
      filter.role = String(role).toLowerCase()
    }
    if (status && Object.values(USER_STATUS).includes(status)) {
      filter.status = status
    }

    const [users, profiles, listingCounts] = await Promise.all([
      User.find(filter).sort({ createdAt: -1 }),
      SupplierProfile.find({}),
      Product.aggregate([{ $group: { _id: '$supplier', count: { $sum: 1 } } }]),
    ])

    const profileByUserId = new Map(profiles.map((p) => [String(p.user), p]))
    const countBySupplierId = new Map(listingCounts.map((c) => [String(c._id), c.count]))

    let formatted = users.map((u) => {
      const profile = profileByUserId.get(String(u._id)) || null
      const dto = formatUserResponse(u, profile)
      return {
        ...dto,
        listingCount: profile ? countBySupplierId.get(String(profile._id)) || 0 : 0,
      }
    })

    if (search && String(search).trim()) {
      const q = String(search).trim().toLowerCase()
      formatted = formatted.filter((u) =>
        `${u.name} ${u.email} ${u.city || ''} ${u.supplierProfile?.businessName || ''} ${u.supplierProfile?.location || ''}`
          .toLowerCase()
          .includes(q)
      )
    }

    return res.status(200).json({ users: formatted })
  } catch (err) {
    return next(err)
  }
}

/**
 * GET /api/users/:id (Owner or Admin)
 */
export async function getUserById(req, res, next) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ error: 'Invalid user ID.' })
    }
    const user = await User.findById(req.params.id)
    if (!user) {
      return res.status(404).json({ error: 'User not found.' })
    }
    const profile =
      user.role === ROLES.SUPPLIER
        ? await SupplierProfile.findOne({ user: user._id })
        : null
    return res.status(200).json({ user: formatUserResponse(user, profile) })
  } catch (err) {
    return next(err)
  }
}

/**
 * PATCH /api/users/:id/status (Admin only)
 * Suspends or re-activates a customer or supplier account.
 * Admin accounts are protected against suspension via API per security policy.
 */
export async function updateUserStatus(req, res, next) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ error: 'Invalid user ID.' })
    }

    const { status } = req.body || {}
    if (!Object.values(USER_STATUS).includes(status)) {
      return res.status(400).json({ error: 'Status must be Active or Suspended.' })
    }

    const target = await User.findById(req.params.id).select('+tokenVersion')
    if (!target) {
      return res.status(404).json({ error: 'User not found.' })
    }

    if (target.role === ROLES.ADMIN) {
      return res.status(403).json({
        error: 'Administrator accounts cannot be suspended or modified here.',
      })
    }

    if (String(target._id) === String(req.user._id)) {
      return res.status(403).json({ error: 'You cannot change your own account status.' })
    }

    target.status = status
    if (status === USER_STATUS.SUSPENDED) {
      target.tokenVersion = (target.tokenVersion ?? 0) + 1
    }
    await target.save()

    const profile =
      target.role === ROLES.SUPPLIER
        ? await SupplierProfile.findOne({ user: target._id })
        : null

    return res.status(200).json({ user: formatUserResponse(target, profile) })
  } catch (err) {
    return next(err)
  }
}
