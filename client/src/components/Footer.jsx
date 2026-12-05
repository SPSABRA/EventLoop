import { Link } from 'react-router-dom'
import { Package, MapPin, Mail, Layers, ArrowUpRight } from 'lucide-react'
import PageContainer from './ui/PageContainer.jsx'

function Footer() {
  return (
    <footer className="bg-slate-900 text-slate-300 border-t border-slate-800">
      <PageContainer className="py-14 lg:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 lg:gap-8">
          {/* Brand Column */}
          <div className="lg:col-span-4 space-y-4">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center text-white">
                <Package className="w-5 h-5" />
              </div>
              <div className="flex flex-col">
                <span className="text-xl font-bold tracking-tight text-white leading-none">
                  Event<span className="text-indigo-400">Loop</span>
                </span>
                <span className="text-[10px] font-semibold uppercase tracking-widest text-slate-400 mt-0.5">
                  Essentials Marketplace
                </span>
              </div>
            </Link>

            <p className="text-sm text-slate-400 leading-relaxed max-w-sm">
              A unified marketplace for event equipment, staging, furniture,
              lighting, and decor—connecting customers who need to buy or rent
              event essentials with verified equipment suppliers.
            </p>

            <div className="pt-2 flex flex-col space-y-2 text-xs text-slate-400">
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-indigo-400 shrink-0" />
                <span>Serving Event Planners & Suppliers Islandwide</span>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-indigo-400 shrink-0" />
                <span>marketplace@eventloop.university.lk</span>
              </div>
            </div>
          </div>

          {/* Marketplace & Catalog Links */}
          <div className="lg:col-span-3 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-white">
              Marketplace Catalog
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link
                  to="/marketplace"
                  className="text-slate-400 hover:text-white transition-colors"
                >
                  Browse All Products
                </Link>
              </li>
              <li>
                <Link
                  to="/categories"
                  className="text-slate-400 hover:text-white transition-colors"
                >
                  Equipment Categories
                </Link>
              </li>
              <li>
                <Link
                  to="/rentals"
                  className="text-slate-400 hover:text-white transition-colors"
                >
                  Equipment Rentals
                </Link>
              </li>
              <li>
                <Link
                  to="/bundle-builder"
                  className="text-slate-400 hover:text-white transition-colors"
                >
                  Event Bundle Builder
                </Link>
              </li>
            </ul>
          </div>

          {/* Suppliers & Operations */}
          <div className="lg:col-span-3 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-white">
              For Suppliers
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link
                  to="/suppliers?view=onboarding"
                  className="inline-flex items-center gap-1 text-slate-400 hover:text-white transition-colors"
                >
                  <span>Become a Supplier</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </li>
              <li>
                <Link
                  to="/suppliers?view=listings"
                  className="text-slate-400 hover:text-white transition-colors"
                >
                  List Purchase & Rental Gear
                </Link>
              </li>
              <li>
                <Link
                  to="/suppliers"
                  className="text-slate-400 hover:text-white transition-colors"
                >
                  Rental Approvals & Returns
                </Link>
              </li>
              <li>
                <Link
                  to="/how-it-works"
                  className="text-slate-400 hover:text-white transition-colors"
                >
                  How EventLoop Works
                </Link>
              </li>
            </ul>
          </div>

          {/* Account & Access */}
          <div className="lg:col-span-2 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-white">
              Account & Access
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link
                  to="/login"
                  className="text-slate-400 hover:text-white transition-colors"
                >
                  Sign In
                </Link>
              </li>
              <li>
                <Link
                  to="/register"
                  className="text-slate-400 hover:text-white transition-colors"
                >
                  Customer Registration
                </Link>
              </li>                
              <li>
                <Link
                  to="/account"
                  className="text-slate-400 hover:text-white transition-colors"
                >
                  My Account
                </Link>
              </li>
              <li>
                <Link
                  to="/orders"
                  className="text-slate-400 hover:text-white transition-colors"
                >
                  My Orders
                </Link>
              </li>
              <li>
                <Link
                  to="/admin"
                  className="text-slate-400 hover:text-white transition-colors"
                >
                  Admin Dashboard
                </Link>
              </li>
              <li>
                <Link
                  to="/suppliers?view=portal"
                  className="text-slate-400 hover:text-white transition-colors"
                >
                  Supplier Portal
                </Link>
              </li>          
            </ul>
          </div>
        </div>

        {/* Bottom Status Bar */}
        <div className="mt-12 pt-8 border-t border-slate-800/80 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <p>
            © {new Date().getFullYear()} EventLoop — Event Essentials
            Marketplace. Shared Frontend Foundation.
          </p>
          <div className="flex items-center gap-5">
            <span className="inline-flex items-center gap-1.5 text-slate-400">
              <Layers className="w-3.5 h-3.5 text-indigo-400" />
              <span>Purchase & Rental Equipment Architecture</span>
            </span>
          </div>
        </div>
      </PageContainer>
    </footer>
  )
}

export default Footer
