import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  AlertTriangle,
  Banknote,
  CheckCircle2,
  CreditCard,
  Loader2,
  Lock,
  MapPin,
  ShieldCheck,
  ShoppingBag,
  Store,
  Truck,
} from 'lucide-react'
import PageContainer from '../components/ui/PageContainer.jsx'
import SectionHeading from '../components/ui/SectionHeading.jsx'
import Button from '../components/ui/Button.jsx'
import Input from '../components/ui/Input.jsx'
import Select from '../components/ui/Select.jsx'
import Textarea from '../components/ui/Textarea.jsx'
import Badge from '../components/ui/Badge.jsx'
import EmptyState from '../components/ui/EmptyState.jsx'
import CartSummaryCard from '../components/cart/CartSummaryCard.jsx'
import CardPreview from '../components/checkout/CardPreview.jsx'
import { getCart, CART_CHANGED_EVENT } from '../services/cartService.js'
import { placeOrder } from '../services/orderService.js'
import { getCurrentCustomer } from '../services/accountService.js'
import {
  FULFILLMENT_TYPES,
  PAYMENT_METHODS,
  calculateCartTotals,
  formatLKR,
} from '../utils/orderUtils.js'

const SRI_LANKA_DISTRICTS = [
  'Western', 'Central', 'Southern', 'Northern', 'Eastern',
  'North Western', 'North Central', 'Uva', 'Sabaragamuwa',
]

const CHECKOUT_STEPS = [
  { label: 'Cart', state: 'done' },
  { label: 'Details & Payment', state: 'active' },
  { label: 'Confirmation', state: 'upcoming' },
]

