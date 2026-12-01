import mongoose from 'mongoose'

const { Schema } = mongoose

/** The 8 marketplace categories from client/src/data/marketplaceData.js */
const categorySchema = new Schema(
  {
    name: { type: String, required: [true, 'Category name is required'], unique: true, trim: true, maxlength: 80 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    description: { type: String, trim: true, maxlength: 300 },
    iconName: { type: String, trim: true }, // lucide-react icon name used by the UI
    listingMode: { type: String, trim: true }, // e.g. "Rental & Purchase" (display label)
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true }
)

categorySchema.set('toJSON', { virtuals: true, versionKey: false })

export const Category = mongoose.models.Category || mongoose.model('Category', categorySchema)
