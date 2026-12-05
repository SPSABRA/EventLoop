/**
 * EventLoop — Event Bundle Builder Service Layer (M06)
 *
 * Mediates between UI components, bundleUtils, and bundleRulesData.
 * Keeps business and calculation logic cleanly separated from presentation.
 *
 * TEAM INTEGRATION CONTRACT:
 * - M04 (Product Catalogue Developer - KKR Chamikara): Currently sources items from
 *   TEMPORARY_MOCK_BUNDLE_PRODUCTS. Swappable via `setCustomCatalog()` or future API call.
 * - M07 (Backend API Developer - JMM Tashmika): Ready to hook into `apiClient`
 *   when backend endpoints (/api/bundles/recommend) are deployed.
 * - M08 (Database Developer - RACC Rajapaksha): Uses standardized JSON bundle structures
 *   ready for Mongoose document mapping.
 */

import {
  EVENT_TYPES,
  SUPPORTED_EVENT_TYPES,
  EVENT_TYPE_DETAILS,
  BUNDLE_TIERS,
  BUNDLE_TIER_DETAILS,
  GUEST_SCALING_RULES,
  TEMPORARY_MOCK_BUNDLE_PRODUCTS,
} from '../data/bundleRulesData.js'
import {
  validateBundleInputs,
  calculateGuestQuantities,
  generateBundleRecommendations,
  calculateBundleTotal,
  calculateBudgetStatus,
  calculateRentalSavings,
  adaptCatalogueProduct,
  adaptCatalogueProducts,
} from '../utils/bundleUtils.js'

const BUNDLE_STORAGE_KEY = 'eventloop_bundle_draft_v1'

// In-memory catalog reference (defaults to temporary mock data)
let activeCatalog = [...TEMPORARY_MOCK_BUNDLE_PRODUCTS]
let catalogSource = 'mock'
let pendingM04Load = null

/**
 * Allows external injection of an updated product catalog (e.g., from M04).
 * Safely adapts raw or normalized M04 products into M06 bundle format.
 * @param {Array<object>} newCatalog
 * @param {'custom'|'api'|'mock'} [source='custom']
 */
export function setCustomCatalog(newCatalog, source = 'custom') {
  if (Array.isArray(newCatalog)) {
    activeCatalog = adaptCatalogueProducts(newCatalog)
    catalogSource = source
  }
}

/**
 * Resets active catalog back to the temporary mock data.
 */
export function resetCatalogToDefault() {
  activeCatalog = [...TEMPORARY_MOCK_BUNDLE_PRODUCTS]
  catalogSource = 'mock'
}

/**
 * Returns current active catalog.
 */
export function getActiveCatalog() {
  return activeCatalog
}

/**
 * Returns the source of the currently active catalog ('mock' | 'api' | 'custom').
 */
export function getCatalogSource() {
  return catalogSource
}

/**
 * Asynchronously loads live M04 catalogue products through catalogueService.js.
 * Switches activeCatalog to M04 products ONLY when source === 'api' and valid
 * products are returned. Preserves/restores TEMPORARY_MOCK_BUNDLE_PRODUCTS
 * when M04 returns demo data, an empty list, or errors.
 *
 * @param {object} [options]
 * @param {Function} [options.fetchCatalogue] - Optional loader override for testing
 * @returns {Promise<{ source: 'api'|'mock', usedFallback: boolean, count: number }>}
 */
export async function loadCatalogFromM04({ fetchCatalogue } = {}) {
  const runLoad = async () => {
    try {
      const loader =
        typeof fetchCatalogue === 'function'
          ? fetchCatalogue
          : (await import('./catalogueService.js')).getCatalogue

      const result = await loader()
      const products = Array.isArray(result?.products) ? result.products : []

      if (result?.source === 'api' && products.length > 0) {
        const adapted = adaptCatalogueProducts(products)
        if (adapted.length > 0) {
          activeCatalog = adapted
          catalogSource = 'api'
          return {
            source: 'api',
            usedFallback: false,
            count: activeCatalog.length,
          }
        }
      }

      resetCatalogToDefault()
      return {
        source: 'mock',
        usedFallback: true,
        count: activeCatalog.length,
      }
    } catch {
      resetCatalogToDefault()
      return {
        source: 'mock',
        usedFallback: true,
        count: activeCatalog.length,
      }
    }
  }

  if (typeof fetchCatalogue === 'function') {
    return runLoad()
  }

  if (!pendingM04Load) {
    pendingM04Load = runLoad().finally(() => {
      pendingM04Load = null
    })
  }

  return pendingM04Load
}

/**
 * Returns supported event types with metadata.
 */
export function getSupportedEventTypes() {
  return SUPPORTED_EVENT_TYPES.map((type) => ({
    name: type,
    ...(EVENT_TYPE_DETAILS[type] || {}),
  }))
}

