# M04 Product Catalogue – API Contract for M07

The frontend uses the shared Axios client (`client/src/services/apiClient.js`). Base URL defaults to `http://localhost:5000/api` and can be overridden with `VITE_API_BASE_URL`.

## Required endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/categories` | List active catalogue categories |
| GET | `/products` | Browse/search/filter/sort products |
| GET | `/products/:productId` | Product details |
| GET | `/products/:productId/reviews` | Customer reviews for a product |
| POST | `/products/:productId/reviews` | Submit a customer review |

## Product list query parameters

`search`, `category`, `mode` (`purchase` or `rental`), `condition`, `minPrice`, `maxPrice`, `sort` (`newest`, `price-asc`, `price-desc`, `name`, `rating`).

The frontend accepts either a raw array or wrapped response objects: `{ products: [] }`, `{ items: [] }`, `{ categories: [] }`, `{ reviews: [] }`, or `{ product: {} }`.

## Product response fields

The M08 Product model is the source of truth. Populate `category` and `supplier` for display. Recommended product response fields:

- `_id` / `id`, `name`, `shortDescription`, `condition`, `location`, `image`, `gallery`
- `category: { _id, name, slug }`
- `supplier: { _id, businessName, name, location, phone }` (only expose public supplier contact fields)
- `modes: ['purchase', 'rental']` (one or both)
- `purchasePrice`, `stock`, `rental: { totalStock, dailyRate, depositPerUnit, depositTerms }`
- `ratingAverage`, `ratingCount`, `createdAt`, `active`

Do not return inactive products. Enforce validation and authorization server-side; the frontend is not a security boundary.

## Review request

`POST /products/:productId/reviews` JSON body: `{ "rating": 1..5, "title": "optional", "comment": "required" }`. The API should derive the customer identity from authenticated credentials, not from a client-supplied user ID. Return the created review and updated product rating aggregates.

## Current integration boundary

The supplied `EventLoop-Backend-API.zip` contained frontend files only, not an Express API implementation. Therefore this M04 frontend uses the six existing demo products when product/category endpoints are unavailable. Review submission requires M07 endpoints and customer authentication. Purchase and rental buttons route into the existing cart/rental modules; those workflows remain owned by the respective modules.
