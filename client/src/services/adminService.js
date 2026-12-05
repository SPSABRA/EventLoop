/**
 * EventLoop — Administrator Service (M03 — Frontend Developer)
 *
 * Platform-wide user and supplier management for the administrator
 * dashboard. Connector layer over the local persistence keys until M07
 * (Backend API) delivers `GET /users`, `PATCH /users/:id/status`, etc. and
 * M09 delivers real role-based protection.
 *
 * User records are assembled from the identity connector stores
 * (`accountService` platform accounts + `supplierService` supplier
 * directory) — both start empty, so an unconnected platform shows empty
 * tables rather than fake data.
 */

import { getPlatformCustomers, getPlatformAdmins } from './accountService.js'
import { getSupplierProfiles, getInventory, SUPPLIER_STATUSES } from './supplierService.js'

const USER_STATUS_KEY = 'eventloop_user_status_v1'
const SUPPLIER_STATUS_KEY = 'eventloop_supplier_status_v1'

export const USER_ROLES = {
  CUSTOMER: 'Customer',
  SUPPLIER: 'Supplier',
  ADMIN: 'Administrator',
}

export const USER_STATUSES = {
  ACTIVE: 'Active',
  SUSPENDED: 'Suspended',
}

export { SUPPLIER_STATUSES }

function readMap(key) {
  if (typeof window === 'undefined' || !window.localStorage) return {}
  try {
    const raw = window.localStorage.getItem(key)
    return raw ? JSON.parse(raw) : {}
  } catch {
    return {}
  }
}

function writeMap(key, map) {
  if (typeof window !== 'undefined' && window.localStorage) {
    window.localStorage.setItem(key, JSON.stringify(map))
  }
}

/**
 * Builds the unified platform user list (customers + suppliers + admins).
 * Replace with `apiClient.get('/users')` (M07).
 */
export function getUsers() {
  const statusMap = readMap(USER_STATUS_KEY)
  const inventory = getInventory()

  const customers = getPlatformCustomers().map((c) => ({
    id: c.id,
    name: c.name,
    email: c.email,
    phone: c.phone,
    role: USER_ROLES.CUSTOMER,
    location: c.city,
    memberSince: c.memberSince,
    listingCount: 0,
    status: statusMap[c.id] || USER_STATUSES.ACTIVE,
  }))

  const suppliers = getSupplierProfiles().map((s) => ({
    id: s.id,
    userId: s.userId || s.id,
    name: s.name,
    email: s.email,
    phone: s.phone,
    role: USER_ROLES.SUPPLIER,
    location: s.location,
    memberSince: s.joinedDate,
    listingCount: inventory.filter((p) => p.supplierId === s.id).length,
    status: statusMap[s.id] || USER_STATUSES.ACTIVE,
  }))

  const admins = getPlatformAdmins().map((a) => ({
    id: a.id,
    name: a.name,
    email: a.email,
    phone: a.phone,
    role: USER_ROLES.ADMIN,
    location: 'Colombo',
    memberSince: a.memberSince,
    listingCount: 0,
    status: statusMap[a.id] || USER_STATUSES.ACTIVE,
  }))

  return [...customers, ...suppliers, ...admins]
}

/**
 * Suspends or re-activates any platform account.
 * Replace with `apiClient.patch(\`/users/\${userId}/status\`)` (M07/M09).
 */
export function setUserStatus(userId, status) {
  if (!Object.values(USER_STATUSES).includes(status)) {
    return { ok: false, error: 'Invalid status.' }
  }
  const statusMap = readMap(USER_STATUS_KEY)
  statusMap[userId] = status
  writeMap(USER_STATUS_KEY, statusMap)
  return { ok: true }
}

/**
 * Supplier records with verification state for the admin dashboard.
 * Replace with `apiClient.get('/suppliers')` (M07).
 */
export function getSupplierRecords() {
  const statusMap = readMap(SUPPLIER_STATUS_KEY)
  const userStatusMap = readMap(USER_STATUS_KEY)
  const inventory = getInventory()

  return getSupplierProfiles().map((s) => ({
    ...s,
    listingCount: inventory.filter((p) => p.supplierId === s.id).length,
    verification: statusMap[s.id] || s.status,
    accountStatus: userStatusMap[s.id] || USER_STATUSES.ACTIVE,
  }))
}

/**
 * Verifies (or rejects) a pending supplier application.
 */
export function setSupplierVerification(supplierId, verification) {
  if (![SUPPLIER_STATUSES.VERIFIED, SUPPLIER_STATUSES.PENDING_REVIEW].includes(verification)) {
    return { ok: false, error: 'Invalid verification state.' }
  }
  const statusMap = readMap(SUPPLIER_STATUS_KEY)
  statusMap[supplierId] = verification
  writeMap(SUPPLIER_STATUS_KEY, statusMap)
  return { ok: true }
}

export function resetAdminOverrides() {
  if (typeof window !== 'undefined' && window.localStorage) {
    window.localStorage.removeItem(USER_STATUS_KEY)
    window.localStorage.removeItem(SUPPLIER_STATUS_KEY)
  }
  return { ok: true }
}

/** Syncs user and supplier status maps from live backend responses (M09). */
export function syncAdminStatusMaps({ userStatuses = {}, supplierStatuses = {} } = {}) {
  writeMap(USER_STATUS_KEY, userStatuses)
  writeMap(SUPPLIER_STATUS_KEY, supplierStatuses)
  return { ok: true }
}
