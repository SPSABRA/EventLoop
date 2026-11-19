export const MARKETPLACE_CATEGORIES = [
  {
    id: 'cat-decorations',
    name: 'Decorations',
    slug: 'decorations',
    description:
      'Drapes, floral arrangements, entrance arches, balloon structures, and thematic stage decor.',
    iconName: 'Sparkles',
    listingMode: 'Rental & Resale',
    itemCountLabel: '180+ items',
    accent: 'text-indigo-600 bg-indigo-50 border-indigo-100',
  },
  {
    id: 'cat-backdrops',
    name: 'Backdrops & Stage Walls',
    slug: 'backdrops',
    description:
      'Modular photo booth frames, velvet curtain walls, shimmer sequin panels, and custom frames.',
    iconName: 'Frame',
    listingMode: 'Rental & Purchase',
    itemCountLabel: '95+ items',
    accent: 'text-violet-600 bg-violet-50 border-violet-100',
  },
  {
    id: 'cat-centerpieces',
    name: 'Table Centerpieces',
    slug: 'table-centerpieces',
    description:
      'Crystal candelabra, geometric floral stands, table runners, lanterns, and banquet vessels.',
    iconName: 'Flower2',
    listingMode: 'Rental & Resale',
    itemCountLabel: '140+ items',
    accent: 'text-fuchsia-600 bg-fuchsia-50 border-fuchsia-100',
  },
  {
    id: 'cat-chairs-furniture',
    name: 'Chairs & Event Furniture',
    slug: 'chairs-furniture',
    description:
      'Chiavari banquet chairs, folding tables, VIP lounge seating, cocktail tables, and podiums.',
    iconName: 'Armchair',
    listingMode: 'Primarily Rental',
    itemCountLabel: '230+ items',
    accent: 'text-blue-600 bg-blue-50 border-blue-100',
  },
  {
    id: 'cat-lighting',
    name: 'Lighting Equipment',
    slug: 'lighting-equipment',
    description:
      'LED par cans, warm festoon string lights, moving-head spotlights, and DMX controllers.',
    iconName: 'Lightbulb',
    listingMode: 'Rental & Purchase',
    itemCountLabel: '125+ items',
    accent: 'text-amber-600 bg-amber-50 border-amber-100',
  },
  {
    id: 'cat-sound-systems',
    name: 'Sound Systems & Audio',
    slug: 'sound-systems',
    description:
      'Active PA speaker pairs, subwoofers, wireless UHF microphone kits, and mixing consoles.',
    iconName: 'Speaker',
    listingMode: 'Rental & Resale',
    itemCountLabel: '110+ items',
    accent: 'text-emerald-600 bg-emerald-50 border-emerald-100',
  },
  {
    id: 'cat-party-supplies',
    name: 'Party Supplies & Tableware',
    slug: 'party-supplies',
    description:
      'Chafing dishes, beverage dispensers, cake stands, linen napkins, and celebration props.',
    iconName: 'PartyPopper',
    listingMode: 'Purchase & Rental',
    itemCountLabel: '260+ items',
    accent: 'text-rose-600 bg-rose-50 border-rose-100',
  },
  {
    id: 'cat-event-equipment',
    name: 'Canopies, Staging & Equipment',
    slug: 'event-equipment',
    description:
      'Outdoor marquee tents, portable stage risers, projectors, red carpets, and stanchions.',
    iconName: 'Tent',
    listingMode: 'Rental & Resale',
    itemCountLabel: '105+ items',
    accent: 'text-cyan-600 bg-cyan-50 border-cyan-100',
  },
]

