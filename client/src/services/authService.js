import apiClient, {
  AUTH_CHANGED_EVENT,
  AUTH_TOKEN_KEY,
  AUTH_USER_KEY,
} from './apiClient.js'
import {
  clearCurrentIdentities,
  getPlatformAdmins,
  getPlatformCustomers,
  replacePlatformAccounts,
  setCurrentCustomerId,
  setCurrentSupplierId,
} from './accountService.js'
import {
  getSupplierProfiles,
  replaceSupplierProfiles,
} from './supplierService.js'

export { AUTH_CHANGED_EVENT }

export const USER_ROLES = Object.freeze({
  CUSTOMER: 'customer',
  SUPPLIER: 'supplier',
  ADMIN: 'admin',
})

function dispatchAuthChanged() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(AUTH_CHANGED_EVENT))
  }
}

export function getStoredToken() {
  if (typeof window === 'undefined' || !window.localStorage) return null
  try {
    return window.localStorage.getItem(AUTH_TOKEN_KEY) || null
  } catch {
    return null
  }
}

export function getStoredUser() {
  if (typeof window === 'undefined' || !window.localStorage) return null
  try {
    const raw = window.localStorage.getItem(AUTH_USER_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

function upsertById(list = [], item) {
  if (!item?.id) return list
  const idx = list.findIndex((entry) => entry.id === item.id)
  if (idx === -1) return [item, ...list]
  return list.map((entry, i) => (i === idx ? { ...entry, ...item } : entry))
}

/**
 * Keeps M03's connector stores (`accountService` and `supplierService`) aligned
 * with the active authenticated session so existing Account, Orders, Checkout,
 * Supplier, and Admin pages read the live user immediately.
 */
export function syncSessionStores(user, supplierProfile = null) {
  if (!user) {
    clearCurrentIdentities()
    return
  }

  const customers = getPlatformCustomers()
  const admins = getPlatformAdmins()
  const suppliers = getSupplierProfiles()

  if (user.role === USER_ROLES.CUSTOMER) {
    const customerRecord = {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone || '',
      address: user.addressLine || user.address || '',
      city: user.city || '',
      district: user.district || '',
      postalCode: user.postalCode || '',
      memberSince: user.memberSince || user.createdAt,
      status: user.status,
    }
    replacePlatformAccounts({
      customers: upsertById(customers, customerRecord),
      admins,
    })
    clearCurrentIdentities()
    setCurrentCustomerId(user.id)
    return
  }

  if (user.role === USER_ROLES.SUPPLIER) {
    const profile = supplierProfile || user.supplierProfile
    if (profile) {
      const normalizedSupplier = {
        id: profile.id,
        userId: user.id,
        name: profile.businessName || profile.name,
        businessName: profile.businessName || profile.name,
        ownerName: profile.ownerName || user.name,
        location: profile.location,
        email: profile.email || user.email,
        phone: profile.phone || user.phone || '',
        description: profile.description || '',
        status: profile.status,
        rating: profile.rating ?? 0,
        reviewCount: profile.reviewCount ?? 0,
        responseTime: profile.responseTime || '',
        fulfillRate: profile.fulfillRate ?? 0,
        joinedDate: profile.joinedDate || profile.createdAt || user.createdAt,
      }
      replaceSupplierProfiles(upsertById(suppliers, normalizedSupplier))
      clearCurrentIdentities()
      setCurrentSupplierId(normalizedSupplier.id)
    }
    return
  }

  if (user.role === USER_ROLES.ADMIN) {
    const adminRecord = {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone || '',
      memberSince: user.memberSince || user.createdAt,
      status: user.status,
    }
    replacePlatformAccounts({
      customers,
      admins: upsertById(admins, adminRecord),
    })
    clearCurrentIdentities()
  }
}

function persistSession({ token, user, supplierProfile = null }) {
  if (typeof window !== 'undefined' && window.localStorage) {
    if (token) {
      window.localStorage.setItem(AUTH_TOKEN_KEY, token)
    }
    const mergedUser =
      supplierProfile && user && !user.supplierProfile
        ? { ...user, supplierProfile }
        : user
    if (mergedUser) {
      window.localStorage.setItem(AUTH_USER_KEY, JSON.stringify(mergedUser))
    }
  }
  syncSessionStores(user, supplierProfile)
  dispatchAuthChanged()
}

export function clearSession() {
  if (typeof window !== 'undefined' && window.localStorage) {
    window.localStorage.removeItem(AUTH_TOKEN_KEY)
    window.localStorage.removeItem(AUTH_USER_KEY)
  }
  clearCurrentIdentities()
  dispatchAuthChanged()
}

function extractApiError(err, fallback) {
  if (err?.response?.data?.error) {
    return err.response.data.error
  }
  if (err?.code === 'ERR_NETWORK' || !err?.response) {
    return 'Cannot reach the authentication server. Ensure the backend API is running.'
  }
  return err?.message || fallback
}

export async function registerCustomer(payload) {
  try {
    const { data } = await apiClient.post('/auth/register', {
      ...payload,
      role: USER_ROLES.CUSTOMER,
    })
    persistSession(data)
    return { ok: true, data }
  } catch (err) {
    return { ok: false, error: extractApiError(err, 'Customer registration failed.') }
  }
}

export async function registerSupplier(payload) {
  try {
    const { data } = await apiClient.post('/auth/register', {
      ...payload,
      role: USER_ROLES.SUPPLIER,
    })
    persistSession(data)
    return { ok: true, data }
  } catch (err) {
    return { ok: false, error: extractApiError(err, 'Supplier registration failed.') }
  }
}

export async function loginUser({ email, password, expectedRole }) {
  try {
    const { data } = await apiClient.post('/auth/login', {
      email,
      password,
      ...(expectedRole ? { expectedRole } : {}),
    })
    persistSession(data)
    return { ok: true, data }
  } catch (err) {
    return { ok: false, error: extractApiError(err, 'Sign in failed.') }
  }
}

export async function logoutUser() {
  try {
    if (getStoredToken()) {
      await apiClient.post('/auth/logout')
    }
  } catch {
    // Still clear local session even if server is unreachable or token already expired.
  } finally {
    clearSession()
  }
  return { ok: true }
}

export async function fetchCurrentUser() {
  try {
    const { data } = await apiClient.get('/auth/me')
    persistSession({ user: data.user, supplierProfile: data.supplierProfile })
    return { ok: true, data }
  } catch (err) {
    const status = err?.response?.status
    if (status === 401 || status === 403) {
      clearSession()
    }
    return { ok: false, status, error: extractApiError(err, 'Failed to verify session.') }
  }
}

export async function updateMyProfile(payload) {
  try {
    const { data } = await apiClient.patch('/users/me', payload)
    persistSession({ user: data.user, supplierProfile: data.supplierProfile })
    return { ok: true, data }
  } catch (err) {
    return { ok: false, error: extractApiError(err, 'Failed to update profile.') }
  }
}

export async function changeMyPassword({ currentPassword, newPassword }) {
  try {
    const { data } = await apiClient.patch('/users/me/password', {
      currentPassword,
      newPassword,
    })
    if (data?.token && typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(AUTH_TOKEN_KEY, data.token)
      dispatchAuthChanged()
    }
    return { ok: true, data }
  } catch (err) {
    return { ok: false, error: extractApiError(err, 'Failed to update password.') }
  }
}

export async function fetchAdminUsers(params = {}) {
  try {
    const { data } = await apiClient.get('/users', { params })
    return { ok: true, users: data.users || [] }
  } catch (err) {
    return { ok: false, error: extractApiError(err, 'Failed to load users.') }
  }
}

export async function updateAdminUserStatus(userId, status) {
  try {
    const { data } = await apiClient.patch(`/users/${userId}/status`, { status })
    return { ok: true, user: data.user }
  } catch (err) {
    return { ok: false, error: extractApiError(err, 'Failed to update user status.') }
  }
}

export async function fetchSuppliers() {
  try {
    const { data } = await apiClient.get('/suppliers')
    return { ok: true, suppliers: data.suppliers || [] }
  } catch (err) {
    return { ok: false, error: extractApiError(err, 'Failed to load suppliers.') }
  }
}

export async function updateSupplierVerificationStatus(supplierId, status) {
  try {
    const { data } = await apiClient.patch(`/suppliers/${supplierId}/verification`, {
      status,
    })
    return { ok: true, supplier: data.supplier }
  } catch (err) {
    return { ok: false, error: extractApiError(err, 'Failed to update verification.') }
  }
}
