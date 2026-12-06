# TC-01: Customer & Supplier Registration and Login

**Module:** M09 Authentication & User Management  
**Routes:** `/register`, `/login`, `/profile`  
**Backend:** `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`, `PATCH /api/users/me`, `PATCH /api/users/me/password`

---

### TC-01-01: Customer Registration (Valid Inputs)
- **Preconditions:** Not signed in. Backend server running with MongoDB connected.
- **Steps:**
  1. Navigate to `/register`.
  2. Keep the `Customer` tab selected.
  3. Enter a valid full name (`>= 2` chars), unique email address, valid phone number, address details, password (`>= 8` chars, at least 1 letter and 1 number), and matching confirm password.
  4. Click `Create Customer Account` / submit button.
- **Expected Result:** Account is created (`201`), JWT session is stored, user is redirected to `/account`, and Navbar shows authenticated state with user profile/sign-out controls.

### TC-01-02: Duplicate Email Registration Rejection
- **Preconditions:** Not signed in. Email `nimali@example.com` already exists in MongoDB.
- **Steps:**
  1. Navigate to `/register`.
  2. Fill valid customer details using email `nimali@example.com`.
  3. Submit the form.
- **Expected Result:** Registration fails with a clear error alert stating the email is already registered (`409` from backend). User remains on `/register`.

### TC-01-03: Registration Invalid Inputs & Password Validation
- **Preconditions:** Not signed in on `/register`.
- **Steps:**
  1. Submit empty form.
  2. Enter single-character name, invalid email (`test@bad`), invalid phone (`abc`), weak password (`short`), and mismatched `confirmPassword`.
  3. Submit the form.
- **Expected Result:** Inline field validation errors highlight invalid name, email, phone, password requirements, and password confirmation mismatch. No API call is made until fixed.

### TC-01-04: Supplier Registration & Pending Review State
- **Preconditions:** Not signed in.
- **Steps:**
  1. Navigate to `/register?role=supplier` (or select Supplier tab).
  2. Enter owner name, unique email, valid business phone, business name, business location, description, and valid matching password.
  3. Submit the form.
- **Expected Result:** Supplier user and `SupplierProfile` (`Pending Review`) are created. User is redirected to `/suppliers` and sees a `Pending Review` status banner/badge.

### TC-01-05: Customer, Supplier, and Admin Login (Valid Credentials)
- **Preconditions:** Seeded database (`Password@123`). Not signed in.
- **Steps:**
  1. Open `/login` and sign in as Customer `nimali@example.com` (`Any Account` or `Customer` portal). Verify redirect to `/account`, then sign out.
  2. Sign in as Supplier `apex@example.com` (`Supplier` portal). Verify redirect to `/suppliers`, then sign out.
  3. Sign in as Admin `admin@eventloop.lk` (`Admin` portal). Verify redirect to `/admin`.
- **Expected Result:** Each role authenticates cleanly and routes to its corresponding dashboard.

### TC-01-06: Login Invalid Inputs, Wrong Password, and Portal Mismatch
- **Preconditions:** Not signed in on `/login`.
- **Steps:**
  1. Submit invalid email format or blank password.
  2. Submit `nimali@example.com` with wrong password.
  3. Select `Admin` portal tab and submit Customer credentials (`nimali@example.com` / `Password@123`).
- **Expected Result:** Validation error blocks malformed email/blank password; wrong password shows authentication error; wrong portal selection rejects login with a role mismatch message.

### TC-01-07: Authenticated Profile Update & Password Change
- **Preconditions:** Signed in as Customer on `/profile`.
- **Steps:**
  1. Update name/phone/address and save profile. Refresh page.
  2. Attempt password change with mismatched new password or weak password.
  3. Change password using valid current password and new strong password.
  4. Sign out and sign back in with the new password.
- **Expected Result:** Profile updates persist after reload. Weak/mismatched passwords show validation errors. Valid password update succeeds and allows login with the new password.

### TC-01-08: Logout Session Clearing
- **Preconditions:** Signed in as any role.
- **Steps:**
  1. Click Sign Out in the Navbar.
  2. Attempt to navigate directly to `/account`, `/suppliers`, `/admin`, or `/profile`.
- **Expected Result:** Session token is cleared, Navbar reverts to Sign In / Register, and protected routes redirect to `/login`.
