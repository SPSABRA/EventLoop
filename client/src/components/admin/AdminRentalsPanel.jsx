import { useMemo } from 'react'
import { ExternalLink, Store } from 'lucide-react'
import Button from '../ui/Button.jsx'
import {
  RequestStatusBadge,
  LifecycleStatusBadge,
  DepositStatusBadge,
} from '../rentals/RentalBadges.jsx'
import { formatLKR } from '../../utils/orderUtils.js'

/**
 * Read-only platform-wide rental oversight. The actionable approval desk
 * remains with suppliers (M05 module) — administrators can monitor here and
 * jump into the rentals module for the full workflow.
 */
function AdminRentalsPanel({ rentals }) {
  const sorted = useMemo(
    () => [...rentals].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [rentals]
  )

  const totalDeposits = sorted.reduce((sum, r) => sum + r.depositAmount, 0)
  const heldDeposits = sorted
    .filter((r) => r.depositStatus === 'Held')
    .reduce((sum, r) => sum + r.depositAmount, 0)

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs">
        <div>
          <h3 className="text-lg font-bold text-slate-900">
            Rental Requests Overview
          </h3>
          <p className="text-xs text-slate-500">
            {sorted.length} rental request(s) across all suppliers ·{' '}
            {formatLKR(heldDeposits)} of {formatLKR(totalDeposits)} deposits
            currently held
          </p>
        </div>
        <Button to="/rentals" variant="secondary" size="sm">
          <ExternalLink className="w-3.5 h-3.5" />
          <span>Open Rentals Module</span>
        </Button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-x-auto">
        <table className="w-full text-xs min-w-[760px]">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200/80 text-left text-[10px] font-bold uppercase tracking-wider text-slate-500">
              <th className="px-4 py-3">Request</th>
              <th className="px-4 py-3">Product / Supplier</th>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Period</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Value</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {sorted.map((rental) => (
              <tr key={rental.id} className="hover:bg-slate-50/60">
                <td className="px-4 py-3 font-mono font-semibold text-slate-600 align-top">
                  {rental.id}
                  <span className="block text-[10px] font-sans text-slate-400 mt-0.5">
                    {rental.createdAt}
                  </span>
                </td>
                <td className="px-4 py-3 align-top">
                  <p className="font-semibold text-slate-800 leading-snug max-w-56">
                    {rental.productName}
                  </p>
                  <p className="text-slate-500 inline-flex items-center gap-1 mt-0.5">
                    <Store className="w-3 h-3" />
                    {rental.supplierName}
                  </p>
                </td>
                <td className="px-4 py-3 align-top text-slate-700">
                  {rental.customerName}
                  <span className="block text-slate-400">{rental.eventType}</span>
                </td>
                <td className="px-4 py-3 align-top text-slate-600">
                  {rental.startDate} → {rental.endDate}
                  <span className="block text-slate-400">
                    {rental.days} day(s) · {rental.quantity} unit(s)
                  </span>
                </td>
                <td className="px-4 py-3 align-top">
                  <div className="flex flex-col items-start gap-1">
                    <RequestStatusBadge status={rental.requestStatus} />
                    {rental.requestStatus === 'Approved' && (
                      <LifecycleStatusBadge status={rental.lifecycleStatus} />
                    )}
                    <DepositStatusBadge status={rental.depositStatus} />
                  </div>
                </td>
                <td className="px-4 py-3 align-top text-right">
                  <span className="font-bold text-slate-900 block">
                    {formatLKR(rental.rentalSubtotal)}
                  </span>
                  <span className="text-[10px] text-slate-500">
                    Deposit {formatLKR(rental.depositAmount)}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default AdminRentalsPanel
