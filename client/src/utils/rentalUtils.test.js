import test from 'node:test'
import assert from 'node:assert/strict'
import {
  REQUEST_STATUS,
  validateRentalDates,
  calculateRentalDays,
  doDateRangesOverlap,
  checkRentalAvailability,
  calculateRentalQuote,
  canCustomerCancelRental,
} from './rentalUtils.js'

test('validateRentalDates rejects past dates and reversed ranges', () => {
  const past = validateRentalDates('2026-11-20', '2026-11-22', '2026-11-27')
  assert.equal(past.valid, false)

  const reversed = validateRentalDates('2026-12-10', '2026-12-08', '2026-11-27')
  assert.equal(reversed.valid, false)

  const sameDay = validateRentalDates('2026-12-10', '2026-12-10', '2026-11-27')
  assert.equal(sameDay.valid, true)
})

test('calculateRentalDays is inclusive of both start and end dates', () => {
  assert.equal(calculateRentalDays('2026-12-01', '2026-12-01'), 1)
  assert.equal(calculateRentalDays('2026-12-01', '2026-12-03'), 3)
})

test('doDateRangesOverlap detects overlapping and touching dates accurately', () => {
  assert.equal(
    doDateRangesOverlap('2026-12-05', '2026-12-07', '2026-12-06', '2026-12-09'),
    true
  )
  assert.equal(
    doDateRangesOverlap('2026-12-05', '2026-12-07', '2026-12-07', '2026-12-09'),
    true
  )
  assert.equal(
    doDateRangesOverlap('2026-12-05', '2026-12-07', '2026-12-08', '2026-12-09'),
    false
  )
})

test('checkRentalAvailability prevents overlapping confirmed bookings and ignores pending/rejected ones', () => {
  const singleStockProduct = { id: 'prd-101', totalStock: 1 }
  const bookings = [
    {
      id: 'b-1',
      productId: 'prd-101',
      startDate: '2026-12-10',
      endDate: '2026-12-12',
      quantity: 1,
      requestStatus: REQUEST_STATUS.APPROVED,
    },
    {
      id: 'b-2',
      productId: 'prd-101',
      startDate: '2026-12-15',
      endDate: '2026-12-16',
      quantity: 1,
      requestStatus: REQUEST_STATUS.PENDING,
    },
    {
      id: 'b-3',
      productId: 'prd-101',
      startDate: '2026-12-18',
      endDate: '2026-12-19',
      quantity: 1,
      requestStatus: REQUEST_STATUS.REJECTED,
    },
  ]

  const overlapConfirmed = checkRentalAvailability({
    product: singleStockProduct,
    bookings,
    startDate: '2026-12-11',
    endDate: '2026-12-13',
    requestedQuantity: 1,
    referenceDateStr: '2026-11-27',
  })
  assert.equal(overlapConfirmed.available, false)
  assert.equal(overlapConfirmed.remainingStock, 0)
  assert.equal(overlapConfirmed.conflictingBookings.length, 1)

  const overlapPendingOnly = checkRentalAvailability({
    product: singleStockProduct,
    bookings,
    startDate: '2026-12-15',
    endDate: '2026-12-16',
    requestedQuantity: 1,
    referenceDateStr: '2026-11-27',
  })
  assert.equal(overlapPendingOnly.available, true)

  const ignoreSelf = checkRentalAvailability({
    product: singleStockProduct,
    bookings,
    startDate: '2026-12-10',
    endDate: '2026-12-12',
    requestedQuantity: 1,
    ignoreRequestId: 'b-1',
    referenceDateStr: '2026-11-27',
  })
  assert.equal(ignoreSelf.available, true)
})

test('checkRentalAvailability handles multi-unit peak concurrent stock', () => {
  const multiProduct = { id: 'prd-103', totalStock: 3 }
  const bookings = [
    {
      id: 'b-a',
      productId: 'prd-103',
      startDate: '2026-12-10',
      endDate: '2026-12-11',
      quantity: 2,
      requestStatus: REQUEST_STATUS.APPROVED,
    },
    {
      id: 'b-b',
      productId: 'prd-103',
      startDate: '2026-12-13',
      endDate: '2026-12-14',
      quantity: 2,
      requestStatus: REQUEST_STATUS.APPROVED,
    },
  ]

  // Peak reserved on any single day in Dec 10-14 is 2 (not 4), so 1 unit is available
  const res = checkRentalAvailability({
    product: multiProduct,
    bookings,
    startDate: '2026-12-10',
    endDate: '2026-12-14',
    requestedQuantity: 1,
    referenceDateStr: '2026-11-27',
  })
  assert.equal(res.available, true)
  assert.equal(res.remainingStock, 1)

  const resTooMany = checkRentalAvailability({
    product: multiProduct,
    bookings,
    startDate: '2026-12-10',
    endDate: '2026-12-14',
    requestedQuantity: 2,
    referenceDateStr: '2026-11-27',
  })
  assert.equal(resTooMany.available, false)
})

test('calculateRentalQuote computes days, subtotal, deposit, and total due', () => {
  const quote = calculateRentalQuote({
    dailyRate: 6500,
    depositPerUnit: 10000,
    startDate: '2026-12-10',
    endDate: '2026-12-12',
    quantity: 2,
  })
  assert.equal(quote.days, 3)
  assert.equal(quote.rentalSubtotal, 39000)
  assert.equal(quote.depositTotal, 20000)
  assert.equal(quote.totalDue, 59000)

  const zeroQty = calculateRentalQuote({
    dailyRate: 6500,
    depositPerUnit: 10000,
    startDate: '2026-12-10',
    endDate: '2026-12-12',
    quantity: 0,
  })
  assert.equal(zeroQty.quantity, 0)
  assert.equal(zeroQty.rentalSubtotal, 0)
  assert.equal(zeroQty.depositTotal, 0)
  assert.equal(zeroQty.totalDue, 0)
})

test('canCustomerCancelRental restricts cancel action to owning customer on pending rentals', () => {
  const pendingOwned = {
    id: 'r1',
    customerId: 'user-1',
    requestStatus: REQUEST_STATUS.PENDING,
  }
  const approvedOwned = {
    id: 'r2',
    customerId: 'user-1',
    requestStatus: REQUEST_STATUS.APPROVED,
  }
  const pendingSeed = {
    id: 'r3',
    requestStatus: REQUEST_STATUS.PENDING,
  }

  assert.equal(canCustomerCancelRental(pendingOwned, { id: 'user-1' }), true)
  assert.equal(canCustomerCancelRental(pendingOwned, { id: 'user-2' }), false)
  assert.equal(canCustomerCancelRental(pendingOwned, null), false)
  assert.equal(canCustomerCancelRental(approvedOwned, { id: 'user-1' }), false)
  assert.equal(canCustomerCancelRental(pendingSeed, { id: 'user-1' }), false)
})
