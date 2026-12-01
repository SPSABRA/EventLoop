import mongoose from 'mongoose'

const { Schema } = mongoose

/**
 * Customer review & rating of a product (M04 "customer-facing review and
 * rating functionality"). One review per customer per product.
 * After every save/delete the product's ratingAverage/ratingCount and the
 * supplier's rating/reviewCount are recalculated automatically.
 */
const reviewSchema = new Schema(
  {
    product: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    customer: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    order: { type: Schema.Types.ObjectId, ref: 'Order' }, // optional proof of purchase
    rating: {
      type: Number,
      required: [true, 'Rating is required'],
      min: [1, 'Rating must be between 1 and 5'],
      max: [5, 'Rating must be between 1 and 5'],
      validate: Number.isInteger,
    },
    title: { type: String, trim: true, maxlength: 100 },
    comment: { type: String, trim: true, maxlength: 1000 },
  },
  { timestamps: true }
)

reviewSchema.index({ product: 1, customer: 1 }, { unique: true })
reviewSchema.index({ product: 1, createdAt: -1 })

const round1 = (n) => Math.round(n * 10) / 10
const average = (rows) => (rows.length ? round1(rows.reduce((s, r) => s + r.rating, 0) / rows.length) : 0)

/** Recalculates product + supplier aggregates from the reviews collection. */
reviewSchema.statics.recalculateRatings = async function recalculateRatings(productId) {
  const Product = mongoose.model('Product')
  const SupplierProfile = mongoose.model('SupplierProfile')

  const productReviews = await this.find({ product: productId }).select('rating').lean()
  const product = await Product.findByIdAndUpdate(
    productId,
    { ratingAverage: average(productReviews), ratingCount: productReviews.length },
    { new: true }
  )
  if (!product) return

  // supplier = average over ALL reviews of all of its products
  const productIds = (await Product.find({ supplier: product.supplier }).select('_id').lean()).map((p) => p._id)
  const supplierReviews = await this.find({ product: { $in: productIds } }).select('rating').lean()
  await SupplierProfile.findByIdAndUpdate(product.supplier, {
    rating: average(supplierReviews),
    reviewCount: supplierReviews.length,
  })
}

reviewSchema.post('save', async function afterSave(doc) {
  await doc.constructor.recalculateRatings(doc.product)
})
reviewSchema.post('findOneAndDelete', async function afterDelete(doc) {
  if (doc) await doc.constructor.recalculateRatings(doc.product)
})

reviewSchema.set('toJSON', { virtuals: true, versionKey: false })

export const Review = mongoose.models.Review || mongoose.model('Review', reviewSchema)
