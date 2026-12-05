# EventLoop — Rental Module Specification (M05)

## Overview
This document summarizes the standalone Rental Management Module implemented on the `/rentals` route (and reusable supplier desk component) so **M07 (Backend API)**, **M08 (Database)**, **M03 (Frontend Integration)**, and **M10 (QA)** can align on fields, statuses, and validation rules.

Currently, persistence runs locally via `client/src/services/rentalService.js` (`localStorage` + `client/src/data/rentalMockData.js`) and is structured to swap to `apiClient` REST calls once the Express/MongoDB backend is ready.

> **Integration Note:** The **Supplier Approval Desk** (`client/src/components/rentals/SupplierRentalManager.jsx`) is now mounted inside the `/suppliers` dashboard (`SupplierDashboardPage.jsx`) and removed from the customer `/rentals` page.

---

## M05 Frontend ↔ M08 Mongoose Schema Field Mapping

To align M05's local service (`client/src/services/rentalService.js`, currently synchronous `localStorage` + `supplierService.getInventory()`) with M08's MongoDB models (`server/src/models/Product.js` and `server/src/models/RentalRequest.js`) when M07 implements the Express routes:

| M05 Frontend Field | M08 Mongoose Field | Notes |
|---|---|---|
| `product.totalStock`, `dailyRate`, `depositPerUnit`, `depositTerms` | `product.rental.{totalStock, dailyRate, depositPerUnit, depositTerms}` | `rentalService.js` normalizes both flat and nested `product.rental` shapes; M08 requires `modes` to include `'rental'`. |
| `rental.id` (`RNT-YYYY-NNN`) | `rental.requestNumber` / `rental._id` | Human-readable `RNT-...` code maps to `requestNumber`; MongoDB document ID maps to `_id`. |
| `rental.productId` | `rental.product` (`ObjectId -> Product`) | Populate or snapshot `productName`. |
| `rental.customerId` / `customerName` | `rental.customer` (`ObjectId -> User`) | Derived from M09 auth (`req.user`) on `POST /api/rentals`. |
| `rental.supplierId` / `supplierName` | `rental.supplier` (`ObjectId -> SupplierProfile`) | Derived from `product.supplier` on the backend. |
| `rental.createdAt` (`YYYY-MM-DD`) | `timestamps.createdAt` (ISO Date) | Format ISO timestamp to `YYYY-MM-DD` for display if needed. |

When M07 exposes the REST endpoints below, `rentalService.js` functions will transition from synchronous `localStorage` calls to async `apiClient` calls.

---

## Agreed Data Fields

### 1. Product Rental Fields (Extend Product Model)
- `totalStock` (Number, integer >= 1)
- `dailyRate` (Number, currency LKR)
- `depositPerUnit` (Number, currency LKR)
- `depositTerms` (String)

### 2. Rental Request / Booking Fields
- `id` / `_id` (String / ObjectId)
- `productId` (Ref -> Product)
- `customerId` (Ref -> User; currently `customerName`, `customerPhone` in local demo)
- `supplierId` (Ref -> User/Supplier; currently `supplierName` in local demo)
- `eventType` (String)
- `notes` (String, optional customer notes)
- `supplierNote` (String, optional approval/rejection note)
- `refundNote` (String, optional inspection/deposit refund note)
- `startDate` (`YYYY-MM-DD`, inclusive)
- `endDate` (`YYYY-MM-DD`, inclusive, `endDate >= startDate`)
- `days` (Number, inclusive day count)
- `quantity` (Number, integer >= 1)
- `dailyRate` (Number, snapshot at booking time)
- `rentalSubtotal` (Number, `days * dailyRate * quantity`)
- `depositAmount` (Number, `depositPerUnit * quantity`)
- `deductionAmount` (Number, default `0`)
- `refundedAmount` (Number, default `0`)
- `createdAt` (`YYYY-MM-DD` / Timestamp)

### 3. Status Enums
- **`requestStatus`:** `Pending` | `Approved` | `Rejected` | `Cancelled`
- **`lifecycleStatus`:** `Awaiting Collection` | `Collected` | `Returned` | `Completed`
- **`depositStatus`:** `Pending Hold` | `Held` | `Refunded` | `Partially Refunded` | `Forfeited` | `Released (Not Collected)`

---

## Core Business Rules & Overlap Prevention
1. **Date Validation:**
   - Both `startDate` and `endDate` are required, valid calendar dates (`YYYY-MM-DD`).
   - `startDate` cannot be in the past; `endDate` must be on or after `startDate`.
2. **Overlap Prevention (Critical):**
   - Two inclusive ranges `[startA, endA]` and `[startB, endB]` overlap when `startA <= endB && endA >= startB`.
   - Only `Approved` requests count toward reserved stock (`Pending`, `Rejected`, and `Cancelled` requests do not block dates).
   - For any day within `[startDate, endDate]`, peak concurrent reserved quantity + `requestedQuantity` must not exceed `product.totalStock`.
   - Enforced **both** when a customer submits a request and when a supplier clicks **Approve** (preventing two conflicting `Pending` requests from both being confirmed).
3. **Lifecycle & Deposit Transitions:**
   - Customer can cancel only while `requestStatus === 'Pending'`.
   - Supplier can approve or reject only while `requestStatus === 'Pending'`.
   - `Awaiting Collection` -> `Collected` -> `Returned` -> `Completed` (via deposit refund processing).
   - Deposit refund can only be processed after `lifecycleStatus === 'Returned'`, with `0 <= deductionAmount <= depositAmount`.

