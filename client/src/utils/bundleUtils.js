/**
 * EventLoop — Event Bundle Builder Pure Algorithmic Engine (M06)
 *
 * Reusable, pure JavaScript calculation & rule-based recommendation logic.
 * Zero external AI/ML dependencies.
 *
 * Integrates directly with:
 * - client/src/data/bundleRulesData.js
 */

import {
  SUPPORTED_EVENT_TYPES,
  GUEST_SCALING_RULES,
  BUDGET_STATUS,
  BUDGET_THRESHOLDS,
  BUDGET_STATUS_CONFIG,
  SAVINGS_CONFIG,
  BUNDLE_TIERS,
  TEMPORARY_MOCK_BUNDLE_PRODUCTS,
} from '../data/bundleRulesData.js'

// ============================================================================
// 1. INPUT VALIDATION
// ============================================================================

/**
 * Validates the core criteria required to generate an event bundle.
 * Accepts either an object ({ eventType, guestCount, budget }) or positional arguments.
 *
 * @param {string|object} arg1 - Event type string or parameter object
 * @param {number} [arg2] - Expected guest count
 * @param {number} [arg3] - Budget in LKR
 * @returns {{ valid: boolean, errors: Record<string, string> }}
 */
export function validateBundleInputs(arg1, arg2, arg3) {
  const params =
    typeof arg1 === 'object' && arg1 !== null
      ? arg1
      : { eventType: arg1, guestCount: arg2, budget: arg3 }

  const errors = {}

  // 1. Event Type Validation
  if (!params.eventType || typeof params.eventType !== 'string') {
    errors.eventType = 'Event type is required.'
  } else if (!SUPPORTED_EVENT_TYPES.includes(params.eventType.trim())) {
    errors.eventType = `Unsupported event type "${params.eventType}". Please choose from: ${SUPPORTED_EVENT_TYPES.join(', ')}.`
  }

  // 2. Guest Count Validation
  const rawGuests = Number(params.guestCount)
  if (
    params.guestCount === undefined ||
    params.guestCount === null ||
    params.guestCount === '' ||
    Number.isNaN(rawGuests)
  ) {
    errors.guestCount = 'Guest count is required.'
  } else if (!Number.isInteger(rawGuests) || rawGuests <= 0) {
    errors.guestCount = 'Guest count must be a positive whole number.'
  } else if (rawGuests < SAVINGS_CONFIG.MIN_GUEST_COUNT) {
    errors.guestCount = `Minimum guest count is ${SAVINGS_CONFIG.MIN_GUEST_COUNT} guests.`
  } else if (rawGuests > SAVINGS_CONFIG.MAX_GUEST_COUNT) {
    errors.guestCount = `Maximum guest count is ${SAVINGS_CONFIG.MAX_GUEST_COUNT.toLocaleString()} guests.`
  }

  // 3. Budget Validation (in LKR)
  const rawBudget = Number(params.budget)
  if (
    params.budget === undefined ||
    params.budget === null ||
    params.budget === '' ||
    Number.isNaN(rawBudget)
  ) {
    errors.budget = 'Budget is required.'
  } else if (rawBudget <= 0) {
    errors.budget = 'Budget must be greater than zero.'
  } else if (rawBudget < SAVINGS_CONFIG.MIN_BUDGET_LKR) {
    errors.budget = `Minimum budget is LKR ${SAVINGS_CONFIG.MIN_BUDGET_LKR.toLocaleString()}.`
  } else if (rawBudget > SAVINGS_CONFIG.MAX_BUDGET_LKR) {
    errors.budget = `Maximum budget is LKR ${SAVINGS_CONFIG.MAX_BUDGET_LKR.toLocaleString()}.`
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  }
}

// ============================================================================
// 2. GUEST-SCALED QUANTITY CALCULATIONS
// ============================================================================

/**
 * Calculates item quantities and technical tiers from a guest count
 * using the configurable rules in bundleRulesData.js.
 *
 * @param {number} guestCount - Number of expected guests
 * @param {object} [scalingRules=GUEST_SCALING_RULES] - Configurable scaling rules
 * @returns {object} Calculated quantities and tiers
 */
