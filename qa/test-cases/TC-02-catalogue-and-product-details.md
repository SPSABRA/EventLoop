# TC-02: Product Search, Filtering, and Product Details

**Module:** M04 Product Catalogue  
**Routes:** `/marketplace`, `/categories`, `/products/:productId`  
**Note on Current `main` Integration:** `server/src/app.js` does not yet mount `/api/products` or `/api/categories`, so catalogue browsing uses the client fallback dataset (`FEATURED_PRODUCTS` in `marketplaceData.js`).

---

### TC-02-01: Marketplace Listing Display & Category Pills
- **Preconditions:** Navigate to `/marketplace`.
- **Steps:**
  1. Verify product cards render with title, category, condition, mode/price, supplier, and image.
  2. Click a category pill (e.g., `Sound Systems & Audio`).
  3. Click `All Categories`.
- **Expected Result:** Clicking a category filters visible cards to that category; clicking `All Categories` restores the full list.

### TC-02-02: Keyword Search & URL Query Sync
- **Preconditions:** On `/marketplace`.
- **Steps:**
  1. Type `JBL` in the hero search bar and click `Search Products`.
  2. Reload the browser page.
  3. Search for a non-existent keyword (`zzzznotfound`).
- **Expected Result:** Matching product (`JBL EON715 Active PA Sound System`) displays and `search=JBL` persists in the URL across reload. Non-matching search displays an empty state with a reset/clear option.

### TC-02-03: Multi-Filter Combination (Mode, Condition, Price Range, Sort)
- **Preconditions:** On `/marketplace`.
- **Steps:**
  1. Filter by transaction mode (`Rental`, then `Purchase`).
  2. Filter by condition (`Used - Like New`).
  3. Enter `minPrice` and `maxPrice` values.
  4. Change sort order (`Price: Low to High`, `Price: High to Low`, `Name`, `Rating`).
  5. Click reset/clear filters.
- **Expected Result:** Product grid updates accurately for each filter and sort option, active filter count updates, and reset restores all listings.

### TC-02-04: Invalid Price Filter Input (`minPrice > maxPrice` / Negative Values)
- **Preconditions:** On `/marketplace`.
- **Steps:**
  1. Enter `minPrice = 50000` and `maxPrice = 5000`.
  2. Enter negative price (`-100`).
- **Expected Result:** Observe how the catalogue handles invalid price bounds (should return empty/validation message without crashing or throwing console errors).

### TC-02-05: Product Details View & Gallery / Related Items
- **Preconditions:** On `/marketplace`.
- **Steps:**
  1. Click a product card (e.g., `prd-103` Gold Geometric Floral Arch — Purchase & Rental).
  2. Inspect `/products/prd-103`: title, description, condition, supplier, availability, purchase price, rental rate, gallery thumbnails, and related products.
  3. Navigate to an invalid product ID (`/products/invalid-id-999`).
- **Expected Result:** Valid product displays complete details and switches gallery images if available. Invalid product ID shows the `Product Not Found` empty state with `Browse All Products` button.

### TC-02-06: Product Details Actions (Add to Cart & Review Submission)
- **Preconditions:** Open `/products/prd-103` (Purchase & Rental) and `/products/prd-101` (Rental only).
- **Steps:**
  1. On a purchase-capable product, adjust quantity and click Add to Cart.
  2. On `/products/prd-103` or `/products/prd-101`, verify rental booking navigation (`Book Rental` / `/rentals?item=...`).
  3. Submit an empty review comment.
  4. Submit a valid review comment while signed out, and again while signed in as Customer.
- **Expected Result:** Purchase action adds to cart and navigates to `/cart`; empty review comment shows inline error; review submission handles auth/backend unavailability gracefully without crashing.
