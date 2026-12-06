# TC-04: Rental Date Availability and Request Approval

**Module:** M05 Equipment Rentals  
**Routes:** `/rentals`, `/suppliers` (Rental Approvals tab)  
**Persistence:** Client `localStorage` (`eventloop_rental_requests_v1`) synced across tabs.

---

### TC-04-01: Live Availability Check & Quote Calculation
- **Preconditions:** Navigate to `/rentals`. Click `Restore Sample Rentals` if needed for clean baseline.
- **Steps:**
  1. Select `JBL EON715 Active PA Sound System (Pair + Stands)` (stock = 1).
  2. Pick free future dates (e.g., 2-day window with no approved overlap).
  3. Verify availability indicator, day count (inclusive), daily rate, rental subtotal, and refundable deposit.
- **Expected Result:** Availability shows available, quote calculates `days * dailyRate * quantity` + `depositPerUnit * quantity`.

### TC-04-02: Overlap Blocking Against Approved Bookings
- **Preconditions:** On `/rentals`, check the `Confirmed / Approved` booked dates shown for the selected product (e.g., `JBL EON715` stock = 1).
- **Steps:**
  1. Enter a `startDate` and `endDate` that overlap an existing `Approved` booking window (including touching boundary day `startDate === existing.endDate`).
  2. Attempt to submit the rental request.
- **Expected Result:** Availability banner warns that dates are unavailable/overbooked, and submission is blocked with an overlap error.

### TC-04-03: Invalid Rental Dates & Quantity Handling
- **Preconditions:** On `/rentals`.
- **Steps:**
  1. Set `startDate` in the past.
  2. Set `endDate` earlier than `startDate`.
  3. Set `quantity` to `0`, negative, or greater than `totalStock`.
  4. Submit with empty customer name or invalid phone.
- **Expected Result:** Each invalid input is rejected with a clear inline error; no rental request is created.

### TC-04-04: Submit Rental Request & Customer Cancellation
- **Preconditions:** On `/rentals`, Book Equipment tab.
- **Steps:**
  1. Select a product with free future dates, enter customer name, phone, event type, and notes.
  2. Click Submit Request.
  3. Switch to `Rental Status & Returns` tab and locate the new `Pending` request.
  4. Click `Cancel Request` on the `Pending` request.
- **Expected Result:** New `RNT-...` request appears as `Pending`; cancelling changes status to `Cancelled` (`Released (Not Collected)`), while `Approved` requests cannot be cancelled by the customer.

### TC-04-05: Supplier Rental Approval, Conflict Guard, & Rejection
- **Preconditions:** Sign in as Supplier (`apex@example.com` / `Password@123`) and navigate to `/suppliers` -> `Rental Approvals` tab. (Ensure two `Pending` requests exist for the same product & overlapping dates exceeding stock, or create them on `/rentals` first.)
- **Steps:**
  1. Click `Approve` on the first `Pending` request.
  2. Attempt to click `Approve` on the second conflicting `Pending` request.
  3. Click `Reject` on a `Pending` request (with supplier note).
- **Expected Result:** First request transitions to `Approved` (`Awaiting Collection`, deposit `Held`). Second overlapping request is blocked from approval with a conflict alert. Rejection sets status to `Rejected`.

### TC-04-06: Rental Collection, Return, and Deposit Refund Lifecycle
- **Preconditions:** Signed in as Supplier on `/suppliers` -> `Rental Approvals` with an `Approved` request (`Awaiting Collection`).
- **Steps:**
  1. Advance lifecycle from `Awaiting Collection` to `Collected`.
  2. Advance lifecycle from `Collected` to `Returned`.
  3. Test invalid deposit deduction (`deduction > depositAmount` or negative deduction).
  4. Enter valid deduction (`0` for full refund, or partial deduction `<= depositAmount`) with refund note and process deposit refund.
- **Expected Result:** Lifecycle transitions strictly in order (`Awaiting Collection` -> `Collected` -> `Returned` -> `Completed`). Invalid deduction is rejected; valid refund updates `depositStatus` to `Refunded` or `Partially Refunded`.
