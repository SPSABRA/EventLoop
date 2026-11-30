/**
 * EventLoop — Supplier Directory & Inventory Service (M03 — Frontend Developer)
 *
 * Connector layer for supplier data. Reads and writes the local persistence
 * keys that M07 (Backend API) will replace with REST calls:
 *
 *   GET  /api/suppliers            → getSupplierProfiles()
 *   GET  /api/products?supplier=…  → getInventoryForSupplier()
 *   POST /api/products             → addListing()
 *   PATCH /api/products/:id        → updateListing()
 *
 * The store starts EMPTY — no demo records ship with the client. Data arrives
 * through the connector functions above once the backend lands.
 */

const INVENTORY_KEY = 'eventloop_supplier_inventory_v1'
const PROFILES_KEY = 'eventloop_supplier_profiles_v1'

export const SUPPLIER_STATUSES = {
  VERIFIED: 'Verified',
  PENDING_REVIEW: 'Pending Review',
  SUSPENDED: 'Suspended',
}

function readJson(key, fallback) {
  if (typeof window === 'undefined' || !window.localStorage) return fallback
  try {
    const raw = window.localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
}

function writeJson(key, value) {
  if (typeof window !== 'undefined' && window.localStorage) {
    window.localStorage.setItem(key, JSON.stringify(value))
  }
  return value
}

// ---------------------------------------------------------------------------
// Supplier directory
// ---------------------------------------------------------------------------

export function getSupplierProfiles() {
  const profiles = readJson(PROFILES_KEY, [])
  return Array.isArray(profiles) ? profiles : []
}

export function getSupplierProfileById(supplierId) {
  return getSupplierProfiles().find((s) => s.id === supplierId) || null
}

export function getSupplierProfileByName(supplierName) {
  return getSupplierProfiles().find((s) => s.name === supplierName) || null
}

/** Connector: replaces the supplier directory (e.g. from `GET /api/suppliers`). */
export function replaceSupplierProfiles(profiles = []) {
  return writeJson(PROFILES_KEY, profiles)
}

// ---------------------------------------------------------------------------
// Inventory / listings
// ---------------------------------------------------------------------------

function readInventory() {
  const items = readJson(INVENTORY_KEY, [])
  return Array.isArray(items) ? items : []
}

function writeInventory(items) {
  return writeJson(INVENTORY_KEY, items)
}

export function getInventory() {
  return readInventory()
}

export function getInventoryForSupplier(supplierId) {
  return readInventory().filter((p) => p.supplierId === supplierId)
}

/** Connector: replaces the inventory (e.g. from `GET /api/products`). */
export function replaceInventory(items = []) {
  return writeInventory(items)
}

let listingCounter = 0

function nextListingId() {
  listingCounter += 1
  return `prd-sup-${Date.now().toString().slice(-5)}-${listingCounter}`
}

/**
 * Creates a new listing for a supplier.
 * Replace with `apiClient.post('/products', payload)` (M07).
 */
export function addListing(supplier, {
  name,
  category,
  condition,
  transactionType,
  purchasePrice,
  stock,
  dailyRate,
  depositPerUnit,
  totalStock,
  shortDescription,
}) {
  const trimmedName = String(name || '').trim()
  if (!trimmedName) {
    return { ok: false, error: 'Listing name is required.' }
  }

  const isRental = transactionType.includes('Rental')
  const isPurchase = transactionType.includes('Purchase')

  if (!isRental && !isPurchase) {
    return { ok: false, error: 'Select at least one listing mode (Purchase or Rental).' }
  }
  if (isPurchase && !(Number(purchasePrice) > 0)) {
    return { ok: false, error: 'Purchase price must be greater than zero.' }
  }
  if (isRental && !(Number(dailyRate) > 0)) {
    return { ok: false, error: 'Daily rental rate must be greater than zero.' }
  }

  const inventory = readInventory()
  const listing = {
    id: nextListingId(),
    name: trimmedName,
    category,
    transactionType,
    condition,
    price: isRental ? Number(dailyRate) : Number(purchasePrice),
    priceUnit: isRental && isPurchase ? `per day / LKR ${Number(purchasePrice).toLocaleString()} buy` : isRental ? 'per day rental' : 'outright purchase',
    currency: 'LKR',
    availabilityStatus: isPurchase ? `In Stock (${Number(stock) || 0} units)` : 'Available for Booking',
    supplierName: supplier.name,
    supplierId: supplier.id,
    location: supplier.location,
    image:
      'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=900&q=80',
    shortDescription: String(shortDescription || '').trim(),
    modes: [...(isPurchase ? ['purchase'] : []), ...(isRental ? ['rental'] : [])],
    purchasePrice: isPurchase ? Number(purchasePrice) : null,
    stock: isPurchase ? Math.max(0, Math.floor(Number(stock) || 0)) : null,
    rental: isRental
      ? {
          totalStock: Math.max(1, Math.floor(Number(totalStock) || 1)),
          dailyRate: Number(dailyRate),
          depositPerUnit: Math.max(0, Number(depositPerUnit) || Math.round(Number(dailyRate) * 1.5)),
          depositTerms: 'Standard refundable equipment security deposit.',
        }
      : null,
    active: true,
    listedAt: new Date().toISOString().slice(0, 10),
    temporary: true,
  }

  writeInventory([listing, ...inventory])
  return { ok: true, data: listing }
}

/**
 * Updates editable fields of an existing listing (price, stock, rates, name…).
 * Replace with `apiClient.patch(\`/products/\${listingId}\`)` (M07).
 */
export function updateListing(listingId, patch = {}) {
  const inventory = readInventory()
  const target = inventory.find((p) => p.id === listingId)
  if (!target) {
    return { ok: false, error: 'Listing not found.' }
  }

  const next = { ...target, ...patch }

  // Keep derived fields consistent.
  if (patch.purchasePrice !== undefined) {
    next.purchasePrice = Number(patch.purchasePrice)
  }
  if (patch.stock !== undefined) {
    next.stock = Math.max(0, Math.floor(Number(patch.stock) || 0))
  }
  if (patch.rental) {
    next.rental = { ...target.rental, ...patch.rental }
    next.price = next.rental.dailyRate
  } else if (next.rental) {
    next.rental = { ...next.rental }
  }
  if (next.rental && next.purchasePrice && next.modes?.includes('rental') && next.modes?.includes('purchase')) {
    next.priceUnit = `per day / LKR ${Number(next.purchasePrice).toLocaleString()} buy`
  }

  writeInventory(inventory.map((p) => (p.id === listingId ? next : p)))
  return { ok: true, data: next }
}

export function setListingStatus(listingId, active) {
  return updateListing(listingId, { active: Boolean(active) })
}

export function removeListing(listingId) {
  const inventory = readInventory()
  if (!inventory.some((p) => p.id === listingId)) {
    return { ok: false, error: 'Listing not found.' }
  }
  writeInventory(inventory.filter((p) => p.id !== listingId))
  return { ok: true }
}
