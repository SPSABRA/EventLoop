import { Loader2 } from 'lucide-react'

/**
 * Centered loading state with accessible status announcement.
 */
function LoadingState({ message = 'Loading...', className = '' }) {
  return (
    <div
      role="status"
      className={`bg-white rounded-2xl border border-slate-200/90 p-10 sm:p-14 flex flex-col items-center justify-center text-center gap-3 shadow-2xs ${className}`}
    >
      <span className="w-11 h-11 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600">
        <Loader2 className="w-5 h-5 animate-spin" />
      </span>
      <p className="text-sm font-medium text-slate-600">{message}</p>
    </div>
  )
}

/**
 * Skeleton placeholder grid for product catalogue loading states.
 */
export function ProductGridSkeleton({ count = 6 }) {
  return (
    <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-5" aria-busy="true" aria-label="Loading products">
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={index}
          className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden shadow-2xs animate-pulse"
        >
          <div className="aspect-16/10 bg-slate-200/70" />
          <div className="p-5 space-y-3">
            <div className="flex justify-between gap-4">
              <div className="h-3 w-20 rounded bg-slate-200" />
              <div className="h-3 w-16 rounded bg-slate-200" />
            </div>
            <div className="h-5 w-3/4 rounded bg-slate-200" />
            <div className="h-3 w-full rounded bg-slate-100" />
            <div className="h-3 w-2/3 rounded bg-slate-100" />
            <div className="pt-3 border-t border-slate-100 flex justify-between items-center">
              <div className="h-5 w-24 rounded bg-slate-200" />
              <div className="h-8 w-24 rounded-lg bg-slate-200" />
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

export default LoadingState

