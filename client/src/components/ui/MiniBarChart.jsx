/**
 * EventLoop — Shared UI: MiniBarChart (M03)
 *
 * A compact vertical bar chart rendered with plain flexbox divs — no chart
 * library dependency. Used on the dashboards for monthly revenue / spending
 * series. Bar heights are percentage-based so the chart stays responsive,
 * and each bar carries a compact value label plus a hover tooltip.
 *
 * The indigo→violet accent matches the EventLoop gradient identity (M01).
 */

function formatCompact(value) {
  if (value >= 1000000) return `${(value / 1000000).toFixed(1)}M`
  if (value >= 1000) return `${Math.round(value / 1000)}k`
  return String(value)
}

function MiniBarChart({
  data = [],
  height = 'h-36',
  formatValue,
  highlightLast = true,
  showValues = true,
}) {
  if (!data.length) return null

  const maxValue = Math.max(...data.map((d) => d.value), 1)

  return (
    <div className="w-full">
      <div className={`flex items-end justify-between gap-1.5 sm:gap-2 ${height}`}>
        {data.map((d, idx) => {
          const isLast = highlightLast && idx === data.length - 1
          // 88% headroom so the tallest bar never touches the plot ceiling.
          const pct = Math.max(5, (d.value / maxValue) * 88)
          return (
            <div
              key={d.label}
              className="flex-1 h-full flex flex-col items-center justify-end gap-1 group relative"
              title={d.hint || (formatValue ? formatValue(d.value) : String(d.value))}
            >
              {/* Tooltip on hover */}
              <span className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 -translate-y-full z-10 hidden group-hover:block whitespace-nowrap rounded-lg bg-slate-900 text-white text-[10px] font-semibold px-2 py-1 shadow-lg">
                {d.hint || (formatValue ? formatValue(d.value) : d.value)}
              </span>
              {showValues && (
                <span
                  className={`text-[9px] font-bold leading-none ${
                    isLast ? 'text-indigo-600' : 'text-slate-400'
                  }`}
                >
                  {formatValue ? formatCompact(d.value) : d.value}
                </span>
              )}
              <div
                className={`w-full rounded-t-md transition-all duration-500 ${
                  isLast
                    ? 'bg-gradient-to-t from-indigo-600 to-violet-500'
                    : 'bg-gradient-to-t from-indigo-300 to-indigo-200 group-hover:from-indigo-400 group-hover:to-indigo-300'
                }`}
                style={{ height: `${pct}%` }}
              />
            </div>
          )
        })}
      </div>
      <div className="flex items-center justify-between gap-1.5 sm:gap-2 mt-2">
        {data.map((d) => (
          <span
            key={d.label}
            className="flex-1 text-center text-[10px] font-medium text-slate-400 truncate"
          >
            {d.label}
          </span>
        ))}
      </div>
    </div>
  )
}

export default MiniBarChart
