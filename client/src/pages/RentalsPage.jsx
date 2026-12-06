import { useState, useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  CalendarCheck,
  ClipboardList,
  RotateCcw,
} from 'lucide-react'
import PageContainer from '../components/ui/PageContainer.jsx'
import SectionHeading from '../components/ui/SectionHeading.jsx'
import Button from '../components/ui/Button.jsx'
import RentalBookingSection from '../components/rentals/RentalBookingSection.jsx'
import RentalStatusTracker from '../components/rentals/RentalStatusTracker.jsx'
import {
  getRentalProducts,
  getRentalRequests,
  submitRentalRequest,
  cancelRentalRequest,
  resetDemoRentals,
  subscribeToRentalChanges,
} from '../services/rentalService.js'
import { useAuth } from '../context/useAuth.js'

const TABS = [
  { id: 'book', label: 'Book Equipment', icon: CalendarCheck },
  { id: 'status', label: 'Rental Status & Returns', icon: ClipboardList },
]

function RentalsPage() {
  const { user, isAuthenticated } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const products = getRentalProducts()

  const itemParam = searchParams.get('item')
  const matchedParamProduct = products.find((p) => p.id === itemParam)
  const selectedProductId = matchedParamProduct
    ? matchedParamProduct.id
    : products[0]?.id || ''

  const [activeTab, setActiveTab] = useState('book')
  const [bookings, setBookings] = useState(() => getRentalRequests())

  useEffect(() => {
    return subscribeToRentalChanges(() => {
      setBookings(getRentalRequests())
    })
  }, [])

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
    const actorId = isAuthenticated ? (user?.id || user?._id || '') : ''
    const res = cancelRentalRequest(requestId, actorId)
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
          title="Rent Event Equipment"
          description="Check equipment availability for your event dates, see rental fees and refundable deposits upfront, and track every request from approval to return."
          action={
            <Button variant="subtle" size="sm" onClick={handleResetDemo}>
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Restore Sample Rentals</span>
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
                {tab.id === 'status' && bookings.length > 0 && (
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                      isActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {bookings.length}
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
        )}      </PageContainer>
    </section>
  )
}

export default RentalsPage
