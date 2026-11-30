# M04 – Product Catalogue

## Implemented frontend

- `/marketplace` and `/categories`: searchable product catalogue with category, purchase/rental, condition and price filters, plus sorting.
- `/products/:productId`: product information, condition, purchase/rental prices, supplier and availability details, and customer review/rating UI.
- Product cards now navigate to the product details route.
- Catalogue service normalizes the M08 product schema and falls back to the existing demo catalogue when the API is unavailable.

## Run

From the repository root:

```powershell
cd client
npm install
npm run dev
```

## API setup

Set `VITE_API_BASE_URL` in `client/.env` if the API is not at `http://localhost:5000/api`. See `M04-CATALOGUE-API-CONTRACT.md` for the M07 endpoint and payload contract.

## Important limitations

The provided Backend API ZIP did not include an Express server/API implementation. Demo catalogue browsing works without it, but live MongoDB products, review submission, and server-verified availability require M07 endpoints. Cart and rental booking completion depends on the existing M03/M05 module flows.
