const BADGE_VARIANTS = {
  indigo: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  indigoSolid: 'bg-indigo-600 text-white border-transparent',
  violet: 'bg-violet-50 text-violet-700 border-violet-200',
  violetSolid: 'bg-violet-600 text-white border-transparent',
  emerald: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  emeraldSolid: 'bg-emerald-600 text-white border-transparent',
  amber: 'bg-amber-50 text-amber-700 border-amber-200',
  slate: 'bg-slate-100 text-slate-700 border-slate-200',
  slateSolid: 'bg-slate-900 text-white border-transparent',
  surfaceOverlay: 'bg-white/95 text-slate-800 border-white/20 backdrop-blur-xs',
}

const BADGE_SIZES = {
  sm: 'px-2.5 py-0.5 text-[11px]',
  md: 'px-2.5 py-1 text-xs',
  lg: 'px-3 py-1.5 text-xs',
}

function Badge({
  children,
  variant = 'slate',
  size = 'md',
  pill = true,
  className = '',
}) {
  const variantClasses = BADGE_VARIANTS[variant] || BADGE_VARIANTS.slate
  const sizeClasses = BADGE_SIZES[size] || BADGE_SIZES.md
  const radiusClasses = pill ? 'rounded-full' : 'rounded-lg'

  return (
    <span
      className={`inline-flex items-center gap-1.5 font-semibold border shadow-2xs ${radiusClasses} ${variantClasses} ${sizeClasses} ${className}`}
    >
      {children}
    </span>
  )
}

export default Badge
