# TC-06: Supplier and Admin Permissions

**Modules:** M03 Dashboards + M09 Role-Based Access Control  
**Routes:** `/account`, `/orders`, `/suppliers`, `/admin`, `/profile`  
**Backend:** `requireAuth`, `requireRole`, `requireVerifiedSupplier`, `/api/users`, `/api/suppliers`

---

### TC-06-01: Unauthenticated Access to Protected Routes
- **Preconditions:** Signed out (clear session).
- **Steps:**
  1. Navigate directly to `/account`, `/orders`, `/suppliers`, `/admin`, and `/profile`.
- **Expected Result:** Every route redirects to `/login` with a notice (`Please sign in to access this page.`) and preserves the intended destination path.

### TC-06-02: Cross-Role Route Restriction (403 Access Denied Screen)
- **Preconditions:** Sign in as Customer (`nimali@example.com`).
- **Steps:**
  1. Navigate to `/suppliers` and `/admin`.
  2. Sign out, sign in as Supplier (`apex@example.com`), and navigate to `/account`, `/orders`, and `/admin`.
  3. Sign out, sign in as Admin (`admin@eventloop.lk`), and navigate to `/account`, `/orders`, and `/suppliers`.
- **Expected Result:** Users accessing a route outside their `allowedRoles` see the `403 · Role Access Restricted` screen with a `Go to My Dashboard` button.

### TC-06-03: Supplier Dashboard Tabs & Operations
- **Preconditions:** Signed in as Verified Supplier (`apex@example.com`) on `/suppliers`.
- **Steps:**
  1. Verify `Overview` stats, charts, stock alerts, and star rating render.
  2. Open `Inventory & Listings`, add a new listing (and test blank/invalid price or stock), edit an existing listing, and toggle Active/Paused.
  3. Open `Customer Orders`, advance an order status (`Confirmed` -> `Processing` -> `Shipped` -> `Delivered`), and test cancelling an eligible order with a reason.
  4. Open `Rental Approvals` and verify supplier-scoped rental requests display.
  5. Open `Profile` and update business contact details.
- **Expected Result:** All 5 supplier tabs function without console errors; invalid listing inputs are blocked; order status progresses forward-only with timeline entries.

### TC-06-04: Pending Review Supplier vs Verified Supplier
- **Preconditions:** Register a new supplier on `/register?role=supplier`.
- **Steps:**
  1. Inspect `/suppliers` as the newly registered `Pending Review` supplier.
  2. Verify the `Pending Review` notice/badge appears.
  3. Sign in as Admin (`admin@eventloop.lk`), go to `/admin` -> `Suppliers`, and verify the new supplier (`Verified`).
  4. Sign back in as the supplier and confirm status updates to `Verified`.
- **Expected Result:** Admin verification updates supplier status in MongoDB (`PATCH /api/suppliers/:id/verification`) and reflects on the supplier's next load/sign-in.

### TC-06-05: Admin Dashboard Users, Suppliers, Orders & Rentals Oversight
- **Preconditions:** Signed in as Admin (`admin@eventloop.lk`) on `/admin`.
- **Steps:**
  1. Open `Platform Overview` and inspect KPIs, revenue chart, orders donut, and top suppliers leaderboard.
  2. Open `Users` tab: search/filter users, verify Admin accounts cannot be suspended, suspend a non-admin customer account, then re-activate it.
  3. Test signing in with a suspended user account.
  4. Open `Suppliers` tab: verify/suspend/re-activate a supplier.
  5. Open `Orders` tab: filter/search orders and test force-cancel with a reason.
  6. Open `Rentals` tab: verify read-only oversight table and deposit totals render.
- **Expected Result:** Suspended user is blocked from authenticating (`403`/`401`); Admin cannot suspend admin accounts; verification and status updates persist on reload via backend APIs.
