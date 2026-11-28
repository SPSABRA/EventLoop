import { ShieldCheck, Truck } from 'lucide-react'
import { formatLKR } from '../../utils/orderUtils.js'

/**
 * Totals card shared by the cart page (estimated fee) and the checkout
 * page (exact fee). Deposits are listed separately because they are
 * refunded through the M05 rental module after equipment return.
 */
function CartSummaryCard({
  totals,
  feeNote,
  footer,
  children,
  freeDeliveryHint,
  deliveryProgress,
}) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-4">
      <h3 className="text-base font-bold text-slate-900">Order Summary</h3>

      <div className="space-y-2 text-sm">
        <div className="flex items-center justify-between text-slate-600">
          <span>
            Items subtotal
            <span className="block text-[11px] text-slate-400">
              {totals.purchaseCount} purchase · {totals.rentalCount} rental
            </span>
          </span>
          <span className="font-semibold text-slate-900">
            {formatLKR(totals.itemsSubtotal)}
          </span>
        </div>

        <div className="flex items-center justify-between text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            Refundable deposits
          </span>
          <span className="font-semibold text-slate-900">
            {formatLKR(totals.depositTotal)}
          </span>
        </div>

        <div className="flex items-center justify-between text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <Truck className="w-3.5 h-3.5 text-indigo-600" />
            Delivery fee
          </span>
          <span className="font-semibold text-slate-900">
            {totals.deliveryFee === 0 ? 'Free' : formatLKR(totals.deliveryFee)}
          </span>
        </div>
        {feeNote && (
          <p className="text-[11px] text-slate-400 leading-relaxed">
            {feeNote}
          </p>
        )}
      </div>

      <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
        <span className="text-sm font-bold text-slate-900">Total</span>
        <span className="text-lg font-bold text-indigo-600">
          {formatLKR(totals.orderTotal)}
        </span>
      </div>

      {deliveryProgress && deliveryProgress}

      {freeDeliveryHint && totals.deliveryFee > 0 && (
        <p className="text-[11px] text-indigo-700 bg-indigo-50/70 border border-indigo-100 rounded-xl px-3 py-2 leading-relaxed">
          {freeDeliveryHint}
        </p>
      )}

      {children}

      {footer && (
        <p className="text-[11px] text-slate-400 leading-relaxed text-center">
          {footer}
        </p>
      )}
    </div>
  )
}

export default CartSummaryCard
