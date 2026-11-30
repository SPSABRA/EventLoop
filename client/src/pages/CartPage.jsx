import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ShoppingBag,
  Trash2,
  Plus,
  Check,
  Headphones,
  Lock,
  ShieldCheck,
  Store,
  Truck,
} from 'lucide-react'
import PageContainer from '../components/ui/PageContainer.jsx'
import SectionHeading from '../components/ui/SectionHeading.jsx'
import Button from '../components/ui/Button.jsx'
import Badge from '../components/ui/Badge.jsx'
import EmptyState from '../components/ui/EmptyState.jsx'
import ProgressBar from '../components/ui/ProgressBar.jsx'
import CartItemRow from '../components/cart/CartItemRow.jsx'
import CartSummaryCard from '../components/cart/CartSummaryCard.jsx'
import {
  getCart,
  addToCart,
  removeCartItem,
  updateCartQuantity,
  updateCartRentalDates,
  clearCart,
  CART_CHANGED_EVENT,
} from '../services/cartService.js'
import { getInventory } from '../services/supplierService.js'
import {
  FULFILLMENT_TYPES,
  ORDER_ITEM_MODES,
  DELIVERY_FEE,
  FREE_DELIVERY_THRESHOLD,
  calculateCartTotals,
  formatLKR,
} from '../utils/orderUtils.js'

const TRUST_ITEMS = [
  {
    icon: Lock,
    title: 'Secure Checkout',
    text: 'Simulated payment step with validation before any order is placed.',
  },
  {
    icon: ShieldCheck,
    title: 'Refundable Deposits',
    text: 'Rental deposits are held safely and refunded after equipment return.',
  },
  {
    icon: Store,
    title: 'Verified Suppliers',
    text: 'Every listing belongs to a reviewed EventLoop supplier partner.',
  },
  {
    icon: Headphones,
    title: 'Event-Day Support',
    text: 'Coordinate setup notes and delivery windows directly in checkout.',
  },
]

