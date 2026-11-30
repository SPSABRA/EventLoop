/**
 * EventLoop — Order, Cart & Checkout Utilities (M03 — Frontend Developer)
 *
 * Shared helpers for the shopping cart, checkout, order confirmation,
 * order history, supplier dashboard and administrator dashboard interfaces.
 * Status enums intentionally mirror the style of `rentalUtils.js` (M05) so
 * M08 (Database) can map them to Mongoose enums and M07 (Backend API) can
 * mirror them in REST responses.
 */

import { formatLKR } from './rentalUtils.js'

export { formatLKR }

export const ORDER_STATUS = {
  CONFIRMED: 'Confirmed',
  PROCESSING: 'Processing',
  SHIPPED: 'Shipped',
  DELIVERED: 'Delivered',
  CANCELLED: 'Cancelled',
}

/** Forward-only fulfillment flow suppliers advance through. */
export const ORDER_STATUS_FLOW = [
  ORDER_STATUS.CONFIRMED,
  ORDER_STATUS.PROCESSING,
  ORDER_STATUS.SHIPPED,
  ORDER_STATUS.DELIVERED,
]

export const PAYMENT_METHODS = {
  CARD: 'Card Payment',
  BANK_TRANSFER: 'Bank Transfer',
  CASH_ON_DELIVERY: 'Cash on Delivery',
}

export const PAYMENT_STATUS = {
  PAID: 'Paid',
  PAY_ON_DELIVERY: 'Pay on Delivery',
  PAY_ON_PICKUP: 'Pay on Pickup',
}

export const FULFILLMENT_TYPES = {
  DELIVERY: 'Delivery',
  PICKUP: 'Pickup',
}

/** Flat island-wide delivery fee (LKR) applied at checkout. */
export const DELIVERY_FEE = 2500

/** Orders whose items subtotal reaches this threshold get free delivery. */
export const FREE_DELIVERY_THRESHOLD = 100000

export const ORDER_ITEM_MODES = {
  PURCHASE: 'purchase',
  RENTAL: 'rental',
}

/**
 * Returns the next fulfillment status in the forward-only flow, or null
 * when the order is already Delivered / Cancelled.
 */
export function getNextOrderStatus(orderStatus) {
  const idx = ORDER_STATUS_FLOW.indexOf(orderStatus)
  if (idx === -1 || idx === ORDER_STATUS_FLOW.length - 1) return null
  return ORDER_STATUS_FLOW[idx + 1]
}

/**
 * Customers may cancel an order only before it ships; administrators may
 * also cancel while Delivered has not been reached.
 */
export function canCancelOrder(orderStatus, { isAdmin = false } = {}) {
  if (orderStatus === ORDER_STATUS.CANCELLED) return false
  if (orderStatus === ORDER_STATUS.DELIVERED) return false
  if (isAdmin) return true
  return [ORDER_STATUS.CONFIRMED, ORDER_STATUS.PROCESSING].includes(orderStatus)
}

/**
 * Computes totals for a cart (or order item list) and a fulfillment choice.
 * Rental deposits are tracked separately because they are refundable via
 * the M05 rental module after equipment return.
 */
export function calculateCartTotals(items = [], fulfillmentType = FULFILLMENT_TYPES.DELIVERY) {
  const purchaseItems = items.filter((i) => i.mode === ORDER_ITEM_MODES.PURCHASE)
  const rentalItems = items.filter((i) => i.mode === ORDER_ITEM_MODES.RENTAL)

  const itemsSubtotal = items.reduce((sum, i) => sum + Number(i.lineTotal || 0), 0)
  const depositTotal = rentalItems.reduce(
    (sum, i) => sum + Number(i.depositAmount || 0),
    0
  )

  let deliveryFee = 0
  if (
    fulfillmentType === FULFILLMENT_TYPES.DELIVERY &&
    itemsSubtotal < FREE_DELIVERY_THRESHOLD
  ) {
    deliveryFee = DELIVERY_FEE
  }

  return {
    purchaseCount: purchaseItems.length,
    rentalCount: rentalItems.length,
    itemsSubtotal,
    depositTotal,
    deliveryFee,
    orderTotal: itemsSubtotal + depositTotal + deliveryFee,
  }
}

