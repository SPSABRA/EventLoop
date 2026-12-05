import { useEffect, useMemo, useState } from 'react'
import {
  Calendar,
  Check,
  Clock,
  Grid,
  Layers,
  Mail,
  MapPin,
  Package,
  Pencil,
  Phone,
  ShoppingBag,
  Sparkles,
  TrendingUp,
  X,
} from 'lucide-react'
import PageContainer from '../components/ui/PageContainer.jsx'
import SectionHeading from '../components/ui/SectionHeading.jsx'
import Alert from '../components/ui/Alert.jsx'
import Button from '../components/ui/Button.jsx'
import Input from '../components/ui/Input.jsx'
import Badge from '../components/ui/Badge.jsx'
import StatCard from '../components/ui/StatCard.jsx'
import MiniBarChart from '../components/ui/MiniBarChart.jsx'
import DonutStat from '../components/ui/DonutStat.jsx'
import TrendBadge from '../components/ui/TrendBadge.jsx'
import EmptyState from '../components/ui/EmptyState.jsx'
import OrderCard from '../components/orders/OrderCard.jsx'
import { RequestStatusBadge } from '../components/rentals/RentalBadges.jsx'
import {
  getCurrentCustomer,
  saveProfileOverride,
  IDENTITY_CHANGED_EVENT,
} from '../services/accountService.js'
import { useAuth } from '../context/useAuth.js'
import { getOrdersForCustomer, cancelOrder, reorderItems } from '../services/orderService.js'
import { getRentalRequests } from '../services/rentalService.js'
import {
  ORDER_STATUS,
  buildMonthlySeries,
  countOrdersByStatus,
  formatDisplayDate,
  formatLKR,
  getNameInitials,
} from '../utils/orderUtils.js'

