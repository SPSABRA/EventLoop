import { Link } from 'react-router-dom'

const VARIANT_STYLES = {
  primary:
    'bg-indigo-600 text-white hover:bg-indigo-700 shadow-xs border border-transparent focus-visible:ring-indigo-600',
  secondary:
    'bg-white text-slate-800 hover:bg-slate-50 border border-slate-200 shadow-2xs focus-visible:ring-indigo-600',
  subtle:
    'bg-slate-100 text-slate-700 hover:bg-slate-200/80 border border-transparent focus-visible:ring-indigo-600',
  dark:
    'bg-slate-900 text-white hover:bg-slate-800 border border-slate-700 focus-visible:ring-indigo-500',
  outlineIndigo:
    'bg-indigo-50/70 text-indigo-700 hover:bg-indigo-100/80 border border-indigo-200 focus-visible:ring-indigo-600',
}

const SIZE_STYLES = {
  sm: 'px-3.5 py-1.5 text-xs rounded-lg gap-1.5',
  md: 'px-4 py-2.5 text-sm rounded-xl gap-2',
  lg: 'px-5 py-3 text-sm rounded-xl gap-2',
}

function Button({
  children,
  variant = 'primary',
  size = 'md',
  to,
  type = 'button',
  className = '',
  ...props
}) {
  const baseClasses =
    'inline-flex items-center justify-center font-semibold transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2'
  const variantClasses = VARIANT_STYLES[variant] || VARIANT_STYLES.primary
  const sizeClasses = SIZE_STYLES[size] || SIZE_STYLES.md
  const combinedClasses = `${baseClasses} ${variantClasses} ${sizeClasses} ${className}`

  if (to) {
    return (
      <Link to={to} className={combinedClasses} {...props}>
        {children}
      </Link>
    )
  }

  return (
    <button type={type} className={combinedClasses} {...props}>
      {children}
    </button>
  )
}

export default Button
