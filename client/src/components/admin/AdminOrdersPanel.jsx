import { useMemo, useState } from 'react'
import { AlertTriangle, ChevronDown, ChevronUp, Package, XCircle } from 'lucide-react'
import Button from '../ui/Button.jsx'
import Input from '../ui/Input.jsx'
import Select from '../ui/Select.jsx'
import { OrderStatusBadge } from '../orders/OrderBadges.jsx'
import OrderItemsTable from '../orders/OrderItemsTable.jsx'
import {
  ORDER_STATUS,
  canCancelOrder,
  formatDisplayDate,
  formatLKR,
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
 * Read-mostly platform order oversight with an emergency cancel override.
 */
function AdminOrdersPanel({ orders, onCancel }) {
  const [statusFilter, setStatusFilter] = useState('All')
  const [query, setQuery] = useState('')
  const [expandedId, setExpandedId] = useState(null)
  const [actionError, setActionError] = useState('')

  const filtered = useMemo(() => {
    const byStatus =
      statusFilter === 'All'
        ? orders
        : orders.filter((o) => o.orderStatus === statusFilter)
    const q = query.trim().toLowerCase()
    if (!q) return byStatus
    return byStatus.filter((o) =>
      `${o.id} ${o.customerName} ${o.customerEmail}`
        .toLowerCase()
        .includes(q)
    )
  }, [orders, statusFilter, query])

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4 bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs">
        <div>
          <h3 className="text-lg font-bold text-slate-900">
            All Platform Orders
          </h3>
          <p className="text-xs text-slate-500">
            {orders.length} order(s) across all customers. Expand a row for the
            full item breakdown.
          </p>
        </div>
        <div className="flex flex-wrap items-end gap-3 w-full sm:w-auto">
          <div className="w-full sm:w-48">
            <Select
              id="admin-orders-status"
              label="Status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              options={STATUS_FILTERS}
            />
          </div>
          <div className="w-full sm:w-56">
            <Input
              id="admin-orders-search"
              label="Search"
              placeholder="Order ID or customer…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
        </div>
      </div>

      {actionError && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-900 font-medium flex items-center gap-2">
          <AlertTriangle className="w-3.5 h-3.5" />
          {actionError}
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/90 p-10 text-center space-y-2">
          <Package className="w-8 h-8 text-slate-300 mx-auto" />
          <p className="text-sm font-semibold text-slate-700">
            No orders match your filters
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((order) => {
            const expanded = expandedId === order.id
            return (
              <article
                key={order.id}
                className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setExpandedId(expanded ? null : order.id)}
                  aria-expanded={expanded}
                  className="w-full text-left p-4 sm:p-5 flex items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors cursor-pointer"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-mono font-semibold text-slate-500">
                        {order.id}
                      </span>
                      <OrderStatusBadge status={order.orderStatus} />
                    </div>
                    <p className="text-sm font-semibold text-slate-900 truncate">
                      {order.customerName} · {order.items.length} item(s)
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {formatDisplayDate(order.placedAt)} · {order.paymentMethod} (
                      {order.paymentStatus})
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-sm font-bold text-slate-900 hidden sm:block">
                      {formatLKR(order.orderTotal)}
                    </span>
                    {expanded ? (
                      <ChevronUp className="w-4 h-4 text-slate-400" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-slate-400" />
                    )}
                  </div>
                </button>

                {expanded && (
                  <div className="border-t border-slate-100 p-4 sm:p-5 space-y-4">
                    <div className="rounded-xl border border-slate-200/70 p-4">
                      <OrderItemsTable items={order.items} showImages={false} />
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                      <div className="text-slate-600 space-y-0.5">
                        <p>
                          <span className="font-semibold text-slate-800">
                            Contact:
                          </span>{' '}
                          {order.customerEmail} · {order.customerPhone}
                        </p>
                        <p>
                          <span className="font-semibold text-slate-800">
                            {order.fulfillmentType}:
                          </span>{' '}
                          {order.fulfillmentType === 'Delivery'
                            ? `${order.deliveryAddress?.addressLine}, ${order.deliveryAddress?.city}`
                            : order.pickupNote}
                        </p>
                      </div>
                      {canCancelOrder(order.orderStatus, { isAdmin: true }) && (
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => {
                            const res = onCancel(
                              order.id,
                              `Cancelled by platform administrator: ${formatDisplayDate(
                                new Date().toISOString().slice(0, 10)
                              )}.`
                            )
                            setActionError(res.ok ? '' : res.error)
                          }}
                        >
                          <XCircle className="w-3.5 h-3.5 text-rose-600" />
                          <span>Force Cancel</span>
                        </Button>
                      )}
                    </div>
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

export default AdminOrdersPanel
