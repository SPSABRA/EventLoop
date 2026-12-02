import test from 'node:test'
import assert from 'node:assert/strict'
import {
  rangesOverlap, inclusiveDays, peakReservedQuantity, evaluateAvailability, parseDateUTC, addDays,
} from '../src/utils/availability.js'

test('inclusive day count', () => {
  assert.equal(inclusiveDays('2026-12-01', '2026-12-01'), 1)
  assert.equal(inclusiveDays('2026-12-01', '2026-12-03'), 3)
  assert.equal(inclusiveDays('2026-12-03', '2026-12-01'), 0)
})

test('invalid calendar dates are rejected', () => {
  assert.equal(parseDateUTC('2026-02-31'), null)
  assert.equal(parseDateUTC('12/01/2026'), null)
  assert.notEqual(parseDateUTC('2026-02-28'), null)
})

test('range overlap rule: aStart <= bEnd && aEnd >= bStart (inclusive)', () => {
  assert.equal(rangesOverlap('2026-12-01', '2026-12-03', '2026-12-03', '2026-12-05'), true) // touch on 3rd
  assert.equal(rangesOverlap('2026-12-01', '2026-12-03', '2026-12-04', '2026-12-05'), false)
  assert.equal(rangesOverlap('2026-12-01', '2026-12-10', '2026-12-03', '2026-12-04'), true) // contained
})

test('stock 1: an approved booking blocks an overlapping request', () => {
  const approved = [{ startDate: '2026-12-03', endDate: '2026-12-05', quantity: 1 }]
  const r = evaluateAvailability({ totalStock: 1, approvedRequests: approved, startDate: '2026-12-04', endDate: '2026-12-06', quantity: 1 })
  assert.equal(r.available, false)
  assert.equal(r.remaining, 0)
})

test('stock 1: back-to-back (non overlapping) is allowed', () => {
  const approved = [{ startDate: '2026-12-03', endDate: '2026-12-05', quantity: 1 }]
  const r = evaluateAvailability({ totalStock: 1, approvedRequests: approved, startDate: '2026-12-06', endDate: '2026-12-07', quantity: 1 })
  assert.equal(r.available, true)
})

test('stock 3: uses PEAK concurrent quantity, not the sum', () => {
  const approved = [
    { startDate: '2026-12-01', endDate: '2026-12-02', quantity: 2 },
    { startDate: '2026-12-03', endDate: '2026-12-04', quantity: 2 }, // never concurrent with the first
  ]
  assert.equal(peakReservedQuantity(approved, '2026-12-01', '2026-12-04'), 2)
  const ok = evaluateAvailability({ totalStock: 3, approvedRequests: approved, startDate: '2026-12-01', endDate: '2026-12-04', quantity: 1 })
  assert.equal(ok.available, true)
  const tooMany = evaluateAvailability({ totalStock: 3, approvedRequests: approved, startDate: '2026-12-01', endDate: '2026-12-04', quantity: 2 })
  assert.equal(tooMany.available, false)
})

test('addDays crosses month boundaries', () => {
  assert.equal(addDays('2026-12-30', 3), '2027-01-02')
})

test('availability rejects invalid dates and reversed date ranges', () => {
  for (const [startDate, endDate] of [
    ['2026-02-31', '2026-03-01'],
    ['2026-12-05', '2026-12-04'],
    ['bad-date', '2026-12-04'],
  ]) {
    const result = evaluateAvailability({ totalStock: 2, approvedRequests: [], startDate, endDate, quantity: 1 })
    assert.equal(result.available, false)
    assert.ok(result.reason)
  }
})

test('availability rejects zero, negative, and fractional quantities', () => {
  for (const quantity of [0, -1, 1.5]) {
    const result = evaluateAvailability({ totalStock: 2, approvedRequests: [], startDate: '2026-12-01', endDate: '2026-12-02', quantity })
    assert.equal(result.available, false)
  }
})

test('availability rejects invalid stock values', () => {
  for (const totalStock of [-1, 1.5, NaN]) {
    const result = evaluateAvailability({ totalStock, approvedRequests: [], startDate: '2026-12-01', endDate: '2026-12-02', quantity: 1 })
    assert.equal(result.available, false)
  }
})
