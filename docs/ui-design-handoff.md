# EventLoop UI/UX design handoff

Open [the responsive visual reference](ui-reference.html) in a browser. Its eight screens are high fidelity **design examples**, not connected application routes. Resize the window to 1280 px, 768 px and 390 px to review desktop, tablet and mobile. All names, figures and dates in the reference are illustrative sample content. The existing homepage is outside this scope.

## Existing design system reviewed

Source of truth: `client/src/index.css`, `client/src/components/Navbar.jsx`, `client/src/components/ProductCard.jsx`, `client/src/components/ui/`, and the existing page and rental components. Keep the current system font stack, `slate-50` page background, white cards, `slate-200` borders, `slate-900` headings, and indigo primary actions. Existing theme values are primary `#4f46e5`, hover `#4338ca`, violet accent `#7c3aed`, background `#f8fafc`, border `#e2e8f0`, primary text `#0f172a` and secondary text `#475569`.

Use `PageContainer` (maximum `7xl`, 16/24/32 px side padding), `SectionHeading`, `Button` (primary, secondary, subtle and outlineIndigo), `Badge`, `Input`, `Select`, `StatCard`, `EmptyState`, and the existing product, rental, order, supplier and admin panels. Keep the global `Navbar` and `Footer`. Public pages use the global navigation; role dashboards use their local section navigation beneath it. Rounded cards are about 16 px, buttons and controls about 12 px, and content sections have about 24 px of separation. Images need descriptive alt text; icon-only controls need accessible names. Never communicate status by color alone.

## Responsive rules shared by all modules

| Width | Layout and navigation | Content behavior |
| --- | --- | --- |
| Desktop, 1024 px and above | Global header plus full page width; dashboard local navigation at left. | 3 catalogue cards, 4 statistic cards, side-by-side forms and sticky summaries when useful. |
| Tablet, 768–1023 px | Global header uses its existing compact menu. Dashboard navigation becomes a horizontal scrollable tab strip. | 2 catalogue cards, 2 statistic cards; detail gallery and booking summary may share two columns if they fit. |
| Mobile, below 768 px | Existing mobile header menu; local tabs scroll horizontally with visible focus. | Single column, full-width primary actions, filters above results, summary below form, table containers scroll within their cards. No page-level horizontal overflow. |

At 390 px, use at least 16 px horizontal gutters and touch targets of at least 40 px. Preserve meaningful heading order, visible focus rings, labelled fields, error text near the field, polite success announcements and a logical keyboard order. Show loading, empty, error, unavailable and disabled states using the existing `EmptyState` and `Badge` patterns.

## 1. Product catalogue · `/marketplace`, `/categories`

**Desktop wireframe:** global header → indigo marketplace hero/search → heading/results count → 250 px filter rail | sort and 3-column product grid → footer. **Tablet:** filter rail | 2-column grid. **Mobile:** hero search → filter controls → sort and count → 1-column cards.

The reference screen shows an audio system, chair batch and floral arch with product imagery, category, supplier, location, mode, LKR price and explicit availability. Keep `ProductCard` as the listing unit. Search submits query state; category, purchase/rental mode, condition, availability and price filters narrow results; sort supports newest, price, rating and name. Show a clear-filters action and an empty result with reset. A card opens `/products/:productId`; purchase and rental actions must reflect actual product modes. Existing code already implements most of this; availability should come from stock or date availability, rather than a static label where live data exists.

## 2. Product details · `/products/:productId`

**Desktop wireframe:** breadcrumb and title → image gallery | price/availability/action card → description and specifications → related products. **Tablet:** two balanced columns then related grid. **Mobile:** breadcrumb → image → horizontally scrollable thumbnails → price/action → details → related cards.

Use a large image with selectable thumbnails, product name, supplier, description, condition, included equipment/specifications, quantity, stock/date availability and LKR price with billing unit. Purchase uses cart; rental opens `/rentals` with the selected product. Related products link to other detail pages. Unavailable items disable the primary action and explain why. The current details page has a product image and purchase/rental actions; a true image gallery and related-products query are handoff items where data is available.

## 3. Rental booking · `/rentals` booking view

**Desktop wireframe:** heading and view tabs → product/date/customer form | booking summary. **Tablet:** product card and form in two columns when space permits, summary beneath. **Mobile:** product → date fields → quantity → customer details → quote → submit.

Use `RentalBookingSection`, `Input`, `Select`, `Button` and `Badge`. Selection displays a product photo, supplier, daily rate and stock. Date controls validate start ≤ end and reject unavailable periods. Quantity cannot exceed available stock. Quote updates from days × daily rate × quantity, with the refundable deposit called out separately and a labelled total. Customer name and phone are required. Submission displays a request ID and pending-approval state, with a link to status. A submitted request is not presented as supplier approved.

## 4. Rental status · `/rentals` status view

