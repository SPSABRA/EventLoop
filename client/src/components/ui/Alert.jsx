import {
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  Info,
  X,
} from 'lucide-react'

const VARIANT_STYLES = {
  success: {
    container: 'bg-emerald-50 border-emerald-200 text-emerald-900',
    icon: 'text-emerald-600',
    IconComponent: CheckCircle2,
  },
  error: {
    container: 'bg-rose-50 border-rose-200 text-rose-900',
    icon: 'text-rose-600',
    IconComponent: AlertCircle,
  },
  warning: {
    container: 'bg-amber-50 border-amber-200 text-amber-900',
    icon: 'text-amber-600',
    IconComponent: AlertTriangle,
  },
  info: {
    container: 'bg-indigo-50 border-indigo-200 text-indigo-900',
    icon: 'text-indigo-600',
    IconComponent: Info,
  },
}

/**
 * Reusable status notification banner for success, error, warning, and info messages.
 */
function Alert({
  variant = 'info',
  title,
  children,
  onDismiss,
  className = '',
}) {
  const style = VARIANT_STYLES[variant] || VARIANT_STYLES.info
  const Icon = style.IconComponent

  return (
    <div
      role={variant === 'error' ? 'alert' : 'status'}
      className={`rounded-2xl border p-4 flex items-start gap-3 shadow-2xs ${style.container} ${className}`}
    >
      <Icon className={`w-5 h-5 shrink-0 mt-0.5 ${style.icon}`} />
      <div className="flex-1 min-w-0 text-sm space-y-0.5">
        {title && <p className="font-semibold leading-snug">{title}</p>}
        {children && <div className="text-xs sm:text-sm opacity-90 leading-relaxed">{children}</div>}
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="p-1 rounded-lg opacity-70 hover:opacity-100 hover:bg-black/5 transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  )
}

export default Alert

