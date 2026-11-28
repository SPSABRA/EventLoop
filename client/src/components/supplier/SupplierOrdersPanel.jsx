import { useMemo, useState } from 'react'
import {
  AlertTriangle,
  ArrowRight,
  Package,
  Truck,
  XCircle,
} from 'lucide-react'
import Button from '../ui/Button.jsx'
import Input from '../ui/Input.jsx'
import Select from '../ui/Select.jsx'
import Badge from '../ui/Badge.jsx'
import { OrderStatusBadge } from '../orders/OrderBadges.jsx'
import OrderItemsTable from '../orders/OrderItemsTable.jsx'
import {
  ORDER_STATUS,
  canCancelOrder,
  formatDisplayDate,
  formatLKR,
  getNextOrderStatus,
} from '../../utils/orderUtils.js'

const STATUS_FILTERS = [
  'All',
  ORDER_STATUS.CONFIRMED,
  ORDER_STATUS.PROCESSING,
  ORDER_STATUS.SHIPPED,
  ORDER_STATUS.DELIVERED,
  ORDER_STATUS.CANCELLED,
]

/**
 * Supplier-facing view of customer orders. Each card shows only the items
 * belonging to the signed-in supplier plus fulfillment actions.
 */
function SupplierOrdersPanel({ supplier, orders, onAdvance, onCancel }) {
  const [statusFilter, setStatusFilter] = useState('All')
  const [actionError, setActionError] = useState('')
  const [cancellingId, setCancellingId] = useState(null)
  const [cancelReason, setCancelReason] = useState('')

  const filtered = useMemo(
    () =>
      statusFilter === 'All'
        ? orders
        : orders.filter((o) => o.orderStatus === statusFilter),
    [orders, statusFilter]
  )

  const runAction = (fn) => {
    const res = fn()
    setActionError(res && !res.ok ? res.error : '')
    return res
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4 bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs">
        <div>
          <h3 className="text-lg font-bold text-slate-900">
            Customer Orders for {supplier.name}
          </h3>
          <p className="text-xs text-slate-500">
            Advance fulfillment once items are prepared, dispatched, or handed
            over. Actions append to the customer's order timeline.
          </p>
        </div>
        <div className="w-full sm:w-56">
          <Select
            id="supplier-orders-filter"
            label="Filter Orders"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            options={STATUS_FILTERS}
          />
        </div>
      </div>

      {actionError && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-900 flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <span className="font-medium">{actionError}</span>
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/90 p-10 text-center space-y-2">
          <Package className="w-8 h-8 text-slate-300 mx-auto" />
          <p className="text-sm font-semibold text-slate-700">
            No orders match this filter
          </p>
          <p className="text-xs text-slate-500">
            New orders containing your listings will appear here automatically.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((order) => {
            const myItems = order.items.filter(
              (i) => i.supplierId === supplier.id || i.supplierName === supplier.name
            )
            const mySubtotal = myItems.reduce((sum, i) => sum + i.lineTotal, 0)
            const myDeposits = myItems.reduce((sum, i) => sum + (i.depositAmount || 0), 0)
            const next = getNextOrderStatus(order.orderStatus)
            const canCancel = canCancelOrder(order.orderStatus)

            return (
              <article
                key={order.id}
                className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-mono font-semibold text-slate-500">
                        {order.id}
                      </span>
                      <OrderStatusBadge status={order.orderStatus} />
                      <Badge variant="slate" size="sm">
                        {order.eventType}
                      </Badge>
                    </div>
                    <p className="text-sm font-bold text-slate-900">
                      {order.customerName}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Placed {formatDisplayDate(order.placedAt)} ·{' '}
                      {order.fulfillmentType} · {order.paymentMethod} (
                      {order.paymentStatus})
                    </p>
                  </div>

                  <div className="text-left sm:text-right text-xs space-y-0.5">
                    <span className="text-slate-500 block">
                      Your items: {formatLKR(mySubtotal)}
                    </span>
                    {myDeposits > 0 && (
                      <span className="block text-emerald-700 font-semibold">
                        Deposits to hold: {formatLKR(myDeposits)}
                      </span>
                    )}
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200/70 p-4">
                  <OrderItemsTable items={myItems} showImages={false} />
                </div>

                {(next || canCancel) && (
                  <div className="pt-3 border-t border-slate-100 space-y-3">
                    {cancellingId === order.id ? (
                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                        <div className="sm:col-span-7">
                          <Input
                            id={`supplier-cancel-${order.id}`}
                            label="Cancellation reason (shared with the customer)"
                            placeholder="e.g., Item damaged before dispatch…"
                            value={cancelReason}
                            onChange={(e) => setCancelReason(e.target.value)}
                          />
                        </div>
                        <div className="sm:col-span-5 flex items-center gap-2">
                          <Button
                            variant="primary"
                            size="md"
                            onClick={() => {
                              const res = runAction(() =>
                                onCancel(order.id, cancelReason, supplier.name)
                              )
                              if (res?.ok) {
                                setCancellingId(null)
                                setCancelReason('')
                              }
                            }}
                          >
                            <XCircle className="w-4 h-4" />
                            <span>Confirm Cancellation</span>
                          </Button>
                          <Button
                            variant="secondary"
                            size="md"
                            onClick={() => setCancellingId(null)}
                          >
                            Keep Order
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <span className="text-xs text-slate-500">
                          {next
                            ? `Next step: ${next}${
                                next === ORDER_STATUS.SHIPPED ? ' — dispatch or ready for pickup' : ''
                              }`
                            : 'Fulfillment complete.'}
                        </span>
                        <div className="flex items-center gap-2">
                          {canCancel && (
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => setCancellingId(order.id)}
                            >
                              <XCircle className="w-3.5 h-3.5 text-rose-600" />
                              <span>Cancel Order</span>
                            </Button>
                          )}
                          {next && (
                            <Button
                              variant="primary"
                              size="sm"
                              onClick={() =>
                                runAction(() => onAdvance(order.id, supplier.name))
                              }
                            >
                              {next === ORDER_STATUS.SHIPPED ? (
                                <Truck className="w-3.5 h-3.5" />
                              ) : (
                                <ArrowRight className="w-3.5 h-3.5" />
                              )}
                              <span>Mark {next}</span>
                            </Button>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default SupplierOrdersPanel
