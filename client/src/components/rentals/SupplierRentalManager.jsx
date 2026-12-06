import { useState } from 'react'
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Truck,
  RotateCcw,
  Wallet,
  Calendar,
  User,
} from 'lucide-react'
import Button from '../ui/Button.jsx'
import Input from '../ui/Input.jsx'
import Select from '../ui/Select.jsx'
import {
  RequestStatusBadge,
  LifecycleStatusBadge,
  DepositStatusBadge,
} from './RentalBadges.jsx'
import {
  REQUEST_STATUS,
  LIFECYCLE_STATUS,
  checkRentalAvailability,
  formatLKR,
} from '../../utils/rentalUtils.js'
import { getRentalProductById } from '../../services/rentalService.js'

function SupplierRentalManager({
  products = [],
  bookings,
  onApprove,
  onReject,
  onUpdateLifecycle,
  onProcessRefund,
}) {
  const [statusFilter, setStatusFilter] = useState('All')
  const [supplierNotes, setSupplierNotes] = useState({})
  const [refundNotes, setRefundNotes] = useState({})
  const [deductions, setDeductions] = useState({})
  const [actionAlert, setActionAlert] = useState(null)
  const [busyId, setBusyId] = useState(null)

  const filtered = bookings.filter((b) =>
    statusFilter === 'All' ? true : b.requestStatus === statusFilter
  )

  const pendingCount = bookings.filter(
    (b) => b.requestStatus === REQUEST_STATUS.PENDING
  ).length
  const activeOutCount = bookings.filter(
    (b) =>
      b.requestStatus === REQUEST_STATUS.APPROVED &&
      b.lifecycleStatus === LIFECYCLE_STATUS.COLLECTED
  ).length
  const awaitingRefundCount = bookings.filter(
    (b) =>
      b.requestStatus === REQUEST_STATUS.APPROVED &&
      b.lifecycleStatus === LIFECYCLE_STATUS.RETURNED
  ).length

  const runAction = (rentalId, fn) => {
    if (busyId === rentalId) return
    setBusyId(rentalId)
    try {
      const res = fn()
      if (res && !res.ok) {
        setActionAlert({ type: 'error', message: res.error })
      } else {
        setActionAlert(null)
      }
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="space-y-5">
      {/* Supplier Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs">
          <span className="text-xs font-medium text-slate-500">
            Pending Approval
          </span>
          <p className="text-2xl font-bold text-amber-600 mt-1">
            {pendingCount}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs">
          <span className="text-xs font-medium text-slate-500">
            Currently Collected / Out
          </span>
          <p className="text-2xl font-bold text-indigo-600 mt-1">
            {activeOutCount}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs">
          <span className="text-xs font-medium text-slate-500">
            Returned & Awaiting Refund
          </span>
          <p className="text-2xl font-bold text-emerald-600 mt-1">
            {awaitingRefundCount}
          </p>
        </div>
      </div>

      {/* Filter Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs">
        <div>
          <h3 className="text-lg font-bold text-slate-900">
            Supplier Rental Request, Return & Deposit Desk
          </h3>
          <p className="text-xs text-slate-500">
            Approve or reject rental requests (overlapping confirmed bookings
            are automatically blocked), track collection/returns, and release
            deposits.
          </p>
        </div>

        <div className="w-full sm:w-56">
          <Select
            id="supplier-status-filter"
            label="Filter Requests"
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

      {actionAlert && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-900 flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <span className="font-medium">{actionAlert.message}</span>
        </div>
      )}

      {/* Rental Management Cards */}
      <div className="space-y-4">
        {filtered.map((rental) => {
          const product =
            products.find((p) => p.id === rental.productId) ||
            getRentalProductById(rental.productId)
          const isPending = rental.requestStatus === REQUEST_STATUS.PENDING
          const isApproved = rental.requestStatus === REQUEST_STATUS.APPROVED

          const overlapCheck = isPending
            ? checkRentalAvailability({
                product,
                bookings,
                startDate: rental.startDate,
                endDate: rental.endDate,
                requestedQuantity: rental.quantity,
                ignoreRequestId: rental.id,
                referenceDateStr: rental.startDate,
              })
            : { available: true }

          const noteValue = supplierNotes[rental.id] ?? ''
          const refundNoteValue = refundNotes[rental.id] ?? ''
          const deductionValue = deductions[rental.id] ?? '0'
          const isBusy = busyId === rental.id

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
                      <User className="w-3.5 h-3.5 text-indigo-600" />
                      {rental.customerName} ({rental.customerPhone})
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-indigo-600" />
                      {rental.startDate} → {rental.endDate} ({rental.quantity}{' '}
                      unit(s))
                    </span>
                  </div>
                </div>

                <div className="text-left sm:text-right text-xs space-y-0.5">
                  <span className="text-slate-500 block">
                    Rental: {formatLKR(rental.rentalSubtotal)}
                  </span>
                  <span className="font-bold text-slate-900 text-sm block">
                    Deposit: {formatLKR(rental.depositAmount)}
                  </span>
                </div>
              </div>

              {rental.notes && (
                <p className="text-xs text-slate-600 bg-slate-50 rounded-xl px-3.5 py-2 border border-slate-200/70">
                  <span className="font-semibold text-slate-700">
                    Customer note:
                  </span>{' '}
                  {rental.notes}
                </p>
              )}

              {/* Pending Request Overlap Warning */}
              {isPending && !overlapCheck.available && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-900 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <span>
                    <strong>Overlap Conflict Detected:</strong>{' '}
                    {overlapCheck.reason} Approval is blocked until conflicting
                    dates are resolved.
                  </span>
                </div>
              )}

              {/* Supplier Actions */}
              {isPending && (
                <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-end gap-3">
                  <Input
                    id={`note-${rental.id}`}
                    label="Supplier Decision Note (Optional)"
                    placeholder="Pickup instructions or rejection reason..."
                    value={noteValue}
                    onChange={(e) =>
                      setSupplierNotes((prev) => ({
                        ...prev,
                        [rental.id]: e.target.value,
                      }))
                    }
                  />
                  <div className="flex items-center gap-2 shrink-0">
                    <Button
                      variant="primary"
                      size="md"
                      disabled={!overlapCheck.available || isBusy}
                      className={
                        !overlapCheck.available || isBusy
                          ? 'opacity-50 cursor-not-allowed'
                          : ''
                      }
                      onClick={() =>
                        runAction(rental.id, () =>
                          onApprove(rental.id, noteValue)
                        )
                      }
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Approve</span>
                    </Button>
                    <Button
                      variant="secondary"
                      size="md"
                      disabled={isBusy}
                      onClick={() =>
                        runAction(rental.id, () =>
                          onReject(rental.id, noteValue)
                        )
                      }
                    >
                      <XCircle className="w-4 h-4 text-rose-600" />
                      <span>Reject</span>
                    </Button>
                  </div>
                </div>
              )}

              {isApproved &&
                rental.lifecycleStatus ===
                  LIFECYCLE_STATUS.AWAITING_COLLECTION && (
                  <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs text-slate-500">
                      Confirmed & deposit held. Mark when customer collects
                      equipment.
                    </span>
                    <Button
                      variant="primary"
                      size="sm"
                      disabled={isBusy}
                      onClick={() =>
                        runAction(rental.id, () =>
                          onUpdateLifecycle(
                            rental.id,
                            LIFECYCLE_STATUS.COLLECTED
                          )
                        )
                      }
                    >
                      <Truck className="w-4 h-4" />
                      <span>Mark Collected</span>
                    </Button>
                  </div>
                )}

              {isApproved &&
                rental.lifecycleStatus === LIFECYCLE_STATUS.COLLECTED && (
                  <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs text-slate-500">
                      Equipment currently with customer. Mark when returned for
                      inspection.
                    </span>
                    <Button
                      variant="primary"
                      size="sm"
                      disabled={isBusy}
                      onClick={() =>
                        runAction(rental.id, () =>
                          onUpdateLifecycle(
                            rental.id,
                            LIFECYCLE_STATUS.RETURNED
                          )
                        )
                      }
                    >
                      <RotateCcw className="w-4 h-4" />
                      <span>Mark Returned</span>
                    </Button>
                  </div>
                )}

              {isApproved &&
                rental.lifecycleStatus === LIFECYCLE_STATUS.RETURNED && (
                  <div className="pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                    <div className="sm:col-span-3">
                      <Input
                        id={`deduction-${rental.id}`}
                        type="number"
                        label={`Deduction (Max ${rental.depositAmount})`}
                        min={0}
                        max={rental.depositAmount}
                        value={deductionValue}
                        onChange={(e) =>
                          setDeductions((prev) => ({
                            ...prev,
                            [rental.id]: e.target.value,
                          }))
                        }
                      />
                    </div>
                    <div className="sm:col-span-5">
                      <Input
                        id={`refund-note-${rental.id}`}
                        label="Inspection / Refund Note"
                        placeholder="e.g., Returned in good condition"
                        value={refundNoteValue}
                        onChange={(e) =>
                          setRefundNotes((prev) => ({
                            ...prev,
                            [rental.id]: e.target.value,
                          }))
                        }
                      />
                    </div>
                    <div className="sm:col-span-4 flex justify-end">
                      <Button
                        variant="primary"
                        size="md"
                        disabled={isBusy}
                        className="w-full sm:w-auto"
                        onClick={() =>
                          runAction(rental.id, () =>
                            onProcessRefund(rental.id, {
                              deductionAmount: Number(deductionValue) || 0,
                              refundNote: refundNoteValue,
                            })
                          )
                        }
                      >
                        <Wallet className="w-4 h-4" />
                        <span>Process Deposit Refund</span>
                      </Button>
                    </div>
                  </div>
                )}

              {rental.lifecycleStatus === LIFECYCLE_STATUS.COMPLETED &&
                (rental.supplierNote || rental.refundNote) && (
                  <div className="pt-2 border-t border-slate-100 space-y-1 text-xs">
                    {rental.supplierNote && (
                      <p className="text-slate-600">
                        <span className="font-semibold text-slate-800">
                          Supplier note:
                        </span>{' '}
                        {rental.supplierNote}
                      </p>
                    )}
                    {rental.refundNote && (
                      <p className="text-emerald-700 font-medium">
                        Refund / inspection note: {rental.refundNote}
                      </p>
                    )}
                  </div>
                )}
            </article>
          )
        })}
      </div>
    </div>
  )
}

export default SupplierRentalManager