/**
 * Generates bundle recommendations for a specific tier.
 *
 * @param {object} criteria - { eventType, guestCount, budget, tier }
 * @returns {object} Generated bundle result
 */
export function getBundleRecommendations(criteria = {}) {
  const {
    eventType,
    guestCount,
    budget,
    tier = BUNDLE_TIERS.STANDARD,
  } = criteria

  return generateBundleRecommendations(
    { eventType, guestCount, budget, tier },
    activeCatalog,
    GUEST_SCALING_RULES
  )
}

/**
 * Generates recommendations across all three bundle tiers (Essential, Standard, Premium)
 * simultaneously so the UI can tab between tiers instantly without recalculating.
 *
 * @param {object} criteria - { eventType, guestCount, budget }
 * @returns {object} { valid, errors, criteria, tiers, defaultTier }
 */
export function getMultiTierBundleRecommendations(criteria = {}) {
  const { eventType, guestCount, budget } = criteria

  const validation = validateBundleInputs(eventType, guestCount, budget)
  if (!validation.valid) {
    return {
      valid: false,
      errors: validation.errors,
      criteria,
      tiers: null,
      defaultTier: BUNDLE_TIERS.ESSENTIAL,
    }
  }

  const numericBudget = Number(budget)

  const essential = generateBundleRecommendations(
    { eventType, guestCount, budget: numericBudget, tier: BUNDLE_TIERS.ESSENTIAL },
    activeCatalog,
    GUEST_SCALING_RULES
  )

  const standard = generateBundleRecommendations(
    { eventType, guestCount, budget: numericBudget, tier: BUNDLE_TIERS.STANDARD },
    activeCatalog,
    GUEST_SCALING_RULES
  )

  const premium = generateBundleRecommendations(
    { eventType, guestCount, budget: numericBudget, tier: BUNDLE_TIERS.PREMIUM },
    activeCatalog,
    GUEST_SCALING_RULES
  )

  // Budget-aware default tier selection:
  // Automatically select the highest package tier whose total cost fits the budget.
  // Fall back to Essential if no tier fits.
  let defaultTier = BUNDLE_TIERS.ESSENTIAL
  if (
    premium.items.length > 0 &&
    premium.totals.totalPackageCost <= numericBudget
  ) {
    defaultTier = BUNDLE_TIERS.PREMIUM
  } else if (
    standard.items.length > 0 &&
    standard.totals.totalPackageCost <= numericBudget
  ) {
    defaultTier = BUNDLE_TIERS.STANDARD
  } else if (
    essential.items.length > 0 &&
    essential.totals.totalPackageCost <= numericBudget
  ) {
    defaultTier = BUNDLE_TIERS.ESSENTIAL
  }

  return {
    valid: true,
    criteria: {
      eventType,
      guestCount: Number(guestCount),
      budget: numericBudget,
    },
    tiers: {
      [BUNDLE_TIERS.ESSENTIAL]: essential,
      [BUNDLE_TIERS.STANDARD]: standard,
      [BUNDLE_TIERS.PREMIUM]: premium,
    },
    tierDetails: BUNDLE_TIER_DETAILS,
    defaultTier,
  }
}

/**
 * Saves a customer bundle configuration to browser storage.
 * Replace with `apiClient.post('/bundles/draft', bundle)` when M07 backend is deployed.
 *
 * @param {object} bundle
 * @returns {boolean}
 */
export function saveBundleDraft(bundle) {
  if (typeof window === 'undefined' || !window.localStorage || !bundle) {
    return false
  }
  try {
    const payload = {
      savedAt: new Date().toISOString(),
      bundle,
    }
    window.localStorage.setItem(BUNDLE_STORAGE_KEY, JSON.stringify(payload))
    return true
  } catch {
    return false
  }
}

/**
 * Loads the last saved bundle configuration from browser storage.
 * Replace with `apiClient.get('/bundles/draft')` when M07 backend is deployed.
 *
 * @returns {object|null}
 */
export function getSavedBundleDraft() {
  if (typeof window === 'undefined' || !window.localStorage) {
    return null
  }
  try {
    const raw = window.localStorage.getItem(BUNDLE_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    return parsed && parsed.bundle ? parsed.bundle : null
  } catch {
    return null
  }
}

/**
 * Clears saved bundle configuration from browser storage.
 */
export function clearBundleDraft() {
  if (typeof window !== 'undefined' && window.localStorage) {
    window.localStorage.removeItem(BUNDLE_STORAGE_KEY)
  }
}

export {
  EVENT_TYPES,
  BUNDLE_TIERS,
  BUNDLE_TIER_DETAILS,
  validateBundleInputs,
  calculateGuestQuantities,
  calculateBundleTotal,
  calculateBudgetStatus,
  calculateRentalSavings,
  adaptCatalogueProduct,
  adaptCatalogueProducts,
}
