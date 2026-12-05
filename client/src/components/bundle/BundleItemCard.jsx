import {
  Tag,
  Store,
  Layers,
  Sparkles,
  Info,
  Clock,
  ShoppingBag,
  Package,
} from 'lucide-react'
import Badge from '../ui/Badge.jsx'

function BundleItemCard({ item }) {
  if (!item) return null

  const isRental = item.acquisitionMode === 'Rental'

  return (
    <article className="group bg-white rounded-2xl border border-slate-200/90 overflow-hidden shadow-2xs hover:shadow-xs hover:border-indigo-200 transition-all flex flex-col justify-between">
      {/* Top Banner & Product Image */}
      <div>
        <div className="relative aspect-16/10 w-full bg-slate-100 overflow-hidden">
          {item.image ? (
            <img
              src={item.image}
              alt={item.name}
              loading="lazy"
              className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 gap-1.5">
              <Package className="w-8 h-8 text-slate-300" />
              <span className="text-[11px] font-medium">No image available</span>
            </div>
          )}

          {/* Badges Overlay */}
          <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-1.5 flex-wrap">
            <Badge
              variant={isRental ? 'violetSolid' : 'indigoSolid'}
              size="sm"
              pill={false}
            >
              {isRental ? (
                <>
                  <Clock className="w-3 h-3" />
                  <span>Rental Gear</span>
                </>
              ) : (
                <>
                  <ShoppingBag className="w-3 h-3" />
                  <span>Outright Purchase</span>
                </>
              )}
            </Badge>

            {item.isTemporaryMock && (
              <Badge variant="surfaceOverlay" size="sm" pill={false}>
                <Sparkles className="w-3 h-3 text-amber-500" />
                <span className="text-[10px] text-slate-700 font-medium">Sample (M04 Mock)</span>
              </Badge>
            )}
          </div>
        </div>

        {/* Card Body */}
        <div className="p-4 sm:p-5 space-y-3">
          {/* Category */}
          <div className="flex items-center gap-1.5 text-xs font-semibold text-indigo-600">
            <Layers className="w-3.5 h-3.5 text-indigo-500" />
            <span className="truncate">{item.category}</span>
          </div>

          {/* Product Name */}
          <h4 className="text-sm sm:text-base font-bold text-slate-900 leading-snug line-clamp-2">
            {item.name}
          </h4>

          {/* Quantity & Rule Note */}
          <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-500 font-medium">Allocated Quantity:</span>
              <span className="font-bold text-slate-900 px-2 py-0.5 rounded-md bg-white border border-slate-200 shadow-2xs">
                {item.quantity.toLocaleString()} {item.unitLabel ? `(${item.unitLabel})` : 'units'}
              </span>
            </div>
            {item.allocationReason && (
              <p className="text-[11px] text-slate-600 flex items-start gap-1 pt-0.5 leading-tight">
                <Info className="w-3 h-3 text-slate-400 shrink-0 mt-0.5" />
                <span>{item.allocationReason}</span>
              </p>
            )}
          </div>

          {/* Supplier Metadata */}
          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            <Store className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="truncate">{item.supplierName}</span>
          </div>
        </div>
      </div>

      {/* Pricing Footer */}
      <div className="px-4 py-3 sm:px-5 sm:py-3.5 bg-slate-50/70 border-t border-slate-100 flex items-center justify-between gap-2">
        <div>
          <span className="block text-[10px] uppercase tracking-wider text-slate-400 font-medium">
            {isRental ? 'Daily Rental Rate' : 'Unit Purchase Price'}
          </span>
          <span className="text-xs font-semibold text-slate-700">
            LKR {item.unitPrice.toLocaleString()}
          </span>
        </div>

        <div className="text-right">
          <span className="block text-[10px] uppercase tracking-wider text-indigo-600 font-bold">
            Line Total
          </span>
          <span className="text-sm font-bold text-slate-900">
            LKR {item.lineSubtotal.toLocaleString()}
          </span>
        </div>
      </div>

      {/* Dual pricing savings indicator */}
      {isRental && item.hasComparablePurchasePrice && (
        <div className="px-4 py-1.5 bg-emerald-50/60 border-t border-emerald-100/80 flex items-center justify-between text-[11px] text-emerald-800">
          <span className="flex items-center gap-1">
            <Tag className="w-3 h-3 text-emerald-600" />
            <span>Outright Buy: LKR {Number(item.purchasePrice).toLocaleString()}</span>
          </span>
          <span className="font-semibold text-emerald-700">
            Save ~{Math.round(((item.purchasePrice - item.rentalPrice) / item.purchasePrice) * 100)}%
          </span>
        </div>
      )}
    </article>
  )
}

export default BundleItemCard
