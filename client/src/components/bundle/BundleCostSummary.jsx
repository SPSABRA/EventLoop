import {
  Wallet,
  TrendingDown,
  AlertTriangle,
  CheckCircle2,
  Clock,
  ShoppingBag,
  Info,
  BookmarkCheck,
  RotateCcw,
} from 'lucide-react'
import Badge from '../ui/Badge.jsx'
import Button from '../ui/Button.jsx'
import { BUDGET_STATUS } from '../../data/bundleRulesData.js'

function BundleCostSummary({
  bundle,
  onSaveDraft,
  onReset,
  saveSuccess,
}) {
  if (!bundle || !bundle.totals) return null

  const { budget, totals, budgetStatus, rentalSavings } = bundle
  const isOverBudget = budgetStatus.status === BUDGET_STATUS.EXCEEDS_BUDGET
  const isNearLimit = budgetStatus.status === BUDGET_STATUS.NEAR_LIMIT

  // Cap visual progress bar width at 100%
  const visualBarWidth = Math.min(100, Math.max(0, budgetStatus.percentage || 0))

  return (
    <aside className="space-y-5">
      {/* Primary Financial Summary Card */}
      <div className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-7 shadow-xs space-y-5">
        <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600">
              <Wallet className="w-4 h-4" />
            </div>
            <h3 className="text-base font-bold text-slate-900">
              Package Cost Summary
            </h3>
          </div>

          <Badge variant={budgetStatus.config?.variant || 'slate'} size="md">
            {isOverBudget ? (
              <AlertTriangle className="w-3.5 h-3.5" />
            ) : (
              <CheckCircle2 className="w-3.5 h-3.5" />
            )}
            <span>{budgetStatus.config?.label || 'Cost Overview'}</span>
          </Badge>
        </div>

        {/* Cost Breakdown Rows */}
        <div className="space-y-3 text-sm">
          <div className="flex items-center justify-between text-slate-600">
            <span className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-violet-500" />
              <span>Rental Items Subtotal</span>
            </span>
            <span className="font-semibold text-slate-800">
              LKR {totals.rentalSubtotal.toLocaleString()}
            </span>
          </div>

          <div className="flex items-center justify-between text-slate-600">
            <span className="flex items-center gap-2">
              <ShoppingBag className="w-4 h-4 text-indigo-500" />
              <span>Purchase Items Subtotal</span>
            </span>
            <span className="font-semibold text-slate-800">
              LKR {totals.purchaseSubtotal.toLocaleString()}
            </span>
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
            <span className="text-base font-bold text-slate-900">
              Estimated Total Cost
            </span>
            <span className="text-xl font-extrabold text-indigo-600">
              LKR {totals.totalPackageCost.toLocaleString()}
            </span>
          </div>
        </div>

        {/* Budget Health & Utilization Bar */}
        <div className="pt-2 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-500 font-medium">
              Budget Utilization ({budgetStatus.percentage}%)
            </span>
            <span className="font-bold text-slate-700">
              Budget: LKR {budget.toLocaleString()}
            </span>
          </div>

          {/* Progress bar container */}
          <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden">
            <div
              className={`h-full transition-all duration-500 rounded-full ${
                isOverBudget
                  ? 'bg-rose-500'
                  : isNearLimit
                  ? 'bg-amber-500'
                  : 'bg-emerald-500'
              }`}
              style={{ width: `${visualBarWidth}%` }}
              role="progressbar"
              aria-valuenow={budgetStatus.percentage}
              aria-valuemin="0"
              aria-valuemax="100"
            />
          </div>

          {/* Budget feedback note */}
          <div
            className={`p-3 rounded-xl border text-xs leading-relaxed flex items-start gap-2 ${budgetStatus.config?.colorClasses}`}
          >
            <Info className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">
                {isOverBudget
                  ? `Exceeds budget by LKR ${budgetStatus.difference.toLocaleString()}`
                  : `Remaining budget: LKR ${budgetStatus.remainingBudget.toLocaleString()}`}
              </p>
              <p className="mt-0.5 opacity-90">{budgetStatus.config?.description}</p>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="pt-2 space-y-2.5">
          <Button
            type="button"
            variant="primary"
            size="md"
            className="w-full justify-center shadow-xs"
            onClick={onSaveDraft}
          >
            <BookmarkCheck className="w-4 h-4" />
            <span>{saveSuccess ? 'Plan Saved to Browser!' : 'Save Bundle Plan'}</span>
          </Button>

          <Button
            type="button"
            variant="secondary"
            size="sm"
            className="w-full justify-center text-slate-600"
            onClick={onReset}
          >
            <RotateCcw className="w-3.5 h-3.5 text-slate-400" />
            <span>Reset All Inputs</span>
          </Button>
        </div>
      </div>

      {/* Rental Savings Highlight Card */}
      <div className="bg-gradient-to-br from-indigo-900 to-violet-950 rounded-3xl p-6 text-white shadow-sm space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-indigo-500/30 flex items-center justify-center text-indigo-300">
              <TrendingDown className="w-4 h-4" />
            </div>
            <h4 className="text-sm font-bold tracking-tight text-white">
              Estimated Rental Savings
            </h4>
          </div>

          {rentalSavings.hasComparableSavings && (
            <span className="px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-emerald-500 text-white">
              Save {rentalSavings.savingsPercentage}%
            </span>
          )}
        </div>

        {rentalSavings.hasComparableSavings ? (
          <div className="space-y-3">
            <p className="text-xs text-indigo-200 leading-relaxed">
              By renting equipment for this single occasion instead of purchasing it
              outright, you save significantly:
            </p>

            <div className="p-3.5 rounded-2xl bg-white/10 backdrop-blur-xs border border-white/10 space-y-2 text-xs">
              <div className="flex items-center justify-between text-indigo-200">
                <span>Comparable Outright Purchase:</span>
                <span className="font-semibold text-white">
                  LKR {rentalSavings.comparablePurchaseTotal.toLocaleString()}
                </span>
              </div>
              <div className="flex items-center justify-between text-indigo-200">
                <span>Active Rental Subtotal:</span>
                <span className="font-semibold text-white">
                  LKR {rentalSavings.comparableRentalTotal.toLocaleString()}
                </span>
              </div>
              <div className="pt-2 border-t border-white/15 flex items-center justify-between">
                <span className="font-bold text-white">Total Estimated Savings:</span>
                <span className="text-base font-extrabold text-emerald-400">
                  LKR {rentalSavings.savingsAmount.toLocaleString()}
                </span>
              </div>
            </div>

            {rentalSavings.disclaimer && (
              <p className="text-[11px] text-indigo-300/80 leading-tight flex items-start gap-1">
                <Info className="w-3 h-3 shrink-0 mt-0.5 text-indigo-300" />
                <span>{rentalSavings.disclaimer}</span>
              </p>
            )}
          </div>
        ) : (
          <p className="text-xs text-indigo-200 leading-relaxed">
            {rentalSavings.disclaimer ||
              'Comparable purchase prices are not available for the selected equipment.'}
          </p>
        )}
      </div>
    </aside>
  )
}

export default BundleCostSummary
