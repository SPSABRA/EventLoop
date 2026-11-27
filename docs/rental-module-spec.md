# EventLoop — Rental Module Specification (M05)

## Overview
This document summarizes the standalone Rental Management Module implemented on the `/rentals` route (and reusable supplier desk component) so **M07 (Backend API)**, **M08 (Database)**, **M03 (Frontend Integration)**, and **M10 (QA)** can align on fields, statuses, and validation rules.

Currently, persistence runs locally via `client/src/services/rentalService.js` (`localStorage` + `client/src/data/rentalMockData.js`) and is structured to swap to `apiClient` REST calls once the Express/MongoDB backend is ready.

> **Integration Note:** The **Supplier Approval Desk** (`client/src/components/rentals/SupplierRentalManager.jsx`) is temporarily accessible as a tab on `/rentals` for testing. During integration with M03/M09, it should be mounted inside the protected `/suppliers` dashboard and removed from the customer `/rentals` page.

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
- `supplierNote` (String, optional approval/rejection/inspection note)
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

## Suggested Backend Endpoints (For M07 Alignment)
- `GET /api/rentals/availability?productId=...&startDate=...&endDate=...&quantity=...`
- `GET /api/rentals` (filtered by logged-in Customer, Supplier, or Admin)
- `POST /api/rentals` (create `Pending` rental request)
- `PATCH /api/rentals/:id/approve` (re-checks overlap before setting `Approved` + `Held`)
- `PATCH /api/rentals/:id/reject`
- `PATCH /api/rentals/:id/cancel`
- `PATCH /api/rentals/:id/lifecycle` (`Collected` / `Returned`)
- `PATCH /api/rentals/:id/refund` (`deductionAmount`, `supplierNote` -> `Completed`)
