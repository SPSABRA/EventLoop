import mongoose from 'mongoose'
import { EVENT_TYPES, BUNDLE_TIERS, ACQUISITION_MODES } from '../utils/constants.js'

const { Schema } = mongoose

/**
 * A bundle a customer saved from the Event Bundle Builder.
 * Structure copied from "5.3 For M08" in docs/bundle-builder-spec.md (M06).
 * (The recommendation itself is rule-based and computed by the API; only the
 * customer's SAVED result is stored here.)
 */
const bundleItemSchema = new Schema({
  product: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
  quantity: { type: Number, required: true, min: 1, validate: Number.isInteger },
  acquisitionMode: { type: String, enum: ACQUISITION_MODES, required: true },
  unitPrice: { type: Number, required: true, min: 0 },
  lineSubtotal: { type: Number, required: true, min: 0 },
})

const savedBundleSchema = new Schema(
  {
    customer: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    eventType: { type: String, enum: EVENT_TYPES, required: true },
    guestCount: { type: Number, required: true, min: 10, max: 2000, validate: Number.isInteger },
    budget: { type: Number, required: true, min: 10000, max: 10000000 },
    selectedTier: { type: String, enum: BUNDLE_TIERS, required: true },
    items: {
      type: [bundleItemSchema],
      validate: [(a) => Array.isArray(a) && a.length > 0, 'A bundle needs at least one item'],
    },
    totals: {
      rentalSubtotal: { type: Number, min: 0, default: 0 },
      purchaseSubtotal: { type: Number, min: 0, default: 0 },
      totalPackageCost: { type: Number, min: 0, default: 0 },
    },
    estimatedSavings: { type: Number, default: 0 },
  },
  { timestamps: true }
)

savedBundleSchema.pre('validate', function totals(next) {
  let rental = 0
  let purchase = 0
  for (const i of this.items) {
    i.lineSubtotal = i.quantity * i.unitPrice
    if (i.acquisitionMode === 'Rental') rental += i.lineSubtotal
    else purchase += i.lineSubtotal
  }
  this.totals = { rentalSubtotal: rental, purchaseSubtotal: purchase, totalPackageCost: rental + purchase }
  next()
})

savedBundleSchema.index({ customer: 1, createdAt: -1 })
savedBundleSchema.set('toJSON', { virtuals: true, versionKey: false })

export const SavedBundle = mongoose.models.SavedBundle || mongoose.model('SavedBundle', savedBundleSchema)
