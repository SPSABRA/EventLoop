import { useState } from 'react'
import {
  Calendar,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  Store,
  MapPin,
  Clock,
  PackageCheck,
} from 'lucide-react'
import Input from '../ui/Input.jsx'
import Select from '../ui/Select.jsx'
import Button from '../ui/Button.jsx'
import Badge from '../ui/Badge.jsx'
import {
  checkRentalAvailability,
  calculateRentalQuote,
  getConfirmedBookingsForProduct,
  getTodayDateString,
  addDaysToDateString,
  formatLKR,
} from '../../utils/rentalUtils.js'
import { createIdempotencyKey } from '../../services/rentalService.js'
import { useAuth } from '../../context/useAuth.js'

function RentalBookingSection({
  products,
  selectedProductId,
  onSelectProduct,
  bookings,
  onSubmitRequest,
}) {
  const today = getTodayDateString()
  const { user, isAuthenticated } = useAuth()
  const activeUserId = isAuthenticated ? (user?.id || user?._id || null) : null
  const [syncedUserId, setSyncedUserId] = useState(activeUserId)
  const activeProduct =
    products.find((p) => p.id === selectedProductId) || products[0]

  const [startDate, setStartDate] = useState(addDaysToDateString(today, 1))
  const [endDate, setEndDate] = useState(addDaysToDateString(today, 2))
  const [quantity, setQuantity] = useState(1)
  const [customerName, setCustomerName] = useState(() =>
    isAuthenticated ? user?.name || '' : ''
  )
  const [customerPhone, setCustomerPhone] = useState(() =>
    isAuthenticated ? user?.phone || '' : ''
  )

  if (activeUserId !== syncedUserId) {
    setSyncedUserId(activeUserId)
    setCustomerName(user?.name || '')
    setCustomerPhone(user?.phone || '')
  }
  const [eventType, setEventType] = useState('Wedding / Reception')
  const [notes, setNotes] = useState('')
  const [feedback, setFeedback] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [idempotencyKey, setIdempotencyKey] = useState(() => createIdempotencyKey())

  const parsedQuantity = quantity === '' ? 0 : Number(quantity)

  const availability = checkRentalAvailability({
    product: activeProduct,
    bookings,
    startDate,
    endDate,
    requestedQuantity: parsedQuantity,
  })

  const quote = calculateRentalQuote({
    dailyRate: activeProduct?.dailyRate || 0,
    depositPerUnit: activeProduct?.depositPerUnit || 0,
    startDate,
    endDate,
    quantity: parsedQuantity,
  })

  const confirmedWindows = activeProduct
    ? getConfirmedBookingsForProduct(activeProduct.id, bookings)
    : []

  const handleProductChange = (e) => {
    onSelectProduct(e.target.value)
    setQuantity(1)
    setFeedback(null)
    setIdempotencyKey(createIdempotencyKey())
  }

  const handleStartDateChange = (e) => {
    const nextStart = e.target.value
    setStartDate(nextStart)
    if (nextStart && (!endDate || endDate < nextStart)) {
      setEndDate(nextStart)
    }
    setFeedback(null)
    setIdempotencyKey(createIdempotencyKey())
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    if (isSubmitting) return
    setFeedback(null)
    setIsSubmitting(true)

    try {
      const result = onSubmitRequest({
        productId: activeProduct.id,
        startDate,
        endDate,
        quantity: parsedQuantity,
        customerId: activeUserId,
        customerName,
        customerPhone,
        eventType,
        notes,
        idempotencyKey,
      })

      if (!result.ok) {
        setFeedback({ type: 'error', message: result.error })
        return
      }

      setFeedback({
        type: 'success',
        message: `Rental request ${result.data.id} submitted! Awaiting supplier approval.`,
      })
      setNotes('')
      setIdempotencyKey(createIdempotencyKey())
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Column: Product Summary & Confirmed Date Calendar */}
      <div className="lg:col-span-5 space-y-5">
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-4">
          <Select
            id="rental-product-select"
            label="Select Rental Equipment"
            value={activeProduct?.id || ''}
            onChange={handleProductChange}
            options={products.map((p) => ({
              value: p.id,
              label: `${p.name} (${formatLKR(p.dailyRate)}/day)`,
            }))}
          />

          {activeProduct && (
            <div className="space-y-4 pt-1">
              <div className="relative aspect-16/10 rounded-xl overflow-hidden bg-slate-100 border border-slate-200/70">
                <img
                  src={activeProduct.image}
                  alt={activeProduct.name}
                  className="w-full h-full object-cover object-center"
                />
                <div className="absolute top-3 left-3 flex items-center gap-2">
                  <Badge variant="violetSolid" size="sm" pill={false}>
                    {activeProduct.transactionType}
                  </Badge>
                  <Badge variant="surfaceOverlay" size="sm" pill={false}>
                    Stock: {activeProduct.totalStock}
                  </Badge>
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="text-xs font-semibold text-indigo-600">
                  {activeProduct.category}
                </span>
                <h3 className="text-lg font-bold text-slate-900 leading-snug">
                  {activeProduct.name}
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {activeProduct.shortDescription}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 pt-2 border-t border-slate-100">
                <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                  <Store className="w-3.5 h-3.5 text-indigo-600" />
                  {activeProduct.supplierName}
                </span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-slate-400" />
                  {activeProduct.location}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2">
                <div className="p-3 rounded-xl bg-indigo-50/70 border border-indigo-100">
                  <span className="block text-[11px] font-medium text-indigo-700">
                    Daily Rental Rate
                  </span>
                  <span className="text-base font-bold text-slate-900">
                    {formatLKR(activeProduct.dailyRate)}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                  <span className="block text-[11px] font-medium text-slate-600">
                    Refundable Deposit
                  </span>
                  <span className="text-base font-bold text-slate-900">
                    {formatLKR(activeProduct.depositPerUnit)}
                  </span>
                </div>
              </div>

              <p className="text-[11px] text-slate-500 flex items-start gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-indigo-600 shrink-0 mt-0.5" />
                <span>{activeProduct.depositTerms}</span>
              </p>
            </div>
          )}
        </div>

        {/* Confirmed / Reserved Rental Periods */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-indigo-600" />
              <span>Confirmed Rental Periods</span>
            </h4>
            <Badge variant="slate" size="sm">
              {confirmedWindows.length} active
            </Badge>
          </div>

          {confirmedWindows.length === 0 ? (
            <p className="text-xs text-slate-500 py-2">
              No confirmed bookings yet—all upcoming dates are currently open.
            </p>
          ) : (
            <ul className="space-y-2">
              {confirmedWindows.map((booking) => (
                <li
                  key={booking.id}
                  className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200/80 text-xs"
                >
                  <div className="space-y-0.5">
                    <span className="font-semibold text-slate-800 block">
                      {booking.startDate} → {booking.endDate}
                    </span>
                    <span className="text-[11px] text-slate-500">
                      Ref: {booking.id} • {booking.lifecycleStatus}
                    </span>
                  </div>
                  <Badge variant="indigo" size="sm">
                    {booking.quantity} unit(s) reserved
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Right Column: Date Availability Check & Request Submission Form */}
      <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/90 p-6 sm:p-7 shadow-2xs space-y-6">
        <div className="space-y-1">
          <h3 className="text-lg font-bold text-slate-900">
            Check Availability & Submit Rental Request
          </h3>
          <p className="text-xs text-slate-500">
            Select your rental period to verify live stock availability and
            calculate deposit requirements.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Date & Quantity Selection */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Input
              id="rental-start-date"
              type="date"
              label="Start Date"
              min={today}
              value={startDate}
              onChange={handleStartDateChange}
              required
            />
            <Input
              id="rental-end-date"
              type="date"
              label="Return Date"
              min={startDate || today}
              value={endDate}
              onChange={(e) => {
                setEndDate(e.target.value)
                setFeedback(null)
                setIdempotencyKey(createIdempotencyKey())
              }}
              required
            />
            <Input
              id="rental-quantity"
              type="number"
              label={`Quantity (Max ${activeProduct?.totalStock || 1})`}
              min={1}
              max={activeProduct?.totalStock || 1}
              value={quantity}
              onChange={(e) => {
                setQuantity(e.target.value)
                setFeedback(null)
                setIdempotencyKey(createIdempotencyKey())
              }}
              required
            />
          </div>

          {/* Live Availability Status Banner */}
          <div
            className={`p-4 rounded-xl border flex items-start gap-3 text-xs ${
              availability.available
                ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
                : 'bg-rose-50/80 border-rose-200 text-rose-900'
            }`}
          >
            {availability.available ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            )}
            <div className="space-y-1">
              <p className="font-semibold">
                {availability.available
                  ? `Available (${availability.remainingStock} of ${availability.totalStock} unit(s) free)`
                  : 'Date Conflict / Unavailable'}
              </p>
              <p className="opacity-90">{availability.reason}</p>
            </div>
          </div>

          {/* Customer & Event Info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              id="customer-name"
              label="Your Full Name"
              placeholder="e.g., F. Nazmi"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              required
            />
            <Input
              id="customer-phone"
              label="Contact Phone"
              placeholder="e.g., +94 77 123 4567"
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select
              id="event-type"
              label="Event Type"
              value={eventType}
              onChange={(e) => setEventType(e.target.value)}
              options={[
                'Wedding / Reception',
                'Corporate Conference',
                'University / Campus Event',
                'Birthday / Private Party',
                'Outdoor Festival / Exhibition',
              ]}
            />
            <Input
              id="rental-notes"
              label="Collection / Setup Notes (Optional)"
              placeholder="Pickup time, cable/setup requests..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          {/* Rental Quote & Deposit Summary */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2.5 text-xs">
            <div className="flex items-center justify-between text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-indigo-600" />
                Rental Fee ({quote.days} day(s) × {quote.quantity} unit(s) @{' '}
                {formatLKR(quote.dailyRate)})
              </span>
              <span className="font-semibold text-slate-900">
                {formatLKR(quote.rentalSubtotal)}
              </span>
            </div>
            <div className="flex items-center justify-between text-slate-600">
              <span>Refundable Security Deposit</span>
              <span className="font-semibold text-slate-900">
                {formatLKR(quote.depositTotal)}
              </span>
            </div>
            <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-sm font-bold text-slate-900">
              <span>Estimated Total on Approval</span>
              <span className="text-indigo-600">
                {formatLKR(quote.totalDue)}
              </span>
            </div>
          </div>

          {feedback && (
            <div
              className={`p-3.5 rounded-xl text-xs font-medium border ${
                feedback.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-rose-50 border-rose-200 text-rose-800'
              }`}
            >
              {feedback.message}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <span className="text-[11px] text-slate-500">
              Booking is only locked after supplier approval.
            </span>
            <Button
              type="submit"
              variant="primary"
              size="lg"
              disabled={!availability.available || isSubmitting}
              className={
                !availability.available || isSubmitting
                  ? 'opacity-50 cursor-not-allowed'
                  : ''
              }
            >
              <PackageCheck className="w-4 h-4" />
              <span>{isSubmitting ? 'Submitting...' : 'Submit Rental Request'}</span>
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default RentalBookingSection
