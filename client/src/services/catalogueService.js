import apiClient from './apiClient.js'
import { FEATURED_PRODUCTS, MARKETPLACE_CATEGORIES } from '../data/marketplaceData.js'

const demoProducts = FEATURED_PRODUCTS.map((product) => ({
  ...product,
  categorySlug: MARKETPLACE_CATEGORIES.find((category) => category.name === product.category)?.slug,
  modes: product.transactionType?.includes('Purchase') && product.transactionType?.includes('Rental')
    ? ['purchase', 'rental']
    : product.transactionType === 'Rental' ? ['rental'] : ['purchase'],
  purchasePrice: product.transactionType === 'Rental' ? null : product.price,
  rental: product.transactionType.includes('Rental')
    ? { dailyRate: product.price, totalStock: 1, depositPerUnit: 0, depositTerms: 'Confirm deposit terms with the supplier.' }
    : null,
  stock: product.transactionType === 'Rental'
    ? null
    : /out of stock|sold out|currently unavailable/i.test(product.availabilityStatus)
      ? 0
      : (product.availabilityStatus.match(/\d+/)
          ? Number(product.availabilityStatus.match(/\d+/)[0])
          : null),
  ratingAverage: 0,
  ratingCount: 0,
}))

function unwrapRows(data, key) {
  if (Array.isArray(data)) return data
  return data?.[key] || data?.items || []
}

export function normalizeProduct(product = {}) {
  const category = typeof product.category === 'object' ? product.category : null
  const supplier = typeof product.supplier === 'object' ? product.supplier : null
  const modes = Array.isArray(product.modes) && product.modes.length
    ? product.modes
    : product.transactionType?.includes('Purchase') && product.transactionType?.includes('Rental')
      ? ['purchase', 'rental']
      : product.transactionType === 'Rental' ? ['rental'] : ['purchase']
  const rental = product.rental || null
  const purchasePrice = product.purchasePrice ?? (modes.includes('purchase') ? product.price : null)
  const rentalPrice = rental?.dailyRate ?? (modes.includes('rental') ? product.price : null)
  const primaryPrice = modes.includes('rental') ? rentalPrice : purchasePrice
  const categoryName = category?.name || product.categoryName || product.category || 'Uncategorised'
  const supplierName = supplier?.businessName || supplier?.name || product.supplierName || 'Supplier details unavailable'
  const id = product.id || product._id
  const transactionType = product.transactionType || (modes.includes('purchase') && modes.includes('rental') ? 'Purchase & Rental' : modes.includes('rental') ? 'Rental' : 'Purchase')
  const stock =
    product.stock ??
    (modes.includes('purchase') ? null : rental?.totalStock ?? null)
  return {
    ...product,
    id,
    name: product.name || 'Unnamed product',
    category: categoryName,
    categorySlug: category?.slug || product.categorySlug || '',
    supplierName,
    supplierLocation: supplier?.location || supplier?.address || product.supplierLocation || '',
    supplierPhone: supplier?.phone || product.supplierPhone || '',
    transactionType,
    modes,
    condition: product.condition || 'Condition not specified',
    purchasePrice: purchasePrice == null ? null : Number(purchasePrice),
    rentalPrice: rentalPrice == null ? null : Number(rentalPrice),
    price: Number(primaryPrice || 0),
    currency: 'LKR',
    priceUnit: modes.includes('rental') && !modes.includes('purchase') ? 'per day rental' : modes.includes('purchase') && modes.includes('rental') ? 'purchase / daily rental rates' : 'purchase price',
    image: product.image || product.gallery?.[0] || '',
    gallery: product.gallery || [],
    shortDescription: product.shortDescription || product.description || '',
    availabilityStatus: product.availabilityStatus || (stock > 0 ? `Available (${stock})` : stock === 0 ? 'Out of stock' : 'Contact supplier to confirm'),
    stock,
    rental,
    ratingAverage: Number(product.ratingAverage || 0),
    ratingCount: Number(product.ratingCount || 0),
  }
}

function filterAndSort(rows, { search = '', category = '', mode = '', condition = '', minPrice = '', maxPrice = '', sort = 'newest' } = {}) {
  let result = rows.map(normalizeProduct)
  const query = search.trim().toLowerCase()
  if (query) result = result.filter((p) => `${p.name} ${p.category} ${p.supplierName} ${p.shortDescription}`.toLowerCase().includes(query))
  if (category) result = result.filter((p) => p.category.toLowerCase() === category.toLowerCase() || p.categorySlug === category || p.category?._id === category)
  if (mode) result = result.filter((p) => p.modes.includes(mode))
  if (condition) result = result.filter((p) => p.condition === condition)
  const priceFor = (p) => mode === 'rental' ? (p.rentalPrice ?? p.price) : mode === 'purchase' ? (p.purchasePrice ?? p.price) : p.price
  if (minPrice !== '') result = result.filter((p) => priceFor(p) >= Number(minPrice))
  if (maxPrice !== '') result = result.filter((p) => priceFor(p) <= Number(maxPrice))
  if (sort === 'price-asc') result.sort((a, b) => priceFor(a) - priceFor(b))
  if (sort === 'price-desc') result.sort((a, b) => priceFor(b) - priceFor(a))
  if (sort === 'name') result.sort((a, b) => a.name.localeCompare(b.name))
  if (sort === 'rating') result.sort((a, b) => b.ratingAverage - a.ratingAverage)
  if (sort === 'newest') result.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
  return result
}

export async function getCatalogue(filters = {}) {
  const params = { ...filters }
  Object.keys(params).forEach((key) => (params[key] === '' || params[key] == null) && delete params[key])
  try {
    const { data } = await apiClient.get('/products', { params })
    return { products: filterAndSort(unwrapRows(data, 'products'), filters), source: 'api' }
  } catch {
    return { products: filterAndSort(demoProducts, filters), source: 'demo' }
  }
}

export async function getProductDetails(productId) {
  try {
    const { data } = await apiClient.get(`/products/${productId}`)
    const product = data?.product || data?.item || data
    return product ? normalizeProduct(product) : null
  } catch {
    const found = demoProducts.find((item) => String(item.id) === String(productId))
    return found ? normalizeProduct(found) : null
  }
}

export async function getCatalogueCategories() {
  try {
    const { data } = await apiClient.get('/categories')
    const rows = unwrapRows(data, 'categories')
    return rows.length ? rows : MARKETPLACE_CATEGORIES
  } catch {
    return MARKETPLACE_CATEGORIES
  }
}

export async function getProductReviews(productId) {
  try {
    const { data } = await apiClient.get(`/products/${productId}/reviews`)
    return unwrapRows(data, 'reviews')
  } catch {
    return []
  }
}

export async function submitProductReview(productId, payload) {
  const { data } = await apiClient.post(`/products/${productId}/reviews`, payload)
  return data
}
