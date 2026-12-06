# EventLoop Test Execution Summary

- **QA Branch:** `testing/test-cases-and-results`
- **Commit Baseline:** `15aed1b` (`main`)
- **Test Environment:** Local Vite Frontend (`http://localhost:5173`) + Express API (`http://localhost:5000/api`) + MongoDB (`127.0.0.1/eventloop`)
- **Execution Scope:** Automated baseline suites + normal-flow live browser QA across all 7 core areas.

---

## Automated Baseline Checks

| Suite | Command | Result | Notes |
| --- | --- | --- | --- |
| Frontend Lint & Build | `cd client; npm run lint; npm run build` | PASS | 0 lint errors (2 hook dependency warnings); Vite build succeeded |
| Frontend Unit Tests | `cd client; node --test ...` | PASS | 50/50 tests passed across 5 test files |
| Backend Unit & Integration Tests | `cd server; npm test` | PASS | 36/36 tests passed with MongoDB connected |

---

## Live Browser Normal-Flow Execution Results

| Check | Area | Route(s) | Status | Actual Observed Result | Defect ID | Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Customer Login & Account | `/login` -> `/account` | PASS | Signed in as `nimali@example.com`; `/account` loaded ("Welcome back, Nimali"). 0 console errors. | — | [01-customer-account.png](file:///c:/Users/User/Desktop/e%20commers/EventLoop/qa/evidence/01-customer-account.png) |
| 2 | Marketplace Search & Add to Cart | `/marketplace` -> `/products/prd-103` -> `/cart` | PASS (with fallback) | Searched `JBL`, `JBL EON715` appeared; opened `/products/prd-103`, clicked `Add to Cart`; `/cart` loaded with 1 item (LKR 6,500 + LKR 2,500 delivery = LKR 9,000). `/api/categories` and `/api/products` returned 404 and fell back to mock data. | DEF-001 | [02-cart.png](file:///c:/Users/User/Desktop/e%20commers/EventLoop/qa/evidence/02-cart.png) |
| 3 | Checkout & Order Confirmation | `/checkout` -> `/order-confirmation` | PASS | Prefilled contact/delivery; Card Payment (`4532015112830366`) placed order `ORD-2026-1002` (LKR 9,000, Paid). | — | [03-order-confirmation.png](file:///c:/Users/User/Desktop/e%20commers/EventLoop/qa/evidence/03-order-confirmation.png) |
| 4 | Rentals Booking & Tracker | `/rentals` | PASS | Selected `JBL EON715` for `2026-12-07` -> `2026-12-08`, submitted request `RNT-2026-0585` (`Pending`), verified in `Rental Status & Returns`. 0 console errors. | — | [04-rentals.png](file:///c:/Users/User/Desktop/e%20commers/EventLoop/qa/evidence/04-rentals.png) |
| 5 | Event Bundle Builder | `/bundle-builder` | PASS (with fallback) | Clicked `Show Recommended Essentials` with default Wedding criteria (150 guests, LKR 350,000); `Essential Package`, `Standard Package`, and `Premium Package` rendered. `/api/products` returned 404 and fell back to mock data. | DEF-001 | [05-bundle-builder.png](file:///c:/Users/User/Desktop/e%20commers/EventLoop/qa/evidence/05-bundle-builder.png) |
| 6 | Supplier Login & Dashboard | `/login` -> `/suppliers` | PASS | Signed in as `apex@example.com`; `/suppliers` loaded ("Welcome back, Apex Pro Audio Suppliers", Pending Rental Approvals: 2). 0 new console errors. | — | [06-supplier-dashboard.png](file:///c:/Users/User/Desktop/e%20commers/EventLoop/qa/evidence/06-supplier-dashboard.png) |
| 7 | Admin Login & Dashboard | `/login` -> `/admin` | PASS | Signed in as `admin@eventloop.lk`; `/admin` loaded ("Platform Administration", Customers: 6, Suppliers: 9, Total Orders: 2, Rental Requests: 6, Gross Sales: LKR 18,000). 0 new console errors. | — | [07-admin-dashboard.png](file:///c:/Users/User/Desktop/e%20commers/EventLoop/qa/evidence/07-admin-dashboard.png) |
