import { useSearchParams } from 'react-router-dom'
import {
  ArrowLeft,
  Layers,
  ShieldCheck,
  Sparkles,
  CheckCircle2,
  Code2,
  Compass,
} from 'lucide-react'
import PageContainer from '../components/ui/PageContainer.jsx'
import Button from '../components/ui/Button.jsx'
import Badge from '../components/ui/Badge.jsx'

const MODULE_ROUTE_CONFIG = {
  marketplace: {
    badge: 'Marketplace Catalogue Module',
    title: 'Browse Event Essentials Marketplace',
    subtitle:
      'This route serves as the integration mount point for the full multi-vendor product catalogue, price comparison, and condition filtering (New vs. Pre-Owned) module.',
    ownerScope: 'Product Catalogue & Discovery Team Module',
    highlights: [
      'Centralized browsing for decorations, backdrops, centerpieces, furniture, lighting, sound systems, and party supplies',
      'Side-by-side price comparison across multiple verified event suppliers',
      'Filter by transaction mode: Outright Purchase, Second-Hand Resale, or Equipment Rental',
    ],
  },
  categories: {
    badge: 'Category Taxonomy Module',
    title: 'Event Essentials Category Directory',
    subtitle:
      'Dedicated category browsing boundary for exploring specialized event setup equipment, decorations, furniture, audio-visual gear, and party supplies.',
    ownerScope: 'Category & Product Taxonomy Team Module',
    highlights: [
      'Covers Decorations, Backdrops, Table Centerpieces, Chairs & Furniture, Lighting, Sound Systems, and Party Supplies',
      'Supports category-specific attribute filtering and supplier condition tags',
      'Direct links into both rental availability checking and outright purchase listings',
    ],
  },
  rentals: {
    badge: 'Rental Availability & Booking Module',
    title: 'Event Equipment Rental & Availability Center',
    subtitle:
      'This route is designated for the rental period selection, date-availability verification, and supplier rental request approval workflow.',
    ownerScope: 'Rental Booking & Availability Team Module',
    highlights: [
      'Check equipment availability across requested event start and return dates',
      'Submit rental booking requests to suppliers for approval',
      'Transparent daily and weekend rental rate breakdowns',
    ],
  },
  'how-it-works': {
    badge: 'Proposal & Architecture Overview',
    title: 'How EventLoop Rental & Resale Works',
    subtitle:
      'EventLoop ("An E-Commerce Website for Event Essentials Rental and Resale") connects customers who need affordable, accessible event products with suppliers monetizing new or used inventory.',
    ownerScope: 'Shared Platform Architecture & Workflow',
    highlights: [
      'Customers compare prices, purchase new/used items, or book equipment for rental periods',
      'Suppliers list idle or used event equipment for sale, rental, or both to generate additional income',
      'Promotes sustainable reuse of event decorations, backdrops, centerpieces, and technical gear',
    ],
  },
  suppliers: {
    badge: 'Supplier Management Module',
    title: 'Supplier Portal & Inventory Listings',
    subtitle:
      'This route is reserved for the supplier dashboard where vendors publish new or used event essentials, manage stock availability, and approve or reject customer rental requests.',
    ownerScope: 'Supplier Inventory & Listing Management Team Module',
    highlights: [
      'Create and update listings for purchase, rental, or dual-mode items',
      'Specify item condition (New, Used - Like New, Used - Good) and rental pricing tiers',
      'Review incoming rental booking requests and manage inventory calendars',
    ],
  },
  'bundle-builder': {
    badge: 'Event Bundle Builder Module',
    title: 'Event Essentials Bundle Builder',
    subtitle:
      'Reserved mount point for assembling multi-category event equipment packages (combining sound, lighting, chairs, backdrops, and centerpieces) in a single workflow.',
    ownerScope: 'Bundle Builder & Order Aggregation Team Module',
    highlights: [
      'Combine purchase items and rental equipment into a unified event preparation checklist',
      'Estimate combined budget across multiple categories and suppliers',
      'Streamline multi-item checkout and rental request submission',
    ],
  },
  login: {
    badge: 'Authentication & Role Access Module',
    title: 'Customer, Supplier & Admin Sign In',
    subtitle:
      'Reserved route for the authentication module. Per project scope guidelines, no fake login logic or mock authentication state is implemented in the shared frontend foundation.',
    ownerScope: 'User Authentication & Authorization Team Module',
    highlights: [
      'Role-based sign-in for Customers, Equipment Suppliers, and Platform Administrators',
      'Integration ready via the shared Axios client (src/services/apiClient.js)',
      'Protected route handoff for order tracking, rental requests, and inventory management',
    ],
  },
  register: {
    badge: 'Account Registration Module',
    title: 'Create a Customer or Supplier Account',
    subtitle:
      'Reserved route for customer and supplier onboarding. Ready for the authentication team member to connect registration forms and Express API endpoints.',
    ownerScope: 'User Registration & Onboarding Team Module',
    highlights: [
      'Customer accounts for purchasing event essentials and booking rental periods',
      'Supplier accounts for listing new and used event equipment for resale or rental',
      'Clean layout container ready for form validation and API integration',
    ],
  },
  'not-found': {
    badge: '404 • Route Not Found',
    title: 'Page Not Found in EventLoop',
    subtitle:
      'The URL you entered does not match an active route in the EventLoop frontend router. Use the navigation bar above or return to the homepage.',
    ownerScope: 'Shared Router Fallback Boundary',
    highlights: [
      'Verify that the route path is registered inside src/App.jsx',
      'Use shared navigation links for Marketplace, Categories, Rentals, and Suppliers',
      'Return to the homepage to explore featured event essentials',
    ],
  },
}

