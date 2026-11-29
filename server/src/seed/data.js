/**
 * Sample data for the EventLoop database (M08).
 * All content is taken from / modelled on the frontend demo data:
 *   - marketplaceData.js (categories + featured products)
 *   - rentalMockData.js (rental products + 5 sample rental requests)
 *   - bundleRulesData.js (bundle-builder products)
 * Everything here is FAKE sample data for development/testing only.
 */

export const SEED_PASSWORD = 'Password@123' // hashed with bcrypt before saving

export const CATEGORIES = [
  { name: 'Decorations', slug: 'decorations', iconName: 'Sparkles', listingMode: 'Rental & Resale', description: 'Drapes, floral arrangements, entrance arches, balloon structures, and thematic stage decor.' },
  { name: 'Backdrops & Stage Walls', slug: 'backdrops', iconName: 'Frame', listingMode: 'Rental & Purchase', description: 'Modular photo booth frames, velvet curtain walls, shimmer sequin panels, and custom frames.' },
  { name: 'Table Centerpieces', slug: 'table-centerpieces', iconName: 'Flower2', listingMode: 'Rental & Resale', description: 'Crystal candelabra, geometric floral stands, table runners, lanterns, and banquet vessels.' },
  { name: 'Chairs & Event Furniture', slug: 'chairs-furniture', iconName: 'Armchair', listingMode: 'Primarily Rental', description: 'Chiavari banquet chairs, folding tables, VIP lounge seating, cocktail tables, and podiums.' },
  { name: 'Lighting Equipment', slug: 'lighting-equipment', iconName: 'Lightbulb', listingMode: 'Rental & Purchase', description: 'LED par cans, warm festoon string lights, moving-head spotlights, and DMX controllers.' },
  { name: 'Sound Systems & Audio', slug: 'sound-systems', iconName: 'Speaker', listingMode: 'Rental & Resale', description: 'Active PA speaker pairs, subwoofers, wireless UHF microphone kits, and mixing consoles.' },
  { name: 'Party Supplies & Tableware', slug: 'party-supplies', iconName: 'PartyPopper', listingMode: 'Purchase & Rental', description: 'Chafing dishes, beverage dispensers, cake stands, linen napkins, and celebration props.' },
  { name: 'Canopies, Staging & Equipment', slug: 'event-equipment', iconName: 'Tent', listingMode: 'Rental & Resale', description: 'Outdoor marquee tents, portable stage risers, projectors, red carpets, and stanchions.' },
]

export const ADMIN = { name: 'EventLoop Admin', email: 'admin@eventloop.lk', phone: '+94 11 234 5678' }

export const CUSTOMERS = [
  { key: 'nimali', name: 'Nimali Perera', email: 'nimali@example.com', phone: '+94 77 452 8810', city: 'Colombo', district: 'Colombo', addressLine: '12 Flower Road' },
  { key: 'kasun', name: 'Kasun Wijesinghe', email: 'kasun@example.com', phone: '+94 71 903 4421', city: 'Kandy', district: 'Kandy', addressLine: '45 Temple Street' },
  { key: 'tharushi', name: 'Tharushi Silva', email: 'tharushi@example.com', phone: '+94 76 318 7705', city: 'Galle', district: 'Galle', addressLine: '8 Fort Lane' },
  { key: 'dilshan', name: 'Dilshan Fernando', email: 'dilshan@example.com', phone: '+94 77 889 1204', city: 'Negombo', district: 'Gampaha', addressLine: '21 Beach Road' },
  { key: 'amaya', name: 'Amaya Jayawardena', email: 'amaya@example.com', phone: '+94 75 612 9083', city: 'Colombo', district: 'Colombo', addressLine: '3 Lake Drive' },
]

