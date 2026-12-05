import { useEffect, useState } from 'react'
import {
  AlertTriangle,
  Banknote,
  Check,
  Clock,
  LayoutDashboard,
  Package,
  Pencil,
  Store,
  Timer,
  TrendingUp,
  Truck,
  UserCog,
  X,
} from 'lucide-react'
import PageContainer from '../components/ui/PageContainer.jsx'
import SectionHeading from '../components/ui/SectionHeading.jsx'
import Button from '../components/ui/Button.jsx'
import Input from '../components/ui/Input.jsx'
import Badge from '../components/ui/Badge.jsx'
import StatCard from '../components/ui/StatCard.jsx'
import StarRating from '../components/ui/StarRating.jsx'
import MiniBarChart from '../components/ui/MiniBarChart.jsx'
import TrendBadge from '../components/ui/TrendBadge.jsx'
import ProgressBar from '../components/ui/ProgressBar.jsx'
import EmptyState from '../components/ui/EmptyState.jsx'
import SupplierInventoryPanel from '../components/supplier/SupplierInventoryPanel.jsx'
import SupplierOrdersPanel from '../components/supplier/SupplierOrdersPanel.jsx'
import SupplierRentalManager from '../components/rentals/SupplierRentalManager.jsx'
import { OrderStatusBadge } from '../components/orders/OrderBadges.jsx'
import {
  getCurrentSupplier,
  saveProfileOverride,
  IDENTITY_CHANGED_EVENT,
} from '../services/accountService.js'
import { useAuth } from '../context/useAuth.js'
import {
  getInventoryForSupplier,
} from '../services/supplierService.js'
import {
  getOrdersForSupplier,
  advanceOrderStatus,
  cancelOrder,
} from '../services/orderService.js'
import {
  getRentalRequests,
  approveRentalRequest,
  rejectRentalRequest,
  updateRentalCollectionLifecycle,
  processDepositRefund,
} from '../services/rentalService.js'
import { REQUEST_STATUS } from '../utils/rentalUtils.js'
import {
  ORDER_STATUS,
  buildMonthlySeries,
  formatDisplayDate,
  formatLKR,
  getNameInitials,
} from '../utils/orderUtils.js'

const TABS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'inventory', label: 'Inventory & Listings', icon: Package },
  { id: 'orders', label: 'Customer Orders', icon: Truck },
  { id: 'rentals', label: 'Rental Approvals', icon: Store },
  { id: 'profile', label: 'Profile', icon: UserCog },
]

