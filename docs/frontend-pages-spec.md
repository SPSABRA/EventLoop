# EventLoop — Frontend Pages Module Specification (M03)

## Overview
This document specifies the frontend interfaces implemented by **M03 (Frontend Developer — DMDD Disanayaka)** on top of the shared foundation: the shopping cart, checkout & order confirmation, customer account & order history, the supplier dashboard, and the administrator dashboard — plus the routing, shared-component, and data-layer changes that connect them.

All new pages reuse the shared `MainLayout`, `Navbar`, `Footer`, `Button`, `Input`, `Select`, `Badge`, `PageContainer`, and `SectionHeading` components and follow the existing purple/indigo EventLoop visual identity. Persistence follows M05's pattern: a service module over `localStorage` + mock data, structured to swap to `apiClient` REST calls when the backend lands.

> **Round 2 (visual & detail enhancement pass)** — added reusable **pure CSS/SVG visual components** (no new dependencies): `ui/ProgressBar`, `ui/MiniBarChart`, `ui/DonutStat`, `ui/StarRating`, `ui/TrendBadge`, plus a `checkout/CardPreview` live card visual. All of them use the existing EventLoop tokens (white `rounded-2xl` cards, `slate-200/90` borders, `shadow-2xs`, indigo→violet gradients) so the M01 visual identity is unchanged. See §2.8 for the full list.

---

## 1. Routes Added / Changed (`src/App.jsx`)

| Route | Page | Status |
| --- | --- | --- |
| `/cart` | `pages/CartPage.jsx` | New — shopping cart |
| `/checkout` | `pages/CheckoutPage.jsx` | New — checkout & simulated payment |
| `/order-confirmation` | `pages/OrderConfirmationPage.jsx` | New — reads `?order=<orderId>` |
| `/account` | `pages/AccountPage.jsx` | New — customer account overview |
| `/orders` | `pages/OrdersPage.jsx` | New — customer order history |
| `/suppliers` | `pages/SupplierDashboardPage.jsx` | **Changed** — replaced the `PlannedRoutePage` placeholder with the real supplier dashboard |
| `/admin` | `pages/AdminDashboardPage.jsx` | New — administrator dashboard |

> **Merge note for M01:** M06's `feature-event-bundle-builder-alfan` branch also edits `src/App.jsx` (it swaps the `/bundle-builder` placeholder for `BundleBuilderPage`). The two changes touch different lines of the same file — resolve by keeping both route blocks.

### Changes to shared files (for PR review)
- `components/Navbar.jsx` — added a cart icon link with a live item-count badge (kept in sync via the `eventloop:cart-changed` DOM event; no global state provider introduced). Mobile drawer gained Cart and My Account buttons.
- `components/Footer.jsx` — "Account & Access" column gained My Account, Order History, and Admin Dashboard links; the old `/rentals?view=approvals` link now points to the supplier dashboard (the approvals desk moved there).
- `pages/RentalsPage.jsx` — **removed the "Supplier Approval Desk" tab** and mounted it inside the supplier dashboard instead, exactly as `docs/rental-module-spec.md` prescribed ("it should be mounted inside the protected /suppliers dashboard and removed from the customer /rentals page"). A small notice on `/rentals` links suppliers to the new location. All other M05 functionality (booking + status tracking tabs) is untouched.

---

## 2. Pages & Features