/** status: Verified | Pending Review | Suspended */
export const SUPPLIERS = [
  { key: 'apex', businessName: 'Apex Pro Audio Suppliers', location: 'Colombo 03', email: 'apex@example.com', phone: '+94 11 250 1111', status: 'Verified', responseTime: '< 2 hours', fulfillRate: 98 },
  { key: 'ceylon', businessName: 'Ceylon Event Furnishings', location: 'Nawala', email: 'ceylon@example.com', phone: '+94 11 250 2222', status: 'Verified', responseTime: '< 4 hours', fulfillRate: 96 },
  { key: 'aura', businessName: 'Aura Stage & Decor Studio', location: 'Colombo 07', email: 'aura@example.com', phone: '+94 11 250 3333', status: 'Verified', responseTime: '< 3 hours', fulfillRate: 97 },
  { key: 'lumina', businessName: 'Lumina Event Supplies', location: 'Kandy', email: 'lumina@example.com', phone: '+94 81 222 4444', status: 'Verified', responseTime: '< 6 hours', fulfillRate: 94 },
  { key: 'regal', businessName: 'Regal Banquet Liquidators', location: 'Galle', email: 'regal@example.com', phone: '+94 91 222 5555', status: 'Verified', responseTime: '< 1 day', fulfillRate: 92 },
  { key: 'skyline', businessName: 'Skyline Canopy & Stage Co.', location: 'Colombo 10', email: 'skyline@example.com', phone: '+94 11 250 6666', status: 'Verified', responseTime: '< 4 hours', fulfillRate: 95 },
  { key: 'acoustic', businessName: 'Acoustic Arena Rentals', location: 'Nugegoda', email: 'acoustic@example.com', phone: '+94 11 250 7777', status: 'Verified', responseTime: '< 3 hours', fulfillRate: 97 },
  { key: 'colombofh', businessName: 'Colombo Furniture Hire', location: 'Maharagama', email: 'cfh@example.com', phone: '+94 11 250 8888', status: 'Verified', responseTime: '< 5 hours', fulfillRate: 93 },
  // Pending Review -> shows up in the admin "verification queue"
  { key: 'festive', businessName: 'Festive Fiesta Supplies', location: 'Dehiwala', email: 'festive@example.com', phone: '+94 11 250 9999', status: 'Pending Review', responseTime: '', fulfillRate: 0 },
]

const ALL = ['Wedding', 'Birthday Party', 'University Event', 'Corporate Event']
const IMG = {
  sound1: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=900&q=80',
  sound2: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&w=900&q=80',
  chair1: 'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=900&q=80',
  chair2: 'https://images.unsplash.com/photo-1517457373958-b7bdd4587205?auto=format&fit=crop&w=900&q=80',
  table: 'https://images.unsplash.com/photo-1530103862676-de8c9debad1d?auto=format&fit=crop&w=900&q=80',
  arch: 'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=900&q=80',
  stage: 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=900&q=80',
  light1: 'https://images.unsplash.com/photo-1513151233558-d860c5398176?auto=format&fit=crop&w=900&q=80',
  light2: 'https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?auto=format&fit=crop&w=900&q=80',
  centre: 'https://images.unsplash.com/photo-1511795409834-ef04bbd61622?auto=format&fit=crop&w=900&q=80',
  tent: 'https://images.unsplash.com/photo-1464366400600-7168b8af9bc3?auto=format&fit=crop&w=900&q=80',
}

/**
 * modes: ['purchase'] | ['rental'] | both.
 * rental = { totalStock, dailyRate, depositPerUnit, depositTerms }
 */
