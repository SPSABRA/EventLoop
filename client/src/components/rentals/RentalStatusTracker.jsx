import { useState } from 'react'
import {
  Calendar,
  Store,
  ShieldCheck,
  XCircle,
  CheckCircle2,
  Package,
  AlertTriangle,
} from 'lucide-react'
import Button from '../ui/Button.jsx'
import Select from '../ui/Select.jsx'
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
  LIFECYCLE_STATUS.AWAITING_COLLECTION,
  LIFECYCLE_STATUS.COLLECTED,
  LIFECYCLE_STATUS.RETURNED,
  LIFECYCLE_STATUS.COMPLETED,
]

function getStepIndex(lifecycleStatus) {
  const idx = LIFECYCLE_STEPS.indexOf(lifecycleStatus)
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
        setCancelError(res.error || 'Unable to cancel rental request.')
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
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs">
        <div>
          <h3 className="text-lg font-bold text-slate-900">
            Rental Request & Return Status Tracker
          </h3>
          <p className="text-xs text-slate-500">
            Track supplier approvals, equipment collection, returns, and
            security deposit refunds.
          </p>
        </div>

        <div className="w-full sm:w-56">
          <Select
            id="customer-status-filter"
            label="Filter by Status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            options={[
              'All',
              REQUEST_STATUS.PENDING,
              REQUEST_STATUS.APPROVED,
              REQUEST_STATUS.REJECTED,
              REQUEST_STATUS.CANCELLED,
            ]}
          />
        </div>
      </div>

      {cancelError && (
        <div
          role="alert"
          className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-900 flex items-start gap-2.5"
        >
          <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <span className="font-medium">{cancelError}</span>
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/90 p-10 text-center space-y-2">
          <Package className="w-8 h-8 text-slate-300 mx-auto" />
          <p className="text-sm font-semibold text-slate-700">
            No rental requests match this filter.
          </p>
          <p className="text-xs text-slate-500">
            Submit a new rental request above or switch the status filter.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((rental) => {
            const activeStep = getStepIndex(rental.lifecycleStatus)
            const isApproved = rental.requestStatus === REQUEST_STATUS.APPROVED
            const canCancel = canCustomerCancelRental(rental, activeUser)

            return (
              <article
                key={rental.id}
                className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-mono font-semibold text-slate-500">
                        {rental.id}
                      </span>
                      <RequestStatusBadge status={rental.requestStatus} />
                      {isApproved && (
                        <LifecycleStatusBadge status={rental.lifecycleStatus} />
                      )}
                      <DepositStatusBadge status={rental.depositStatus} />
                    </div>
                    <h4 className="text-base font-bold text-slate-900">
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

                  <div className="text-left sm:text-right space-y-0.5">
                    <span className="block text-[11px] text-slate-500">
                      Rental Fee + Deposit
                    </span>
                    <span className="text-base font-bold text-slate-900">
                      {formatLKR(rental.rentalSubtotal)}
                    </span>
                    <span className="block text-xs text-indigo-600 font-medium">
                      Deposit: {formatLKR(rental.depositAmount)}
                    </span>
                  </div>
                </div>

                {/* Lifecycle Stepper for Approved Rentals */}
                {isApproved && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2">
                    {LIFECYCLE_STEPS.map((step, idx) => {
                      const done = idx <= activeStep
                      const label =
                        step === LIFECYCLE_STATUS.COMPLETED
                          ? 'Deposit Settled'
                          : step
                      return (
                        <div
                          key={step}
                          className={`px-3 py-2 rounded-xl border text-xs flex items-center gap-2 ${
                            done
                              ? 'bg-indigo-50/80 border-indigo-200 text-indigo-900 font-semibold'
                              : 'bg-slate-50 border-slate-200/80 text-slate-400'
                          }`}
                        >
                          <CheckCircle2
                            className={`w-3.5 h-3.5 shrink-0 ${
                              done ? 'text-indigo-600' : 'text-slate-300'
                            }`}
                          />
                          <span className="truncate">{label}</span>
                        </div>
                      )
                    })}
                  </div>
                )}

                {/* Deposit & Supplier Notes */}
                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="space-y-1 text-slate-600">
                    <p>
                      <span className="font-semibold text-slate-800">
                        Customer:
                      </span>{' '}
                      {rental.customerName} ({rental.eventType})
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
                      <p className="text-emerald-700 font-medium">
                        Refunded: {formatLKR(rental.refundedAmount)}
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
                        {cancellingId === rental.id
                          ? 'Cancelling...'
                          : 'Cancel Request'}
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
