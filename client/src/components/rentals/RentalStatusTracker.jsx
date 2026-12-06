import { useState } from 'react'
import {
  Calendar,
  Store,
  ShieldCheck,
  XCircle,
  CheckCircle2,
  Package,
} from 'lucide-react'
import Button from '../ui/Button.jsx'
import Alert from '../ui/Alert.jsx'
import EmptyState from '../ui/EmptyState.jsx'
import {
  RequestStatusBadge,
  LifecycleStatusBadge,
  DepositStatusBadge,
} from './RentalBadges.jsx'
import {
  REQUEST_STATUS,
  LIFECYCLE_STATUS,
  canCustomerCancelRental,
  formatLKR,
} from '../../utils/rentalUtils.js'
import { useAuth } from '../../context/useAuth.js'

const LIFECYCLE_STEPS = [
  { key: LIFECYCLE_STATUS.AWAITING_COLLECTION, label: 'Ready for Collection' },
  { key: LIFECYCLE_STATUS.COLLECTED, label: 'Collected' },
  { key: LIFECYCLE_STATUS.RETURNED, label: 'Returned' },
  { key: LIFECYCLE_STATUS.COMPLETED, label: 'Refund Processed' },
]

const STATUS_FILTERS = [
  'All',
  REQUEST_STATUS.PENDING,
  REQUEST_STATUS.APPROVED,
  REQUEST_STATUS.REJECTED,
  REQUEST_STATUS.CANCELLED,
]

function getStepIndex(lifecycleStatus) {
  const idx = LIFECYCLE_STEPS.findIndex((s) => s.key === lifecycleStatus)
  return idx === -1 ? 0 : idx
}

