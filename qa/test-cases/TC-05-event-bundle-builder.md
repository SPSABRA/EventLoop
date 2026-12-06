# TC-05: Event Bundle Builder Results

**Module:** M06 Event Bundle Builder  
**Route:** `/bundle-builder`  
**Rules:** Deterministic rule-based engine (`bundleUtils.js`, `bundleService.js`).

---

### TC-05-01: Default / Valid Bundle Generation Across All 4 Event Types
- **Preconditions:** Navigate to `/bundle-builder`.
- **Steps:**
  1. Generate packages for `Wedding` (e.g., 150 guests, LKR 350,000 budget).
  2. Repeat for `Birthday Party`, `University Event`, and `Corporate Event`.
- **Expected Result:** All 3 tiers (`Essential`, `Standard`, `Premium`) generate cleanly. Birthday supplies do not appear in `University Event` or `Corporate Event`.

### TC-05-02: Guest Scaling Rules Verification
- **Preconditions:** On `/bundle-builder`, select `Wedding` with a sufficient budget.
- **Steps:**
  1. Set guests = `45` (expect chairs rounded up to `50`, tables = `ceil(45/8) = 6`, centerpieces = `6`, compact PA bracket `<= 80`, lighting bracket `<= 80`).
  2. Set guests = `150` (expect chairs = `150`, tables = `19`, standard PA bracket `81-250`, lighting bracket `81-200`).
  3. Set guests = `300` (expect concert PA bracket `> 250`, full lighting rig `> 200`).
- **Expected Result:** Quantities and equipment tiers scale accurately according to guest brackets.

### TC-05-03: Budget Threshold Badges (`Within Budget`, `Near Budget Limit`, `Exceeds Budget`)
- **Preconditions:** On `/bundle-builder`.
- **Steps:**
  1. Generate a bundle with a high budget so Total Package Cost `< 90%` of budget.
  2. Adjust budget so Total Package Cost is between `90%` and `100%` of budget.
  3. Adjust budget low so Total Package Cost `> 100%` of budget.
- **Expected Result:** Status badge accurately displays `Within Budget`, `Near Budget Limit`, and `Exceeds Budget` respectively, and recommended default tier auto-selects the highest tier within budget (or `Essential` fallback).

### TC-05-04: Acquisition Mode Toggle, Item Quantity/Removal & Rental Savings
- **Preconditions:** Generated bundle displayed on `/bundle-builder`.
- **Steps:**
  1. Toggle a dual-mode item from `Rental` to `Purchase` (or vice versa) if supported in UI.
  2. Adjust item quantity or remove an item.
  3. Inspect `BundleCostSummary` totals (`Rental Subtotal`, `Purchase Subtotal`, `Total Package Cost`, and `Rental Savings`).
- **Expected Result:** Subtotals, total cost, budget status, and rental savings recalculate immediately.

### TC-05-05: Draft Persistence & Reset
- **Preconditions:** Generated bundle on `/bundle-builder`.
- **Steps:**
  1. Save/keep a bundle draft and reload `/bundle-builder`.
  2. Click Reset to restore default criteria.
- **Expected Result:** Saved criteria/tier restore on reload; Reset clears draft and restores defaults.

### TC-05-06: Invalid Bundle Builder Inputs
- **Preconditions:** On `/bundle-builder`.
- **Steps:**
  1. Clear event type (`Select Event Type...`) and click Generate.
  2. Enter `0`, `-50`, or `5000` for guest count and click Generate.
  3. Enter `0`, `-1000`, or blank for budget and click Generate.
- **Expected Result:** Inline validation errors appear for missing event type, out-of-range guest count, and invalid budget; no broken calculation or NaN values render.
