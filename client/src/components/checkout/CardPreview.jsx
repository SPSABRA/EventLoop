/**
 * EventLoop — Checkout: CardPreview (M03)
 *
 * A decorative live preview of the card being typed in the checkout form.
 * The design reuses the EventLoop indigo→violet identity gradient (same as
 * the order-confirmation hero) so it stays on-brand with the M01 foundation.
 * Purely presentational — never renders more than the digits the customer
 * has already typed into the (simulated) form.
 */

const PLACEHOLDER_DIGIT = '•'

function maskGroups(number = '') {
  const digits = String(number).replace(/\D/g, '')
  const groups = []
  for (let g = 0; g < 4; g += 1) {
    let chunk = ''
    for (let i = 0; i < 4; i += 1) {
      const char = digits[g * 4 + i]
      chunk += char || PLACEHOLDER_DIGIT
    }
    groups.push(chunk)
  }
  return groups.join(' ')
}

function CardPreview({ number = '', name = '', expiry = '' }) {
  const maskedNumber = maskGroups(number)
  const displayName = (name || 'YOUR NAME ON CARD').toUpperCase()
  const displayExpiry = expiry || 'MM/YY'

  return (
    <div
      className="relative w-full max-w-sm mx-auto rounded-2xl bg-gradient-to-br from-indigo-600 via-indigo-700 to-violet-600 text-white p-5 sm:p-6 shadow-lg shadow-indigo-600/20 select-none overflow-hidden"
      aria-hidden="true"
    >
      {/* Decorative circles */}
      <span className="absolute -top-10 -right-10 w-36 h-36 rounded-full bg-white/10" />
      <span className="absolute -bottom-14 -left-8 w-40 h-40 rounded-full bg-violet-400/20" />

      <div className="relative space-y-5">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold uppercase tracking-widest text-indigo-200">
            EventLoop Secure Pay
          </span>
          {/* Generic chip */}
          <span className="w-9 h-7 rounded-md bg-gradient-to-br from-amber-200 to-amber-400 border border-amber-300/50" />
        </div>

        <p className="font-mono text-lg sm:text-xl tracking-[0.18em] font-semibold text-white drop-shadow-sm">
          {maskedNumber}
        </p>

        <div className="flex items-end justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[8px] uppercase tracking-widest text-indigo-200 font-semibold">
              Card Holder
            </p>
            <p className="text-xs font-bold truncate max-w-[180px]">
              {displayName}
            </p>
          </div>
          <div className="text-right shrink-0">
            <p className="text-[8px] uppercase tracking-widest text-indigo-200 font-semibold">
              Expires
            </p>
            <p className="text-xs font-bold font-mono">{displayExpiry}</p>
          </div>
        </div>
      </div>
    </div>
  )
}

export default CardPreview
