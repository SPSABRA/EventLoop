import { useState, useMemo } from 'react'
import { ArrowRight, Layers } from 'lucide-react'
import PageContainer from './ui/PageContainer.jsx'
import SectionHeading from './ui/SectionHeading.jsx'
import Button from './ui/Button.jsx'
import ProductCard from './ProductCard.jsx'

const MODE_FILTERS = [
  { label: 'All Essentials', value: 'All' },
  { label: 'Available for Rental', value: 'Rental' },
  { label: 'Available for Purchase', value: 'Purchase' },
]

function FeaturedProductsSection({ products = [] }) {
  const [selectedMode, setSelectedMode] = useState('All')

  const visibleProducts = useMemo(() => {
    if (selectedMode === 'All') {
      return products
    }
    return products.filter((item) =>
      item.transactionType.toLowerCase().includes(selectedMode.toLowerCase())
    )
  }, [products, selectedMode])

  return (
    <section
      id="featured-products"
      aria-labelledby="featured-products-heading"
      className="py-14 sm:py-18 bg-white border-b border-slate-200/80"
    >
      <PageContainer>
        <SectionHeading
          id="featured-products-heading"
          eyebrow="Featured Marketplace Listings"
          title="Event Equipment & Supplies"
          description="Preview representative marketplace listings from equipment suppliers. Filter by transaction mode to compare outright purchase items against date-managed rentals."
          action={
            <div
              role="group"
              aria-label="Filter products by transaction mode"
              className="inline-flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-slate-100 border border-slate-200/80"
            >
              {MODE_FILTERS.map((filter) => {
                const isActive = selectedMode === filter.value
                return (
                  <button
                    key={filter.value}
                    type="button"
                    onClick={() => setSelectedMode(filter.value)}
                    aria-pressed={isActive}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                      isActive
                        ? 'bg-white text-indigo-600 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {filter.label}
                  </button>
                )
              })}
            </div>
          }
        />

        {/* Product Listings Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {visibleProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>

        {/* Bottom Catalog & Bundle Builder Banner */}
        <div className="mt-10 p-5 sm:p-6 rounded-2xl bg-slate-50 border border-slate-200/90 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Planning a complete event setup?
              </h3>
              <p className="text-xs text-slate-600 mt-0.5">
                Combine sound, lighting, seating, and canopies into a unified
                checklist with the upcoming Event Bundle Builder.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Button to="/bundle-builder" variant="outlineIndigo" size="sm">
              <span>Preview Bundle Builder</span>
            </Button>
            <Button to="/marketplace" variant="primary" size="sm">
              <span>Full Catalog</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>
      </PageContainer>
    </section>
  )
}

export default FeaturedProductsSection
