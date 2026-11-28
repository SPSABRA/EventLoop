/**
 * EventLoop — Shared UI: StarRating (M03)
 *
 * Read-only star rating display (lucide `Star` icons, filled via the
 * `fill="currentColor"` trick + half-star rounding). Used on supplier
 * profile cards and the admin supplier leaderboard.
 */

import { Star } from 'lucide-react'

function StarRating({ rating = 0, reviewCount, size = 'w-3.5 h-3.5', className = '' }) {
  const rounded = Math.round(rating * 2) / 2

  return (
    <span
      className={`inline-flex items-center gap-1.5 ${className}`}
      aria-label={`Rated ${rating} out of 5${reviewCount != null ? ` from ${reviewCount} reviews` : ''}`}
    >
      <span className="inline-flex items-center gap-0.5" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((i) => {
          const full = rounded >= i
          const half = !full && rounded >= i - 0.5
          return (
            <span key={i} className="relative inline-flex">
              <Star className={`${size} text-slate-300`} />
              {(full || half) && (
                <Star
                  className={`${size} absolute inset-0 ${
                    full
                      ? 'text-amber-400'
                      : 'text-amber-400 [clip-path:polygon(0_0,50%_0,50%_100%,0_100%)]'
                  }`}
                  fill="currentColor"
                  strokeWidth={0}
                />
              )}
            </span>
          )
        })}
      </span>
      <span className="text-xs font-bold text-slate-900">{rating.toFixed(1)}</span>
      {reviewCount != null && (
        <span className="text-[11px] text-slate-400">({reviewCount})</span>
      )}
    </span>
  )
}

export default StarRating
