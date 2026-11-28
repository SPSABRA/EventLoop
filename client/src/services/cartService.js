/**
 * EventLoop — Shopping Cart Service (M03 — Frontend Developer)
 *
 * Local-first cart persistence following the same pattern as M05's
 * `rentalService.js`. The cart is intentionally product-catalogue agnostic:
 * `addToCart` accepts a resolved product object so M04 (Catalogue) can call it
 * from product cards/details once the catalogue lands.
 *
 * M07 (Backend API): swap the localStorage reads/writes for
 * `apiClient.get('/cart')` / `apiClient.post('/cart/items')` etc. — the page
 * components only consume the exported functions below.
 */

import { getInventory } from './supplierService.js'
import { getRentalRequests } from './rentalService.js'
import {
  checkRentalAvailability,
  validateRentalDates,
  calculateRentalDays,
} from '../utils/rentalUtils.js'
import { ORDER_ITEM_MODES } from '../utils/orderUtils.js'

const STORAGE_KEY = 'eventloop_cart_v1'

/** Custom DOM event fired whenever the cart changes (used by the Navbar badge). */
export const CART_CHANGED_EVENT = 'eventloop:cart-changed'

function readCart() {
  if (typeof window === 'undefined' || !window.localStorage) {
    return { items: [] }
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) {
      return { items: [] }
    }
    const parsed = JSON.parse(raw)
    return { items: Array.isArray(parsed?.items) ? parsed.items : [] }
  } catch {
    return { items: [] }
  }
}

function writeCart(cart) {
  if (typeof window !== 'undefined' && window.localStorage) {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cart))
    window.dispatchEvent(new CustomEvent(CART_CHANGED_EVENT, { detail: cart }))
  }
  return cart
}

export function getCart() {
  return readCart()
}

export function getCartCount() {
  return readCart().items.reduce((sum, item) => sum + Number(item.quantity || 0), 0)
}

export function clearCart() {
  return writeCart({ items: [] })
}

function findInventoryProduct(productId) {
  return getInventory().find((p) => p.id === productId) || null
}

function buildCartLine({ product, mode, quantity, startDate, endDate }) {
  if (mode === ORDER_ITEM_MODES.RENTAL) {
    const meta = product.rental || {}
    const days = calculateRentalDays(startDate, endDate)
    const dailyRate = meta.dailyRate ?? product.price
    const depositPerUnit = meta.depositPerUnit ?? Math.round(dailyRate * 1.5)
    return {
      lineId: `${product.id}:rental:${startDate}:${endDate}`,
      mode,
      productId: product.id,
      productName: product.name,
      image: product.image,
      category: product.category,
      condition: product.condition,
      supplierName: product.supplierName,
      supplierId: product.supplierId,
      quantity,
      dailyRate,
      depositPerUnit,
      startDate,
      endDate,
      days,
      lineTotal: dailyRate * days * quantity,
      depositAmount: depositPerUnit * quantity,
      stock: meta.totalStock ?? 1,
    }
  }

  const unitPrice = product.purchasePrice ?? product.price
  return {
    lineId: `${product.id}:purchase`,
    mode,
    productId: product.id,
    productName: product.name,
    image: product.image,
    category: product.category,
    condition: product.condition,
    supplierName: product.supplierName,
    supplierId: product.supplierId,
    quantity,
    unitPrice,
    lineTotal: unitPrice * quantity,
    depositAmount: 0,
    stock: product.stock ?? 0,
  }
}

/**
 * Adds a product to the cart (or increments an existing matching line).
 * Rental additions are availability-checked against live rental requests
 * (M05 module) so a conflicting period never enters the cart.
 *
 * Replace with `apiClient.post('/cart/items', payload)` when M07 is ready.
 */
