import mongoose from 'mongoose'
import {
  PRODUCT_MODES,
  PRODUCT_CONDITIONS,
  EVENT_TYPES,
  ACQUISITION_MODES,
  values,
} from '../utils/constants.js'

const { Schema } = mongoose

/**
 * Rental fields - exactly the "Product Rental Fields" agreed in
 * docs/rental-module-spec.md (M05): totalStock, dailyRate, depositPerUnit, depositTerms.
 */
const rentalTermsSchema = new Schema(
  {
    totalStock: { type: Number, required: true, min: [1, 'Rental stock must be at least 1'], validate: Number.isInteger },
    dailyRate: { type: Number, required: true, min: [1, 'Daily rate must be greater than 0'] }, // LKR
    depositPerUnit: { type: Number, required: true, min: 0, default: 0 }, // LKR
    depositTerms: { type: String, trim: true, maxlength: 300, default: 'Standard refundable equipment security deposit.' },
  },
  { _id: false }
)

/**
 * OPTIONAL hints used only by M06's rule-based bundle builder
 * (audio / lighting size bracket and what quantity scales with).
 * Taken from TEMPORARY_MOCK_BUNDLE_PRODUCTS in bundleRulesData.js.
 */
const bundleMetaSchema = new Schema(
  {
    audioTier: { type: String, enum: ['compact', 'standard', 'heavy'] },
    lightingTier: { type: String, enum: ['basic', 'enhanced', 'stage_concert'] },
    scalesWith: { type: String, enum: ['guests', 'tables', 'centerpieces'] },
  },
  { _id: false }
)

const productSchema = new Schema(
  {
    name: { type: String, required: [true, 'Product name is required'], trim: true, minlength: 3, maxlength: 160 },
    category: { type: Schema.Types.ObjectId, ref: 'Category', required: true },
    supplier: { type: Schema.Types.ObjectId, ref: 'SupplierProfile', required: true },
    shortDescription: { type: String, trim: true, maxlength: 400, default: '' },
    condition: { type: String, enum: PRODUCT_CONDITIONS, required: true, default: 'New' },
    location: { type: String, trim: true, maxlength: 80 },
    image: { type: String, trim: true }, // main image URL
    gallery: [{ type: String, trim: true }],

    /** Which ways the product can be acquired: ['purchase'], ['rental'] or both. */
    modes: {
      type: [{ type: String, enum: values(PRODUCT_MODES) }],
      validate: [(arr) => Array.isArray(arr) && arr.length > 0, 'Select at least one mode (purchase or rental)'],
    },

    // ---- Purchase side (new & pre-owned) ----
    purchasePrice: { type: Number, min: 0, default: null }, // LKR
    stock: { type: Number, min: 0, validate: { validator: (v) => v == null || Number.isInteger(v), message: 'Stock must be a whole number' }, default: null },

    // ---- Rental side ----
    rental: { type: rentalTermsSchema, default: null },

    // ---- Bundle builder (M06) ----
    unitLabel: { type: String, trim: true, default: '' }, // e.g. "per chair / day"
    allowedEventTypes: [{ type: String, enum: EVENT_TYPES }],
    defaultAcquisition: { type: String, enum: ACQUISITION_MODES },
    bundleMeta: { type: bundleMetaSchema, default: undefined },

    // ---- State & reviews (aggregates, kept by Review.js) ----
    active: { type: Boolean, default: true },
    ratingAverage: { type: Number, min: 0, max: 5, default: 0 },
    ratingCount: { type: Number, min: 0, default: 0 },
  },
  { timestamps: true }
)

// Cross-field validation: each selected mode needs its own price fields.
productSchema.pre('validate', function checkModes(next) {
  if (this.modes?.includes('purchase')) {
    if (!(Number(this.purchasePrice) > 0)) this.invalidate('purchasePrice', 'Purchase price must be greater than 0')
    if (this.stock == null) this.invalidate('stock', 'Stock is required for purchase listings')
  }
  if (this.modes?.includes('rental') && !this.rental) {
    this.invalidate('rental', 'Rental terms are required for rental listings')
  }
  if (!this.defaultAcquisition) {
    this.defaultAcquisition = this.modes?.includes('rental') ? 'Rental' : 'Purchase'
  }
  next()
})

// Indexes for catalogue (M04): browse by category, supplier, search, price filter
productSchema.index({ category: 1, active: 1 })
productSchema.index({ supplier: 1 })
productSchema.index({ purchasePrice: 1 })
productSchema.index({ 'rental.dailyRate': 1 })
productSchema.index({ name: 'text', shortDescription: 'text' })

/** "Purchase" | "Rental" | "Purchase & Rental" - the label the frontend shows. */
productSchema.virtual('transactionType').get(function transactionType() {
  const hasP = this.modes?.includes('purchase')
  const hasR = this.modes?.includes('rental')
  if (hasP && hasR) return 'Purchase & Rental'
  return hasR ? 'Rental' : 'Purchase'
})

/** Headline price the product card shows (daily rate for rental-first items). */
productSchema.virtual('price').get(function price() {
  if (this.modes?.includes('rental') && this.rental) return this.rental.dailyRate
  return this.purchasePrice
})

productSchema.virtual('currency').get(() => 'LKR')

productSchema.set('toJSON', { virtuals: true, versionKey: false })
productSchema.set('toObject', { virtuals: true })

export const Product = mongoose.models.Product || mongoose.model('Product', productSchema)
