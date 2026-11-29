import mongoose from 'mongoose'
import { SUPPLIER_STATUS, values } from '../utils/constants.js'

const { Schema } = mongoose

/**
 * Business details of a supplier. One-to-one with a User whose role = 'supplier'.
 * Matches the supplier profile fields the frontend dashboards read
 * (supplierService.js / SupplierDashboardPage / AdminSuppliersPanel).
 *
 * Supplier registration flow (to confirm with M09): a new supplier starts as
 * 'Pending Review' and an admin changes it to 'Verified'.
 */
const supplierProfileSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    businessName: { type: String, required: [true, 'Business name is required'], trim: true, maxlength: 120 },
    location: { type: String, required: [true, 'Location is required'], trim: true, maxlength: 80 },
    phone: { type: String, trim: true },
    email: { type: String, lowercase: true, trim: true },
    description: { type: String, trim: true, maxlength: 600 },
    status: { type: String, enum: values(SUPPLIER_STATUS), default: SUPPLIER_STATUS.PENDING_REVIEW },
    // Aggregates - recalculated from Review documents (see Review.js)
    rating: { type: Number, min: 0, max: 5, default: 0 },
    reviewCount: { type: Number, min: 0, default: 0 },
    // Dashboard chips
    responseTime: { type: String, trim: true, default: '' },
    fulfillRate: { type: Number, min: 0, max: 100, default: 0 },
  },
  { timestamps: true }
)

supplierProfileSchema.index({ status: 1 })
supplierProfileSchema.index({ businessName: 1 })

/** Frontend calls it `joinedDate`. */
supplierProfileSchema.virtual('joinedDate').get(function joinedDate() {
  return this.createdAt
})

supplierProfileSchema.set('toJSON', { virtuals: true, versionKey: false })

export const SupplierProfile =
  mongoose.models.SupplierProfile || mongoose.model('SupplierProfile', supplierProfileSchema)
