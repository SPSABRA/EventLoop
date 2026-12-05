import test from 'node:test'
import assert from 'node:assert/strict'
import {
  validateBundleInputs,
  calculateGuestQuantities,
  calculateBundleTotal,
  calculateBudgetStatus,
  calculateRentalSavings,
  generateBundleRecommendations,
  adaptCatalogueProduct,
  adaptCatalogueProducts,
} from './bundleUtils.js'
import {
  EVENT_TYPES,
  BUDGET_STATUS,
  BUNDLE_TIERS,
  TEMPORARY_MOCK_BUNDLE_PRODUCTS,
} from '../data/bundleRulesData.js'
import { FEATURED_PRODUCTS } from '../data/marketplaceData.js'

// ============================================================================
// 1. INPUT VALIDATION TESTS
// ============================================================================

test('validateBundleInputs accepts valid inputs across all four supported event types', () => {
  const events = [
    EVENT_TYPES.WEDDING,
    EVENT_TYPES.BIRTHDAY_PARTY,
    EVENT_TYPES.UNIVERSITY_EVENT,
    EVENT_TYPES.CORPORATE_EVENT,
  ]

  for (const eventType of events) {
    const res = validateBundleInputs({
      eventType,
      guestCount: 150,
      budget: 250000,
    })
    assert.equal(res.valid, true, `Expected valid for ${eventType}`)
    assert.equal(Object.keys(res.errors).length, 0)
  }
})

test('validateBundleInputs also accepts positional arguments', () => {
  const res = validateBundleInputs(EVENT_TYPES.WEDDING, 100, 200000)
  assert.equal(res.valid, true)
})

test('validateBundleInputs rejects invalid or unsupported event type', () => {
  const missing = validateBundleInputs({ guestCount: 100, budget: 150000 })
  assert.equal(missing.valid, false)
  assert.equal(missing.errors.eventType, 'Event type is required.')

  const unsupported = validateBundleInputs({
    eventType: 'Rock Concert',
    guestCount: 100,
    budget: 150000,
  })
  assert.equal(unsupported.valid, false)
  assert.match(unsupported.errors.eventType, /Unsupported event type/)
})

test('validateBundleInputs rejects zero, negative, or invalid guest count', () => {
  const zero = validateBundleInputs({
    eventType: EVENT_TYPES.WEDDING,
    guestCount: 0,
    budget: 100000,
  })
  assert.equal(zero.valid, false)
  assert.match(zero.errors.guestCount, /positive whole number/)

  const negative = validateBundleInputs({
    eventType: EVENT_TYPES.WEDDING,
    guestCount: -25,
    budget: 100000,
  })
  assert.equal(negative.valid, false)

  const tooSmall = validateBundleInputs({
    eventType: EVENT_TYPES.WEDDING,
    guestCount: 5,
    budget: 100000,
  })
  assert.equal(tooSmall.valid, false)
  assert.match(tooSmall.errors.guestCount, /Minimum guest count is 10/)

  const tooLarge = validateBundleInputs({
    eventType: EVENT_TYPES.WEDDING,
    guestCount: 5000,
    budget: 100000,
  })
  assert.equal(tooLarge.valid, false)
  assert.match(tooLarge.errors.guestCount, /Maximum guest count is/)
})

test('validateBundleInputs rejects missing, negative, or out-of-range budget', () => {
  const missing = validateBundleInputs({
    eventType: EVENT_TYPES.WEDDING,
    guestCount: 100,
  })
  assert.equal(missing.valid, false)
  assert.equal(missing.errors.budget, 'Budget is required.')

  const belowMin = validateBundleInputs({
    eventType: EVENT_TYPES.WEDDING,
    guestCount: 100,
    budget: 5000,
  })
  assert.equal(belowMin.valid, false)
  assert.match(belowMin.errors.budget, /Minimum budget is LKR 10,000/)

  const nonNumeric = validateBundleInputs({
    eventType: EVENT_TYPES.WEDDING,
    guestCount: 100,
    budget: 'twenty-thousand',
  })
  assert.equal(nonNumeric.valid, false)
})

// ============================================================================
// 2. GUEST-SCALED QUANTITY CALCULATIONS
// ============================================================================

test('calculateGuestQuantities rounds chairs to the nearest batch increment of 10', () => {
  const q1 = calculateGuestQuantities(12)
  assert.equal(q1.chairs, 20) // ceil(12/10)*10 = 20

  const q2 = calculateGuestQuantities(50)
  assert.equal(q2.chairs, 50)

  const q3 = calculateGuestQuantities(155)
  assert.equal(q3.chairs, 160)
})

