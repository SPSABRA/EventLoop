/**
 * EventLoop — Shopping Cart Service (M03 — Frontend Developer)
 *
 * The cart accepts a resolved product object from the shared marketplace
 * catalogue (M04), while retaining productId-only lookup for existing M03
 * supplier-inventory callers.
 *
 * M07 (Backend API): replace the localStorage reads/writes with the shared
 * cart endpoints when the backend is ready.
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

/**
 * Normalize both M03 supplier listings and M04 catalogue products into the
 * small product shape consumed by the cart. Unknown stock stays null: the
 * client cannot safely invent a stock count, so the backend must validate it
 * again at checkout.
 */
function normalizeCartProduct(product, fallbackProductId) {
  if (!product || typeof product !== 'object') return null

  const rawId = product.id ?? product._id ?? fallbackProductId
  if (rawId == null || String(rawId).trim() === '') return null

  const category =
    typeof product.category === 'object'
      ? product.category?.name
      : product.category
  const supplier = product.supplier && typeof product.supplier === 'object'
    ? product.supplier
    : {}

  let modes = Array.isArray(product.modes) ? product.modes.filter(Boolean) : []
  if (!modes.length) {
    const transactionType = String(product.transactionType || '').toLowerCase()
    if (transactionType.includes('purchase') || product.purchasePrice != null) {
      modes.push(ORDER_ITEM_MODES.PURCHASE)
    }
    if (
      transactionType.includes('rental') ||
      product.rental ||
      product.rentalPrice != null
    ) {
      modes.push(ORDER_ITEM_MODES.RENTAL)
    }
    if (!modes.length) modes.push(ORDER_ITEM_MODES.PURCHASE)
  }

  const rental = product.rental && typeof product.rental === 'object'
    ? product.rental
    : modes.includes(ORDER_ITEM_MODES.RENTAL)
      ? {
          dailyRate: product.rentalPrice ?? product.price,
          totalStock: product.stock ?? 1,
          depositPerUnit: product.depositPerUnit ?? 0,
        }
      : null

  const rawStock =
    product.stock ??
    (modes.includes(ORDER_ITEM_MODES.PURCHASE) ? null : rental?.totalStock ?? null)
  const numericStock =
    rawStock == null || rawStock === ''
      ? null
      : Number.isFinite(Number(rawStock))
        ? Math.max(0, Math.floor(Number(rawStock)))
        : null

  const rawPurchasePrice =
    product.purchasePrice ??
    (modes.includes(ORDER_ITEM_MODES.PURCHASE) ? product.price : null)

  return {
    ...product,
    id: String(rawId),
    name: product.name || product.productName || 'Unnamed product',
    image: product.image || product.gallery?.[0] || '',
    category: category || product.categoryName || 'Uncategorised',
    condition: product.condition || 'Condition not specified',
    supplierName:
      product.supplierName ||
      supplier.businessName ||
      supplier.name ||
      'Supplier details unavailable',
    supplierId: product.supplierId ?? supplier.id ?? supplier._id ?? null,
    modes,
    purchasePrice:
      rawPurchasePrice == null || !Number.isFinite(Number(rawPurchasePrice))
        ? null
        : Number(rawPurchasePrice),
    price: Number(product.price || 0),
    stock: numericStock,
    rental,
  }
}

function findInventoryProduct(productId) {
  if (productId == null) return null
  return getInventory().find(
    (p) => String(p.id ?? p._id) === String(productId)
  ) || null
}

function resolveCartProduct(product, productId) {
  // M04 should pass its already-normalized catalogue product directly.
  // Existing M03 callers may continue passing only productId.
  const source = product && typeof product === 'object'
    ? product
    : findInventoryProduct(productId)

  return normalizeCartProduct(source, productId)
}

function buildCartLine({ product, mode, quantity, startDate, endDate }) {
  if (mode === ORDER_ITEM_MODES.RENTAL) {
    const meta = product.rental || {}
    const days = calculateRentalDays(startDate, endDate)
    const dailyRate = Number(meta.dailyRate ?? product.rentalPrice ?? product.price)
    const depositPerUnit = Number(
      meta.depositPerUnit ?? Math.round(dailyRate * 1.5)
    )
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
      stock: meta.totalStock ?? product.stock ?? 1,
    }
  }

  const unitPrice = Number(product.purchasePrice ?? product.price)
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
    // null means the catalogue did not provide a reliable stock count.
    stock: product.stock,
  }
}

/**
 * Adds a product to the cart (or increments an existing matching line).
 *
 * M04 usage:
 *   addToCart({ product, mode: 'purchase', quantity: 1 })
 *
 * Backward-compatible M03 usage:
 *   addToCart({ productId, mode: 'purchase', quantity: 1 })
 *
 * Rental additions are availability-checked against M05 rental requests.
 */
