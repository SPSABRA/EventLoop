import { CheckCircle2, XCircle } from 'lucide-react'
import {
  ORDER_STATUS,
  ORDER_STATUS_FLOW,
  formatDisplayDate,
} from '../../utils/orderUtils.js'

/**
 * Horizontal fulfillment stepper + vertical activity log for an order.
 * Cancelled orders show a rose notice instead of the stepper.
 */
function OrderTimeline({ order }) {
  const isCancelled = order.orderStatus === ORDER_STATUS.CANCELLED
  const activeIdx = ORDER_STATUS_FLOW.indexOf(order.orderStatus)

  return (
    <div className="space-y-4">
      {isCancelled ? (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-2.5">
          <XCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <div className="text-xs text-rose-900 space-y-0.5">
            <p className="font-bold">Order Cancelled</p>
            {order.cancelReason && <p>{order.cancelReason}</p>}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {ORDER_STATUS_FLOW.map((step, idx) => {
            const done = idx <= activeIdx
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
                <span className="truncate">{step}</span>
              </div>
            )
          })}
        </div>
      )}

      <ol className="space-y-2.5">
        {[...order.timeline].reverse().map((entry, idx) => (
          <li
            key={`${entry.status}-${entry.date}-${idx}`}
            className="flex items-start gap-2.5 text-xs"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 mt-1.5 shrink-0" />
            <div>
              <p className="font-semibold text-slate-800">
                {entry.status}
                <span className="ml-2 font-normal text-slate-400">
                  {formatDisplayDate(entry.date)}
                </span>
              </p>
              {entry.note && (
                <p className="text-slate-600 leading-relaxed">{entry.note}</p>
              )}
            </div>
          </li>
        ))}
      </ol>
    </div>
  )
}

export default OrderTimeline