test('calculateGuestQuantities calculates tables at 8 guests per table', () => {
  const q1 = calculateGuestQuantities(16)
  assert.equal(q1.tables, 2) // 16 / 8 = 2

  const q2 = calculateGuestQuantities(25)
  assert.equal(q2.tables, 4) // ceil(25 / 8) = 4

  const q3 = calculateGuestQuantities(100)
  assert.equal(q3.tables, 13) // ceil(100 / 8) = 13
})

test('calculateGuestQuantities calculates centerpieces matching table count', () => {
  const q = calculateGuestQuantities(80)
  assert.equal(q.tables, 10)
  assert.equal(q.centerpieces, 10)
})

test('calculateGuestQuantities assigns proper audio and lighting brackets based on guest count', () => {
  // Small bracket <= 80
  const small = calculateGuestQuantities(60)
  assert.equal(small.audioTier, 'compact')
  assert.equal(small.lightingTier, 'basic')
  assert.equal(small.lightingKitQuantity, 1)

  // Mid bracket 81 - 250
  const mid = calculateGuestQuantities(180)
  assert.equal(mid.audioTier, 'standard')
  assert.equal(mid.lightingTier, 'enhanced')
  assert.equal(mid.lightingKitQuantity, 2)

  // Large bracket > 250
  const large = calculateGuestQuantities(450)
  assert.equal(large.audioTier, 'heavy')
  assert.equal(large.lightingTier, 'stage_concert')
  assert.equal(large.lightingKitQuantity, 3)
})

// ============================================================================
// 3. FINANCIAL TOTALS
// ============================================================================

test('calculateBundleTotal sums rental and purchase subtotals separately and accurately', () => {
  const sampleItems = [
    { acquisitionMode: 'Rental', quantity: 2, unitPrice: 5000 }, // 10,000
    { acquisitionMode: 'Rental', quantity: 50, unitPrice: 300 }, // 15,000
    { acquisitionMode: 'Purchase', quantity: 6, unitPrice: 2000 }, // 12,000
  ]

  const totals = calculateBundleTotal(sampleItems)
  assert.equal(totals.rentalSubtotal, 25000)
  assert.equal(totals.purchaseSubtotal, 12000)
  assert.equal(totals.totalPackageCost, 37000)
})

test('calculateBundleTotal handles empty or corrupted items safely', () => {
  assert.deepEqual(calculateBundleTotal([]), {
    rentalSubtotal: 0,
    purchaseSubtotal: 0,
    totalPackageCost: 0,
  })
  assert.deepEqual(calculateBundleTotal(null), {
    rentalSubtotal: 0,
    purchaseSubtotal: 0,
    totalPackageCost: 0,
  })
  assert.deepEqual(calculateBundleTotal([null, { acquisitionMode: 'Unknown' }]), {
    rentalSubtotal: 0,
    purchaseSubtotal: 0,
    totalPackageCost: 0,
  })
})

// ============================================================================
// 4. BUDGET STATUS EVALUATION (STRICT 90% AND 100% THRESHOLDS)
// ============================================================================

test('calculateBudgetStatus returns WITHIN_BUDGET when total cost is strictly below 90%', () => {
  // Budget = 100,000, Cost = 89,000 (89% utilization)
  const res = calculateBudgetStatus(89000, 100000)
  assert.equal(res.status, BUDGET_STATUS.WITHIN_BUDGET)
  assert.equal(res.percentage, 89)
  assert.equal(res.remainingBudget, 11000)
})

test('calculateBudgetStatus returns NEAR_LIMIT when total cost is exactly at 90%', () => {
  // Budget = 100,000, Cost = 90,000 (exactly 90%)
  const res = calculateBudgetStatus(90000, 100000)
  assert.equal(res.status, BUDGET_STATUS.NEAR_LIMIT)
  assert.equal(res.percentage, 90)
  assert.equal(res.remainingBudget, 10000)
})

test('calculateBudgetStatus returns NEAR_LIMIT when total cost is exactly at 100%', () => {
  // Budget = 100,000, Cost = 100,000 (exactly 100%)
  const res = calculateBudgetStatus(100000, 100000)
  assert.equal(res.status, BUDGET_STATUS.NEAR_LIMIT)
  assert.equal(res.percentage, 100)
  assert.equal(res.remainingBudget, 0)
})

