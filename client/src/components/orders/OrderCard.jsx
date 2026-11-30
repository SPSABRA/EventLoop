import { useState } from 'react'
import {
  ChevronDown,
  ChevronUp,
  MapPin,
  Store,
  XCircle,
  RotateCcw,
  Printer,
  AlertTriangle,
} from 'lucide-react'
import Button from '../ui/Button.jsx'
import Input from '../ui/Input.jsx'
import Badge from '../ui/Badge.jsx'
import {
  OrderStatusBadge,
  PaymentMethodBadge,
  FulfillmentBadge,
} from './OrderBadges.jsx'
import OrderItemsTable from './OrderItemsTable.jsx'
import OrderTimeline from './OrderTimeline.jsx'
import {
  FULFILLMENT_TYPES,
  canCancelOrder,
  formatDisplayDate,
  formatLKR,
} from '../../utils/orderUtils.js'

/**
 * Expandable order card used by customer order history and the account
 * overview. Fulfilment actions are passed in by the parent page so state
 * refreshes stay in one place.
 */
function OrderCard({
  order,
  expanded = false,
  onToggle,
  onCancel,
  onReorder,
  actionError,
  showActions = true,
}) {
  const [cancelling, setCancelling] = useState(false)
  const [cancelReason, setCancelReason] = useState('')

  const isDelivery = order.fulfillmentType === FULFILLMENT_TYPES.DELIVERY
  const canCancel = canCancelOrder(order.orderStatus)

  const handleCancelConfirm = () => {
    const res = onCancel?.(order.id, cancelReason)
    if (res?.ok) {
      setCancelling(false)
      setCancelReason('')
    }
  }

  return (
    <article className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
      {/* Summary Header */}
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={expanded}
        className="w-full text-left p-4 sm:p-5 flex items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-inset"
      >
        <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-mono font-semibold text-slate-500">
              {order.id}
            </span>
            <OrderStatusBadge status={order.orderStatus} />
            <FulfillmentBadge type={order.fulfillmentType} />
          </div>
          <p className="text-sm font-semibold text-slate-900 truncate">
            {order.items.length} item{order.items.length > 1 ? 's' : ''} ·{' '}
            {order.eventType}
          </p>
          <p className="text-[11px] text-slate-500">
            Placed {formatDisplayDate(order.placedAt)} · {order.items
              .slice(0, 2)
              .map((i) => i.productName.split('(')[0].trim())
              .join(', ')}
            {order.items.length > 2 && ` +${order.items.length - 2} more`}
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="text-right hidden xs:block sm:block">
            <span className="block text-[10px] uppercase tracking-wider text-slate-400 font-medium">
              Order Total
            </span>
            <span className="text-sm font-bold text-slate-900">
              {formatLKR(order.orderTotal)}
            </span>
          </div>
          {expanded ? (
            <ChevronUp className="w-4 h-4 text-slate-400" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-400" />
          )}
        </div>
      </button>

      {/* Expanded Details */}
      {expanded && (
        <div className="border-t border-slate-100 p-4 sm:p-5 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-3.5 space-y-1.5">
              <p className="font-bold text-slate-800 flex items-center gap-1.5">
                {isDelivery ? (
                  <MapPin className="w-3.5 h-3.5 text-indigo-600" />
                ) : (
                  <Store className="w-3.5 h-3.5 text-indigo-600" />
                )}
                {order.fulfillmentType}
              </p>
              {isDelivery ? (
                <p className="text-slate-600 leading-relaxed">
                  {order.deliveryAddress?.addressLine}
                  <br />
                  {order.deliveryAddress?.city}, {order.deliveryAddress?.district}{' '}
                  {order.deliveryAddress?.postalCode}
                </p>
              ) : (
                <p className="text-slate-600 leading-relaxed">
                  {order.pickupNote ||
                    'Coordinate pickup with your supplier(s) after confirmation.'}
                </p>
              )}
            </div>

            <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-3.5 space-y-1.5">
              <p className="font-bold text-slate-800">Payment</p>
              <div className="flex flex-wrap items-center gap-2">
                <PaymentMethodBadge
                  method={order.paymentMethod}
                  status={order.paymentStatus}
                />
                {order.estimatedDelivery && (
                  <Badge variant="slate" size="sm">
                    Est. {formatDisplayDate(order.estimatedDelivery)}
                  </Badge>
                )}
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200/70 p-4">
            <OrderItemsTable items={order.items} />
            <div className="mt-4 pt-3 border-t border-slate-100 space-y-1 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Items subtotal</span>
                <span>{formatLKR(order.itemsSubtotal)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Refundable rental deposits</span>
                <span>{formatLKR(order.depositTotal)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>
                  {isDelivery ? 'Delivery fee' : 'Pickup'}
                </span>
                <span>{order.deliveryFee === 0 ? 'Free' : formatLKR(order.deliveryFee)}</span>
              </div>
              <div className="flex justify-between pt-1.5 text-sm font-bold text-slate-900">
                <span>Order total</span>
                <span>{formatLKR(order.orderTotal)}</span>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200/70 p-4">
            <p className="text-xs font-bold text-slate-800 mb-3">
              Order Progress
            </p>
            <OrderTimeline order={order} />
          </div>

          {order.notes && (
            <p className="text-xs text-slate-600 bg-slate-50 rounded-xl px-3.5 py-2.5 border border-slate-200/70">
              <span className="font-semibold text-slate-700">Your note:</span>{' '}
              {order.notes}
            </p>
          )}

          {actionError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-900 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span className="font-medium">{actionError}</span>
            </div>
          )}

          {showActions && (
            <div className="pt-1 flex flex-wrap items-center gap-2.5">
              {cancelling ? (
                <div className="w-full grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                  <div className="sm:col-span-6">
                    <Input
                      id={`cancel-reason-${order.id}`}
                      label="Cancellation reason"
                      placeholder="Tell us why you are cancelling…"
                      value={cancelReason}
                      onChange={(e) => setCancelReason(e.target.value)}
                    />
                  </div>
                  <div className="sm:col-span-6 flex items-center gap-2">
                    <Button
                      variant="primary"
                      size="md"
                      onClick={handleCancelConfirm}
                    >
                      <XCircle className="w-4 h-4" />
                      <span>Confirm Cancellation</span>
                    </Button>
                    <Button
                      variant="secondary"
                      size="md"
                      onClick={() => {
                        setCancelling(false)
                        setCancelReason('')
                      }}
                    >
                      Keep Order
                    </Button>
                  </div>
                </div>
              ) : (
                <>
                  {canCancel && (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => setCancelling(true)}
                    >
                      <XCircle className="w-3.5 h-3.5 text-rose-600" />
                      <span>Cancel Order</span>
                    </Button>
                  )}
                  {order.orderStatus !== 'Cancelled' && (
                    <Button
                      variant="subtle"
                      size="sm"
                      onClick={() => onReorder?.(order.id)}
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Reorder Items</span>
                    </Button>
                  )}
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => window.print()}
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Print</span>
                  </Button>
                </>
              )}
            </div>
          )}
        </div>
      )}
    </article>
  )
}

export default OrderCard
