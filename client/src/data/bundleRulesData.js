/**
 * EventLoop — Event Bundle Builder Rules & Configuration Layer (M06)
 *
 * IMPORTANT TEAM INTEGRATION NOTICE:
 * - M04 (Product Catalogue Developer - KKR Chamikara): The product records in this file
 *   are strictly TEMPORARY MOCK DATA for layout and testing. They are not final marketplace products.
 *   This file provides a clean configuration interface that will be replaced once M04 delivers the catalogue.
 * - M07 (Backend API Developer - JMM Tashmika): No backend API endpoints are assumed or finalized here.
 * - M08 (Database Developer - RACC Rajapaksha): No database schemas or Mongoose models are defined here.
 */

// ============================================================================
// 1. SUPPORTED EVENT TYPES
// ============================================================================

export const EVENT_TYPES = Object.freeze({
  WEDDING: 'Wedding',
  BIRTHDAY_PARTY: 'Birthday Party',
  UNIVERSITY_EVENT: 'University Event',
  CORPORATE_EVENT: 'Corporate Event',
})

export const SUPPORTED_EVENT_TYPES = Object.freeze([
  EVENT_TYPES.WEDDING,
  EVENT_TYPES.BIRTHDAY_PARTY,
  EVENT_TYPES.UNIVERSITY_EVENT,
  EVENT_TYPES.CORPORATE_EVENT,
])

export const EVENT_TYPE_DETAILS = Object.freeze({
  [EVENT_TYPES.WEDDING]: {
    id: 'wedding',
    name: 'Wedding',
    description: 'Ceremonies, banquet receptions, stage walls, decor arches, and coordinated lighting.',
    iconName: 'Heart',
    defaultGuests: 150,
    defaultBudget: 350000,
    recommendedSeatingStyle: 'Chiavari Banquet Chairs with Ivory Cushions',
    focusCategories: [
      'Chairs & Event Furniture',
      'Table Centerpieces',
      'Backdrops & Stage Walls',
      'Sound Systems & Audio',
      'Lighting Equipment',
    ],
  },
  [EVENT_TYPES.BIRTHDAY_PARTY]: {
    id: 'birthday',
    name: 'Birthday Party',
    description: 'Festive celebrations, thematic backdrops, party supplies, and ambient audio.',
    iconName: 'PartyPopper',
    defaultGuests: 50,
    defaultBudget: 75000,
    recommendedSeatingStyle: 'Cocktail & Party Seating',
    focusCategories: [
      'Backdrops & Stage Walls',
      'Lighting Equipment',
      'Sound Systems & Audio',
      'Party Supplies & Tableware',
    ],
  },
  [EVENT_TYPES.UNIVERSITY_EVENT]: {
    id: 'university',
    name: 'University Event',
    description: 'Academic ceremonies, talent shows, award nights, hall seating, and heavy PA rigs.',
    iconName: 'GraduationCap',
    defaultGuests: 300,
    defaultBudget: 200000,
    recommendedSeatingStyle: 'High-Density Stacking / Hall Chairs',
    focusCategories: [
      'Sound Systems & Audio',
      'Backdrops & Stage Walls',
      'Chairs & Event Furniture',
      'Lighting Equipment',
      'Canopies, Staging & Equipment',
    ],
  },
  [EVENT_TYPES.CORPORATE_EVENT]: {
    id: 'corporate',
    name: 'Corporate Event',
    description: 'Seminars, conferences, executive meetings, speech podiums, and formal audio setups.',
    iconName: 'Briefcase',
    defaultGuests: 100,
    defaultBudget: 150000,
    recommendedSeatingStyle: 'Ergonomic Banquet & Conference Seating',
    focusCategories: [
      'Sound Systems & Audio',
      'Chairs & Event Furniture',
      'Lighting Equipment',
      'Backdrops & Stage Walls',
    ],
  },
})

// ============================================================================
// 2. CONFIGURABLE GUEST-SCALING & PRODUCT QUANTITY RULES
// ============================================================================