function AccountPage() {
  const { updateProfile } = useAuth()
  const [customer, setCustomer] = useState(() => getCurrentCustomer())
  const [editing, setEditing] = useState(false)
  const [saved, setSaved] = useState(false)
  const [profileError, setProfileError] = useState('')
  const [form, setForm] = useState(() => ({
    name: customer?.name || '',
    email: customer?.email || '',
    phone: customer?.phone || '',
    address: customer?.address || '',
    city: customer?.city || '',
    district: customer?.district || '',
  }))
  const [expandedOrderId, setExpandedOrderId] = useState(null)
  const [orderActionError, setOrderActionError] = useState('')
  const [refreshTick, setRefreshTick] = useState(0)

  const orders = useMemo(
    () => (customer ? getOrdersForCustomer(customer.id) : []),
    [customer, refreshTick]
  )

  const myRentals = useMemo(
    () =>
      customer
        ? getRentalRequests()
            .filter((r) => r.customerName === customer.name)
            .sort((a, b) => b.startDate.localeCompare(a.startDate))
        : [],
    [customer]
  )

  const applyCustomer = (nextCustomer) => {
    setCustomer(nextCustomer)
    setForm({
      name: nextCustomer?.name || '',
      email: nextCustomer?.email || '',
      phone: nextCustomer?.phone || '',
      address: nextCustomer?.address || '',
      city: nextCustomer?.city || '',
      district: nextCustomer?.district || '',
    })
    setSaved(false)
  }

  useEffect(() => {
    const handler = () => applyCustomer(getCurrentCustomer())
    window.addEventListener(IDENTITY_CHANGED_EVENT, handler)
    return () => window.removeEventListener(IDENTITY_CHANGED_EVENT, handler)
  }, [])

  const handleSaveProfile = async () => {
    if (!form.name.trim()) return
    setProfileError('')
    const res = await updateProfile({
      name: form.name.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      address: {
        addressLine: form.address.trim(),
        city: form.city.trim(),
        district: form.district,
      },
    })
    if (!res.ok) {
      setProfileError(res.error)
      return
    }
    saveProfileOverride('customer', customer.id, {
      name: form.name.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      address: form.address.trim(),
      city: form.city.trim(),
      district: form.district,
    })
    setCustomer(getCurrentCustomer())
    setEditing(false)
    setSaved(true)
  }

  const handleCancelOrder = (orderId, reason) => {
    const res = cancelOrder(orderId, reason || 'Cancelled by customer.')
    setOrderActionError(res.ok ? '' : res.error)
    if (res.ok) setRefreshTick((tick) => tick + 1)
    return res
  }

  const handleReorder = (orderId) => {
    const res = reorderItems(orderId)
    setOrderActionError(
      res.ok
        ? res.failures?.length
          ? `Re-added with exceptions: ${res.failures.join(' | ')}`
          : ''
        : res.error
    )
    return res
  }

  const activeOrders = orders.filter(
    (o) =>
      o.orderStatus !== ORDER_STATUS.DELIVERED &&
      o.orderStatus !== ORDER_STATUS.CANCELLED
  )
  const totalSpent = orders
    .filter((o) => o.orderStatus !== ORDER_STATUS.CANCELLED)
    .reduce((sum, o) => sum + o.orderTotal, 0)
  const activeRentals = myRentals.filter(
    (r) => r.requestStatus === 'Pending' || r.requestStatus === 'Approved'
  )

  // Six-month spending series (excludes cancelled orders). Computed
  // directly (small localStorage-backed list) so the React Compiler can
  // optimize the component without manual memoization.
  const validOrders = orders.filter((o) => o.orderStatus !== ORDER_STATUS.CANCELLED)
  const spendingSeries = buildMonthlySeries(validOrders, {
    months: 6,
    valueOf: (o) => o.orderTotal,
    hintLabel: 'Spent',
  })

  const statusCounts = countOrdersByStatus(orders)

  // This month vs last month spending, for the lifetime-value trend pill.
  const thisMonthSpend = spendingSeries[spendingSeries.length - 1]?.value || 0
  const lastMonthSpend = spendingSeries[spendingSeries.length - 2]?.value || 0
  const monthTrend =
    lastMonthSpend === 0
      ? thisMonthSpend > 0
        ? { direction: 'up', label: 'Active this month' }
        : null
      : (() => {
          const pct = Math.round(((thisMonthSpend - lastMonthSpend) / lastMonthSpend) * 100)
          if (pct === 0) return null
          return {
            direction: pct > 0 ? 'up' : 'down',
            label: `${pct > 0 ? '+' : ''}${pct}% vs last month`,
          }
        })()

  const avgOrderValue =
    validOrders.length > 0 ? totalSpent / validOrders.length : 0

  // Signed-out state: no identity until M09 authentication lands.
  if (!customer) {
    return (
      <section className="py-10 sm:py-14">
        <PageContainer className="space-y-8">
          <SectionHeading
            eyebrow="Customer Account"
            title="My Account"
            description="Manage your profile, follow your orders and rental requests, and jump back into planning your next event."
          />
          <EmptyState
            icon={Package}
            title="No account session"
            description="Sign in to view your account."
          />
        </PageContainer>
      </section>
    )
  }

  const firstName = String(customer.name || '').trim().split(/\s+/)[0] || 'there'
  const pendingRentalCount = myRentals.filter((r) => r.requestStatus === 'Pending').length

  return (
    <section className="py-10 sm:py-14">
      <PageContainer className="space-y-8">
        <SectionHeading
          eyebrow="Customer Dashboard"
          title={`Welcome back, ${firstName}`}
          description="View your profile, track your orders and rental requests, and jump right back into planning your event."
        />

        {pendingRentalCount > 0 && (
          <Alert variant="info" title={`You have ${pendingRentalCount} pending rental ${pendingRentalCount === 1 ? 'request' : 'requests'}`}>
            Suppliers typically respond within 24 hours. You can check live status updates on the{' '}
            <a href="/rentals" className="font-semibold underline">
              Rentals page
            </a>.
          </Alert>
        )}

        {/* Identity + profile card */}
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-2xs overflow-hidden">
          <div className="p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center gap-5 bg-gradient-to-r from-indigo-50/80 to-violet-50/60 border-b border-slate-100">
            <span className="w-16 h-16 rounded-2xl bg-indigo-600 text-white flex items-center justify-center text-xl font-bold shadow-md shrink-0">
              {getNameInitials(customer.name)}
            </span>
            <div className="flex-1 min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl font-bold text-slate-900">
                  {customer.name}
                </h2>
                <Badge variant="indigo" size="sm">
                  Customer
                </Badge>
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-indigo-500" />
                  {customer.email}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-indigo-500" />
                  {customer.phone}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-indigo-500" />
                  {customer.city}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-indigo-500" />
                  Member since {formatDisplayDate(customer.memberSince)}
                </span>
              </div>
            </div>
          </div>

          {/* Profile details / edit form */}
          <div className="p-6 sm:p-8 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                Profile Details
              </h3>
              <div className="flex items-center gap-2.5">
                {saved && (
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                    <Check className="w-3.5 h-3.5" />
                    Profile saved
                  </span>
                )}
                {!editing ? (
                  <>
                    <Button to="/profile" variant="subtle" size="sm">
                      <span>Password & Security</span>
                    </Button>
                    <Button variant="secondary" size="sm" onClick={() => setEditing(true)}>
                      <Pencil className="w-3.5 h-3.5" />
                      <span>Edit Profile</span>
                    </Button>
                  </>
                ) : (
                  <Button variant="subtle" size="sm" onClick={() => setEditing(false)}>
                    <X className="w-3.5 h-3.5" />
                    <span>Cancel</span>
                  </Button>
                )}
              </div>
            </div>

            {profileError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-900 font-medium">
                {profileError}
              </div>
            )}

            {editing ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  id="profile-name"
                  label="Full Name"
                  value={form.name}
                  onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                />
                <Input
                  id="profile-email"
                  type="email"
                  label="Email Address"
                  value={form.email}
                  onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                />
                <Input
                  id="profile-phone"
                  label="Contact Phone"
                  value={form.phone}
                  onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                />
                <Input
                  id="profile-city"
                  label="City"
                  value={form.city}
                  onChange={(e) => setForm((p) => ({ ...p, city: e.target.value }))}
                />
                <div className="sm:col-span-2">
                  <Input
                    id="profile-address"
                    label="Default Address Line"
                    value={form.address}
                    onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
                  />
                </div>
                <div className="sm:col-span-2 flex justify-end">
                  <Button variant="primary" size="md" onClick={handleSaveProfile}>
                    <Check className="w-4 h-4" />
                    <span>Save Changes</span>
                  </Button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-3.5">
                  <span className="block text-slate-400 font-semibold uppercase tracking-wider text-[10px] mb-1">
                    Default Address
                  </span>
                  <p className="text-slate-700 font-medium">{customer.address}</p>
                  <p className="text-slate-500">
                    {customer.city}, {customer.district}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-3.5">
                  <span className="block text-slate-400 font-semibold uppercase tracking-wider text-[10px] mb-1">
                    Event Interest
                  </span>
                  <p className="text-slate-700 font-medium leading-relaxed">
                    Frequent planner of weddings, university events, and garden
                    parties.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Quick stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <StatCard
            label="Active Orders"
            value={activeOrders.length}
            sub="Confirmed, processing or in transit"
            icon={Package}
            tone="indigo"
          />
          <StatCard
            label="Active Rentals"
            value={activeRentals.length}
            sub="Pending or approved rental requests"
            icon={Clock}
            tone="violet"
          />
          <StatCard
            label="Lifetime Order Value"
            value={formatLKR(totalSpent)}
            sub="Excludes cancelled orders"
            icon={ShoppingBag}
            tone="emerald"
            trend={monthTrend && <TrendBadge direction={monthTrend.direction} label={monthTrend.label} />}
          />
        </div>

        {/* Spending overview + order status donut */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  My Event Spending
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Last 6 months of orders (rental deposits included).
                </p>
              </div>
              <Badge variant="emerald" size="md">
                <TrendingUp className="w-3.5 h-3.5" />
                Avg order {formatLKR(avgOrderValue)}
              </Badge>
            </div>
            <MiniBarChart
              data={spendingSeries.map((m) => ({ label: m.label, value: m.value, hint: m.hint }))}
              formatValue={(v) => formatLKR(v)}
            />
          </div>

          <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs space-y-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Order Status Breakdown
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Where all of your orders stand right now.
              </p>
            </div>
            <DonutStat
              size="w-32 h-32 sm:w-36 sm:h-36"
              centerValue={orders.length}
              centerLabel="Orders"
              segments={[
                { label: 'Delivered', value: statusCounts[ORDER_STATUS.DELIVERED], color: '#059669' },
                { label: 'Active', value: activeOrders.length, color: '#4f46e5' },
                { label: 'Cancelled', value: statusCounts[ORDER_STATUS.CANCELLED], color: '#e11d48' },
              ]}
            />
          </div>
        </div>

        {/* Rentals + quick links */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-base font-bold text-slate-900">
                My Rental Requests
              </h3>
              <Button to="/rentals" variant="subtle" size="sm">
                <Clock className="w-3.5 h-3.5" />
                <span>Rentals Module</span>
              </Button>
            </div>

            {myRentals.length === 0 ? (
              <div className="text-center py-6 space-y-2">
                <Clock className="w-7 h-7 text-slate-300 mx-auto" />
                <p className="text-sm font-semibold text-slate-700">
                  No rental requests yet
                </p>
                <p className="text-xs text-slate-500">
                  Check equipment availability and book rentals for your next event.
                </p>
              </div>
            ) : (
              <ul className="space-y-3">
                {myRentals.slice(0, 4).map((rental) => (
                  <li
                    key={rental.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/70 px-3.5 py-3"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 truncate">
                        {rental.productName}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {rental.id} · {rental.startDate} → {rental.endDate}
                      </p>
                    </div>
                    <RequestStatusBadge status={rental.requestStatus} />
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs space-y-4">
            <h3 className="text-base font-bold text-slate-900">Quick Links</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Button to="/marketplace" variant="outlineIndigo" size="md" className="justify-start">
                <ShoppingBag className="w-4 h-4" />
                <span>Browse Marketplace</span>
              </Button>
              <Button to="/categories" variant="outlineIndigo" size="md" className="justify-start">
                <Grid className="w-4 h-4" />
                <span>Categories</span>
              </Button>
              <Button to="/bundle-builder" variant="outlineIndigo" size="md" className="justify-start">
                <Sparkles className="w-4 h-4" />
                <span>Bundle Builder</span>
              </Button>
              <Button to="/cart" variant="outlineIndigo" size="md" className="justify-start">
                <Layers className="w-4 h-4" />
                <span>Shopping Cart</span>
              </Button>
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              Need to return rented equipment or track a deposit refund? Open the
              Rentals module for the full collection & return tracker.
            </p>
          </div>
        </div>

        {/* Recent orders */}
        <div className="space-y-4">
          <SectionHeading
            title="Recent Orders"
            description="Your three most recent orders. Expand a card for items, totals, progress, and actions."
            action={
              <Button to="/orders" variant="secondary" size="sm">
                <Package className="w-3.5 h-3.5" />
                <span>View All Orders</span>
              </Button>
            }
          />

          {orderActionError && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-900 font-medium">
              {orderActionError}
            </div>
          )}

          {orders.length === 0 ? (
            <EmptyState
              icon={Package}
              title="You don't have any orders yet"
              description="Once you place your first order, it will appear here with live status tracking."
              action={
                <Button to="/marketplace" variant="primary" size="md">
                  <ShoppingBag className="w-4 h-4" />
                  <span>Start Browsing</span>
                </Button>
              }
            />
          ) : (
            <div className="space-y-4">
              {orders.slice(0, 3).map((order) => (
                <OrderCard
                  key={order.id}
                  order={order}
                  expanded={expandedOrderId === order.id}
                  onToggle={() =>
                    setExpandedOrderId((prev) => (prev === order.id ? null : order.id))
                  }
                  onCancel={handleCancelOrder}
                  onReorder={handleReorder}
                  actionError={expandedOrderId === order.id ? orderActionError : ''}
                />
              ))}
            </div>
          )}
        </div>
      </PageContainer>
    </section>
  )
}

export default AccountPage
