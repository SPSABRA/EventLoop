function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 p-10 sm:p-14 text-center space-y-3 shadow-2xs">
      {Icon && (
        <span className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-indigo-50 border border-indigo-100 text-indigo-600">
          <Icon className="w-7 h-7" />
        </span>
      )}
      <h3 className="text-lg font-bold text-slate-900">{title}</h3>
      {description && (
        <p className="text-sm text-slate-600 leading-relaxed max-w-md mx-auto">
          {description}
        </p>
      )}
      {action && <div className="pt-3 flex flex-wrap items-center justify-center gap-3">{action}</div>}
    </div>
  )
}

export default EmptyState