export function calculateGuestQuantities(
  guestCount,
  scalingRules = GUEST_SCALING_RULES
) {
  const safeGuests = Math.max(1, Math.round(Number(guestCount) || 1))

  // 1. Chairs Calculation (1 chair per guest, rounded to batch increment)
  const chairRules = scalingRules.CHAIRS || {}
  const chairRatio = chairRules.ratioPerGuest || 1
  const chairBatch = chairRules.batchIncrement || 1
  const minChairs = chairRules.minQuantity || 1
  const rawChairs = safeGuests * chairRatio
  const chairs = Math.max(
    minChairs,
    Math.ceil(rawChairs / chairBatch) * chairBatch
  )

  // 2. Tables Calculation (1 banquet table per N guests)
  const tableRules = scalingRules.TABLES || {}
  const guestsPerTable = tableRules.guestsPerTable || 8
  const minTables = tableRules.minQuantity || 1
  const tables = Math.max(minTables, Math.ceil(safeGuests / guestsPerTable))

  // 3. Centerpieces Calculation (1 centerpiece per table)
  const centerpieceRules = scalingRules.CENTERPIECES || {}
  const ratioPerTable = centerpieceRules.ratioPerTable || 1
  const minCenterpieces = centerpieceRules.minQuantity || 1
  const centerpieces = Math.max(
    minCenterpieces,
    Math.ceil(tables * ratioPerTable)
  )

  // 4. Audio Equipment Tier Lookup
  const audioBrackets = scalingRules.AUDIO || []
  let matchedAudio = audioBrackets[audioBrackets.length - 1] || {
    tier: 'standard',
    description: 'Standard PA System',
    suggestedWattage: '1500W',
  }
  for (const bracket of audioBrackets) {
    if (safeGuests <= bracket.maxGuests) {
      matchedAudio = bracket
      break
    }
  }

  // 5. Lighting Equipment Tier Lookup
  const lightingBrackets = scalingRules.LIGHTING || []
  let matchedLighting = lightingBrackets[lightingBrackets.length - 1] || {
    tier: 'basic',
    kitQuantity: 1,
    description: 'Basic Ambient Lighting',
  }
  for (const bracket of lightingBrackets) {
    if (safeGuests <= bracket.maxGuests) {
      matchedLighting = bracket
      break
    }
  }

  return {
    guestCount: safeGuests,
    chairs,
    tables,
    centerpieces,
    audioTier: matchedAudio.tier,
    audioDescription: matchedAudio.description,
    audioWattage: matchedAudio.suggestedWattage,
    lightingTier: matchedLighting.tier,
    lightingKitQuantity: matchedLighting.kitQuantity || 1,
    lightingDescription: matchedLighting.description,
  }
}

// ============================================================================
// 3. FINANCIAL TOTALS & SUBTOTALS
// ============================================================================

/**
 * Calculates rental and purchase subtotals and combined package total.
 * Safely ignores missing prices or non-array inputs.
 *
 * @param {Array<object>} items - List of bundle items
 * @returns {{ rentalSubtotal: number, purchaseSubtotal: number, totalPackageCost: number }}
 */
export function calculateBundleTotal(items) {
  if (!Array.isArray(items)) {
    return {
      rentalSubtotal: 0,
      purchaseSubtotal: 0,
      totalPackageCost: 0,
    }
  }

  let rentalSubtotal = 0
  let purchaseSubtotal = 0

  for (const item of items) {
    if (!item) continue
    const qty = Math.max(0, Number(item.quantity) || 0)
    const unitPrice = Math.max(0, Number(item.unitPrice) || 0)
    const lineTotal = Math.round(qty * unitPrice)

    if (item.acquisitionMode === 'Rental') {
      rentalSubtotal += lineTotal
    } else if (item.acquisitionMode === 'Purchase') {
      purchaseSubtotal += lineTotal
    }
  }

  return {
    rentalSubtotal,
    purchaseSubtotal,
    totalPackageCost: rentalSubtotal + purchaseSubtotal,
  }
}

// ============================================================================
// 4. BUDGET STATUS EVALUATION
// ============================================================================

