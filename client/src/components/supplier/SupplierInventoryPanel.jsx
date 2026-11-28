import { useMemo, useState } from 'react'
import {
  AlertTriangle,
  Banknote,
  Check,
  Clock,
  Pencil,
  Plus,
  Power,
  Search,
  Trash2,
  X,
} from 'lucide-react'
import Button from '../ui/Button.jsx'
import Input from '../ui/Input.jsx'
import Select from '../ui/Select.jsx'
import Textarea from '../ui/Textarea.jsx'
import Badge from '../ui/Badge.jsx'
import { formatLKR } from '../../utils/orderUtils.js'
import {
  addListing,
  updateListing,
  removeListing,
  setListingStatus,
} from '../../services/supplierService.js'
import { MARKETPLACE_CATEGORIES } from '../../data/marketplaceData.js'

const CONDITION_OPTIONS = ['New', 'Used - Like New', 'Used - Good']
const MODE_OPTIONS = [
  { value: 'Purchase', label: 'Purchase only' },
  { value: 'Rental', label: 'Rental only' },
  { value: 'Purchase & Rental', label: 'Purchase & Rental' },
]

const EMPTY_FORM = {
  name: '',
  category: MARKETPLACE_CATEGORIES[0].name,
  condition: CONDITION_OPTIONS[0],
  transactionType: 'Purchase',
  purchasePrice: '',
  stock: '',
  dailyRate: '',
  depositPerUnit: '',
  totalStock: '',
  shortDescription: '',
}

/**
 * Supplier listing management: searchable inventory table plus an inline
 * add/edit form. Temporary local persistence until M04 catalogue and M07
 * product endpoints land.
 */