export function addToCart({
  product,
  productId,
  mode = ORDER_ITEM_MODES.PURCHASE,
  quantity = 1,
  startDate,
  endDate,
} = {}) {
  const resolvedProduct = resolveCartProduct(product, productId)
  if (!resolvedProduct) {
    return { ok: false, error: 'Product not found. Pass a catalogue product or a valid productId.' }
  }

  if (
    mode !== ORDER_ITEM_MODES.PURCHASE &&
    mode !== ORDER_ITEM_MODES.RENTAL
  ) {
    return { ok: false, error: 'Invalid cart item mode.' }
  }

  const qty = Math.floor(Number(quantity))
  if (!Number.isInteger(qty) || qty < 1) {
    return { ok: false, error: 'Quantity must be at least 1.' }
  }

  const cart = readCart()

  if (mode === ORDER_ITEM_MODES.RENTAL) {
    if (!resolvedProduct.modes?.includes(ORDER_ITEM_MODES.RENTAL)) {
      return { ok: false, error: 'This product is not available for rental.' }
    }

    const dateCheck = validateRentalDates(startDate, endDate)
    if (!dateCheck.valid) {
      return { ok: false, error: dateCheck.error }
    }

    const availability = checkRentalAvailability({
      product: {
        ...resolvedProduct,
        totalStock:
          resolvedProduct.rental?.totalStock ??
          resolvedProduct.stock ??
          1,
      },
      bookings: getRentalRequests(),
      startDate,
      endDate,
      requestedQuantity: qty,
    })
    if (!availability.available) {
      return { ok: false, error: availability.reason }
    }
  } else if (!resolvedProduct.modes?.includes(ORDER_ITEM_MODES.PURCHASE)) {
    return { ok: false, error: 'This product is not available for purchase.' }
  }

  const line = buildCartLine({
    product: resolvedProduct,
    mode,
    quantity: qty,
    startDate,
    endDate,
  })
  const existing = cart.items.find((item) => item.lineId === line.lineId)
  const requestedTotal = (existing?.quantity || 0) + qty
  const stockLimit = line.stock ?? existing?.stock ?? null

  // Only enforce the client-side limit when the catalogue supplied a known
  // stock value. M07 must still validate stock authoritatively at checkout.
  if (stockLimit != null && requestedTotal > stockLimit) {
    return {
      ok: false,
      error: `Only ${stockLimit} unit(s) available for ${
        mode === ORDER_ITEM_MODES.RENTAL ? 'these dates' : 'purchase'
      }.`,
    }
  }

  if (existing) {
    cart.items = cart.items.map((item) =>
      item.lineId === line.lineId
        ? {
            ...item,
            quantity: requestedTotal,
            ...recalculateLine(item.mode, { ...item, quantity: requestedTotal }),
          }
        : item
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
 * Updates a cart line quantity. Rental availability is checked from the stock
 * and product id saved on the cart line, so M04 products do not need to exist
 * in M03's separate supplier-inventory store.
 */
export function updateCartQuantity(lineId, quantity) {
  const cart = readCart()
  const line = cart.items.find((item) => item.lineId === lineId)
  if (!line) {
    return { ok: false, error: 'Cart item not found.' }
  }

  const qty = Math.floor(Number(quantity))
  if (!Number.isInteger(qty) || qty < 1) {
    return { ok: false, error: 'Quantity must be at least 1.' }
  }
  if (line.stock != null && qty > line.stock) {
    return { ok: false, error: `Only ${line.stock} unit(s) available.` }
  }

  if (line.mode === ORDER_ITEM_MODES.RENTAL) {
    const availability = checkRentalAvailability({
      product: {
        id: line.productId,
        totalStock: line.stock ?? 1,
      },
      bookings: getRentalRequests(),
      startDate: line.startDate,
      endDate: line.endDate,
      requestedQuantity: qty,
    })
    if (!availability.available) {
      return { ok: false, error: availability.reason }
    }
  }

  cart.items = cart.items.map((item) =>
    item.lineId === lineId
      ? { ...item, quantity: qty, ...recalculateLine(item.mode, { ...item, quantity: qty }) }
      : item
  )
  writeCart(cart)
  return { ok: true, cart }
}

/**
 * Updates the rental dates of a cart line (availability re-checked).
 */
export function updateCartRentalDates(lineId, startDate, endDate) {
  const cart = readCart()
  const line = cart.items.find((item) => item.lineId === lineId)
  if (!line || line.mode !== ORDER_ITEM_MODES.RENTAL) {
    return { ok: false, error: 'Rental cart item not found.' }
  }

  const dateCheck = validateRentalDates(startDate, endDate)
  if (!dateCheck.valid) {
    return { ok: false, error: dateCheck.error }
  }

  const availability = checkRentalAvailability({
    product: {
      id: line.productId,
      totalStock: line.stock ?? 1,
    },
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
  if (cart.items.some((item) => item.lineId === newLineId && item.lineId !== lineId)) {
    return {
      ok: false,
      error: 'This product is already in your cart for the selected dates. Adjust the quantity on the existing line instead.',
    }
  }

  cart.items = cart.items.map((item) =>
    item.lineId === lineId
      ? {
          ...item,
          startDate,
          endDate,
          days,
          lineId: newLineId,
          lineTotal: item.dailyRate * days * item.quantity,
        }
      : item
  )
  writeCart(cart)
  return { ok: true, cart }
}

export function removeCartItem(lineId) {
  const cart = readCart()
  cart.items = cart.items.filter((item) => item.lineId !== lineId)
  writeCart(cart)
  return { ok: true, cart }
}
