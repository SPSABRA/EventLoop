import {
  ROLES,
  SUPPLIER_STATUS,
  USER_STATUS,
  SupplierProfile,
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
import { AUTH_COOKIE_NAME } from '../middleware/authMiddleware.js'

const COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production',
  maxAge: 7 * 24 * 60 * 60 * 1000,
}

function setAuthCookie(res, token) {
  if (typeof res.cookie === 'function') {
    res.cookie(AUTH_COOKIE_NAME, token, COOKIE_OPTIONS)
  }
}

function clearAuthCookie(res) {
  if (typeof res.clearCookie === 'function') {
    res.clearCookie(AUTH_COOKIE_NAME, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
    })
  }
}

function normalizeAddressInput(body = {}) {
  const addr = body.address && typeof body.address === 'object' ? body.address : {}
  return {
    addressLine: String(addr.addressLine ?? (typeof body.address === 'string' ? body.address : body.addressLine) ?? '').trim(),
    city: String(addr.city ?? body.city ?? '').trim(),
    district: String(addr.district ?? body.district ?? '').trim(),
    postalCode: String(addr.postalCode ?? body.postalCode ?? '').trim(),
  }
}

/**
 * POST /api/auth/register
 * Registers a Customer or Supplier account (Admin self-registration is blocked).
 * Suppliers follow the approved onboarding flow: User (role: 'supplier') +
 * SupplierProfile starting at status 'Pending Review' for admin verification.
 */
export async function register(req, res, next) {
  try {
    const body = req.body || {}
    const requestedRole = String(body.role || ROLES.CUSTOMER).trim().toLowerCase()

    if (requestedRole === ROLES.ADMIN) {
      return res.status(403).json({
        error: 'Administrator accounts cannot be created via public registration.',
      })
    }

    if (![ROLES.CUSTOMER, ROLES.SUPPLIER].includes(requestedRole)) {
      return res.status(400).json({
        error: 'Invalid account role. Choose either customer or supplier.',
      })
    }

    const name = String(body.name || body.ownerName || '').trim()
    if (name.length < 2 || name.length > 80) {
      return res.status(400).json({
        error: 'Full name must be between 2 and 80 characters.',
      })
    }

    const emailCheck = validateEmail(body.email)
    if (!emailCheck.valid) {
      return res.status(400).json({ error: emailCheck.error })
    }

    const phoneCheck = validatePhone(body.phone, {
      required: requestedRole === ROLES.SUPPLIER,
    })
    if (!phoneCheck.valid) {
      return res.status(400).json({ error: phoneCheck.error })
    }

    // Supplier-specific validation before creating User
    let businessName = ''
    let location = ''
    let description = ''
    let businessEmail = emailCheck.value

    if (requestedRole === ROLES.SUPPLIER) {
      businessName = String(body.businessName || '').trim()
      location = String(body.location || '').trim()
      description = String(body.description || '').trim()

      if (!businessName || businessName.length < 2) {
        return res.status(400).json({
          error: 'Business name is required for supplier registration.',
        })
      }
      if (!location) {
        return res.status(400).json({
          error: 'Business location is required for supplier registration.',
        })
      }
      if (body.businessEmail) {
        const bizEmailCheck = validateEmail(body.businessEmail)
        if (!bizEmailCheck.valid) {
          return res.status(400).json({ error: 'Please provide a valid business email address.' })
        }
        businessEmail = bizEmailCheck.value
      }
    }

    const existing = await User.findOne({ email: emailCheck.value })
    if (existing) {
      return res.status(409).json({
        error: 'An account with this email address already exists.',
      })
    }

    const passwordHash = await hashPassword(body.password)

    const user = await User.create({
      name,
      email: emailCheck.value,
      password: passwordHash,
      role: requestedRole,
      status: USER_STATUS.ACTIVE,
      ...(phoneCheck.value ? { phone: phoneCheck.value } : {}),
      address: requestedRole === ROLES.CUSTOMER ? normalizeAddressInput(body) : {},
    })

    let supplierProfile = null
    if (requestedRole === ROLES.SUPPLIER) {
      try {
        supplierProfile = await SupplierProfile.create({
          user: user._id,
          businessName,
          location,
          phone: phoneCheck.value,
          email: businessEmail,
          description,
          status: SUPPLIER_STATUS.PENDING_REVIEW,
        })
      } catch (profileErr) {
        // Roll back the user document so no orphaned supplier account remains.
        await User.deleteOne({ _id: user._id }).catch(() => {})
        throw profileErr
      }
    }

    const token = signAccessToken(user)
    setAuthCookie(res, token)

    const formattedUser = formatUserResponse(user, supplierProfile)
    return res.status(201).json({
      token,
      user: formattedUser,
      supplierProfile: formattedUser.supplierProfile || null,
      message:
        requestedRole === ROLES.SUPPLIER
          ? 'Supplier account created and submitted for admin verification (Pending Review).'
          : 'Customer account registered successfully.',
    })
  } catch (err) {
    return next(err)
  }
}

/**
 * POST /api/auth/login
 * Authenticates Customer, Supplier, or Administrator accounts.
 */
export async function login(req, res, next) {
  try {
    const body = req.body || {}
    const emailCheck = validateEmail(body.email)
    if (!emailCheck.valid || !body.password) {
      return res.status(400).json({
        error: 'Valid email and password are required.',
      })
    }

    const user = await User.findOne({ email: emailCheck.value }).select('+password +tokenVersion')
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password.' })
    }

    const passwordOk = await verifyPassword(body.password, user.password)
    if (!passwordOk) {
      return res.status(401).json({ error: 'Invalid email or password.' })
    }

    if (user.status !== USER_STATUS.ACTIVE) {
      return res.status(403).json({
        error: 'Your account has been suspended. Please contact an administrator.',
      })
    }

    if (body.expectedRole) {
      const expected = String(body.expectedRole).trim().toLowerCase()
      if (Object.values(ROLES).includes(expected) && user.role !== expected) {
        return res.status(403).json({
          error: `This account is registered as "${user.role}", not "${expected}".`,
        })
      }
    }

    let supplierProfile = null
    if (user.role === ROLES.SUPPLIER) {
      supplierProfile = await SupplierProfile.findOne({ user: user._id })
      if (supplierProfile && supplierProfile.status === SUPPLIER_STATUS.SUSPENDED) {
        return res.status(403).json({
          error: 'Your supplier account is currently suspended.',
        })
      }
    }

    const token = signAccessToken(user)
    setAuthCookie(res, token)

    const formattedUser = formatUserResponse(user, supplierProfile)
    return res.status(200).json({
      token,
      user: formattedUser,
      supplierProfile: formattedUser.supplierProfile || null,
    })
  } catch (err) {
    return next(err)
  }
}

/**
 * POST /api/auth/logout
 * Revokes all active tokens for the current user by incrementing `tokenVersion`
 * and clears the auth cookie if set.
 */
export async function logout(req, res, next) {
  try {
    if (req.user?._id) {
      await User.findByIdAndUpdate(req.user._id, { $inc: { tokenVersion: 1 } })
    }
    clearAuthCookie(res)
    return res.status(200).json({ ok: true, message: 'Logged out successfully.' })
  } catch (err) {
    return next(err)
  }
}

/**
 * GET /api/auth/me
 * Returns the authenticated user's profile and supplier profile (if applicable).
 */
export async function getMe(req, res) {
  const formattedUser = formatUserResponse(req.user, req.supplierProfile)
  return res.status(200).json({
    user: formattedUser,
    supplierProfile: formattedUser.supplierProfile || null,
  })
}
