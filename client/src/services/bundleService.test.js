import test from 'node:test'
import assert from 'node:assert/strict'
import {
  getSupportedEventTypes,
  getActiveCatalog,
  getCatalogSource,
  getBundleRecommendations,
  getMultiTierBundleRecommendations,
  setCustomCatalog,
  resetCatalogToDefault,
  loadCatalogFromM04,
  BUNDLE_TIERS,
} from './bundleService.js'
import { BUDGET_STATUS, TEMPORARY_MOCK_BUNDLE_PRODUCTS } from '../data/bundleRulesData.js'

test('getSupportedEventTypes returns 4 supported event types with details', () => {
  const types = getSupportedEventTypes()
  assert.equal(types.length, 4)
  const names = types.map((t) => t.name)
  assert.ok(names.includes('Wedding'))
  assert.ok(names.includes('Birthday Party'))
  assert.ok(names.includes('University Event'))
  assert.ok(names.includes('Corporate Event'))
})

test('getActiveCatalog returns default temporary mock products', () => {
  const catalog = getActiveCatalog()
  assert.ok(catalog.length >= 10)
  assert.ok(catalog.some((p) => p.isTemporaryMock))
})

test('getBundleRecommendations handles valid and invalid criteria', () => {
  // Invalid criteria
  const invalid = getBundleRecommendations({
    eventType: 'Invalid Event',
    guestCount: 0,
    budget: 0,
  })
  assert.equal(invalid.valid, false)
  assert.ok(invalid.errors.eventType)

  // Valid criteria
  const valid = getBundleRecommendations({
    eventType: 'Wedding',
    guestCount: 100,
    budget: 200000,
    tier: BUNDLE_TIERS.STANDARD,
  })
  assert.equal(valid.valid, true)
  assert.ok(valid.items.length > 0)
  assert.ok(valid.totals.totalPackageCost > 0)
  assert.ok(valid.budgetStatus.status)
})

test('getMultiTierBundleRecommendations generates all three tiers and selects highest fitting tier', () => {
  const res = getMultiTierBundleRecommendations({
    eventType: 'Corporate Event',
    guestCount: 120,
    budget: 250000,
  })

  assert.equal(res.valid, true)
  assert.ok(res.tiers[BUNDLE_TIERS.ESSENTIAL])
  assert.ok(res.tiers[BUNDLE_TIERS.STANDARD])
  assert.ok(res.tiers[BUNDLE_TIERS.PREMIUM])
  // At 250,000 LKR all tiers fit; Premium is 146,000 <= 250,000
  assert.equal(res.defaultTier, BUNDLE_TIERS.PREMIUM)
  assert.equal(
    res.tiers[res.defaultTier].budgetStatus.status,
    BUDGET_STATUS.WITHIN_BUDGET
  )

  assert.ok(res.tiers[BUNDLE_TIERS.ESSENTIAL].totals.totalPackageCost > 0)
  assert.ok(res.tiers[BUNDLE_TIERS.STANDARD].totals.totalPackageCost > 0)
  assert.ok(res.tiers[BUNDLE_TIERS.PREMIUM].totals.totalPackageCost > 0)
})

test('getMultiTierBundleRecommendations selects Standard when Premium exceeds budget', () => {
  // Corporate 120 guests: Essential ~74,350, Standard ~122,500, Premium ~146,000
  const res = getMultiTierBundleRecommendations({
    eventType: 'Corporate Event',
    guestCount: 120,
    budget: 130000,
  })

  assert.equal(res.valid, true)
  assert.equal(res.defaultTier, BUNDLE_TIERS.STANDARD)
  assert.equal(
    res.tiers[BUNDLE_TIERS.STANDARD].budgetStatus.status,
    BUDGET_STATUS.NEAR_LIMIT
  )
  assert.equal(
    res.tiers[BUNDLE_TIERS.PREMIUM].budgetStatus.status,
    BUDGET_STATUS.EXCEEDS_BUDGET
  )
})

test('getMultiTierBundleRecommendations selects Essential when only Essential fits budget', () => {
  const res = getMultiTierBundleRecommendations({
    eventType: 'Corporate Event',
    guestCount: 120,
    budget: 80000,
  })

  assert.equal(res.valid, true)
  assert.equal(res.defaultTier, BUNDLE_TIERS.ESSENTIAL)
  assert.equal(
    res.tiers[BUNDLE_TIERS.ESSENTIAL].budgetStatus.status,
    BUDGET_STATUS.NEAR_LIMIT
  )
  assert.equal(
    res.tiers[BUNDLE_TIERS.STANDARD].budgetStatus.status,
    BUDGET_STATUS.EXCEEDS_BUDGET
  )
})

test('getMultiTierBundleRecommendations falls back to Essential when no tier fits budget', () => {
  const res = getMultiTierBundleRecommendations({
    eventType: 'Corporate Event',
    guestCount: 120,
    budget: 20000,
  })

  assert.equal(res.valid, true)
  assert.equal(res.defaultTier, BUNDLE_TIERS.ESSENTIAL)
  assert.equal(
    res.tiers[BUNDLE_TIERS.ESSENTIAL].budgetStatus.status,
    BUDGET_STATUS.EXCEEDS_BUDGET
  )
})