function SupplierDashboardPage() {
  const { updateProfile } = useAuth()
  const [supplier, setSupplier] = useState(() => getCurrentSupplier())
  const [activeTab, setActiveTab] = useState('overview')
  const [, setRefreshTick] = useState(0)

  // Profile editing
  const [editing, setEditing] = useState(false)
  const [saved, setSaved] = useState(false)
  const [profileError, setProfileError] = useState('')
  const [profileForm, setProfileForm] = useState(() => ({
    ownerName: supplier?.ownerName || '',
    email: supplier?.email || '',
    phone: supplier?.phone || '',
    description: supplier?.description || '',
  }))

  const applySupplier = (nextSupplier) => {
    setSupplier(nextSupplier)
    setProfileForm({
      ownerName: nextSupplier?.ownerName || '',
      email: nextSupplier?.email || '',
      phone: nextSupplier?.phone || '',
      description: nextSupplier?.description || '',
    })
    setSaved(false)
  }

  useEffect(() => {
    const handler = () => applySupplier(getCurrentSupplier())
    window.addEventListener(IDENTITY_CHANGED_EVENT, handler)
    return () => window.removeEventListener(IDENTITY_CHANGED_EVENT, handler)
  }, [])

  const refresh = () => setRefreshTick((t) => t + 1)

  // Signed-out state: no identity until M09 authentication lands.
  if (!supplier) {
    return (
      <section className="py-10 sm:py-14">
        <PageContainer className="space-y-8">
          <SectionHeading
            eyebrow="Supplier Portal"
            title="Supplier Dashboard"
            description="Manage your listings, process customer orders, approve rental requests, and track deposits — all from one workspace."
          />
          <EmptyState
            icon={Store}
            title="No supplier session"
            description="Sign in with a supplier account to open your workspace."
          />
        </PageContainer>
      </section>
    )
  }

  // Read-through data loads (cheap localStorage lookups, always fresh after
  // actions because `refresh()` re-renders the page).
  const inventory = getInventoryForSupplier(supplier.id)
  const orders = getOrdersForSupplier(supplier)
  const rentalRequests = getRentalRequests().filter(
    (r) => r.supplierName === supplier.name || r.supplierName === supplier.id
  )

  const activeListings = inventory.filter((l) => l.active)
  const pendingRentals = rentalRequests.filter(
    (r) => r.requestStatus === REQUEST_STATUS.PENDING
  )
  const ordersToProcess = orders.filter(
    (o) =>
      o.orderStatus === ORDER_STATUS.CONFIRMED ||
      o.orderStatus === ORDER_STATUS.PROCESSING
  )
  const salesRevenue = orders
    .filter((o) => o.orderStatus !== ORDER_STATUS.CANCELLED)
    .reduce(
      (sum, o) =>
        sum +
        o.items
          .filter((i) => i.supplierId === supplier.id || i.supplierName === supplier.name)
          .reduce((s, i) => s + i.lineTotal, 0),
      0
    )

  // Supplier-attributable monthly revenue series (for the bar chart).
  // Computed directly (small localStorage-backed list) so the React
  // Compiler can optimize the component without manual memoization.
  const supplierOrderRevenue = (order) =>
    order.items
      .filter((i) => i.supplierId === supplier.id || i.supplierName === supplier.name)
      .reduce((s, i) => s + i.lineTotal, 0)

  const revenueSeries = buildMonthlySeries(
    orders.filter((o) => o.orderStatus !== ORDER_STATUS.CANCELLED),
    { months: 6, hintLabel: 'Revenue', valueOf: supplierOrderRevenue }
  )

  const thisMonthRevenue = revenueSeries[revenueSeries.length - 1]?.value || 0
  const lastMonthRevenue = revenueSeries[revenueSeries.length - 2]?.value || 0
  const revenueTrend =
    lastMonthRevenue === 0
      ? null
      : (() => {
          const pct = Math.round(((thisMonthRevenue - lastMonthRevenue) / lastMonthRevenue) * 100)
          if (pct === 0) return null
          return {
            direction: pct > 0 ? 'up' : 'down',
            label: `${pct > 0 ? '+' : ''}${pct}% this month`,
          }
        })()

  // Listings running low on stock (purchase stock ≤ 2 or rental fleet ≤ 1).
  const lowStockListings = inventory
    .filter((p) => p.active)
    .map((p) => ({
      id: p.id,
      name: p.name,
      isRental: Boolean(p.rental),
      stock: p.rental ? p.rental.totalStock : p.stock || 0,
    }))
    .filter((p) => p.stock <= (p.isRental ? 1 : 2))
    .sort((a, b) => a.stock - b.stock)
    .slice(0, 4)

  const handleSaveProfile = async () => {
    setProfileError('')
    const res = await updateProfile({
      name: profileForm.ownerName.trim(),
      businessEmail: profileForm.email.trim(),
      phone: profileForm.phone.trim(),
      description: profileForm.description.trim(),
    })
    if (!res.ok) {
      setProfileError(res.error)
      return
    }
    saveProfileOverride('supplier', supplier.id, {
      ownerName: profileForm.ownerName.trim(),
      email: profileForm.email.trim(),
      phone: profileForm.phone.trim(),
      description: profileForm.description.trim(),
    })
    setSupplier(getCurrentSupplier())
    setEditing(false)
    setSaved(true)
  }

  // Rental handlers (delegate to M05's service, then refresh local state)
  const makeRentalHandler = (fn) => (...args) => {
    const res = fn(...args)
    if (res.ok) refresh()
    return res
  }

  return (
    <section className="py-10 sm:py-14">
      <PageContainer className="space-y-8">
        <SectionHeading
          eyebrow="Supplier Portal"
          title="Supplier Dashboard"
          description="Manage your listings, process customer orders, approve rental requests, and track deposits — all from one workspace."
        />

        {/* Supplier header */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs flex flex-col sm:flex-row sm:items-center gap-4">
          <span className="w-14 h-14 rounded-2xl bg-violet-600 text-white flex items-center justify-center text-lg font-bold shrink-0">
            {getNameInitials(supplier.name)}
          </span>
          <div className="flex-1 min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-bold text-slate-900">{supplier.name}</h2>
              <Badge variant={supplier.status === 'Verified' ? 'emerald' : 'amber'} size="sm">
                {supplier.status}
              </Badge>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
              <StarRating
                rating={supplier.rating || 0}
                reviewCount={supplier.reviewCount}
              />
              <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                <Timer className="w-3.5 h-3.5 text-violet-500" />
                Replies {supplier.responseTime || 'within a day'}
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                <TrendingUp className="w-3.5 h-3.5 text-emerald-500" />
                {supplier.fulfillRate || 90}% fulfilment rate
              </span>
            </div>
            <p className="text-xs text-slate-500">
              {supplier.ownerName} · {supplier.location} · Partner since{' '}
              {formatDisplayDate(supplier.joinedDate)}
            </p>
          </div>
        </div>

        {supplier.status === 'Pending Review' && (
          <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200/90 flex items-start gap-3 text-xs text-amber-950 leading-relaxed">
            <Clock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-amber-900">
                Account Verification Pending Review
              </p>
              <p className="mt-0.5">
                Your supplier registration has been submitted and is awaiting
                administrator approval. You can review and update your business
                profile now; marketplace publishing activates once verified.
              </p>
            </div>
          </div>
        )}

        {/* Tabs */}
        <div
          role="tablist"
          aria-label="Supplier dashboard views"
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
                {tab.id === 'rentals' && pendingRentals.length > 0 && (
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                      isActive
                        ? 'bg-white text-indigo-700'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {pendingRentals.length}
                  </span>
                )}
              </button>
            )
          })}
        </div>

        {/* OVERVIEW */}
        {activeTab === 'overview' && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <StatCard
                label="Active Listings"
                value={activeListings.length}
                sub={`${inventory.length} total listings`}
                icon={Package}
                tone="indigo"
              />
              <StatCard
                label="Pending Rental Approvals"
                value={pendingRentals.length}
                sub="Requests awaiting your decision"
                icon={Clock}
                tone="amber"
              />
              <StatCard
                label="Orders to Process"
                value={ordersToProcess.length}
                sub="Confirmed or in preparation"
                icon={Truck}
                tone="violet"
              />
              <StatCard
                label="Sales Revenue"
                value={formatLKR(salesRevenue)}
                sub="From non-cancelled orders"
                icon={Banknote}
                tone="emerald"
                trend={revenueTrend && (
                  <TrendBadge direction={revenueTrend.direction} label={revenueTrend.label} />
                )}
              />
            </div>

            {/* Revenue chart + low stock alerts */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      Monthly Revenue
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Attributed from your listings in customer orders (last 6
                      months).
                    </p>
                  </div>
                  <Badge variant="indigo" size="md">
                    <Banknote className="w-3.5 h-3.5" />
                    Total {formatLKR(salesRevenue)}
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

              <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-base font-bold text-slate-900">
                    Stock Alerts
                  </h3>
                  <Badge variant={lowStockListings.length > 0 ? 'amber' : 'emerald'} size="sm">
                    {lowStockListings.length > 0
                      ? `${lowStockListings.length} low`
                      : 'All healthy'}
                  </Badge>
                </div>
                {lowStockListings.length === 0 ? (
                  <p className="text-xs text-slate-500 text-center py-6 leading-relaxed">
                    Every active listing has comfortable stock levels.
                  </p>
                ) : (
                  <ul className="space-y-3">
                    {lowStockListings.map((listing) => (
                      <li key={listing.id} className="space-y-1.5">
                        <div className="flex items-start gap-2">
                          <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                          <div className="min-w-0 flex-1">
                            <p className="text-[11px] font-bold text-slate-800 leading-snug">
                              {listing.name}
                            </p>
                            <ProgressBar
                              value={listing.stock}
                              max={listing.isRental ? 3 : 10}
                              tone={listing.stock === 0 ? 'rose' : 'amber'}
                              size="sm"
                              showValueLabel
                              formatValue={(v) =>
                                `${v} ${listing.isRental ? 'unit(s) in fleet' : 'in stock'}`
                              }
                            />
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
                <p className="text-[10px] text-slate-400 leading-relaxed">
                  Alerts highlight purchase stock ≤ 2 units or a rental fleet
                  of ≤ 1. Restock from the Inventory tab.
                </p>
                <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">
                  <span className="text-slate-500">
                    {activeListings.length} active listing
                    {activeListings.length !== 1 ? 's' : ''} ·{' '}
                    {inventory.filter((p) => p.rental).length} rental ·{' '}
                    {inventory.filter((p) => !p.rental).length} purchase
                  </span>
                  <Button
                    variant="subtle"
                    size="sm"
                    onClick={() => setActiveTab('inventory')}
                  >
                    Manage Inventory
                  </Button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* Recent orders */}
              <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-base font-bold text-slate-900">
                    Latest Orders
                  </h3>
                  <Button variant="subtle" size="sm" onClick={() => setActiveTab('orders')}>
                    View All
                  </Button>
                </div>
                {orders.slice(0, 4).map((order) => (
                  <div
                    key={order.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/70 px-3.5 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900">
                        {order.id} · {order.customerName}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate">
                        {formatDisplayDate(order.placedAt)} ·{' '}
                        {order.items.filter((i) => i.supplierName === supplier.name).length} item(s)
                      </p>
                    </div>
                    <OrderStatusBadge status={order.orderStatus} />
                  </div>
                ))}
                {orders.length === 0 && (
                  <p className="text-xs text-slate-500 text-center py-6">
                    No orders containing your listings yet.
                  </p>
                )}
              </div>

              {/* Rental pipeline */}
              <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-base font-bold text-slate-900">
                    Rental Pipeline
                  </h3>
                  <Button variant="subtle" size="sm" onClick={() => setActiveTab('rentals')}>
                    Open Desk
                  </Button>
                </div>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  {[
                    { label: 'Pending approval', count: pendingRentals.length, tone: 'text-amber-600' },
                    { label: 'Approved & active', count: rentalRequests.filter((r) => r.requestStatus === 'Approved' && r.lifecycleStatus !== 'Completed').length, tone: 'text-emerald-600' },
                    { label: 'Out with customers', count: rentalRequests.filter((r) => r.lifecycleStatus === 'Collected').length, tone: 'text-violet-600' },
                    { label: 'Awaiting refund', count: rentalRequests.filter((r) => r.lifecycleStatus === 'Returned').length, tone: 'text-indigo-600' },
                  ].map((row) => (
                    <div
                      key={row.label}
                      className="rounded-xl bg-slate-50 border border-slate-200/70 px-3.5 py-3"
                    >
                      <p className={`text-xl font-bold ${row.tone}`}>{row.count}</p>
                      <p className="text-slate-500">{row.label}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* INVENTORY */}
        {activeTab === 'inventory' && (
          <SupplierInventoryPanel
            supplier={supplier}
            inventory={inventory}
            onChange={refresh}
          />
        )}

        {/* ORDERS */}
        {activeTab === 'orders' && (
          <SupplierOrdersPanel
            supplier={supplier}
            orders={orders}
            onAdvance={(orderId, actor) => {
              const res = advanceOrderStatus(orderId, `Status advanced by ${actor}.`)
              refresh()
              return res
            }}
            onCancel={(orderId, reason, actor) => {
              const res = cancelOrder(orderId, `Cancelled by supplier ${actor}: ${reason || 'no reason provided.'}`)
              refresh()
              return res
            }}
          />
        )}

        {/* RENTALS (M05 Supplier Approval Desk, relocated per spec) */}
        {activeTab === 'rentals' && (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-violet-50/70 border border-violet-100 flex items-start gap-3 text-xs text-violet-900 leading-relaxed">
              <Store className="w-4 h-4 text-violet-600 shrink-0 mt-0.5" />
              <span>
                This is the M05 <strong>Supplier Rental Approval Desk</strong>,
                relocated here from the customer-facing /rentals page per the
                rental module spec. Availability is re-checked before every
                approval to prevent overlapping confirmed rentals.
              </span>
            </div>
            <SupplierRentalManager
              products={inventory
                .filter((p) => p.rental)
                .map((p) => ({
                  ...p,
                  totalStock: p.rental.totalStock,
                  dailyRate: p.rental.dailyRate,
                  depositPerUnit: p.rental.depositPerUnit,
                }))}
              bookings={rentalRequests}
              onApprove={makeRentalHandler(approveRentalRequest)}
              onReject={makeRentalHandler(rejectRentalRequest)}
              onUpdateLifecycle={makeRentalHandler(updateRentalCollectionLifecycle)}
              onProcessRefund={makeRentalHandler(processDepositRefund)}
            />
          </div>
        )}

        {/* PROFILE */}
        {activeTab === 'profile' && (
          <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-base font-bold text-slate-900">
                Supplier Profile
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
                      <span>Edit Details</span>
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
                  id="supplier-owner-name"
                  label="Owner Name"
                  value={profileForm.ownerName}
                  onChange={(e) => setProfileForm((p) => ({ ...p, ownerName: e.target.value }))}
                />
                <Input
                  id="supplier-email"
                  type="email"
                  label="Business Email"
                  value={profileForm.email}
                  onChange={(e) => setProfileForm((p) => ({ ...p, email: e.target.value }))}
                />
                <Input
                  id="supplier-phone"
                  label="Business Phone"
                  value={profileForm.phone}
                  onChange={(e) => setProfileForm((p) => ({ ...p, phone: e.target.value }))}
                />
                <Input
                  id="supplier-location"
                  label="Location"
                  value={supplier.location}
                  disabled
                  helperText="Contact the EventLoop team to change your registered location."
                />
                <div className="sm:col-span-2">
                  <label
                    htmlFor="supplier-description"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    Store Description
                  </label>
                  <textarea
                    id="supplier-description"
                    rows={3}
                    className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-white text-slate-900 placeholder:text-slate-400 border border-slate-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none resize-y"
                    value={profileForm.description}
                    onChange={(e) => setProfileForm((p) => ({ ...p, description: e.target.value }))}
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
                <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-3.5 space-y-1">
                  <span className="block text-slate-400 font-semibold uppercase tracking-wider text-[10px]">
                    Contact
                  </span>
                  <p className="text-slate-700 font-medium">{supplier.ownerName}</p>
                  <p className="text-slate-500">{supplier.email}</p>
                  <p className="text-slate-500">{supplier.phone}</p>
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-3.5 space-y-1">
                  <span className="block text-slate-400 font-semibold uppercase tracking-wider text-[10px]">
                    Store
                  </span>
                  <p className="text-slate-700 font-medium">{supplier.location}</p>
                  <p className="text-slate-500 leading-relaxed">{supplier.description}</p>
                </div>
              </div>
            )}
          </div>
        )}
      </PageContainer>
    </section>
  )
}

export default SupplierDashboardPage
