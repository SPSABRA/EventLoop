import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  MapPin,
  Store,
  ShoppingBag,
  Clock,
  MessageSquare,
  PackageCheck,
  ShieldCheck,
  Minus,
  Plus,
  Package,
} from 'lucide-react'
import PageContainer from '../components/ui/PageContainer.jsx'
import SectionHeading from '../components/ui/SectionHeading.jsx'
import Button from '../components/ui/Button.jsx'
import Badge from '../components/ui/Badge.jsx'
import Input from '../components/ui/Input.jsx'
import Select from '../components/ui/Select.jsx'
import Textarea from '../components/ui/Textarea.jsx'
import Alert from '../components/ui/Alert.jsx'
import StarRating from '../components/ui/StarRating.jsx'
import LoadingState from '../components/ui/LoadingState.jsx'
import EmptyState from '../components/ui/EmptyState.jsx'
import ProductCard from '../components/ProductCard.jsx'
import {
  getCatalogue,
  getProductDetails,
  getProductReviews,
  submitProductReview,
} from '../services/catalogueService.js'
import { addToCart } from '../services/cartService.js'

function formatLkr(value) {
  if (value == null || value === '') return 'Contact supplier'
  return `LKR ${Number(value).toLocaleString('en-LK')}`
}

function ProductDetailsPage() {
  const { productId } = useParams()
  const navigate = useNavigate()
  const [product, setProduct] = useState(null)
  const [activeImage, setActiveImage] = useState('')
  const [relatedProducts, setRelatedProducts] = useState([])
  const [reviews, setReviews] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [quantity, setQuantity] = useState(1)
  const [reviewForm, setReviewForm] = useState({ rating: '5', title: '', comment: '' })
  const [reviewFeedback, setReviewFeedback] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [cartMessage, setCartMessage] = useState('')

  useEffect(() => {
    let active = true

    Promise.all([getProductDetails(productId), getProductReviews(productId)])
      .then(([item, rows]) => {
        if (!active) return
        setProduct(item)
        setActiveImage(item?.image || '')
        setReviews(rows)
        setCartMessage('')
        setQuantity(1)
        if (!item) {
          setLoadError('This product is no longer available in our catalogue.')
          return
        }
        setLoadError('')
        getCatalogue({ category: item.category }).then((res) => {
          if (!active) return
          const related = (res.products || [])
            .filter((p) => p.id !== item.id)
            .slice(0, 3)
          setRelatedProducts(related)
        })
      })
      .catch(() => {
        if (active) setLoadError('We could not load this product right now. Please try again.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [productId])

  function handleAddToCart() {
    setCartMessage('')
    const result = addToCart({ product, mode: 'purchase', quantity })
    if (!result.ok) {
      setCartMessage(result.error || 'Unable to add this product to your cart. Please try again.')
      return
    }
    navigate('/cart')
  }

  async function handleReview(event) {
    event.preventDefault()
    if (!reviewForm.comment.trim()) {
      setReviewFeedback({
        variant: 'error',
        text: 'Please write a short comment before submitting your review.',
      })
      return
    }
    setSubmitting(true)
    setReviewFeedback(null)
    try {
      await submitProductReview(productId, {
        ...reviewForm,
        rating: Number(reviewForm.rating),
        comment: reviewForm.comment.trim(),
      })
      setReviewFeedback({
        variant: 'success',
        text: 'Thank you! Your review has been submitted.',
      })
      setReviewForm({ rating: '5', title: '', comment: '' })
      setReviews(await getProductReviews(productId))
    } catch {
      setReviewFeedback({
        variant: 'info',
        text: 'Please sign in as a customer to submit a product review.',
      })
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <PageContainer className="py-12">
        <LoadingState message="Loading product details..." />
      </PageContainer>
    )
  }

  if (!product) {
    return (
      <PageContainer className="py-12">
        <EmptyState
          icon={Package}
          title="Product Not Found"
          description={loadError || 'The product you are looking for could not be found.'}
          action={
            <Button to="/marketplace" variant="primary">
              <ArrowLeft className="w-4 h-4" />
              <span>Browse All Products</span>
            </Button>
          }
        />
      </PageContainer>
    )
  }

  const canPurchase = product.modes?.includes('purchase')
  const canRent = product.modes?.includes('rental')
  const rating = Number(product.ratingAverage || 0)
  const reviewCount = product.ratingCount || reviews.length
  const available =
    product.stock == null
      ? 'Available on request'
      : product.stock > 0
      ? `${product.stock} in stock`
      : 'Currently out of stock'

  const galleryImages = product.gallery?.length
    ? product.gallery
    : product.image
    ? [product.image]
    : []

  return (
    <PageContainer>
      <div className="py-8 sm:py-10 space-y-10">
        <div>
          <Link
            to="/marketplace"
            className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-indigo-600 transition-colors"
          >
            <ArrowLeft size={16} />
            <span>Back to Product Catalogue</span>
          </Link>
        </div>

        {/* Main Product Card */}
        <div className="grid lg:grid-cols-2 gap-8 bg-white border border-slate-200/90 rounded-3xl p-5 sm:p-8 shadow-2xs">
          {/* Left: Product Images */}
          <div className="space-y-3">
            <div className="rounded-2xl overflow-hidden bg-slate-100 aspect-[4/3] border border-slate-100">
              {activeImage ? (
                <img
                  src={activeImage}
                  alt={product.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 gap-2">
                  <Package className="w-10 h-10" />
                  <span className="text-sm">No product image available</span>
                </div>
              )}
            </div>

            {galleryImages.length > 1 && (
              <div className="grid grid-cols-4 gap-2.5">
                {galleryImages.slice(0, 4).map((image, index) => (
                  <button
                    key={`${image}-${index}`}
                    type="button"
                    onClick={() => setActiveImage(image)}
                    className={`aspect-square w-full rounded-xl overflow-hidden border-2 transition-all cursor-pointer ${
                      activeImage === image
                        ? 'border-indigo-600 ring-2 ring-indigo-600/20'
                        : 'border-transparent opacity-75 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={image}
                      alt={`${product.name} view ${index + 1}`}
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right: Product Info & Actions */}
          <div className="flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="indigo">{product.transactionType}</Badge>
                <Badge variant="slate">{product.condition}</Badge>
                <Badge variant="emerald">{product.availabilityStatus || available}</Badge>
              </div>

              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">
                  {product.category}
                </p>
                <h1 className="mt-1.5 text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                  {product.name}
                </h1>
              </div>

              <div className="flex items-center gap-2.5 text-sm">
                <StarRating rating={rating} size={16} />
                <span className="font-bold text-slate-900">
                  {rating ? rating.toFixed(1) : 'New'}
                </span>
                <span className="text-slate-500">
                  ({reviewCount} {reviewCount === 1 ? 'review' : 'reviews'})
                </span>
              </div>

              <p className="text-sm leading-relaxed text-slate-600">
                {product.shortDescription || 'No product description has been provided.'}
              </p>

              {/* Pricing Cards */}
              <div className="grid sm:grid-cols-2 gap-3 pt-1">
                {canPurchase && (
                  <div className="p-4 rounded-2xl bg-indigo-50/80 border border-indigo-100 space-y-1">
                    <p className="text-xs font-semibold text-indigo-700">Buy Price</p>
                    <p className="text-xl font-extrabold text-slate-950">
                      {formatLkr(product.purchasePrice ?? product.price)}
                    </p>
                    <p className="text-[11px] text-indigo-600">One-time purchase</p>
                  </div>
                )}
                {canRent && (
                  <div className="p-4 rounded-2xl bg-violet-50/80 border border-violet-100 space-y-1">
                    <p className="text-xs font-semibold text-violet-700">Rental Rate</p>
                    <p className="text-xl font-extrabold text-slate-950">
                      {formatLkr(product.rentalPrice ?? product.rental?.dailyRate)}
                    </p>
                    <p className="text-[11px] text-violet-600">Per day</p>
                  </div>
                )}
              </div>

              {canRent && product.rental && (
                <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-3.5 text-xs text-slate-600 space-y-1">
                  <p>
                    <strong className="text-slate-800">Rental stock:</strong>{' '}
                    {product.rental.totalStock ?? 'Confirm with supplier'}
                  </p>
                  <p>
                    <strong className="text-slate-800">Refundable deposit:</strong>{' '}
                    {formatLkr(product.rental.depositPerUnit)} per unit
                  </p>
                  {product.rental.depositTerms && (
                    <p>
                      <strong className="text-slate-800">Deposit terms:</strong>{' '}
                      {product.rental.depositTerms}
                    </p>
                  )}
                </div>
              )}

              {/* Supplier Card */}
              <div className="rounded-2xl border border-slate-200/90 p-4 space-y-2 bg-white">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                  <Store size={14} className="text-indigo-600" />
                  <span>Supplier Details</span>
                </div>
                <p className="text-sm font-bold text-slate-900">{product.supplierName}</p>
                <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin size={14} className="text-slate-400" />
                    {product.location || product.supplierLocation || 'Location not specified'}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <PackageCheck size={14} className="text-emerald-600" />
                    {product.availabilityStatus || available}
                  </span>
                </div>
                {product.supplierPhone && (
                  <p className="text-xs text-slate-600">Contact: {product.supplierPhone}</p>
                )}
              </div>
            </div>

            {/* Purchase & Rental Actions */}
            <div className="pt-4 border-t border-slate-100 space-y-3">
              {canPurchase && (
                <div className="flex items-center gap-3">
                  <span className="text-xs font-semibold text-slate-700">Quantity:</span>
                  <div className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-50">
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      aria-label="Decrease quantity"
                      className="p-2 text-slate-600 hover:text-slate-900 cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="px-3 text-sm font-bold text-slate-900 min-w-8 text-center">
                      {quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => q + 1)}
                      aria-label="Increase quantity"
                      className="p-2 text-slate-600 hover:text-slate-900 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap gap-3">
                {canPurchase && (
                  <Button
                    onClick={handleAddToCart}
                    variant="primary"
                    size="lg"
                    className="flex-1 sm:flex-none"
                  >
                    <ShoppingBag size={16} />
                    <span>Add to Cart</span>
                  </Button>
                )}
                {canRent && (
                  <Button
                    to={`/rentals?item=${product.id}`}
                    variant={canPurchase ? 'outlineIndigo' : 'primary'}
                    size="lg"
                    className="flex-1 sm:flex-none"
                  >
                    <Clock size={16} />
                    <span>Rent Now</span>
                  </Button>
                )}
              </div>

              {cartMessage && <Alert variant="error">{cartMessage}</Alert>}

              <p className="flex items-center gap-2 text-xs text-slate-500">
                <ShieldCheck size={14} className="text-emerald-600 shrink-0" />
                <span>Verified EventLoop supplier listing with transparent pricing.</span>
              </p>
            </div>
          </div>
        </div>

        {/* Customer Reviews & Review Form */}
        <section className="grid lg:grid-cols-[1fr_360px] gap-6 items-start">
          <div className="bg-white border border-slate-200/90 rounded-3xl p-6 shadow-2xs">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <MessageSquare size={18} className="text-indigo-600" />
                <h2 className="text-lg font-bold text-slate-900">Customer Reviews</h2>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <StarRating rating={rating} size={15} />
                <strong className="text-slate-900">{rating ? rating.toFixed(1) : '—'}</strong>
                <span className="text-slate-500">({reviewCount})</span>
              </div>
            </div>

            <div className="mt-5 space-y-4">
              {reviews.length > 0 ? (
                reviews.map((review) => (
                  <article
                    key={review._id || review.id}
                    className="border-t border-slate-100 pt-4 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <strong className="text-sm text-slate-900">
                        {review.title || 'Customer Review'}
                      </strong>
                      <StarRating rating={review.rating} size={13} />
                    </div>
                    <p className="text-sm text-slate-600 leading-relaxed">{review.comment}</p>
                  </article>
                ))
              ) : (
                <p className="border-t border-slate-100 pt-4 text-sm text-slate-500">
                  No customer reviews yet. Be the first to share your experience!
                </p>
              )}
            </div>
          </div>

          <form
            onSubmit={handleReview}
            className="bg-white border border-slate-200/90 rounded-3xl p-6 space-y-4 shadow-2xs"
          >
            <div>
              <h2 className="text-base font-bold text-slate-900">Write a Review</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Share how this item performed at your event.
              </p>
            </div>

            <Select
              id="review-rating"
              label="Rating"
              value={reviewForm.rating}
              onChange={(e) => setReviewForm({ ...reviewForm, rating: e.target.value })}
            >
              <option value="5">5 — Excellent</option>
              <option value="4">4 — Good</option>
              <option value="3">3 — Average</option>
              <option value="2">2 — Poor</option>
              <option value="1">1 — Very poor</option>
            </Select>

            <Input
              id="review-title"
              label="Review Title (optional)"
              value={reviewForm.title}
              onChange={(e) => setReviewForm({ ...reviewForm, title: e.target.value })}
              placeholder="e.g., Great sound quality for our reception"
              maxLength="100"
            />

            <Textarea
              id="review-comment"
              label="Your Review"
              required
              rows={4}
              value={reviewForm.comment}
              onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
              placeholder="Tell other event planners what you liked..."
              maxLength="1000"
            />

            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting ? 'Submitting...' : 'Submit Review'}
            </Button>

            {reviewFeedback && (
              <Alert variant={reviewFeedback.variant}>{reviewFeedback.text}</Alert>
            )}
          </form>
        </section>

        {/* Related Products */}
        {relatedProducts.length > 0 && (
          <section className="space-y-5">
            <SectionHeading
              eyebrow="You May Also Need"
              title="Related Event Essentials"
              description={`More listings in ${product.category} from verified suppliers.`}
            />
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {relatedProducts.map((item) => (
                <ProductCard key={item.id} product={item} />
              ))}
            </div>
          </section>
        )}
      </div>
    </PageContainer>
  )
}

export default ProductDetailsPage