function PlannedRoutePage({ routeKey = 'how-it-works' }) {
  const [searchParams] = useSearchParams()
  const content =
    MODULE_ROUTE_CONFIG[routeKey] || MODULE_ROUTE_CONFIG['how-it-works']

  const categoryParam = searchParams.get('type')
  const itemParam = searchParams.get('item')
  const viewParam = searchParams.get('view')

  return (
    <section className="py-12 sm:py-20">
      <PageContainer>
        <div className="max-w-3xl mx-auto bg-white rounded-3xl border border-slate-200/90 p-8 sm:p-12 shadow-2xs space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Badge variant="indigo" size="lg">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{content.badge}</span>
            </Badge>

            <Badge variant="slate" size="md">
              <Code2 className="w-3.5 h-3.5 text-indigo-600" />
              <span>{content.ownerScope}</span>
            </Badge>
          </div>

          <div className="space-y-3">
            <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-slate-900">
              {content.title}
            </h1>
            <p className="text-base text-slate-600 leading-relaxed">
              {content.subtitle}
            </p>
          </div>

          {(categoryParam || itemParam || viewParam) && (
            <div className="p-3.5 rounded-xl bg-indigo-50/70 border border-indigo-100 flex items-center gap-2.5 text-xs text-indigo-900">
              <Compass className="w-4 h-4 text-indigo-600 shrink-0" />
              <span>
                <strong>Route Context Parameter Passed:</strong>{' '}
                {categoryParam && `Category slug "${categoryParam}"`}
                {itemParam && `Listing ID "${itemParam}"`}
                {viewParam && `Section view "${viewParam}"`}
              </span>
            </div>
          )}

          <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <Layers className="w-4 h-4 text-indigo-600" />
              <span>Module Integration Scope</span>
            </div>
            <ul className="space-y-2.5">
              {content.highlights.map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-2.5 text-sm text-slate-700"
                >
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4">
            <Button to="/" variant="primary" size="md">
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Marketplace Home</span>
            </Button>

            <div className="inline-flex items-center gap-2 text-xs text-slate-500">
              <ShieldCheck className="w-4 h-4 text-indigo-600" />
              <span>
                Shared Frontend Foundation — Ready for Team Module Integration
              </span>
            </div>
          </div>
        </div>
      </PageContainer>
    </section>
  )
}

export default PlannedRoutePage
