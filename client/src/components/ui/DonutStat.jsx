/**
 * EventLoop — Shared UI: DonutStat (M03)
 *
 * A donut chart drawn with a CSS `conic-gradient` (no chart library). Each
 * segment is a { value, label, color } triple; the centre shows a headline
 * number and caption. Legend renders beside/below the donut so the component
 * stays readable on mobile.
 */

function DonutStat({
  segments = [],
  centerValue,
  centerLabel,
  size = 'w-36 h-36 sm:w-40 sm:h-40',
  thickness = 'rounded-full',
}) {
  const total = segments.reduce((sum, s) => sum + s.value, 0)
  const hasData = total > 0

  // Build the conic-gradient stops from segment proportions.
  let acc = 0
  const stops = hasData
    ? segments
        .filter((s) => s.value > 0)
        .map((s) => {
          const start = (acc / total) * 360
          acc += s.value
          const end = (acc / total) * 360
          return `${s.color} ${start}deg ${end}deg`
        })
        .join(', ')
    : '#e2e8f0 0deg 360deg'

  return (
    <div className="flex flex-col sm:flex-row items-center gap-5 sm:gap-6">
      <div className={`relative ${size} shrink-0`}>
        <div
          className={`w-full h-full ${thickness} shadow-inner`}
          style={{ background: `conic-gradient(${stops})` }}
          role="img"
          aria-label={
            hasData
              ? segments.map((s) => `${s.label}: ${s.value}`).join(', ')
              : 'No data'
          }
        />
        {/* Centre cut-out */}
        <div className="absolute inset-[22%] rounded-full bg-white flex flex-col items-center justify-center text-center shadow-2xs px-1">
          <span className="text-xl sm:text-2xl font-bold text-slate-900 leading-none">
            {centerValue}
          </span>
          {centerLabel && (
            <span className="text-[9px] uppercase tracking-wider text-slate-400 font-semibold mt-1 leading-tight">
              {centerLabel}
            </span>
          )}
        </div>
      </div>

      <ul className="flex flex-row sm:flex-col flex-wrap justify-center gap-x-4 gap-y-2">
        {segments.map((s) => (
          <li
            key={s.label}
            className="flex items-center gap-2 text-[11px] text-slate-600"
          >
            <span
              className="w-2.5 h-2.5 rounded-full shrink-0"
              style={{ backgroundColor: s.color }}
              aria-hidden="true"
            />
            <span className="font-medium">{s.label}</span>
            <span className="font-bold text-slate-900">{s.value}</span>
            {hasData && (
              <span className="text-slate-400">
                ({Math.round((s.value / total) * 100)}%)
              </span>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}

export default DonutStat
