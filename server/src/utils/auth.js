import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { ROLES } from './constants.js'

const DEV_FALLBACK_JWT_SECRET = 'eventloop-dev-jwt-secret-do-not-use-in-prod'
const DEFAULT_SALT_ROUNDS = 10
const EMAIL_REGEX = /^\S+@\S+\.\S+$/
const PHONE_REGEX = /^\+?[0-9 ()-]{7,20}$/

export function getJwtSecret() {
  const secret = process.env.JWT_SECRET
  if (secret) return secret
  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET environment variable must be set in production.')
  }
  return DEV_FALLBACK_JWT_SECRET
}

export function getJwtExpiresIn() {
  return process.env.JWT_EXPIRES_IN || '7d'
}

export function validateEmail(email) {
  const normalized = String(email || '').trim().toLowerCase()
  if (!normalized || !EMAIL_REGEX.test(normalized)) {
    return { valid: false, error: 'Please provide a valid email address.' }
  }
  return { valid: true, value: normalized }
}

export function validatePhone(phone, { required = false } = {}) {
  const trimmed = String(phone || '').trim()
  if (!trimmed) {
    return required
      ? { valid: false, error: 'Contact phone number is required.' }
      : { valid: true, value: '' }
  }
  if (!PHONE_REGEX.test(trimmed)) {
    return { valid: false, error: 'Please provide a valid phone number.' }
  }
  return { valid: true, value: trimmed }
}

export function validatePasswordStrength(password) {
  const raw = String(password || '')
  if (raw.length < 8) {
    return { valid: false, error: 'Password must be at least 8 characters long.' }
  }
  if (raw.length > 128) {
    return { valid: false, error: 'Password cannot exceed 128 characters.' }
  }
  if (!/[A-Za-z]/.test(raw) || !/[0-9]/.test(raw)) {
    return {
      valid: false,
      error: 'Password must contain at least one letter and one number.',
    }
  }
  return { valid: true }
}

export async function hashPassword(plainPassword) {
  const check = validatePasswordStrength(plainPassword)
  if (!check.valid) {
    const err = new Error(check.error)
    err.status = 400
    throw err
  }
  const rounds = Number(process.env.BCRYPT_SALT_ROUNDS) || DEFAULT_SALT_ROUNDS
  return bcrypt.hash(String(plainPassword), rounds)
}

export async function verifyPassword(plainPassword, passwordHash) {
  if (!plainPassword || !passwordHash) return false
  return bcrypt.compare(String(plainPassword), String(passwordHash))
}

export function signAccessToken(user) {
  const payload = {
    sub: String(user._id || user.id),
    role: user.role,
    tokenVersion: user.tokenVersion ?? 0,
  }
  return jwt.sign(payload, getJwtSecret(), { expiresIn: getJwtExpiresIn() })
}

export function verifyAccessToken(token) {
  return jwt.verify(token, getJwtSecret())
}

export function formatSupplierProfileResponse(profile) {
  if (!profile) return null
  const plain = typeof profile.toJSON === 'function' ? profile.toJSON() : profile
  return {
    id: String(plain._id || plain.id),
    _id: String(plain._id || plain.id),
    userId: String(plain.user?._id || plain.user || ''),
    name: plain.businessName,
    businessName: plain.businessName,
    location: plain.location,
    phone: plain.phone || '',
    email: plain.email || '',
    description: plain.description || '',
    status: plain.status,
    rating: plain.rating ?? 0,
    reviewCount: plain.reviewCount ?? 0,
    responseTime: plain.responseTime || '',
    fulfillRate: plain.fulfillRate ?? 0,
    joinedDate: plain.joinedDate || plain.createdAt,
    createdAt: plain.createdAt,
  }
}

export function formatUserResponse(user, supplierProfile = null) {
  if (!user) return null
  const plain = typeof user.toJSON === 'function' ? user.toJSON() : { ...user }
  delete plain.password
  delete plain.tokenVersion

  const address = plain.address || {}
  const formattedSupplier =
    plain.role === ROLES.SUPPLIER && supplierProfile
      ? formatSupplierProfileResponse(supplierProfile)
      : null

  return {
    id: String(plain._id || plain.id),
    _id: String(plain._id || plain.id),
    name: plain.name,
    email: plain.email,
    role: plain.role,
    status: plain.status,
    phone: plain.phone || '',
    address: address.addressLine || '',
    addressLine: address.addressLine || '',
    city: address.city || '',
    district: address.district || '',
    postalCode: address.postalCode || '',
    addressDetails: {
      addressLine: address.addressLine || '',
      city: address.city || '',
      district: address.district || '',
      postalCode: address.postalCode || '',
    },
    memberSince: plain.memberSince || plain.createdAt,
    createdAt: plain.createdAt,
    updatedAt: plain.updatedAt,
    ...(formattedSupplier
      ? {
          supplierProfile: {
            ...formattedSupplier,
            ownerName: plain.name,
          },
        }
      : {}),
  }
}
