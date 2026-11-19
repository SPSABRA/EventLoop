import { Link } from 'react-router-dom'
import {
  MapPin,
  Store,
  ArrowUpRight,
  Clock,
  ShoppingBag,
  Tag,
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
  const isRental = product.transactionType.includes('Rental')

  return (
    <article className="group bg-white rounded-2xl border border-slate-200/90 overflow-hidden shadow-2xs hover:shadow-md hover:border-slate-300 transition-all flex flex-col h-full">
      {/* Image Header */}
      <div className="relative aspect-16/10 w-full bg-slate-100 overflow-hidden">
        <img
          src={product.image}
          alt={product.name}
          loading="lazy"
          className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
        />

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
            {product.condition}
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
              to={`/marketplace?item=${product.id}`}
              className="focus:outline-none focus-visible:underline"
            >
              {product.name}
            </Link>
          </h3>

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
              to={
                isRental
                  ? `/rentals?item=${product.id}`
                  : `/marketplace?item=${product.id}`
              }
              variant="subtle"
              size="sm"
              className="hover:bg-indigo-600 hover:text-white"
            >
              <Tag className="w-3.5 h-3.5" />
              <span>{isRental ? 'Check Dates' : 'View Listing'}</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>
      </div>
    </article>
  )
}

export default ProductCard
