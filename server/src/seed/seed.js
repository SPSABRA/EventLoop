/**
 * Database seed script (M08).
 *
 *   npm run seed          -> fills an EMPTY database with sample data
 *   npm run seed:reset    -> DELETES all EventLoop collections, then re-seeds
 *
 * Seed logins (all use the same password, see SEED_PASSWORD in data.js):
 *   admin@eventloop.lk / nimali@example.com / apex@example.com ...
 */
import mongoose from 'mongoose'
import bcrypt from 'bcryptjs'
import { connectDB, disconnectDB } from '../config/db.js'
import {
  User, SupplierProfile, Category, Product, Cart, Order, RentalRequest, Review, SavedBundle,
} from '../models/index.js'
import { addDays, todayString } from '../utils/availability.js'
import {
  SEED_PASSWORD, CATEGORIES, ADMIN, CUSTOMERS, SUPPLIERS, PRODUCTS, REVIEWS,
} from './data.js'

const oid = () => new mongoose.Types.ObjectId()
const daysAgo = (n) => new Date(Date.now() - n * 24 * 60 * 60 * 1000)

export async function seedDatabase({ reset = false } = {}) {
  if (reset) {
    await Promise.all(
      [SavedBundle, Review, RentalRequest, Order, Cart, Product, SupplierProfile, Category, User].map((m) => m.deleteMany({}))
    )
    console.log('[seed] old data deleted')
  } else if ((await User.countDocuments()) > 0) {
    throw new Error('Database is not empty. Run "npm run seed:reset" if you really want to wipe it.')
  }

  const today = todayString()
  const passwordHash = await bcrypt.hash(SEED_PASSWORD, 10)

  // ---------- Categories ----------
  const categories = await Category.insertMany(CATEGORIES.map((c, i) => ({ ...c, sortOrder: i + 1 })))
  const catBySlug = Object.fromEntries(categories.map((c) => [c.slug, c]))

  // ---------- Users ----------
  const admin = await User.create({ ...ADMIN, password: passwordHash, role: 'admin' })
  const customers = {}
  for (const c of CUSTOMERS) {
    customers[c.key] = await User.create({
      name: c.name, email: c.email, phone: c.phone, password: passwordHash, role: 'customer',
      address: { addressLine: c.addressLine, city: c.city, district: c.district, postalCode: '10000' },
    })
  }

  // ---------- Suppliers (User + SupplierProfile) ----------
  const suppliers = {}
  for (const s of SUPPLIERS) {
    const user = await User.create({ name: s.businessName, email: s.email, phone: s.phone, password: passwordHash, role: 'supplier' })
    suppliers[s.key] = await SupplierProfile.create({
      user: user._id, businessName: s.businessName, location: s.location, phone: s.phone, email: s.email,
      status: s.status, responseTime: s.responseTime, fulfillRate: s.fulfillRate,
      description: `${s.businessName} - event essentials supplier in ${s.location}.`,
    })
  }

  // ---------- Products ----------
  const products = {}
  for (const p of PRODUCTS) {
    products[p.key] = await Product.create({
      name: p.name,
      category: catBySlug[p.cat]._id,
      supplier: suppliers[p.supplier]._id,
      shortDescription: p.desc,
      condition: p.condition,
      location: p.location,
      image: p.image,
      modes: p.modes,
      purchasePrice: p.purchasePrice ?? null,
      stock: p.stock ?? null,
      rental: p.rental ?? null,
      unitLabel: p.unitLabel,
      allowedEventTypes: p.events,
      defaultAcquisition: p.defaultAcquisition,
      bundleMeta: p.bundleMeta,
      active: p.active ?? true,
    })
  }

  // ---------- Rental requests (modelled on rentalMockData.js) ----------
  const orderForRental103 = oid()
  const rentalDefs = [
    { n: 101, p: 'prd-101', c: 'nimali', evt: 'University Award Night', s: 3, e: 5, req: 'Approved', life: 'Awaiting Collection', dep: 'Held', notes: 'Requires XLR microphone cables included.', sNote: 'Confirmed. Ready for pickup from 9:00 AM.', created: -2 },
    { n: 102, p: 'prd-101', c: 'kasun', evt: 'Outdoor Birthday Party', s: 4, e: 6, req: 'Pending', life: 'Awaiting Collection', dep: 'Pending Hold', notes: 'Overlaps RNT-2026-101 to demonstrate conflict protection.', sNote: '', created: -1 },
    { n: 103, p: 'prd-103', c: 'tharushi', evt: 'Engagement Reception', s: 7, e: 8, req: 'Pending', life: 'Awaiting Collection', dep: 'Pending Hold', notes: 'Will collect with a van from Colombo 07 studio.', sNote: '', created: 0, order: orderForRental103 },
    { n: 104, p: 'prd-102', c: 'dilshan', evt: 'Corporate Dinner', s: 0, e: 1, req: 'Approved', life: 'Collected', dep: 'Held', notes: '50 ivory cushions packed separately.', sNote: 'Dispatched & signed off at Nawala warehouse.', created: -3 },
    { n: 105, p: 'prd-106', c: 'amaya', evt: 'Garden Homecoming', s: -6, e: -4, req: 'Approved', life: 'Completed', dep: 'Refunded', notes: 'Returned clean with all stakes and sidewalls.', sNote: 'Inspection passed. Full LKR 35,000 deposit refunded.', created: -10, refunded: true },
  ]
  const rentals = []
  for (const d of rentalDefs) {
    const prod = products[d.p]
    const supplier = suppliers[PRODUCTS.find((x) => x.key === d.p).supplier]
    const cust = customers[d.c]
    const rental = await RentalRequest.create({
      requestNumber: `RNT-2026-${d.n}`,
      product: prod._id, customer: cust._id, supplier: supplier._id, order: d.order,
      productName: prod.name, customerName: cust.name, customerPhone: cust.phone, supplierName: supplier.businessName,
      eventType: d.evt, notes: d.notes, supplierNote: d.sNote,
      startDate: addDays(today, d.s), endDate: addDays(today, d.e), quantity: 1,
      dailyRate: prod.rental.dailyRate, depositAmount: prod.rental.depositPerUnit,
      refundedAmount: d.refunded ? prod.rental.depositPerUnit : 0,
      requestStatus: d.req, lifecycleStatus: d.life, depositStatus: d.dep,
    })
    rentals.push(rental)
  }
  const rental103 = rentals.find((r) => r.requestNumber === 'RNT-2026-103')

  // ---------- Orders ----------
  const purchaseItem = (key, qty) => {
    const p = products[key]
    const sup = suppliers[PRODUCTS.find((x) => x.key === key).supplier]
    return { product: p._id, supplier: sup._id, productName: p.name, supplierName: sup.businessName, mode: 'purchase', quantity: qty, unitPrice: p.purchasePrice }
  }
  const baseOrder = (num, cust, extra) => ({
    orderNumber: `ORD-2026-${num}`, customer: cust._id,
    customerName: cust.name, customerEmail: cust.email, customerPhone: cust.phone,
    fulfillmentType: 'Delivery', paymentMethod: 'Card Payment', paymentStatus: 'Paid',
    deliveryAddress: cust.address.toObject ? cust.address.toObject() : cust.address,
    ...extra,
  })

  // six historical delivered orders - one per trailing month (for dashboard charts)
  const history = [
    ['1001', 'nimali', 'prd-104', 2, 170], ['1002', 'kasun', 'prd-105', 1, 140], ['1003', 'tharushi', 'b-centre', 20, 110],
    ['1004', 'dilshan', 'prd-103', 1, 80], ['1005', 'amaya', 'b-table', 4, 50], ['1006', 'nimali', 'b-light-basic', 3, 25],
  ]
  for (const [num, c, prod, qty, ago] of history) {
    await Order.create(baseOrder(num, customers[c], {
      eventType: 'Wedding',
      items: [purchaseItem(prod, qty)],
      orderStatus: 'Delivered', placedAt: daysAgo(ago),
      timeline: [
        { status: 'Confirmed', date: daysAgo(ago), note: 'Payment received.' },
        { status: 'Processing', date: daysAgo(ago - 1), note: 'Supplier is packing the items.' },
        { status: 'Shipped', date: daysAgo(ago - 2), note: 'Dispatched.' },
        { status: 'Delivered', date: daysAgo(ago - 3), note: 'Delivered to customer.' },
      ],
    }))
  }

  // Processing order
  await Order.create(baseOrder('1007', customers.kasun, {
    eventType: 'Birthday Party',
    items: [purchaseItem('prd-104', 5)],
    orderStatus: 'Processing', placedAt: daysAgo(2),
    timeline: [
      { status: 'Confirmed', date: daysAgo(2), note: 'Payment received.' },
      { status: 'Processing', date: daysAgo(1), note: 'Supplier is packing the items.' },
    ],
  }))

  // Confirmed order that includes a RENTAL line linked to rental request RNT-2026-103
  const arch = products['prd-103']
  const auraSup = suppliers.aura
  await Order.create({
    _id: orderForRental103,
    ...baseOrder('1008', customers.tharushi, {
      eventType: 'Engagement Reception',
      paymentMethod: 'Bank Transfer', paymentStatus: 'Paid',
      items: [{
        product: arch._id, supplier: auraSup._id, productName: arch.name, supplierName: auraSup.businessName,
        mode: 'rental', quantity: 1, dailyRate: arch.rental.dailyRate, depositPerUnit: arch.rental.depositPerUnit,
        startDate: rental103.startDate, endDate: rental103.endDate, rentalRequest: rental103._id,
      }],
      orderStatus: 'Confirmed', placedAt: new Date(),
      timeline: [{ status: 'Confirmed', date: new Date(), note: `Payment received. Rental request ${rental103.requestNumber} submitted.` }],
    }),
  })

  // Cancelled order
  await Order.create(baseOrder('1009', customers.dilshan, {
    eventType: 'Corporate Event', fulfillmentType: 'Pickup', pickupNote: 'Collect from supplier warehouse.',
    deliveryAddress: undefined, paymentMethod: 'Cash on Delivery', paymentStatus: 'Pay on Pickup',
    items: [purchaseItem('prd-105', 1)],
    orderStatus: 'Cancelled', cancelReason: 'Event postponed.', placedAt: daysAgo(12),
    timeline: [
      { status: 'Confirmed', date: daysAgo(12), note: 'Order placed.' },
      { status: 'Cancelled', date: daysAgo(11), note: 'Event postponed.' },
    ],
  }))

  // ---------- Reviews (aggregates update automatically) ----------
  for (const [pKey, cKey, rating, title, comment] of REVIEWS) {
    await Review.create({ product: products[pKey]._id, customer: customers[cKey]._id, rating, title, comment })
  }

  // ---------- Cart + saved bundle ----------
  await Cart.create({
    user: customers.kasun._id,
    items: [
      { product: products['prd-104']._id, mode: 'purchase', quantity: 2 },
      { product: products['prd-101']._id, mode: 'rental', quantity: 1, startDate: addDays(today, 20), endDate: addDays(today, 21) },
    ],
  })

  const std = products['b-sound-std']; const chair = products['b-chair-chiavari']
  await SavedBundle.create({
    customer: customers.nimali._id, eventType: 'Wedding', guestCount: 150, budget: 350000, selectedTier: 'standard',
    items: [
      { product: chair._id, quantity: 150, acquisitionMode: 'Rental', unitPrice: chair.rental.dailyRate },
      { product: std._id, quantity: 1, acquisitionMode: 'Rental', unitPrice: std.rental.dailyRate },
    ],
    estimatedSavings: 150 * 4800 + 195000 - (150 * 300 + 8500),
  })

  const counts = {}
  for (const [name, model] of Object.entries({ User, SupplierProfile, Category, Product, Cart, Order, RentalRequest, Review, SavedBundle })) {
    counts[name] = await model.countDocuments()
  }
  return { counts, adminId: admin._id }
}

// ---- run from the command line ----
const isMain = process.argv[1] && import.meta.url.endsWith(process.argv[1].split(/[\\/]/).pop())
if (isMain) {
  const reset = process.argv.includes('--reset')
  try {
    await connectDB()
    const { counts } = await seedDatabase({ reset })
    console.log('[seed] done:', counts)
    console.log(`[seed] logins -> admin@eventloop.lk | nimali@example.com | apex@example.com  (password: ${SEED_PASSWORD})`)
  } catch (err) {
    console.error('[seed] FAILED:', err.message)
    process.exitCode = 1
  } finally {
    await disconnectDB()
  }
}