/**
 * Evaluates budget feasibility against the strict user-defined thresholds:
 * - Within Budget: Total cost < 90% of budget.
 * - Near Limit: Total cost >= 90% and <= 100% of budget.
 * - Exceeds Budget: Total cost > 100% of budget.
 *
 * @param {number} totalPackageCost - Total cost in LKR
 * @param {number} budget - Customer budget in LKR
 * @returns {object} Status evaluation and styling configuration
 */
export function calculateBudgetStatus(totalPackageCost, budget) {
  const safeCost = Math.max(0, Number(totalPackageCost) || 0)
  const safeBudget = Number(budget) || 0

  if (safeBudget <= 0) {
    return {
      status: BUDGET_STATUS.EXCEEDS_BUDGET,
      ratio: 1,
      percentage: 100,
      remainingBudget: 0,
      difference: safeCost,
      config: BUDGET_STATUS_CONFIG[BUDGET_STATUS.EXCEEDS_BUDGET],
    }
  }

  const ratio = safeCost / safeBudget
  const percentage = Math.round(ratio * 100)
  const remainingBudget = Math.round(safeBudget - safeCost)

  let status = BUDGET_STATUS.WITHIN_BUDGET
  if (ratio > BUDGET_THRESHOLDS.MAX_BUDGET_RATIO) {
    status = BUDGET_STATUS.EXCEEDS_BUDGET
  } else if (ratio >= BUDGET_THRESHOLDS.NEAR_LIMIT_RATIO) {
    status = BUDGET_STATUS.NEAR_LIMIT
  }

  return {
    status,
    ratio,
    percentage,
    remainingBudget,
    difference: Math.abs(remainingBudget),
    config: BUDGET_STATUS_CONFIG[status],
  }
}

// ============================================================================
// 5. RENTAL SAVINGS CALCULATION
// ============================================================================

/**
 * Calculates estimated economic savings when renting equipment compared to
 * outright purchasing.
 *
 * Strict Rule: Only includes items that:
 * 1. Are designated for 'Rental'
 * 2. Possess a valid, comparable purchasePrice (> 0)
 *
 * Never invents purchase prices for rental-only items.
 *
 * @param {Array<object>} items - Array of bundle items
 * @returns {object} Savings metrics and breakdown
 */
export function calculateRentalSavings(items) {
  if (!Array.isArray(items) || items.length === 0) {
    return {
      hasComparableSavings: false,
      savingsAmount: 0,
      savingsPercentage: 0,
      comparablePurchaseTotal: 0,
      comparableRentalTotal: 0,
      comparableItemsCount: 0,
      excludedRentalOnlyCount: 0,
      disclaimer: SAVINGS_CONFIG.DISCLAIMER_TEXT,
    }
  }

  let comparablePurchaseTotal = 0
  let comparableRentalTotal = 0
  let comparableItemsCount = 0
  let excludedRentalOnlyCount = 0

  for (const item of items) {
    if (!item || item.acquisitionMode !== 'Rental') continue

    const qty = Math.max(0, Number(item.quantity) || 0)
    const rentalRate = Number(item.unitPrice ?? item.rentalPrice)
    const purchaseRate = Number(item.comparablePurchasePrice ?? item.purchasePrice)

    const hasRentalRate = !Number.isNaN(rentalRate) && rentalRate > 0
    const hasPurchaseRate = !Number.isNaN(purchaseRate) && purchaseRate > 0

    if (hasRentalRate && hasPurchaseRate) {
      comparableRentalTotal += Math.round(qty * rentalRate)
      comparablePurchaseTotal += Math.round(qty * purchaseRate)
      comparableItemsCount += 1
    } else {
      excludedRentalOnlyCount += 1
    }
  }

  if (comparableItemsCount === 0 || comparablePurchaseTotal <= comparableRentalTotal) {
    return {
      hasComparableSavings: false,
      savingsAmount: 0,
      savingsPercentage: 0,
      comparablePurchaseTotal,
      comparableRentalTotal,
      comparableItemsCount,
      excludedRentalOnlyCount,
      disclaimer: SAVINGS_CONFIG.DISCLAIMER_TEXT,
    }
  }

  const savingsAmount = comparablePurchaseTotal - comparableRentalTotal
  const savingsPercentage = Math.round(
    (savingsAmount / comparablePurchaseTotal) * 100
  )

  return {
    hasComparableSavings: true,
    savingsAmount,
    savingsPercentage,
    comparablePurchaseTotal,
    comparableRentalTotal,
    comparableItemsCount,
    excludedRentalOnlyCount,
    disclaimer:
      excludedRentalOnlyCount > 0
        ? SAVINGS_CONFIG.DISCLAIMER_TEXT
        : null,
  }
}

