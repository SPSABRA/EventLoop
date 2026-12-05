import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  ShieldCheck,
  Store,
  User,
  Users,
} from 'lucide-react'
import PageContainer from '../components/ui/PageContainer.jsx'
import Button from '../components/ui/Button.jsx'
import Input from '../components/ui/Input.jsx'
import Badge from '../components/ui/Badge.jsx'
import { useAuth } from '../context/useAuth.js'
import { USER_ROLES } from '../services/authService.js'

const PORTAL_OPTIONS = [
  { id: 'any', label: 'Any Account', icon: Users },
  { id: USER_ROLES.CUSTOMER, label: 'Customer', icon: User },
  { id: USER_ROLES.SUPPLIER, label: 'Supplier', icon: Store },
  { id: USER_ROLES.ADMIN, label: 'Admin', icon: ShieldCheck },
]

const ROLE_DESTINATION = {
  [USER_ROLES.CUSTOMER]: '/account',
  [USER_ROLES.SUPPLIER]: '/suppliers',
  [USER_ROLES.ADMIN]: '/admin',
}

function LoginPage() {
  const { isAuthenticated, role, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [portalRole, setPortalRole] = useState('any')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const redirectNotice = location.state?.message || ''
  const fromPath = location.state?.from?.pathname

  if (isAuthenticated) {
    return <Navigate to={ROLE_DESTINATION[role] || '/'} replace />
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    const trimmedEmail = email.trim()
    if (!trimmedEmail || !/^\S+@\S+\.\S+$/.test(trimmedEmail)) {
      setError('Please enter a valid email address.')
      return
    }
    if (!password) {
      setError('Please enter your password.')
      return
    }

    setSubmitting(true)
    const res = await login({
      email: trimmedEmail,
      password,
      ...(portalRole !== 'any' ? { expectedRole: portalRole } : {}),
    })
    setSubmitting(false)

    if (!res.ok) {
      setError(res.error)
      return
    }

    const signedInRole = res.data?.user?.role
    const fallbackTarget = ROLE_DESTINATION[signedInRole] || '/'
    const target =
      fromPath &&
      fromPath !== '/login' &&
      fromPath !== '/register'
        ? fromPath
        : fallbackTarget

    navigate(target, { replace: true })
  }

  return (
    <section className="py-12 sm:py-16">
      <PageContainer>
        <div className="max-w-lg mx-auto bg-white rounded-3xl border border-slate-200/90 p-7 sm:p-10 shadow-2xs space-y-6">
          <div className="space-y-2 text-center">
            <Badge variant="indigo" size="md">
              <Lock className="w-3.5 h-3.5" />
              <span>EventLoop Authentication</span>
            </Badge>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              Sign In to EventLoop
            </h1>
            <p className="text-sm text-slate-600">
              Access your customer orders, supplier portal, or platform
              administration dashboard.
            </p>
          </div>

          {redirectNotice && !error && (
            <div className="p-3.5 rounded-2xl bg-indigo-50 border border-indigo-200 text-xs text-indigo-900 font-medium">
              {redirectNotice}
            </div>
          )}

          {/* Optional portal role selector */}
          <div className="space-y-1.5">
            <span className="block text-xs font-semibold text-slate-700">
              Account Portal
            </span>
            <div
              role="tablist"
              aria-label="Account portal filter"
              className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1 bg-slate-100/90 rounded-2xl border border-slate-200/70"
            >
              {PORTAL_OPTIONS.map((opt) => {
                const Icon = opt.icon
                const active = portalRole === opt.id
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setPortalRole(opt.id)}
                    className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-white/70'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span>{opt.label}</span>
                  </button>
                )
              })}
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-900 flex items-start gap-2.5"
            >
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span className="font-medium">{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <Input
              id="login-email"
              type="email"
              label="Email Address"
              placeholder="you@example.com"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            <div className="space-y-1.5">
              <label
                htmlFor="login-password"
                className="block text-xs font-semibold text-slate-700"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 pr-11 rounded-xl text-sm bg-white text-slate-900 placeholder:text-slate-400 border border-slate-200 transition-colors focus:outline-none focus:ring-2 focus:border-indigo-500 focus:ring-indigo-500/20"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              disabled={submitting}
              className="w-full"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Signing In…</span>
                </>
              ) : (
                <>
                  <span>Sign In</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </Button>
          </form>

          <div className="pt-4 border-t border-slate-100 space-y-2 text-center text-xs text-slate-600">
            <p>
              New to EventLoop?{' '}
              <Link
                to="/register"
                className="font-semibold text-indigo-600 hover:text-indigo-700"
              >
                Create a Customer Account
              </Link>{' '}
              or{' '}
              <Link
                to="/register?role=supplier"
                className="font-semibold text-violet-600 hover:text-violet-700"
              >
                Register as a Supplier
              </Link>
            </p>
            <p className="text-[11px] text-slate-400">
              Administrator accounts are provisioned offline per platform security policy.
            </p>
          </div>
        </div>
      </PageContainer>
    </section>
  )
}

export default LoginPage
