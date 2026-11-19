function SectionHeading({
  eyebrow,
  title,
  description,
  align = 'left',
  action,
  id,
}) {
  const isCentered = align === 'center'

  return (
    <div
      className={`flex flex-col ${
        isCentered
          ? 'items-center text-center max-w-2xl mx-auto'
          : 'md:flex-row md:items-end justify-between'
      } gap-4 mb-8 sm:mb-10`}
    >
      <div className={isCentered ? 'space-y-2' : 'space-y-1.5 max-w-2xl'}>
        {eyebrow && (
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
            {eyebrow}
          </p>
        )}
        <h2
          id={id}
          className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900"
        >
          {title}
        </h2>
        {description && (
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed pt-0.5">
            {description}
          </p>
        )}
      </div>

      {action && !isCentered && <div className="shrink-0">{action}</div>}
    </div>
  )
}

export default SectionHeading