function SupplierInventoryPanel({ supplier, inventory, onChange }) {
  const [query, setQuery] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [formError, setFormError] = useState('')
  const [confirmDeleteId, setConfirmDeleteId] = useState(null)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return inventory
    return inventory.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
    )
  }, [inventory, query])

  const openAddForm = () => {
    setForm(EMPTY_FORM)
    setEditingId(null)
    setFormError('')
    setFormOpen(true)
  }

  const openEditForm = (listing) => {
    setForm({
      name: listing.name,
      category: listing.category,
      condition: listing.condition,
      transactionType: listing.transactionType,
      purchasePrice: listing.purchasePrice?.toString() || '',
      stock: listing.stock?.toString() || '',
      dailyRate: listing.rental?.dailyRate?.toString() || '',
      depositPerUnit: listing.rental?.depositPerUnit?.toString() || '',
      totalStock: listing.rental?.totalStock?.toString() || '',
      shortDescription: listing.shortDescription || '',
    })
    setEditingId(listing.id)
    setFormError('')
    setFormOpen(true)
  }

  const handleSubmit = () => {
    setFormError('')

    if (editingId) {
      const res = updateListing(editingId, {
        name: form.name.trim(),
        category: form.category,
        condition: form.condition,
        purchasePrice: form.purchasePrice ? Number(form.purchasePrice) : null,
        stock: form.stock === '' ? null : Number(form.stock),
        rental: form.dailyRate
          ? {
              dailyRate: Number(form.dailyRate),
              depositPerUnit: Number(form.depositPerUnit) || 0,
              totalStock: Number(form.totalStock) || 1,
            }
          : null,
        shortDescription: form.shortDescription.trim(),
      })
      if (!res.ok) {
        setFormError(res.error)
        return
      }
    } else {
      const res = addListing(supplier, form)
      if (!res.ok) {
        setFormError(res.error)
        return
      }
    }

    setForm(EMPTY_FORM)
    setEditingId(null)
    setFormOpen(false)
    onChange?.()
  }

  const handleToggleStatus = (listing) => {
    setListingStatus(listing.id, !listing.active)
    onChange?.()
  }

  const handleDelete = (listingId) => {
    removeListing(listingId)
    setConfirmDeleteId(null)
    onChange?.()
  }

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-wrap items-end justify-between gap-4 bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs">
        <div className="flex-1 min-w-56">
          <Input
            id="inventory-search"
            label="Search listings"
            placeholder="Product name or category…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <Button
          variant={formOpen ? 'secondary' : 'primary'}
          size="md"
          onClick={() => (formOpen ? setFormOpen(false) : openAddForm())}
        >
          {formOpen ? (
            <>
              <X className="w-4 h-4" />
              <span>Close Form</span>
            </>
          ) : (
            <>
              <Plus className="w-4 h-4" />
              <span>Add New Listing</span>
            </>
          )}
        </Button>
      </div>

      {/* Add / Edit form */}
      {formOpen && (
        <div className="bg-white rounded-2xl border border-indigo-200/80 p-5 sm:p-6 shadow-2xs space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-base font-bold text-slate-900">
              {editingId ? 'Edit Listing' : 'Create New Listing'}
            </h3>
            <Badge variant="indigo" size="sm">
              {supplier.name}
            </Badge>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <Input
                id="listing-name"
                label="Listing Name"
                placeholder="e.g., Ivory Linen Table Runners (Set of 20)"
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              />
            </div>
            <Select
              id="listing-category"
              label="Category"
              value={form.category}
              onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
              options={MARKETPLACE_CATEGORIES.map((c) => c.name)}
            />
            <Select
              id="listing-condition"
              label="Condition"
              value={form.condition}
              onChange={(e) => setForm((p) => ({ ...p, condition: e.target.value }))}
              options={CONDITION_OPTIONS}
            />
            <Select
              id="listing-mode"
              label="Listing Mode"
              value={form.transactionType}
              onChange={(e) =>
                setForm((p) => ({ ...p, transactionType: e.target.value }))
              }
              options={MODE_OPTIONS}
            />

            {form.transactionType.includes('Purchase') && (
              <>
                <Input
                  id="listing-price"
                  type="number"
                  min="0"
                  label="Purchase Price (LKR)"
                  placeholder="e.g., 24500"
                  value={form.purchasePrice}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, purchasePrice: e.target.value }))
                  }
                />
                <Input
                  id="listing-stock"
                  type="number"
                  min="0"
                  label="Stock Units"
                  placeholder="e.g., 10"
                  value={form.stock}
                  onChange={(e) => setForm((p) => ({ ...p, stock: e.target.value }))}
                />
              </>
            )}

            {form.transactionType.includes('Rental') && (
              <>
                <Input
                  id="listing-daily-rate"
                  type="number"
                  min="0"
                  label="Daily Rental Rate (LKR)"
                  placeholder="e.g., 8500"
                  value={form.dailyRate}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, dailyRate: e.target.value }))
                  }
                />
                <Input
                  id="listing-deposit"
                  type="number"
                  min="0"
                  label="Deposit per Unit (LKR)"
                  placeholder="e.g., 15000"
                  value={form.depositPerUnit}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, depositPerUnit: e.target.value }))
                  }
                />
                <Input
                  id="listing-total-stock"
                  type="number"
                  min="1"
                  label="Rental Stock (units)"
                  placeholder="e.g., 2"
                  value={form.totalStock}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, totalStock: e.target.value }))
                  }
                />
              </>
            )}

            <div className="sm:col-span-2">
              <Textarea
                id="listing-description"
                label="Short Description"
                placeholder="One or two sentences shown on product cards…"
                value={form.shortDescription}
                onChange={(e) =>
                  setForm((p) => ({ ...p, shortDescription: e.target.value }))
                }
                rows={2}
              />
            </div>
          </div>

          {formError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-900 font-medium flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              {formError}
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5">
            <Button
              variant="secondary"
              size="md"
              onClick={() => {
                setFormOpen(false)
                setEditingId(null)
              }}
            >
              Discard
            </Button>
            <Button variant="primary" size="md" onClick={handleSubmit}>
              <Check className="w-4 h-4" />
              <span>{editingId ? 'Save Listing' : 'Publish Listing'}</span>
            </Button>
          </div>
        </div>
      )}

      {/* Inventory table */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <Search className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="text-sm font-semibold text-slate-700">
              No listings found
            </p>
            <p className="text-xs text-slate-500">
              {inventory.length === 0
                ? 'Create your first listing with the "Add New Listing" button.'
                : 'Try a different search term.'}
            </p>
          </div>
        ) : (
          <>
            {/* Header row (desktop) */}
            <div className="hidden lg:grid grid-cols-12 gap-3 px-5 py-3 bg-slate-50 border-b border-slate-200/80 text-[10px] font-bold uppercase tracking-wider text-slate-500">
              <span className="col-span-4">Listing</span>
              <span className="col-span-2">Mode</span>
              <span className="col-span-2">Pricing</span>
              <span className="col-span-1">Stock</span>
              <span className="col-span-1">Status</span>
              <span className="col-span-2 text-right">Actions</span>
            </div>

            <ul className="divide-y divide-slate-100">
              {filtered.map((listing) => {
                const isRental = listing.modes?.includes('rental')
                const isPurchase = listing.modes?.includes('purchase')
                const lowStock =
                  (isPurchase && listing.stock !== null && listing.stock <= 2) ||
                  (isRental && listing.rental?.totalStock === 1)

                return (
                  <li
                    key={listing.id}
                    className="p-4 sm:p-5 lg:grid lg:grid-cols-12 lg:gap-3 lg:items-center space-y-3 lg:space-y-0"
                  >
                    {/* Listing */}
                    <div className="lg:col-span-4 flex items-center gap-3 min-w-0">
                      <div className="w-12 h-12 rounded-xl overflow-hidden bg-slate-100 border border-slate-200/70 shrink-0">
                        <img
                          src={listing.image}
                          alt={listing.name}
                          loading="lazy"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-slate-900 line-clamp-2 leading-snug" title={listing.name}>
                          {listing.name}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate">
                          {listing.category} · {listing.condition}
                        </p>
                      </div>
                    </div>

                    {/* Mode */}
                    <div className="lg:col-span-2 flex lg:block flex-wrap items-center gap-1.5">
                      {isPurchase && (
                        <Badge variant="indigo" size="sm">
                          Purchase
                        </Badge>
                      )}
                      {isRental && (
                        <Badge variant="violet" size="sm">
                          Rental
                        </Badge>
                      )}
                    </div>

                    {/* Pricing */}
                    <div className="lg:col-span-2 text-xs text-slate-600 space-y-0.5">
                      {isPurchase && listing.purchasePrice != null && (
                        <p className="inline-flex items-center gap-1">
                          <Banknote className="w-3 h-3 text-indigo-500" />
                          {formatLKR(listing.purchasePrice)} buy
                        </p>
                      )}
                      {isRental && listing.rental && (
                        <p className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3 text-violet-600" />
                          {formatLKR(listing.rental.dailyRate)}/day
                        </p>
                      )}
                    </div>

                    {/* Stock */}
                    <div className="lg:col-span-1 text-xs">
                      {lowStock ? (
                        <span className="inline-flex items-center gap-1 font-bold text-amber-600">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          {isPurchase ? listing.stock : listing.rental?.totalStock}
                        </span>
                      ) : (
                        <span className="text-slate-700 font-semibold">
                          {isPurchase
                            ? `${listing.stock ?? '—'} units`
                            : `${listing.rental?.totalStock ?? '—'} sets`}
                        </span>
                      )}
                    </div>

                    {/* Status */}
                    <div className="lg:col-span-1">
                      <Badge
                        variant={listing.active ? 'emerald' : 'slate'}
                        size="sm"
                      >
                        {listing.active ? 'Active' : 'Paused'}
                      </Badge>
                    </div>

                    {/* Actions */}
                    <div className="lg:col-span-2 flex lg:justify-end flex-wrap items-center gap-2">
                      {confirmDeleteId === listing.id ? (
                        <>
                          <Button
                            variant="primary"
                            size="sm"
                            onClick={() => handleDelete(listing.id)}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Confirm</span>
                          </Button>
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => setConfirmDeleteId(null)}
                          >
                            Keep
                          </Button>
                        </>
                      ) : (
                        <>
                          <Button
                            variant="subtle"
                            size="sm"
                            onClick={() => openEditForm(listing)}
                            aria-label={`Edit ${listing.name}`}
                            title="Edit listing"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </Button>
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => handleToggleStatus(listing)}
                            aria-label={`${listing.active ? 'Pause' : 'Activate'} ${listing.name}`}
                            title={listing.active ? 'Pause listing' : 'Activate listing'}
                          >
                            <Power className="w-3.5 h-3.5" />
                          </Button>
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => setConfirmDeleteId(listing.id)}
                            aria-label={`Delete ${listing.name}`}
                            title="Delete listing"
                          >
                            <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                          </Button>
                        </>
                      )}
                    </div>
                  </li>
                )
              })}
            </ul>
          </>
        )}
      </div>
    </div>
  )
}

export default SupplierInventoryPanel
