import test from 'node:test'
import assert from 'node:assert/strict'
import { addListing } from './supplierService.js'
import {
  getRentalProducts,
  getRentalProductById,
  submitRentalRequest,
  approveRentalRequest,
  updateRentalCollectionLifecycle,
  processDepositRefund,
  resetDemoRentals,
} from './rentalService.js'
import {
  LIFECYCLE_STATUS,
  DEPOSIT_STATUS,
  getTodayDateString,
  addDaysToDateString,
} from '../utils/rentalUtils.js'

function installLocalStorageMock() {
  const store = new Map()
  const storage = {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => store.set(key, String(value)),
    removeItem: (key) => store.delete(key),
    clear: () => store.clear(),
  }
  const previousWindow = globalThis.window
  globalThis.window = { localStorage: storage }
  return () => {
    if (previousWindow === undefined) {
      delete globalThis.window
    } else {
      globalThis.window = previousWindow
    }
  }
}

test('rentalService resolves and approves dynamic supplier inventory listings (M05-01)', () => {
  const restore = installLocalStorageMock()
  try {
    resetDemoRentals()
    const created = addListing(
      { id: 'sup-test', name: 'Test Sound & Stage', location: 'Colombo' },
      {
        name: 'Custom LED Stage Uplight Kit',
        category: 'Lighting Equipment',
        condition: 'New',
        transactionType: 'Rental',
        dailyRate: 12000,
        depositPerUnit: 18000,
        totalStock: 2,
        shortDescription: '8-pack wireless DMX uplights.',
      }
    )
    assert.equal(created.ok, true)

    const products = getRentalProducts()
    assert.ok(products.some((p) => p.id === created.data.id))

    const fetched = getRentalProductById(created.data.id)
    assert.equal(fetched.totalStock, 2)
    assert.equal(fetched.dailyRate, 12000)
    assert.equal(fetched.depositPerUnit, 18000)

    const today = getTodayDateString()
    const submitted = submitRentalRequest({
      productId: created.data.id,
      startDate: addDaysToDateString(today, 2),
      endDate: addDaysToDateString(today, 3),
      quantity: 2,
      customerName: 'Nazmi',
      customerPhone: '+94 77 000 0000',
      eventType: 'Corporate Event',
    })
    assert.equal(submitted.ok, true)
    assert.equal(submitted.data.rentalSubtotal, 48000)
    assert.equal(submitted.data.depositAmount, 36000)

    const approved = approveRentalRequest(submitted.data.id)
    assert.equal(approved.ok, true)

    // Lifecycle through 100% deposit forfeiture
    const collected = updateRentalCollectionLifecycle(
      submitted.data.id,
      LIFECYCLE_STATUS.COLLECTED
    )
    assert.equal(collected.ok, true)

    const returned = updateRentalCollectionLifecycle(
      submitted.data.id,
      LIFECYCLE_STATUS.RETURNED
    )
    assert.equal(returned.ok, true)

    const forfeited = processDepositRefund(submitted.data.id, {
      deductionAmount: 36000,
      supplierNote: 'Full damage deduction applied.',
    })
    assert.equal(forfeited.ok, true)
    const updated = forfeited.requests.find((r) => r.id === submitted.data.id)
    assert.equal(updated.refundedAmount, 0)
    assert.equal(updated.deductionAmount, 36000)
    assert.equal(updated.depositStatus, DEPOSIT_STATUS.FORFEITED)
  } finally {
    restore()
  }
})