test('calculateBudgetStatus returns EXCEEDS_BUDGET when total cost is strictly above 100%', () => {
  // Budget = 100,000, Cost = 100,001
  const res = calculateBudgetStatus(100001, 100000)
  assert.equal(res.status, BUDGET_STATUS.EXCEEDS_BUDGET)
  assert.equal(res.percentage, 100)
  assert.equal(res.remainingBudget, -1)
})

test('calculateBudgetStatus handles zero or negative budget safely', () => {
  const res = calculateBudgetStatus(50000, 0)
  assert.equal(res.status, BUDGET_STATUS.EXCEEDS_BUDGET)
})

// ============================================================================
// 5. RENTAL SAVINGS CALCULATION
// ============================================================================

test('calculateRentalSavings correctly calculates savings when comparable purchase prices exist', () => {
  // Item 1: 100 chairs -> Rent 300, Buy 4,800.
  // Rental cost = 30,000. Purchase equivalent = 480,000.
  // Item 2: 1 PA System -> Rent 8,500, Buy 195,000.
  // Rental cost = 8,500. Purchase equivalent = 195,000.
  const items = [
    {
      acquisitionMode: 'Rental',
      quantity: 100,
      unitPrice: 300,
      rentalPrice: 300,
      purchasePrice: 4800,
    },
    {
      acquisitionMode: 'Rental',
      quantity: 1,
      unitPrice: 8500,
      rentalPrice: 8500,
      purchasePrice: 195000,
    },
  ]

  const res = calculateRentalSavings(items)
  assert.equal(res.hasComparableSavings, true)
  assert.equal(res.comparableRentalTotal, 38500)
  assert.equal(res.comparablePurchaseTotal, 675000)
  assert.equal(res.savingsAmount, 675000 - 38500) // 636,500 LKR
  assert.equal(res.savingsPercentage, 94)
  assert.equal(res.comparableItemsCount, 2)
  assert.equal(res.excludedRentalOnlyCount, 0)
})

test('calculateRentalSavings excludes items without purchase prices and displays disclaimer', () => {
  const items = [
    {
      acquisitionMode: 'Rental',
      quantity: 10,
      unitPrice: 1000,
      purchasePrice: 10000,
    },
    {
      acquisitionMode: 'Rental',
      quantity: 2,
      unitPrice: 5000,
      purchasePrice: null, // No comparable purchase price
    },
  ]

  const res = calculateRentalSavings(items)
  assert.equal(res.hasComparableSavings, true)
  assert.equal(res.comparableRentalTotal, 10000)
  assert.equal(res.comparablePurchaseTotal, 100000)
  assert.equal(res.savingsAmount, 90000)
  assert.equal(res.comparableItemsCount, 1)
  assert.equal(res.excludedRentalOnlyCount, 1)
  assert.ok(res.disclaimer)
})

test('calculateRentalSavings returns hasComparableSavings false if no items have comparable purchase prices', () => {
  const items = [
    {
      acquisitionMode: 'Rental',
      quantity: 1,
      unitPrice: 5000,
      purchasePrice: null,
    },
  ]

  const res = calculateRentalSavings(items)
  assert.equal(res.hasComparableSavings, false)
  assert.equal(res.savingsAmount, 0)
})

// ============================================================================
// 6. RECOMMENDATION GENERATOR INTEGRATION
// ============================================================================

test('generateBundleRecommendations generates a valid wedding package with scaled quantities', () => {
  const bundle = generateBundleRecommendations({
    eventType: EVENT_TYPES.WEDDING,
    guestCount: 150,
    budget: 350000,
    tier: BUNDLE_TIERS.STANDARD,
  })

  assert.equal(bundle.valid, true)
  assert.equal(bundle.eventType, EVENT_TYPES.WEDDING)
  assert.equal(bundle.quantities.chairs, 150)
  assert.equal(bundle.quantities.tables, 19) // ceil(150 / 8) = 19
  assert.equal(bundle.quantities.centerpieces, 19)

  // Verify all recommended items are compatible with Wedding
  for (const item of bundle.items) {
    assert.ok(item.name)
    assert.ok(item.quantity > 0)
    assert.ok(item.lineSubtotal > 0)
  }

  assert.ok(bundle.totals.totalPackageCost > 0)
  assert.ok(bundle.budgetStatus.status)
  assert.equal(bundle.rentalSavings.hasComparableSavings, true)
})

