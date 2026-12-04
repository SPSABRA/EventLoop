import { useEffect, useMemo, useState } from 'react'
import {
  ArrowUpRight,
  Banknote,
  Clock,
  Crown,
  LayoutDashboard,
  Medal,
  Package,
  ShieldCheck,
  Store,
  Truck,
  Users,
} from 'lucide-react'
import PageContainer from '../components/ui/PageContainer.jsx'
import SectionHeading from '../components/ui/SectionHeading.jsx'
import Button from '../components/ui/Button.jsx'
import Badge from '../components/ui/Badge.jsx'
import StatCard from '../components/ui/StatCard.jsx'
import StarRating from '../components/ui/StarRating.jsx'
import MiniBarChart from '../components/ui/MiniBarChart.jsx'
import DonutStat from '../components/ui/DonutStat.jsx'
import TrendBadge from '../components/ui/TrendBadge.jsx'
import AdminUsersPanel from '../components/admin/AdminUsersPanel.jsx'
import AdminSuppliersPanel from '../components/admin/AdminSuppliersPanel.jsx'
import AdminOrdersPanel from '../components/admin/AdminOrdersPanel.jsx'
import AdminRentalsPanel from '../components/admin/AdminRentalsPanel.jsx'
import { OrderStatusBadge } from '../components/orders/OrderBadges.jsx'
import { getUsers, syncAdminStatusMaps } from '../services/adminService.js'
import { getOrders, cancelOrder } from '../services/orderService.js'
import { getRentalRequests } from '../services/rentalService.js'
import {
  getInventory,
  getSupplierProfiles,
  replaceSupplierProfiles,
} from '../services/supplierService.js'
import { replacePlatformAccounts } from '../services/accountService.js'
import {
  USER_ROLES,
  fetchAdminUsers,
  fetchSuppliers,
} from '../services/authService.js'
import { MARKETPLACE_CATEGORIES } from '../data/marketplaceData.js'
import {
  ORDER_STATUS,
  buildMonthlySeries,
  countOrdersByStatus,
  formatDisplayDate,
  formatLKR,
  getNameInitials,
} from '../utils/orderUtils.js'

const TABS = [
  { id: 'overview', label: 'Platform Overview', icon: LayoutDashboard },
  { id: 'users', label: 'Users', icon: Users },
  { id: 'suppliers', label: 'Suppliers', icon: Store },
  { id: 'orders', label: 'Orders', icon: Truck },
  { id: 'rentals', label: 'Rentals', icon: Clock },
]