function RentalStatusTracker({ bookings, onCancelRequest }) {
  const { user, isAuthenticated } = useAuth()
  const activeUser = isAuthenticated ? user : null
  const [statusFilter, setStatusFilter] = useState('All')
  const [cancelError, setCancelError] = useState('')
  const [cancellingId, setCancellingId] = useState(null)

  const handleCancel = (rentalId) => {
    if (cancellingId === rentalId) return
    setCancellingId(rentalId)
    try {
      const res = onCancelRequest?.(rentalId)
      if (res && !res.ok) {
        setCancelError(res.error || 'Unable to cancel this rental request.')
      } else {
        setCancelError('')
      }
    } finally {
      setCancellingId(null)
    }
  }

  const filtered = bookings.filter((b) =>
    statusFilter === 'All' ? true : b.requestStatus === statusFilter
  )

  return (
    <div className="space-y-6">
      {/* Header + Clickable Status Pills */}
      <div className="bg-white rounded-3xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              Your Rental Requests & Return Status
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Track supplier approvals, equipment pickup, returns, and security deposit refunds.
            </p>
          </div>
          <span className="text-xs font-semibold text-slate-500">
            {bookings.length} total {bookings.length === 1 ? 'request' : 'requests'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          {STATUS_FILTERS.map((status) => {
            const count =
              status === 'All'
                ? bookings.length
                : bookings.filter((b) => b.requestStatus === status).length
            const active = statusFilter === status
            return (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                  active
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span>{status}</span>
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                    active ? 'bg-white/20 text-white' : 'bg-white text-slate-700'
                  }`}
                >
                  {count}
                </span>
              </button>
            )
          })}
        </div>
      </div>

      {cancelError && (
        <Alert variant="error" onDismiss={() => setCancelError('')}>
          {cancelError}
        </Alert>
      )}

      {filtered.length === 0 ? (
        <EmptyState
          icon={Package}
          title={
            statusFilter === 'All'
              ? "You don't have any rental requests yet"
              : `No ${statusFilter.toLowerCase()} rental requests`
          }
          description="Submit a rental request in the Book Equipment tab or switch your status filter above."
          action={
            statusFilter !== 'All' && (
              <Button variant="secondary" size="sm" onClick={() => setStatusFilter('All')}>
                Show All Requests
              </Button>
            )
          }
        />
      ) : (
        <div className="space-y-4">
          {filtered.map((rental) => {
            const activeStep = getStepIndex(rental.lifecycleStatus)
            const isApproved = rental.requestStatus === REQUEST_STATUS.APPROVED
            const canCancel = canCustomerCancelRental(rental, activeUser)

            return (
              <article
                key={rental.id}
                className="bg-white rounded-3xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs space-y-5 hover:border-indigo-200 transition-colors"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-mono font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
                        {rental.id}
                      </span>
                      <RequestStatusBadge status={rental.requestStatus} />
                      {isApproved && (
                        <LifecycleStatusBadge status={rental.lifecycleStatus} />
                      )}
                      <DepositStatusBadge status={rental.depositStatus} />
                    </div>
                    <h4 className="text-base sm:text-lg font-bold text-slate-900">
                      {rental.productName}
                    </h4>
                    <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
                      <span className="inline-flex items-center gap-1.5">
                        <Store className="w-3.5 h-3.5 text-indigo-600" />
                        {rental.supplierName}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-indigo-600" />
                        {rental.startDate} → {rental.endDate} ({rental.days}{' '}
                        day(s), {rental.quantity} unit(s))
                      </span>
                    </div>
                  </div>

                  <div className="text-left sm:text-right space-y-0.5 bg-slate-50 px-4 py-2.5 rounded-2xl border border-slate-100">
                    <span className="block text-[11px] font-medium text-slate-500">
                      Rental Fee
                    </span>
                    <span className="text-lg font-extrabold text-slate-900">
                      {formatLKR(rental.rentalSubtotal)}
                    </span>
                    <span className="block text-xs text-indigo-600 font-semibold">
                      Deposit: {formatLKR(rental.depositAmount)}
                    </span>
                  </div>
                </div>

                {/* Visual Lifecycle Timeline for Approved Rentals */}
                {isApproved && (
                  <div className="pt-2">
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      {LIFECYCLE_STEPS.map((step, idx) => {
                        const done = idx <= activeStep
                        const isCurrent = idx === activeStep
                        return (
                          <div
                            key={step.key}
                            className={`relative px-3.5 py-2.5 rounded-2xl border text-xs flex items-center gap-2.5 transition-colors ${
                              isCurrent
                                ? 'bg-indigo-600 border-indigo-600 text-white font-semibold shadow-xs'
                                : done
                                ? 'bg-indigo-50/90 border-indigo-200 text-indigo-900 font-semibold'
                                : 'bg-slate-50 border-slate-200/80 text-slate-400'
                            }`}
                          >
                            <CheckCircle2
                              className={`w-4 h-4 shrink-0 ${
                                isCurrent
                                  ? 'text-white'
                                  : done
                                  ? 'text-indigo-600'
                                  : 'text-slate-300'
                              }`}
                            />
                            <span className="truncate">{step.label}</span>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )}

                {/* Deposit & Supplier Notes */}
                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="space-y-1 text-slate-600">
                    <p>
                      <span className="font-semibold text-slate-800">Booked by:</span>{' '}
                      {rental.customerName} · {rental.eventType}
                    </p>
                    {rental.supplierNote && (
                      <p className="inline-flex items-center gap-1.5 text-slate-700">
                        <ShieldCheck className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                        <span>
                          <strong>Supplier note:</strong> {rental.supplierNote}
                        </span>
                      </p>
                    )}
                    {rental.refundNote && (
                      <p className="inline-flex items-center gap-1.5 text-emerald-700">
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span>
                          <strong>Refund note:</strong> {rental.refundNote}
                        </span>
                      </p>
                    )}
                    {(rental.refundedAmount > 0 || rental.deductionAmount > 0) && (
                      <p className="text-emerald-700 font-semibold">
                        Deposit Refunded: {formatLKR(rental.refundedAmount)}
                        {rental.deductionAmount > 0 &&
                          ` (Deducted: ${formatLKR(rental.deductionAmount)})`}
                      </p>
                    )}
                  </div>

                  {canCancel && (
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={cancellingId === rental.id}
                      onClick={() => handleCancel(rental.id)}
                    >
                      <XCircle className="w-3.5 h-3.5 text-rose-600" />
                      <span>
                        {cancellingId === rental.id ? 'Cancelling...' : 'Cancel Request'}
                      </span>
                    </Button>
                  )}
                </div>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default RentalStatusTracker
