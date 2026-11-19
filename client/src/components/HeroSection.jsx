import {
  ShoppingBag,
  Clock,
  CheckCircle2,
  ArrowRight,
  PackageCheck,
  Sparkles,
  RefreshCw,
} from 'lucide-react'
import PageContainer from './ui/PageContainer.jsx'
import Button from './ui/Button.jsx'

function HeroSection() {
  return (
    <section className="relative bg-white border-b border-slate-200/80 overflow-hidden">
      <div
        className="absolute inset-0 bg-[radial-gradient(#e2e8f0_1px,transparent_1px)] [background-size:24px_24px] opacity-40 pointer-events-none"
        aria-hidden="true"
      />

      <PageContainer className="relative pt-10 pb-14 lg:pt-16 lg:pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Marketplace Value Proposition */}
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-2xl sm:rounded-full bg-indigo-50 border border-indigo-100 text-indigo-700 text-xs font-semibold tracking-wide">
              <Sparkles className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
              <span>
                An E-Commerce Website for Event Essentials Rental and Resale
              </span>
            </div>

            <div className="space-y-4">
              <h1 className="text-3xl sm:text-5xl lg:text-[3.2rem] font-bold tracking-tight text-slate-900 leading-[1.12]">
                Rent, buy, or resell{' '}
                <span className="text-indigo-600">event essentials</span> in one
                centralized marketplace.
              </h1>
              <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl">
                EventLoop simplifies event preparation by connecting customers
                with verified event product suppliers. Compare prices on
                decorations, backdrops, centerpieces, furniture, lighting, sound
                systems, and party supplies—available for purchase or rental.
              </p>
            </div>

            {/* Dual Marketplace Modes (Purchase/Resale vs Rental) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/90 flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
                  <ShoppingBag className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    Purchase New & Pre-Owned
                  </h2>
                  <p className="text-xs text-slate-600 leading-relaxed mt-0.5">
                    Buy brand-new or reusable pre-owned event decorations,
                    centerpieces, lighting kits, and party supplies at
                    transparent prices.
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/90 flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-violet-600 text-white flex items-center justify-center shrink-0">
                  <Clock className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    Book Equipment Rentals
                  </h2>
                  <p className="text-xs text-slate-600 leading-relaxed mt-0.5">
                    Check rental availability and book sound systems, banquet
                    chairs, stage backdrops, and canopies for your event dates.
                  </p>
                </div>
              </div>
            </div>

            {/* Primary & Secondary Calls to Action */}
            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <Button to="/marketplace" variant="primary" size="lg">
                <span>Browse Marketplace</span>
                <ArrowRight className="w-4 h-4" />
              </Button>

              <Button to="/rentals" variant="secondary" size="lg">
                <Clock className="w-4 h-4 text-indigo-600" />
                <span>Explore Equipment Rentals</span>
              </Button>

              <Button to="/suppliers" variant="subtle" size="lg">
                <RefreshCw className="w-4 h-4 text-slate-600" />
                <span>List as a Supplier</span>
              </Button>
            </div>

            {/* Marketplace Trust Highlights */}
            <div className="pt-3 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-500 border-t border-slate-100">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Compare Multi-Supplier Prices</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Check Rental Date Availability</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Sustainable Event Equipment Reuse</span>
              </span>
            </div>
          </div>

          {/* Right Equipment Showcase Collage */}
          <div className="lg:col-span-5">
            <div className="relative mx-auto max-w-md lg:max-w-none space-y-3.5">
              {/* Primary Equipment Showcase Card */}
              <div className="group relative bg-slate-900 rounded-2xl overflow-hidden shadow-md border border-slate-200">
                <div className="aspect-4/3 sm:aspect-16/10 w-full overflow-hidden bg-slate-800">
                  <img
                    src="https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=1000&q=80"
                    alt="Banquet tables, centerpieces, chairs, and warm event lighting setup"
                    className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
                  />
                </div>
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/95 via-slate-950/45 to-transparent" />

                <div className="absolute top-3 left-3 right-3 sm:top-3.5 sm:left-3.5 sm:right-3.5 flex flex-wrap items-center justify-between gap-1.5">
                  <span className="px-2.5 py-1 rounded-full text-[11px] sm:text-xs font-semibold bg-indigo-600 text-white">
                    Rental & Resale Marketplace
                  </span>
                  <span className="px-2.5 py-1 rounded-full text-[11px] sm:text-xs font-medium bg-slate-900/80 text-slate-100 backdrop-blur-xs">
                    New & Pre-Owned Gear
                  </span>
                </div>

                <div className="absolute bottom-0 inset-x-0 p-3.5 sm:p-5 text-white space-y-1">
                  <p className="text-[11px] sm:text-xs font-medium text-indigo-300">
                    Complete Event Setup Essentials
                  </p>
                  <h3 className="text-sm sm:text-lg font-bold leading-snug">
                    Furniture, Backdrops, Centerpieces, Sound & Lighting
                  </h3>
                  <p className="text-[11px] sm:text-xs text-slate-300 line-clamp-2">
                    Rent for a single occasion or purchase reusable inventory
                    directly from verified suppliers.
                  </p>
                </div>
              </div>

              {/* Secondary Equipment Category Tiles */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/90 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-violet-100 text-violet-700">
                      Rental Booking
                    </span>
                    <PackageCheck className="w-4 h-4 text-slate-400" />
                  </div>
                  <p className="text-sm font-bold text-slate-900">
                    Sound, Lighting & Chairs
                  </p>
                  <p className="text-xs text-slate-500">
                    Reserve PA speakers, LED rigs, and banquet seating by date
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/90 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-emerald-100 text-emerald-700">
                      New & Used Resale
                    </span>
                    <ShoppingBag className="w-4 h-4 text-slate-400" />
                  </div>
                  <p className="text-sm font-bold text-slate-900">
                    Decor & Centerpieces
                  </p>
                  <p className="text-xs text-slate-500">
                    Buy affordable new or pre-owned arches, stands, and supplies
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </PageContainer>
    </section>
  )
}

export default HeroSection
