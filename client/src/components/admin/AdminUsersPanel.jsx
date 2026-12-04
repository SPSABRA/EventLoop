import { useMemo, useState } from 'react'
import { AlertTriangle, Search, ShieldOff, UserCheck, Users } from 'lucide-react'
import Input from '../ui/Input.jsx'
import Select from '../ui/Select.jsx'
import Button from '../ui/Button.jsx'
import Badge from '../ui/Badge.jsx'
import {
  getUsers,
  setUserStatus,
  USER_ROLES,
  USER_STATUSES,
} from '../../services/adminService.js'
import { updateAdminUserStatus } from '../../services/authService.js'
import { formatDisplayDate, getNameInitials } from '../../utils/orderUtils.js'

const ROLE_VARIANTS = {
  [USER_ROLES.CUSTOMER]: 'indigo',
  [USER_ROLES.SUPPLIER]: 'violet',
  [USER_ROLES.ADMIN]: 'slateSolid',
}

const ROLE_FILTERS = ['All', USER_ROLES.CUSTOMER, USER_ROLES.SUPPLIER, USER_ROLES.ADMIN]

/**
 * Platform user management table for the administrator dashboard.
 */
function AdminUsersPanel({ onChange }) {
  const [roleFilter, setRoleFilter] = useState('All')
  const [query, setQuery] = useState('')
  const [actionError, setActionError] = useState('')
  const [busyId, setBusyId] = useState('')

  // Read-through on every render: cheap localStorage lookup, always fresh
  // after parent/admin actions (the parent re-renders via its refresh tick).
  const users = getUsers()

  const filtered = useMemo(() => {
    const byRole =
      roleFilter === 'All' ? users : users.filter((u) => u.role === roleFilter)
    const q = query.trim().toLowerCase()
    if (!q) return byRole
    return byRole.filter((u) =>
      `${u.name} ${u.email} ${u.location}`.toLowerCase().includes(q)
    )
  }, [users, roleFilter, query])

  const handleToggleStatus = async (user) => {
    const nextStatus =
      user.status === USER_STATUSES.ACTIVE
        ? USER_STATUSES.SUSPENDED
        : USER_STATUSES.ACTIVE
    setActionError('')
    setBusyId(user.id)
    const res = await updateAdminUserStatus(user.userId || user.id, nextStatus)
    setBusyId('')
    if (!res.ok) {
      setActionError(res.error)
      return
    }
    setUserStatus(user.id, nextStatus)
    onChange?.()
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4 bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs">
        <div>
          <h3 className="text-lg font-bold text-slate-900">
            Platform User Management
          </h3>
          <p className="text-xs text-slate-500">
            Suspend or re-activate customer, supplier, and administrator
            accounts. Role-based access is enforced by the authentication API.
          </p>
        </div>
        <div className="flex flex-wrap items-end gap-3 w-full sm:w-auto">
          <div className="w-full sm:w-48">
            <Select
              id="admin-role-filter"
              label="Role"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              options={ROLE_FILTERS}
            />
          </div>
          <div className="w-full sm:w-56">
            <Input
              id="admin-user-search"
              label="Search"
              placeholder="Name, email, city…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
        </div>
      </div>

      {actionError && (
        <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-900 flex items-center gap-2 font-medium">
          <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <Users className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="text-sm font-semibold text-slate-700">
              No users match your filters
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {filtered.map((user) => (
              <li
                key={user.id}
                className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-3.5"
              >
                <span className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-700 flex items-center justify-center text-xs font-bold shrink-0">
                  {getNameInitials(user.name)}
                </span>

                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-bold text-slate-900 truncate">
                      {user.name}
                    </p>
                    <Badge
                      variant={ROLE_VARIANTS[user.role] || 'slate'}
                      size="sm"
                    >
                      {user.role}
                    </Badge>
                    <Badge
                      variant={user.status === USER_STATUSES.ACTIVE ? 'emerald' : 'rose'}
                      size="sm"
                    >
                      {user.status}
                    </Badge>
                  </div>
                  <p className="text-[11px] text-slate-500 truncate">
                    {user.email} · {user.phone} · {user.location} · joined{' '}
                    {formatDisplayDate(user.memberSince)}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {user.role === USER_ROLES.SUPPLIER && (
                    <Badge variant="slate" size="sm">
                      {user.listingCount} listing{user.listingCount !== 1 ? 's' : ''}
                    </Badge>
                  )}
                  {user.role !== USER_ROLES.ADMIN && (
                    <Button
                      variant={user.status === USER_STATUSES.ACTIVE ? 'secondary' : 'primary'}
                      size="sm"
                      disabled={busyId === user.id}
                      onClick={() => handleToggleStatus(user)}
                    >
                      {user.status === USER_STATUSES.ACTIVE ? (
                        <>
                          <ShieldOff className="w-3.5 h-3.5 text-rose-600" />
                          <span>Suspend</span>
                        </>
                      ) : (
                        <>
                          <UserCheck className="w-3.5 h-3.5" />
                          <span>Re-activate</span>
                        </>
                      )}
                    </Button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <p className="text-[11px] text-slate-400 flex items-center gap-1.5">
        <Search className="w-3 h-3" />
        Admin accounts are managed offline per the security policy.
      </p>
    </div>
  )
}

export default AdminUsersPanel
