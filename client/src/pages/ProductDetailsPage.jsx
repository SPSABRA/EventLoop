import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, MapPin, Store, Star, ShoppingBag, Clock, MessageSquare, PackageCheck, ShieldCheck } from 'lucide-react'
import PageContainer from '../components/ui/PageContainer.jsx'
import Button from '../components/ui/Button.jsx'
import Badge from '../components/ui/Badge.jsx'
import { getProductDetails, getProductReviews, submitProductReview } from '../services/catalogueService.js'
import { addToCart } from '../services/cartService.js'

function formatLkr(value) {
  if (value == null || value === '') return 'Not provided'
  return `LKR ${Number(value).toLocaleString('en-LK')}`
}

function ProductDetailsPage() {
  const { productId } = useParams()
  const navigate = useNavigate()
  const [product, setProduct] = useState(null)
  const [reviews, setReviews] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [reviewForm, setReviewForm] = useState({ rating: '5', title: '', comment: '' })
  const [reviewMessage, setReviewMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [cartMessage, setCartMessage] = useState('')

  useEffect(() => {
    let active = true
    Promise.all([getProductDetails(productId), getProductReviews(productId)])
      .then(([item, rows]) => {
        if (!active) return
        setProduct(item)
        setReviews(rows)
        if (!item) setLoadError('This product is not available in the current catalogue.')
      })
      .catch(() => { if (active) setLoadError('Unable to load this product right now.') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [productId])

  function handleAddToCart() {
    setCartMessage('')
    const result = addToCart({ product, productId: product.id, mode: 'purchase', quantity: 1 })
    if (!result.ok) {
      setCartMessage(result.error || 'Unable to add this product to your cart.')
      return
    }
    navigate('/cart')
  }

  async function handleReview(event) {
    event.preventDefault()
    if (!reviewForm.comment.trim()) {
      setReviewMessage('Please enter your review before submitting.')
      return
    }
    setSubmitting(true)
    setReviewMessage('')
    try {
      await submitProductReview(productId, { ...reviewForm, rating: Number(reviewForm.rating), comment: reviewForm.comment.trim() })
      setReviewMessage('Your review has been submitted.')
      setReviewForm({ rating: '5', title: '', comment: '' })
      setReviews(await getProductReviews(productId))
    } catch {
      setReviewMessage('Review submission is waiting for the M07 review API and customer authentication.')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) return <PageContainer><div className="py-20 text-center text-slate-500">Loading product details...</div></PageContainer>
  if (!product) return <PageContainer><div className="py-20 text-center"><h1 className="text-xl font-bold text-slate-900">Product not found</h1><p className="mt-2 text-sm text-slate-500">{loadError}</p><Link className="mt-4 inline-block text-indigo-600 font-semibold" to="/marketplace">Back to catalogue</Link></div></PageContainer>

  const canPurchase = product.modes?.includes('purchase')
  const canRent = product.modes?.includes('rental')
  const rating = Number(product.ratingAverage || 0)
  const available = product.stock == null ? 'Contact supplier to confirm availability' : product.stock > 0 ? `${product.stock} available` : 'Currently unavailable'

  return (
    <PageContainer>
      <div className="py-8 space-y-7">
        <Link to="/marketplace" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-indigo-600"><ArrowLeft size={16} /> Back to catalogue</Link>
        <div className="grid lg:grid-cols-2 gap-8 bg-white border border-slate-200 rounded-3xl p-4 sm:p-6">
          <div className="space-y-3">
            <div className="rounded-2xl overflow-hidden bg-slate-100 aspect-[4/3]">
              {product.image ? <img src={product.image} alt={product.name} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center text-slate-400">Product image unavailable</div>}
            </div>
            {product.gallery?.length > 1 && <div className="grid grid-cols-4 gap-2">{product.gallery.slice(1, 5).map((image, index) => <img key={`${image}-${index}`} src={image} alt={`${product.name} view ${index + 2}`} className="aspect-square w-full rounded-lg object-cover" loading="lazy" />)}</div>}
          </div>
          <div className="py-2 flex flex-col">
            <div className="flex flex-wrap gap-2"><Badge>{product.transactionType}</Badge><Badge variant="slate">{product.condition}</Badge></div>
            <p className="mt-4 text-xs font-bold uppercase tracking-wider text-indigo-600">{product.category}</p>
            <h1 className="mt-2 text-2xl sm:text-3xl font-extrabold text-slate-900">{product.name}</h1>
            <div className="mt-3 flex items-center gap-2 text-sm"><Star size={17} className="fill-amber-400 text-amber-400" /><strong>{rating ? rating.toFixed(1) : 'No rating yet'}</strong><span className="text-slate-500">({product.ratingCount || reviews.length} reviews)</span></div>
            <p className="mt-4 text-sm leading-7 text-slate-600">{product.shortDescription || 'No product description has been provided.'}</p>

            <div className="mt-5 grid sm:grid-cols-2 gap-3">
              {canPurchase && <div className="p-4 rounded-2xl bg-indigo-50 border border-indigo-100"><p className="text-xs text-indigo-700">Purchase price</p><p className="mt-1 text-xl font-extrabold text-slate-950">{formatLkr(product.purchasePrice ?? product.price)}</p></div>}
              {canRent && <div className="p-4 rounded-2xl bg-violet-50 border border-violet-100"><p className="text-xs text-violet-700">Rental rate</p><p className="mt-1 text-xl font-extrabold text-slate-950">{formatLkr(product.rentalPrice ?? product.rental?.dailyRate)}</p><p className="text-xs text-slate-500">Per day</p></div>}
            </div>
            {canRent && product.rental && <div className="mt-3 rounded-xl border border-slate-200 p-3 text-xs text-slate-600"><p>Rental stock: {product.rental.totalStock ?? 'Confirm with supplier'}</p><p className="mt-1">Refundable deposit per unit: {formatLkr(product.rental.depositPerUnit)}</p>{product.rental.depositTerms && <p className="mt-1">Deposit terms: {product.rental.depositTerms}</p>}</div>}

            <div className="mt-5 rounded-2xl border border-slate-200 p-4 space-y-2">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900"><Store size={16} /> Supplier information</div>
              <p className="text-sm text-slate-700">{product.supplierName}</p>
              <p className="flex items-center gap-2 text-xs text-slate-500"><MapPin size={14} /> {product.location || product.supplierLocation || 'Supplier location not provided'}</p>
              <p className="flex items-center gap-2 text-xs text-slate-500"><PackageCheck size={14} /> {product.availabilityStatus || available}</p>
              {product.supplierPhone && <p className="text-xs text-slate-600">Contact: {product.supplierPhone}</p>}
            </div>
            <div className="mt-5 flex flex-wrap gap-3">
              {canRent && <Button to={`/rentals?item=${product.id}`}><Clock size={16} /> Check rental dates</Button>}
              {canPurchase && <Button onClick={handleAddToCart} variant={canRent ? 'secondary' : 'primary'}><ShoppingBag size={16} /> Add to cart</Button>}
            </div>
            {cartMessage && <p role="alert" className="mt-2 text-sm text-rose-600">{cartMessage}</p>}
            <p className="mt-3 flex items-center gap-2 text-xs text-slate-500"><ShieldCheck size={14} /> Confirm final price and availability with the supplier before ordering.</p>
          </div>
        </div>

        <section className="grid lg:grid-cols-[1fr_360px] gap-6 items-start">
          <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6">
            <div className="flex items-center gap-2"><MessageSquare size={18} className="text-indigo-600" /><h2 className="text-lg font-bold">Customer reviews</h2></div>
            <div className="mt-4 flex items-center gap-2"><Star className="text-amber-400 fill-amber-400" size={19} /><strong>{rating ? rating.toFixed(1) : '—'}</strong><span className="text-sm text-slate-500">({product.ratingCount || reviews.length} reviews)</span></div>
            <div className="mt-5 space-y-4">
              {reviews.length ? reviews.map((review) => <article key={review._id || review.id} className="border-t border-slate-100 pt-4"><div className="flex justify-between gap-3"><strong className="text-sm">{review.title || 'Customer review'}</strong><span className="text-xs text-amber-600">★ {review.rating}/5</span></div><p className="mt-1 text-sm text-slate-600">{review.comment}</p></article>) : <p className="border-t border-slate-100 pt-4 text-sm text-slate-500">No customer reviews yet.</p>}
            </div>
          </div>
          <form onSubmit={handleReview} className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
            <h2 className="font-bold text-slate-900">Write a review</h2>
            <p className="text-xs text-slate-500">Customer sign-in may be required by the review API.</p>
            <label htmlFor="review-rating" className="block text-xs font-semibold text-slate-700">Rating</label>
            <select id="review-rating" value={reviewForm.rating} onChange={(e) => setReviewForm({ ...reviewForm, rating: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"><option value="5">5 - Excellent</option><option value="4">4 - Good</option><option value="3">3 - Average</option><option value="2">2 - Poor</option><option value="1">1 - Very poor</option></select>
            <input aria-label="Review title" value={reviewForm.title} onChange={(e) => setReviewForm({ ...reviewForm, title: e.target.value })} placeholder="Review title (optional)" className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm" maxLength="100" />
            <textarea aria-label="Review comment" required value={reviewForm.comment} onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })} placeholder="Share your experience..." className="w-full min-h-24 rounded-xl border border-slate-200 px-3 py-2.5 text-sm" maxLength="1000" />
            <Button type="submit" className="w-full" disabled={submitting}>{submitting ? 'Submitting...' : 'Submit review'}</Button>
            {reviewMessage && <p role="status" className="text-xs text-slate-600">{reviewMessage}</p>}
          </form>
        </section>
      </div>
    </PageContainer>
  )
}

export default ProductDetailsPage
