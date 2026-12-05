const MS_PER_DAY = 24 * 60 * 60 * 1000

export const REQUEST_STATUS = {
  PENDING: 'Pending',
  APPROVED: 'Approved',
  REJECTED: 'Rejected',
  CANCELLED: 'Cancelled',
}

export const LIFECYCLE_STATUS = {
  AWAITING_COLLECTION: 'Awaiting Collection',
  COLLECTED: 'Collected',
  RETURNED: 'Returned',
  COMPLETED: 'Completed',
}

export const DEPOSIT_STATUS = {
  PENDING_HOLD: 'Pending Hold',
  HELD: 'Held',
  REFUNDED: 'Refunded',
  PARTIALLY_REFUNDED: 'Partially Refunded',
  FORFEITED: 'Forfeited',
  RELEASED_NOT_COLLECTED: 'Released (Not Collected)',
}

/**
 * Returns today's local calendar date formatted as YYYY-MM-DD.
 */
export function getTodayDateString() {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/**
 * Adds a number of days to a YYYY-MM-DD date string and returns YYYY-MM-DD.
 */
export function addDaysToDateString(dateStr, offsetDays) {
  const utcMs = parseDateUTC(dateStr)
  if (utcMs === null) return ''
  const next = new Date(utcMs + offsetDays * MS_PER_DAY)
  const year = next.getUTCFullYear()
  const month = String(next.getUTCMonth() + 1).padStart(2, '0')
  const day = String(next.getUTCDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/**
 * Parses a strict YYYY-MM-DD string into UTC epoch milliseconds, or null if invalid.
 */
export function parseDateUTC(dateStr) {
  if (typeof dateStr !== 'string') return null
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim())
  if (!match) return null

  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const utcMs = Date.UTC(year, month - 1, day)
  const check = new Date(utcMs)

  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return null
  }
  return utcMs
}

/**
 * Validates start and end rental dates against a reference "today" date.
 */
export function validateRentalDates(
  startDate,
  endDate,
  referenceDateStr = getTodayDateString()
) {
  if (!startDate || !endDate) {
    return { valid: false, error: 'Please select both a start date and return date.' }
  }

  const startMs = parseDateUTC(startDate)
  const endMs = parseDateUTC(endDate)
  const refMs = parseDateUTC(referenceDateStr)

  if (startMs === null || endMs === null) {
    return { valid: false, error: 'Invalid date format. Use YYYY-MM-DD.' }
  }

  if (refMs !== null && startMs < refMs) {
    return { valid: false, error: 'Rental start date cannot be in the past.' }
  }

  if (endMs < startMs) {
    return {
      valid: false,
      error: 'Return date must be on or after the rental start date.',
    }
  }

  return { valid: true, error: null }
}

/**
 * Computes inclusive rental duration in days.
 */
export function calculateRentalDays(startDate, endDate) {
  const startMs = parseDateUTC(startDate)
  const endMs = parseDateUTC(endDate)
  if (startMs === null || endMs === null || endMs < startMs) return 0
  return Math.floor((endMs - startMs) / MS_PER_DAY) + 1
}

/**
 * Checks whether two inclusive [start, end] YYYY-MM-DD date ranges overlap.
 */
export function doDateRangesOverlap(startA, endA, startB, endB) {
  const a1 = parseDateUTC(startA)
  const a2 = parseDateUTC(endA)
  const b1 = parseDateUTC(startB)
  const b2 = parseDateUTC(endB)
  if (a1 === null || a2 === null || b1 === null || b2 === null) return false
  return a1 <= b2 && a2 >= b1
}

/**
 * Evaluates availability for a product and date window, preventing overlapping
 * confirmed rental periods from exceeding available stock.
 */
export function checkRentalAvailability({
  product,
  bookings = [],
  startDate,
  endDate,
  requestedQuantity = 1,
  ignoreRequestId = null,
  referenceDateStr = getTodayDateString(),
}) {
  if (!product) {
    return {
      available: false,
      remainingStock: 0,
      maxReserved: 0,
      conflictingBookings: [],
      reason: 'Selected product not found.',
    }
  }

  const dateValidation = validateRentalDates(
    startDate,
    endDate,
    referenceDateStr
  )
  if (!dateValidation.valid) {
    return {
      available: false,
      remainingStock: product.totalStock ?? 1,
      maxReserved: 0,
      conflictingBookings: [],
      reason: dateValidation.error,
    }
  }

  const qty = Number(requestedQuantity)
  const totalStock = Math.max(1, Number(product.totalStock ?? 1))

  if (!Number.isInteger(qty) || qty < 1) {
    return {
      available: false,
      remainingStock: totalStock,
      maxReserved: 0,
      conflictingBookings: [],
      reason: 'Quantity must be at least 1.',
    }
  }

  const confirmedForProduct = bookings.filter(
    (b) =>
      b.productId === product.id &&
      b.id !== ignoreRequestId &&
      b.requestStatus === REQUEST_STATUS.APPROVED
  )

  const conflictingBookings = confirmedForProduct.filter((b) =>
    doDateRangesOverlap(startDate, endDate, b.startDate, b.endDate)
  )

  // Compute exact peak concurrent quantity reserved on any day in [startDate, endDate].
  const startMs = parseDateUTC(startDate)
  const endMs = parseDateUTC(endDate)
  const checkPoints = new Set([startMs])
  for (const booking of conflictingBookings) {
    const bStartMs = parseDateUTC(booking.startDate)
    if (bStartMs !== null && bStartMs >= startMs && bStartMs <= endMs) {
      checkPoints.add(bStartMs)
    }
  }

  let maxReserved = 0
  for (const pointMs of checkPoints) {
    let dayReserved = 0
    for (const booking of conflictingBookings) {
      const bStartMs = parseDateUTC(booking.startDate)
      const bEndMs = parseDateUTC(booking.endDate)
      if (bStartMs <= pointMs && bEndMs >= pointMs) {
        dayReserved += Number(booking.quantity ?? 1)
      }
    }
    if (dayReserved > maxReserved) {
      maxReserved = dayReserved
    }
  }

  const remainingStock = Math.max(0, totalStock - maxReserved)
  const available = qty <= remainingStock

  let reason = 'Available for your selected rental period.'
  if (!available) {
    reason =
      remainingStock === 0
        ? 'Fully booked during the selected dates (overlapping confirmed rental exists).'
        : `Only ${remainingStock} unit(s) available during the selected dates.`
  }

  return {
    available,
    remainingStock,
    maxReserved,
    totalStock,
    conflictingBookings,
    reason,
  }
}

/**
 * Returns sorted confirmed booking windows for a given product.
 */
export function getConfirmedBookingsForProduct(productId, bookings = []) {
  return bookings
    .filter(
      (b) =>
        b.productId === productId &&
        b.requestStatus === REQUEST_STATUS.APPROVED
    )
    .sort((a, b) => a.startDate.localeCompare(b.startDate))
}

/**
 * Computes itemized rental pricing and refundable security deposit.
 */
export function calculateRentalQuote({
  dailyRate = 0,
  depositPerUnit = 0,
  startDate,
  endDate,
  quantity = 1,
}) {
  const days = calculateRentalDays(startDate, endDate)
  const parsedQty = Number(quantity)
  const qty = Number.isInteger(parsedQty) && parsedQty >= 1 ? parsedQty : 0
  const rentalSubtotal = days * Number(dailyRate) * qty
  const depositTotal = Number(depositPerUnit) * qty
  const totalDue = rentalSubtotal + depositTotal

  return {
    days,
    quantity: qty,
    dailyRate: Number(dailyRate),
    depositPerUnit: Number(depositPerUnit),
    rentalSubtotal,
    depositTotal,
    totalDue,
  }
}

/**
 * Checks whether the authenticated user owns a pending rental and can cancel it.
 */
export function canCustomerCancelRental(rental, user) {
  if (!rental || rental.requestStatus !== REQUEST_STATUS.PENDING) return false
  const userId = user?.id || user?._id
  if (!userId || !rental.customerId) return false
  return String(rental.customerId) === String(userId)
}

/**
 * Formats an LKR currency value consistently with the EventLoop marketplace.
 */
export function formatLKR(amount) {
  return `LKR ${Number(amount || 0).toLocaleString()}`
}
