import { useState } from 'react'
import {
  Calendar,
  Minus,
  Plus,
  ShieldCheck,
  Store,
  Trash2,
  AlertTriangle,
} from 'lucide-react'
import Badge from '../ui/Badge.jsx'
import Button from '../ui/Button.jsx'
import Input from '../ui/Input.jsx'
import {
  ORDER_ITEM_MODES,
  formatLKR,
} from '../../utils/orderUtils.js'

/**
 * A single cart line. Purchase lines offer a quantity stepper bounded by
 * known stock; when stock is unknown, the backend confirms availability later.
 * Rental lines additionally allow editing rental dates.
 */
function CartItemRow({ item, onQuantityChange, onDatesChange, onRemove, error }) {
  const isRental = item.mode === ORDER_ITEM_MODES.RENTAL
  const hasKnownStock =
    item.stock !== null &&
    item.stock !== undefined &&
    Number.isFinite(Number(item.stock))
  const [editingDates, setEditingDates] = useState(false)
  const [startDate, setStartDate] = useState(item.startDate)
  const [endDate, setEndDate] = useState(item.endDate)

  const handleQty = (delta) => {
    const next = item.quantity + delta
    if (next < 1) return
    onQuantityChange(item.lineId, next)
  }

  const handleSaveDates = () => {
    const res = onDatesChange(item.lineId, startDate, endDate)
    if (res?.ok) {
      setEditingDates(false)
    }
  }

  return (
    <article className="bg-white rounded-2xl border border-slate-200/90 p-4 sm:p-5 shadow-2xs space-y-4">
      <div className="flex items-start gap-4">
        {/* Thumbnail */}
        <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-xl overflow-hidden bg-slate-100 border border-slate-200/70 shrink-0">
          {item.image ? (
            <img
              src={item.image}
              alt={item.productName}
              loading="lazy"
              className="w-full h-full object-cover object-center"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-[10px] text-slate-400">
              Image unavailable
            </div>
          )}
        </div>

        {/* Details */}
        <div className="flex-1 min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={isRental ? 'violet' : 'indigo'} size="sm">
              {isRental ? 'Rental' : 'Purchase'}
            </Badge>
            <Badge variant="slate" size="sm">
              {item.condition}
            </Badge>
          </div>

          <h3 className="text-sm sm:text-base font-bold text-slate-900 leading-snug">
            {item.productName}
          </h3>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-600">
            <span className="inline-flex items-center gap-1">
              <Store className="w-3 h-3 text-indigo-500" />
              {item.supplierName}
            </span>
            <span>{item.category}</span>
            {isRental ? (
              <>
                <span className="inline-flex items-center gap-1">
                  <Calendar className="w-3 h-3 text-indigo-500" />
                  {item.startDate} → {item.endDate} ({item.days} day
                  {item.days > 1 ? 's' : ''})
                </span>
                <span>{formatLKR(item.dailyRate)}/day</span>
              </>
            ) : (
              <span>{formatLKR(item.unitPrice)} each</span>
            )}
          </div>

          {isRental && (
            <p className="inline-flex items-center gap-1 text-[11px] text-emerald-700 font-medium">
              <ShieldCheck className="w-3 h-3" />
              Refundable deposit: {formatLKR(item.depositAmount)}
            </p>
          )}
        </div>

        {/* Line total */}
        <div className="text-right shrink-0 space-y-0.5">
          <span className="block text-[10px] uppercase tracking-wider text-slate-400 font-medium">
            {isRental ? 'Rental fee' : 'Line total'}
          </span>
          <span className="text-sm font-bold text-slate-900">
            {formatLKR(item.lineTotal)}
          </span>
          {isRental && (
            <span className="block text-[10px] text-slate-400">
              + {formatLKR(item.depositAmount)} deposit
            </span>
          )}
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-900 flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <span className="font-medium">{error}</span>
        </div>
      )}

      {/* Rental date editor */}
      {isRental && editingDates && (
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end pt-3 border-t border-slate-100">
          <div className="sm:col-span-4">
            <Input
              id={`start-${item.lineId}`}
              type="date"
              label="Start date"
              value={startDate}
              min={new Date().toISOString().slice(0, 10)}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </div>
          <div className="sm:col-span-4">
            <Input
              id={`end-${item.lineId}`}
              type="date"
              label="Return date"
              value={endDate}
              min={startDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </div>
          <div className="sm:col-span-4 flex items-center gap-2">
            <Button variant="primary" size="md" onClick={handleSaveDates}>
              Save Dates
            </Button>
            <Button
              variant="secondary"
              size="md"
              onClick={() => {
                setStartDate(item.startDate)
                setEndDate(item.endDate)
                setEditingDates(false)
              }}
            >
              Cancel
            </Button>
          </div>
        </div>
      )}

      {/* Quantity + actions */}
      <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label={`Decrease quantity of ${item.productName}`}
            onClick={() => handleQty(-1)}
            disabled={item.quantity <= 1}
            className="w-8 h-8 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center cursor-pointer transition-colors"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <span className="w-10 text-center text-sm font-bold text-slate-900">
            {item.quantity}
          </span>
          <button
            type="button"
            aria-label={`Increase quantity of ${item.productName}`}
            onClick={() => handleQty(1)}
            disabled={hasKnownStock && item.quantity >= Number(item.stock)}
            className="w-8 h-8 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center cursor-pointer transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
          <span className="ml-2 text-[11px] text-slate-400">
            {hasKnownStock
              ? `${item.stock} available`
              : 'Availability confirmed at checkout'}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {isRental && !editingDates && (
            <Button
              variant="subtle"
              size="sm"
              onClick={() => setEditingDates(true)}
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>Change Dates</span>
            </Button>
          )}
          <Button
            variant="secondary"
            size="sm"
            onClick={() => onRemove(item.lineId)}
          >
            <Trash2 className="w-3.5 h-3.5 text-rose-600" />
            <span>Remove</span>
          </Button>
        </div>
      </div>
    </article>
  )
}

export default CartItemRow
