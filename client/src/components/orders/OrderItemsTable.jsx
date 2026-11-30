import { Calendar, Store, Clock, ShieldCheck, Banknote } from 'lucide-react'
import Badge from '../ui/Badge.jsx'
import {
  ORDER_ITEM_MODES,
  formatLKR,
} from '../../utils/orderUtils.js'

/**
 * Shared line-item list used by the cart, checkout summary, order
 * confirmation, order history, supplier orders, and admin orders views.
 */
function OrderItemsTable({ items = [], showImages = true, showDeposits = true }) {
  return (
    <ul className="divide-y divide-slate-100">
      {items.map((item) => {
        const isRental = item.mode === ORDER_ITEM_MODES.RENTAL
        return (
          <li
            key={item.lineId || `${item.productId}-${item.mode}-${item.startDate || 'na'}`}
            className="py-3.5 first:pt-0 last:pb-0 flex items-start gap-3.5"
          >
            {showImages && (
              <div className="w-16 h-14 sm:w-20 sm:h-16 rounded-xl overflow-hidden bg-slate-100 border border-slate-200/70 shrink-0">
                <img
                  src={item.image}
                  alt={item.productName}
                  loading="lazy"
                  className="w-full h-full object-cover object-center"
                />
              </div>
            )}

            <div className="flex-1 min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={isRental ? 'violet' : 'indigo'} size="sm">
                  {isRental ? 'Rental' : 'Purchase'}
                </Badge>
                <span className="text-[11px] text-slate-400 font-medium truncate">
                  {item.condition}
                </span>
              </div>

              <p className="text-sm font-semibold text-slate-900 leading-snug">
                {item.productName}
              </p>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-600">
                <span className="inline-flex items-center gap-1">
                  <Store className="w-3 h-3 text-indigo-500" />
                  {item.supplierName}
                </span>
                <span>Qty: {item.quantity}</span>
                {isRental ? (
                  <>
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3 h-3 text-indigo-500" />
                      {item.startDate} → {item.endDate} ({item.days} day
                      {item.days > 1 ? 's' : ''})
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3 h-3 text-indigo-500" />
                      {formatLKR(item.dailyRate)}/day
                    </span>
                    {showDeposits && (
                      <span className="inline-flex items-center gap-1 text-emerald-700">
                        <ShieldCheck className="w-3 h-3" />
                        Deposit: {formatLKR(item.depositAmount)} (refundable)
                      </span>
                    )}
                    {item.rentalRequestId && (
                      <Badge variant="slate" size="sm">
                        {item.rentalRequestId}
                      </Badge>
                    )}
                  </>
                ) : (
                  <span className="inline-flex items-center gap-1">
                    <Banknote className="w-3 h-3 text-indigo-500" />
                    {formatLKR(item.unitPrice)} each
                  </span>
                )}
              </div>
            </div>

            <div className="text-right shrink-0">
              <span className="block text-[10px] uppercase tracking-wider text-slate-400 font-medium">
                {isRental ? 'Rental fee' : 'Line total'}
              </span>
              <span className="text-sm font-bold text-slate-900">
                {formatLKR(item.lineTotal)}
              </span>
            </div>
          </li>
        )
      })}
    </ul>
  )
}

export default OrderItemsTable
