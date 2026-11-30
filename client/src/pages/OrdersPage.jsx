import { useEffect, useMemo, useState } from 'react'
import {
  CheckCircle2,
  Clock,
  Package,
  RotateCcw,
  Search,
  ShoppingBag,
  XCircle,
} from 'lucide-react'
import PageContainer from '../components/ui/PageContainer.jsx'
import SectionHeading from '../components/ui/SectionHeading.jsx'
import Button from '../components/ui/Button.jsx'
import Input from '../components/ui/Input.jsx'
import Badge from '../components/ui/Badge.jsx'
import StatCard from '../components/ui/StatCard.jsx'
import EmptyState from '../components/ui/EmptyState.jsx'
import OrderCard from '../components/orders/OrderCard.jsx'
import {
  getCurrentCustomer,
  IDENTITY_CHANGED_EVENT,
} from '../services/accountService.js'
import {
  getOrdersForCustomer,
  cancelOrder,
  reorderItems,
} from '../services/orderService.js'
import {
  ORDER_STATUS,
  countOrdersByStatus,
  filterOrdersByQuery,
  formatLKR,
} from '../utils/orderUtils.js'

const STATUS_PILL_STYLES = {
  All: 'bg-slate-900 text-white border-transparent',
  [ORDER_STATUS.CONFIRMED]: 'bg-indigo-600 text-white border-transparent',
  [ORDER_STATUS.PROCESSING]: 'bg-violet-600 text-white border-transparent',
  [ORDER_STATUS.SHIPPED]: 'bg-amber-500 text-white border-transparent',
  [ORDER_STATUS.DELIVERED]: 'bg-emerald-600 text-white border-transparent',
  [ORDER_STATUS.CANCELLED]: 'bg-rose-600 text-white border-transparent',
}

const STATUS_PILL_IDLE =
  'bg-white text-slate-600 border-slate-200 hover:border-slate-300 hover:text-slate-900'

const STATUS_PILL_DOTS = {
  All: 'bg-slate-400',
  [ORDER_STATUS.CONFIRMED]: 'bg-indigo-300',
  [ORDER_STATUS.PROCESSING]: 'bg-violet-300',
  [ORDER_STATUS.SHIPPED]: 'bg-amber-300',
  [ORDER_STATUS.DELIVERED]: 'bg-emerald-300',
  [ORDER_STATUS.CANCELLED]: 'bg-rose-300',
}

