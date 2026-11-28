/**
 * EventLoop — Order Service (M03 — Frontend Developer)
 *
 * Handles checkout/payment, order persistence, order history, supplier
 * fulfillment updates, and administrator overrides.
 *
 * Key integration points:
 * - M05 (Rentals): placing an order that contains rental items ALSO creates
 *   Pending rental requests through `rentalService.submitRentalRequest`, and
 *   stores the returned rental request ids on the order.
 * - M07 (Backend API): replace the localStorage reads/writes with
 *   `apiClient.post('/orders')`, `apiClient.get('/orders')`,
 *   `apiClient.patch('/orders/:id/status')` — see docs/frontend-pages-spec.md.
 * - M09 (Auth): `customerId` is taken from the current identity; swap for the
 *   authenticated user's id when sessions land.
 *
 * The order store starts EMPTY — no seed orders ship with the client.
 */

import { getRentalProductById, getRentalRequests, submitRentalRequest } from './rentalService.js'
import { addToCart, clearCart } from './cartService.js'
import { getInventory } from './supplierService.js'
import {
  addDaysToDateString,
  checkRentalAvailability,
  getTodayDateString,
} from '../utils/rentalUtils.js'
import {
  FULFILLMENT_TYPES,
  ORDER_ITEM_MODES,
  ORDER_STATUS,
  PAYMENT_METHODS,
  PAYMENT_STATUS,
  canCancelOrder,
  finalizeOrderTotals,
  getNextOrderStatus,
} from '../utils/orderUtils.js'

const STORAGE_KEY = 'eventloop_orders_v1'

