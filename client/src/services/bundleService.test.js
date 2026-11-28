import test from 'node:test'
import assert from 'node:assert/strict'
import {
  getSupportedEventTypes,
  getActiveCatalog,
  getBundleRecommendations,
  getMultiTierBundleRecommendations,
  setCustomCatalog,
  resetCatalogToDefault,
  BUNDLE_TIERS,
} from './bundleService.js'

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

test('getMultiTierBundleRecommendations generates all three tiers simultaneously', () => {
  const res = getMultiTierBundleRecommendations({
    eventType: 'Corporate Event',
    guestCount: 120,
    budget: 250000,
  })

  assert.equal(res.valid, true)
  assert.ok(res.tiers[BUNDLE_TIERS.ESSENTIAL])
  assert.ok(res.tiers[BUNDLE_TIERS.STANDARD])
  assert.ok(res.tiers[BUNDLE_TIERS.PREMIUM])
  assert.equal(res.defaultTier, BUNDLE_TIERS.STANDARD)

  // Check essential vs standard vs premium item counts or costs
  assert.ok(res.tiers[BUNDLE_TIERS.ESSENTIAL].totals.totalPackageCost > 0)
  assert.ok(res.tiers[BUNDLE_TIERS.STANDARD].totals.totalPackageCost > 0)
  assert.ok(res.tiers[BUNDLE_TIERS.PREMIUM].totals.totalPackageCost > 0)
})

test('setCustomCatalog and resetCatalogToDefault allow M04 catalog injection', () => {
  const customCatalog = [
    {
      id: 'custom-sound-01',
      name: 'Custom Verified PA Rig',
      category: 'Sound Systems & Audio',
      defaultAcquisition: 'Rental',
      rentalPrice: 10000,
      purchasePrice: 200000,
      allowedEventTypes: ['Corporate Event'],
    },
  ]

  setCustomCatalog(customCatalog)
  assert.equal(getActiveCatalog().length, 1)

  const res = getBundleRecommendations({
    eventType: 'Corporate Event',
    guestCount: 50,
    budget: 100000,
  })
  assert.equal(res.items[0].name, 'Custom Verified PA Rig')

  resetCatalogToDefault()
  assert.ok(getActiveCatalog().length >= 10)
})