export const FEATURED_PRODUCTS = [
  {
    id: 'prd-101',
    name: 'JBL EON715 Active PA Sound System (Pair + Stands)',
    category: 'Sound Systems & Audio',
    transactionType: 'Rental',
    condition: 'Used - Like New',
    price: 8500,
    priceUnit: 'per day rental',
    currency: 'LKR',
    availabilityStatus: 'Available for Booking',
    supplierName: 'Apex Pro Audio Suppliers',
    location: 'Colombo 03',
    image:
      'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=900&q=80',
    shortDescription:
      '1300W powered 15-inch portable PA speakers with tripod stands and XLR cables for functions, weddings, and campus events.',
  },
  {
    id: 'prd-102',
    name: 'Nordic White Chiavari Banquet Chairs (Batch of 50)',
    category: 'Chairs & Event Furniture',
    transactionType: 'Rental',
    condition: 'Used - Good',
    price: 15000,
    priceUnit: 'per day rental',
    currency: 'LKR',
    availabilityStatus: 'Check Rental Dates',
    supplierName: 'Ceylon Event Furnishings',
    location: 'Nawala',
    image:
      'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=900&q=80',
    shortDescription:
      'Reinforced banquet seating with ivory seat cushions, available for single-day or weekend rental periods.',
  },
  {
    id: 'prd-103',
    name: 'Gold Geometric Floral Arch & Velvet Backdrop Frame Set',
    category: 'Backdrops & Stage Walls',
    transactionType: 'Purchase & Rental',
    condition: 'Used - Like New',
    price: 6500,
    priceUnit: 'per day / LKR 38,000 buy',
    currency: 'LKR',
    availabilityStatus: 'In Stock (3 sets)',
    supplierName: 'Aura Stage & Decor Studio',
    location: 'Colombo 07',
    image:
      'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=900&q=80',
    shortDescription:
      'Modular 2.4m brushed-gold steel backdrop arch with Weighted base plates, eligible for rental or second-hand resale.',
  },
  {
    id: 'prd-104',
    name: 'Warm White Commercial Festoon String Lights (100m Kit)',
    category: 'Lighting Equipment',
    transactionType: 'Purchase',
    condition: 'New',
    price: 24500,
    priceUnit: 'outright purchase',
    currency: 'LKR',
    availabilityStatus: 'In Stock (18 units)',
    supplierName: 'Lumina Event Supplies',
    location: 'Kandy',
    image:
      'https://images.unsplash.com/photo-1513151233558-d860c5398176?auto=format&fit=crop&w=900&q=80',
    shortDescription:
      'Weatherproof IP65 outdoor string lighting with shatterproof warm LED bulbs and linkable connectors.',
  },
  {
    id: 'prd-105',
    name: 'Tall Crystal & Brass Banquet Table Centerpieces (Set of 10)',
    category: 'Table Centerpieces',
    transactionType: 'Purchase',
    condition: 'Used - Good',
    price: 29000,
    priceUnit: 'resale set of 10',
    currency: 'LKR',
    availabilityStatus: 'Ready for Resale',
    supplierName: 'Regal Banquet Liquidators',
    location: 'Galle',
    image:
      'https://images.unsplash.com/photo-1511795409834-ef04bbd61622?auto=format&fit=crop&w=900&q=80',
    shortDescription:
      'Pre-owned 70cm gold-finish centerpiece stands for reception tables—ideal for event planners expanding reusable inventory.',
  },
  {
    id: 'prd-106',
    name: 'Heavy-Duty 20x40ft Outdoor Marquee Canopy Tent',
    category: 'Canopies, Staging & Equipment',
    transactionType: 'Rental',
    condition: 'Used - Good',
    price: 42000,
    priceUnit: 'per weekend rental',
    currency: 'LKR',
    availabilityStatus: 'Requires Date Approval',
    supplierName: 'Skyline Canopy & Stage Co.',
    location: 'Colombo 10',
    image:
      'https://images.unsplash.com/photo-1464366400600-7168b8af9bc3?auto=format&fit=crop&w=900&q=80',
    shortDescription:
      'UV-resistant PVC canopy with aluminum frame and removable windowed sidewalls for outdoor functions.',
  },
]

export const HOW_IT_WORKS_STEPS = [
  {
    stepNumber: '01',
    title: 'Explore Event Essentials',
    description:
      'Browse a centralized multi-vendor catalog of decorations, backdrops, centerpieces, furniture, lighting, sound systems, and party supplies.',
    badge: 'Compare Prices & Conditions',
  },
  {
    stepNumber: '02',
    title: 'Purchase Outright or Book Rentals',
    description:
      'Buy brand-new or pre-owned event essentials for permanent use, or check rental date availability to book equipment for your event period.',
    badge: 'Flexible Acquisition',
  },
  {
    stepNumber: '03',
    title: 'Reuse, Resell & Earn as a Supplier',
    description:
      'Suppliers and event hosts can list idle or used event equipment for rental or resale—reducing event waste and generating extra income.',
    badge: 'Circular Marketplace',
  },
]

export function formatProductPrice(product) {
  return `${product.currency} ${product.price.toLocaleString()}`
}
