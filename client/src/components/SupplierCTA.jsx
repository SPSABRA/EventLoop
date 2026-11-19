import {
  Store,
  CheckCircle2,
  ArrowRight,
  PackagePlus,
  RefreshCw,
} from 'lucide-react'
import PageContainer from './ui/PageContainer.jsx'
import Button from './ui/Button.jsx'

const SUPPLIER_BENEFITS = [
  'List new or pre-owned event essentials for outright purchase, rental, or both',
  'Generate additional income from idle sound systems, furniture, backdrops, and decor',
  'Manage rental availability calendars and review customer rental booking requests',
]

function SupplierCTA() {
  return (
    <section
      aria-labelledby="supplier-cta-heading"
      className="py-14 sm:py-18 bg-white"
    >
      <PageContainer>
        <div className="rounded-3xl bg-slate-900 text-white border border-slate-800 p-8 sm:p-10 lg:p-12 overflow-hidden relative">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Left Supplier Pitch */}
            <div className="lg:col-span-7 space-y-5">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/15 border border-indigo-400/30 text-indigo-300 text-xs font-semibold">
                <Store className="w-3.5 h-3.5" />
                <span>For Event Equipment Suppliers & Vendors</span>
              </div>

              <h2
                id="supplier-cta-heading"
                className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-white leading-tight"
              >
                Turn your idle or used event inventory into steady revenue.
              </h2>

              <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-xl">
                Whether you run an event rental company or want to resell
                gently-used decorations and centerpieces after an event,
                EventLoop gives you a dedicated multi-vendor storefront to reach
                customers directly.
              </p>

              <ul className="space-y-2.5 pt-1">
                {SUPPLIER_BENEFITS.map((benefit) => (
                  <li
                    key={benefit}
                    className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-300"
                  >
                    <CheckCircle2 className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
                    <span>{benefit}</span>
                  </li>
                ))}
              </ul>

              <div className="pt-3 flex flex-wrap items-center gap-3.5">
                <Button to="/suppliers" variant="primary" size="lg">
                  <span>Become a Supplier</span>
                  <ArrowRight className="w-4 h-4" />
                </Button>
                <Button to="/how-it-works" variant="dark" size="lg">
                  <span>How Supplier Listings Work</span>
                </Button>
              </div>
            </div>

            {/* Right Supplier Architecture Preview Card */}
            <div className="lg:col-span-5">
              <div className="rounded-2xl bg-slate-800/90 border border-slate-700/80 p-5 sm:p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-slate-700/80 pb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-indigo-600/20 border border-indigo-500/30 text-indigo-400 flex items-center justify-center shrink-0">
                      <PackagePlus className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-white">
                        Supplier Inventory Portal
                      </p>
                      <p className="text-xs text-slate-400">
                        Multi-Vendor Listing Architecture
                      </p>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/20">
                    Rental & Resale
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-xl bg-slate-900/70 border border-slate-700/60">
                    <p className="text-xs text-slate-400">Listing Modes</p>
                    <p className="text-base font-bold text-white mt-0.5">
                      Buy, Rent, or Both
                    </p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-slate-900/70 border border-slate-700/60">
                    <p className="text-xs text-slate-400">Item Condition</p>
                    <p className="text-base font-bold text-white mt-0.5">
                      New & Pre-Owned
                    </p>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-indigo-950/50 border border-indigo-500/20 flex items-start gap-2.5 text-xs text-indigo-200">
                  <RefreshCw className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
                  <span>
                    Supports circular reuse of event essentials—helping
                    suppliers monetize stock while lowering costs for customers.
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </PageContainer>
    </section>
  )
}

export default SupplierCTA
