/**
 * Schema validation tests - NO database needed (validateSync / validate()).
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import mongoose from 'mongoose'
import { User, Product, RentalRequest, Order, Review, Cart, SavedBundle, Category, SupplierProfile } from '../src/models/index.js'

const id = () => new mongoose.Types.ObjectId()
// NOTE: use async validate(), not validateSync() - validateSync() skips pre('validate') hooks.
const errFields = async (doc) => {
  try { await doc.validate(); return [] } catch (e) { return Object.keys(e.errors) }
}
const isValid = async (doc) => (await errFields(doc)).length === 0

test('User: needs valid email, role enum, password hash', async () => {
  const bad = new User({ name: 'A', email: 'nope', role: 'hacker' })
  const f = await errFields(bad)
  assert.ok(f.includes('email') && f.includes('role') && f.includes('password') && f.includes('name'))
  const good = new User({ name: 'Nimali', email: 'N@Example.com', password: 'hash', phone: '+94 77 123 4567' })
  assert.equal(await isValid(good), true)
  assert.equal(good.email, 'n@example.com')
  assert.equal(good.role, 'customer')
  assert.equal(good.toJSON().password, undefined) // never leaks
})

test('Product: purchase needs price+stock, rental needs terms', async () => {
  const base = { name: 'Test product', category: id(), supplier: id(), condition: 'New' }
  assert.ok((await errFields(new Product({ ...base, modes: [] }))).includes('modes'))
  assert.ok((await errFields(new Product({ ...base, modes: ['purchase'] }))).includes('purchasePrice'))
  assert.ok((await errFields(new Product({ ...base, modes: ['rental'] }))).includes('rental'))
  assert.ok((await errFields(new Product({ ...base, modes: ['rental'], rental: { totalStock: 0, dailyRate: 100, depositPerUnit: 0 } }))).includes('rental.totalStock'))
  const ok = new Product({ ...base, modes: ['purchase', 'rental'], purchasePrice: 5000, stock: 2, rental: { totalStock: 2, dailyRate: 500, depositPerUnit: 1000 } })
  assert.equal(await isValid(ok), true)
  assert.equal(ok.transactionType, 'Purchase & Rental')
  assert.equal(ok.defaultAcquisition, 'Rental')
})

const rentalBase = () => ({
  requestNumber: 'RNT-2026-900', product: id(), customer: id(), supplier: id(),
  startDate: '2026-12-10', endDate: '2026-12-12', quantity: 1, dailyRate: 1000, depositAmount: 5000,
})

test('RentalRequest: computes days + subtotal, enforces date order', async () => {
  const r = new RentalRequest(rentalBase())
  assert.equal(await isValid(r), true)
  assert.equal(r.days, 3)
  assert.equal(r.rentalSubtotal, 3000)
  assert.ok((await errFields(new RentalRequest({ ...rentalBase(), endDate: '2026-12-09' }))).includes('endDate'))
  assert.ok((await errFields(new RentalRequest({ ...rentalBase(), startDate: '10-12-2026' }))).includes('startDate'))
})

test('RentalRequest: status enums + deposit rules', async () => {
  assert.ok((await errFields(new RentalRequest({ ...rentalBase(), requestStatus: 'Maybe' }))).includes('requestStatus'))
  assert.ok((await errFields(new RentalRequest({ ...rentalBase(), deductionAmount: 9000, lifecycleStatus: 'Returned' }))).includes('deductionAmount'))
  // refund before return is not allowed
  assert.ok((await errFields(new RentalRequest({ ...rentalBase(), refundedAmount: 1000 }))).includes('lifecycleStatus'))
  assert.equal(await isValid(new RentalRequest({ ...rentalBase(), refundedAmount: 5000, lifecycleStatus: 'Completed' })), true)
  assert.ok((await errFields(new RentalRequest({ ...rentalBase(), deductionAmount: 3000, refundedAmount: 3000, lifecycleStatus: 'Completed' }))).includes('refundedAmount'))
})

test('Order: totals recomputed, delivery fee rule, cancel reason', async () => {
  const item = { product: id(), supplier: id(), productName: 'Lights', mode: 'purchase', quantity: 2, unitPrice: 24500 }
  const o = new Order({
    orderNumber: 'ORD-2026-2000', customer: id(), customerName: 'A', customerEmail: 'a@b.com', customerPhone: '0771234567',
    fulfillmentType: 'Delivery', deliveryAddress: { addressLine: '1 Main St' }, paymentMethod: 'Card Payment', paymentStatus: 'Paid',
    items: [item],
  })
  assert.equal(await isValid(o), true)
  assert.equal(o.itemsSubtotal, 49000)
  assert.equal(o.deliveryFee, 2500) // under 100,000
  assert.equal(o.orderTotal, 51500)

  const big = new Order({ ...o.toObject(), _id: id(), items: [{ ...item, quantity: 5 }] }) // 122,500
  await big.validate()
  assert.equal(big.deliveryFee, 0) // free delivery

  const rental = new Order({
    orderNumber: 'ORD-2026-2001', customer: id(), customerName: 'A', customerEmail: 'a@b.com', customerPhone: '0771234567',
    fulfillmentType: 'Pickup', paymentMethod: 'Cash on Delivery', paymentStatus: 'Pay on Pickup',
    items: [{ product: id(), supplier: id(), productName: 'Arch', mode: 'rental', quantity: 1, dailyRate: 6500, depositPerUnit: 10000, startDate: '2026-12-10', endDate: '2026-12-11' }],
  })
  assert.equal(await isValid(rental), true)
  assert.equal(rental.itemsSubtotal, 13000)
  assert.equal(rental.depositTotal, 10000)
  assert.equal(rental.orderTotal, 23000) // items + deposit, pickup = no delivery fee
  const noRate = new Order({
    orderNumber: 'ORD-2026-2002', customer: id(), customerName: 'A', customerEmail: 'a@b.com', customerPhone: '0771234567',
    fulfillmentType: 'Pickup', paymentMethod: 'Cash on Delivery', paymentStatus: 'Pay on Pickup',
    items: [{ product: id(), supplier: id(), productName: 'Arch', mode: 'rental', quantity: 1, depositPerUnit: 1000, startDate: '2026-12-10', endDate: '2026-12-11' }],
  })
  assert.ok((await errFields(noRate)).includes('items'))

  assert.ok((await errFields(new Order({ ...o.toObject(), _id: id(), orderStatus: 'Cancelled' }))).includes('cancelReason'))
  assert.ok((await errFields(new Order({ ...o.toObject(), _id: id(), deliveryAddress: undefined }))).includes('deliveryAddress'))
  assert.ok((await errFields(new Order({ ...o.toObject(), _id: id(), items: [] }))).includes('items'))
})

test('Review: rating must be an integer 1-5', async () => {
  assert.ok((await errFields(new Review({ product: id(), customer: id(), rating: 6 }))).includes('rating'))
  assert.ok((await errFields(new Review({ product: id(), customer: id(), rating: 0 }))).includes('rating'))
  assert.equal(await isValid(new Review({ product: id(), customer: id(), rating: 5 })), true)
})

test('Cart: rental lines need dates', async () => {
  const c = new Cart({ user: id(), items: [{ product: id(), mode: 'rental', quantity: 1 }] })
  assert.ok((await errFields(c)).some((k) => k.endsWith('startDate')))
  const ok = new Cart({ user: id(), items: [{ product: id(), mode: 'purchase', quantity: 2 }] })
  assert.equal(await isValid(ok), true)
})

test('SavedBundle: totals calculated from items', async () => {
  const b = new SavedBundle({
    customer: id(), eventType: 'Wedding', guestCount: 150, budget: 350000, selectedTier: 'standard',
    items: [
      { product: id(), quantity: 150, acquisitionMode: 'Rental', unitPrice: 300 },
      { product: id(), quantity: 10, acquisitionMode: 'Purchase', unitPrice: 2900 },
    ],
  })
  assert.equal(await isValid(b), true)
  assert.equal(b.totals.rentalSubtotal, 45000)
  assert.equal(b.totals.purchaseSubtotal, 29000)
  assert.equal(b.totals.totalPackageCost, 74000)
  assert.ok((await errFields(new SavedBundle({ ...b.toObject(), _id: id(), eventType: 'Funeral' }))).includes('eventType'))
})

test('Category: required name and slug, unique fields declared', async () => {
  assert.ok((await errFields(new Category({}))).includes('name'))
  assert.ok((await errFields(new Category({ name: 'Lighting' }))).includes('slug'))
  assert.equal(await isValid(new Category({ name: 'Lighting', slug: 'lighting' })), true)
})

test('SupplierProfile: requires user, business name and location', async () => {
  const fields = await errFields(new SupplierProfile({}))
  assert.ok(fields.includes('user'))
  assert.ok(fields.includes('businessName'))
  assert.ok(fields.includes('location'))
  assert.equal(await isValid(new SupplierProfile({
    user: id(), businessName: 'Event Supplies', location: 'Colombo',
  })), true)
})
