import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  CalendarCheck,
  ClipboardList,
  Store,
  RotateCcw,
} from 'lucide-react'
import PageContainer from '../components/ui/PageContainer.jsx'
import SectionHeading from '../components/ui/SectionHeading.jsx'
import Button from '../components/ui/Button.jsx'
import RentalBookingSection from '../components/rentals/RentalBookingSection.jsx'
import RentalStatusTracker from '../components/rentals/RentalStatusTracker.jsx'
import SupplierRentalManager from '../components/rentals/SupplierRentalManager.jsx'
import {
  getRentalProducts,
  getRentalRequests,
  submitRentalRequest,
  approveRentalRequest,
  rejectRentalRequest,
  cancelRentalRequest,
  updateRentalCollectionLifecycle,
  processDepositRefund,
  resetDemoRentals,
} from '../services/rentalService.js'
import { REQUEST_STATUS } from '../utils/rentalUtils.js'

const TABS = [
  { id: 'book', label: 'Book Equipment', icon: CalendarCheck },
  { id: 'status', label: 'Rental Status & Returns', icon: ClipboardList },
  { id: 'supplier', label: 'Supplier Approval Desk', icon: Store },
]

function RentalsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const products = getRentalProducts()

  const itemParam = searchParams.get('item')
  const matchedParamProduct = products.find((p) => p.id === itemParam)
  const selectedProductId = matchedParamProduct
    ? matchedParamProduct.id
    : products[0]?.id || ''

  const [activeTab, setActiveTab] = useState('book')
  const [bookings, setBookings] = useState(() => getRentalRequests())

  const pendingCount = bookings.filter(
    (b) => b.requestStatus === REQUEST_STATUS.PENDING
  ).length

  const handleSelectProduct = (productId) => {
    setSearchParams({ item: productId }, { replace: true })
  }

  const handleSubmitRequest = (payload) => {
    const res = submitRentalRequest(payload)
    if (res.ok) {
      setBookings(res.requests)
    }
    return res
  }

  const handleCancelRequest = (requestId) => {
    const res = cancelRentalRequest(requestId)
    if (res.ok) {
      setBookings(res.requests)
    }
    return res
  }

  const handleApprove = (requestId, note) => {
    const res = approveRentalRequest(requestId, note)
    if (res.ok) {
      setBookings(res.requests)
    }
    return res
  }

  const handleReject = (requestId, note) => {
    const res = rejectRentalRequest(requestId, note)
    if (res.ok) {
      setBookings(res.requests)
    }
    return res
  }

  const handleUpdateLifecycle = (requestId, nextLifecycle) => {
    const res = updateRentalCollectionLifecycle(requestId, nextLifecycle)
    if (res.ok) {
      setBookings(res.requests)
    }
    return res
  }

  const handleProcessRefund = (requestId, refundPayload) => {
    const res = processDepositRefund(requestId, refundPayload)
    if (res.ok) {
      setBookings(res.requests)
    }
    return res
  }

  const handleResetDemo = () => {
    const fresh = resetDemoRentals()
    setBookings(fresh)
  }

  return (
    <section className="py-10 sm:py-14">
      <PageContainer className="space-y-8">
        <SectionHeading
          eyebrow="Equipment Rentals"
          title="Event Equipment Rentals & Availability"
          description="Check equipment availability across event dates, submit rental requests with deposit estimates, and track supplier approvals, collection, returns, and deposit refunds."
          action={
            <Button variant="secondary" size="sm" onClick={handleResetDemo}>
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Demo Data</span>
            </Button>
          }
        />

        {/* Module Navigation Tabs */}
        <div
          role="tablist"
          aria-label="Rental module views"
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
                {tab.id === 'supplier' && pendingCount > 0 && (
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                      isActive
                        ? 'bg-white text-indigo-700'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {pendingCount}
                  </span>
                )}
              </button>
            )
          })}
        </div>

        {/* Active View */}
        {activeTab === 'book' && (
          <RentalBookingSection
            products={products}
            selectedProductId={selectedProductId}
            onSelectProduct={handleSelectProduct}
            bookings={bookings}
            onSubmitRequest={handleSubmitRequest}
          />
        )}

        {activeTab === 'status' && (
          <RentalStatusTracker
            bookings={bookings}
            onCancelRequest={handleCancelRequest}
          />
        )}

        {activeTab === 'supplier' && (
          <SupplierRentalManager
            products={products}
            bookings={bookings}
            onApprove={handleApprove}
            onReject={handleReject}
            onUpdateLifecycle={handleUpdateLifecycle}
            onProcessRefund={handleProcessRefund}
          />
        )}
      </PageContainer>
    </section>
  )
}

export default RentalsPage