/**
 * Filters orders by a free-text query (order id, product name, supplier).
 */
export function filterOrdersByQuery(orders = [], query = '') {
  const q = String(query).trim().toLowerCase()
  if (!q) return orders
  return orders.filter((order) => {
    const haystack = [
      order.id,
      order.customerName,
      ...order.items.map((i) => `${i.productName} ${i.supplierName}`),
    ]
      .join(' ')
      .toLowerCase()
    return haystack.includes(q)
  })
}

/**
 * Recomputes an order's money fields from its item list so stored records
 * and runtime-created orders always share identical arithmetic.
 */
export function finalizeOrderTotals(order) {
  const itemsSubtotal = order.items.reduce((sum, i) => sum + i.lineTotal, 0)
  const depositTotal = order.items
    .filter((i) => i.mode === ORDER_ITEM_MODES.RENTAL)
    .reduce((sum, i) => sum + i.depositAmount, 0)
  // Mirrors `calculateCartTotals`: delivery is free once the items subtotal
  // reaches the free-delivery threshold, otherwise the flat fee applies.
  const deliveryFee =
    order.fulfillmentType === FULFILLMENT_TYPES.DELIVERY &&
    itemsSubtotal < FREE_DELIVERY_THRESHOLD
      ? DELIVERY_FEE
      : 0
  return {
    ...order,
    itemsSubtotal,
    depositTotal,
    deliveryFee,
    orderTotal: itemsSubtotal + depositTotal + deliveryFee,
  }
}

/**
 * Returns the line total for a single order/cart item.
 */
export function calculateItemLineTotal(item) {
  if (item.mode === ORDER_ITEM_MODES.RENTAL) {
    return Number(item.dailyRate || 0) * Number(item.days || 0) * Number(item.quantity || 1)
  }
  return Number(item.unitPrice || 0) * Number(item.quantity || 1)
}

/**
 * Formats a YYYY-MM-DD string as "12 Mar 2026" for display.
 */
export function formatDisplayDate(dateStr) {
  if (!dateStr) return '—'
  const ms = Date.parse(`${dateStr}T00:00:00`)
  if (Number.isNaN(ms)) return dateStr
  return new Date(ms).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

/**
 * Generates initials (e.g., "Ada Lovelace" -> "AL") for avatar chips.
 */
export function getNameInitials(name = '') {
  return String(name)
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('')
}

/**
 * Builds a trailing N-month series (oldest → newest, ending with the current
 * month) from an order list, for the dashboard revenue/spending bar charts.
 * `valueOf(order)` returns the amount to attribute to that order's month
 * (e.g. items subtotal, or supplier-attributable revenue).
 *
 * Returns [{ key, label, value, hint }] where label is the short month name
 * and hint is the tooltip text shown on hover.
 */
export function buildMonthlySeries(
  orders = [],
  { months = 6, valueOf = () => 0, hintLabel = 'Total' } = {}
) {
  const now = new Date()
  const buckets = []

  for (let offset = months - 1; offset >= 0; offset -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - offset, 1)
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    buckets.push({
      key,
      // "Sept" (en-GB) is clipped to the conventional 3-letter "Sep".
      label: d.toLocaleDateString('en-GB', { month: 'short' }).slice(0, 3),
      year: d.getFullYear(),
      value: 0,
    })
  }

  const byKey = new Map(buckets.map((b) => [b.key, b]))
  for (const order of orders) {
    const key = String(order.placedAt || '').slice(0, 7)
    const bucket = byKey.get(key)
    if (bucket) bucket.value += valueOf(order)
  }

  return buckets.map((b) => ({
    ...b,
    hint: `${b.label} ${b.year} · ${hintLabel}: ${formatLKR(b.value)}`,
  }))
}

/**
 * Counts orders per status, keeping the canonical flow order, for the admin
 * donut chart and the order-history status pills.
 */
export function countOrdersByStatus(orders = []) {
  const counts = {}
  for (const status of Object.values(ORDER_STATUS)) counts[status] = 0
  for (const order of orders) {
    if (counts[order.orderStatus] != null) counts[order.orderStatus] += 1
  }
  return counts
}
