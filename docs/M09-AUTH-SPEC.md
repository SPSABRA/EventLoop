# EventLoop — Authentication & Role-Based User Management (M09)

## Overview
Implemented by **M09 — Authentication & User Management Developer (BM Lahiru Lakshan)** across the Express/MongoDB backend (`server/`) and React frontend (`client/`).

---

## 1. Approved Registration & Account Provisioning Flows

- **Customer Registration (`POST /api/auth/register` with `role: "customer"`)**:
  - Validates full name, email uniqueness, phone format, and password strength ($\ge 8$ chars, at least 1 letter and 1 number).
  - Hashes password with `bcryptjs` (10 salt rounds) and creates `User` (`role: "customer"`, `status: "Active"`).
  - Returns JWT access token + sanitized user DTO (`password` and `tokenVersion` stripped).
- **Supplier Registration (`POST /api/auth/register` with `role: "supplier"`)**:
  - Validates owner name, email, phone, `businessName`, `location`, and password strength.
  - Creates `User` (`role: "supplier"`, `status: "Active"`) and linked `SupplierProfile` starting with `status: "Pending Review"`.
  - Rolls back the `User` document if `SupplierProfile` creation fails.
  - Suppliers in `Pending Review` can sign in to view/edit their business profile on `/suppliers` (seeing their `Pending Review` status banner), while verified-only operations (`requireVerifiedSupplier`) stay gated until an Administrator verifies them (`Verified`).
- **Administrator Accounts**:
  - Public self-registration with `role: "admin"` is strictly blocked (`403 Forbidden`).
  - Admin accounts are provisioned offline / via the database seed (`admin@eventloop.lk`) and sign in through `POST /api/auth/login`.

---

## 2. Backend Endpoints & Middleware (`server/src/`)

### Endpoints
| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Register Customer or Supplier |
| `POST` | `/api/auth/login` | Public | Sign in (Customer, Supplier, or Admin) |
| `POST` | `/api/auth/logout` | Authenticated | Increment `tokenVersion` (server-side revocation) + clear cookie |
| `GET` | `/api/auth/me` | Authenticated | Fetch current user + supplier profile |
| `GET` | `/api/users/me` | Authenticated | Get own profile |
| `PATCH` | `/api/users/me` | Authenticated | Update own profile (blocks `role`/`status` self-escalation) |
| `PATCH` | `/api/users/me/password` | Authenticated | Verify current password, hash new password, rotate `tokenVersion` |
| `GET` | `/api/users` | Admin only | List platform users with role/status/search filters |
| `GET` | `/api/users/:id` | Owner or Admin | Get user details |
| `PATCH` | `/api/users/:id/status` | Admin only | Suspend or re-activate non-admin accounts |
| `GET` | `/api/suppliers` | Public / Admin | Verified suppliers for public; all suppliers + statuses for Admin |
| `GET` | `/api/suppliers/me` | Supplier only | Get own supplier profile |
| `GET` | `/api/suppliers/workspace` | Verified Supplier | Protected verified-supplier workspace gate |
| `PATCH` | `/api/suppliers/:id/verification` | Admin only | Verify (`Verified`), set `Pending Review`, or `Suspended` |

### Reusable Route Protection Middleware (`server/src/middleware/authMiddleware.js`)
- `requireAuth` — validates Bearer JWT (or `el_token` cookie), checks `User` exists, `status === 'Active'`, `tokenVersion` matches, and supplier profile is not `Suspended`.
- `optionalAuth` — attaches `req.user` when a valid token is present without blocking anonymous callers.
- `requireRole(...roles)` — enforces role-based access (`customer`, `supplier`, `admin`).
- `requireVerifiedSupplier` — enforces `SupplierProfile.status === 'Verified'`.
- `requireOwnershipOrAdmin(getTargetUserId)` — restricts resource access to the owning user or an administrator.

---

## 3. Frontend Integration (`client/src/`)

- `services/apiClient.js`: attaches `Authorization: Bearer <token>` on requests and clears stale sessions on `401`.
- `services/authService.js` & `context/AuthContext.jsx`: manages authentication, profile updates, password changes, logout, and syncs `accountService` / `supplierService` / `adminService` so existing M03 dashboards stay in sync.
- `components/auth/ProtectedRoute.jsx`: protects `/account`, `/orders` (`customer`), `/suppliers` (`supplier`), `/admin` (`admin`), and `/profile` (any authenticated role).
- `pages/LoginPage.jsx`, `pages/RegisterPage.jsx`, `pages/ProfilePage.jsx`: EventLoop purple/indigo UI for login, customer/supplier onboarding, and profile/password management.
- `components/Navbar.jsx`: dynamically switches between Sign In / Register and authenticated Dashboard, Profile, and Sign Out actions.
