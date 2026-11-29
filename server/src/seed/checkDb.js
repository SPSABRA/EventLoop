/**
 * Quick health check - run after seeding:   npm run db:check
 * Prints document counts and a few sample queries (good screenshot evidence
 * for M10 testing / M11 documentation).
 */
import { connectDB, disconnectDB } from '../config/db.js'
import { User, SupplierProfile, Category, Product, Cart, Order, RentalRequest, Review, SavedBundle } from '../models/index.js'
import { addDays, todayString } from '../utils/availability.js'

try {
  await connectDB()

  console.log('\n== Collection counts ==')
  const models = { User, SupplierProfile, Category, Product, Cart, Order, RentalRequest, Review, SavedBundle }
  for (const [name, model] of Object.entries(models)) {
    console.log(`${name.padEnd(16)} ${await model.countDocuments()}`)
  }

  console.log('\n== Products with category + supplier (populate) ==')
  const products = await Product.find({ active: true }).populate('category', 'name').populate('supplier', 'businessName status').limit(5)
  for (const p of products) {
    console.log(`- ${p.name} | ${p.category.name} | ${p.supplier.businessName} | ${p.transactionType} | LKR ${p.price} | rating ${p.ratingAverage} (${p.ratingCount})`)
  }

  console.log('\n== Rental availability check (JBL system, stock = 1) ==')
  const jbl = await Product.findOne({ name: /JBL EON715/ })
  const today = todayString()
  const overlap = await RentalRequest.checkAvailability({ productId: jbl._id, startDate: addDays(today, 4), endDate: addDays(today, 6), quantity: 1 })
  const free = await RentalRequest.checkAvailability({ productId: jbl._id, startDate: addDays(today, 10), endDate: addDays(today, 11), quantity: 1 })
  console.log(`overlapping an Approved booking -> available: ${overlap.available}`, overlap)
  console.log(`free dates                      -> available: ${free.available}`, free)

  console.log('\n== Orders by status ==')
  const byStatus = await Order.aggregate([{ $group: { _id: '$orderStatus', count: { $sum: 1 } } }])
  console.log(byStatus.map((s) => `${s._id}: ${s.count}`).join(' | '))
} catch (err) {
  console.error('[db:check] FAILED:', err.message)
  process.exitCode = 1
} finally {
  await disconnectDB()
}
