import mongoose from 'mongoose'
import { PRODUCT_MODES, DATE_REGEX, values } from '../utils/constants.js'

const { Schema } = mongoose

/**
 * Cart line = product + mode (+ dates for rentals).
 * Prices are NOT stored here - they are read from Product at checkout so the
 * cart can never hold a stale price. (Frontend `lineId` is virtual.)
 */
const cartItemSchema = new Schema({
  product: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
  mode: { type: String, enum: values(PRODUCT_MODES), required: true },
  quantity: { type: Number, required: true, min: [1, 'Quantity must be at least 1'], validate: Number.isInteger },
  startDate: { type: String, match: [DATE_REGEX, 'startDate must be YYYY-MM-DD'] },
  endDate: { type: String, match: [DATE_REGEX, 'endDate must be YYYY-MM-DD'] },
})

cartItemSchema.pre('validate', function rentalNeedsDates(next) {
  if (this.mode === 'rental') {
    if (!this.startDate || !this.endDate) {
      this.invalidate('startDate', 'Rental lines need startDate and endDate')
    } else if (this.endDate < this.startDate) {
      this.invalidate('endDate', 'endDate must be on or after startDate')
    }
  }
  next()
})

/** `<productId>:<mode>:<startDate|na>:<endDate|na>` - same format the React cart uses. */
cartItemSchema.virtual('lineId').get(function lineId() {
  return `${this.product}:${this.mode}:${this.startDate || 'na'}:${this.endDate || 'na'}`
})

const cartSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true }, // one cart per user
    items: [cartItemSchema],
  },
  { timestamps: true }
)

cartSchema.set('toJSON', { virtuals: true, versionKey: false })

export const Cart = mongoose.models.Cart || mongoose.model('Cart', cartSchema)