/**
 * Proposed scaling rules for estimating equipment quantities.
 * These are configurable proposals that will be calibrated with M04 catalogue data.
 */
export const GUEST_SCALING_RULES = Object.freeze({
  // Seating: 1 chair per expected guest, rounded up to batches of 10
  CHAIRS: {
    ratioPerGuest: 1,
    batchIncrement: 10,
    minQuantity: 10,
    notes: '1 chair per guest, rounded to the nearest batch of 10.',
  },

  // Tables: 1 banquet table per 8 guests
  TABLES: {
    guestsPerTable: 8,
    minQuantity: 1,
    notes: '1 standard round/rectangular banquet table per 8 guests.',
  },

  // Centerpieces: 1 centerpiece per banquet table
  CENTERPIECES: {
    ratioPerTable: 1,
    minQuantity: 1,
    notes: '1 table centerpiece per banquet table.',
  },

  // Audio / Sound Systems: Power and mic scaling based on guest brackets
  AUDIO: Object.freeze([
    {
      maxGuests: 80,
      tier: 'compact',
      description: 'Compact Active PA Pair (1000W) + 1 Wireless Mic',
      suitableFor: 'Small indoor parties, intimate birthdays, and compact meetings.',
      suggestedWattage: '1000W',
    },
    {
      maxGuests: 250,
      tier: 'standard',
      description: 'Mid-tier Dual 15-inch PA Pair (1300W–1500W) + 2 UHF Wireless Mics + Stand Kit',
      suitableFor: 'Standard weddings, corporate seminars, and mid-sized banquet functions.',
      suggestedWattage: '1500W',
    },
    {
      maxGuests: Infinity,
      tier: 'heavy',
      description: 'High-Output Concert PA Rig + Subwoofers + 4 UHF Mics + Mixing Console',
      suitableFor: 'Large university functions, outdoor festivals, and major conferences.',
      suggestedWattage: '3000W+',
    },
  ]),

  // Lighting Equipment: Scaled by guest count brackets
  LIGHTING: Object.freeze([
    {
      maxGuests: 80,
      tier: 'basic',
      description: 'Ambient Lighting Kit (50m Warm Festoon String or 4 LED Par Cans)',
      kitQuantity: 1,
    },
    {
      maxGuests: 200,
      tier: 'enhanced',
      description: 'Dual Ambient Lighting Kit (100m Warm Festoon + 8 LED RGB Par Cans)',
      kitQuantity: 2,
    },
    {
      maxGuests: Infinity,
      tier: 'stage_concert',
      description: 'Full Stage & Venue Illumination Rig (16 LED Wash Pars + DMX Lighting Controller)',
      kitQuantity: 3,
    },
  ]),
})

// ============================================================================
// 3. BUDGET STATUS THRESHOLDS & STYLING
// ============================================================================

export const BUDGET_STATUS = Object.freeze({
  WITHIN_BUDGET: 'WITHIN_BUDGET',
  NEAR_LIMIT: 'NEAR_LIMIT',
  EXCEEDS_BUDGET: 'EXCEEDS_BUDGET',
})

/**
 * Budget utilization thresholds:
 * - Within Budget: Total cost < 90% of budget.
 * - Near Limit: Total cost >= 90% and <= 100% of budget.
 * - Exceeds Budget: Total cost > 100% of budget.
 */
export const BUDGET_THRESHOLDS = Object.freeze({
  NEAR_LIMIT_RATIO: 0.90, // 90%
  MAX_BUDGET_RATIO: 1.00, // 100%
})

