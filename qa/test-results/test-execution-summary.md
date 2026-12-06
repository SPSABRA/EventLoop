# EventLoop Test Execution Summary

- **QA Branch:** `testing/test-cases-and-results`
- **Commit Baseline:** `15aed1b` (`main`)
- **Test Environment:** Local Vite Frontend (`http://localhost:5173`) + Express API (`http://localhost:5000/api`) + MongoDB (`127.0.0.1/eventloop`)
- **Execution Status:** Pending live browser execution

---

## Automated Baseline Checks

| Suite | Command | Result | Notes |
| --- | --- | --- | --- |
| Frontend Lint & Build | `cd client; npm run lint; npm run build` | Pending / In Progress | Recorded during execution |
| Frontend Unit Tests | `cd client; node --test ...` | Pending / In Progress | Recorded during execution |
| Backend Unit & Integration Tests | `cd server; npm test` | Pending / In Progress | Recorded during execution |

---

## Manual Frontend Test Results

| Test Case ID | Area | Title | Status | Actual Result | Defect ID | Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| TC-01-01 | Auth | Customer Registration (Valid) | Pending | | | |
| TC-01-02 | Auth | Duplicate Email Rejection | Pending | | | |
| TC-01-03 | Auth | Registration Invalid Inputs | Pending | | | |
| TC-01-04 | Auth | Supplier Registration & Pending Review | Pending | | | |
| TC-01-05 | Auth | Customer / Supplier / Admin Login | Pending | | | |
| TC-01-06 | Auth | Login Invalid Inputs & Portal Mismatch | Pending | | | |
| TC-01-07 | Auth | Profile Update & Password Change | Pending | | | |
| TC-01-08 | Auth | Logout Session Clearing | Pending | | | |
| TC-02-01 | Catalogue | Marketplace Listing & Category Pills | Pending | | | |
| TC-02-02 | Catalogue | Keyword Search & URL Sync | Pending | | | |
| TC-02-03 | Catalogue | Multi-Filter & Sorting | Pending | | | |
| TC-02-04 | Catalogue | Invalid Price Filter Inputs | Pending | | | |
| TC-02-05 | Catalogue | Product Details & Invalid ID | Pending | | | |
| TC-02-06 | Catalogue | Add to Cart & Review Submission | Pending | | | |
| TC-03-01 | Cart/Checkout | Add Item & Stock Limit | Pending | | | |
| TC-03-02 | Cart/Checkout | Mixed Cart & Inline Rental Date Edit | Pending | | | |
| TC-03-03 | Cart/Checkout | Free Delivery Threshold | Pending | | | |
| TC-03-04 | Cart/Checkout | Remove Item & Clear Cart | Pending | | | |
| TC-03-05 | Cart/Checkout | Checkout Validation Errors | Pending | | | |
| TC-03-06 | Cart/Checkout | Successful Checkout & Order Confirmation | Pending | | | |
| TC-03-07 | Cart/Checkout | Order History & Cancellation | Pending | | | |
| TC-04-01 | Rentals | Live Availability & Quote Calculation | Pending | | | |
| TC-04-02 | Rentals | Overlap Blocking Against Approved | Pending | | | |
| TC-04-03 | Rentals | Invalid Dates & Quantity Handling | Pending | | | |
| TC-04-04 | Rentals | Submit & Customer Cancel Request | Pending | | | |
| TC-04-05 | Rentals | Supplier Approval, Conflict & Rejection | Pending | | | |
| TC-04-06 | Rentals | Collection, Return & Deposit Refund | Pending | | | |
| TC-05-01 | Bundle Builder | Generate Across 4 Event Types | Pending | | | |
| TC-05-02 | Bundle Builder | Guest Scaling Rules | Pending | | | |
| TC-05-03 | Bundle Builder | Budget Threshold Badges | Pending | | | |
| TC-05-04 | Bundle Builder | Mode Toggle, Quantity & Savings | Pending | | | |
| TC-05-05 | Bundle Builder | Draft Persistence & Reset | Pending | | | |
| TC-05-06 | Bundle Builder | Invalid Bundle Inputs | Pending | | | |
| TC-06-01 | Permissions | Unauthenticated Redirect to Login | Pending | | | |
| TC-06-02 | Permissions | Cross-Role 403 Access Denied | Pending | | | |
| TC-06-03 | Permissions | Supplier Dashboard Tabs & Operations | Pending | | | |
| TC-06-04 | Permissions | Pending Review vs Verified Supplier | Pending | | | |
| TC-06-05 | Permissions | Admin Users, Suppliers, Orders & Rentals | Pending | | | |