export const PRODUCTS = [
  // ---- the 6 featured products from marketplaceData.js ----
  { key: 'prd-101', name: 'JBL EON715 Active PA Sound System (Pair + Stands)', cat: 'sound-systems', supplier: 'apex', modes: ['rental'], condition: 'Used - Like New', location: 'Colombo 03', image: IMG.sound1, desc: '1300W powered 15-inch portable PA speakers with tripod stands and XLR cables for functions, weddings, and campus events.', rental: { totalStock: 1, dailyRate: 8500, depositPerUnit: 15000, depositTerms: 'Refundable upon speaker & cable inspection after return.' }, unitLabel: 'per event day', events: ALL, bundleMeta: { audioTier: 'compact' } },
  { key: 'prd-102', name: 'Nordic White Chiavari Banquet Chairs (Batch of 50)', cat: 'chairs-furniture', supplier: 'ceylon', modes: ['rental'], condition: 'Used - Good', location: 'Nawala', image: IMG.chair1, desc: 'Reinforced banquet seating with ivory seat cushions, available for single-day or weekend rental periods.', rental: { totalStock: 2, dailyRate: 15000, depositPerUnit: 20000, depositTerms: 'Covers cushion cleaning or chair frame damage.' }, unitLabel: 'per batch / day', events: ['Wedding', 'Corporate Event', 'University Event'] },
  { key: 'prd-103', name: 'Gold Geometric Floral Arch & Velvet Backdrop Frame Set', cat: 'backdrops', supplier: 'aura', modes: ['purchase', 'rental'], condition: 'Used - Like New', location: 'Colombo 07', image: IMG.arch, desc: 'Modular 2.4m brushed-gold steel backdrop arch with weighted base plates, eligible for rental or second-hand resale.', purchasePrice: 38000, stock: 3, rental: { totalStock: 3, dailyRate: 6500, depositPerUnit: 10000, depositTerms: 'Refunded in full once arch frame and base plates are returned.' }, unitLabel: 'per event day', events: ['Wedding', 'Birthday Party'] },
  { key: 'prd-104', name: 'Warm White Commercial Festoon String Lights (100m Kit)', cat: 'lighting-equipment', supplier: 'lumina', modes: ['purchase'], condition: 'New', location: 'Kandy', image: IMG.light1, desc: 'Weatherproof IP65 outdoor string lighting with shatterproof warm LED bulbs and linkable connectors.', purchasePrice: 24500, stock: 18, unitLabel: 'per kit', events: ['Wedding', 'Birthday Party', 'Corporate Event'] },
  { key: 'prd-105', name: 'Tall Crystal & Brass Banquet Table Centerpieces (Set of 10)', cat: 'table-centerpieces', supplier: 'regal', modes: ['purchase'], condition: 'Used - Good', location: 'Galle', image: IMG.centre, desc: 'Pre-owned 70cm gold-finish centerpiece stands for reception tables - ideal for event planners expanding reusable inventory.', purchasePrice: 29000, stock: 4, unitLabel: 'per set of 10', events: ['Wedding', 'Corporate Event'] },
  { key: 'prd-106', name: 'Heavy-Duty 20x40ft Outdoor Marquee Canopy Tent', cat: 'event-equipment', supplier: 'skyline', modes: ['rental'], condition: 'Used - Good', location: 'Colombo 10', image: IMG.tent, desc: 'UV-resistant PVC canopy with aluminum frame and removable windowed sidewalls for outdoor functions.', rental: { totalStock: 1, dailyRate: 21000, depositPerUnit: 35000, depositTerms: 'Covers canopy fabric, poles, and sidewall hardware.' }, unitLabel: 'per day', events: ALL },

  // ---- products used by the rule-based Event Bundle Builder (M06) ----
  { key: 'b-sound-heavy', name: 'High-Output Concert PA Rig + Subwoofer & Quad Mics', cat: 'sound-systems', supplier: 'acoustic', modes: ['purchase', 'rental'], condition: 'Used - Like New', location: 'Nugegoda', image: IMG.sound2, desc: 'Concert-grade 3000W sound reinforcement for large audiences.', purchasePrice: 480000, stock: 1, rental: { totalStock: 1, dailyRate: 22000, depositPerUnit: 40000, depositTerms: 'Refundable after full equipment check.' }, unitLabel: 'per event day', events: ['University Event', 'Wedding', 'Corporate Event'], bundleMeta: { audioTier: 'heavy' } },
  { key: 'b-sound-std', name: 'Active PA Sound System (Dual Speakers + Tripod Stands)', cat: 'sound-systems', supplier: 'apex', modes: ['purchase', 'rental'], condition: 'New', location: 'Colombo 03', image: IMG.sound1, desc: '1300W powered portable PA speakers with wireless microphones and stands.', purchasePrice: 195000, stock: 3, rental: { totalStock: 3, dailyRate: 8500, depositPerUnit: 15000, depositTerms: 'Refundable after full equipment check.' }, unitLabel: 'per event day', events: ALL, bundleMeta: { audioTier: 'standard' } },
  { key: 'b-chair-chiavari', name: 'Nordic White Chiavari Banquet Chairs (single)', cat: 'chairs-furniture', supplier: 'ceylon', modes: ['purchase', 'rental'], condition: 'Used - Good', location: 'Nawala', image: IMG.chair1, desc: 'Reinforced white resin Chiavari chairs with padded ivory cushions.', purchasePrice: 4800, stock: 150, rental: { totalStock: 400, dailyRate: 300, depositPerUnit: 500, depositTerms: 'Covers cushion cleaning or frame damage.' }, unitLabel: 'per chair / day', events: ['Wedding', 'Corporate Event', 'University Event'], bundleMeta: { scalesWith: 'guests' } },
  { key: 'b-chair-stack', name: 'Stacking Banquet Chairs (Standard)', cat: 'chairs-furniture', supplier: 'colombofh', modes: ['purchase', 'rental'], condition: 'New', location: 'Maharagama', image: IMG.chair2, desc: 'Durable upholstered stacking chairs ideal for large-scale seating.', purchasePrice: 2800, stock: 300, rental: { totalStock: 800, dailyRate: 180, depositPerUnit: 300, depositTerms: 'Refundable if chairs are returned undamaged.' }, unitLabel: 'per chair / day', events: ['University Event', 'Birthday Party', 'Corporate Event'], bundleMeta: { scalesWith: 'guests' } },
  { key: 'b-table', name: 'Standard 6ft Round Banquet Folding Tables', cat: 'chairs-furniture', supplier: 'ceylon', modes: ['purchase', 'rental'], condition: 'Used - Good', location: 'Nawala', image: IMG.table, desc: 'Heavy-duty commercial 6ft round tables seating 8 guests each.', purchasePrice: 18500, stock: 40, rental: { totalStock: 80, dailyRate: 1200, depositPerUnit: 2000, depositTerms: 'Covers table top damage.' }, unitLabel: 'per table / day', events: ['Wedding', 'Corporate Event', 'University Event'], bundleMeta: { scalesWith: 'tables' } },
  { key: 'b-centre', name: 'Crystal & Brass Reception Table Centerpieces (single)', cat: 'table-centerpieces', supplier: 'regal', modes: ['purchase', 'rental'], condition: 'Used - Good', location: 'Galle', image: IMG.centre, desc: '70cm gold-finish crystal candelabra stands for guest tables.', purchasePrice: 2900, stock: 100, rental: { totalStock: 100, dailyRate: 650, depositPerUnit: 1000, depositTerms: 'Refundable when returned unbroken.' }, unitLabel: 'per centerpiece', events: ['Wedding', 'Corporate Event'], defaultAcquisition: 'Purchase', bundleMeta: { scalesWith: 'centerpieces' } },
  { key: 'b-backdrop-stage', name: 'Stage Presentation Wall & Speech Backdrop (3x2.4m)', cat: 'backdrops', supplier: 'skyline', modes: ['purchase', 'rental'], condition: 'New', location: 'Colombo 10', image: IMG.stage, desc: 'Professional matte corporate backdrop truss with tension banner frame.', purchasePrice: 55000, stock: 2, rental: { totalStock: 2, dailyRate: 9500, depositPerUnit: 15000, depositTerms: 'Refundable after frame inspection.' }, unitLabel: 'per event day', events: ['Corporate Event', 'University Event'] },
  { key: 'b-light-basic', name: 'Warm White Commercial Festoon String Lights (50m Kit)', cat: 'lighting-equipment', supplier: 'lumina', modes: ['purchase', 'rental'], condition: 'New', location: 'Kandy', image: IMG.light1, desc: 'Weatherproof IP65 outdoor string lighting with shatterproof warm LED bulbs.', purchasePrice: 16500, stock: 12, rental: { totalStock: 10, dailyRate: 3500, depositPerUnit: 5000, depositTerms: 'Refundable if all bulbs work on return.' }, unitLabel: 'per kit / day', events: ['Wedding', 'Birthday Party', 'Corporate Event'], bundleMeta: { lightingTier: 'basic' } },
  { key: 'b-light-enh', name: 'LED RGB Stage Wash Par Can Kit (Set of 8 + Controller)', cat: 'lighting-equipment', supplier: 'lumina', modes: ['purchase', 'rental'], condition: 'Used - Like New', location: 'Kandy', image: IMG.light2, desc: 'High-intensity DMX color wash uplights for stage and room ambiance.', purchasePrice: 52000, stock: 4, rental: { totalStock: 4, dailyRate: 8500, depositPerUnit: 12000, depositTerms: 'Refundable after DMX test.' }, unitLabel: 'per kit / day', events: ALL, bundleMeta: { lightingTier: 'enhanced' } },
  { key: 'b-supplies', name: 'Thematic Celebration Prop & Tableware Starter Kit', cat: 'party-supplies', supplier: 'festive', modes: ['purchase'], condition: 'New', location: 'Dehiwala', image: IMG.tent, desc: 'Party supplies including cake riser, celebration props, and table runners.', purchasePrice: 12500, stock: 40, unitLabel: 'complete party set', events: ['Birthday Party'], active: false /* supplier not verified yet */ },
]

/**
 * Sample reviews: [productKey, customerKey, rating, title, comment]
 */
export const REVIEWS = [
  ['prd-101', 'nimali', 5, 'Clear and loud', 'Sound was perfect for our award night. Supplier was on time.'],
  ['prd-101', 'kasun', 4, 'Good value', 'Worked well, one cable was a bit worn.'],
  ['prd-102', 'dilshan', 5, 'Great chairs', 'Clean, sturdy and delivered on time.'],
  ['prd-103', 'tharushi', 5, 'Beautiful arch', 'Looked amazing in our engagement photos.'],
  ['prd-104', 'nimali', 4, 'Bright lights', 'Good quality string lights.'],
  ['prd-106', 'amaya', 5, 'Solid tent', 'Survived a rainy afternoon with no leaks.'],
  ['prd-106', 'dilshan', 4, 'Good but heavy', 'Needs 4 people to set up.'],
  ['b-chair-chiavari', 'tharushi', 5, 'Elegant', 'Guests loved the ivory cushions.'],
  ['b-table', 'dilshan', 4, 'Sturdy tables', 'Good for banquet seating.'],
]