// ============================================================================
// 6. RULE-BASED RECOMMENDATION GENERATOR
// ============================================================================

/**
 * Builds a deterministic bundle package based on event type, guest count, and tier.
 * Completely rule-based (zero AI). Filters out incompatible products and scales quantities.
 *
 * @param {object} params - { eventType, guestCount, budget, tier }
 * @param {Array<object>} [catalog=TEMPORARY_MOCK_BUNDLE_PRODUCTS] - Product pool
 * @param {object} [scalingRules=GUEST_SCALING_RULES] - Configurable scaling rules
 * @returns {object} Complete generated bundle
 */
export function generateBundleRecommendations(
  params = {},
  catalog = TEMPORARY_MOCK_BUNDLE_PRODUCTS,
  scalingRules = GUEST_SCALING_RULES
) {
  const { eventType, guestCount, budget, tier = BUNDLE_TIERS.STANDARD } = params

  const validation = validateBundleInputs(eventType, guestCount, budget)
  if (!validation.valid) {
    return {
      valid: false,
      errors: validation.errors,
      tier,
      items: [],
      totals: { rentalSubtotal: 0, purchaseSubtotal: 0, totalPackageCost: 0 },
      budgetStatus: calculateBudgetStatus(0, budget || 0),
      rentalSavings: calculateRentalSavings([]),
    }
  }

  const quantities = calculateGuestQuantities(guestCount, scalingRules)
  const safeCatalog = Array.isArray(catalog) ? catalog : []

  // Filter catalog strictly by event compatibility
  const compatibleProducts = safeCatalog.filter(
    (p) =>
      Array.isArray(p.allowedEventTypes) &&
      p.allowedEventTypes.includes(eventType)
  )

  const items = []

  // Helper to pick a product by category and optional matcher
  const pickProduct = (category, matcher = () => true) => {
    return compatibleProducts.find(
      (p) => p.category === category && matcher(p)
    )
  }

  // --- Rule 1: Sound Systems & Audio ---
  // If tier is essential, prefer compact if available; if heavy guest count, pick heavy
  let soundProduct
  if (quantities.audioTier === 'heavy' || tier === BUNDLE_TIERS.PREMIUM) {
    soundProduct =
      pickProduct('Sound Systems & Audio', (p) => p.audioTier === 'heavy') ||
      pickProduct('Sound Systems & Audio')
  } else {
    soundProduct =
      pickProduct('Sound Systems & Audio', (p) => p.audioTier === 'compact') ||
      pickProduct('Sound Systems & Audio')
  }

  if (soundProduct) {
    items.push(createBundleItem(soundProduct, 1, 'Rental', quantities.audioDescription))
  }

  // --- Rule 2: Chairs & Seating ---
  // Weddings prefer Chiavari chairs; University prefer stacking chairs
  let chairProduct
  if (eventType === 'University Event' || tier === BUNDLE_TIERS.ESSENTIAL) {
    chairProduct =
      pickProduct('Chairs & Event Furniture', (p) =>
        p.id.includes('chair-02') || p.name.toLowerCase().includes('stacking')
      ) || pickProduct('Chairs & Event Furniture', (p) => p.scalesWith === 'guests')
  } else {
    chairProduct =
      pickProduct('Chairs & Event Furniture', (p) =>
        p.id.includes('chair-01') || p.name.toLowerCase().includes('chiavari')
      ) || pickProduct('Chairs & Event Furniture', (p) => p.scalesWith === 'guests')
  }

  if (chairProduct) {
    items.push(
      createBundleItem(
        chairProduct,
        quantities.chairs,
        'Rental',
        `${quantities.chairs} chairs allocated for ${quantities.guestCount} guests (rounded to nearest 10).`
      )
    )
  }

  // --- Rule 3: Banquet Tables (if applicable to event) ---
  const tableProduct = pickProduct('Chairs & Event Furniture', (p) => p.scalesWith === 'tables')
  if (tableProduct && eventType !== 'Birthday Party') {
    items.push(
      createBundleItem(
        tableProduct,
        quantities.tables,
        'Rental',
        `${quantities.tables} banquet tables (8 guests per table).`
      )
    )
  }

  // --- Rule 4: Table Centerpieces (for Wedding / Corporate) ---
  const centerpieceProduct = pickProduct('Table Centerpieces')
  if (centerpieceProduct && (eventType === 'Wedding' || eventType === 'Corporate Event')) {
    // In essential tier, client can rent; default is purchase/resale
    const mode = tier === BUNDLE_TIERS.ESSENTIAL ? 'Rental' : centerpieceProduct.defaultAcquisition
    items.push(
      createBundleItem(
        centerpieceProduct,
        quantities.centerpieces,
        mode,
        `1 centerpiece per banquet table (${quantities.tables} tables).`
      )
    )
  }

  // --- Rule 5: Backdrops & Stage Walls ---
  const backdropProduct = pickProduct('Backdrops & Stage Walls')
  if (backdropProduct) {
    items.push(
      createBundleItem(
        backdropProduct,
        1,
        'Rental',
        'Focal stage wall / event photo arch backdrop.'
      )
    )
  }

  // --- Rule 6: Lighting Equipment ---
  let lightingProduct
  if (quantities.lightingTier === 'stage_concert' || tier === BUNDLE_TIERS.PREMIUM) {
    lightingProduct =
      pickProduct('Lighting Equipment', (p) => p.lightingTier === 'enhanced') ||
      pickProduct('Lighting Equipment')
  } else {
    lightingProduct =
      pickProduct('Lighting Equipment', (p) => p.lightingTier === 'basic') ||
      pickProduct('Lighting Equipment')
  }

  if (lightingProduct) {
    items.push(
      createBundleItem(
        lightingProduct,
        quantities.lightingKitQuantity,
        'Rental',
        quantities.lightingDescription
      )
    )
  }

  // --- Rule 7: Party Supplies (for Birthday Party) ---
  if (eventType === 'Birthday Party') {
    const suppliesProduct = pickProduct('Party Supplies & Tableware')
    if (suppliesProduct) {
      items.push(
        createBundleItem(
          suppliesProduct,
          1,
          suppliesProduct.defaultAcquisition || 'Purchase',
          'Thematic celebration starter pack.'
        )
      )
    }
  }

  // Financial calculations
  const totals = calculateBundleTotal(items)
  const budgetStatus = calculateBudgetStatus(totals.totalPackageCost, budget)
  const rentalSavings = calculateRentalSavings(items)

  return {
    valid: true,
    eventType,
    guestCount: quantities.guestCount,
    budget: Number(budget),
    tier,
    quantities,
    items,
    totals,
    budgetStatus,
    rentalSavings,
  }
}

/**
 * Internal helper to structure bundle items consistently.
 */
function createBundleItem(product, quantity, acquisitionMode, allocationReason) {
  const mode = acquisitionMode || product.defaultAcquisition || 'Rental'
  const unitPrice =
    mode === 'Rental'
      ? product.rentalPrice || 0
      : product.purchasePrice || 0

  const lineSubtotal = Math.round(quantity * unitPrice)

  const hasComparablePurchasePrice =
    Boolean(product.purchasePrice && Number(product.purchasePrice) > 0)
  const hasComparableRentalPrice =
    Boolean(product.rentalPrice && Number(product.rentalPrice) > 0)

  return {
    id: `bnd-item-${product.id}`,
    productId: product.id,
    name: product.name,
    category: product.category,
    image: product.image,
    supplierName: product.supplierName,
    location: product.location,
    unitLabel: product.unitLabel,
    quantity,
    acquisitionMode: mode,
    unitPrice,
    lineSubtotal,
    allocationReason,
    rentalPrice: product.rentalPrice ?? null,
    purchasePrice: product.purchasePrice ?? null,
    hasComparablePurchasePrice,
    hasComparableRentalPrice,
    isTemporaryMock: Boolean(product.isTemporaryMock),
  }
}