export const BUDGET_STATUS_CONFIG = Object.freeze({
  [BUDGET_STATUS.WITHIN_BUDGET]: {
    statusKey: BUDGET_STATUS.WITHIN_BUDGET,
    label: 'Within Budget',
    variant: 'emerald',
    badgeVariant: 'emeraldSolid',
    colorClasses: 'text-emerald-700 bg-emerald-50 border-emerald-200',
    description: 'The estimated bundle package is safely within your allocated budget with healthy margin.',
  },
  [BUDGET_STATUS.NEAR_LIMIT]: {
    statusKey: BUDGET_STATUS.NEAR_LIMIT,
    label: 'Near Budget Limit',
    variant: 'amber',
    badgeVariant: 'amber',
    colorClasses: 'text-amber-700 bg-amber-50 border-amber-200',
    description: 'The estimated package utilizes 90% or more of your budget, approaching your maximum spending limit.',
  },
  [BUDGET_STATUS.EXCEEDS_BUDGET]: {
    statusKey: BUDGET_STATUS.EXCEEDS_BUDGET,
    label: 'Exceeds Budget',
    variant: 'rose',
    badgeVariant: 'slateSolid',
    colorClasses: 'text-rose-700 bg-rose-50 border-rose-200',
    description: 'The estimated package exceeds your budget. Switch purchase items to rental or adjust your guest count.',
  },
})

// ============================================================================
// 4. RENTAL AND PURCHASE COMPARISON CONFIGURATION
// ============================================================================

export const SAVINGS_CONFIG = Object.freeze({
  CURRENCY: 'LKR',
  MIN_BUDGET_LKR: 10000,
  MAX_BUDGET_LKR: 10000000,
  MIN_GUEST_COUNT: 10,
  MAX_GUEST_COUNT: 2000,
  DISCLAIMER_TEXT:
    'Comparable purchase prices are unavailable for items marked rental-only. Estimated savings reflect only products with verified dual pricing.',
  EMPTY_SAVINGS_MESSAGE:
    'Comparable purchase pricing is not available for all items in this bundle.',
})

// ============================================================================
// 5. CONFIGURABLE BUNDLE PACKAGE TIERS
// ============================================================================

export const BUNDLE_TIERS = Object.freeze({
  ESSENTIAL: 'essential',
  STANDARD: 'standard',
  PREMIUM: 'premium',
})

export const BUNDLE_TIER_DETAILS = Object.freeze({
  [BUNDLE_TIERS.ESSENTIAL]: {
    id: BUNDLE_TIERS.ESSENTIAL,
    name: 'Essential Package',
    tagline: 'Basic Core Essentials',
    description: 'Cost-conscious package prioritizing high-value rental essentials and practical setups.',
    badgeVariant: 'slate',
  },
  [BUNDLE_TIERS.STANDARD]: {
    id: BUNDLE_TIERS.STANDARD,
    name: 'Standard Package',
    tagline: 'Recommended Balanced Setup',
    description: 'Optimal balance of comfortable seating, clear audio, thematic backdrop, and centerpieces.',
    badgeVariant: 'indigoSolid',
    isRecommended: true,
  },
  [BUNDLE_TIERS.PREMIUM]: {
    id: BUNDLE_TIERS.PREMIUM,
    name: 'Premium Package',
    tagline: 'Full-Featured Deluxe Setup',
    description: 'High-end staging, premium Chiavari seating, concert-grade sound, and full illumination.',
    badgeVariant: 'violetSolid',
  },
})

// ============================================================================
// 5B. M04 CATEGORY NORMALIZATION & EVENT COMPATIBILITY FALLBACKS
// ============================================================================

export const CATEGORY_SLUG_MAP = Object.freeze({
  decorations: 'Decorations',
  backdrops: 'Backdrops & Stage Walls',
  'table-centerpieces': 'Table Centerpieces',
  'chairs-furniture': 'Chairs & Event Furniture',
  'lighting-equipment': 'Lighting Equipment',
  'sound-systems': 'Sound Systems & Audio',
  'party-supplies': 'Party Supplies & Tableware',
  'event-equipment': 'Canopies, Staging & Equipment',
})

