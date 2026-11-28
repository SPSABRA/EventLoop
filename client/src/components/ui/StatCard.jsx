const TONE_STYLES = {
  indigo: 'bg-indigo-50 text-indigo-600 border-indigo-100',
  violet: 'bg-violet-50 text-violet-600 border-violet-100',
  emerald: 'bg-emerald-50 text-emerald-600 border-emerald-100',
  amber: 'bg-amber-50 text-amber-600 border-amber-100',
  rose: 'bg-rose-50 text-rose-600 border-rose-100',
  slate: 'bg-slate-100 text-slate-600 border-slate-200',
}

const VALUE_TONE_STYLES = {
  indigo: 'text-indigo-600',
  violet: 'text-violet-600',
  emerald: 'text-emerald-600',
  amber: 'text-amber-600',
  rose: 'text-rose-600',
  slate: 'text-slate-900',
}

function StatCard({ label, value, sub, icon: Icon, tone = 'indigo', trend, subSlot }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 p-4 sm:p-5 shadow-2xs space-y-2">
      <div className="flex items-start justify-between gap-3">
        <span className="text-xs font-medium text-slate-500 leading-snug">
          {label}
        </span>
        {Icon && (
          <span
            className={`shrink-0 w-9 h-9 rounded-xl border flex items-center justify-center ${
              TONE_STYLES[tone] || TONE_STYLES.indigo
            }`}
          >
            <Icon className="w-4.5 h-4.5" />
          </span>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <p
          className={`text-2xl font-bold ${
            VALUE_TONE_STYLES[tone] || VALUE_TONE_STYLES.indigo
          }`}
        >
          {value}
        </p>
        {trend}
      </div>
      {sub && <p className="text-[11px] text-slate-500 leading-snug">{sub}</p>}
      {subSlot}
    </div>
  )
}

export default StatCard
