import mongoose from 'mongoose'
import {
  ORDER_STATUS,
  PAYMENT_METHODS,
  PAYMENT_STATUS,
  FULFILLMENT_TYPES,
  PRODUCT_MODES,
  DATE_REGEX,
  values,
} from '../utils/constants.js'
import { inclusiveDays } from '../utils/availability.js'

const { Schema } = mongoose

/** Same business constants as client/src/utils/orderUtils.js */
export const DELIVERY_FEE = 2500
export const FREE_DELIVERY_THRESHOLD = 100000

const addressSchema = new Schema(
  {
    addressLine: { type: String, trim: true },
    city: { type: String, trim: true },
    district: { type: String, trim: true },
    postalCode: { type: String, trim: true },
  },
  { _id: false }
)

/**
 * One purchased or rented line. Product name / supplier name / prices are
 * SNAPSHOTS - old orders must keep showing what the customer actually paid
 * even if the product price changes later.
 */
const orderItemSchema = new Schema({
  product: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
  supplier: { type: Schema.Types.ObjectId, ref: 'SupplierProfile', required: true },
  productName: { type: String, required: true, trim: true },
  supplierName: { type: String, trim: true },
  mode: { type: String, enum: values(PRODUCT_MODES), required: true },
  quantity: { type: Number, required: true, min: 1, validate: Number.isInteger },

  // purchase lines
  unitPrice: { type: Number, min: 0 },

  // rental lines
  dailyRate: { type: Number, min: 0 },
  depositPerUnit: { type: Number, min: 0 },
  startDate: { type: String, match: DATE_REGEX },
  endDate: { type: String, match: DATE_REGEX },
  days: { type: Number, min: 1 },
  rentalSubtotal: { type: Number, min: 0 },
  depositAmount: { type: Number, min: 0, default: 0 },
  rentalRequest: { type: Schema.Types.ObjectId, ref: 'RentalRequest' }, // link to M05 rental

  lineTotal: { type: Number, required: true, min: 0 },
})

/**
 * Computes days / subtotal / deposit / lineTotal of ONE item.
 * Called from the ORDER's pre('validate') hook. (A parent's pre-validate hook
 * runs BEFORE its sub-documents' hooks, so the order must do this itself.)
 */
function computeLine(item, order) {
  if (item.mode === 'rental') {
    if (!item.startDate || !item.endDate) {
      order.invalidate('items', 'Rental lines need startDate and endDate')
      return
    }
    item.days = inclusiveDays(item.startDate, item.endDate)
    if (item.days < 1) {
      order.invalidate('items', 'Rental endDate must be on or after startDate')
      return
    }
    if (!Number.isFinite(item.dailyRate) || item.dailyRate < 0) {
      order.invalidate('items', 'Rental lines need a valid dailyRate of 0 or more')
      return
    }
    item.rentalSubtotal = item.dailyRate * item.days * item.quantity
    item.depositAmount = (item.depositPerUnit || 0) * item.quantity
    item.lineTotal = item.rentalSubtotal
  } else {
    if (!(item.unitPrice >= 0)) order.invalidate('items', 'Purchase lines need unitPrice')
    item.lineTotal = (item.unitPrice || 0) * item.quantity
  }
}

const timelineSchema = new Schema(
  {
    status: { type: String, required: true },
    date: { type: Date, default: Date.now },
    note: { type: String, trim: true, default: '' },
  },
  { _id: false }
)

const orderSchema = new Schema(
  {
    orderNumber: { type: String, required: true, unique: true, match: /^ORD-\d{4}-\d{4,}$/ }, // ORD-2026-1007
    customer: { type: Schema.Types.ObjectId, ref: 'User', required: true },

    // contact snapshot (entered at checkout)
    customerName: { type: String, required: true, trim: true },
    customerEmail: { type: String, required: true, lowercase: true, trim: true },
    customerPhone: { type: String, required: true, trim: true },

    eventType: { type: String, trim: true },
    notes: { type: String, trim: true, default: '' },

    fulfillmentType: { type: String, enum: values(FULFILLMENT_TYPES), required: true },
    deliveryAddress: { type: addressSchema, default: undefined },
    pickupNote: { type: String, trim: true },

    paymentMethod: { type: String, enum: values(PAYMENT_METHODS), required: true },
    paymentStatus: { type: String, enum: values(PAYMENT_STATUS), required: true },

    items: {
      type: [orderItemSchema],
      validate: [(a) => Array.isArray(a) && a.length > 0, 'An order needs at least one item'],
    },

    // money - always recomputed in pre('validate') below (LKR)
    itemsSubtotal: { type: Number, min: 0, default: 0 },
    depositTotal: { type: Number, min: 0, default: 0 },
    deliveryFee: { type: Number, min: 0, default: 0 },
    orderTotal: { type: Number, min: 0, default: 0 },

    orderStatus: { type: String, enum: values(ORDER_STATUS), default: ORDER_STATUS.CONFIRMED },
    timeline: [timelineSchema],
    placedAt: { type: Date, default: Date.now },
    estimatedDelivery: { type: String, match: DATE_REGEX },
    cancelReason: { type: String, trim: true },
  },
  { timestamps: true }
)

orderSchema.pre('validate', function finalizeTotals(next) {
  this.items.forEach((item) => computeLine(item, this))
  this.itemsSubtotal = this.items.reduce((s, i) => s + (i.lineTotal || 0), 0)
  this.depositTotal = this.items
    .filter((i) => i.mode === 'rental')
    .reduce((s, i) => s + (i.depositAmount || 0), 0)
  this.deliveryFee =
    this.fulfillmentType === FULFILLMENT_TYPES.DELIVERY && this.itemsSubtotal < FREE_DELIVERY_THRESHOLD
      ? DELIVERY_FEE
      : 0
  this.orderTotal = this.itemsSubtotal + this.depositTotal + this.deliveryFee

  if (this.fulfillmentType === FULFILLMENT_TYPES.DELIVERY && !this.deliveryAddress?.addressLine) {
    this.invalidate('deliveryAddress', 'Delivery orders need a delivery address')
  }
  if (this.orderStatus === ORDER_STATUS.CANCELLED && !this.cancelReason) {
    this.invalidate('cancelReason', 'A cancelled order needs a cancel reason')
  }
  next()
})

orderSchema.index({ customer: 1, placedAt: -1 })
orderSchema.index({ 'items.supplier': 1, orderStatus: 1 }) // supplier dashboard
orderSchema.index({ orderStatus: 1 })

orderSchema.set('toJSON', { virtuals: true, versionKey: false })

export const Order = mongoose.models.Order || mongoose.model('Order', orderSchema)