export const CATEGORY_DEFAULT_EVENT_TYPES = Object.freeze({
  Decorations: [
    EVENT_TYPES.WEDDING,
    EVENT_TYPES.BIRTHDAY_PARTY,
    EVENT_TYPES.UNIVERSITY_EVENT,
    EVENT_TYPES.CORPORATE_EVENT,
  ],
  'Backdrops & Stage Walls': [
    EVENT_TYPES.WEDDING,
    EVENT_TYPES.BIRTHDAY_PARTY,
    EVENT_TYPES.UNIVERSITY_EVENT,
    EVENT_TYPES.CORPORATE_EVENT,
  ],
  'Table Centerpieces': [
    EVENT_TYPES.WEDDING,
    EVENT_TYPES.CORPORATE_EVENT,
  ],
  'Chairs & Event Furniture': [
    EVENT_TYPES.WEDDING,
    EVENT_TYPES.BIRTHDAY_PARTY,
    EVENT_TYPES.UNIVERSITY_EVENT,
    EVENT_TYPES.CORPORATE_EVENT,
  ],
  'Lighting Equipment': [
    EVENT_TYPES.WEDDING,
    EVENT_TYPES.BIRTHDAY_PARTY,
    EVENT_TYPES.UNIVERSITY_EVENT,
    EVENT_TYPES.CORPORATE_EVENT,
  ],
  'Sound Systems & Audio': [
    EVENT_TYPES.WEDDING,
    EVENT_TYPES.BIRTHDAY_PARTY,
    EVENT_TYPES.UNIVERSITY_EVENT,
    EVENT_TYPES.CORPORATE_EVENT,
  ],
  'Party Supplies & Tableware': [
    EVENT_TYPES.BIRTHDAY_PARTY,
  ],
  'Canopies, Staging & Equipment': [
    EVENT_TYPES.WEDDING,
    EVENT_TYPES.UNIVERSITY_EVENT,
    EVENT_TYPES.CORPORATE_EVENT,
  ],
})

// ============================================================================
// 6. TEMPORARY SAMPLE PRODUCT CATALOG (FOR M06 DEMO & TESTING ONLY)
// ============================================================================

/**
 * [TEMPORARY MOCK DATA]
 * IMPORTANT: These products are strictly temporary placeholders to enable UI development,
 * rule engine testing, and financial calculations until M04 provides the real product catalogue.
 *
 * DO NOT TREAT AS OFFICIAL MARKETPLACE INVENTORY.
 */
