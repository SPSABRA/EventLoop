import {
  Sparkles,
  Users,
  RotateCcw,
  ArrowRight,
} from 'lucide-react'
import Input from '../ui/Input.jsx'
import Select from '../ui/Select.jsx'
import Button from '../ui/Button.jsx'
import { SUPPORTED_EVENT_TYPES, EVENT_TYPE_DETAILS } from '../../data/bundleRulesData.js'

function BundleConfigForm({
  criteria,
  errors = {},
  onChange,
  onSubmit,
  onReset,
  isGenerating,
}) {
  const selectedEventDetails = EVENT_TYPE_DETAILS[criteria.eventType]

  const handleGuestQuickSelect = (count) => {
    onChange('guestCount', count)
  }

  const handleBudgetQuickSelect = (amount) => {
    onChange('budget', amount)
  }

  return (
    <form
      onSubmit={onSubmit}
      className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-2xs space-y-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900">
            Tell Us About Your Event
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Complete Steps 1–3 below to get a tailored equipment package and budget breakdown.
          </p>
        </div>

        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-semibold border border-indigo-100">
          <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
          <span>Rule-Based Package Builder</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* 1. Event Type Selector */}
        <div className="rounded-2xl bg-slate-50/80 border border-slate-200/80 p-4 space-y-2">
          <span className="inline-block px-2 py-0.5 rounded-md bg-indigo-600 text-white text-[10px] font-bold uppercase tracking-wider">
            Step 1
          </span>
          <Select
            id="bundle-event-type"
            label="Select Event Type"
            value={criteria.eventType}
            onChange={(e) => onChange('eventType', e.target.value)}
            error={errors.eventType}
            helperText={
              selectedEventDetails
                ? selectedEventDetails.description
                : 'Select one of the 4 supported event categories.'
            }
          >
            <option value="">Select Event Type...</option>
            {SUPPORTED_EVENT_TYPES.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </Select>
        </div>

        {/* 2. Guest Count Input */}
        <div className="rounded-2xl bg-slate-50/80 border border-slate-200/80 p-4 space-y-2">
          <span className="inline-block px-2 py-0.5 rounded-md bg-indigo-600 text-white text-[10px] font-bold uppercase tracking-wider">
            Step 2
          </span>
          <Input
            id="bundle-guest-count"
            label="Number of Guests"
            type="number"
            min="10"
            max="2000"
            step="5"
            placeholder="e.g. 150"
            value={criteria.guestCount}
            onChange={(e) => onChange('guestCount', e.target.value)}
            error={errors.guestCount}
            helperText="Used to scale chairs, tables, sound wattage & lights."
          />

          {/* Quick-select guest pills */}
          <div className="flex items-center gap-1.5 pt-0.5">
            <span className="text-[10px] text-slate-400 font-medium">Quick:</span>
            {[50, 100, 200, 350].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => handleGuestQuickSelect(preset)}
                className={`px-2 py-0.5 rounded-md text-[11px] font-semibold border transition-colors cursor-pointer ${
                  Number(criteria.guestCount) === preset
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {preset}
              </button>
            ))}
          </div>
        </div>

        {/* 3. Budget Input (in LKR) */}
        <div className="rounded-2xl bg-slate-50/80 border border-slate-200/80 p-4 space-y-2">
          <span className="inline-block px-2 py-0.5 rounded-md bg-indigo-600 text-white text-[10px] font-bold uppercase tracking-wider">
            Step 3
          </span>
          <Input
            id="bundle-budget"
            label="Your Budget (LKR)"
            type="number"
            min="10000"
            max="10000000"
            step="5000"
            placeholder="e.g. 250000"
            value={criteria.budget}
            onChange={(e) => onChange('budget', e.target.value)}
            error={errors.budget}
            helperText={
              criteria.budget
                ? `LKR ${Number(criteria.budget || 0).toLocaleString()}`
                : 'Minimum budget is LKR 10,000.'
            }
          />

          {/* Quick-select budget pills */}
          <div className="flex items-center gap-1.5 pt-0.5">
            <span className="text-[10px] text-slate-400 font-medium">Quick:</span>
            {[
              { label: '75k', val: 75000 },
              { label: '150k', val: 150000 },
              { label: '350k', val: 350000 },
              { label: '500k', val: 500000 },
            ].map((preset) => (
              <button
                key={preset.val}
                type="button"
                onClick={() => handleBudgetQuickSelect(preset.val)}
                className={`px-2 py-0.5 rounded-md text-[11px] font-semibold border transition-colors cursor-pointer ${
                  Number(criteria.budget) === preset.val
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Form Controls */}
      <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100">
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <Users className="w-4 h-4 text-indigo-500" />
          <span>Quantities scale automatically to match your guest count</span>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            type="button"
            variant="secondary"
            size="md"
            onClick={onReset}
            disabled={isGenerating}
          >
            <RotateCcw className="w-4 h-4 text-slate-400" />
            <span>Reset</span>
          </Button>

          <Button
            type="submit"
            variant="primary"
            size="lg"
            disabled={isGenerating}
          >
            <span>{isGenerating ? 'Building Package...' : 'Show Recommended Essentials'}</span>
            <ArrowRight className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </form>
  )
}

export default BundleConfigForm