### 2.1 Shopping Cart (`/cart`)
- Mixed cart of **purchase** and **rental** lines. Rental lines show the date window, day count, daily rate, and refundable deposit, and support **inline date editing** (availability re-validated through M05's `checkRentalAvailability`).
- Quantity steppers bounded by stock (purchase) / availability (rental).
- Summary card: items subtotal, refundable deposits, estimated delivery fee, free-delivery threshold hint (LKR 100,000+), order total. The summary column is **sticky** (`lg:sticky lg:top-24`) so totals + the checkout CTA stay visible while scrolling long item lists.
- **Free-delivery progress panel** (`ProgressBar`): emerald "unlocked" state at 100% or an indigo progress bar with "add LKR X more" hint below the threshold.
- **Trust strip**: four icon cards (Secure Checkout / Refundable Deposits / Verified Suppliers / Event-Day Support).
- **"Complete Your Event Setup" suggestions**: up to three active listings not already in the cart, rendered as image cards with one-click **Add** buttons (purchase-preferred so a click always succeeds; falls back to rental mode).
- No demo seeding ships with the cart — it starts empty and is populated by M04's "Add to Cart" actions; Clear Cart empties it.

### 2.2 Checkout (`/checkout`)
- 3-step indicator (Cart → Details & Payment → Confirmation).
- Contact details (prefilled from the current customer profile when a session exists), Delivery vs Pickup selection, payment method cards (Card / Bank Transfer / Cash on Delivery) with **simulated** card validation (16-digit number, MM/YY expiry, CVV).
- **Live card preview** (`checkout/CardPreview`): an on-brand indigo→violet card visual that mirrors the typed number (masked `••••` placeholders), holder name, and expiry in real time. Purely decorative — `aria-hidden`.
- Delivery fee: flat LKR 2,500, free when the items subtotal ≥ LKR 100,000; pickup is free.
- The summary rail stacks: **"In this order" card with item thumbnails** (image, mode, day-count, quantity, line total) → **3-icon reassurance strip** (Validated / Deposits held / Tracked) → Order Summary with the Place Order button. The sticky summary was moved to the cart page only so nothing can slide behind a pinned element here.
- **Rental lines are re-validated against live rental requests before payment**, then each rental line creates a real `Pending` rental request via M05's `submitRentalRequest` (overlap-protected), and the order stores the returned rental request ids. Listings that are not yet in M05's rental catalogue reserve their dates with the order and are annotated in the timeline (until M04's catalogue unifies the product list).
- On success: cart cleared, order persisted, redirect to `/order-confirmation?order=<id>`.
- Runtime-placed orders continue the seed id scheme (`ORD-2026-1007`, `1008`, …) via `nextOrderId()`.

### 2.3 Order Confirmation (`/order-confirmation?order=<id>`)
- Success hero with order meta (id, date, payment, total), itemized breakdown incl. deposits, delivery/pickup details, order progress stepper + activity timeline, rental-request heads-up with a link to `/rentals`, and print / order-history / continue-browsing actions.
- **"What happens next" step cards** — three visual cards (Confirmed → Packed/Ready → Delivered/Collect) that adapt their copy to the fulfillment type.
- **Supplier fulfilment chips** — items grouped per supplier with initials avatars, item counts, and per-supplier subtotals.
- **Bundle Builder CTA banner** — on-brand gradient banner linking to `/bundle-builder` (M06) for the customer's next event.
- The placed-order timeline now writes a **single** `Confirmed` entry with a combined note (payment + rental request ids + reserved dates) instead of repeating the status label per event.

### 2.4 Customer Account (`/account`)
- Profile card with editable details (saved as a local profile overlay), membership info, quick stats (active orders, active rentals, lifetime order value **with a month-over-month trend pill** computed from real order data).
- **"My Event Spending" bar chart** (`MiniBarChart`) — six-month spending series with compact value labels and hover tooltips.
- **"Order Status Breakdown" donut** (`DonutStat`) — Delivered / Active / Cancelled distribution with the total in the centre.
- "My Rental Requests" card — the customer's requests read from M05's rental store, reusing `RequestStatusBadge`.
- Recent orders (last 3) with expandable details and actions.
- Shows a signed-out empty state until M09 authentication provides a session.

### 2.5 Order History (`/orders`)
- **Stats strip**: total orders, active, delivered, and lifetime value (`StatCard`s).
- **Visual status filter pills** with live counts per status (All / Confirmed / Processing / Shipped / Delivered / Cancelled) + free-text search (order id, product, supplier).
- Expandable order cards: items (with rental windows & linked rental request ids), totals, delivery info, progress timeline, and actions: **Cancel** (only while Confirmed/Processing, with reason), **Reorder** (re-adds items, shifting past rental windows to next week), **Print**.

### 2.6 Supplier Dashboard (`/suppliers`)
Tabs (same tab pattern as `/rentals`):
1. **Overview** — active listings, pending rental approvals, orders to process, sales revenue (**with a month-over-month trend pill**); **"Monthly Revenue" bar chart** (`MiniBarChart`, supplier-attributed order value per month); **"Stock Alerts" card** (`ProgressBar` rows for purchase stock ≤ 2 / rental fleet ≤ 1 + an inventory summary footer with a Manage Inventory shortcut); latest orders; rental pipeline counts. The supplier header shows a **star rating with review count** (`StarRating`), reply-time, and fulfilment-rate chips.
2. **Inventory & Listings** — searchable inventory table (mode badges, purchase price / daily rate, stock with low-stock warnings, Active/Paused status) plus an add/edit listing form (name, category, condition, mode, pricing, stock). Temporary local persistence until M04 catalogue + M07 endpoints.
3. **Customer Orders** — orders containing this supplier's items with per-supplier subtotal and deposit totals; **forward-only fulfillment actions** (Confirm → Processing → Shipped → Delivered) that append to the customer-visible timeline; supplier cancellation with reason.
4. **Rental Approvals** — **M05's `SupplierRentalManager`, relocated here per the rental module spec** (filtered to the signed-in supplier). Approve/reject with overlap protection, collection/return lifecycle, deposit refunds.
5. **Profile** — editable business contact details.

### 2.7 Administrator Dashboard (`/admin`)
Tabs (active tab uses the same indigo-600 treatment as the supplier dashboard):
1. **Overview** — platform stats (customers, suppliers, active listings, orders **with a month-over-month trend pill**, rental requests, gross sales excluding deposits, deposits held); **"Platform Revenue" bar chart** (`MiniBarChart`, six-month gross sales); **"Orders by Status" donut** (`DonutStat`); latest orders; **"Top Suppliers" leaderboard** (rank badges with a crown for #1, initials avatars, revenue bars, `StarRating` per supplier); **listings-by-category bar chart** in a two-column layout.
2. **Users** — searchable/filterable user list across roles; suspend / re-activate accounts (admin accounts excluded).
3. **Suppliers** — verification queue (verify pending suppliers), listing counts, **star ratings with review counts**, suspend / re-activate.
4. **Orders** — all platform orders with status filter, search, expandable item breakdown, and an emergency force-cancel.
5. **Rentals** — read-only oversight table of every rental request (reusing M05's badges) with totals of held deposits and a link to `/rentals`.

### 2.8 Shared visual components added in round 2
| Component | File | Purpose |
| --- | --- | --- |
| `ProgressBar` | `components/ui/ProgressBar.jsx` | Labelled progress bar (free-delivery threshold, stock levels) with tone variants. |
| `MiniBarChart` | `components/ui/MiniBarChart.jsx` | Dependency-free monthly bar chart with compact value labels, hover tooltips, 88% headroom, and a highlighted current month. |
| `DonutStat` | `components/ui/DonutStat.jsx` | CSS `conic-gradient` donut with a centre headline and legend (order status distributions). |
| `StarRating` | `components/ui/StarRating.jsx` | Read-only star rating (half-star rounding) with review count. |
| `TrendBadge` | `components/ui/TrendBadge.jsx` | Up/down/flat KPI trend pill. |
| `CardPreview` | `components/checkout/CardPreview.jsx` | Live-updating card visual on the checkout payment step. |
| `StatCard` (extended) | `components/ui/StatCard.jsx` | Backwards-compatible optional `trend` / `subSlot` props. |

Supporting data/util changes: `buildMonthlySeries()` and `countOrdersByStatus()` in `utils/orderUtils.js`; six additional historical seed orders (one per trailing month) so the charts show a realistic series; supplier profiles gained `reviewCount`, `responseTime`, and `fulfillRate`.

---

## 3. Data Model (for M08 alignment)

### Order fields
- `id` (`ORD-YYYY-XXXX`), `customerId`, `customerName/Email/Phone`
- `eventType`, `notes`
- `fulfillmentType`: `Delivery` | `Pickup`; `deliveryAddress { addressLine, city, district, postalCode }` or `pickupNote`
- `paymentMethod`: `Card Payment` | `Bank Transfer` | `Cash on Delivery`
- `paymentStatus`: `Paid` | `Pay on Delivery` | `Pay on Pickup`
- `items[]`: purchase lines (`unitPrice`, `quantity`, `lineTotal`) or rental lines (`dailyRate`, `depositPerUnit`, `startDate`, `endDate`, `days`, `rentalSubtotal`, `depositAmount`, `lineTotal`, `rentalRequestId` → M05 rental)
- `itemsSubtotal`, `depositTotal`, `deliveryFee`, `orderTotal` (always recomputed by `finalizeOrderTotals`)
- `orderStatus`: `Confirmed` → `Processing` → `Shipped` → `Delivered`, or `Cancelled`
- `timeline[]`: `{ status, date, note }` (every action appends here)
- `placedAt`, `estimatedDelivery`, `cancelReason`

### Cart line fields
- `lineId` (`<productId>:<mode>:<startDate|na>:<endDate|na>`), `mode`: `purchase` | `rental`, product snapshot fields, `quantity`, `lineTotal`, `depositAmount`, `stock`

---

## 4. Service Layer & localStorage Keys

> **No demo data ships in the client.** Every store below starts empty; the client contains no mock records, demo notices, or demo switchers. Data arrives through the connector functions (today: the `replace*()` writers; later: `apiClient` REST calls).

| Service | Key | Purpose |
| --- | --- | --- |
| `services/cartService.js` | `eventloop_cart_v1` | Cart CRUD + availability validation. Fires `eventloop:cart-changed` (Navbar badge). **M04: call `addToCart({ productId, mode, quantity, startDate, endDate })` from product cards/details.** |
| `services/orderService.js` | `eventloop_orders_v1` | Place order (creates linked M05 rental requests), history, supplier fulfillment, cancellations, reorder. `replaceOrders()` is the connector `GET /api/orders` will write through. |
| `services/accountService.js` | `eventloop_current_customer_v1`, `eventloop_current_supplier_v1`, `eventloop_profile_overrides_v1`, `eventloop_platform_accounts_v1` | Current-identity resolution + editable profile overlays + the platform account store. Identities resolve to `null` until M09 sessions land (pages show signed-out empty states). Fires `eventloop:identity-changed`. |
| `services/supplierService.js` | `eventloop_supplier_inventory_v1`, `eventloop_supplier_profiles_v1` | Supplier directory + inventory (add/edit/pause/delete listings). Exports the `SUPPLIER_STATUSES` enum. `replaceSupplierProfiles()` / `replaceInventory()` are the connectors for `GET /api/suppliers` / `GET /api/products`. |
| `services/adminService.js` | `eventloop_user_status_v1`, `eventloop_supplier_status_v1` | User suspension + supplier verification state. |
| `utils/orderUtils.js` | — | Status enums, totals math (`calculateCartTotals`, `finalizeOrderTotals`), date/initials helpers. |

`data/` now only contains the shared foundation catalogue (`marketplaceData.js`, M01) and M05's rental seeds (`rentalMockData.js`). The former `orderMockData.js` / `supplierMockData.js` were removed together with every demo artefact.

---

## 5. Expected Backend Endpoints (for M07)

- `GET/POST /api/cart/items`, `PATCH/DELETE /api/cart/items/:lineId`
- `POST /api/orders` (checkout + simulated payment; creates rental requests server-side)
- `GET /api/orders` (scoped by role: customer / supplier / admin)
- `PATCH /api/orders/:id/status` (supplier fulfillment advance)
- `PATCH /api/orders/:id/cancel`
- `GET /api/users`, `PATCH /api/users/:id/status` (admin)
- `PATCH /api/suppliers/:id/verification` (admin)
- `GET/POST/PATCH /api/products` (supplier listings; replaces the local inventory store)

All service functions return `{ ok, data | error }` like M05's rental service, so swapping to `apiClient` calls is mechanical.

---

## 6. Status When Auth Lands (M09)

- Replace `getCurrentCustomer()` / `getCurrentSupplier()` with the authenticated session user (the helpers already resolve to `null` without a session).
- Wrap `/account`, `/orders` (Customer), `/suppliers` (Supplier), and `/admin` (Administrator) in a role-protected route. Every dashboard already reads a single "current identity" object, so this is a wrapper change only.

---

## 7. QA Notes for M10

Ready-to-run test scenarios:
1. Add items to the cart (M04 catalogue) → edit a rental line's dates to a conflicting window (e.g., the JBL system, T+3..T+5) → expect an availability error.
2. Checkout with invalid card details → inline field errors; correct them and place the order → confirmation totals must equal the checkout totals.
3. Place an order containing a rental → a new `Pending` request appears in `/rentals` and in the supplier's Rental Approvals tab → approve it → the customer's `/orders` timeline shows the linked request id.
4. Cancel an order while `Confirmed` → allowed; after `Delivered` → blocked.
5. Supplier: advance an order Confirm → Processing → Shipped → Delivered; each step appends a timeline entry visible to the customer.
6. Admin: suspend a user, verify a pending supplier, force-cancel an order.
7. With the backend connected, repeat runs start from whatever `GET /api/*` returns — no local seed state exists.
8. Known edge case: if checkout fails *after* a rental request was created (e.g., availability changed mid-flow), the already-created request remains — the real backend should wrap checkout in a transaction.
