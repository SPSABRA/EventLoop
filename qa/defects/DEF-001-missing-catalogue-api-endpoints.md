# DEF-001: Catalogue & Bundle Builder API Endpoints Return 404 on `main`

- **Defect ID:** `DEF-001`
- **Module:** M07 Backend API / M04 Catalogue / M06 Bundle Builder
- **Severity:** Medium (UI falls back to mock data; live DB products/categories are not served)
- **Status:** Open
- **Related Test Cases:** `TC-02-01`, `TC-05-01`
- **Evidence:** [02-cart.png](file:///c:/Users/User/Desktop/e%20commers/EventLoop/qa/evidence/02-cart.png), [05-bundle-builder.png](file:///c:/Users/User/Desktop/e%20commers/EventLoop/qa/evidence/05-bundle-builder.png)

## Description
During live browser testing on `http://localhost:5173` with the backend running at `http://localhost:5000`, navigating to `/marketplace` and `/bundle-builder` produced HTTP `404 (Not Found)` responses in the browser console/network tab:
- `GET http://localhost:5000/api/categories` -> `404`
- `GET http://localhost:5000/api/products?sort=newest` -> `404`
- `GET http://localhost:5000/api/products` -> `404`

## Observed Impact
The frontend gracefully falls back to local mock data (`FEATURED_PRODUCTS` and `TEMPORARY_MOCK_BUNDLE_PRODUCTS`), so pages remain usable, but live MongoDB products and categories are not loaded because `server/src/app.js` on `main` currently only mounts `/api/auth`, `/api/users`, and `/api/suppliers`.