export const TEMPORARY_MOCK_BUNDLE_PRODUCTS = Object.freeze([
  {
    id: 'mock-prd-sound-01',
    name: 'Active PA Sound System (Dual Speakers + Tripod Stands)',
    category: 'Sound Systems & Audio',
    defaultAcquisition: 'Rental',
    rentalPrice: 8500, // LKR per day
    purchasePrice: 195000, // LKR outright buy (comparable)
    unitLabel: 'per event day',
    audioTier: 'compact',
    allowedEventTypes: [
      EVENT_TYPES.WEDDING,
      EVENT_TYPES.BIRTHDAY_PARTY,
      EVENT_TYPES.UNIVERSITY_EVENT,
      EVENT_TYPES.CORPORATE_EVENT,
    ],
    supplierName: 'Apex Pro Audio Suppliers (Mock)',
    location: 'Colombo 03',
    image: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=800&q=80',
    shortDescription: '1300W powered portable PA speakers with wireless microphones and stands.',
    isTemporaryMock: true,
  },
  {
    id: 'mock-prd-sound-02',
    name: 'High-Output Concert PA Rig + Subwoofer & Quad Mics',
    category: 'Sound Systems & Audio',
    defaultAcquisition: 'Rental',
    rentalPrice: 22000,
    purchasePrice: 480000,
    unitLabel: 'per event day',
    audioTier: 'heavy',
    allowedEventTypes: [
      EVENT_TYPES.UNIVERSITY_EVENT,
      EVENT_TYPES.WEDDING,
      EVENT_TYPES.CORPORATE_EVENT,
    ],
    supplierName: 'Acoustic Arena Rentals (Mock)',
    location: 'Nugegoda',
    image: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&w=800&q=80',
    shortDescription: 'Concert-grade 3000W sound reinforcement for large audiences.',
    isTemporaryMock: true,
  },
  {
    id: 'mock-prd-chair-01',
    name: 'Nordic White Chiavari Banquet Chairs',
    category: 'Chairs & Event Furniture',
    defaultAcquisition: 'Rental',
    rentalPrice: 300, // LKR per chair / day
    purchasePrice: 4800, // LKR per chair (comparable)
    unitLabel: 'per chair / day',
    scalesWith: 'guests',
    allowedEventTypes: [
      EVENT_TYPES.WEDDING,
      EVENT_TYPES.CORPORATE_EVENT,
      EVENT_TYPES.UNIVERSITY_EVENT,
    ],
    supplierName: 'Ceylon Event Furnishings (Mock)',
    location: 'Nawala',
    image: 'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=800&q=80',
    shortDescription: 'Reinforced white resin Chiavari chairs with padded ivory cushions.',
    isTemporaryMock: true,
  },
  {
    id: 'mock-prd-chair-02',
    name: 'Stacking Banquet Chairs (Standard)',
    category: 'Chairs & Event Furniture',
    defaultAcquisition: 'Rental',
    rentalPrice: 180, // LKR per chair / day
    purchasePrice: 2800, // LKR per chair (comparable)
    unitLabel: 'per chair / day',
    scalesWith: 'guests',
    allowedEventTypes: [
      EVENT_TYPES.UNIVERSITY_EVENT,
      EVENT_TYPES.BIRTHDAY_PARTY,
      EVENT_TYPES.CORPORATE_EVENT,
    ],
    supplierName: 'Colombo Furniture Hire (Mock)',
    location: 'Maharagama',
    image: 'https://images.unsplash.com/photo-1517457373958-b7bdd4587205?auto=format&fit=crop&w=800&q=80',
    shortDescription: 'Durable upholstered stacking chairs ideal for large-scale seating.',
    isTemporaryMock: true,
  },
  {
    id: 'mock-prd-table-01',
    name: 'Standard 6ft Round Banquet Folding Tables',
    category: 'Chairs & Event Furniture',
    defaultAcquisition: 'Rental',
    rentalPrice: 1200, // LKR per table / day
    purchasePrice: 18500, // LKR per table (comparable)
    unitLabel: 'per table / day',
    scalesWith: 'tables',
    allowedEventTypes: [
      EVENT_TYPES.WEDDING,
      EVENT_TYPES.CORPORATE_EVENT,
      EVENT_TYPES.UNIVERSITY_EVENT,
    ],
    supplierName: 'Ceylon Event Furnishings (Mock)',
    location: 'Nawala',
    image: 'https://images.unsplash.com/photo-1530103862676-de8c9debad1d?auto=format&fit=crop&w=800&q=80',
    shortDescription: 'Heavy-duty commercial 6ft round tables seating 8 guests each.',
    isTemporaryMock: true,
  },
  {
    id: 'mock-prd-centerpiece-01',
    name: 'Crystal & Brass Reception Table Centerpieces',
    category: 'Table Centerpieces',
    defaultAcquisition: 'Purchase', // Resale / Purchase option
    rentalPrice: 650, // LKR per centerpiece rental
    purchasePrice: 2900, // LKR per centerpiece resale
    unitLabel: 'per centerpiece',
    scalesWith: 'centerpieces',
    allowedEventTypes: [
      EVENT_TYPES.WEDDING,
      EVENT_TYPES.CORPORATE_EVENT,
    ],
    supplierName: 'Regal Banquet Liquidators (Mock)',
    location: 'Galle',
    image: 'https://images.unsplash.com/photo-1511795409834-ef04bbd61622?auto=format&fit=crop&w=800&q=80',
    shortDescription: '70cm gold-finish crystal candelabra stands for guest tables.',
    isTemporaryMock: true,
  },
  {
    id: 'mock-prd-backdrop-01',
    name: 'Gold Geometric Arch & Velvet Backdrop Frame Set',
    category: 'Backdrops & Stage Walls',
    defaultAcquisition: 'Rental',
    rentalPrice: 6500,
    purchasePrice: 38000,
    unitLabel: 'per event day',
    allowedEventTypes: [
      EVENT_TYPES.WEDDING,
      EVENT_TYPES.BIRTHDAY_PARTY,
    ],
    supplierName: 'Aura Stage & Decor Studio (Mock)',
    location: 'Colombo 07',
    image: 'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=800&q=80',
    shortDescription: 'Modular 2.4m brushed-gold steel arch with weighted base plates.',
    isTemporaryMock: true,
  },
  {
    id: 'mock-prd-backdrop-02',
    name: 'Stage Presentation Wall & Speech Backdrop (3x2.4m)',
    category: 'Backdrops & Stage Walls',
    defaultAcquisition: 'Rental',
    rentalPrice: 9500,
    purchasePrice: 55000,
    unitLabel: 'per event day',
    allowedEventTypes: [
      EVENT_TYPES.CORPORATE_EVENT,
      EVENT_TYPES.UNIVERSITY_EVENT,
    ],
    supplierName: 'Skyline Staging (Mock)',
    location: 'Colombo 10',
    image: 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=800&q=80',
    shortDescription: 'Professional matte corporate backdrop truss with tension banner frame.',
    isTemporaryMock: true,
  },
  {
    id: 'mock-prd-light-01',
    name: 'Warm White Commercial Festoon String Lights (50m Kit)',
    category: 'Lighting Equipment',
    defaultAcquisition: 'Rental',
    rentalPrice: 3500,
    purchasePrice: 16500,
    unitLabel: 'per kit / day',
    lightingTier: 'basic',
    allowedEventTypes: [
      EVENT_TYPES.WEDDING,
      EVENT_TYPES.BIRTHDAY_PARTY,
      EVENT_TYPES.CORPORATE_EVENT,
    ],
    supplierName: 'Lumina Event Supplies (Mock)',
    location: 'Kandy',
    image: 'https://images.unsplash.com/photo-1513151233558-d860c5398176?auto=format&fit=crop&w=800&q=80',
    shortDescription: 'Weatherproof IP65 outdoor string lighting with shatterproof warm LED bulbs.',
    isTemporaryMock: true,
  },
  {
    id: 'mock-prd-light-02',
    name: 'LED RGB Stage Wash Par Can Kit (Set of 8 + Controller)',
    category: 'Lighting Equipment',
    defaultAcquisition: 'Rental',
    rentalPrice: 8500,
    purchasePrice: 52000,
    unitLabel: 'per kit / day',
    lightingTier: 'enhanced',
    allowedEventTypes: [
      EVENT_TYPES.WEDDING,
      EVENT_TYPES.UNIVERSITY_EVENT,
      EVENT_TYPES.CORPORATE_EVENT,
      EVENT_TYPES.BIRTHDAY_PARTY,
    ],
    supplierName: 'Lumina Event Supplies (Mock)',
    location: 'Kandy',
    image: 'https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?auto=format&fit=crop&w=800&q=80',
    shortDescription: 'High-intensity DMX color wash uplights for stage and room ambiance.',
    isTemporaryMock: true,
  },
  {
    id: 'mock-prd-supplies-01',
    name: 'Thematic Celebration Prop & Tableware Starter Kit',
    category: 'Party Supplies & Tableware',
    defaultAcquisition: 'Purchase',
    rentalPrice: null, // Rental not applicable for disposable/consumable supplies
    purchasePrice: 12500, // Outright purchase only
    unitLabel: 'complete party set',
    allowedEventTypes: [
      EVENT_TYPES.BIRTHDAY_PARTY,
    ],
    supplierName: 'Festive Fiesta Supplies (Mock)',
    location: 'Dehiwala',
    image: 'https://images.unsplash.com/photo-1464366400600-7168b8af9bc3?auto=format&fit=crop&w=800&q=80',
    shortDescription: 'Party supplies including cake riser, celebration props, and table runners.',
    isTemporaryMock: true,
  },
])
