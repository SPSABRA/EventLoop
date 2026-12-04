import { useState } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  ShieldCheck,
  Store,
  User,
  UserPlus,
} from 'lucide-react'
import PageContainer from '../components/ui/PageContainer.jsx'
import Button from '../components/ui/Button.jsx'
import Input from '../components/ui/Input.jsx'
import Select from '../components/ui/Select.jsx'
import Badge from '../components/ui/Badge.jsx'
import { useAuth } from '../context/useAuth.js'
import { USER_ROLES } from '../services/authService.js'

const SRI_LANKA_DISTRICTS = [
  'Colombo',
  'Gampaha',
  'Kalutara',
  'Kandy',
  'Galle',
  'Matara',
  'Kurunegala',
  'Negombo',
  'Other',
]

function getPasswordChecks(password) {
  return [
    { label: 'At least 8 characters', ok: password.length >= 8 },
    { label: 'Contains a letter', ok: /[A-Za-z]/.test(password) },
    { label: 'Contains a number', ok: /[0-9]/.test(password) },
  ]
}

function RegisterPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const navigate = useNavigate()
  const { isAuthenticated, role, registerCustomer, registerSupplier } = useAuth()

  const initialTab =
    searchParams.get('role') === USER_ROLES.SUPPLIER
      ? USER_ROLES.SUPPLIER
      : USER_ROLES.CUSTOMER

  const [accountType, setAccountType] = useState(initialTab)
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    // Customer fields
    addressLine: '',
    city: '',
    district: 'Colombo',
    postalCode: '',
    // Supplier fields
    businessName: '',
    location: '',
    description: '',
  })

  if (isAuthenticated) {
    const dest =
      role === USER_ROLES.SUPPLIER
        ? '/suppliers'
        : role === USER_ROLES.ADMIN
          ? '/admin'
          : '/account'
    return <Navigate to={dest} replace />
  }

  const isSupplier = accountType === USER_ROLES.SUPPLIER
  const passwordChecks = getPasswordChecks(form.password)

  const switchAccountType = (nextType) => {
    setAccountType(nextType)
    setError('')
    setFieldErrors({})
    setSearchParams(
      nextType === USER_ROLES.SUPPLIER ? { role: 'supplier' } : {},
      { replace: true }
    )
  }

  const setField = (key) => (e) => {
    setForm((prev) => ({ ...prev, [key]: e.target.value }))
    if (fieldErrors[key]) {
      setFieldErrors((prev) => ({ ...prev, [key]: '' }))
    }
  }

  const validate = () => {
    const errs = {}
    if (form.name.trim().length < 2) {
      errs.name = isSupplier
        ? 'Owner / contact name must be at least 2 characters.'
        : 'Full name must be at least 2 characters.'
    }
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) {
      errs.email = 'Please provide a valid email address.'
    }
    if (isSupplier) {
      if (form.businessName.trim().length < 2) {
        errs.businessName = 'Business / store name is required.'
      }
      if (!form.location.trim()) {
        errs.location = 'Business city or location is required.'
      }
      if (!/^\+?[0-9 ()-]{7,20}$/.test(form.phone.trim())) {
        errs.phone = 'A valid business contact phone is required.'
      }
    } else if (form.phone.trim() && !/^\+?[0-9 ()-]{7,20}$/.test(form.phone.trim())) {
      errs.phone = 'Enter a valid phone number.'
    }

    if (!passwordChecks.every((c) => c.ok)) {
      errs.password = 'Password must meet all requirements below.'
    }
    if (form.password !== form.confirmPassword) {
      errs.confirmPassword = 'Passwords do not match.'
    }

    setFieldErrors(errs)
    return Object.keys(errs).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (!validate()) {
      setError('Please fix the highlighted fields before continuing.')
      return
    }

    setSubmitting(true)
    const res = isSupplier
      ? await registerSupplier({
          name: form.name.trim(),
          email: form.email.trim(),
          phone: form.phone.trim(),
          password: form.password,
          businessName: form.businessName.trim(),
          location: form.location.trim(),
          description: form.description.trim(),
        })
      : await registerCustomer({
          name: form.name.trim(),
          email: form.email.trim(),
          phone: form.phone.trim(),
          password: form.password,
          addressLine: form.addressLine.trim(),
          city: form.city.trim(),
          district: form.district,
          postalCode: form.postalCode.trim(),
        })
    setSubmitting(false)

    if (!res.ok) {
      setError(res.error)
      return
    }

    navigate(isSupplier ? '/suppliers' : '/account', { replace: true })
  }

  return (
    <section className="py-12 sm:py-16">
      <PageContainer>
        <div className="max-w-2xl mx-auto bg-white rounded-3xl border border-slate-200/90 p-7 sm:p-10 shadow-2xs space-y-6">
          <div className="space-y-2 text-center">
            <Badge variant="indigo" size="md">
              <UserPlus className="w-3.5 h-3.5" />
              <span>Account Onboarding</span>
            </Badge>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              Create Your EventLoop Account
            </h1>
            <p className="text-sm text-slate-600 max-w-lg mx-auto">
              Register as a customer to buy and rent event essentials, or apply
              as a supplier partner to list your inventory.
            </p>
          </div>

          {/* Account Type Switcher */}
          <div
            role="tablist"
            aria-label="Registration account type"
            className="grid grid-cols-2 gap-2 p-1.5 bg-slate-100/90 rounded-2xl border border-slate-200/70"
          >
            <button
              type="button"
              role="tab"
              aria-selected={!isSupplier}
              onClick={() => switchAccountType(USER_ROLES.CUSTOMER)}
              className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                !isSupplier
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/80'
              }`}
            >
              <User className="w-4 h-4" />
              <span>Customer Account</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={isSupplier}
              onClick={() => switchAccountType(USER_ROLES.SUPPLIER)}
              className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                isSupplier
                  ? 'bg-violet-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/80'
              }`}
            >
              <Store className="w-4 h-4" />
              <span>Supplier Partner</span>
            </button>
          </div>

          {/* Approved Supplier Registration Flow Banner */}
          {isSupplier && (
            <div className="p-4 rounded-2xl bg-violet-50/80 border border-violet-200/80 space-y-2 text-xs text-violet-950">
              <div className="flex items-center gap-2 font-bold text-violet-900">
                <ShieldCheck className="w-4 h-4 text-violet-600 shrink-0" />
                <span>Approved Supplier Registration Flow</span>
              </div>
              <p className="text-violet-900/90 leading-relaxed">
                New supplier accounts start with status{' '}
                <strong>Pending Review</strong>. Once an EventLoop
                administrator reviews and verifies your business details, your
                status updates to <strong>Verified</strong> and your listings
                become active on the marketplace.
              </p>
            </div>
          )}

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
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                id="register-name"
                label={isSupplier ? 'Owner / Contact Name' : 'Full Name'}
                placeholder={isSupplier ? 'e.g., Kasun Silva' : 'e.g., Nimali Perera'}
                value={form.name}
                onChange={setField('name')}
                error={fieldErrors.name}
                required
              />
              <Input
                id="register-email"
                type="email"
                label={isSupplier ? 'Account & Business Email' : 'Email Address'}
                placeholder="you@example.com"
                autoComplete="email"
                value={form.email}
                onChange={setField('email')}
                error={fieldErrors.email}
                required
              />
            </div>

            {isSupplier ? (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    id="register-business-name"
                    label="Business / Store Name"
                    placeholder="e.g., Festive Fiesta Supplies"
                    value={form.businessName}
                    onChange={setField('businessName')}
                    error={fieldErrors.businessName}
                    required
                  />
                  <Input
                    id="register-location"
                    label="Business Location"
                    placeholder="e.g., Colombo 03, Kandy, Galle"
                    value={form.location}
                    onChange={setField('location')}
                    error={fieldErrors.location}
                    required
                  />
                </div>
                <Input
                  id="register-phone"
                  type="tel"
                  label="Business Contact Phone"
                  placeholder="+94 11 250 9999"
                  value={form.phone}
                  onChange={setField('phone')}
                  error={fieldErrors.phone}
                  required
                />
                <div className="space-y-1.5">
                  <label
                    htmlFor="register-description"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Store Description (Optional)
                  </label>
                  <textarea
                    id="register-description"
                    rows={3}
                    placeholder="Describe the event equipment, decor, sound systems, or furniture your business supplies…"
                    value={form.description}
                    onChange={setField('description')}
                    className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-white text-slate-900 placeholder:text-slate-400 border border-slate-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none resize-y"
                  />
                </div>
              </>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    id="register-phone"
                    type="tel"
                    label="Contact Phone (Optional)"
                    placeholder="+94 77 000 0000"
                    value={form.phone}
                    onChange={setField('phone')}
                    error={fieldErrors.phone}
                  />
                  <Select
                    id="register-district"
                    label="District"
                    value={form.district}
                    onChange={setField('district')}
                    options={SRI_LANKA_DISTRICTS}
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="sm:col-span-2">
                    <Input
                      id="register-address-line"
                      label="Default Address Line (Optional)"
                      placeholder="12 Flower Road"
                      value={form.addressLine}
                      onChange={setField('addressLine')}
                    />
                  </div>
                  <Input
                    id="register-city"
                    label="City (Optional)"
                    placeholder="Colombo"
                    value={form.city}
                    onChange={setField('city')}
                  />
                </div>
              </>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="register-password"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="register-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="Create a strong password"
                    value={form.password}
                    onChange={setField('password')}
                    className={`w-full px-3.5 py-2.5 pr-11 rounded-xl text-sm bg-white text-slate-900 placeholder:text-slate-400 border transition-colors focus:outline-none focus:ring-2 ${
                      fieldErrors.password
                        ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20'
                        : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20'
                    }`}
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
                {fieldErrors.password && (
                  <p className="text-xs text-rose-600 font-medium">
                    {fieldErrors.password}
                  </p>
                )}
              </div>

              <Input
                id="register-confirm-password"
                type={showPassword ? 'text' : 'password'}
                label="Confirm Password"
                autoComplete="new-password"
                placeholder="Re-enter password"
                value={form.confirmPassword}
                onChange={setField('confirmPassword')}
                error={fieldErrors.confirmPassword}
                required
              />
            </div>

            {/* Password strength checklist */}
            <div className="flex flex-wrap items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200/80 text-xs">
              {passwordChecks.map((check) => (
                <span
                  key={check.label}
                  className={`inline-flex items-center gap-1.5 font-medium ${
                    check.ok ? 'text-emerald-700' : 'text-slate-500'
                  }`}
                >
                  <CheckCircle2
                    className={`w-3.5 h-3.5 ${
                      check.ok ? 'text-emerald-600' : 'text-slate-300'
                    }`}
                  />
                  {check.label}
                </span>
              ))}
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
                  <span>Creating Account…</span>
                </>
              ) : (
                <>
                  <span>
                    {isSupplier
                      ? 'Submit Supplier Application'
                      : 'Create Customer Account'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </Button>
          </form>

          <div className="pt-4 border-t border-slate-100 text-center text-xs text-slate-600">
            Already have an account?{' '}
            <Link
              to="/login"
              className="font-semibold text-indigo-600 hover:text-indigo-700"
            >
              Sign in here
            </Link>
          </div>
        </div>
      </PageContainer>
    </section>
  )
}

export default RegisterPage