function CartPage() {
  const [cart, setCart] = useState(() => getCart())
  const [errors, setErrors] = useState({})
  const [suggestionMessage, setSuggestionMessage] = useState('')

  useEffect(() => {
    const handler = () => setCart(getCart())
    window.addEventListener(CART_CHANGED_EVENT, handler)
    return () => window.removeEventListener(CART_CHANGED_EVENT, handler)
  }, [])

  const refresh = useCallback(() => setCart(getCart()), [])

  const handleQuantityChange = (lineId, qty) => {
    const res = updateCartQuantity(lineId, qty)
    setErrors((prev) => ({ ...prev, [lineId]: res.ok ? '' : res.error }))
    refresh()
    return res
  }

  const handleDatesChange = (lineId, startDate, endDate) => {
    const res = updateCartRentalDates(lineId, startDate, endDate)
    setErrors((prev) => ({ ...prev, [lineId]: res.ok ? '' : res.error }))
    refresh()
    return res
  }

  const handleRemove = (lineId) => {
    removeCartItem(lineId)
    refresh()
  }

  const handleClear = () => {
    clearCart()
    refresh()
  }

  const handleAddSuggestion = (product) => {
    const res = addToCart({
      productId: product.id,
      mode: product.suggestedMode,
      quantity: 1,
    })
    setSuggestionMessage(
      res.ok
        ? `Added "${product.name}" to your cart.`
        : `Could not add "${product.name}": ${res.error}`
    )
    refresh()
  }

  // Estimated totals assume standard delivery; exact fee is fixed at checkout.
  const totals = calculateCartTotals(cart.items, FULFILLMENT_TYPES.DELIVERY)

  // "Complete your event" suggestions: active listings not already in the
  // cart, preferring purchase-enabled items so one click always works.
  const suggestions = useMemo(() => {
    if (cart.items.length === 0) return []
    const inCart = new Set(cart.items.map((i) => i.productId))
    return getInventory()
      .filter((p) => p.active && !inCart.has(p.id))
      .sort((a, b) => Number(b.modes.includes('purchase')) - Number(a.modes.includes('purchase')))
      .slice(0, 3)
      .map((p) => ({
        ...p,
        suggestedMode: p.modes.includes('purchase')
          ? ORDER_ITEM_MODES.PURCHASE
          : ORDER_ITEM_MODES.RENTAL,
      }))
  }, [cart.items])

  const qualifiesFreeDelivery = totals.itemsSubtotal >= FREE_DELIVERY_THRESHOLD

  return (
    <section className="py-10 sm:py-14">
      <PageContainer className="space-y-8">
        <SectionHeading
          eyebrow="Shopping Cart"
          title="Your Event Essentials Cart"
          description="Review purchase items and rental periods before checkout. Rental deposits are held securely and refunded after equipment return."
          action={
            cart.items.length > 0 ? (
              <Button variant="secondary" size="sm" onClick={handleClear}>
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear Cart</span>
              </Button>
            ) : undefined
          }
        />

        {cart.items.length === 0 ? (
          <EmptyState
            icon={ShoppingBag}
            title="Your cart is empty"
            description="Browse the marketplace to add event essentials for purchase, or pick rental dates for equipment you need only for your event window."
            action={
              <Button to="/marketplace" variant="primary" size="md">
                <ShoppingBag className="w-4 h-4" />
                <span>Browse Marketplace</span>
              </Button>
            }
          />
        ) : (
          <>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Items column */}
              <div className="lg:col-span-8 space-y-4">
                {cart.items.map((item) => (
                  <CartItemRow
                    key={item.lineId}
                    item={item}
                    error={errors[item.lineId]}
                    onQuantityChange={handleQuantityChange}
                    onDatesChange={handleDatesChange}
                    onRemove={handleRemove}
                  />
                ))}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <Button to="/marketplace" variant="subtle" size="sm">
                    <ShoppingBag className="w-3.5 h-3.5" />
                    <span>Continue Browsing</span>
                  </Button>
                  <p className="text-[11px] text-slate-400">
                    Rental items are re-validated against live bookings at checkout.
                  </p>
                </div>

                {/* Trust strip */}
                <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5">
                  <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-4">
                    Why planning with EventLoop is safe
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {TRUST_ITEMS.map(({ icon: Icon, title, text }) => (
                      <div key={title} className="flex items-start gap-3">
                        <span className="shrink-0 w-9 h-9 rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center">
                          <Icon className="w-4 h-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-900">{title}</p>
                          <p className="text-[11px] text-slate-500 leading-snug mt-0.5">
                            {text}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Summary column */}
              <div className="lg:col-span-4 lg:self-stretch">
                {/* Sticky wrapper keeps the totals + checkout CTA visible
                    while scrolling through long item lists. */}
                <div className="lg:sticky lg:top-24">
                  <CartSummaryCard
                  totals={totals}
                  feeNote={
                    totals.deliveryFee === 0
                      ? 'Free islandwide delivery — your items subtotal qualifies (LKR 100,000+). Choose Pickup at checkout if you prefer collecting from suppliers.'
                      : `Estimated with standard islandwide delivery (LKR ${DELIVERY_FEE.toLocaleString()}). Choose Pickup at checkout to remove this fee.`
                  }
                  deliveryProgress={
                    <div
                      className={`rounded-xl border px-3.5 py-3 space-y-2 ${
                        qualifiesFreeDelivery
                          ? 'bg-emerald-50/70 border-emerald-200'
                          : 'bg-indigo-50/70 border-indigo-100'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-700">
                          {qualifiesFreeDelivery ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                              Free delivery unlocked
                            </>
                          ) : (
                            <>
                              <Truck className="w-3.5 h-3.5 text-indigo-600" />
                              Free delivery progress
                            </>
                          )}
                        </span>
                        <span className="text-[11px] font-bold text-slate-700">
                          {qualifiesFreeDelivery
                            ? 'LKR 100,000+'
                            : `${formatLKR(totals.itemsSubtotal)} / LKR 100,000`}
                        </span>
                      </div>
                      <ProgressBar
                        value={totals.itemsSubtotal}
                        max={FREE_DELIVERY_THRESHOLD}
                        tone={qualifiesFreeDelivery ? 'emerald' : 'indigo'}
                        size="sm"
                        formatValue={(v) =>
                          `${Math.min(100, Math.round((v / FREE_DELIVERY_THRESHOLD) * 100))}%`
                        }
                        showValueLabel
                      />
                      <p className="text-[11px] leading-snug text-slate-600">
                        {qualifiesFreeDelivery
                          ? 'Your items subtotal qualifies for free islandwide delivery on this order.'
                          : `Add ${formatLKR(
                              FREE_DELIVERY_THRESHOLD - totals.itemsSubtotal
                            )} more in items to remove the LKR ${DELIVERY_FEE.toLocaleString()} delivery fee.`}
                      </p>
                    </div>
                  }
                  footer="Rental deposits are refundable after equipment inspection & return."
                >
                  <Button to="/checkout" variant="primary" size="lg" className="w-full">
                    <span>Proceed to Checkout</span>
                    <ShoppingBag className="w-4 h-4" />
                  </Button>
                  <Link
                    to="/rentals"
                    className="block text-center text-xs font-semibold text-indigo-600 hover:text-indigo-700 hover:underline"
                  >
                    Checking rental availability instead? Visit the Rentals module
                  </Link>
                </CartSummaryCard>
                </div>
              </div>
            </div>

            {/* Complete your event setup */}
            {suggestions.length > 0 && (
              <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      Complete Your Event Setup
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Frequently paired with the essentials already in your cart.
                    </p>
                  </div>
                  <Button to="/marketplace" variant="subtle" size="sm">
                    <ShoppingBag className="w-3.5 h-3.5" />
                    <span>Browse All Essentials</span>
                  </Button>
                </div>

                {suggestionMessage && (
                  <p className="text-[11px] font-medium text-indigo-700 bg-indigo-50/70 border border-indigo-100 rounded-xl px-3 py-2">
                    {suggestionMessage}
                  </p>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {suggestions.map((product) => (
                    <article
                      key={product.id}
                      className="rounded-2xl border border-slate-200/80 overflow-hidden group"
                    >
                      <div className="h-28 sm:h-32 bg-slate-100 overflow-hidden">
                        <img
                          src={product.image}
                          alt={product.name}
                          loading="lazy"
                          className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
                        />
                      </div>
                      <div className="p-3.5 space-y-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge
                            variant={product.suggestedMode === ORDER_ITEM_MODES.RENTAL ? 'violet' : 'indigo'}
                            size="sm"
                          >
                            {product.suggestedMode === ORDER_ITEM_MODES.RENTAL
                              ? 'Rental'
                              : 'Purchase'}
                          </Badge>
                          <Badge variant="slate" size="sm">
                            {product.category}
                          </Badge>
                        </div>
                        <p className="text-xs font-bold text-slate-900 leading-snug line-clamp-2">
                          {product.name}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {product.supplierName}
                        </p>
                        <div className="flex items-center justify-between gap-2 pt-1">
                          <span className="text-sm font-bold text-indigo-600">
                            {formatLKR(product.purchasePrice ?? product.price)}
                            {product.suggestedMode === ORDER_ITEM_MODES.RENTAL && (
                              <span className="text-[10px] font-medium text-slate-400">
                                {' '}/day
                              </span>
                            )}
                          </span>
                          <Button
                            variant="outlineIndigo"
                            size="sm"
                            onClick={() => handleAddSuggestion(product)}
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Add</span>
                          </Button>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </PageContainer>
    </section>
  )
}

export default CartPage
