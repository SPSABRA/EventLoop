import { Link, Navigate, useLocation } from 'react-router-dom'
import { ArrowLeft, Loader2, Lock, ShieldAlert } from 'lucide-react'
import { useAuth } from '../../context/useAuth.js'
import PageContainer from '../ui/PageContainer.jsx'
import Button from '../ui/Button.jsx'
import Badge from '../ui/Badge.jsx'

const ROLE_LABELS = {
  customer: 'Customer',
  supplier: 'Supplier',
  admin: 'Administrator',
}

const ROLE_HOME = {
  customer: '/account',
  supplier: '/suppliers',
  admin: '/admin',
}

/**
 * Role-based route guard (M09).
 * - Unauthenticated visitors are redirected to `/login` with return path preserved.
 * - Authenticated users lacking an allowed role see an Access Denied (403) screen.
 */
function ProtectedRoute({ allowedRoles = [], children }) {
  const { isAuthenticated, loading, role, user } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <section className="py-16">
        <PageContainer>
          <div className="max-w-md mx-auto bg-white rounded-3xl border border-slate-200/90 p-10 text-center shadow-2xs space-y-3">
            <Loader2 className="w-7 h-7 text-indigo-600 animate-spin mx-auto" />
            <p className="text-sm font-semibold text-slate-800">
              Verifying your session…
            </p>
            <p className="text-xs text-slate-500">
              Checking account permissions with EventLoop.
            </p>
          </div>
        </PageContainer>
      </section>
    )
  }

  if (!isAuthenticated) {
    return (
      <Navigate
        to="/login"
        replace
        state={{
          from: location,
          message: 'Please sign in to access this page.',
        }}
      />
    )
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(role)) {
    const requiredText = allowedRoles.map((r) => ROLE_LABELS[r] || r).join(' or ')
    const ownHome = ROLE_HOME[role] || '/'

    return (
      <section className="py-12 sm:py-18">
        <PageContainer>
          <div className="max-w-xl mx-auto bg-white rounded-3xl border border-slate-200/90 p-8 sm:p-10 shadow-2xs space-y-6 text-center">
            <div className="w-14 h-14 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center mx-auto">
              <ShieldAlert className="w-7 h-7" />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-center gap-2">
                <Badge variant="rose" size="md">
                  <Lock className="w-3.5 h-3.5" />
                  <span>403 · Role Access Restricted</span>
                </Badge>
              </div>
              <h1 className="text-2xl font-bold text-slate-900">
                Access Denied for Your Account Role
              </h1>
              <p className="text-sm text-slate-600 leading-relaxed">
                Signed in as <strong>{user?.name}</strong> (
                <span className="font-semibold">{ROLE_LABELS[role] || role}</span>
                ). This section is restricted to{' '}
                <strong>{requiredText}</strong> accounts.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Button to={ownHome} variant="primary" size="md">
                <span>Go to My Dashboard</span>
              </Button>
              <Link
                to="/"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200/80 transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Marketplace Home</span>
              </Link>
            </div>
          </div>
        </PageContainer>
      </section>
    )
  }

  return children
}

export default ProtectedRoute