function AdminDashboardPage() {
  const [activeTab, setActiveTab] = useState('overview')
  const [, setRefreshTick] = useState(0)

  const refresh = () => setRefreshTick((t) => t + 1)

  useEffect(() => {
    let active = true
    const syncDirectory = async () => {
      const [usersRes, suppliersRes] = await Promise.all([
        fetchAdminUsers(),
        fetchSuppliers(),
      ])
      if (!active) return

      const userStatuses = {}
      const supplierStatuses = {}

      if (usersRes.ok) {
        const customers = []
        const admins = []
        for (const u of usersRes.users) {
          userStatuses[u.id] = u.status
          if (u.role === USER_ROLES.CUSTOMER) customers.push(u)
          if (u.role === USER_ROLES.ADMIN) admins.push(u)
        }
        replacePlatformAccounts({ customers, admins })
      }

      if (suppliersRes.ok) {
        for (const s of suppliersRes.suppliers) {
          supplierStatuses[s.id] = s.status
          if (s.accountStatus) {
            userStatuses[s.id] = s.accountStatus
          }
        }
        replaceSupplierProfiles(suppliersRes.suppliers)
      }

      if (usersRes.ok || suppliersRes.ok) {
        syncAdminStatusMaps({ userStatuses, supplierStatuses })
        setRefreshTick((t) => t + 1)
      }
    }
    syncDirectory()
    return () => {
      active = false
    }
  }, [])

  // Read-through data loads (cheap localStorage lookups, always fresh after
  // actions because `refresh()` re-renders the page).
  const orders = getOrders()
  const rentals = getRentalRequests()
  const inventory = getInventory()
  const users = getUsers()
  const supplierProfiles = getSupplierProfiles()

  const stats = useMemo(() => {
    const customers = users.filter((u) => u.role === 'Customer')
    const suppliers = users.filter((u) => u.role === 'Supplier')
    const activeOrders = orders.filter((o) => o.orderStatus !== ORDER_STATUS.CANCELLED)
    const grossSales = activeOrders.reduce(
      (sum, o) => sum + o.itemsSubtotal + o.deliveryFee,
      0
    )
    const depositsHeld = rentals
      .filter((r) => r.depositStatus === 'Held')
      .reduce((sum, r) => sum + r.depositAmount, 0)

    return {
      customers: customers.length,
      suppliers: suppliers.length,
      listings: inventory.filter((p) => p.active).length,
      orders: orders.length,
      activeOrders: activeOrders.length,
      rentals: rentals.length,
      pendingRentals: rentals.filter((r) => r.requestStatus === 'Pending').length,
      grossSales,
      depositsHeld,
    }
  }, [users, orders, rentals, inventory])

  const recentOrders = useMemo(
    () => [...orders].sort((a, b) => b.placedAt.localeCompare(a.placedAt)).slice(0, 5),
    [orders]
  )

  const categoryBreakdown = useMemo(() => {
    const counts = {}
    for (const item of inventory) {
      counts[item.category] = (counts[item.category] || 0) + 1
    }
    return MARKETPLACE_CATEGORIES.map((c) => ({
      name: c.name,
      count: counts[c.name] || 0,
    }))
      .filter((c) => c.count > 0)
      .sort((a, b) => b.count - a.count)
  }, [inventory])

  const maxCategoryCount = Math.max(1, ...categoryBreakdown.map((c) => c.count))

  const statusCounts = countOrdersByStatus(orders)

  // Platform gross revenue per month (items + delivery, excl. deposits).
  // Computed directly (small localStorage-backed list) so the React
  // Compiler can optimize the component without manual memoization.
  const revenueSeries = buildMonthlySeries(
    orders.filter((o) => o.orderStatus !== ORDER_STATUS.CANCELLED),
    { months: 6, hintLabel: 'Gross revenue', valueOf: (o) => o.itemsSubtotal + o.deliveryFee }
  )

  const nowKey = revenueSeries[revenueSeries.length - 1]?.key
  const prevKey = revenueSeries[revenueSeries.length - 2]?.key
  const thisMonthCount = orders.filter((o) => String(o.placedAt || '').slice(0, 7) === nowKey).length
  const lastMonthCount = orders.filter((o) => String(o.placedAt || '').slice(0, 7) === prevKey).length
  const orderTrend =
    lastMonthCount === 0
      ? null
      : (() => {
          const pct = Math.round(((thisMonthCount - lastMonthCount) / lastMonthCount) * 100)
          if (pct === 0) return null
          return {
            direction: pct > 0 ? 'up' : 'down',
            label: `${pct > 0 ? '+' : ''}${pct}% vs last month`,
          }
        })()

  // Top suppliers by attributed revenue, enriched with profile ratings.
  const revenueBySupplier = new Map()
  for (const order of orders) {
    if (order.orderStatus === ORDER_STATUS.CANCELLED) continue
    for (const item of order.items) {
      const key = item.supplierName || 'Unknown'
      revenueBySupplier.set(key, (revenueBySupplier.get(key) || 0) + item.lineTotal)
    }
  }
  const topSuppliers = [...revenueBySupplier.entries()]
    .map(([name, revenue]) => {
      const profile = supplierProfiles.find((s) => s.name === name)
      return {
        name,
        revenue,
        rating: profile?.rating || 0,
        reviewCount: profile?.reviewCount,
        location: profile?.location || '—',
      }
    })
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 5)

  const maxSupplierRevenue = Math.max(1, ...topSuppliers.map((s) => s.revenue))

  return (
    <section className="py-10 sm:py-14">
      <PageContainer className="space-y-8">
        <SectionHeading
          eyebrow="Administrator"
          title="Platform Administration"
          description="Monitor marketplace health, manage users and suppliers, oversee every order and rental request, and keep the EventLoop platform running smoothly."
        />

        {/* Tabs */}
        <div
          role="tablist"
          aria-label="Administrator dashboard views"
          className="flex flex-wrap items-center gap-2 p-1.5 bg-white rounded-2xl border border-slate-200/90 shadow-2xs w-fit"
        >
          {TABS.map((tab) => {
            const Icon = tab.icon
            const isActive = activeTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            )
          })}
        </div>

        {/* OVERVIEW */}
        {activeTab === 'overview' && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <StatCard
                label="Customers"
                value={stats.customers}
                sub="Registered customer accounts"
                icon={Users}
                tone="indigo"
              />
              <StatCard
                label="Suppliers"
                value={stats.suppliers}
                sub="Equipment supplier partners"
                icon={Store}
                tone="violet"
              />
              <StatCard
                label="Active Listings"
                value={stats.listings}
                sub="Products live on the marketplace"
                icon={Package}
                tone="emerald"
              />
              <StatCard
                label="Total Orders"
                value={stats.orders}
                sub={`${stats.activeOrders} active (not cancelled)`}
                icon={Truck}
                tone="amber"
                trend={orderTrend && (
                  <TrendBadge direction={orderTrend.direction} label={orderTrend.label} />
                )}
              />
              <StatCard
                label="Rental Requests"
                value={stats.rentals}
                sub={`${stats.pendingRentals} awaiting supplier approval`}
                icon={Clock}
                tone="indigo"
              />
              <StatCard
                label="Gross Sales"
                value={formatLKR(stats.grossSales)}
                sub="Items + delivery fees, excl. deposits"
                icon={Banknote}
                tone="emerald"
              />
              <StatCard
                label="Deposits Held"
                value={formatLKR(stats.depositsHeld)}
                sub="Refundable security deposits"
                icon={ShieldCheck}
                tone="violet"
              />
              <StatCard
                label="Categories Covered"
                value={categoryBreakdown.length}
                sub="Marketplace taxonomy in use"
                icon={LayoutDashboard}
                tone="slate"
              />
            </div>

            {/* Revenue chart + order status donut */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      Platform Revenue
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Gross sales per month over the last 6 months (excl.
                      refundable deposits).
                    </p>
                  </div>
                  <Badge variant="emerald" size="md">
                    <Banknote className="w-3.5 h-3.5" />
                    {formatLKR(stats.grossSales)} total
                  </Badge>
                </div>
                <MiniBarChart
                  data={revenueSeries.map((m) => ({
                    label: m.label,
                    value: m.value,
                    hint: m.hint,
                  }))}
                  formatValue={(v) => formatLKR(v)}
                />
              </div>

              <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-4">
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Orders by Status
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Current distribution across the fulfilment flow.
                  </p>
                </div>
                <DonutStat
                  size="w-32 h-32 sm:w-36 sm:h-36"
                  centerValue={orders.length}
                  centerLabel="Orders"
                  segments={[
                    { label: 'Confirmed', value: statusCounts[ORDER_STATUS.CONFIRMED], color: '#4f46e5' },
                    { label: 'Processing', value: statusCounts[ORDER_STATUS.PROCESSING], color: '#7c3aed' },
                    { label: 'Shipped', value: statusCounts[ORDER_STATUS.SHIPPED], color: '#f59e0b' },
                    { label: 'Delivered', value: statusCounts[ORDER_STATUS.DELIVERED], color: '#059669' },
                    { label: 'Cancelled', value: statusCounts[ORDER_STATUS.CANCELLED], color: '#e11d48' },
                  ]}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Recent orders */}
              <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-base font-bold text-slate-900">
                    Latest Orders
                  </h3>
                  <Button variant="subtle" size="sm" onClick={() => setActiveTab('orders')}>
                    View All
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </Button>
                </div>
                {recentOrders.map((order) => (
                  <div
                    key={order.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/70 px-3.5 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900">
                        {order.id} · {order.customerName}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {formatDisplayDate(order.placedAt)} ·{' '}
                        {formatLKR(order.orderTotal)}
                      </p>
                    </div>
                    <OrderStatusBadge status={order.orderStatus} />
                  </div>
                ))}
              </div>

              {/* Top suppliers leaderboard */}
              <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      Top Suppliers
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Ranked by attributed revenue from non-cancelled orders.
                    </p>
                  </div>
                  <Badge variant="violet" size="sm">
                    <Medal className="w-3.5 h-3.5" />
                    Leaderboard
                  </Badge>
                </div>
                <ul className="space-y-3">
                  {topSuppliers.map((supplier, idx) => (
                    <li
                      key={supplier.name}
                      className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200/70 px-3.5 py-2.5"
                    >
                      <span
                        className={`w-8 h-8 rounded-xl flex items-center justify-center text-xs font-bold shrink-0 ${
                          idx === 0
                            ? 'bg-amber-50 text-amber-600 border border-amber-200'
                            : idx === 1
                              ? 'bg-slate-100 text-slate-600 border border-slate-200'
                              : idx === 2
                                ? 'bg-orange-50 text-orange-600 border border-orange-200'
                                : 'bg-slate-50 text-slate-400 border border-slate-100'
                        }`}
                        aria-label={`Rank ${idx + 1}`}
                      >
                        {idx === 0 ? (
                          <Crown className="w-4 h-4" />
                        ) : (
                          idx + 1
                        )}
                      </span>
                      <span className="w-9 h-9 rounded-xl bg-violet-600 text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                        {getNameInitials(supplier.name)}
                      </span>
                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <p className="text-xs font-bold text-slate-900 truncate">
                            {supplier.name}
                          </p>
                          <span className="text-[10px] text-slate-400">
                            {supplier.location}
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500"
                            style={{
                              width: `${(supplier.revenue / maxSupplierRevenue) * 100}%`,
                            }}
                          />
                        </div>
                      </div>
                      <div className="text-right shrink-0 space-y-0.5">
                        <p className="text-xs font-bold text-slate-900">
                          {formatLKR(supplier.revenue)}
                        </p>
                        <StarRating
                          rating={supplier.rating}
                          reviewCount={supplier.reviewCount}
                          size="w-3 h-3"
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Category distribution */}
            <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-3">
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-base font-bold text-slate-900">
                  Listings by Category
                </h3>
              </div>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5">
                {categoryBreakdown.map((cat) => (
                  <li key={cat.name} className="space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-medium text-slate-700 truncate">
                        {cat.name}
                      </span>
                      <span className="text-slate-400 shrink-0 ml-2">
                        {cat.count}
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500"
                        style={{ width: `${(cat.count / maxCategoryCount) * 100}%` }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {/* USERS */}
        {activeTab === 'users' && <AdminUsersPanel onChange={refresh} />}

        {/* SUPPLIERS */}
        {activeTab === 'suppliers' && <AdminSuppliersPanel onChange={refresh} />}

        {/* ORDERS */}
        {activeTab === 'orders' && (
          <AdminOrdersPanel
            orders={orders}
            onCancel={(orderId, reason) => {
              const res = cancelOrder(orderId, reason, { isAdmin: true })
              refresh()
              return res
            }}
          />
        )}

        {/* RENTALS */}
        {activeTab === 'rentals' && <AdminRentalsPanel rentals={rentals} />}
      </PageContainer>
    </section>
  )
}

export default AdminDashboardPage