function readOrders() {
  if (typeof window === 'undefined' || !window.localStorage) {
    return []
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function writeOrders(orders) {
  if (typeof window !== 'undefined' && window.localStorage) {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(orders))
  }
  return orders
}

/**
 * Connector: replaces the whole order list (e.g. from `GET /api/orders`).
 * Replace with `apiClient.get('/orders')` when M07 is ready.
 */
export function replaceOrders(orders = []) {
  return writeOrders(orders)
}

/**
 * Continues the ORD-<year>-<sequence> id scheme (ORD-2026-1001, 1002, …)
 * so runtime-placed orders keep a stable, readable pattern.
 */
function nextOrderId() {
  const year = new Date().getFullYear()
  const suffixes = readOrders()
    .map((o) => /^ORD-\d{4}-(\d+)$/.exec(o.id)?.[1])
    .filter(Boolean)
    .map(Number)
  const next = (suffixes.length ? Math.max(...suffixes) : 1000) + 1
  return `ORD-${year}-${next}`
}

export function getOrders() {
  return readOrders()
}

export function getOrderById(orderId) {
  return readOrders().find((o) => o.id === orderId) || null
}

export function getOrdersForCustomer(customerId) {
  return readOrders()
    .filter((o) => o.customerId === customerId)
    .sort((a, b) => b.placedAt.localeCompare(a.placedAt))
}

/**
 * Orders that contain at least one of the supplier's items.
 * Accepts the supplier record ({ id, name }) so it works with any supplier
 * directory source.
 */
export function getOrdersForSupplier(supplier) {
  if (!supplier) return []
  const { id: supplierId, name: supplierName } = supplier
  return readOrders()
    .filter((o) =>
      o.items.some(
        (item) => item.supplierId === supplierId || item.supplierName === supplierName
      )
    )
    .sort((a, b) => b.placedAt.localeCompare(a.placedAt))
}

/**
 * Checkout. Validates contact details, re-checks rental availability against
 * live rental requests, creates linked rental requests for rental lines,
 * simulates payment, persists the order, and clears the cart.
 */
export function placeOrder({
  cartItems = [],
  customer,
  eventType = 'General Event',
  fulfillmentType = FULFILLMENT_TYPES.DELIVERY,
  deliveryAddress = {},
  paymentMethod = PAYMENT_METHODS.CARD,
  notes = '',
}) {
  if (!cartItems.length) {
    return { ok: false, error: 'Your cart is empty.' }
  }

  const customerName = String(customer?.name || '').trim()
  const customerEmail = String(customer?.email || '').trim()
  const customerPhone = String(customer?.phone || '').trim()
  if (!customerName || !customerEmail || !customerPhone) {
    return { ok: false, error: 'Full name, email, and contact phone are required.' }
  }

  if (fulfillmentType === FULFILLMENT_TYPES.DELIVERY) {
    const { addressLine, city, district } = deliveryAddress
    if (!String(addressLine || '').trim() || !String(city || '').trim() || !String(district || '').trim()) {
      return { ok: false, error: 'A complete delivery address (address line, city, district) is required.' }
    }
  }

  // Re-validate rental lines against the latest rental requests (M05 module).
  const liveBookings = getRentalRequests()
  const inventory = getInventory()
  for (const item of cartItems) {
    if (item.mode !== ORDER_ITEM_MODES.RENTAL) continue
    const product = inventory.find((p) => p.id === item.productId)
    const availability = checkRentalAvailability({
      product: { ...product, totalStock: product?.rental?.totalStock ?? item.stock ?? 1 },
      bookings: liveBookings,
      startDate: item.startDate,
      endDate: item.endDate,
      requestedQuantity: item.quantity,
    })
    if (!availability.available) {
      return {
        ok: false,
        error: `"${item.productName}" is no longer available for ${item.startDate} → ${item.endDate}: ${availability.reason}`,
      }
    }
  }

  // Create linked rental requests through M05's service (overlap-protected).
  const rentalRequestIds = []
  const unlinkedRentals = []
  for (const item of cartItems) {
    if (item.mode !== ORDER_ITEM_MODES.RENTAL) continue

    if (!getRentalProductById(item.productId)) {
      unlinkedRentals.push(item.productName)
      continue
    }

    const res = submitRentalRequest({
      productId: item.productId,
      startDate: item.startDate,
      endDate: item.endDate,
      quantity: item.quantity,
      customerName,
      customerPhone,
      eventType,
      notes: `Created via checkout order for ${eventType}.`,
    })
    if (!res.ok) {
      return { ok: false, error: `Rental request failed for "${item.productName}": ${res.error}` }
    }
    rentalRequestIds.push(res.data.id)
  }

  // Simulated payment — replace with the M07 payment endpoint response.
  const isPayLater = paymentMethod === PAYMENT_METHODS.CASH_ON_DELIVERY
  const paymentStatus = isPayLater
    ? fulfillmentType === FULFILLMENT_TYPES.PICKUP
      ? PAYMENT_STATUS.PAY_ON_PICKUP
      : PAYMENT_STATUS.PAY_ON_DELIVERY
    : PAYMENT_STATUS.PAID

  const today = getTodayDateString()

  const items = cartItems.map((item) =>
    item.mode === ORDER_ITEM_MODES.RENTAL
      ? { ...item, rentalRequestId: rentalRequestIds.shift() || item.rentalRequestId || null }
      : { ...item, rentalRequestId: null }
  )

  // Single "Confirmed" timeline entry so the progress card never repeats the
  // same status label twice for one date.
  const confirmNotes = [
    paymentStatus === PAYMENT_STATUS.PAID
      ? `Payment received via ${paymentMethod}. Order confirmed.`
      : `Order confirmed. Payment (${paymentMethod}) to be settled on ${fulfillmentType.toLowerCase()}.`,
    ...(rentalRequestIds.length
      ? [
          `Rental request(s) ${rentalRequestIds.join(', ')} submitted to the supplier(s) for approval.`,
        ]
      : []),
    ...(unlinkedRentals.length
      ? [
          `Rental dates reserved with this order for: ${unlinkedRentals.join(', ')} — automated rental requests will follow once these listings join the shared product catalogue (M04).`,
        ]
      : []),
  ]

  const order = finalizeOrderTotals({
    id: nextOrderId(),
    customerId: customer?.id || 'cus-guest',
    customerName,
    customerEmail,
    customerPhone,
    eventType,
    fulfillmentType,
    ...(fulfillmentType === FULFILLMENT_TYPES.DELIVERY
      ? { deliveryAddress }
      : {
          pickupNote: 'Coordinate pickup times with each supplier after order confirmation.',
        }),
    paymentMethod,
    paymentStatus,
    items,
    notes: String(notes || '').trim(),
    orderStatus: ORDER_STATUS.CONFIRMED,
    timeline: [
      {
        status: ORDER_STATUS.CONFIRMED,
        date: today,
        note: confirmNotes.join(' '),
      },
    ],
    placedAt: today,
    estimatedDelivery: items.find((i) => i.mode === ORDER_ITEM_MODES.RENTAL)?.startDate || today,
    cancelReason: '',
  })

  const updated = [order, ...readOrders()]
  writeOrders(updated)
  clearCart()

  return { ok: true, data: order }
}

/**
 * Supplier/administrator action: advances the order one step forward
 * (Confirmed → Processing → Shipped → Delivered).
 */
export function advanceOrderStatus(orderId, actorNote = '') {
  const orders = readOrders()
  const target = orders.find((o) => o.id === orderId)
  if (!target) {
    return { ok: false, error: 'Order not found.' }
  }

  const next = getNextOrderStatus(target.orderStatus)
  if (!next) {
    return { ok: false, error: `Order is already ${target.orderStatus}.` }
  }

  const updated = orders.map((o) =>
    o.id === orderId
      ? {
          ...o,
          orderStatus: next,
          timeline: [
            ...o.timeline,
            {
              status: next,
              date: getTodayDateString(),
              note: actorNote.trim() || `Status updated to ${next} by supplier.`,
            },
          ],
        }
      : o
  )
  writeOrders(updated)
  return { ok: true, data: updated.find((o) => o.id === orderId) }
}

/**
 * Cancels an order (customer, supplier, or administrator) with a reason.
 */
export function cancelOrder(orderId, reason = '', { isAdmin = false } = {}) {
  const orders = readOrders()
  const target = orders.find((o) => o.id === orderId)
  if (!target) {
    return { ok: false, error: 'Order not found.' }
  }
  if (!canCancelOrder(target.orderStatus, { isAdmin })) {
    return {
      ok: false,
      error: `Orders in status "${target.orderStatus}" can no longer be cancelled.`,
    }
  }

  const cancelReason = String(reason || 'Cancelled by customer.').trim()
  const updated = orders.map((o) =>
    o.id === orderId
      ? {
          ...o,
          orderStatus: ORDER_STATUS.CANCELLED,
          cancelReason,
          timeline: [
            ...o.timeline,
            { status: ORDER_STATUS.CANCELLED, date: getTodayDateString(), note: cancelReason },
          ],
        }
      : o
  )
  writeOrders(updated)
  return { ok: true, data: updated.find((o) => o.id === orderId) }
}

/**
 * Re-adds every item of a past order to the cart. Rental items are shifted
 * to the next plausible upcoming window when their original dates have
 * passed, and availability is re-checked.
 */
export function reorderItems(orderId) {
  const order = getOrderById(orderId)
  if (!order) {
    return { ok: false, error: 'Order not found.' }
  }

  const failures = []
  for (const item of order.items) {
    const res = addToCartFromItem(item)
    if (!res.ok) {
      failures.push(`${item.productName}: ${res.error}`)
    }
  }

  if (failures.length === order.items.length) {
    return { ok: false, error: `Could not re-add any items. ${failures[0]}` }
  }

  return { ok: true, failures }
}

function addToCartFromItem(item) {
  if (item.mode === ORDER_ITEM_MODES.RENTAL) {
    let { startDate, endDate } = item
    const today = getTodayDateString()
    if (startDate < today) {
      startDate = addDaysToDateString(today, 7)
      endDate = addDaysToDateString(today, 7 + item.days - 1)
    }
    return addToCart({
      productId: item.productId,
      mode: ORDER_ITEM_MODES.RENTAL,
      quantity: item.quantity,
      startDate,
      endDate,
    })
  }
  return addToCart({
    productId: item.productId,
    mode: ORDER_ITEM_MODES.PURCHASE,
    quantity: item.quantity,
  })
}
