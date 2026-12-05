import { useEffect, useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import {
  Package,
  Menu,
  X,
  ArrowUpRight,
  ShoppingBag,
  ShoppingCart,
  Grid,
  Clock,
  Info,
  Store,
  Home as HomeIcon,
} from 'lucide-react'
import PageContainer from './ui/PageContainer.jsx'
import Button from './ui/Button.jsx'
import { getCartCount, CART_CHANGED_EVENT } from '../services/cartService.js'

const NAV_ITEMS = [
  { label: 'Home', to: '/', icon: HomeIcon, end: true },
  { label: 'Browse Products', to: '/marketplace', icon: ShoppingBag },
  { label: 'Categories', to: '/categories', icon: Grid },
  { label: 'Rentals', to: '/rentals', icon: Clock },
  { label: 'How It Works', to: '/how-it-works', icon: Info },
  { label: 'For Suppliers', to: '/suppliers', icon: Store },
]

// These links are intentionally desktop-only; the existing mobile drawer stays unchanged.
const DESKTOP_ACCOUNT_ITEMS = [
  { label: 'My Account', to: '/account' },
  { label: 'My Orders', to: '/orders' },
  { label: 'Admin Dashboard', to: '/admin' },
]

function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [cartCount, setCartCount] = useState(() => getCartCount())

  // Keep the cart badge in sync with the shared cart service (M03).
  useEffect(() => {
    const handler = () => setCartCount(getCartCount())
    window.addEventListener(CART_CHANGED_EVENT, handler)
    return () => window.removeEventListener(CART_CHANGED_EVENT, handler)
  }, [])

  const closeMobileMenu = () => {
    setMobileMenuOpen(false)
  }

  return (
    <header className="sticky top-0 z-40 w-full bg-white/95 backdrop-blur-md border-b border-slate-200/80">
      <PageContainer>
        <div className="flex items-center justify-between h-16 sm:h-18">
          {/* Brand Identity */}
          <Link
            to="/"
            onClick={closeMobileMenu}
            className="flex items-center gap-2.5 group focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 rounded-lg"
          >
            <div className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-xs group-hover:bg-indigo-700 transition-colors">
              <Package className="w-5 h-5" />
            </div>
            <div className="flex flex-col">
              <span className="text-lg font-bold tracking-tight text-slate-900 leading-none">
                Event<span className="text-indigo-600">Loop</span>
              </span>
              <span className="text-[10px] font-semibold uppercase tracking-widest text-slate-400 mt-0.5">
                Essentials Marketplace
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav
            aria-label="Primary Navigation"
            className="hidden xl:flex items-center gap-0.5"
          >
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `px-2 py-2 rounded-lg text-xs font-medium transition-colors ${
                    isActive
                      ? 'text-indigo-600 bg-indigo-50/90 font-semibold'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/70'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
            {DESKTOP_ACCOUNT_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `px-2 py-2 rounded-lg text-xs font-medium transition-colors ${
                    isActive
                      ? 'text-indigo-600 bg-indigo-50/90 font-semibold'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/70'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          {/* Desktop Cart & Auth */}
          <div className="hidden xl:flex items-center gap-2.5">
            <NavLink
              to="/cart"
              aria-label={`Shopping cart with ${cartCount} item(s)`}
              className={({ isActive }) =>
                `relative p-2.5 rounded-xl transition-colors ${
                  isActive
                    ? 'text-indigo-600 bg-indigo-50'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`
              }
            >
              <ShoppingCart className="w-5 h-5" />
              {cartCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-5 h-5 px-1 rounded-full bg-violet-600 text-white text-[10px] font-bold flex items-center justify-center shadow-sm">
                  {cartCount > 99 ? '99+' : cartCount}
                </span>
              )}
            </NavLink>

            <NavLink
              to="/login"
              className={({ isActive }) =>
                `px-3.5 py-2 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'text-indigo-600 bg-indigo-50'
                    : 'text-slate-700 hover:text-slate-900 hover:bg-slate-100'
                }`
              }
            >
              Sign In
            </NavLink>

            <Button to="/register" variant="primary" size="sm">
              <span>Register</span>
              <ArrowUpRight className="w-4 h-4" />
            </Button>
          </div>

          {/* Mobile Menu Toggle */}
          <div className="flex items-center xl:hidden">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-navigation-drawer"
              aria-label={
                mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'
              }
              className="p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 cursor-pointer"
            >
              {mobileMenuOpen ? (
                <X className="w-6 h-6" />
              ) : (
                <Menu className="w-6 h-6" />
              )}
            </button>
          </div>
        </div>
      </PageContainer>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div
          id="mobile-navigation-drawer"
          className="xl:hidden border-t border-slate-200 bg-white px-4 pt-3 pb-6 space-y-4 shadow-lg"
        >
          <nav aria-label="Mobile Navigation" className="flex flex-col space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={closeMobileMenu}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                      isActive
                        ? 'text-indigo-600 bg-indigo-50/80 font-semibold'
                        : 'text-slate-700 hover:text-indigo-600 hover:bg-slate-50'
                    }`
                  }
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </NavLink>
              )
            })}
          </nav>

          <div className="pt-3 border-t border-slate-100 grid grid-cols-2 gap-3">
            <Button
              to="/cart"
              variant="secondary"
              size="md"
              onClick={closeMobileMenu}
            >
              <ShoppingCart className="w-4 h-4" />
              <span>Cart{cartCount > 0 ? ` (${cartCount})` : ''}</span>
            </Button>
            <Button
              to="/account"
              variant="secondary"
              size="md"
              onClick={closeMobileMenu}
            >
              My Account
            </Button>
            <Button
              to="/login"
              variant="secondary"
              size="md"
              onClick={closeMobileMenu}
            >
              Sign In
            </Button>
            <Button
              to="/register"
              variant="primary"
              size="md"
              onClick={closeMobileMenu}
            >
              <span>Register</span>
              <ArrowUpRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      )}
    </header>
  )
}

export default Navbar
