/**
 * EventLoop — Shared UI: TrendBadge (M03)
 *
 * Small up/down trend pill for KPI stat cards (e.g. "+12% vs last month").
 * Direction-neutral wording is passed by the caller so the pill stays honest
 * about what the mock data actually represents.
 */

import { Minus, TrendingDown, TrendingUp } from 'lucide-react'

function TrendBadge({ direction = 'up', label, className = '' }) {
  const styles =
    direction === 'up'
      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
      : direction === 'down'
        ? 'bg-rose-50 text-rose-700 border-rose-200'
        : 'bg-slate-100 text-slate-600 border-slate-200'

  const Icon =
    direction === 'up' ? TrendingUp : direction === 'down' ? TrendingDown : Minus

  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-bold ${styles} ${className}`}
    >
      <Icon className="w-3 h-3" />
      {label}
    </span>
  )
}

export default TrendBadge
