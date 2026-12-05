import { Sparkles, HelpCircle, Layers, ArrowRight, RotateCcw } from 'lucide-react'
import Button from '../ui/Button.jsx'

function BundleEmptyState({ type = 'initial', onQuickFill, onReset }) {
  if (type === 'no_match') {
    return (
      <div className="bg-white rounded-3xl border border-slate-200/90 p-8 sm:p-12 text-center space-y-5">
        <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 mx-auto flex items-center justify-center">
          <HelpCircle className="w-6 h-6" />
        </div>
        <div className="max-w-md mx-auto space-y-2">
          <h3 className="text-lg font-bold text-slate-900">
            No Compatible Bundle Matches
          </h3>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            No compatible products were found for the selected event parameters.
            Try choosing another event type, adjusting your criteria, or resetting
            your inputs.
          </p>
        </div>
        {onReset && (
          <div>
            <Button type="button" variant="secondary" size="sm" onClick={onReset}>
              <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
              <span>Reset Inputs</span>
            </Button>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="bg-white rounded-3xl border border-slate-200/90 p-8 sm:p-12 text-center space-y-6">
      <div className="w-14 h-14 rounded-2xl bg-indigo-50 border border-indigo-100 text-indigo-600 mx-auto flex items-center justify-center shadow-2xs">
        <Sparkles className="w-7 h-7" />
      </div>

      <div className="max-w-lg mx-auto space-y-2">
        <h3 className="text-xl sm:text-2xl font-bold text-slate-900">
          Assemble Your Custom Event Bundle
        </h3>
        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
          Select an event type, enter your expected number of guests, and define your
          available budget. Our rule engine will recommend a tailored package of
          seating, audio gear, staging, backdrops, and decor with estimated savings.
        </p>
      </div>

      {onQuickFill && (
        <div className="pt-2">
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">
            Or try a quick demo preset:
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => onQuickFill('Wedding', 150, 350000)}
            >
              <span>Wedding (150 Guests)</span>
              <ArrowRight className="w-3.5 h-3.5 text-indigo-500" />
            </Button>

            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => onQuickFill('Birthday Party', 50, 75000)}
            >
              <span>Birthday Party (50 Guests)</span>
              <ArrowRight className="w-3.5 h-3.5 text-indigo-500" />
            </Button>

            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => onQuickFill('University Event', 300, 200000)}
            >
              <span>University Event (300 Guests)</span>
              <ArrowRight className="w-3.5 h-3.5 text-indigo-500" />
            </Button>

            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => onQuickFill('Corporate Event', 100, 150000)}
            >
              <span>Corporate Event (100 Guests)</span>
              <ArrowRight className="w-3.5 h-3.5 text-indigo-500" />
            </Button>
          </div>
        </div>
      )}

      <div className="pt-4 border-t border-slate-100 flex items-center justify-center gap-6 text-xs text-slate-500">
        <span className="inline-flex items-center gap-1.5">
          <Layers className="w-3.5 h-3.5 text-indigo-600" />
          <span>Rule-Based Algorithm (No AI)</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
          <span>Rental vs. Purchase Comparison</span>
        </span>
      </div>
    </div>
  )
}

export default BundleEmptyState
