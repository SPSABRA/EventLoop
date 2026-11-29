/**
 * EventLoop - shared enums (M08 - Database).
 * Values are copied EXACTLY from the frontend files so that the database,
 * the API (M07) and the React pages all use the same strings:
 *   - utils/rentalUtils.js  (M05)  -> REQUEST / LIFECYCLE / DEPOSIT statuses
 *   - utils/orderUtils.js   (M03)  -> ORDER / PAYMENT / FULFILLMENT enums
 *   - services/supplierService.js  -> SUPPLIER_STATUSES
 *   - data/bundleRulesData.js (M06) -> EVENT_TYPES, bundle tiers
 */

export const ROLES = Object.freeze({
  CUSTOMER: 'customer',
  SUPPLIER: 'supplier',
  ADMIN: 'admin',
})

export const USER_STATUS = Object.freeze({
  ACTIVE: 'Active',
  SUSPENDED: 'Suspended',
})

export const SUPPLIER_STATUS = Object.freeze({
  VERIFIED: 'Verified',
  PENDING_REVIEW: 'Pending Review',
  SUSPENDED: 'Suspended',
})

export const PRODUCT_MODES = Object.freeze({
  PURCHASE: 'purchase',
  RENTAL: 'rental',
})

export const PRODUCT_CONDITIONS = Object.freeze([
  'New',
  'Used - Like New',
  'Used - Good',
  'Used - Fair',
])

export const EVENT_TYPES = Object.freeze([
  'Wedding',
  'Birthday Party',
  'University Event',
  'Corporate Event',
])

export const REQUEST_STATUS = Object.freeze({
  PENDING: 'Pending',
  APPROVED: 'Approved',
  REJECTED: 'Rejected',
  CANCELLED: 'Cancelled',
})

export const LIFECYCLE_STATUS = Object.freeze({
  AWAITING_COLLECTION: 'Awaiting Collection',
  COLLECTED: 'Collected',
  RETURNED: 'Returned',
  COMPLETED: 'Completed',
})

export const DEPOSIT_STATUS = Object.freeze({
  PENDING_HOLD: 'Pending Hold',
  HELD: 'Held',
  REFUNDED: 'Refunded',
  PARTIALLY_REFUNDED: 'Partially Refunded',
  FORFEITED: 'Forfeited',
  RELEASED_NOT_COLLECTED: 'Released (Not Collected)',
})

export const ORDER_STATUS = Object.freeze({
  CONFIRMED: 'Confirmed',
  PROCESSING: 'Processing',
  SHIPPED: 'Shipped',
  DELIVERED: 'Delivered',
  CANCELLED: 'Cancelled',
})

export const PAYMENT_METHODS = Object.freeze({
  CARD: 'Card Payment',
  BANK_TRANSFER: 'Bank Transfer',
  CASH_ON_DELIVERY: 'Cash on Delivery',
})

export const PAYMENT_STATUS = Object.freeze({
  PAID: 'Paid',
  PAY_ON_DELIVERY: 'Pay on Delivery',
  PAY_ON_PICKUP: 'Pay on Pickup',
})

export const FULFILLMENT_TYPES = Object.freeze({
  DELIVERY: 'Delivery',
  PICKUP: 'Pickup',
})

export const BUNDLE_TIERS = Object.freeze(['essential', 'standard', 'premium'])

export const ACQUISITION_MODES = Object.freeze(['Rental', 'Purchase'])

/** Strict calendar date used by the rental module: YYYY-MM-DD */
export const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/

export const values = (obj) => Object.values(obj)
