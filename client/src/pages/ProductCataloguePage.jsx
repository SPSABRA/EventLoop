import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  Search,
  SlidersHorizontal,
  PackageSearch,
  ArrowUpDown,
  RotateCcw,
  ChevronDown,
  ChevronUp,
} from 'lucide-react'
import PageContainer from '../components/ui/PageContainer.jsx'
import SectionHeading from '../components/ui/SectionHeading.jsx'
import Button from '../components/ui/Button.jsx'
import Select from '../components/ui/Select.jsx'
import Input from '../components/ui/Input.jsx'
import Badge from '../components/ui/Badge.jsx'
import EmptyState from '../components/ui/EmptyState.jsx'
import { ProductGridSkeleton } from '../components/ui/LoadingState.jsx'
import ProductCard from '../components/ProductCard.jsx'
import { getCatalogue, getCatalogueCategories } from '../services/catalogueService.js'

const CONDITIONS = ['New', 'Used - Like New', 'Used - Good', 'Used - Fair']

function ProductCataloguePage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false)
  const [filters, setFilters] = useState({
    search: searchParams.get('search') || '',
    category: searchParams.get('category') || '',
    mode: '',
    condition: '',
    minPrice: '',
    maxPrice: '',
    sort: 'newest',
  })

  useEffect(() => {
    getCatalogueCategories().then(setCategories)
  }, [])

  useEffect(() => {
    let active = true
    getCatalogue(filters).then((result) => {
      if (!active) return
      setProducts(result.products)
      setLoading(false)
    })
    return () => {
      active = false
    }
  }, [filters])

  const update = (key, value) =>
    setFilters((current) => ({ ...current, [key]: value }))

  const clearFilters = () => {
    setFilters({
      search: '',
      category: '',
      mode: '',
      condition: '',
      minPrice: '',
      maxPrice: '',
      sort: 'newest',
    })
    setSearchParams({})
  }

  const categoryOptions = useMemo(
    () =>
      categories.map((item) => ({
        value: item.slug || item._id || item.id || item.name,
        label: item.name,
      })),
    [categories]
  )

  const activeFilterCount = useMemo(() => {
    let count = 0
    if (filters.search) count += 1
    if (filters.category) count += 1
    if (filters.mode) count += 1
    if (filters.condition) count += 1
    if (filters.minPrice || filters.maxPrice) count += 1
    return count
  }, [filters])

  function applySearch(event) {
    event.preventDefault()
    const next = new URLSearchParams()
    if (filters.search) next.set('search', filters.search)
    if (filters.category) next.set('category', filters.category)
    setSearchParams(next)
  }

  return (
    <PageContainer>
      <div className="space-y-7 py-8 sm:py-10">
        {/* Hero Search Banner */}
        <div className="rounded-3xl bg-gradient-to-br from-indigo-950 via-indigo-800 to-violet-700 p-6 sm:p-10 text-white overflow-hidden relative shadow-sm">
          <div className="relative z-10 max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-indigo-200">
              EventLoop Marketplace
            </p>
            <h1 className="mt-2.5 text-2xl sm:text-4xl font-extrabold tracking-tight">
              Find everything your event needs.
            </h1>
            <p className="mt-2.5 text-sm sm:text-base text-indigo-100 leading-relaxed">
              Browse new and pre-owned event essentials from verified suppliers.
              Compare prices and choose to buy or rent for your event dates.
            </p>
            <form
              onSubmit={applySearch}
              className="mt-6 flex flex-col sm:flex-row gap-2.5 max-w-xl"
            >
              <div className="flex-1 flex items-center gap-2.5 rounded-xl bg-white px-4 text-slate-500 shadow-xs">
                <Search size={18} className="shrink-0 text-slate-400" />
                <input
                  aria-label="Search products"
                  value={filters.search}
                  onChange={(e) => update('search', e.target.value)}
                  placeholder="Search chairs, lighting, sound systems, decor..."
                  className="w-full py-3 text-sm text-slate-900 placeholder:text-slate-400 outline-none bg-transparent"
                />
              </div>
              <Button
                type="submit"
                className="bg-violet-500 hover:bg-violet-400 text-white shadow-xs"
              >
                Search Products
              </Button>
            </form>
          </div>
          <PackageSearch
            className="hidden sm:block absolute -right-8 -bottom-12 text-white/10"
            size={240}
          />
        </div>

        {/* Category Quick Pills */}
        {categoryOptions.length > 0 && (
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => update('category', '')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border whitespace-nowrap transition-colors cursor-pointer ${
                !filters.category
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              All Categories
            </button>
            {categoryOptions.map((option) => {
              const active = filters.category === option.value
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => update('category', active ? '' : option.value)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  {option.label}
                </button>
              )
            })}
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
          <SectionHeading
            eyebrow="Browse Listings"
            title="Product Catalogue"
            description="Filter equipment by category, condition, buy or rent option, and price range."
          />

          <div className="flex items-center gap-2 lg:hidden">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setMobileFiltersOpen((prev) => !prev)}
            >
              <SlidersHorizontal className="w-4 h-4" />
              <span>Filters</span>
              {activeFilterCount > 0 && (
                <Badge variant="indigoSolid" size="sm">
                  {activeFilterCount}
                </Badge>
              )}
              {mobileFiltersOpen ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </Button>
          </div>
        </div>

        <div className="grid lg:grid-cols-[260px_minmax(0,1fr)] gap-6 items-start">
          {/* Filters Sidebar */}
          <aside
            className={`${
              mobileFiltersOpen ? 'block' : 'hidden'
            } lg:block bg-white border border-slate-200/90 rounded-2xl p-5 space-y-5 shadow-2xs lg:sticky lg:top-24`}
          >
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2 font-bold text-slate-900 text-sm">
                <SlidersHorizontal size={16} className="text-indigo-600" />
                <span>Filter Listings</span>
              </div>
              {activeFilterCount > 0 && (
                <Badge variant="indigo" size="sm">
                  {activeFilterCount} active
                </Badge>
              )}
            </div>

            <Select
              id="catalogue-category"
              label="Category"
              value={filters.category}
              onChange={(e) => update('category', e.target.value)}
            >
              <option value="">All categories</option>
              {categoryOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>

            <Select
              id="catalogue-mode"
              label="Purchase or Rental"
              value={filters.mode}
              onChange={(e) => update('mode', e.target.value)}
            >
              <option value="">All options (Buy & Rent)</option>
              <option value="purchase">Buy Only</option>
              <option value="rental">Rent Only</option>
            </Select>

            <Select
              id="catalogue-condition"
              label="Item Condition"
              value={filters.condition}
              onChange={(e) => update('condition', e.target.value)}
            >
              <option value="">Any condition</option>
              {CONDITIONS.map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </Select>

            <div className="space-y-1.5">
              <span className="block text-xs font-semibold text-slate-700">
                Price Range (LKR)
              </span>
              <div className="grid grid-cols-2 gap-2">
                <Input
                  aria-label="Minimum price"
                  type="number"
                  min="0"
                  placeholder="Min"
                  value={filters.minPrice}
                  onChange={(e) => update('minPrice', e.target.value)}
                />
                <Input
                  aria-label="Maximum price"
                  type="number"
                  min="0"
                  placeholder="Max"
                  value={filters.maxPrice}
                  onChange={(e) => update('maxPrice', e.target.value)}
                />
              </div>
            </div>

            <Button
              variant="secondary"
              className="w-full"
              onClick={clearFilters}
              disabled={activeFilterCount === 0}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Clear All Filters</span>
            </Button>
          </aside>

          {/* Results Grid */}
          <section className="space-y-4 min-w-0">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white border border-slate-200/90 rounded-2xl px-4 py-3 shadow-2xs">
              <p className="text-sm text-slate-600">
                Showing <strong className="text-slate-900">{products.length}</strong>{' '}
                {products.length === 1 ? 'product' : 'products'}
              </p>

              <div className="flex items-center gap-2">
                <ArrowUpDown size={15} className="text-slate-400 shrink-0" />
                <label
                  htmlFor="catalogue-sort"
                  className="text-xs font-semibold text-slate-600 whitespace-nowrap"
                >
                  Sort by:
                </label>
                <select
                  id="catalogue-sort"
                  value={filters.sort}
                  onChange={(e) => update('sort', e.target.value)}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                >
                  <option value="newest">Newest First</option>
                  <option value="price-asc">Price: Low to High</option>
                  <option value="price-desc">Price: High to Low</option>
                  <option value="rating">Highest Rated</option>
                  <option value="name">Name (A–Z)</option>
                </select>
              </div>
            </div>

            {loading ? (
              <ProductGridSkeleton count={6} />
            ) : products.length > 0 ? (
              <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-5">
                {products.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            ) : (
              <EmptyState
                icon={PackageSearch}
                title="No matching products found"
                description="We couldn't find any items matching your current filters. Try adjusting your search keywords or clearing some filters."
                action={
                  <Button variant="primary" onClick={clearFilters}>
                    <RotateCcw className="w-4 h-4" />
                    <span>Reset All Filters</span>
                  </Button>
                }
              />
            )}
          </section>
        </div>
      </div>
    </PageContainer>
  )
}

export default ProductCataloguePage
