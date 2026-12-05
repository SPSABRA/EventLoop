import test from 'node:test'
import assert from 'node:assert/strict'
import { addListing } from './supplierService.js'
import {
  getRentalProducts,
  getRentalProductById,
  submitRentalRequest,
  approveRentalRequest,
  cancelRentalRequest,
  updateRentalCollectionLifecycle,
  processDepositRefund,
  resetDemoRentals,
  createIdempotencyKey,
  fetchWithRetry,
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

    const approved = approveRentalRequest(
      submitted.data.id,
      'Confirmed for pickup at 9 AM.'
    )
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
      refundNote: 'Full damage deduction applied.',
    })
    assert.equal(forfeited.ok, true)
    const updated = forfeited.requests.find((r) => r.id === submitted.data.id)
    assert.equal(updated.refundedAmount, 0)
    assert.equal(updated.deductionAmount, 36000)
    assert.equal(updated.depositStatus, DEPOSIT_STATUS.FORFEITED)
    assert.equal(updated.supplierNote, 'Confirmed for pickup at 9 AM.')
    assert.equal(updated.refundNote, 'Full damage deduction applied.')
  } finally {
    restore()
  }
})

test('submitRentalRequest deduplicates repeated calls with the same idempotencyKey', () => {
  const restore = installLocalStorageMock()
  try {
    resetDemoRentals()
    const today = getTodayDateString()
    const key = createIdempotencyKey()
    const payload = {
      productId: 'prd-103',
      startDate: addDaysToDateString(today, 10),
      endDate: addDaysToDateString(today, 11),
      quantity: 1,
      customerName: 'Nazmi',
      customerPhone: '+94 77 111 2222',
      eventType: 'Wedding',
      idempotencyKey: key,
    }

    const first = submitRentalRequest(payload)
    assert.equal(first.ok, true)
    assert.equal(Boolean(first.deduplicated), false)

    const second = submitRentalRequest(payload)
    assert.equal(second.ok, true)
    assert.equal(second.deduplicated, true)
    assert.equal(second.data.id, first.data.id)
    assert.equal(second.requests.length, first.requests.length)
  } finally {
    restore()
  }
})

test('fetchWithRetry retries transient errors and fails fast on 4xx client errors', async () => {
  let transientCalls = 0
  const okResult = await fetchWithRetry(
    async () => {
      transientCalls += 1
      if (transientCalls < 3) {
        const err = new Error('Temporary 503')
        err.response = { status: 503 }
        throw err
      }
      return 'ok'
    },
    { retries: 2, baseDelayMs: 5 }
  )
  assert.equal(okResult, 'ok')
  assert.equal(transientCalls, 3)

  let conflictCalls = 0
  await assert.rejects(
    () =>
      fetchWithRetry(
        async () => {
          conflictCalls += 1
          const err = new Error('Conflict')
          err.response = { status: 409 }
          throw err
        },
        { retries: 2, baseDelayMs: 5 }
      ),
    /Conflict/
  )
  assert.equal(conflictCalls, 1)
})

test('cancelRentalRequest enforces customer ownership when actorCustomerId is passed', () => {
  const restore = installLocalStorageMock()
  try {
    resetDemoRentals()
    const today = getTodayDateString()
    const created = submitRentalRequest({
      productId: 'prd-103',
      startDate: addDaysToDateString(today, 12),
      endDate: addDaysToDateString(today, 13),
      quantity: 1,
      customerId: 'cust-101',
      customerName: 'Nazmi',
      customerPhone: '+94 77 111 2222',
      eventType: 'Wedding',
    })
    assert.equal(created.ok, true)
    assert.equal(created.data.customerId, 'cust-101')

    const wrongOwner = cancelRentalRequest(created.data.id, 'cust-999')
    assert.equal(wrongOwner.ok, false)

    const unauthenticated = cancelRentalRequest(created.data.id, '')
    assert.equal(unauthenticated.ok, false)

    const rightOwner = cancelRentalRequest(created.data.id, 'cust-101')
    assert.equal(rightOwner.ok, true)
  } finally {
    restore()
  }
})
