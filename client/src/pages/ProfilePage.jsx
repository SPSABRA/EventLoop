import { useState } from 'react'
import {
  AlertTriangle,
  Calendar,
  Check,
  KeyRound,
  Loader2,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  UserCog,
} from 'lucide-react'
import PageContainer from '../components/ui/PageContainer.jsx'
import SectionHeading from '../components/ui/SectionHeading.jsx'
import Button from '../components/ui/Button.jsx'
import Input from '../components/ui/Input.jsx'
import Badge from '../components/ui/Badge.jsx'
import { useAuth } from '../context/useAuth.js'
import { USER_ROLES } from '../services/authService.js'
import { formatDisplayDate, getNameInitials } from '../utils/orderUtils.js'

const ROLE_LABELS = {
  [USER_ROLES.CUSTOMER]: 'Customer',
  [USER_ROLES.SUPPLIER]: 'Supplier',
  [USER_ROLES.ADMIN]: 'Administrator',
}

function ProfilePage() {
  const { user, supplierProfile, role, updateProfile, changePassword } = useAuth()
  const isSupplier = role === USER_ROLES.SUPPLIER
  const isCustomer = role === USER_ROLES.CUSTOMER

  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    addressLine: user?.addressLine || user?.address || '',
    city: user?.city || '',
    district: user?.district || '',
    postalCode: user?.postalCode || '',
    businessName: supplierProfile?.businessName || '',
    description: supplierProfile?.description || '',
  })
  const [savingProfile, setSavingProfile] = useState(false)
  const [profileMessage, setProfileMessage] = useState('')
  const [profileError, setProfileError] = useState('')

  const [pwForm, setPwForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  })
  const [savingPw, setSavingPw] = useState(false)
  const [pwMessage, setPwMessage] = useState('')
  const [pwError, setPwError] = useState('')

  const handleSaveProfile = async (e) => {
    e.preventDefault()
    setProfileError('')
    setProfileMessage('')

    if (profileForm.name.trim().length < 2) {
      setProfileError('Name must be at least 2 characters.')
      return
    }

    setSavingProfile(true)
    const payload = {
      name: profileForm.name.trim(),
      phone: profileForm.phone.trim(),
      ...(isCustomer
        ? {
            email: profileForm.email.trim(),
            address: {
              addressLine: profileForm.addressLine.trim(),
              city: profileForm.city.trim(),
              district: profileForm.district.trim(),
              postalCode: profileForm.postalCode.trim(),
            },
          }
        : {}),
      ...(isSupplier
        ? {
            businessName: profileForm.businessName.trim(),
            businessEmail: profileForm.email.trim(),
            description: profileForm.description.trim(),
          }
        : {}),
      ...(role === USER_ROLES.ADMIN ? { email: profileForm.email.trim() } : {}),
    }

    const res = await updateProfile(payload)
    setSavingProfile(false)
    if (!res.ok) {
      setProfileError(res.error)
      return
    }
    setProfileMessage('Profile information updated successfully.')
  }

  const handlePasswordChange = async (e) => {
    e.preventDefault()
    setPwError('')
    setPwMessage('')

    if (!pwForm.currentPassword || !pwForm.newPassword) {
      setPwError('Enter your current password and a new password.')
      return
    }
    if (pwForm.newPassword.length < 8 || !/[A-Za-z]/.test(pwForm.newPassword) || !/[0-9]/.test(pwForm.newPassword)) {
      setPwError('New password must be at least 8 characters and include both letters and numbers.')
      return
    }
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      setPwError('New password and confirmation do not match.')
      return
    }

    setSavingPw(true)
    const res = await changePassword({
      currentPassword: pwForm.currentPassword,
      newPassword: pwForm.newPassword,
    })
    setSavingPw(false)
    if (!res.ok) {
      setPwError(res.error)
      return
    }
    setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' })
    setPwMessage('Password updated. Older sessions have been signed out.')
  }

  return (
    <section className="py-10 sm:py-14">
      <PageContainer className="space-y-8 max-w-4xl">
        <SectionHeading
          eyebrow="Account Settings"
          title="Profile & Security"
          description="Manage your EventLoop account details, contact information, and password."
        />

        {/* Identity summary */}
        <div className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-2xs flex flex-col sm:flex-row sm:items-center gap-5 bg-gradient-to-r from-indigo-50/60 to-violet-50/40">
          <span className="w-16 h-16 rounded-2xl bg-indigo-600 text-white flex items-center justify-center text-xl font-bold shadow-md shrink-0">
            {getNameInitials(user?.name || 'U')}
          </span>
          <div className="flex-1 min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-bold text-slate-900">{user?.name}</h2>
              <Badge variant="indigo" size="sm">
                {ROLE_LABELS[role] || role}
              </Badge>
              <Badge variant="emerald" size="sm">
                {user?.status || 'Active'}
              </Badge>
              {isSupplier && supplierProfile && (
                <Badge
                  variant={supplierProfile.status === 'Verified' ? 'emerald' : 'amber'}
                  size="sm"
                >
                  {supplierProfile.status}
                </Badge>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-indigo-500" />
                {user?.email}
              </span>
              {user?.phone && (
                <span className="inline-flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-indigo-500" />
                  {user.phone}
                </span>
              )}
              {(user?.city || supplierProfile?.location) && (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-indigo-500" />
                  {supplierProfile?.location || user.city}
                </span>
              )}
              {user?.memberSince && (
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-indigo-500" />
                  Member since {formatDisplayDate(user.memberSince)}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Profile Information Form */}
        <form
          onSubmit={handleSaveProfile}
          className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-2xs space-y-5"
        >
          <div className="flex items-center gap-2 text-base font-bold text-slate-900">
            <UserCog className="w-5 h-5 text-indigo-600" />
            <h2>Personal & Account Details</h2>
          </div>

          {profileError && (
            <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-900 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{profileError}</span>
            </div>
          )}
          {profileMessage && (
            <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center gap-2 font-medium">
              <Check className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{profileMessage}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              id="prof-name"
              label={isSupplier ? 'Owner / Contact Name' : 'Full Name'}
              value={profileForm.name}
              onChange={(e) => setProfileForm((p) => ({ ...p, name: e.target.value }))}
            />
            <Input
              id="prof-email"
              type="email"
              label={isSupplier ? 'Business Contact Email' : 'Email Address'}
              value={profileForm.email}
              onChange={(e) => setProfileForm((p) => ({ ...p, email: e.target.value }))}
            />
            <Input
              id="prof-phone"
              label="Contact Phone"
              value={profileForm.phone}
              onChange={(e) => setProfileForm((p) => ({ ...p, phone: e.target.value }))}
            />

            {isCustomer && (
              <>
                <Input
                  id="prof-city"
                  label="City"
                  value={profileForm.city}
                  onChange={(e) => setProfileForm((p) => ({ ...p, city: e.target.value }))}
                />
                <Input
                  id="prof-district"
                  label="District"
                  value={profileForm.district}
                  onChange={(e) => setProfileForm((p) => ({ ...p, district: e.target.value }))}
                />
                <Input
                  id="prof-postal"
                  label="Postal Code"
                  value={profileForm.postalCode}
                  onChange={(e) => setProfileForm((p) => ({ ...p, postalCode: e.target.value }))}
                />
                <div className="sm:col-span-2">
                  <Input
                    id="prof-address"
                    label="Default Address Line"
                    value={profileForm.addressLine}
                    onChange={(e) =>
                      setProfileForm((p) => ({ ...p, addressLine: e.target.value }))
                    }
                  />
                </div>
              </>
            )}

            {isSupplier && (
              <>
                <Input
                  id="prof-biz-name"
                  label="Business Name"
                  value={profileForm.businessName}
                  onChange={(e) =>
                    setProfileForm((p) => ({ ...p, businessName: e.target.value }))
                  }
                />
                <div className="sm:col-span-2">
                  <label
                    htmlFor="prof-description"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    Store Description
                  </label>
                  <textarea
                    id="prof-description"
                    rows={3}
                    value={profileForm.description}
                    onChange={(e) =>
                      setProfileForm((p) => ({ ...p, description: e.target.value }))
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-white text-slate-900 border border-slate-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none resize-y"
                  />
                </div>
              </>
            )}
          </div>

          <div className="flex justify-end">
            <Button type="submit" variant="primary" size="md" disabled={savingProfile}>
              {savingProfile ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Saving…</span>
                </>
              ) : (
                <>
                  <Check className="w-4 h-4" />
                  <span>Save Profile</span>
                </>
              )}
            </Button>
          </div>
        </form>

        {/* Password Change Form */}
        <form
          onSubmit={handlePasswordChange}
          className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-2xs space-y-5"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-base font-bold text-slate-900">
              <KeyRound className="w-5 h-5 text-indigo-600" />
              <h2>Change Password</h2>
            </div>
            <Badge variant="slate" size="sm">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>Bcrypt Protected</span>
            </Badge>
          </div>

          {pwError && (
            <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-900 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{pwError}</span>
            </div>
          )}
          {pwMessage && (
            <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center gap-2 font-medium">
              <Check className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{pwMessage}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Input
              id="pw-current"
              type="password"
              label="Current Password"
              autoComplete="current-password"
              value={pwForm.currentPassword}
              onChange={(e) =>
                setPwForm((p) => ({ ...p, currentPassword: e.target.value }))
              }
            />
            <Input
              id="pw-new"
              type="password"
              label="New Password"
              autoComplete="new-password"
              value={pwForm.newPassword}
              onChange={(e) =>
                setPwForm((p) => ({ ...p, newPassword: e.target.value }))
              }
            />
            <Input
              id="pw-confirm"
              type="password"
              label="Confirm New Password"
              autoComplete="new-password"
              value={pwForm.confirmPassword}
              onChange={(e) =>
                setPwForm((p) => ({ ...p, confirmPassword: e.target.value }))
              }
            />
          </div>

          <div className="flex justify-end">
            <Button type="submit" variant="secondary" size="md" disabled={savingPw}>
              {savingPw ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Updating…</span>
                </>
              ) : (
                <>
                  <KeyRound className="w-4 h-4" />
                  <span>Update Password</span>
                </>
              )}
            </Button>
          </div>
        </form>
      </PageContainer>
    </section>
  )
}

export default ProfilePage