test('setCustomCatalog adapts actual M04 product shapes and resetCatalogToDefault restores mock catalog', () => {
  const m04NormalizedAndRawProducts = [
    {
      _id: 'm04-sound-01',
      name: 'JBL EON715 Active PA Sound System',
      category: { _id: 'cat-6', name: 'Sound Systems & Audio', slug: 'sound-systems' },
      supplier: { businessName: 'Apex Pro Audio Suppliers', location: 'Colombo 03' },
      modes: ['rental'],
      rental: { dailyRate: 8500, totalStock: 2 },
      purchasePrice: null,
      gallery: ['https://example.com/pa.jpg'],
    },
    {
      id: 'm04-light-01',
      name: 'Warm White Commercial Festoon String Lights',
      category: 'Lighting Equipment',
      categorySlug: 'lighting-equipment',
      transactionType: 'Purchase',
      modes: ['purchase'],
      price: 24500,
      purchasePrice: 24500,
      rentalPrice: null,
      supplierName: 'Lumina Event Supplies',
      supplierLocation: 'Kandy',
    },
  ]

  setCustomCatalog(m04NormalizedAndRawProducts)
  assert.equal(getActiveCatalog().length, 2)

  const res = getBundleRecommendations({
    eventType: 'Corporate Event',
    guestCount: 50,
    budget: 100000,
  })
  assert.equal(res.valid, true)
  assert.equal(res.items.length, 2)
  assert.equal(res.items[0].isTemporaryMock, false)
  assert.equal(res.items[0].supplierName, 'Apex Pro Audio Suppliers')
  assert.equal(res.items[0].acquisitionMode, 'Rental')
  assert.equal(res.items[0].unitPrice, 8500)
  // Lighting item is Purchase-only in M04: must fall back to Purchase at 24,500 (never LKR 0 Rental)
  assert.equal(res.items[1].acquisitionMode, 'Purchase')
  assert.equal(res.items[1].unitPrice, 24500)

  resetCatalogToDefault()
  assert.ok(getActiveCatalog().length >= 10)
  assert.ok(getActiveCatalog().every((p) => p.isTemporaryMock === true))
  assert.equal(getCatalogSource(), 'mock')
})

test('loadCatalogFromM04 switches to live M04 products only when source is api and products are non-empty', async () => {
  try {
    const apiProducts = [
      {
        _id: 'm04-live-sound',
        name: 'Live Concert PA Rig',
        category: { name: 'Sound Systems & Audio', slug: 'sound-systems' },
        supplier: { businessName: 'Acoustic Arena Rentals', location: 'Nugegoda' },
        modes: ['rental'],
        rentalPrice: null,
        rental: { dailyRate: 22000, totalStock: 2 },
        bundleMeta: { audioTier: 'heavy' },
      },
      {
        _id: 'm04-live-light',
        name: 'Stage Concert Wash Rig',
        category: { name: 'Lighting Equipment', slug: 'lighting-equipment' },
        supplier: { businessName: 'Lumina Stage Systems', location: 'Kandy' },
        modes: ['rental'],
        rental: { dailyRate: 12000, totalStock: 3 },
        bundleMeta: { lightingTier: 'stage_concert' },
      },
    ]

    const result = await loadCatalogFromM04({
      fetchCatalogue: async () => ({ source: 'api', products: apiProducts }),
    })

    assert.equal(result.source, 'api')
    assert.equal(result.usedFallback, false)
    assert.equal(result.count, 2)
    assert.equal(getCatalogSource(), 'api')
    assert.equal(getActiveCatalog().length, 2)
    assert.equal(getActiveCatalog()[0].audioTier, 'heavy')
    assert.equal(getActiveCatalog()[1].lightingTier, 'stage_concert')

    const bundle = getBundleRecommendations({
      eventType: 'Corporate Event',
      guestCount: 300,
      budget: 200000,
      tier: BUNDLE_TIERS.PREMIUM,
    })
    assert.equal(bundle.valid, true)
    assert.equal(bundle.items.length, 2)
    assert.equal(bundle.items[0].productId, 'm04-live-sound')
    assert.equal(bundle.items[0].isTemporaryMock, false)
  } finally {
    resetCatalogToDefault()
  }
})

test('loadCatalogFromM04 preserves TEMPORARY_MOCK_BUNDLE_PRODUCTS fallback on demo, empty, or error responses', async () => {
  try {
    // 1. M04 returns demo source
    const demoRes = await loadCatalogFromM04({
      fetchCatalogue: async () => ({
        source: 'demo',
        products: [{ id: 'demo-1', name: 'Demo Speaker', category: 'Sound Systems & Audio', price: 5000, transactionType: 'Rental' }],
      }),
    })
    assert.equal(demoRes.source, 'mock')
    assert.equal(demoRes.usedFallback, true)
    assert.equal(getCatalogSource(), 'mock')
    assert.equal(getActiveCatalog().length, TEMPORARY_MOCK_BUNDLE_PRODUCTS.length)
    assert.ok(getActiveCatalog().every((p) => p.isTemporaryMock === true))

    // 2. M04 returns api source with empty products
    const emptyRes = await loadCatalogFromM04({
      fetchCatalogue: async () => ({ source: 'api', products: [] }),
    })
    assert.equal(emptyRes.source, 'mock')
    assert.equal(emptyRes.usedFallback, true)
    assert.equal(getCatalogSource(), 'mock')
    assert.equal(getActiveCatalog().length, TEMPORARY_MOCK_BUNDLE_PRODUCTS.length)

    // 3. M04 loader throws an error
    const errRes = await loadCatalogFromM04({
      fetchCatalogue: async () => {
        throw new Error('Network unavailable')
      },
    })
    assert.equal(errRes.source, 'mock')
    assert.equal(errRes.usedFallback, true)
    assert.equal(getCatalogSource(), 'mock')
    assert.equal(getActiveCatalog().length, TEMPORARY_MOCK_BUNDLE_PRODUCTS.length)
  } finally {
    resetCatalogToDefault()
  }
})
