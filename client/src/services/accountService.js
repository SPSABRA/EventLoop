/**
 * EventLoop — Identity & Account Profiles (M03 — Frontend Developer)
 *
 * Connector layer for the "current identity" used by the account, orders,
 * supplier, and admin pages. No demo identities ship with the client: until
 * M09 (Authentication) delivers real sessions, `getCurrentCustomer()` /
 * `getCurrentSupplier()` resolve to `null` and the pages show their
 * signed-out empty states.
 *
 * M09 integration:
 * - On login, call `setCurrentCustomerId(id)` / `setCurrentSupplierId(id)`
 *   (or replace these helpers with the session store) — every dashboard
 *   already reads a single "current identity" object.
 * - Wrap `/account`, `/orders` (Customer), `/suppliers` (Supplier) and
 *   `/admin` (Administrator) in role-protected routes.
 */

import {
  getSupplierProfileById,
  getSupplierProfiles,
} from './supplierService.js'

const IDENTITY_CUSTOMER_KEY = 'eventloop_current_customer_v1'
const IDENTITY_SUPPLIER_KEY = 'eventloop_current_supplier_v1'
const PROFILE_OVERRIDE_KEY = 'eventloop_profile_overrides_v1'
const PLATFORM_ACCOUNTS_KEY = 'eventloop_platform_accounts_v1'

/** Fired whenever the identity or a profile changes. */
export const IDENTITY_CHANGED_EVENT = 'eventloop:identity-changed'

function readJson(key, fallback) {
  if (typeof window === 'undefined' || !window.localStorage) return fallback
  try {
    const raw = window.localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
}

function readKey(key) {
  if (typeof window === 'undefined' || !window.localStorage) return null
  try {
    return window.localStorage.getItem(key)
  } catch {
    return null
  }
}

function writeKey(key, value) {
  if (typeof window !== 'undefined' && window.localStorage) {
    window.localStorage.setItem(key, value)
    window.dispatchEvent(new CustomEvent(IDENTITY_CHANGED_EVENT))
  }
}

// ---------------------------------------------------------------------------
// Platform accounts (connector for M09 user management)
// ---------------------------------------------------------------------------

function readPlatformAccounts() {
  const accounts = readJson(PLATFORM_ACCOUNTS_KEY, { customers: [], admins: [] })
  return {
    customers: Array.isArray(accounts?.customers) ? accounts.customers : [],
    admins: Array.isArray(accounts?.admins) ? accounts.admins : [],
  }
}

/** Connector: replaces the customer/admin account lists (e.g. `GET /api/users`). */
export function replacePlatformAccounts({ customers = [], admins = [] } = {}) {
  if (typeof window !== 'undefined' && window.localStorage) {
    window.localStorage.setItem(
      PLATFORM_ACCOUNTS_KEY,
      JSON.stringify({ customers, admins })
    )
    window.dispatchEvent(new CustomEvent(IDENTITY_CHANGED_EVENT))
  }
  return { ok: true }
}

export function getPlatformCustomers() {
  return readPlatformAccounts().customers
}

export function getPlatformAdmins() {
  return readPlatformAccounts().admins
}

export function getPlatformCustomerById(customerId) {
  return getPlatformCustomers().find((c) => c.id === customerId) || null
}

// ---------------------------------------------------------------------------
// Current identity (session-scoped; set by M09 authentication)
// ---------------------------------------------------------------------------

export function getCurrentCustomerId() {
  const id = readKey(IDENTITY_CUSTOMER_KEY)
  if (!id) return null
  return getPlatformCustomerById(id) ? id : null
}

export function setCurrentCustomerId(customerId) {
  writeKey(IDENTITY_CUSTOMER_KEY, customerId)
  return { ok: true }
}

export function getCurrentCustomer() {
  const id = getCurrentCustomerId()
  const base = id ? getPlatformCustomerById(id) : null
  if (!base) return null
  return { ...base, ...readProfileOverride('customer', base.id) }
}

export function getCurrentSupplierId() {
  const id = readKey(IDENTITY_SUPPLIER_KEY)
  if (!id) return null
  return getSupplierProfileById(id) ? id : null
}

export function setCurrentSupplierId(supplierId) {
  writeKey(IDENTITY_SUPPLIER_KEY, supplierId)
  return { ok: true }
}

export function getCurrentSupplier() {
  const id = getCurrentSupplierId()
  const base = id ? getSupplierProfileById(id) : null
  if (!base) return null
  return { ...base, ...readProfileOverride('supplier', base.id) }
}

/** All supplier profiles, for pickers that need the full directory. */
export function getSupplierOptions() {
  return getSupplierProfiles().map((s) => ({
    value: s.id,
    label: `${s.name} — ${s.location}`,
  }))
}

// ---------------------------------------------------------------------------
// Profile overrides (editable account / supplier details)
// ---------------------------------------------------------------------------

function readOverrides() {
  return readJson(PROFILE_OVERRIDE_KEY, {})
}

function readProfileOverride(kind, id) {
  return readOverrides()[`${kind}:${id}`] || {}
}

/**
 * Saves editable profile fields on top of the identity record.
 * Replace with `apiClient.patch('/users/me')` when M07/M09 are ready.
 */
export function saveProfileOverride(kind, id, patch = {}) {
  const overrides = readOverrides()
  const key = `${kind}:${id}`
  overrides[key] = { ...overrides[key], ...patch }
  if (typeof window !== 'undefined' && window.localStorage) {
    window.localStorage.setItem(PROFILE_OVERRIDE_KEY, JSON.stringify(overrides))
    window.dispatchEvent(new CustomEvent(IDENTITY_CHANGED_EVENT))
  }
  return { ok: true }
}

export function resetProfileOverrides() {
  if (typeof window !== 'undefined' && window.localStorage) {
    window.localStorage.removeItem(PROFILE_OVERRIDE_KEY)
    window.dispatchEvent(new CustomEvent(IDENTITY_CHANGED_EVENT))
  }
  return { ok: true }
}

/** Clears active customer and supplier session pointers on logout (M09). */
export function clearCurrentIdentities() {
  if (typeof window !== 'undefined' && window.localStorage) {
    window.localStorage.removeItem(IDENTITY_CUSTOMER_KEY)
    window.localStorage.removeItem(IDENTITY_SUPPLIER_KEY)
    window.dispatchEvent(new CustomEvent(IDENTITY_CHANGED_EVENT))
  }
  return { ok: true }
}