---

## Suggested Backend Endpoints, Request & Response Formats (For M07 Alignment)

> **Note:** If the backend uses a standard response wrapper (e.g., `{ "success": true, "data": ... }` or `{ "message": "..." }`), let M05 know so `rentalService.js` can match it. Error responses should return `{ "error": "..." }` (e.g., `400` for validation errors, `409` for overlapping confirmed bookings).

### 1. Check Rental Availability (Customer)
- **Endpoint:** `GET /api/rentals/availability?productId=prd-101&startDate=2026-12-10&endDate=2026-12-12&quantity=1`
- **Request:** Query params (`productId`, `startDate`, `endDate`, `quantity`)
- **Response (`200 OK`):**
```json
{
  "available": true,
  "remainingStock": 1,
  "totalStock": 1,
  "conflictingBookings": [],
  "reason": "Available for your selected rental period."
}
```

### 2. Get Rental Requests (Customer / Supplier / Admin)
- **Endpoint:** `GET /api/rentals` *(optional query filters: `?status=Pending&productId=prd-101`)*
- **Request:** Authenticated user determines scope (Customer sees own requests; Supplier sees requests for their products)
- **Response (`200 OK`):** Array of rental booking objects:
```json
[
  {
    "id": "RNT-2026-101",
    "productId": "prd-101",
    "productName": "JBL EON715 Active PA Sound System (Pair + Stands)",
    "supplierName": "Apex Pro Audio Suppliers",
    "customerName": "Nimali Perera",
    "customerPhone": "+94 77 452 8810",
    "eventType": "University Award Night",
    "startDate": "2026-12-10",
    "endDate": "2026-12-12",
    "quantity": 1,
    "days": 3,
    "dailyRate": 8500,
    "rentalSubtotal": 25500,
    "depositAmount": 15000,
    "deductionAmount": 0,
    "refundedAmount": 0,
    "requestStatus": "Approved",
    "lifecycleStatus": "Awaiting Collection",
    "depositStatus": "Held",
    "notes": "Requires XLR microphone cables included.",
    "supplierNote": "Confirmed. Ready for pickup from 9:00 AM.",
    "createdAt": "2026-11-30"
  }
]
```

### 3. Submit Rental Request (Customer)
- **Endpoint:** `POST /api/rentals`
- **Request Body:**
```json
{
  "productId": "prd-101",
  "startDate": "2026-12-10",
  "endDate": "2026-12-12",
  "quantity": 1,
  "customerName": "Nimali Perera",
  "customerPhone": "+94 77 452 8810",
  "eventType": "University Award Night",
  "notes": "Requires XLR microphone cables included."
}
```
- **Response (`201 Created`):** Created rental object with backend-calculated `days`, `dailyRate`, `rentalSubtotal`, `depositAmount`, and initial statuses (`requestStatus: "Pending"`, `lifecycleStatus: "Awaiting Collection"`, `depositStatus: "Pending Hold"`).
- **Conflict (`409 Conflict`):** `{ "error": "Fully booked during the selected dates (overlapping confirmed rental exists)." }`

### 4. Cancel Pending Rental Request (Customer)
- **Endpoint:** `PATCH /api/rentals/:id/cancel`
- **Request Body:** `{}` *(none required)*
- **Response (`200 OK`):** Updated rental object with `requestStatus: "Cancelled"` and `depositStatus: "Released (Not Collected)"`.

### 5. Approve Rental Request (Supplier)
- **Endpoint:** `PATCH /api/rentals/:id/approve`
- **Request Body:**
```json
{
  "supplierNote": "Approved. Ready for pickup from 9:00 AM."
}
```
- **Response (`200 OK`):** Updated rental object with `requestStatus: "Approved"` and `depositStatus: "Held"`.
- **Conflict (`409 Conflict`):** Re-checks overlap against `Approved` bookings; returns `{ "error": "Cannot approve: ..." }` if dates conflict.

### 6. Reject Rental Request (Supplier)
- **Endpoint:** `PATCH /api/rentals/:id/reject`
- **Request Body:**
```json
{
  "supplierNote": "Declined by supplier due to availability."
}
```
- **Response (`200 OK`):** Updated rental object with `requestStatus: "Rejected"` and `depositStatus: "Released (Not Collected)"`.

### 7. Update Collection / Return Status (Supplier)
- **Endpoint:** `PATCH /api/rentals/:id/lifecycle`
- **Request Body:**
```json
{
  "lifecycleStatus": "Collected"
}
```
*(Valid transitions: `"Awaiting Collection"` -> `"Collected"` -> `"Returned"`)*
- **Response (`200 OK`):** Updated rental object with the new `lifecycleStatus`.

### 8. Process Deposit Refund (Supplier)
- **Endpoint:** `PATCH /api/rentals/:id/refund` *(allowed only when `lifecycleStatus === "Returned"`)*
- **Request Body:**
```json
{
  "deductionAmount": 0,
  "refundNote": "Returned in good condition. Full deposit refunded."
}
```
- **Response (`200 OK`):** Updated rental object with calculated `refundedAmount`, `depositStatus` (`"Refunded"`, `"Partially Refunded"`, or `"Forfeited"`), and `lifecycleStatus: "Completed"`.
