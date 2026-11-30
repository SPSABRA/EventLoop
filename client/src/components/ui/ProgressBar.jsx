/**
 * EventLoop — Shared UI: ProgressBar (M03)
 *
 * A lightweight labelled progress bar used for quantitative hints such as the
 * free-delivery threshold, profile completeness, and stock levels. Pure CSS —
 * follows the EventLoop indigo/violet identity and card styling tokens set by
 * the shared foundation (M01).
 */

const TONE_TRACKS = {
  indigo: 'bg-indigo-100',
  violet: 'bg-violet-100',
  emerald: 'bg-emerald-100',
  amber: 'bg-amber-100',
  rose: 'bg-rose-100',
  slate: 'bg-slate-100',
}

const TONE_FILLS = {
  indigo: 'bg-gradient-to-r from-indigo-500 to-indigo-600',
  violet: 'bg-gradient-to-r from-violet-500 to-violet-600',
  emerald: 'bg-gradient-to-r from-emerald-500 to-emerald-600',
  amber: 'bg-gradient-to-r from-amber-400 to-amber-500',
  rose: 'bg-gradient-to-r from-rose-500 to-rose-600',
  slate: 'bg-gradient-to-r from-slate-400 to-slate-500',
}

function ProgressBar({
  value = 0,
  max = 100,
  label,
  caption,
  tone = 'indigo',
  showValueLabel = false,
  formatValue,
  size = 'md',
}) {
  const pct = Math.max(0, Math.min(100, max > 0 ? (value / max) * 100 : 0))
  const heightClass = size === 'sm' ? 'h-1.5' : size === 'lg' ? 'h-3' : 'h-2'

  return (
    <div className="w-full space-y-1.5" role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={max} aria-label={label}>
      {(label || (showValueLabel && formatValue)) && (
        <div className="flex items-center justify-between gap-2">
          {label && (
            <span className="text-[11px] font-medium text-slate-600 leading-snug">
              {label}
            </span>
          )}
          {showValueLabel && formatValue && (
            <span className="text-[11px] font-semibold text-slate-500 shrink-0">
              {formatValue(value, max)}
            </span>
          )}
        </div>
      )}
      <div
        className={`w-full ${heightClass} ${TONE_TRACKS[tone] || TONE_TRACKS.indigo} rounded-full overflow-hidden`}
      >
        <div
          className={`h-full rounded-full transition-[width] duration-500 ease-out ${
            TONE_FILLS[tone] || TONE_FILLS.indigo
          }`}
          style={{ width: `${pct}%` }}
        />
      </div>
      {caption && (
        <p className="text-[11px] text-slate-400 leading-snug">{caption}</p>
      )}
    </div>
  )
}

export default ProgressBar