function CheckoutPage() {
  const navigate = useNavigate()
  const currentCustomer = useMemo(() => getCurrentCustomer(), [])

  const [cart, setCart] = useState(() => getCart())
  const [processing, setProcessing] = useState(false)
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})

  const [form, setForm] = useState(() => ({
    fullName: currentCustomer?.name || '',
    email: currentCustomer?.email || '',
    phone: currentCustomer?.phone || '',
    eventType: 'General Event',
    fulfillmentType: FULFILLMENT_TYPES.DELIVERY,
    addressLine: currentCustomer?.address || '',
    city: currentCustomer?.city || '',
    district: currentCustomer?.district || 'Western',
    postalCode: '',
    paymentMethod: PAYMENT_METHODS.CARD,
    cardNumber: '',
    cardName: '',
    cardExpiry: '',
    cardCvv: '',
    notes: '',
  }))

  useEffect(() => {
    const handler = () => setCart(getCart())
    window.addEventListener(CART_CHANGED_EVENT, handler)
    return () => window.removeEventListener(CART_CHANGED_EVENT, handler)
  }, [])

  const setField = (key) => (e) =>
    setForm((prev) => ({ ...prev, [key]: e.target.value }))

  const isDelivery = form.fulfillmentType === FULFILLMENT_TYPES.DELIVERY
  const isCard = form.paymentMethod === PAYMENT_METHODS.CARD
  const isBank = form.paymentMethod === PAYMENT_METHODS.BANK_TRANSFER
  const totals = calculateCartTotals(cart.items, form.fulfillmentType)

  const validateForm = () => {
    const errors = {}
    if (!form.fullName.trim()) errors.fullName = 'Full name is required.'
    if (!form.email.trim()) errors.email = 'Email is required.'
    else if (!/^\S+@\S+\.\S+$/.test(form.email.trim()))
      errors.email = 'Enter a valid email address.'
    if (!form.phone.trim()) errors.phone = 'Contact phone is required.'

    if (isDelivery) {
      if (!form.addressLine.trim())
        errors.addressLine = 'Address line is required.'
      if (!form.city.trim()) errors.city = 'City is required.'
    }

    if (isCard) {
      const digits = form.cardNumber.replace(/\s+/g, '')
      if (digits.length !== 16 || !/^\d+$/.test(digits))
        errors.cardNumber = 'Enter the 16-digit card number.'
      if (!form.cardName.trim()) errors.cardName = 'Name on card is required.'
      if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(form.cardExpiry.trim()))
        errors.cardExpiry = 'Use MM/YY format.'
      if (!/^\d{3,4}$/.test(form.cardCvv.trim()))
        errors.cardCvv = 'CVV must be 3 or 4 digits.'
    }

    setFieldErrors(errors)
    return Object.keys(errors).length === 0
  }

  const handlePlaceOrder = () => {
    setError('')
    if (!validateForm()) {
      setError('Please correct the highlighted fields before placing the order.')
      return
    }

    setProcessing(true)
    // Simulated payment gateway delay — replaced by M07's checkout endpoint.
    window.setTimeout(() => {
      const res = placeOrder({
        cartItems: cart.items,
        customer: {
          id: currentCustomer?.id || 'cus-guest',
          name: form.fullName.trim(),
          email: form.email.trim(),
          phone: form.phone.trim(),
        },
        eventType: form.eventType,
        fulfillmentType: form.fulfillmentType,
        deliveryAddress: {
          addressLine: form.addressLine.trim(),
          city: form.city.trim(),
          district: form.district,
          postalCode: form.postalCode.trim(),
        },
        paymentMethod: form.paymentMethod,
        notes: form.notes,
      })

      setProcessing(false)
      if (!res.ok) {
        setError(res.error)
        setCart(getCart())
        return
      }
      navigate(`/order-confirmation?order=${res.data.id}`)
    }, 1400)
  }

  if (cart.items.length === 0) {
    return (
      <section className="py-10 sm:py-14">
        <PageContainer className="space-y-8">
          <SectionHeading
            eyebrow="Checkout"
            title="Nothing to Check Out Yet"
            description="Your cart is empty. Add event essentials from the marketplace before proceeding to checkout."
          />
          <EmptyState
            icon={ShoppingBag}
            title="Your cart is empty"
            description="Add purchase items or rental equipment to continue to checkout."
            action={
              <Button to="/marketplace" variant="primary" size="md">
                <ShoppingBag className="w-4 h-4" />
                <span>Browse Marketplace</span>
              </Button>
            }
          />
        </PageContainer>
      </section>
    )
  }

  return (
    <section className="py-10 sm:py-14">
      <PageContainer className="space-y-8">
        <SectionHeading
          eyebrow="Checkout"
          title="Secure Checkout"
          description="Confirm your contact details, choose delivery or pickup, and complete the simulated payment to place your order."
        />

        {/* Step indicator */}
        <div className="flex items-center gap-2" aria-label="Checkout progress">
          {CHECKOUT_STEPS.map((step, idx) => (
            <div key={step.label} className="flex items-center gap-2 flex-1">
              <div
                className={`flex-1 flex items-center gap-2 px-3.5 py-2.5 rounded-xl border text-xs font-semibold ${
                  step.state === 'active'
                    ? 'bg-indigo-600 text-white border-transparent'
                    : step.state === 'done'
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-white text-slate-400 border-slate-200'
                }`}
              >
                {step.state === 'done' ? (
                  <CheckCircle2 className="w-4 h-4" />
                ) : (
                  <span className="w-4 h-4 rounded-full border border-current flex items-center justify-center text-[10px]">
                    {idx + 1}
                  </span>
                )}
                <span className="truncate">{step.label}</span>
              </div>
              {idx < CHECKOUT_STEPS.length - 1 && (
                <div className="w-4 h-px bg-slate-200 hidden sm:block" />
              )}
            </div>
          ))}
        </div>


        {error && (
          <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-sm text-rose-900 flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <span className="font-medium">{error}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Form column */}
          <div className="lg:col-span-7 space-y-5">
            {/* Contact details */}
            <fieldset className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs space-y-4">
              <legend className="sr-only">Contact details</legend>
              <h3 className="text-base font-bold text-slate-900">
                1. Contact Details
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  id="checkout-name"
                  label="Full Name"
                  placeholder="Your full name"
                  value={form.fullName}
                  onChange={setField('fullName')}
                  error={fieldErrors.fullName}
                />
                <Input
                  id="checkout-email"
                  type="email"
                  label="Email Address"
                  placeholder="you@example.lk"
                  value={form.email}
                  onChange={setField('email')}
                  error={fieldErrors.email}
                />
                <Input
                  id="checkout-phone"
                  type="tel"
                  label="Contact Phone"
                  placeholder="+94 77 000 0000"
                  value={form.phone}
                  onChange={setField('phone')}
                  error={fieldErrors.phone}
                />
                <Select
                  id="checkout-event-type"
                  label="Event Type (helps suppliers prepare)"
                  value={form.eventType}
                  onChange={setField('eventType')}
                  options={[
                    'General Event',
                    'Wedding / Reception',
                    'Birthday Party',
                    'University Event',
                    'Corporate Event',
                    'Engagement Reception',
                  ]}
                />
              </div>
            </fieldset>

            {/* Fulfillment */}
            <fieldset className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs space-y-4">
              <legend className="sr-only">Fulfillment method</legend>
              <h3 className="text-base font-bold text-slate-900">
                2. Delivery or Pickup
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      fulfillmentType: FULFILLMENT_TYPES.DELIVERY,
                    }))
                  }
                  aria-pressed={isDelivery}
                  className={`text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                    isDelivery
                      ? 'border-indigo-500 bg-indigo-50/70 ring-2 ring-indigo-500/20'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <span className="flex items-center gap-2 text-sm font-bold text-slate-900">
                    <Truck className="w-4 h-4 text-indigo-600" />
                    Islandwide Delivery
                  </span>
                  <span className="block text-xs text-slate-500 mt-1">
                    {totals.deliveryFee > 0
                      ? `${formatLKR(totals.deliveryFee)} flat fee · 2-4 working days`
                      : 'Free for this order'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      fulfillmentType: FULFILLMENT_TYPES.PICKUP,
                    }))
                  }
                  aria-pressed={!isDelivery}
                  className={`text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                    !isDelivery
                      ? 'border-indigo-500 bg-indigo-50/70 ring-2 ring-indigo-500/20'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <span className="flex items-center gap-2 text-sm font-bold text-slate-900">
                    <Store className="w-4 h-4 text-indigo-600" />
                    Supplier Pickup
                  </span>
                  <span className="block text-xs text-slate-500 mt-1">
                    Free · collect from each supplier's location
                  </span>
                </button>
              </div>

              {isDelivery ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                  <div className="sm:col-span-2">
                    <Input
                      id="checkout-address"
                      label="Address Line"
                      placeholder="Street address, apartment…"
                      value={form.addressLine}
                      onChange={setField('addressLine')}
                      error={fieldErrors.addressLine}
                    />
                  </div>
                  <Input
                    id="checkout-city"
                    label="City"
                    placeholder="e.g., Colombo 05"
                    value={form.city}
                    onChange={setField('city')}
                    error={fieldErrors.city}
                  />
                  <Select
                    id="checkout-district"
                    label="District"
                    value={form.district}
                    onChange={setField('district')}
                    options={SRI_LANKA_DISTRICTS}
                  />
                  <Input
                    id="checkout-postal"
                    label="Postal Code (optional)"
                    placeholder="e.g., 00500"
                    value={form.postalCode}
                    onChange={setField('postalCode')}
                  />
                </div>
              ) : (
                <p className="text-xs text-slate-500 bg-slate-50 border border-slate-200/70 rounded-xl px-3.5 py-2.5 leading-relaxed">
                  <MapPin className="w-3.5 h-3.5 text-indigo-600 inline mr-1 -mt-0.5" />
                  After the order is confirmed, each supplier will share pickup
                  instructions and opening hours for their location.
                </p>
              )}
            </fieldset>

            {/* Payment */}
            <fieldset className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs space-y-4">
              <legend className="sr-only">Payment method</legend>
              <h3 className="text-base font-bold text-slate-900">
                3. Payment Method
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <button
                  type="button"
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      paymentMethod: PAYMENT_METHODS.CARD,
                    }))
                  }
                  aria-pressed={isCard}
                  className={`p-4 rounded-xl border transition-colors cursor-pointer ${
                    isCard
                      ? 'border-indigo-500 bg-indigo-50/70 ring-2 ring-indigo-500/20'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <CreditCard className="w-4 h-4 text-indigo-600" />
                  <span className="block text-sm font-bold text-slate-900 mt-1.5">
                    Card
                  </span>
                  <span className="block text-[11px] text-slate-500">
                    Instant confirmation
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      paymentMethod: PAYMENT_METHODS.BANK_TRANSFER,
                    }))
                  }
                  aria-pressed={isBank}
                  className={`p-4 rounded-xl border transition-colors cursor-pointer ${
                    isBank
                      ? 'border-indigo-500 bg-indigo-50/70 ring-2 ring-indigo-500/20'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <Banknote className="w-4 h-4 text-indigo-600" />
                  <span className="block text-sm font-bold text-slate-900 mt-1.5">
                    Bank Transfer
                  </span>
                  <span className="block text-[11px] text-slate-500">
                    Manual verification
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      paymentMethod: PAYMENT_METHODS.CASH_ON_DELIVERY,
                    }))
                  }
                  aria-pressed={form.paymentMethod === PAYMENT_METHODS.CASH_ON_DELIVERY}
                  className={`p-4 rounded-xl border transition-colors cursor-pointer ${
                    form.paymentMethod === PAYMENT_METHODS.CASH_ON_DELIVERY
                      ? 'border-indigo-500 bg-indigo-50/70 ring-2 ring-indigo-500/20'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <Banknote className="w-4 h-4 text-indigo-600" />
                  <span className="block text-sm font-bold text-slate-900 mt-1.5">
                    Cash on {isDelivery ? 'Delivery' : 'Pickup'}
                  </span>
                  <span className="block text-[11px] text-slate-500">
                    Pay when you receive
                  </span>
                </button>
              </div>

              {isCard && (
                <div className="space-y-4 pt-1">
                  {/* Live card preview — mirrors what the customer types */}
                  <CardPreview
                    number={form.cardNumber}
                    name={form.cardName}
                    expiry={form.cardExpiry}
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <Input
                      id="checkout-card-number"
                      inputMode="numeric"
                      label="Card Number"
                      placeholder="1234 5678 9012 3456"
                      value={form.cardNumber}
                      onChange={(e) => {
                        const digits = e.target.value
                          .replace(/\D/g, '')
                          .slice(0, 16)
                        const grouped = digits.replace(
                          /(\d{4})(?=\d)/g,
                          '$1 '
                        )
                        setForm((prev) => ({
                          ...prev,
                          cardNumber: grouped,
                        }))
                      }}
                      error={fieldErrors.cardNumber}
                    />
                  </div>
                  <Input
                    id="checkout-card-name"
                    label="Name on Card"
                    placeholder="As printed on the card"
                    value={form.cardName}
                    onChange={setField('cardName')}
                    error={fieldErrors.cardName}
                  />
                  <div className="grid grid-cols-2 gap-4">
                    <Input
                      id="checkout-card-expiry"
                      label="Expiry (MM/YY)"
                      placeholder="08/27"
                      value={form.cardExpiry}
                      onChange={(e) => {
                        let v = e.target.value.replace(/[^\d]/g, '').slice(0, 4)
                        if (v.length > 2) v = `${v.slice(0, 2)}/${v.slice(2)}`
                        setForm((prev) => ({ ...prev, cardExpiry: v }))
                      }}
                      error={fieldErrors.cardExpiry}
                    />
                    <Input
                      id="checkout-card-cvv"
                      type="password"
                      label="CVV"
                      placeholder="123"
                      value={form.cardCvv}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          cardCvv: e.target.value.replace(/\D/g, '').slice(0, 4),
                        }))
                      }
                      error={fieldErrors.cardCvv}
                    />
                  </div>
                  </div>
                </div>
              )}

              {isBank && (
                <div className="text-xs text-slate-600 bg-slate-50 border border-slate-200/70 rounded-xl px-3.5 py-3 space-y-1 leading-relaxed">
                  <p className="font-bold text-slate-800">
                    EventLoop Bank Transfer Details (Simulated)
                  </p>
                  <p>Bank of Ceylon · Account Name: EventLoop (Pvt) Ltd</p>
                  <p>Account No: 0072564891 · Branch: Colombo 03</p>
                  <p>
                    Use your <strong>Order ID</strong> as the payment reference.
                    Orders ship once the transfer is verified.
                  </p>
                </div>
              )}

              <Textarea
                id="checkout-notes"
                label="Order Notes (optional)"
                placeholder="Setup instructions, preferred delivery time, gate access…"
                value={form.notes}
                onChange={setField('notes')}
                rows={3}
              />
            </fieldset>
          </div>

          {/* Summary column — items first, totals + CTA last, so nothing can
              ever slide behind a pinned element while scrolling. */}
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-slate-800">In this order</p>
                <Badge variant="slate" size="sm">
                  {cart.items.length} item{cart.items.length !== 1 ? 's' : ''}
                </Badge>
              </div>
              <ul className="space-y-2.5">
                {cart.items.map((item) => (
                  <li
                    key={item.lineId}
                    className="flex items-center gap-2.5"
                  >
                    <span className="w-10 h-10 rounded-lg overflow-hidden border border-slate-200/70 bg-slate-100 shrink-0">
                      <img
                        src={item.image}
                        alt=""
                        loading="lazy"
                        className="w-full h-full object-cover object-center"
                      />
                    </span>
                    <span className="flex-1 min-w-0">
                      <span className="block text-[11px] font-semibold text-slate-800 truncate">
                        {item.productName}
                      </span>
                      <span className="block text-[10px] text-slate-400">
                        {item.mode === 'rental' ? (
                          <>Rental · {item.days} day{item.days > 1 ? 's' : ''} · ×{item.quantity}</>
                        ) : (
                          <>Purchase · ×{item.quantity}</>
                        )}
                      </span>
                    </span>
                    <span className="shrink-0 text-[11px] font-bold text-slate-800">
                      {formatLKR(item.lineTotal)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Checkout reassurance strip */}
            <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs grid grid-cols-3 gap-3 text-center">
              <div className="space-y-1">
                <Lock className="w-4 h-4 text-indigo-600 mx-auto" />
                <p className="text-[10px] font-bold text-slate-700 leading-tight">
                  Validated
                </p>
                <p className="text-[9px] text-slate-400 leading-tight">
                  Every field checked
                </p>
              </div>
              <div className="space-y-1">
                <ShieldCheck className="w-4 h-4 text-indigo-600 mx-auto" />
                <p className="text-[10px] font-bold text-slate-700 leading-tight">
                  Deposits held
                </p>
                <p className="text-[9px] text-slate-400 leading-tight">
                  Refunded on return
                </p>
              </div>
              <div className="space-y-1">
                <Truck className="w-4 h-4 text-indigo-600 mx-auto" />
                <p className="text-[10px] font-bold text-slate-700 leading-tight">
                  Tracked
                </p>
                <p className="text-[9px] text-slate-400 leading-tight">
                  Status in your orders
                </p>
              </div>
            </div>

            <CartSummaryCard
              totals={totals}
              feeNote={
                isDelivery
                  ? totals.deliveryFee > 0
                    ? 'Standard islandwide delivery fee applied.'
                    : 'Free delivery — your items subtotal qualifies.'
                  : 'No delivery fee for supplier pickup.'
              }
            >
              <Button
                variant="primary"
                size="lg"
                className="w-full"
                disabled={processing}
                onClick={handlePlaceOrder}
              >
                {processing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Processing Payment…</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-4 h-4" />
                    <span>Place Order — {formatLKR(totals.orderTotal)}</span>
                  </>
                )}
              </Button>

              <div className="flex items-start gap-2 text-[11px] text-slate-500 leading-relaxed bg-slate-50 border border-slate-200/70 rounded-xl px-3 py-2.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  Simulated secure checkout. Rental items in this order
                  automatically submit availability-checked rental requests to
                  suppliers for approval.
                </span>
              </div>
            </CartSummaryCard>
          </div>
        </div>
      </PageContainer>
    </section>
  )
}

export default CheckoutPage
