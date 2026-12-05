import {
  RENTAL_CATALOG,
  buildSeedRentalRequests,
} from '../data/rentalMockData.js'
import {
  REQUEST_STATUS,
  LIFECYCLE_STATUS,
  DEPOSIT_STATUS,
  checkRentalAvailability,
  calculateRentalQuote,
  getTodayDateString,
} from '../utils/rentalUtils.js'
import { getInventory } from './supplierService.js'

const STORAGE_KEY = 'eventloop_rental_requests_v1'
export const RENTALS_CHANGED_EVENT = 'eventloop:rentals-changed'

/**
 * Generates a unique idempotency key for rental request submissions so
 * double-clicks or retried POST calls cannot create duplicate bookings.
 */
export function createIdempotencyKey() {
  if (typeof globalThis.crypto?.randomUUID === 'function') {
    return globalThis.crypto.randomUUID()
  }
  return `rnt-key-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
}

/**
 * Retries safe read operations (e.g., apiClient GET calls) on transient
 * network, timeout, or 5xx errors while failing immediately on 4xx errors.
 */
export async function fetchWithRetry(
  requestFn,
  { retries = 2, baseDelayMs = 250 } = {}
) {
  let attempt = 0
  while (true) {
    try {
      return await requestFn()
    } catch (error) {
      const status = error?.response?.status
      const isClientError = status >= 400 && status < 500
      if (isClientError || attempt >= retries) {
        throw error
      }
      attempt += 1
      const delay = baseDelayMs * 2 ** (attempt - 1)
      await new Promise((resolve) => setTimeout(resolve, delay))
    }
  }
}

/**
 * Subscribes to local and cross-tab rental storage updates.
 */
export function subscribeToRentalChanges(onChange) {
  if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') {
    return () => {}
  }
  const handleCustom = () => onChange()
  const handleStorage = (event) => {
    if (!event.key || event.key === STORAGE_KEY) {
      onChange()
    }
  }
  window.addEventListener(RENTALS_CHANGED_EVENT, handleCustom)
  window.addEventListener('storage', handleStorage)
  return () => {
    window.removeEventListener(RENTALS_CHANGED_EVENT, handleCustom)
    window.removeEventListener('storage', handleStorage)
  }
}

function readStoredRequests() {
  if (typeof window === 'undefined' || !window.localStorage) {
    return buildSeedRentalRequests()
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) {
      const seed = buildSeedRentalRequests()
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seed))
      return seed
    }
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : buildSeedRentalRequests()
  } catch {
    return buildSeedRentalRequests()
  }
}

function writeStoredRequests(requests) {
  if (typeof window !== 'undefined' && window.localStorage) {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(requests))
    if (typeof window.dispatchEvent === 'function' && typeof CustomEvent === 'function') {
      window.dispatchEvent(new CustomEvent(RENTALS_CHANGED_EVENT, { detail: requests }))
    }
  }
  return requests
}

function isRentalEligible(product) {
  if (!product || typeof product !== 'object') return false
  return Boolean(
    product.rental ||
      product.modes?.includes('rental') ||
      String(product.transactionType || '').includes('Rental')
  )
}

function normalizeRentalProduct(product) {
  if (!product) return null
  const id = product.id || product._id
  if (!id) return null
  const rental = product.rental && typeof product.rental === 'object' ? product.rental : {}
  const dailyRate = Number(rental.dailyRate ?? product.dailyRate ?? product.rentalPrice ?? product.price ?? 0)
  const totalStock = Math.max(1, Number(rental.totalStock ?? product.totalStock ?? 1))
  const depositPerUnit = Math.max(0, Number(rental.depositPerUnit ?? product.depositPerUnit ?? 0))

  return {
    ...product,
    id,
    totalStock,
    dailyRate,
    depositPerUnit,
    depositTerms:
      rental.depositTerms ||
      product.depositTerms ||
      'Standard refundable equipment security deposit.',
  }
}

export function getRentalProducts() {
  const inventoryItems = getInventory()
    .filter((p) => p.active !== false && isRentalEligible(p))
    .map(normalizeRentalProduct)
    .filter(Boolean)

  const mergedById = new Map()
  for (const seedProduct of RENTAL_CATALOG) {
    const normalized = normalizeRentalProduct(seedProduct)
    if (normalized) mergedById.set(normalized.id, normalized)
  }
  for (const invProduct of inventoryItems) {
    mergedById.set(invProduct.id, invProduct)
  }
  return Array.from(mergedById.values())
}

export function getRentalProductById(productId) {
  if (!productId) return null
  const match = getRentalProducts().find((item) => String(item.id) === String(productId))
  return match || null
}

/**
 * Retrieves all rental requests from local persistence.
 * Replace with `apiClient.get('/rentals')` when M07 backend endpoints are ready.
 */
export function getRentalRequests() {
  return readStoredRequests()
}

export function resetDemoRentals() {
  const seed = buildSeedRentalRequests()
  writeStoredRequests(seed)
  return seed
}

/**
 * Validates dates & stock availability, then creates a Pending rental request.
 * Replace with `apiClient.post('/rentals', payload)` when M07 backend is ready.
 */
export function submitRentalRequest(payload) {
  const product =
    getRentalProductById(payload.productId) ||
    (payload.product && isRentalEligible(payload.product)
      ? normalizeRentalProduct(payload.product)
      : null)
  if (!product) {
    return { ok: false, error: 'Please select a valid rental product.' }
  }

  const currentRequests = readStoredRequests()
  if (payload.idempotencyKey) {
    const existing = currentRequests.find(
      (r) => r.idempotencyKey && r.idempotencyKey === payload.idempotencyKey
    )
    if (existing) {
      return { ok: true, data: existing, requests: currentRequests, deduplicated: true }
    }
  }

  const availability = checkRentalAvailability({
    product,
    bookings: currentRequests,
    startDate: payload.startDate,
    endDate: payload.endDate,
    requestedQuantity: payload.quantity,
  })

  if (!availability.available) {
    return { ok: false, error: availability.reason }
  }

  const customerName = String(payload.customerName || '').trim()
  const customerPhone = String(payload.customerPhone || '').trim()
  if (!customerName || !customerPhone) {
    return {
      ok: false,
      error: 'Customer name and contact phone number are required.',
    }
  }

  const quote = calculateRentalQuote({
    dailyRate: product.dailyRate,
    depositPerUnit: product.depositPerUnit,
    startDate: payload.startDate,
    endDate: payload.endDate,
    quantity: payload.quantity,
  })

  const newRequest = {
    id: `RNT-${new Date().getFullYear()}-${String(Date.now()).slice(-4)}`,
    productId: product.id,
    productName: product.name,
    supplierName: product.supplierName,
    customerId: payload.customerId || null,
    customerName,
    customerPhone,
    eventType: String(payload.eventType || 'General Event').trim(),
    startDate: payload.startDate,
    endDate: payload.endDate,
    quantity: quote.quantity,
    days: quote.days,
    dailyRate: quote.dailyRate,
    rentalSubtotal: quote.rentalSubtotal,
    depositAmount: quote.depositTotal,
    refundedAmount: 0,
    deductionAmount: 0,
    requestStatus: REQUEST_STATUS.PENDING,
    lifecycleStatus: LIFECYCLE_STATUS.AWAITING_COLLECTION,
    depositStatus: DEPOSIT_STATUS.PENDING_HOLD,
    notes: String(payload.notes || '').trim(),
    supplierNote: '',
    refundNote: '',
    idempotencyKey: payload.idempotencyKey || null,
    createdAt: getTodayDateString(),
  }

  const updated = [newRequest, ...currentRequests]
  writeStoredRequests(updated)

  return { ok: true, data: newRequest, requests: updated }
}

/**
 * Approves a pending rental request after verifying no confirmed overlap exists.
 * Replace with `apiClient.patch(\`/rentals/\${requestId}/approve\`)` later.
 */
export function approveRentalRequest(requestId, supplierNote = '') {
  const requests = readStoredRequests()
  const target = requests.find((r) => r.id === requestId)
  if (!target) {
    return { ok: false, error: 'Rental request not found.' }
  }
  if (target.requestStatus !== REQUEST_STATUS.PENDING) {
    return {
      ok: false,
      error: `Only pending requests can be approved (current status: ${target.requestStatus}).`,
    }
  }

  const product = getRentalProductById(target.productId)
  const availability = checkRentalAvailability({
    product,
    bookings: requests,
    startDate: target.startDate,
    endDate: target.endDate,
    requestedQuantity: target.quantity,
    ignoreRequestId: target.id,
    // Allow approving bookings whose start date was already validated on creation
    referenceDateStr: target.startDate,
  })

  if (!availability.available) {
    return {
      ok: false,
      error: `Cannot approve: ${availability.reason}`,
    }
  }

  const updated = requests.map((r) =>
    r.id === requestId
      ? {
          ...r,
          requestStatus: REQUEST_STATUS.APPROVED,
          depositStatus: DEPOSIT_STATUS.HELD,
          supplierNote:
            supplierNote.trim() || 'Approved by supplier. Deposit held.',
        }
      : r
  )
  writeStoredRequests(updated)

  return { ok: true, requests: updated }
}

/**
 * Rejects a pending rental request with an optional supplier reason.
 */
export function rejectRentalRequest(requestId, supplierNote = '') {
  const requests = readStoredRequests()
  const target = requests.find((r) => r.id === requestId)
  if (!target) {
    return { ok: false, error: 'Rental request not found.' }
  }
  if (target.requestStatus !== REQUEST_STATUS.PENDING) {
    return {
      ok: false,
      error: `Only pending requests can be rejected (current status: ${target.requestStatus}).`,
    }
  }

  const updated = requests.map((r) =>
    r.id === requestId
      ? {
          ...r,
          requestStatus: REQUEST_STATUS.REJECTED,
          depositStatus: DEPOSIT_STATUS.RELEASED_NOT_COLLECTED,
          supplierNote:
            supplierNote.trim() || 'Declined by supplier due to availability.',
        }
      : r
  )
  writeStoredRequests(updated)

  return { ok: true, requests: updated }
}

/**
 * Cancels a pending customer rental request.
 */
export function cancelRentalRequest(requestId, actorCustomerId) {
  const requests = readStoredRequests()
  const target = requests.find((r) => r.id === requestId)
  if (!target) {
    return { ok: false, error: 'Rental request not found.' }
  }
  if (actorCustomerId !== undefined) {
    if (
      !actorCustomerId ||
      !target.customerId ||
      String(target.customerId) !== String(actorCustomerId)
    ) {
      return {
        ok: false,
        error: 'You can only cancel your own rental requests.',
      }
    }
  }
  if (target.requestStatus !== REQUEST_STATUS.PENDING) {
    return {
      ok: false,
      error: 'Only pending requests can be cancelled by the customer.',
    }
  }

  const updated = requests.map((r) =>
    r.id === requestId
      ? {
          ...r,
          requestStatus: REQUEST_STATUS.CANCELLED,
          depositStatus: DEPOSIT_STATUS.RELEASED_NOT_COLLECTED,
          supplierNote: 'Cancelled by customer before approval.',
        }
      : r
  )
  writeStoredRequests(updated)

  return { ok: true, requests: updated }
}

/**
 * Advances collection or return tracking on an approved rental.
 */
export function updateRentalCollectionLifecycle(requestId, nextLifecycle) {
  const requests = readStoredRequests()
  const target = requests.find((r) => r.id === requestId)
  if (!target) {
    return { ok: false, error: 'Rental record not found.' }
  }
  if (target.requestStatus !== REQUEST_STATUS.APPROVED) {
    return {
      ok: false,
      error: 'Only approved rentals can update collection or return status.',
    }
  }

  const validTransitions = {
    [LIFECYCLE_STATUS.AWAITING_COLLECTION]: LIFECYCLE_STATUS.COLLECTED,
    [LIFECYCLE_STATUS.COLLECTED]: LIFECYCLE_STATUS.RETURNED,
  }

  if (validTransitions[target.lifecycleStatus] !== nextLifecycle) {
    return {
      ok: false,
      error: `Invalid lifecycle transition from "${target.lifecycleStatus}" to "${nextLifecycle}".`,
    }
  }

  const updated = requests.map((r) =>
    r.id === requestId ? { ...r, lifecycleStatus: nextLifecycle } : r
  )
  writeStoredRequests(updated)

  return { ok: true, requests: updated }
}

/**
 * Processes security deposit refund (full or partial/forfeited) after return.
 */
export function processDepositRefund(
  requestId,
  { deductionAmount = 0, refundNote, supplierNote = '' } = {}
) {
  const requests = readStoredRequests()
  const target = requests.find((r) => r.id === requestId)
  if (!target) {
    return { ok: false, error: 'Rental record not found.' }
  }
  if (target.lifecycleStatus !== LIFECYCLE_STATUS.RETURNED) {
    return {
      ok: false,
      error: 'Equipment must be marked Returned before refunding the deposit.',
    }
  }

  const deduction = Number(deductionAmount)
  if (Number.isNaN(deduction) || deduction < 0 || deduction > target.depositAmount) {
    return {
      ok: false,
      error: `Deduction must be between 0 and ${target.depositAmount}.`,
    }
  }

  const refundedAmount = target.depositAmount - deduction
  let depositStatus = DEPOSIT_STATUS.REFUNDED
  if (deduction === target.depositAmount) {
    depositStatus = DEPOSIT_STATUS.FORFEITED
  } else if (deduction > 0) {
    depositStatus = DEPOSIT_STATUS.PARTIALLY_REFUNDED
  }

  const defaultNote =
    deduction === 0
      ? `Full deposit (LKR ${refundedAmount.toLocaleString()}) refunded.`
      : `LKR ${deduction.toLocaleString()} deducted; LKR ${refundedAmount.toLocaleString()} refunded.`

  const resolvedRefundNote = String(refundNote ?? supplierNote ?? '').trim() || defaultNote

  const updated = requests.map((r) =>
    r.id === requestId
      ? {
          ...r,
          deductionAmount: deduction,
          refundedAmount,
          depositStatus,
          lifecycleStatus: LIFECYCLE_STATUS.COMPLETED,
          refundNote: resolvedRefundNote,
        }
      : r
  )
  writeStoredRequests(updated)

  return { ok: true, requests: updated }
}