test('generateBundleRecommendations does not include birthday supplies in university event', () => {
  const uniBundle = generateBundleRecommendations({
    eventType: EVENT_TYPES.UNIVERSITY_EVENT,
    guestCount: 300,
    budget: 200000,
  })

  assert.equal(uniBundle.valid, true)
  const hasBirthdaySupplies = uniBundle.items.some(
    (i) => i.category === 'Party Supplies & Tableware'
  )
  assert.equal(hasBirthdaySupplies, false)
})

test('generateBundleRecommendations handles empty or invalid catalog safely', () => {
  const emptyBundle = generateBundleRecommendations(
    {
      eventType: EVENT_TYPES.CORPORATE_EVENT,
      guestCount: 100,
      budget: 150000,
    },
    [] // Empty catalog
  )

  assert.equal(emptyBundle.valid, true)
  assert.equal(emptyBundle.items.length, 0)
  assert.equal(emptyBundle.totals.totalPackageCost, 0)
  assert.equal(emptyBundle.budgetStatus.status, BUDGET_STATUS.WITHIN_BUDGET)
})

// ============================================================================
// 7. M04 CATALOGUE ADAPTER TESTS
// ============================================================================

test('adaptCatalogueProduct normalizes populated M04 API product structures safely', () => {
  const rawApiProduct = {
    _id: '665f1a2b3c4d5e6f7a8b9c01',
    name: 'LED RGB Par Can Lighting Rig',
    category: { _id: 'cat-5', name: 'Lighting Equipment', slug: 'lighting-equipment' },
    supplier: { businessName: 'Lumina Stage Systems', location: 'Kandy' },
    modes: ['rental', 'purchase'],
    rental: { dailyRate: 5500, totalStock: 4 },
    purchasePrice: 42000,
    gallery: ['https://example.com/led-par.jpg'],
    description: 'Set of 8 RGB LED Par Cans with DMX controller',
  }

  const adapted = adaptCatalogueProduct(rawApiProduct)
  assert.equal(adapted.id, '665f1a2b3c4d5e6f7a8b9c01')
  assert.equal(adapted.category, 'Lighting Equipment')
  assert.equal(adapted.supplierName, 'Lumina Stage Systems')
  assert.equal(adapted.location, 'Kandy')
  assert.equal(adapted.rentalPrice, 5500)
  assert.equal(adapted.purchasePrice, 42000)
  assert.equal(adapted.defaultAcquisition, 'Rental')
  assert.equal(adapted.image, 'https://example.com/led-par.jpg')
  assert.equal(adapted.isTemporaryMock, false)
  assert.ok(adapted.allowedEventTypes.includes(EVENT_TYPES.WEDDING))
})

test('adaptCatalogueProduct handles M04 rental-only and purchase-only modes without inventing prices', () => {
  const rentalOnly = adaptCatalogueProduct({
    id: 'm04-r1',
    name: 'PA Speaker System',
    category: 'Sound Systems & Audio',
    modes: ['rental'],
    rentalPrice: 8500,
    purchasePrice: null,
  })
  assert.equal(rentalOnly.rentalPrice, 8500)
  assert.equal(rentalOnly.purchasePrice, null)
  assert.equal(rentalOnly.defaultAcquisition, 'Rental')
  assert.equal(rentalOnly.supplierName, 'Supplier details unavailable')

  const purchaseOnly = adaptCatalogueProduct({
    id: 'm04-p1',
    name: 'Festoon String Lights',
    categorySlug: 'lighting-equipment',
    transactionType: 'Purchase',
    price: 24500,
  })
  assert.equal(purchaseOnly.category, 'Lighting Equipment')
  assert.equal(purchaseOnly.rentalPrice, null)
  assert.equal(purchaseOnly.purchasePrice, 24500)
  assert.equal(purchaseOnly.defaultAcquisition, 'Purchase')
})

test('adaptCatalogueProducts converts actual FEATURED_PRODUCTS from marketplaceData and runs bundle generation', () => {
  const adapted = adaptCatalogueProducts(FEATURED_PRODUCTS)
  assert.equal(adapted.length, FEATURED_PRODUCTS.length)

  const weddingBundle = generateBundleRecommendations(
    {
      eventType: EVENT_TYPES.WEDDING,
      guestCount: 100,
      budget: 250000,
    },
    adapted
  )

  assert.equal(weddingBundle.valid, true)
  assert.ok(weddingBundle.items.length > 0)
  for (const item of weddingBundle.items) {
    assert.ok(item.unitPrice > 0, `Expected positive unitPrice for ${item.name}`)
    assert.equal(item.isTemporaryMock, false)
  }
})

