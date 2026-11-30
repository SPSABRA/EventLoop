import apiClient from './apiClient.js'
import { FEATURED_PRODUCTS, MARKETPLACE_CATEGORIES } from '../data/marketplaceData.js'

const fallbackProducts = FEATURED_PRODUCTS.map((product) => ({
  ...product,
  categorySlug: MARKETPLACE_CATEGORIES.find((category) => category.name === product.category)?.slug,
  ratingAverage: 0,
  ratingCount: 0,
  modes: product.transactionType.includes('Purchase') && product.transactionType.includes('Rental')
    ? ['purchase', 'rental']
    : product.transactionType === 'Rental'
      ? ['rental']
      : ['purchase'],
}))

function normalizeProduct(product) {
  if (!product) return product
  const categoryName = typeof product.category === 'object'
    ? product.category?.name
    : product.category
  const supplierName = typeof product.supplier === 'object'
    ? product.supplier?.businessName || product.supplier?.name
    : product.supplierName
  const modes = product.modes || []
  const transactionType = product.transactionType ||
    (modes.includes('purchase') && modes.includes('rental')
      ? 'Purchase & Rental'
      : modes.includes('rental') ? 'Rental' : 'Purchase')
  const rentalPrice = product.rental?.dailyRate
  const price = product.price ?? (modes.includes('rental') ? rentalPrice : product.purchasePrice)
  return {
    ...product,
    id: product.id || product._id,
    category: categoryName || 'Uncategorised',
    supplierName: supplierName || 'EventLoop Supplier',
    transactionType,
    price: Number(price || 0),
    currency: 'LKR',
    priceUnit: modes.includes('rental') ? 'per day rental' : 'purchase price',
    image: product.image || product.gallery?.[0] || '',
    shortDescription: product.shortDescription || '',
    availabilityStatus: product.stock > 0 ? `In stock (${product.stock})` : 'Check availability',
    ratingAverage: Number(product.ratingAverage || 0),
    ratingCount: Number(product.ratingCount || 0),
  }
}

export async function getCatalogue({ search = '', category = '', mode = '', condition = '', minPrice = '', maxPrice = '', sort = 'newest' } = {}) {
  const params = { search, category, mode, condition, minPrice, maxPrice, sort }
  Object.keys(params).forEach((key) => params[key] === '' && delete params[key])
  try {
    const { data } = await apiClient.get('/products', { params })
    const rows = Array.isArray(data) ? data : data.products || data.items || []
    return { products: rows.map(normalizeProduct), source: 'api' }
  } catch {
    let rows = fallbackProducts
    const q = search.trim().toLowerCase()
    if (q) rows = rows.filter((p) => `${p.name} ${p.category} ${p.supplierName} ${p.shortDescription}`.toLowerCase().includes(q))
    if (category) rows = rows.filter((p) => p.category.toLowerCase() === category.toLowerCase() || p.categorySlug === category)
    if (mode) rows = rows.filter((p) => p.modes.includes(mode))
    if (condition) rows = rows.filter((p) => p.condition === condition)
    if (minPrice !== '') rows = rows.filter((p) => p.price >= Number(minPrice))
    if (maxPrice !== '') rows = rows.filter((p) => p.price <= Number(maxPrice))
    if (sort === 'price-asc') rows = [...rows].sort((a, b) => a.price - b.price)
    if (sort === 'price-desc') rows = [...rows].sort((a, b) => b.price - a.price)
    if (sort === 'name') rows = [...rows].sort((a, b) => a.name.localeCompare(b.name))
    return { products: rows.map(normalizeProduct), source: 'demo' }
  }
}

export async function getProductDetails(productId) {
  try {
    const { data } = await apiClient.get(`/products/${productId}`)
    return normalizeProduct(data.product || data)
  } catch {
    return fallbackProducts.find((product) => product.id === productId) || null
  }
}

export async function getCatalogueCategories() {
  try {
    const { data } = await apiClient.get('/categories')
    return Array.isArray(data) ? data : data.categories || []
  } catch {
    return MARKETPLACE_CATEGORIES
  }
}

export async function getProductReviews(productId) {
  try {
    const { data } = await apiClient.get(`/products/${productId}/reviews`)
    return Array.isArray(data) ? data : data.reviews || []
  } catch {
    return []
  }
}

export async function submitProductReview(productId, payload) {
  const { data } = await apiClient.post(`/products/${productId}/reviews`, payload)
  return data
}
