import { Link } from 'react-router-dom'
import {
  MapPin,
  Store,
  ArrowUpRight,
  Clock,
  ShoppingBag,
  Star,
  Tag,
  Package,
} from 'lucide-react'
import { formatProductPrice } from '../data/marketplaceData.js'
import Button from './ui/Button.jsx'
import Badge from './ui/Badge.jsx'

function getTransactionBadgeVariant(transactionType) {
  if (transactionType === 'Rental') {
    return 'violetSolid'
  }
  if (transactionType === 'Purchase') {
    return 'indigoSolid'
  }
  return 'slateSolid'
}

function ProductCard({ product }) {
  const isRental = product.transactionType?.includes('Rental')
  const rating = Number(product.ratingAverage || 0)
  const reviewCount = Number(product.ratingCount || 0)
  const conditionLabel =
    product.condition && product.condition.toLowerCase() === 'new'
      ? 'New'
      : product.condition || 'Pre-owned'

  return (
    <article className="group bg-white rounded-3xl border border-slate-200/90 overflow-hidden shadow-2xs hover:shadow-lg hover:-translate-y-1 hover:border-indigo-200 transition-all duration-300 flex flex-col h-full">
      {/* Image Header */}
      <div className="relative aspect-16/10 w-full bg-slate-100 overflow-hidden">
        {product.image ? (
          <img
            src={product.image}
            alt={product.name}
            loading="lazy"
            className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 gap-1.5">
            <Package className="w-8 h-8" />
            <span className="text-xs font-medium">No image available</span>
          </div>
        )}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-slate-900/25 to-transparent" />

        {/* Transaction Mode & Condition Badges */}
        <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
          <Badge
            variant={getTransactionBadgeVariant(product.transactionType)}
            size="md"
            pill={false}
          >
            {product.transactionType}
          </Badge>

          <Badge variant="surfaceOverlay" size="md" pill={false}>
            {conditionLabel}
          </Badge>
        </div>
      </div>

      {/* Card Content */}
      <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
        <div className="space-y-2.5">
          {/* Category & Availability */}
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-indigo-600 truncate">
              {product.category}
            </span>
            <span className="inline-flex items-center gap-1 text-emerald-700 font-medium shrink-0">
              {isRental ? (
                <Clock className="w-3.5 h-3.5" />
              ) : (
                <ShoppingBag className="w-3.5 h-3.5" />
              )}
              <span>{product.availabilityStatus}</span>
            </span>
          </div>

          {/* Product Name */}
          <h3 className="text-base sm:text-lg font-bold text-slate-900 leading-snug line-clamp-2 group-hover:text-indigo-600 transition-colors">
            <Link
              to={`/products/${product.id}`}
              className="focus:outline-none focus-visible:underline"
            >
              {product.name}
            </Link>
          </h3>

          {/* Rating & Reviews */}
          <div className="flex items-center gap-1.5 text-xs">
            <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400 shrink-0" />
            <span className="font-semibold text-slate-800">
              {rating > 0 ? rating.toFixed(1) : 'New'}
            </span>
            <span className="text-slate-400">
              {reviewCount > 0 ? `(${reviewCount} reviews)` : 'No reviews yet'}
            </span>
          </div>

          {/* Short Description */}
          <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
            {product.shortDescription}
          </p>
        </div>

        <div className="pt-3 border-t border-slate-100 space-y-3">
          {/* Supplier & Location Metadata */}
          <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1.5 truncate">
              <Store className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="truncate font-medium text-slate-700">
                {product.supplierName}
              </span>
            </span>
            <span className="inline-flex items-center gap-1 shrink-0">
              <MapPin className="w-3.5 h-3.5 text-slate-400" />
              <span>{product.location}</span>
            </span>
          </div>

          {/* Pricing & Action */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div>
              <span className="block text-[10px] uppercase tracking-wider text-slate-400 font-medium">
                {product.priceUnit}
              </span>
              <span className="text-sm font-bold text-slate-900">
                {formatProductPrice(product)}
              </span>
            </div>

            <Button
              to={`/products/${product.id}`}
              variant="subtle"
              size="sm"
              className="hover:bg-indigo-600 hover:text-white"
            >
              <Tag className="w-3.5 h-3.5" />
              <span>View Details</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>
      </div>
    </article>
  )
}

export default ProductCard
