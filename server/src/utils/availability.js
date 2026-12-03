/**
 * Rental availability / overlap rules (M05 spec, implemented for the DB layer).
 *
 * Rules (docs/rental-module-spec.md):
 *  - Dates are inclusive YYYY-MM-DD strings.
 *  - Two ranges [aS,aE] and [bS,bE] overlap when aS <= bE && aE >= bS.
 *  - ONLY `Approved` requests reserve stock.
 *  - For every day in the requested window:
 *        reservedQty(day) + requestedQty <= product.totalStock
 *
 * These functions are PURE (no database) so they are easy to unit test.
 * RentalRequest.checkAvailability() fetches the approved requests from
 * MongoDB and then calls them.
 */

const MS_PER_DAY = 24 * 60 * 60 * 1000

export function parseDateUTC(dateStr) {
  if (typeof dateStr !== 'string') return null
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim())
  if (!m) return null
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])]
  const ms = Date.UTC(y, mo - 1, d)
  const check = new Date(ms)
  // reject things like 2026-02-31
  if (check.getUTCFullYear() !== y || check.getUTCMonth() !== mo - 1 || check.getUTCDate() !== d) {
    return null
  }
  return ms
}

export function toDateString(ms) {
  const dt = new Date(ms)
  const y = dt.getUTCFullYear()
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0')
  const d = String(dt.getUTCDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function addDays(dateStr, offset) {
  const ms = parseDateUTC(dateStr)
  return ms === null ? '' : toDateString(ms + offset * MS_PER_DAY)
}

export function todayString() {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/** Inclusive number of days between two YYYY-MM-DD dates (same day = 1). */
export function inclusiveDays(startDate, endDate) {
  const s = parseDateUTC(startDate)
  const e = parseDateUTC(endDate)
  if (s === null || e === null || e < s) return 0
  return Math.round((e - s) / MS_PER_DAY) + 1
}

/** True when two inclusive ranges overlap (string compare is safe for YYYY-MM-DD). */
export function rangesOverlap(aStart, aEnd, bStart, bEnd) {
  return aStart <= bEnd && aEnd >= bStart
}

/**
 * Highest number of units reserved on any single day of the window.
 * @param {Array<{startDate:string,endDate:string,quantity:number}>} approvedRequests
 */
export function peakReservedQuantity(approvedRequests, startDate, endDate) {
  const days = inclusiveDays(startDate, endDate)
  const startMs = parseDateUTC(startDate)
  let peak = 0
  for (let i = 0; i < days; i += 1) {
    const day = toDateString(startMs + i * MS_PER_DAY)
    let reserved = 0
    for (const r of approvedRequests) {
      if (r.startDate <= day && r.endDate >= day) reserved += Number(r.quantity) || 0
    }
    if (reserved > peak) peak = reserved
  }
  return peak
}

/**
 * Decides if `quantity` units fit in the window.
 * @returns {{available:boolean, peakReserved:number, remaining:number, totalStock:number}}
 */
export function evaluateAvailability({ totalStock, approvedRequests = [], startDate, endDate, quantity }) {
  const validDates =
    parseDateUTC(startDate) !== null &&
    parseDateUTC(endDate) !== null &&
    endDate >= startDate
  const validStock = Number.isInteger(totalStock) && totalStock >= 0
  const validQuantity = Number.isInteger(quantity) && quantity >= 1

  if (!validDates || !validStock || !validQuantity || !Array.isArray(approvedRequests)) {
    return {
      available: false,
      reason: 'Invalid dates, stock, quantity, or approved requests',
      peakReserved: 0,
      remaining: 0,
      totalStock: validStock ? totalStock : 0,
    }
  }

  const peakReserved = peakReservedQuantity(approvedRequests, startDate, endDate)
  const remaining = Math.max(0, totalStock - peakReserved)
  return {
    available: peakReserved + quantity <= totalStock,
    peakReserved,
    remaining,
    totalStock,
  }
}
