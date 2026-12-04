import {
  ROLES,
  SUPPLIER_STATUS,
  USER_STATUS,
  SupplierProfile,
  User,
} from '../models/index.js'
import { verifyAccessToken } from '../utils/auth.js'

export const AUTH_COOKIE_NAME = 'el_token'

export function parseCookies(cookieHeader = '') {
  const result = {}
  for (const part of String(cookieHeader || '').split(';')) {
    const idx = part.indexOf('=')
    if (idx === -1) continue
    const key = part.slice(0, idx).trim()
    const val = part.slice(idx + 1).trim()
    if (key) {
      result[key] = decodeURIComponent(val)
    }
  }
  return result
}

export function extractTokenFromRequest(req) {
  const authHeader = req.headers?.authorization || req.headers?.Authorization || ''
  if (typeof authHeader === 'string' && /^Bearer\s+/i.test(authHeader)) {
    const token = authHeader.replace(/^Bearer\s+/i, '').trim()
    if (token) return token
  }
  const cookies = parseCookies(req.headers?.cookie)
  return cookies[AUTH_COOKIE_NAME] || null
}

/**
 * Resolves and validates the authenticated user + optional supplier profile
 * from a raw JWT string. Used by both `requireAuth` and `optionalAuth`.
 */
export async function resolveAuthContext(token) {
  const payload = verifyAccessToken(token)
  const user = await User.findById(payload.sub).select('+tokenVersion')
  if (!user) {
    const err = new Error('Authentication required. User account no longer exists.')
    err.status = 401
    throw err
  }

  if (user.status !== USER_STATUS.ACTIVE) {
    const err = new Error('Your account has been suspended. Please contact support.')
    err.status = 403
    throw err
  }

  const currentVersion = user.tokenVersion ?? 0
  const tokenVersion = payload.tokenVersion ?? 0
  if (currentVersion !== tokenVersion) {
    const err = new Error('Session expired or logged out. Please sign in again.')
    err.status = 401
    throw err
  }

  let supplierProfile = null
  if (user.role === ROLES.SUPPLIER) {
    supplierProfile = await SupplierProfile.findOne({ user: user._id })
    if (supplierProfile && supplierProfile.status === SUPPLIER_STATUS.SUSPENDED) {
      const err = new Error('Your supplier profile is currently suspended.')
      err.status = 403
      throw err
    }
  }

  return { user, supplierProfile, payload }
}

/**
 * Requires a valid, non-revoked JWT and an Active user account.
 * Attaches `req.user`, `req.supplierProfile`, and `req.authPayload`.
 */
export async function requireAuth(req, res, next) {
  try {
    const token = extractTokenFromRequest(req)
    if (!token) {
      return res.status(401).json({ error: 'Authentication required. Please sign in.' })
    }

    const { user, supplierProfile, payload } = await resolveAuthContext(token)
    req.user = user
    req.supplierProfile = supplierProfile
    req.authPayload = payload
    return next()
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Session expired. Please sign in again.' })
    }
    if (err.name === 'JsonWebTokenError') {
      return res.status(401).json({ error: 'Invalid authentication token.' })
    }
    return res.status(err.status || 401).json({ error: err.message || 'Authentication failed.' })
  }
}

/**
 * Attempts to resolve an authenticated user when a token is provided,
 * but allows anonymous requests to continue with `req.user = null`.
 */
export async function optionalAuth(req, _res, next) {
  const token = extractTokenFromRequest(req)
  if (!token) {
    req.user = null
    req.supplierProfile = null
    return next()
  }
  try {
    const { user, supplierProfile, payload } = await resolveAuthContext(token)
    req.user = user
    req.supplierProfile = supplierProfile
    req.authPayload = payload
  } catch {
    req.user = null
    req.supplierProfile = null
  }
  return next()
}

/**
 * Restricts route access to one or more roles (`customer`, `supplier`, `admin`).
 */
export function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required.' })
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        error: `Access denied. Requires role: ${allowedRoles.join(' or ')}.`,
      })
    }
    return next()
  }
}

/**
 * Restricts supplier operations to verified suppliers (`status === 'Verified'`).
 * Pending Review suppliers can sign in and view/edit their profile, but cannot
 * perform marketplace operations until an admin verifies their account.
 */
export function requireVerifiedSupplier(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required.' })
  }
  if (req.user.role !== ROLES.SUPPLIER) {
    return res.status(403).json({ error: 'Access denied. Supplier account required.' })
  }
  if (!req.supplierProfile) {
    return res.status(403).json({ error: 'Supplier business profile not found.' })
  }
  if (req.supplierProfile.status !== SUPPLIER_STATUS.VERIFIED) {
    return res.status(403).json({
      error: `Supplier account is "${req.supplierProfile.status}". Admin verification is required before performing this action.`,
    })
  }
  return next()
}

/**
 * Ensures the caller either owns the target user resource or is an admin.
 */
export function requireOwnershipOrAdmin(getTargetUserId = (req) => req.params.id) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required.' })
    }
    if (req.user.role === ROLES.ADMIN) {
      return next()
    }
    const targetId = String(getTargetUserId(req) || '')
    if (!targetId || String(req.user._id) !== targetId) {
      return res.status(403).json({ error: 'Access denied. You do not own this resource.' })
    }
    return next()
  }
}