function OrdersPage() {
  const [customer, setCustomer] = useState(() => getCurrentCustomer())
  const [statusFilter, setStatusFilter] = useState('All')
  const [query, setQuery] = useState('')
  const [expandedOrderId, setExpandedOrderId] = useState(null)
  const [actionError, setActionError] = useState('')
  const [, setRefreshTick] = useState(0)

  useEffect(() => {
    const handler = () => setCustomer(getCurrentCustomer())
    window.addEventListener(IDENTITY_CHANGED_EVENT, handler)
    return () => window.removeEventListener(IDENTITY_CHANGED_EVENT, handler)
  }, [])

  // Read-through data load (cheap localStorage lookup, always fresh after
  // actions because `refresh()` re-renders the page).
  const orders = useMemo(
    () => (customer ? getOrdersForCustomer(customer.id) : []),
    [customer]
  )

  const statusCounts = useMemo(() => countOrdersByStatus(orders), [orders])

  const filtered = useMemo(() => {
    const byStatus =
      statusFilter === 'All'
        ? orders
        : orders.filter((o) => o.orderStatus === statusFilter)
    return filterOrdersByQuery(byStatus, query)
  }, [orders, statusFilter, query])

  const lifetimeValue = orders
    .filter((o) => o.orderStatus !== ORDER_STATUS.CANCELLED)
    .reduce((sum, o) => sum + o.orderTotal, 0)
  const activeCount =
    statusCounts[ORDER_STATUS.CONFIRMED] +
    statusCounts[ORDER_STATUS.PROCESSING] +
    statusCounts[ORDER_STATUS.SHIPPED]
  const deliveredCount = statusCounts[ORDER_STATUS.DELIVERED]
  const cancelledCount = statusCounts[ORDER_STATUS.CANCELLED]

  const refresh = () => setRefreshTick((t) => t + 1)

  const handleCancel = (orderId, reason) => {
    const res = cancelOrder(orderId, reason || 'Cancelled by customer.')
    setActionError(res.ok ? '' : res.error)
    refresh()
    return res
  }

  const handleReorder = (orderId) => {
    const res = reorderItems(orderId)
    setActionError(
      res.ok
        ? res.failures?.length
          ? `Re-added with exceptions: ${res.failures.join(' | ')}`
          : ''
        : res.error
    )
    return res
  }

  const pills = ['All', ...Object.values(ORDER_STATUS)]

  // Signed-out state: no identity until M09 authentication lands.
  if (!customer) {
    return (
      <section className="py-10 sm:py-14">
        <PageContainer className="space-y-8">
          <SectionHeading
            eyebrow="Order History"
            title="My Orders"
            description="Every purchase and rental order you have placed on EventLoop, with live fulfillment progress, totals, and reorder shortcuts."
          />
          <EmptyState
            icon={Package}
            title="No account session"
            description="Sign in to view your order history."
          />
        </PageContainer>
      </section>
    )
  }

  return (
    <section className="py-10 sm:py-14">
      <PageContainer className="space-y-8">
        <SectionHeading
          eyebrow="Order History"
          title="My Orders"
          description="Every purchase and rental order you have placed on EventLoop, with live fulfillment progress, totals, and reorder shortcuts."
        />

        {/* Stats at a glance */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            label="Total Orders"
            value={orders.length}
            sub="Purchases and rentals combined"
            icon={Package}
            tone="indigo"
          />
          <StatCard
            label="Active"
            value={activeCount}
            sub="Confirmed, processing or shipped"
            icon={Clock}
            tone="violet"
          />
          <StatCard
            label="Delivered"
            value={deliveredCount}
            sub="Completed orders"
            icon={CheckCircle2}
            tone="emerald"
          />
          <StatCard
            label="Lifetime Value"
            value={formatLKR(lifetimeValue)}
            sub={`Excludes ${cancelledCount} cancelled order${cancelledCount === 1 ? '' : 's'}`}
            icon={ShoppingBag}
            tone="amber"
          />
        </div>

        {/* Filters */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-4">
          <div className="grid grid-cols-1 gap-4 items-end">
            <Input
              id="orders-search"
              label="Search Orders"
              placeholder="Order ID, product, or supplier…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>

          {/* Visual status pills with counts */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            {pills.map((status) => {
              const isActive = statusFilter === status
              const count =
                status === 'All' ? orders.length : statusCounts[status] || 0
              return (
                <button
                  key={status}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => setStatusFilter(status)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-[11px] font-bold transition-colors cursor-pointer shadow-2xs ${
                    isActive ? STATUS_PILL_STYLES[status] || STATUS_PILL_STYLES.All : STATUS_PILL_IDLE
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      isActive ? 'bg-white/80' : STATUS_PILL_DOTS[status] || 'bg-slate-300'
                    }`}
                    aria-hidden="true"
                  />
                  {status}
                  <span
                    className={`ml-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                      isActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              )
            })}
            {(statusFilter !== 'All' || query) && (
              <Button
                variant="subtle"
                size="sm"
                onClick={() => {
                  setStatusFilter('All')
                  setQuery('')
                }}
              >
                <XCircle className="w-3.5 h-3.5" />
                <span>Clear</span>
              </Button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="indigo" size="md">
              {orders.length} total order{orders.length !== 1 ? 's' : ''}
            </Badge>
            <Badge variant="emerald" size="md">
              Lifetime value {formatLKR(lifetimeValue)}
            </Badge>
            {query && (
              <Badge variant="amber" size="md">
                {filtered.length} matching "{query}"
              </Badge>
            )}
          </div>
        </div>

        {actionError && (
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-900 font-medium flex items-center gap-2">
            <Search className="w-3.5 h-3.5" />
            {actionError}
          </div>
        )}

        {/* Order list */}
        {filtered.length === 0 ? (
          orders.length === 0 ? (
            <EmptyState
              icon={Package}
              title="No orders yet"
              description="When you place your first purchase or rental order, it will show up here with full status tracking."
              action={
                <Button to="/marketplace" variant="primary" size="md">
                  <ShoppingBag className="w-4 h-4" />
                  <span>Browse Marketplace</span>
                </Button>
              }
            />
          ) : (
            <EmptyState
              icon={Search}
              title="No orders match your filters"
              description="Try a different status filter or clear the search box to see all of your orders."
              action={
                <Button
                  variant="secondary"
                  size="md"
                  onClick={() => {
                    setStatusFilter('All')
                    setQuery('')
                  }}
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Clear Filters</span>
                </Button>
              }
            />
          )
        ) : (
          <div className="space-y-4">
            {filtered.map((order) => (
              <OrderCard
                key={order.id}
                order={order}
                expanded={expandedOrderId === order.id}
                onToggle={() =>
                  setExpandedOrderId((prev) => (prev === order.id ? null : order.id))
                }
                onCancel={handleCancel}
                onReorder={handleReorder}
                actionError={expandedOrderId === order.id ? actionError : ''}
              />
            ))}
          </div>
        )}
      </PageContainer>
    </section>
  )
}

export default OrdersPage
