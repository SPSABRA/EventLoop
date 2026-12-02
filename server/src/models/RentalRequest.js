import mongoose from 'mongoose'
import {
  REQUEST_STATUS,
  LIFECYCLE_STATUS,
  DEPOSIT_STATUS,
  DATE_REGEX,
  values,
} from '../utils/constants.js'
import { inclusiveDays, evaluateAvailability } from '../utils/availability.js'

const { Schema } = mongoose

/**
 * Rental request / booking - field list from docs/rental-module-spec.md (M05).
 * Dates are strings (YYYY-MM-DD, inclusive) on purpose: that is what the React
 * rental module sends, and plain string comparison is safe for this format.
 */
const rentalRequestSchema = new Schema(
  {
    requestNumber: { type: String, required: true, unique: true, match: /^RNT-\d{4}-\d{3,}$/ }, // RNT-2026-101
    product: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    customer: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    supplier: { type: Schema.Types.ObjectId, ref: 'SupplierProfile', required: true },
    order: { type: Schema.Types.ObjectId, ref: 'Order' }, // set when created through checkout

    // snapshots shown in tables (so history stays readable)
    productName: { type: String, trim: true },
    customerName: { type: String, trim: true },
    customerPhone: { type: String, trim: true },
    supplierName: { type: String, trim: true },

    eventType: { type: String, trim: true, maxlength: 120 },
    notes: { type: String, trim: true, maxlength: 500, default: '' },
    supplierNote: { type: String, trim: true, maxlength: 500, default: '' },

    startDate: { type: String, required: true, match: [DATE_REGEX, 'startDate must be YYYY-MM-DD'] },
    endDate: { type: String, required: true, match: [DATE_REGEX, 'endDate must be YYYY-MM-DD'] },
    days: { type: Number, min: 1 },
    quantity: { type: Number, required: true, min: [1, 'Quantity must be at least 1'], validate: Number.isInteger },

    // money (LKR). dailyRate is a snapshot at booking time.
    dailyRate: { type: Number, required: true, min: 0 },
    rentalSubtotal: { type: Number, min: 0 },
    depositAmount: { type: Number, required: true, min: 0 },
    deductionAmount: { type: Number, min: 0, default: 0 },
    refundedAmount: { type: Number, min: 0, default: 0 },

    requestStatus: { type: String, enum: values(REQUEST_STATUS), default: REQUEST_STATUS.PENDING },
    lifecycleStatus: { type: String, enum: values(LIFECYCLE_STATUS), default: LIFECYCLE_STATUS.AWAITING_COLLECTION },
    depositStatus: { type: String, enum: values(DEPOSIT_STATUS), default: DEPOSIT_STATUS.PENDING_HOLD },
  },
  { timestamps: true }
)

rentalRequestSchema.pre('validate', function rules(next) {
  if (this.startDate && this.endDate) {
    if (this.endDate < this.startDate) {
      this.invalidate('endDate', 'endDate must be on or after startDate')
    } else {
      this.days = inclusiveDays(this.startDate, this.endDate)
      this.rentalSubtotal = this.days * this.dailyRate * this.quantity
    }
  }
  if (this.deductionAmount > this.depositAmount) {
    this.invalidate('deductionAmount', 'Deduction cannot be more than the deposit')
  }
  if (this.refundedAmount > this.depositAmount) {
    this.invalidate('refundedAmount', 'Refund cannot be more than the deposit')
  }
  if (this.deductionAmount + this.refundedAmount > this.depositAmount) {
    this.invalidate('refundedAmount', 'Deduction and refund cannot exceed the deposit combined')
  }
  // Refund only after the equipment is returned (spec: lifecycle Returned -> Completed)
  if (this.refundedAmount > 0 || this.deductionAmount > 0) {
    if (![LIFECYCLE_STATUS.RETURNED, LIFECYCLE_STATUS.COMPLETED].includes(this.lifecycleStatus)) {
      this.invalidate('lifecycleStatus', 'Deposit can be refunded only after the item is Returned')
    }
  }
  next()
})

// Availability queries: "all Approved requests of product X overlapping [a,b]"
rentalRequestSchema.index({ product: 1, requestStatus: 1, startDate: 1, endDate: 1 })
rentalRequestSchema.index({ customer: 1, createdAt: -1 })
rentalRequestSchema.index({ supplier: 1, requestStatus: 1 })

/**
 * Availability check used by M07 (both when a customer submits a request and
 * again when a supplier approves - spec "Overlap Prevention (Critical)").
 *
 *   const result = await RentalRequest.checkAvailability({
 *     productId, startDate, endDate, quantity, excludeRequestId })
 *   if (!result.available) -> respond 409 Conflict
 *
 * Only `Approved` requests reserve stock; Pending/Rejected/Cancelled do not.
 */
rentalRequestSchema.statics.checkAvailability = async function checkAvailability({
  productId,
  startDate,
  endDate,
  quantity = 1,
  excludeRequestId = null,
}) {
  const Product = mongoose.model('Product')
  const product = await Product.findById(productId).select('rental modes active')
  if (!product || !product.active || !product.modes?.includes('rental') || !product.rental) {
    return { available: false, reason: 'Product is not active or is not available for rental', peakReserved: 0, remaining: 0, totalStock: 0 }
  }
  const filter = {
    product: productId,
    requestStatus: REQUEST_STATUS.APPROVED,
    startDate: { $lte: endDate }, // overlap: aStart <= bEnd
    endDate: { $gte: startDate }, //          && aEnd   >= bStart
  }
  if (excludeRequestId) filter._id = { $ne: excludeRequestId }
  const approved = await this.find(filter).select('startDate endDate quantity').lean()
  return evaluateAvailability({
    totalStock: product.rental.totalStock,
    approvedRequests: approved,
    startDate,
    endDate,
    quantity,
  })
}

rentalRequestSchema.set('toJSON', { virtuals: true, versionKey: false })

export const RentalRequest =
  mongoose.models.RentalRequest || mongoose.model('RentalRequest', rentalRequestSchema)
