import { useState } from 'react'
import {
  AlertTriangle,
  BadgeCheck,
  MapPin,
  ShieldOff,
  Store,
  UserCheck,
} from 'lucide-react'
import Button from '../ui/Button.jsx'
import Badge from '../ui/Badge.jsx'
import StatCard from '../ui/StatCard.jsx'
import StarRating from '../ui/StarRating.jsx'
import {
  getSupplierRecords,
  setSupplierVerification,
  setUserStatus,
  USER_STATUSES,
} from '../../services/adminService.js'
import { SUPPLIER_STATUSES } from '../../services/supplierService.js'
import {
  updateAdminUserStatus,
  updateSupplierVerificationStatus,
} from '../../services/authService.js'
import { formatDisplayDate } from '../../utils/orderUtils.js'

/**
 * Supplier oversight panel: verification queue, listing counts, and
 * account suspension controls for the administrator dashboard.
 */
function AdminSuppliersPanel({ onChange }) {
  const [actionError, setActionError] = useState('')
  const [busyId, setBusyId] = useState('')

  // Read-through on every render (cheap localStorage lookup, always fresh
  // after admin actions re-render the parent via its refresh tick).
  const suppliers = getSupplierRecords()

  const pending = suppliers.filter(
    (s) => s.verification === SUPPLIER_STATUSES.PENDING_REVIEW
  )
  const verified = suppliers.filter(
    (s) => s.verification === SUPPLIER_STATUSES.VERIFIED
  )

  const handleVerify = async (supplier) => {
    setActionError('')
    setBusyId(supplier.id)
    const res = await updateSupplierVerificationStatus(
      supplier.id,
      SUPPLIER_STATUSES.VERIFIED
    )
    setBusyId('')
    if (!res.ok) {
      setActionError(res.error)
      return
    }
    setSupplierVerification(supplier.id, SUPPLIER_STATUSES.VERIFIED)
    onChange?.()
  }

  const handleToggleAccountStatus = async (supplier, nextStatus) => {
    setActionError('')
    setBusyId(supplier.id)
    const res = await updateAdminUserStatus(
      supplier.userId || supplier.id,
      nextStatus
    )
    setBusyId('')
    if (!res.ok) {
      setActionError(res.error)
      return
    }
    setUserStatus(supplier.id, nextStatus)
    onChange?.()
  }

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          label="Total Suppliers"
          value={suppliers.length}
          sub={`${verified.length} verified partners`}
          icon={Store}
          tone="indigo"
        />
        <StatCard
          label="Pending Verification"
          value={pending.length}
          sub="Applications awaiting review"
          icon={BadgeCheck}
          tone="amber"
        />
        <StatCard
          label="Suspended Suppliers"
          value={
            suppliers.filter((s) => s.accountStatus === USER_STATUSES.SUSPENDED)
              .length
          }
          sub="Temporarily disabled accounts"
          icon={ShieldOff}
          tone="rose"
        />
      </div>

      {actionError && (
        <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-900 flex items-center gap-2 font-medium">
          <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

      <div className="space-y-4">
        {suppliers.map((supplier) => (
          <article
            key={supplier.id}
            className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs"
          >
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="text-sm font-bold text-slate-900">
                    {supplier.name}
                  </h4>
                  <Badge
                    variant={
                      supplier.verification === SUPPLIER_STATUSES.VERIFIED
                        ? 'emerald'
                        : 'amber'
                    }
                    size="sm"
                  >
                    {supplier.verification}
                  </Badge>
                  <Badge
                    variant={
                      supplier.accountStatus === USER_STATUSES.ACTIVE
                        ? 'indigo'
                        : 'rose'
                    }
                    size="sm"
                  >
                    Account: {supplier.accountStatus}
                  </Badge>
                </div>
                <p className="text-xs text-slate-600">
                  {supplier.ownerName} · {supplier.email} · {supplier.phone}
                </p>
                <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-indigo-500" />
                    {supplier.location}
                  </span>
                  <StarRating
                    rating={supplier.rating || 0}
                    reviewCount={supplier.reviewCount}
                    size="w-3 h-3"
                  />
                  <span>Partner since {formatDisplayDate(supplier.joinedDate)}</span>
                  <span>{supplier.listingCount} active listing(s)</span>
                </p>
                <p className="text-[11px] text-slate-500 leading-relaxed max-w-2xl pt-0.5">
                  {supplier.description}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {supplier.verification === SUPPLIER_STATUSES.PENDING_REVIEW && (
                  <Button
                    variant="primary"
                    size="sm"
                    disabled={busyId === supplier.id}
                    onClick={() => handleVerify(supplier)}
                  >
                    <BadgeCheck className="w-3.5 h-3.5" />
                    <span>Verify Supplier</span>
                  </Button>
                )}
                {supplier.accountStatus === USER_STATUSES.ACTIVE ? (
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={busyId === supplier.id}
                    onClick={() =>
                      handleToggleAccountStatus(supplier, USER_STATUSES.SUSPENDED)
                    }
                  >
                    <ShieldOff className="w-3.5 h-3.5 text-rose-600" />
                    <span>Suspend</span>
                  </Button>
                ) : (
                  <Button
                    variant="primary"
                    size="sm"
                    disabled={busyId === supplier.id}
                    onClick={() =>
                      handleToggleAccountStatus(supplier, USER_STATUSES.ACTIVE)
                    }
                  >
                    <UserCheck className="w-3.5 h-3.5" />
                    <span>Re-activate</span>
                  </Button>
                )}
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  )
}

export default AdminSuppliersPanel
