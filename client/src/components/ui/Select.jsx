function Select({
  id,
  label,
  options = [],
  error,
  helperText,
  className = '',
  containerClassName = '',
  children,
  ...props
}) {
  return (
    <div className={`w-full space-y-1.5 ${containerClassName}`}>
      {label && (
        <label
          htmlFor={id}
          className="block text-xs font-semibold text-slate-700"
        >
          {label}
        </label>
      )}
      <select
        id={id}
        className={`w-full px-3.5 py-2.5 rounded-xl text-sm bg-white text-slate-900 border transition-colors cursor-pointer focus:outline-none focus:ring-2 ${
          error
            ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20'
            : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20'
        } ${className}`}
        {...props}
      >
        {children
          ? children
          : options.map((opt) => {
              const value = typeof opt === 'object' ? opt.value : opt
              const text = typeof opt === 'object' ? opt.label : opt
              return (
                <option key={value} value={value}>
                  {text}
                </option>
              )
            })}
      </select>
      {error && <p className="text-xs text-rose-600 font-medium">{error}</p>}
      {!error && helperText && (
        <p className="text-xs text-slate-500">{helperText}</p>
      )}
    </div>
  )
}

export default Select
