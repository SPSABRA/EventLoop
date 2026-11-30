import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, MapPin, Store, Star, ShoppingBag, Clock, MessageSquare } from 'lucide-react'
import PageContainer from '../components/ui/PageContainer.jsx'
import Button from '../components/ui/Button.jsx'
import Badge from '../components/ui/Badge.jsx'
import { getProductDetails, getProductReviews, submitProductReview } from '../services/catalogueService.js'

function ProductDetailsPage() {
  const { productId } = useParams()
  const [product, setProduct] = useState(null)
  const [reviews, setReviews] = useState([])
  const [loading, setLoading] = useState(true)
  const [reviewForm, setReviewForm] = useState({ rating: '5', title: '', comment: '' })
  const [reviewMessage, setReviewMessage] = useState('')

  useEffect(() => {
    let active = true
    Promise.all([getProductDetails(productId), getProductReviews(productId)]).then(([item, rows]) => {
      if (!active) return
      setProduct(item)
      setReviews(rows)
      setLoading(false)
    })
    return () => { active = false }
  }, [productId])

  async function handleReview(event) {
    event.preventDefault()
    setReviewMessage('')
    try {
      await submitProductReview(productId, { ...reviewForm, rating: Number(reviewForm.rating) })
      setReviewMessage('Your review has been submitted.')
      setReviewForm({ rating: '5', title: '', comment: '' })
      const rows = await getProductReviews(productId)
      setReviews(rows)
    } catch {
      setReviewMessage('Review submission requires the review API and customer login to be configured.')
    }
  }

  if (loading) return <PageContainer><div className="py-20 text-center text-slate-500">Loading product...</div></PageContainer>
  if (!product) return <PageContainer><div className="py-20 text-center"><h1 className="text-xl font-bold">Product not found</h1><Link className="mt-3 inline-block text-indigo-600" to="/marketplace">Back to catalogue</Link></div></PageContainer>

  const isRental = product.transactionType?.includes('Rental')
  return (
    <PageContainer>
      <div className="py-8 space-y-7">
        <Link to="/marketplace" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-indigo-600"><ArrowLeft size={16} /> Back to catalogue</Link>
        <div className="grid lg:grid-cols-2 gap-8 bg-white border border-slate-200 rounded-3xl p-4 sm:p-6">
          <div className="rounded-2xl overflow-hidden bg-slate-100 aspect-[4/3]">
            <img src={product.image} alt={product.name} className="w-full h-full object-cover" />
          </div>
          <div className="py-2 flex flex-col">
            <div className="flex flex-wrap gap-2"><Badge>{product.transactionType}</Badge><Badge variant="slate">{product.condition}</Badge></div>
            <p className="mt-4 text-xs font-bold uppercase tracking-wider text-indigo-600">{product.category}</p>
            <h1 className="mt-2 text-2xl sm:text-3xl font-extrabold text-slate-900">{product.name}</h1>
            <p className="mt-4 text-sm leading-7 text-slate-600">{product.shortDescription}</p>
            <div className="mt-5 flex items-center gap-2 text-sm text-slate-600"><Store size={16} /> {product.supplierName}</div>
            <div className="mt-2 flex items-center gap-2 text-sm text-slate-600"><MapPin size={16} /> {product.location || 'Location not provided'}</div>
            <div className="mt-5 p-4 rounded-2xl bg-indigo-50 border border-indigo-100">
              <p className="text-xs text-indigo-700">{isRental ? 'Rental rate' : 'Purchase price'}</p>
              <p className="mt-1 text-2xl font-extrabold text-slate-950">LKR {Number(product.price || 0).toLocaleString()}</p>
              <p className="text-xs text-slate-500">{product.priceUnit}</p>
            </div>
            <div className="mt-5 flex flex-wrap gap-3">
              {isRental && <Button to={`/rentals?item=${product.id}`}><Clock size={16} /> Check rental dates</Button>}
              {product.transactionType !== 'Rental' && <Button to="/cart"><ShoppingBag size={16} /> View cart</Button>}
            </div>
          </div>
        </div>

        <section className="grid lg:grid-cols-[1fr_360px] gap-6 items-start">
          <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6">
            <div className="flex items-center gap-2"><MessageSquare size={18} className="text-indigo-600" /><h2 className="text-lg font-bold">Customer reviews</h2></div>
            <div className="mt-4 flex items-center gap-2"><Star className="text-amber-400 fill-amber-400" size={19} /><strong>{product.ratingAverage || '—'}</strong><span className="text-sm text-slate-500">({product.ratingCount || reviews.length} reviews)</span></div>
            <div className="mt-5 space-y-4">
              {reviews.length ? reviews.map((review) => <article key={review._id || review.id} className="border-t border-slate-100 pt-4"><div className="flex justify-between gap-3"><strong className="text-sm">{review.title || 'Customer review'}</strong><span className="text-xs text-amber-600">★ {review.rating}/5</span></div><p className="mt-1 text-sm text-slate-600">{review.comment}</p></article>) : <p className="border-t border-slate-100 pt-4 text-sm text-slate-500">No customer reviews yet.</p>}
            </div>
          </div>
          <form onSubmit={handleReview} className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
            <h2 className="font-bold text-slate-900">Write a review</h2>
            <p className="text-xs text-slate-500">Sign in as a customer before submitting a rating.</p>
            <label className="block text-xs font-semibold text-slate-700">Rating</label>
            <select value={reviewForm.rating} onChange={(e) => setReviewForm({ ...reviewForm, rating: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"><option value="5">5 - Excellent</option><option value="4">4 - Good</option><option value="3">3 - Average</option><option value="2">2 - Poor</option><option value="1">1 - Very poor</option></select>
            <input value={reviewForm.title} onChange={(e) => setReviewForm({ ...reviewForm, title: e.target.value })} placeholder="Review title (optional)" className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm" maxLength="100" />
            <textarea value={reviewForm.comment} onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })} placeholder="Share your experience..." className="w-full min-h-24 rounded-xl border border-slate-200 px-3 py-2.5 text-sm" maxLength="1000" />
            <Button type="submit" className="w-full">Submit review</Button>
            {reviewMessage && <p role="status" className="text-xs text-slate-600">{reviewMessage}</p>}
          </form>
        </section>
      </div>
    </PageContainer>
  )
}

export default ProductDetailsPage
