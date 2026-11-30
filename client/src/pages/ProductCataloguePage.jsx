import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Search, SlidersHorizontal, PackageSearch, ArrowUpDown } from 'lucide-react'
import PageContainer from '../components/ui/PageContainer.jsx'
import SectionHeading from '../components/ui/SectionHeading.jsx'
import Button from '../components/ui/Button.jsx'
import ProductCard from '../components/ProductCard.jsx'
import { getCatalogue, getCatalogueCategories } from '../services/catalogueService.js'

const CONDITIONS = ['New', 'Used - Like New', 'Used - Good', 'Used - Fair']

function ProductCataloguePage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [source, setSource] = useState('demo')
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
    setLoading(true)
    getCatalogue(filters).then((result) => {
      if (!active) return
      setProducts(result.products)
      setSource(result.source)
      setLoading(false)
    })
    return () => { active = false }
  }, [filters])

  const update = (key, value) => setFilters((current) => ({ ...current, [key]: value }))
  const clearFilters = () => setFilters({ search: '', category: '', mode: '', condition: '', minPrice: '', maxPrice: '', sort: 'newest' })

  const categoryOptions = useMemo(() => categories.map((item) => ({
    value: item.slug || item._id || item.id || item.name,
    label: item.name,
  })), [categories])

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
        <div className="rounded-3xl bg-gradient-to-br from-indigo-950 via-indigo-800 to-violet-700 p-7 sm:p-10 text-white overflow-hidden relative">
          <div className="relative z-10 max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-indigo-200">EventLoop Marketplace</p>
            <h1 className="mt-3 text-3xl sm:text-4xl font-extrabold tracking-tight">Find everything your event needs.</h1>
            <p className="mt-3 text-sm sm:text-base text-indigo-100 leading-relaxed">Explore trusted supplier listings. Compare new and pre-owned essentials, and choose to purchase or rent.</p>
            <form onSubmit={applySearch} className="mt-6 flex flex-col sm:flex-row gap-2 max-w-xl">
              <div className="flex-1 flex items-center gap-2 rounded-xl bg-white px-4 text-slate-500">
                <Search size={18} />
                <input aria-label="Search products" value={filters.search} onChange={(e) => update('search', e.target.value)} placeholder="Search chairs, lighting, sound..." className="w-full py-3 text-sm text-slate-900 outline-none" />
              </div>
              <Button type="submit" className="bg-violet-500 hover:bg-violet-400">Search products</Button>
            </form>
          </div>
          <PackageSearch className="absolute -right-8 -bottom-12 text-white/10" size={250} />
        </div>

        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
          <SectionHeading eyebrow="Browse listings" title="Product catalogue" description="Filter event essentials by category, condition, acquisition type and price." />
          <span className="text-xs text-slate-500">{source === 'api' ? 'Live catalogue' : 'Demo catalogue data'}</span>
        </div>

        <div className="grid lg:grid-cols-[250px_minmax(0,1fr)] gap-6 items-start">
          <aside className="bg-white border border-slate-200 rounded-2xl p-5 space-y-5">
            <div className="flex items-center gap-2 font-bold text-slate-900"><SlidersHorizontal size={17} /> Filters</div>
            <div className="space-y-1.5">
              <label htmlFor="catalogue-category" className="text-xs font-semibold text-slate-700">Category</label>
              <select id="catalogue-category" value={filters.category} onChange={(e) => update('category', e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm bg-white">
                <option value="">All categories</option>
                {categoryOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
              </select>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="catalogue-mode" className="text-xs font-semibold text-slate-700">Purchase or rental</label>
              <select id="catalogue-mode" value={filters.mode} onChange={(e) => update('mode', e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm bg-white">
                <option value="">All options</option><option value="purchase">Purchase</option><option value="rental">Rental</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="catalogue-condition" className="text-xs font-semibold text-slate-700">Condition</label>
              <select id="catalogue-condition" value={filters.condition} onChange={(e) => update('condition', e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm bg-white">
                <option value="">Any condition</option>{CONDITIONS.map((v) => <option key={v}>{v}</option>)}
              </select>
            </div>
            <div className="space-y-1.5">
              <span className="text-xs font-semibold text-slate-700">Price range (LKR)</span>
              <div className="grid grid-cols-2 gap-2">
                <input aria-label="Minimum price" type="number" min="0" placeholder="Min" value={filters.minPrice} onChange={(e) => update('minPrice', e.target.value)} className="min-w-0 rounded-xl border border-slate-200 px-3 py-2.5 text-sm" />
                <input aria-label="Maximum price" type="number" min="0" placeholder="Max" value={filters.maxPrice} onChange={(e) => update('maxPrice', e.target.value)} className="min-w-0 rounded-xl border border-slate-200 px-3 py-2.5 text-sm" />
              </div>
            </div>
            <Button variant="secondary" className="w-full" onClick={clearFilters}>Clear filters</Button>
          </aside>

          <section className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-sm text-slate-600"><strong className="text-slate-900">{products.length}</strong> listings found</p>
              <label className="flex items-center gap-2 text-xs text-slate-600"><ArrowUpDown size={15} /> Sort by
                <select value={filters.sort} onChange={(e) => update('sort', e.target.value)} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800">
                  <option value="newest">Newest</option><option value="price-asc">Price: low to high</option><option value="price-desc">Price: high to low</option><option value="rating">Highest rated</option><option value="name">Name</option>
                </select>
              </label>
            </div>
            {loading ? <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">Loading catalogue...</div> :
              products.length ? <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-5">{products.map((product) => <ProductCard key={product.id} product={product} />)}</div> :
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
                <PackageSearch className="mx-auto text-slate-400" size={32} /><h2 className="mt-3 font-bold text-slate-900">No matching products</h2><p className="mt-1 text-sm text-slate-500">Try changing your search or filters.</p><Button className="mt-4" onClick={clearFilters}>Reset filters</Button>
              </div>}
          </section>
        </div>
      </div>
    </PageContainer>
  )
}

export default ProductCataloguePage
