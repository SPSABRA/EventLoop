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
  CalendarDays,
  User,
} from 'lucide-react'
import Input from '../ui/Input.jsx'
import Select from '../ui/Select.jsx'
import Button from '../ui/Button.jsx'
import Badge from '../ui/Badge.jsx'
import Alert from '../ui/Alert.jsx'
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
        message: `Rental request ${result.data.id} sent! We'll notify you once the supplier approves.`,
      })
      setNotes('')
      setIdempotencyKey(createIdempotencyKey())
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
    >
      {/* Left 7 Columns: Step-by-Step Booking Form */}
      <div className="lg:col-span-7 space-y-6">
        {/* Step 1: Equipment & Dates */}
        <div className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-7 shadow-2xs space-y-5">
          <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
            <span className="w-8 h-8 rounded-xl bg-indigo-600 text-white text-xs font-bold flex items-center justify-center shrink-0">
              1
            </span>
            <div>
              <h3 className="text-base sm:text-lg font-bold text-slate-900">
                Choose Equipment & Event Dates
              </h3>
              <p className="text-xs text-slate-500">
                Pick the item you want to rent and check availability for your dates.
              </p>
            </div>
          </div>

          <Select
            id="rental-product-select"
            label="Rental Equipment"
            value={activeProduct?.id || ''}
            onChange={handleProductChange}
            options={products.map((p) => ({
              value: p.id,
              label: `${p.name} — ${formatLKR(p.dailyRate)}/day`,
            }))}
          />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Input
              id="rental-start-date"
              type="date"
              label="Rental Start Date"
              min={today}
              value={startDate}
              onChange={handleStartDateChange}
              required
            />
            <Input
              id="rental-end-date"
              type="date"
              label="Rental End Date"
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
            className={`p-4 rounded-2xl border flex items-start gap-3 text-xs ${
              availability.available
                ? 'bg-emerald-50/80 border-emerald-200 text-emerald-900'
                : 'bg-rose-50/80 border-rose-200 text-rose-900'
            }`}
          >
            {availability.available ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            )}
            <div className="space-y-0.5">
              <p className="font-bold text-sm">
                {availability.available
                  ? `Available (${availability.remainingStock} of ${availability.totalStock} unit(s) ready)`
                  : 'Dates Unavailable'}
              </p>
              <p className="opacity-90 leading-relaxed">{availability.reason}</p>
            </div>
          </div>
        </div>

        {/* Step 2: Customer & Event Details */}
        <div className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-7 shadow-2xs space-y-5">
          <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
            <span className="w-8 h-8 rounded-xl bg-violet-600 text-white text-xs font-bold flex items-center justify-center shrink-0">
              2
            </span>
            <div>
              <h3 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
                <User className="w-4 h-4 text-violet-600" />
                <span>Your Contact & Event Details</span>
              </h3>
              <p className="text-xs text-slate-500">
                So the supplier can confirm pickup timing and setup details.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              id="customer-name"
              label="Full Name"
              placeholder="e.g., F. Nazmi"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              required
            />
            <Input
              id="customer-phone"
              label="Phone Number"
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
              label="Pickup or Setup Notes (Optional)"
              placeholder="e.g., Need extra extension cables"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          {feedback && (
            <Alert variant={feedback.type === 'success' ? 'success' : 'error'}>
              {feedback.message}
            </Alert>
          )}
        </div>
      </div>

      {/* Right 5 Columns: Equipment Preview + Sticky Booking Summary */}
      <div className="lg:col-span-5 space-y-5 lg:sticky lg:top-24">
        {/* Equipment Preview Card */}
        {activeProduct && (
          <div className="bg-white rounded-3xl border border-slate-200/90 overflow-hidden shadow-2xs">
            <div className="relative aspect-16/9 bg-slate-100">
              <img
                src={activeProduct.image}
                alt={activeProduct.name}
                className="w-full h-full object-cover object-center"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-900/60 via-transparent to-transparent" />
              <div className="absolute top-3 left-3 flex items-center gap-2">
                <Badge variant="violetSolid" size="sm" pill={false}>
                  {activeProduct.transactionType}
                </Badge>
                <Badge variant="surfaceOverlay" size="sm" pill={false}>
                  {activeProduct.totalStock} in stock
                </Badge>
              </div>
              <div className="absolute bottom-3 left-4 right-4 text-white">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-indigo-200">
                  {activeProduct.category}
                </span>
                <h3 className="text-base sm:text-lg font-bold leading-snug line-clamp-1">
                  {activeProduct.name}
                </h3>
              </div>
            </div>

            <div className="p-5 space-y-3">
              <p className="text-xs text-slate-600 leading-relaxed">
                {activeProduct.shortDescription}
              </p>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 pt-2 border-t border-slate-100">
                <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800">
                  <Store className="w-3.5 h-3.5 text-indigo-600" />
                  {activeProduct.supplierName}
                </span>
                <span className="inline-flex items-center gap-1 text-slate-500">
                  <MapPin className="w-3.5 h-3.5 text-slate-400" />
                  {activeProduct.location}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Booking Summary Card */}
        <div className="rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-950 to-violet-950 text-white p-6 shadow-md space-y-5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CalendarDays className="w-5 h-5 text-indigo-300" />
              <h4 className="text-base font-bold">Booking Summary</h4>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-white/10 text-[11px] font-semibold text-indigo-100">
              {quote.days} {quote.days === 1 ? 'day' : 'days'}
            </span>
          </div>

          <div className="space-y-3 text-xs text-indigo-100/90 border-t border-white/10 pt-4">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-indigo-300" />
                Rental ({quote.days}d × {quote.quantity} unit × {formatLKR(quote.dailyRate)})
              </span>
              <span className="font-semibold text-white">
                {formatLKR(quote.rentalSubtotal)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span>Refundable Security Deposit</span>
              <span className="font-semibold text-white">
                {formatLKR(quote.depositTotal)}
              </span>
            </div>
          </div>

          <div className="pt-3 border-t border-white/15 flex items-baseline justify-between">
            <span className="text-xs font-medium text-indigo-200">
              Estimated Total
            </span>
            <span className="text-2xl font-extrabold text-white">
              {formatLKR(quote.totalDue)}
            </span>
          </div>

          {activeProduct?.depositTerms && (
            <p className="text-[11px] text-indigo-200/80 flex items-start gap-1.5 leading-relaxed">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
              <span>{activeProduct.depositTerms}</span>
            </p>
          )}

          <Button
            type="submit"
            variant="primary"
            size="lg"
            disabled={!availability.available || isSubmitting}
            className={`w-full bg-indigo-500 hover:bg-indigo-400 text-white shadow-sm ${
              !availability.available || isSubmitting
                ? 'opacity-50 cursor-not-allowed'
                : ''
            }`}
          >
            <PackageCheck className="w-4 h-4" />
            <span>{isSubmitting ? 'Sending Request...' : 'Send Rental Request'}</span>
          </Button>
          <p className="text-[11px] text-center text-indigo-200/75">
            Your dates are reserved once the supplier approves your request.
          </p>
        </div>

        {/* Confirmed / Reserved Rental Periods */}
        <div className="bg-white rounded-3xl border border-slate-200/90 p-5 shadow-2xs space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-indigo-600" />
              <span>Reserved Dates</span>
            </h4>
            <Badge variant="slate" size="sm">
              {confirmedWindows.length} active
            </Badge>
          </div>

          {confirmedWindows.length === 0 ? (
            <p className="text-xs text-slate-500 py-1">
              No confirmed bookings yet — all upcoming dates are open.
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
                      {booking.id} • {booking.lifecycleStatus}
                    </span>
                  </div>
                  <Badge variant="indigo" size="sm">
                    {booking.quantity} unit(s)
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </form>
  )
}

export default RentalBookingSection
