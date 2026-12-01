/**
 * Integration test against a REAL MongoDB.
 * Uses a SEPARATE database (MONGODB_URI_TEST) because it wipes + re-seeds it.
 * Skipped automatically when MONGODB_URI_TEST is not set.
 *
 *   MONGODB_URI_TEST=mongodb://127.0.0.1:27017/eventloop_test npm test
 */
import test, { before, after } from 'node:test'
import assert from 'node:assert/strict'
import mongoose from 'mongoose'
import { seedDatabase } from '../src/seed/seed.js'
import { addDays, todayString } from '../src/utils/availability.js'
import { User, SupplierProfile, Product, RentalRequest, Review, Order } from '../src/models/index.js'

const URI = process.env.MONGODB_URI_TEST
const skip = !URI && 'MONGODB_URI_TEST not set'

before(async () => {
  if (!URI) return
  await mongoose.connect(URI)
  await mongoose.connection.dropDatabase()
  await seedDatabase({ reset: true })
})
after(async () => {
  if (URI) await mongoose.disconnect()
})

test('seed inserted every collection', { skip }, async () => {
  assert.equal(await User.countDocuments({ role: 'admin' }), 1)
  assert.equal(await User.countDocuments({ role: 'customer' }), 5)
  assert.equal(await SupplierProfile.countDocuments(), 9)
  assert.equal(await Product.countDocuments(), 16)
  assert.equal(await Order.countDocuments(), 9)
  assert.equal(await RentalRequest.countDocuments(), 5)
})

test('password is hashed and hidden by default', { skip }, async () => {
  const u = await User.findOne({ email: 'nimali@example.com' })
  assert.equal(u.password, undefined)
  const withPw = await User.findOne({ email: 'nimali@example.com' }).select('+password')
  assert.match(withPw.password, /^\$2[aby]\$/)
})

test('duplicate email is rejected by the unique index', { skip }, async () => {
  await User.syncIndexes()
  await assert.rejects(
    User.create({ name: 'Dup', email: 'nimali@example.com', password: 'x', role: 'customer' }),
    (e) => e.code === 11000
  )
})

test('review save updates product + supplier rating', { skip }, async () => {
  const jbl = await Product.findOne({ name: /JBL EON715/ })
  assert.equal(jbl.ratingCount, 2)
  assert.equal(jbl.ratingAverage, 4.5)
  const apex = await SupplierProfile.findById(jbl.supplier)
  assert.equal(apex.reviewCount, 2)
  assert.equal(apex.rating, 4.5)
})

test('one review per customer per product', { skip }, async () => {
  await Review.syncIndexes()
  const jbl = await Product.findOne({ name: /JBL EON715/ })
  const nimali = await User.findOne({ email: 'nimali@example.com' })
  await assert.rejects(Review.create({ product: jbl._id, customer: nimali._id, rating: 3 }), (e) => e.code === 11000)
})

test('rental overlap: approved booking blocks the same dates (stock 1)', { skip }, async () => {
  const jbl = await Product.findOne({ name: /JBL EON715/ })
  const today = todayString()
  const blocked = await RentalRequest.checkAvailability({
    productId: jbl._id, startDate: addDays(today, 4), endDate: addDays(today, 6), quantity: 1,
  })
  assert.equal(blocked.available, false) // RNT-2026-101 is Approved for T+3..T+5
  const free = await RentalRequest.checkAvailability({
    productId: jbl._id, startDate: addDays(today, 6), endDate: addDays(today, 8), quantity: 1,
  })
  assert.equal(free.available, true)
})

test('Pending requests do NOT block availability', { skip }, async () => {
  const arch = await Product.findOne({ name: /Gold Geometric Floral Arch/ })
  const today = todayString()
  // RNT-2026-103 (Pending) sits on T+7..T+8, stock is 3 -> still available
  const r = await RentalRequest.checkAvailability({ productId: arch._id, startDate: addDays(today, 7), endDate: addDays(today, 8), quantity: 3 })
  assert.equal(r.available, true)
})

test('approving excludes itself when re-checking (excludeRequestId)', { skip }, async () => {
  const jbl = await Product.findOne({ name: /JBL EON715/ })
  const approved = await RentalRequest.findOne({ requestNumber: 'RNT-2026-101' })
  const r = await RentalRequest.checkAvailability({
    productId: jbl._id, startDate: approved.startDate, endDate: approved.endDate, quantity: 1, excludeRequestId: approved._id,
  })
  assert.equal(r.available, true)
})

test('order <-> rental request link is consistent', { skip }, async () => {
  const order = await Order.findOne({ orderNumber: 'ORD-2026-1008' })
  const rental = await RentalRequest.findById(order.items[0].rentalRequest)
  assert.equal(String(rental.order), String(order._id))
  // Gold arch: LKR 6,500/day x 2 days = 13,000 rental + 10,000 deposit + 2,500 delivery (under 100k)
  assert.equal(order.itemsSubtotal, 13000)
  assert.equal(order.depositTotal, 10000)
  assert.equal(order.deliveryFee, 2500)
  assert.equal(order.orderTotal, 25500)
})
