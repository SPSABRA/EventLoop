import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  Calendar,
  CheckCircle2,
  Clock,
  Mail,
  MapPin,
  Package,
  Phone,
  Printer,
  ShieldCheck,
  ShoppingBag,
  Store,
  Truck,
  PackageCheck,
  PartyPopper,
  Sparkles,
} from 'lucide-react'
import PageContainer from '../components/ui/PageContainer.jsx'
import Button from '../components/ui/Button.jsx'
import Badge from '../components/ui/Badge.jsx'
import EmptyState from '../components/ui/EmptyState.jsx'
import {
  OrderStatusBadge,
  PaymentMethodBadge,
  FulfillmentBadge,
} from '../components/orders/OrderBadges.jsx'
import OrderItemsTable from '../components/orders/OrderItemsTable.jsx'
import OrderTimeline from '../components/orders/OrderTimeline.jsx'
import { getOrderById } from '../services/orderService.js'
import {
  FULFILLMENT_TYPES,
  ORDER_ITEM_MODES,
  formatDisplayDate,
  formatLKR,
} from '../utils/orderUtils.js'

function OrderConfirmationPage() {
  const [searchParams] = useSearchParams()
  const orderId = searchParams.get('order')
  const [order] = useState(() => (orderId ? getOrderById(orderId) : null))

  const rentalItems = useMemo(
    () =>
      order?.items.filter((i) => i.mode === ORDER_ITEM_MODES.RENTAL) || [],
    [order]
  )

  // Items grouped per supplier for the fulfilment breakdown card.
  const supplierGroups = useMemo(() => {
    if (!order) return []
    const groups = new Map()
    for (const item of order.items) {
      const key = item.supplierName || 'EventLoop Supplier'
      if (!groups.has(key)) {
        groups.set(key, { supplierName: key, items: [], subtotal: 0 })
      }
      const group = groups.get(key)
      group.items.push(item)
      group.subtotal += item.lineTotal
    }
    return [...groups.values()]
  }, [order])

  if (!order) {
    return (
      <section className="py-12 sm:py-20">
        <PageContainer>
          <EmptyState
            icon={Package}
            title="Order not found"
            description={
              orderId
                ? `We could not find order "${orderId}". It may have been placed in a different browser session.`
                : 'No order reference was provided. Open your order history to find the order you are looking for.'
            }
            action={
              <>
                <Button to="/orders" variant="primary" size="md">
                  <Package className="w-4 h-4" />
                  <span>Open Order History</span>
                </Button>
                <Button to="/marketplace" variant="secondary" size="md">
                  <ShoppingBag className="w-4 h-4" />
                  <span>Browse Marketplace</span>
                </Button>
              </>
            }
          />
        </PageContainer>
      </section>
    )
  }

  const isDelivery = order.fulfillmentType === FULFILLMENT_TYPES.DELIVERY
  const firstName = order.customerName.split(' ')[0]

  return (
    <section className="py-10 sm:py-14">
      <PageContainer className="space-y-6">
        {/* Success hero */}
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-2xs overflow-hidden">
          <div className="bg-gradient-to-r from-indigo-600 to-violet-600 px-6 sm:px-10 py-8 sm:py-10 text-white space-y-3">
            <div className="flex items-center gap-3">
              <span className="w-12 h-12 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center">
                <CheckCircle2 className="w-7 h-7" />
              </span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-indigo-200">
                  Order Confirmed
                </p>
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
                  Thank you, {firstName}!
                </h1>
              </div>
            </div>
            <p className="text-sm text-indigo-100 leading-relaxed max-w-2xl">
              Your order <strong>{order.id}</strong> has been placed
              successfully. A confirmation email has been sent to{' '}
              {order.customerEmail}.
            </p>
          </div>

          {/* Meta grid */}
          <div className="grid grid-cols-2 lg:grid-cols-4 divide-x divide-y lg:divide-y-0 divide-slate-100 border-t border-slate-100">
            <div className="p-4 sm:p-5 space-y-1">
              <span className="block text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
                Order ID
              </span>
              <span className="text-sm font-bold text-slate-900 font-mono">
                {order.id}
              </span>
            </div>
            <div className="p-4 sm:p-5 space-y-1">
              <span className="block text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
                Placed On
              </span>
              <span className="text-sm font-bold text-slate-900">
                {formatDisplayDate(order.placedAt)}
              </span>
            </div>
            <div className="p-4 sm:p-5 space-y-1">
              <span className="block text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
                Payment
              </span>
              <span className="text-sm font-bold text-slate-900">
                {order.paymentMethod}
              </span>
              <span className="block text-[11px] text-slate-500">
                {order.paymentStatus}
              </span>
            </div>
            <div className="p-4 sm:p-5 space-y-1">
              <span className="block text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
                Order Total
              </span>
              <span className="text-sm font-bold text-indigo-600">
                {formatLKR(order.orderTotal)}
              </span>
              {order.depositTotal > 0 && (
                <span className="block text-[11px] text-emerald-700">
                  incl. {formatLKR(order.depositTotal)} refundable deposits
                </span>
              )}
            </div>
          </div>
        </div>

        {/* What happens next */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            {
              icon: CheckCircle2,
              step: 'Step 1',
              title: 'Order confirmed',
              text: 'Your payment is captured and suppliers are notified immediately.',
            },
            {
              icon: PackageCheck,
              step: 'Step 2',
              title: isDelivery ? 'Packed & dispatched' : 'Ready for collection',
              text: isDelivery
                ? 'Each supplier packs your items and hands them to the islandwide courier.'
                : 'Suppliers prepare your items and share pickup instructions by email.',
            },
            {
              icon: isDelivery ? Truck : Store,
              step: 'Step 3',
              title: isDelivery ? 'Delivered to your venue' : 'Collect & celebrate',
              text: isDelivery
                ? `Estimated arrival ${formatDisplayDate(order.estimatedDelivery)}. Track every stage in your order history.`
                : `Ready from ${formatDisplayDate(order.estimatedDelivery)}. Show your order ID at pickup.`,
            },
          ].map(({ icon: Icon, step, title, text }) => (
            <div
              key={step}
              className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-2.5"
            >
              <div className="flex items-center justify-between">
                <span className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center">
                  <Icon className="w-5 h-5" />
                </span>
                <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                  {step}
                </span>
              </div>
              <p className="text-sm font-bold text-slate-900">{title}</p>
              <p className="text-[11px] text-slate-500 leading-relaxed">{text}</p>
            </div>
          ))}
        </div>

        {/* Rental heads-up */}
        {rentalItems.length > 0 && (
          <div className="p-4 rounded-2xl bg-violet-50 border border-violet-200 flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-violet-600 shrink-0 mt-0.5" />
            <div className="text-xs text-violet-900 space-y-1 leading-relaxed">
              <p className="font-bold">
                {rentalItems.length} rental request
                {rentalItems.length > 1 ? 's' : ''} submitted for supplier
                approval
              </p>
              <p>
                Rental requests ({rentalItems.map((i) => i.rentalRequestId).filter(Boolean).join(', ')})
                start as <strong>Pending</strong> and become{' '}
                <strong>Approved</strong> once the supplier confirms
                availability. Track approvals, collection, returns, and deposit
                refunds in the Rentals module or your Account page.
              </p>
              <Button to="/rentals" variant="outlineIndigo" size="sm" className="mt-1">
                <Clock className="w-3.5 h-3.5" />
                <span>Track Rental Status</span>
              </Button>
            </div>
          </div>
        )}

        {/* Items + totals */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-bold text-slate-900">
              Order Items
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <OrderStatusBadge status={order.orderStatus} />
              <FulfillmentBadge type={order.fulfillmentType} />
              <PaymentMethodBadge
                method={order.paymentMethod}
                status={order.paymentStatus}
              />
            </div>
          </div>

          <OrderItemsTable items={order.items} />

          {/* Supplier fulfilment breakdown */}
          <div className="pt-3 border-t border-slate-100 space-y-2.5">
            <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              Fulfilled by {supplierGroups.length} supplier
              {supplierGroups.length !== 1 ? 's' : ''}
            </p>
            <div className="flex flex-wrap gap-2">
              {supplierGroups.map((group) => (
                <span
                  key={group.supplierName}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200/80 bg-slate-50 px-2.5 py-1.5"
                >
                  <span className="w-6 h-6 rounded-lg bg-indigo-600 text-white text-[9px] font-bold flex items-center justify-center">
                    {group.supplierName
                      .split(' ')
                      .slice(0, 2)
                      .map((w) => w.charAt(0))
                      .join('')}
                  </span>
                  <span className="text-[11px] font-semibold text-slate-700">
                    {group.supplierName}
                  </span>
                  <span className="text-[10px] text-slate-400">
                    {group.items.length} item{group.items.length > 1 ? 's' : ''} ·{' '}
                    {formatLKR(group.subtotal)}
                  </span>
                </span>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 space-y-1 text-xs">
            <div className="flex justify-between text-slate-600">
              <span>Items subtotal</span>
              <span>{formatLKR(order.itemsSubtotal)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Refundable rental deposits</span>
              <span>{formatLKR(order.depositTotal)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>{isDelivery ? 'Delivery fee' : 'Pickup'}</span>
              <span>
                {order.deliveryFee === 0 ? 'Free' : formatLKR(order.deliveryFee)}
              </span>
            </div>
            <div className="flex justify-between pt-1.5 text-sm font-bold text-slate-900">
              <span>Order total</span>
              <span>{formatLKR(order.orderTotal)}</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Fulfillment details */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs space-y-3">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              {isDelivery ? (
                <Truck className="w-4 h-4 text-indigo-600" />
              ) : (
                <Store className="w-4 h-4 text-indigo-600" />
              )}
              {isDelivery ? 'Delivery Details' : 'Pickup Details'}
            </h2>
            <div className="space-y-2 text-xs text-slate-600">
              <p className="flex items-start gap-2">
                <MapPin className="w-3.5 h-3.5 text-indigo-500 shrink-0 mt-0.5" />
                {isDelivery ? (
                  <span>
                    {order.deliveryAddress?.addressLine}, {order.deliveryAddress?.city}
                    , {order.deliveryAddress?.district}{' '}
                    {order.deliveryAddress?.postalCode}
                  </span>
                ) : (
                  <span>
                    {order.pickupNote ||
                      'Coordinate pickup with your supplier(s) after confirmation.'}
                  </span>
                )}
              </p>
              <p className="flex items-center gap-2">
                <Calendar className="w-3.5 h-3.5 text-indigo-500" />
                Estimated {isDelivery ? 'delivery' : 'collection'}:{' '}
                {formatDisplayDate(order.estimatedDelivery)}
              </p>
              <p className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-indigo-500" />
                {order.customerEmail}
              </p>
              <p className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 text-indigo-500" />
                {order.customerPhone}
              </p>
              {order.notes && (
                <p className="bg-slate-50 border border-slate-200/70 rounded-xl px-3 py-2 leading-relaxed">
                  <span className="font-semibold text-slate-700">
                    Your note:
                  </span>{' '}
                  {order.notes}
                </p>
              )}
            </div>
          </div>

          {/* Progress */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs space-y-4">
            <h2 className="text-base font-bold text-slate-900">
              Order Progress
            </h2>
            <OrderTimeline order={order} />
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <Button to="/orders" variant="primary" size="md">
              <Package className="w-4 h-4" />
              <span>View Order History</span>
            </Button>
            <Button to="/marketplace" variant="secondary" size="md">
              <ShoppingBag className="w-4 h-4" />
              <span>Continue Browsing</span>
            </Button>
            <Button variant="subtle" size="md" onClick={() => window.print()}>
              <Printer className="w-4 h-4" />
              <span>Print Confirmation</span>
            </Button>
          </div>
          <Badge variant="emerald" size="md">
            <CheckCircle2 className="w-3.5 h-3.5" />
            A copy has been emailed to you
          </Badge>
        </div>

        {/* Celebrate CTA banner */}
        <div className="rounded-2xl bg-gradient-to-r from-indigo-600 to-violet-600 px-6 py-5 sm:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-white">
          <div className="flex items-start gap-3">
            <PartyPopper className="w-6 h-6 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-bold">Planning your next event?</p>
              <p className="text-xs text-indigo-100 leading-relaxed mt-0.5">
                Try the Event Bundle Builder — tell us your event type, guests,
                and budget, and get a recommended essentials package with
                estimated rental savings.
              </p>
            </div>
          </div>
          <Button to="/bundle-builder" variant="secondary" size="md" className="shrink-0">
            <Sparkles className="w-4 h-4" />
            <span>Open Bundle Builder</span>
          </Button>
        </div>
      </PageContainer>
    </section>
  )
}

export default OrderConfirmationPage
