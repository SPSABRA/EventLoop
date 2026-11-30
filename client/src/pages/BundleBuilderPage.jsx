import { useState } from 'react'
import {
  Sparkles,
  ShieldCheck,
  CheckCircle2,
} from 'lucide-react'
import PageContainer from '../components/ui/PageContainer.jsx'
import Badge from '../components/ui/Badge.jsx'
import BundleConfigForm from '../components/bundle/BundleConfigForm.jsx'
import BundleRecommendations from '../components/bundle/BundleRecommendations.jsx'
import BundleCostSummary from '../components/bundle/BundleCostSummary.jsx'
import BundleEmptyState from '../components/bundle/BundleEmptyState.jsx'
import {
  getMultiTierBundleRecommendations,
  saveBundleDraft,
  getSavedBundleDraft,
  clearBundleDraft,
  BUNDLE_TIERS,
} from '../services/bundleService.js'

function getInitialCriteria() {
  const saved = getSavedBundleDraft()
  if (saved && saved.criteria) {
    return saved.criteria
  }
  return {
    eventType: 'Wedding',
    guestCount: 150,
    budget: 350000,
  }
}

function BundleBuilderPage() {
  const [criteria, setCriteria] = useState(getInitialCriteria)
  const [errors, setErrors] = useState({})

  const [activeTier, setActiveTier] = useState(() => {
    const saved = getSavedBundleDraft()
    return saved && saved.tier ? saved.tier : BUNDLE_TIERS.STANDARD
  })

  const [bundleData, setBundleData] = useState(() => {
    const initCriteria = getInitialCriteria()
    const res = getMultiTierBundleRecommendations(initCriteria)
    return res.valid ? res : null
  })

  const [hasGenerated, setHasGenerated] = useState(true)
  const [saveSuccess, setSaveSuccess] = useState(false)
  const [isGenerating, setIsGenerating] = useState(false)

  const handleInputChange = (field, value) => {
    setCriteria((prev) => ({
      ...prev,
      [field]: value,
    }))
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev }
        delete next[field]
        return next
      })
    }
  }

  const handleGenerate = (e) => {
    if (e && e.preventDefault) {
      e.preventDefault()
    }

    setIsGenerating(true)
    const result = getMultiTierBundleRecommendations(criteria)

    if (!result.valid) {
      setErrors(result.errors || {})
      setIsGenerating(false)
      return
    }

    setErrors({})
    setBundleData(result)
    setHasGenerated(true)
    setIsGenerating(false)
  }

  const handleQuickFill = (eventType, guestCount, budget) => {
    const nextCriteria = { eventType, guestCount, budget }
    setCriteria(nextCriteria)
    setErrors({})
    const result = getMultiTierBundleRecommendations(nextCriteria)
    if (result.valid) {
      setBundleData(result)
      setActiveTier(BUNDLE_TIERS.STANDARD)
      setHasGenerated(true)
    }
  }

  const handleReset = () => {
    const defaultCriteria = {
      eventType: '',
      guestCount: '',
      budget: '',
    }
    setCriteria(defaultCriteria)
    setErrors({})
    setBundleData(null)
    setHasGenerated(false)
    setSaveSuccess(false)
    clearBundleDraft()
  }

  const handleSaveDraft = () => {
    if (!bundleData || !activeBundle) return
    const success = saveBundleDraft({
      criteria,
      tier: activeTier,
      totals: activeBundle.totals,
      savedAt: new Date().toISOString(),
    })
    if (success) {
      setSaveSuccess(true)
      setTimeout(() => setSaveSuccess(false), 3000)
    }
  }

  // Active bundle matching the selected tier
  const activeBundle =
    bundleData && bundleData.tiers
      ? bundleData.tiers[activeTier] || bundleData.tiers[BUNDLE_TIERS.STANDARD]
      : null

  return (
    <div className="py-8 sm:py-12 bg-slate-50 min-h-screen">
      <PageContainer className="space-y-8">
        {/* Page Header */}
        <div className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-10 shadow-2xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <Badge variant="indigo" size="lg">
              <Sparkles className="w-3.5 h-3.5" />
              <span>M06 • Rule-Based Recommendation Engine</span>
            </Badge>

            <Badge variant="slate" size="md">
              <ShieldCheck className="w-3.5 h-3.5 text-indigo-600" />
              <span>EventLoop E-Commerce Foundation</span>
            </Badge>
          </div>

          <div className="space-y-2 max-w-3xl">
            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-slate-900">
              Event Bundle Builder
            </h1>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              Plan and price your entire event in minutes. Select an event type, enter
              your expected guest count, and specify your budget to receive an instant,
              rule-scaled equipment bundle with rental savings analysis.
            </p>
          </div>

          <div className="pt-2 flex flex-wrap items-center gap-4 text-xs text-slate-500 border-t border-slate-100">
            <span className="flex items-center gap-1.5 font-medium">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>Deterministic Rule-Based Selection</span>
            </span>
            <span className="flex items-center gap-1.5 font-medium">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>Rental vs. Purchase Cost Comparison</span>
            </span>
            <span className="flex items-center gap-1.5 font-medium">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>Guest-Scaled Capacity Multipliers</span>
            </span>
          </div>
        </div>

        {/* Step 1: Configuration Form */}
        <BundleConfigForm
          criteria={criteria}
          errors={errors}
          onChange={handleInputChange}
          onSubmit={handleGenerate}
          onReset={handleReset}
          isGenerating={isGenerating}
        />

        {/* Step 2: Recommendations and Financial Summary Workspace */}
        {hasGenerated && activeBundle ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left 8 columns: Package Tiers & Item Cards */}
            <div className="lg:col-span-8 space-y-6">
              <BundleRecommendations
                bundle={activeBundle}
                activeTier={activeTier}
                onTierChange={(tier) => setActiveTier(tier)}
              />
            </div>

            {/* Right 4 columns: Sticky Cost Summary & Rental Savings */}
            <div className="lg:col-span-4 lg:sticky lg:top-24">
              <BundleCostSummary
                bundle={activeBundle}
                onSaveDraft={handleSaveDraft}
                onReset={handleReset}
                saveSuccess={saveSuccess}
              />
            </div>
          </div>
        ) : (
          <BundleEmptyState
            type="initial"
            onQuickFill={handleQuickFill}
          />
        )}
      </PageContainer>
    </div>
  )
}

export default BundleBuilderPage
