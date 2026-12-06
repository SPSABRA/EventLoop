# TC-03: Cart and Checkout Workflows

**Module:** M03 Cart, Checkout & Orders  
**Routes:** `/cart`, `/checkout`, `/order-confirmation`, `/orders`, `/account`  
**Persistence:** Client `localStorage` (`eventloop_cart_v1`, `eventloop_orders_v1`) integrated with M05 rental validation.

---

### TC-03-01: Add Purchase Item to Cart & Quantity Controls
- **Preconditions:** Cart is empty (`Clear Cart` if needed).
- **Steps:**
  1. Add a purchase product to cart (from `/products/:productId` or `/cart` "Complete Your Event Setup" suggestions).
  2. Navigate to `/cart`.
  3. Increment quantity up to available stock and attempt to exceed stock.
  4. Decrement quantity and verify subtotal, delivery fee (`LKR 2,500` when items subtotal `< LKR 100,000`), and Navbar badge count update.
- **Expected Result:** Cart badge and totals recalculate accurately; exceeding stock is blocked with an error message.

### TC-03-02: Mixed Cart (Purchase + Rental) & Inline Rental Date Editing
- **Preconditions:** Cart has a purchase item and a rental item (or add rental item via suggestion/rental flow).
- **Steps:**
  1. On `/cart`, edit the rental line's `startDate` and `endDate` to a valid future window.
  2. Attempt to set `endDate < startDate` or a past date.
  3. Verify day count, rental subtotal, and refundable deposit total update for valid dates.
- **Expected Result:** Valid date edits recalculate day count and rental/deposit totals; invalid dates show an inline error and prevent invalid state.

### TC-03-03: Free Delivery Progress Bar & Threshold (`LKR 100,000+`)
- **Preconditions:** On `/cart` with items subtotal `< LKR 100,000`.
- **Steps:**
  1. Verify delivery fee shows `LKR 2,500` and progress bar shows remaining amount needed.
  2. Increase quantity or add items so items subtotal reaches `>= LKR 100,000`.
- **Expected Result:** Delivery fee drops to `LKR 0` (Free) and progress bar shows unlocked state.

### TC-03-04: Remove Item & Clear Cart
- **Preconditions:** Cart has 2+ items.
- **Steps:**
  1. Remove a single item from `/cart`.
  2. Click `Clear Cart`.
- **Expected Result:** Single removal updates totals and badge; Clear Cart empties the cart and renders the empty-cart state.

### TC-03-05: Checkout Validation (Invalid Inputs & Missing Required Fields)
- **Preconditions:** Signed in as Customer with at least 1 item in `/cart`. Navigate to `/checkout`.
- **Steps:**
  1. Keep `Delivery` selected and `Card Payment` selected.
  2. Clear required contact/address fields (`fullName`, `email`, `phone`, `addressLine`, `city`) and enter invalid card number (`1234`), invalid expiry (`13/20`), and invalid CVV (`12`).
  3. Click `Place Order`.
- **Expected Result:** Order is NOT placed. Field-level validation errors appear for every invalid/missing field.

### TC-03-06: Successful Checkout (Card / Bank Transfer / COD & Pickup vs Delivery)
- **Preconditions:** Signed in as Customer (`nimali@example.com`), cart contains at least 1 purchase item and 1 rental item.
- **Steps:**
  1. On `/checkout`, verify customer details prefill.
  2. Toggle between `Delivery` and `Pickup` and verify delivery fee updates (`LKR 0` on Pickup).
  3. Select `Card Payment`, enter valid 16-digit card number, cardholder name, `MM/YY` expiry (`12/28`), and 3-digit CVV (`123`). Verify live `CardPreview` updates.
  4. Click `Place Order`.
- **Expected Result:** Redirects to `/order-confirmation?order=<id>`, displays order summary, supplier chips, and rental heads-up; cart is cleared; order appears in `/orders` and `/account`; linked `Pending` rental request appears in `/rentals`.

### TC-03-07: Customer Order History & Cancellation
- **Preconditions:** Signed in as Customer with a `Confirmed` order on `/orders`.
- **Steps:**
  1. Filter orders by status pills and search by order ID/product.
  2. Expand an order card and inspect timeline and line items.
  3. Click `Cancel` on a `Confirmed` order, enter a reason, and confirm.
  4. Click `Reorder` on a past order.
- **Expected Result:** Filters/search narrow displayed orders; cancellation updates status to `Cancelled` and appends timeline entry; `Reorder` populates cart items.