export function addToCart({ productId, mode = ORDER_ITEM_MODES.PURCHASE, quantity = 1, startDate, endDate }) {
  const product = findInventoryProduct(productId)
  if (!product) {
    return { ok: false, error: 'Product not found in the marketplace catalogue.' }
  }

  const qty = Math.floor(Number(quantity))
  if (!Number.isInteger(qty) || qty < 1) {
    return { ok: false, error: 'Quantity must be at least 1.' }
  }

  const cart = readCart()

  if (mode === ORDER_ITEM_MODES.RENTAL) {
    if (!product.modes?.includes('rental')) {
      return { ok: false, error: 'This product is not available for rental.' }
    }

    const dateCheck = validateRentalDates(startDate, endDate)
    if (!dateCheck.valid) {
      return { ok: false, error: dateCheck.error }
    }

    const availability = checkRentalAvailability({
      product: { ...product, totalStock: product.rental?.totalStock ?? 1 },
      bookings: getRentalRequests(),
      startDate,
      endDate,
      requestedQuantity: qty,
    })
    if (!availability.available) {
      return { ok: false, error: availability.reason }
    }
  } else if (!product.modes?.includes('purchase')) {
    return { ok: false, error: 'This product is not available for purchase.' }
  }

  const line = buildCartLine({ product, mode, quantity: qty, startDate, endDate })
  const existing = cart.items.find((i) => i.lineId === line.lineId)
  const requestedTotal = (existing?.quantity || 0) + qty

  if (requestedTotal > line.stock) {
    return {
      ok: false,
      error: `Only ${line.stock} unit(s) available for ${
        mode === ORDER_ITEM_MODES.RENTAL ? 'these dates' : 'purchase'
      }.`,
    }
  }

  if (existing) {
    cart.items = cart.items.map((i) =>
      i.lineId === line.lineId ? { ...i, quantity: requestedTotal, ...recalculateLine(i.mode, { ...i, quantity: requestedTotal }) } : i
    )
  } else {
    cart.items.push(line)
  }

  writeCart(cart)
  return { ok: true, cart }
}

function recalculateLine(mode, line) {
  if (mode === ORDER_ITEM_MODES.RENTAL) {
    const lineTotal = line.dailyRate * line.days * line.quantity
    return { lineTotal, depositAmount: line.depositPerUnit * line.quantity }
  }
  return { lineTotal: line.unitPrice * line.quantity }
}

/**
 * Updates the quantity of a cart line, re-validating rental availability
 * (ignoring the line's own future contribution — the cart is not a booking).
 */
export function updateCartQuantity(lineId, quantity) {
  const cart = readCart()
  const line = cart.items.find((i) => i.lineId === lineId)
  if (!line) {
    return { ok: false, error: 'Cart item not found.' }
  }

  const qty = Math.floor(Number(quantity))
  if (!Number.isInteger(qty) || qty < 1) {
    return { ok: false, error: 'Quantity must be at least 1.' }
  }
  if (qty > line.stock) {
    return { ok: false, error: `Only ${line.stock} unit(s) available.` }
  }

  if (line.mode === ORDER_ITEM_MODES.RENTAL) {
    const product = findInventoryProduct(line.productId)
    const availability = checkRentalAvailability({
      product: { ...product, totalStock: product.rental?.totalStock ?? 1 },
      bookings: getRentalRequests(),
      startDate: line.startDate,
      endDate: line.endDate,
      requestedQuantity: qty,
    })
    if (!availability.available) {
      return { ok: false, error: availability.reason }
    }
  }

  cart.items = cart.items.map((i) =>
    i.lineId === lineId ? { ...i, quantity: qty, ...recalculateLine(i.mode, { ...i, quantity: qty }) } : i
  )
  writeCart(cart)
  return { ok: true, cart }
}

/**
 * Updates the rental dates of a cart line (availability re-checked).
 */
export function updateCartRentalDates(lineId, startDate, endDate) {
  const cart = readCart()
  const line = cart.items.find((i) => i.lineId === lineId)
  if (!line || line.mode !== ORDER_ITEM_MODES.RENTAL) {
    return { ok: false, error: 'Rental cart item not found.' }
  }

  const dateCheck = validateRentalDates(startDate, endDate)
  if (!dateCheck.valid) {
    return { ok: false, error: dateCheck.error }
  }

  const product = findInventoryProduct(line.productId)
  const availability = checkRentalAvailability({
    product: { ...product, totalStock: product.rental?.totalStock ?? 1 },
    bookings: getRentalRequests(),
    startDate,
    endDate,
    requestedQuantity: line.quantity,
  })
  if (!availability.available) {
    return { ok: false, error: availability.reason }
  }

  const days = calculateRentalDays(startDate, endDate)
  const newLineId = `${line.productId}:rental:${startDate}:${endDate}`
  if (cart.items.some((i) => i.lineId === newLineId && i.lineId !== lineId)) {
    return {
      ok: false,
      error: 'This product is already in your cart for the selected dates. Adjust the quantity on the existing line instead.',
    }
  }

  cart.items = cart.items.map((i) =>
    i.lineId === lineId
      ? {
          ...i,
          startDate,
          endDate,
          days,
          lineId: newLineId,
          lineTotal: i.dailyRate * days * i.quantity,
        }
      : i
  )
  writeCart(cart)
  return { ok: true, cart }
}

export function removeCartItem(lineId) {
  const cart = readCart()
  cart.items = cart.items.filter((i) => i.lineId !== lineId)
  writeCart(cart)
  return { ok: true, cart }
}