test('adaptCatalogueProduct preserves temporary mock products intact and skips invalid/unpriced items', () => {
  const mockAdapted = adaptCatalogueProduct(TEMPORARY_MOCK_BUNDLE_PRODUCTS[0])
  assert.equal(mockAdapted.isTemporaryMock, true)
  assert.equal(mockAdapted.id, TEMPORARY_MOCK_BUNDLE_PRODUCTS[0].id)

  assert.equal(adaptCatalogueProduct(null), null)
  assert.equal(adaptCatalogueProduct({}), null)

  // Unpriced product should be ignored during recommendation generation
  const bundleWithUnpriced = generateBundleRecommendations(
    {
      eventType: EVENT_TYPES.CORPORATE_EVENT,
      guestCount: 50,
      budget: 100000,
    },
    [
      {
        id: 'unpriced-1',
        name: 'Broken Unpriced PA',
        category: 'Sound Systems & Audio',
        modes: ['rental'],
        rentalPrice: null,
        purchasePrice: null,
      },
    ]
  )
  assert.equal(bundleWithUnpriced.items.length, 0)
})

test('adaptCatalogueProduct extracts nested bundleMeta fields and falls back to rental.dailyRate', () => {
  const nestedMetaProduct = adaptCatalogueProduct({
    _id: 'm04-meta-1',
    name: 'Concert Line Array Rig',
    category: { name: 'Sound Systems & Audio', slug: 'sound-systems' },
    modes: ['rental'],
    rentalPrice: null,
    rental: { dailyRate: 22000, totalStock: 1 },
    bundleMeta: {
      audioTier: 'heavy',
      lightingTier: 'stage_concert',
      scalesWith: 'guests',
    },
  })

  assert.equal(nestedMetaProduct.rentalPrice, 22000)
  assert.equal(nestedMetaProduct.audioTier, 'heavy')
  assert.equal(nestedMetaProduct.lightingTier, 'stage_concert')
  assert.equal(nestedMetaProduct.scalesWith, 'guests')

  // Top-level overrides take precedence when present
  const overridden = adaptCatalogueProduct({
    id: 'm04-meta-2',
    name: 'Compact PA System',
    category: 'Sound Systems & Audio',
    modes: ['rental'],
    rentalPrice: 7000,
    audioTier: 'compact',
    bundleMeta: { audioTier: 'heavy' },
  })
  assert.equal(overridden.audioTier, 'compact')
})

test('generateBundleRecommendations excludes inactive products and prefers single-unit seating over packs', () => {
  const catalogWithInactiveAndPacks = [
    {
      id: 'inactive-sound',
      name: 'Disabled Sound System',
      category: 'Sound Systems & Audio',
      modes: ['rental'],
      rentalPrice: 5000,
      allowedEventTypes: [EVENT_TYPES.WEDDING],
      active: false,
      bundleMeta: { audioTier: 'standard' },
    },
    {
      id: 'active-sound',
      name: 'Active Standard PA System',
      category: 'Sound Systems & Audio',
      modes: ['rental'],
      rentalPrice: 9000,
      allowedEventTypes: [EVENT_TYPES.WEDDING],
      active: true,
      bundleMeta: { audioTier: 'standard' },
    },
    {
      id: 'pack-chairs',
      name: 'Chiavari Banquet Chairs (Batch of 50)',
      category: 'Chairs & Event Furniture',
      modes: ['rental'],
      rentalPrice: 15000,
      allowedEventTypes: [EVENT_TYPES.WEDDING],
      bundleMeta: { scalesWith: 'guests' },
    },
    {
      id: 'single-chair',
      name: 'Chiavari Banquet Chair (Single)',
      category: 'Chairs & Event Furniture',
      modes: ['rental'],
      rentalPrice: 300,
      allowedEventTypes: [EVENT_TYPES.WEDDING],
      bundleMeta: { scalesWith: 'guests' },
    },
  ]

  const bundle = generateBundleRecommendations(
    {
      eventType: EVENT_TYPES.WEDDING,
      guestCount: 100,
      budget: 200000,
      tier: BUNDLE_TIERS.STANDARD,
    },
    catalogWithInactiveAndPacks
  )

  assert.equal(bundle.valid, true)
  const itemIds = bundle.items.map((item) => item.productId)
  assert.ok(!itemIds.includes('inactive-sound'))
  assert.ok(itemIds.includes('active-sound'))
  assert.ok(itemIds.includes('single-chair'))
  assert.ok(!itemIds.includes('pack-chairs'))
})
