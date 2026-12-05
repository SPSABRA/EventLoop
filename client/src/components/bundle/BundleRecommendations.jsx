import {
  Sparkles,
  Sliders,
  Armchair,
  Layers,
} from 'lucide-react'
import Badge from '../ui/Badge.jsx'
import BundleItemCard from './BundleItemCard.jsx'
import {
  EVENT_TYPES,
  BUNDLE_TIERS,
  BUNDLE_TIER_DETAILS,
} from '../../data/bundleRulesData.js'

function BundleRecommendations({
  bundle,
  activeTier,
  onTierChange,
}) {
  if (!bundle) return null

  const tierMeta = BUNDLE_TIER_DETAILS[activeTier] || BUNDLE_TIER_DETAILS[BUNDLE_TIERS.STANDARD]
  const quantities = bundle.quantities || {}
  const isBirthdayParty = bundle.eventType === EVENT_TYPES.BIRTHDAY_PARTY

  return (
    <section className="space-y-6">
      {/* Tier Switcher Header */}
      <div className="bg-white rounded-3xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
              <Sliders className="w-4 h-4 text-indigo-600" />
              <span>Select Package Tier</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Compare package options calibrated for your event type and attendee size.
            </p>
          </div>

          {/* Tier Buttons */}
          <div className="inline-flex p-1 bg-slate-100/90 rounded-2xl border border-slate-200/80 gap-1">
            {Object.values(BUNDLE_TIERS).map((tierKey) => {
              const meta = BUNDLE_TIER_DETAILS[tierKey]
              const isActive = activeTier === tierKey
              return (
                <button
                  key={tierKey}
                  type="button"
                  onClick={() => onTierChange(tierKey)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    isActive
                      ? 'bg-white text-indigo-700 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span>{meta.name}</span>
                  {meta.isRecommended && !isActive && (
                    <span className="ml-1 text-[10px] text-indigo-600">• Rec</span>
                  )}
                </button>
              )
            })}
          </div>
        </div>

        {/* Selected Tier Banner */}
        <div className="p-3.5 rounded-2xl bg-indigo-50/60 border border-indigo-100 flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <Badge variant={tierMeta.badgeVariant || 'indigoSolid'} size="sm">
                <Sparkles className="w-3 h-3" />
                <span>{tierMeta.name}</span>
              </Badge>
              <span className="text-xs font-bold text-slate-800">
                {tierMeta.tagline}
              </span>
            </div>
            <p className="text-xs text-slate-600 pt-0.5">{tierMeta.description}</p>
          </div>
        </div>
      </div>

      {/* Guest Scaling Formula Callout */}
      {quantities.guestCount && (
        <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-2xs space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
            <Armchair className="w-4 h-4 text-indigo-600" />
            <span>Rule Scaling for {quantities.guestCount} Guests</span>
          </div>

          <div
            className={`grid grid-cols-2 ${
              isBirthdayParty ? '' : 'sm:grid-cols-4'
            } gap-2 text-xs`}
          >
            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/70">
              <span className="text-slate-400 block text-[10px] uppercase font-semibold">Chairs</span>
              <span className="font-bold text-slate-900 text-sm">{quantities.chairs} units</span>
            </div>

            {!isBirthdayParty && (
              <>
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/70">
                  <span className="text-slate-400 block text-[10px] uppercase font-semibold">Tables</span>
                  <span className="font-bold text-slate-900 text-sm">{quantities.tables} tables</span>
                </div>

                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/70">
                  <span className="text-slate-400 block text-[10px] uppercase font-semibold">Centerpieces</span>
                  <span className="font-bold text-slate-900 text-sm">{quantities.centerpieces} units</span>
                </div>
              </>
            )}

            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/70">
              <span className="text-slate-400 block text-[10px] uppercase font-semibold">Audio Tier</span>
              <span className="font-bold text-indigo-600 text-sm capitalize">{quantities.audioTier} ({quantities.audioWattage})</span>
            </div>
          </div>
        </div>
      )}

      {/* Recommended Items Grid */}
      {bundle.items && bundle.items.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs text-slate-500 font-semibold px-1">
            <span className="flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-indigo-600" />
              <span>Recommended Essentials ({bundle.items.length} items)</span>
            </span>
            <span>Prices in LKR</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {bundle.items.map((item) => (
              <BundleItemCard key={item.id} item={item} />
            ))}
          </div>
        </div>
      )}
    </section>
  )
}

export default BundleRecommendations