**Desktop wireframe:** heading and new-rental action → status filter → stacked request cards with lifecycle timeline. **Tablet:** cards span width, filter aligned to header. **Mobile:** filter and actions stack; timeline remains readable and horizontally scrolls inside its card if needed.

Use `RentalStatusTracker` and existing request, lifecycle and deposit badges. Display **Pending, Approved, Rejected, Active and Completed** as user-facing states. Underlying request approval and collection lifecycle remain separate in the data model; show a derived Active label only after collection, and Completed after return/closeout. Each card includes request ID, equipment, supplier, dates, return deadline, deposit and expandable details. Cancellation appears only when allowed, asks for confirmation and reports the outcome. Rejected and completed requests remain in history. Empty filters offer a reset.

## 5. Event bundle builder · `/bundle-builder`

**Desktop wireframe:** event criteria → category tabs and 2-column item cards | selected-items summary. **Tablet:** 2-column item grid, summary beneath. **Mobile:** criteria → one item per row → summary → full-width checkout and save-draft actions.

Use existing `BundleConfigForm`, `BundleItemCard`, `BundleCostSummary`, `BundleRecommendations` and `BundleEmptyState`. Products and services show category, supplier, billing unit, price and availability. Adding/removing items updates line items, subtotal, applicable discount and grand total immediately. Show why a discount applies; never display it when criteria are unmet. Preserve a visible empty state and disabled checkout until the bundle is valid. Save draft restores selections; checkout passes the same totals and items into the order flow.

## 6. Customer dashboard · `/account`

**Desktop wireframe:** account heading → local sidebar | four overview cards, upcoming activity, profile/notifications and payment history. **Tablet:** horizontal local navigation; stats 2 × 2. **Mobile:** horizontal tabs → single-column stats and content cards.

Navigation: Overview, My bookings, Rentals, Bundles, Payments, Notifications and Settings. Use `StatCard`, `OrderCard`, `RequestStatusBadge`, `Badge`, `Input` and `EmptyState`. Overview links to active orders and rentals; history includes completed/cancelled records. Bundle drafts open the builder. Payment rows show amount, date, order and status. Profile editing reuses the current account form; notifications include a readable timestamp and destination. The current `/account` page already provides overview, profile, orders and rentals; dedicated bundle, payment and notification sections require product/data integration.

## 7. Supplier dashboard · `/suppliers`

**Desktop wireframe:** supplier heading/add-product action → local sidebar | KPIs, requests and stock alerts, listing table. **Tablet:** local tabs, 2 × 2 KPIs and two content columns. **Mobile:** scrollable tabs, single-column KPIs/cards, listing table scrolls within a card.

Navigation: Overview, Inventory & Listings, Customer Orders, Rental Approvals, Sales & Earnings, Profile. Reuse `SupplierInventoryPanel`, `SupplierOrdersPanel`, `SupplierRentalManager`, `StatCard` and existing forms. Listing management supports add, edit, stock/availability updates and disable/delete with confirmation. Requests show customer, dates, quantity, conflict/stock context and explicit approve/reject feedback. Earnings distinguish gross sales from deposits. Existing supplier page has inventory, orders, rentals and profile; expose earnings as a clear destination and connect add/edit flows to the listing service.

## 8. Admin dashboard · `/admin`

**Desktop wireframe:** admin heading → local sidebar | platform KPIs, category/report charts, alerts and management table. **Tablet:** local tabs, 2 × 2 KPIs, stacked chart and queue. **Mobile:** scrollable tabs, one statistic per row, contained table scroll and full-width actions.

Navigation: Overview, Customers, Suppliers, Products, Rentals, Bookings, Bundles, Reports, Notifications. Reuse `AdminUsersPanel`, `AdminSuppliersPanel`, `AdminOrdersPanel`, `AdminRentalsPanel`, `StatCard`, `MiniBarChart` and `Badge`. Each management view needs search/filter, status, detail inspection and a confirmation for consequential changes. Reports show a date range, metric definitions and empty-data feedback. Alerts link to the record needing attention. Current admin tabs cover overview, users, suppliers, orders and rentals; product, bundle, report and notification panels are design handoff items that need data and permission wiring.

## Developer acceptance checklist

- Each route or tab has a matching screen in the visual reference and follows the responsive arrangement above.
- Primary actions lead to an existing flow or have a clear disabled state; totals and statuses come from application data.
- Forms validate required fields and explain errors; success states identify the resulting request/order.
- Product images retain aspect ratio and alt text; status labels remain readable without color.
- At 390, 768 and 1280 px, content is readable, cards do not clip, and page-level horizontal overflow is absent.
- Authenticated dashboards keep the existing role protections in `App.jsx`.

This handoff documents the target UI. The HTML reference intentionally uses illustrative content and does not modify application behavior or the homepage.
