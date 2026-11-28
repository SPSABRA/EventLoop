# EventLoop — Event Bundle Builder Specification (M06)

## Overview
This document summarizes the standalone **Event Bundle Builder Module** implemented on the `/bundle-builder` route so **M04 (Product Catalogue)**, **M07 (Backend API)**, **M08 (Database)**, **M03 (Frontend Integration)**, and **M10 (QA)** can align on rule logic, data fields, and suggested REST endpoints.

Currently, the rule engine and pricing analysis run client-side via `client/src/services/bundleService.js` and `client/src/utils/bundleUtils.js`, sourcing products from configurable mock entries in `client/src/data/bundleRulesData.js`. The architecture is fully prepared to swap in the official M04 catalog and M07 REST endpoints without structural modifications.

---

## 1. Supported Event Types
1. **Wedding**
2. **Birthday Party**
3. **University Event**
4. **Corporate Event**

---

## 2. Core Rule-Based Recommendation Logic

The engine is strictly **deterministic and rule-based (zero AI / ML)**:

### 2.1 Guest Scaling Multipliers (`GUEST_SCALING_RULES`)
- **Banquet Chairs:** 1 chair per expected guest, rounded up to the nearest batch of 10 ($\lceil \text{guests} / 10 \rceil \times 10$). Minimum 10 units.
- **Banquet Tables:** 1 table per 8 guests ($\lceil \text{guests} / 8 \rceil$). Minimum 1 table.
- **Table Centerpieces:** 1 centerpiece per banquet table.
- **Audio Equipment Brackets:**
  - $\le 80$ guests: Compact Active PA Pair (1000W) + 1 Wireless Mic.
  - $81–250$ guests: Standard Dual 15-inch PA Pair (1300W–1500W) + 2 UHF Wireless Mics.
  - $> 250$ guests: Concert PA Rig + Subwoofers + 4 UHF Mics + Mixing Console (3000W+).
- **Lighting Equipment Brackets:**
  - $\le 80$ guests: 1 Ambient Lighting Kit (50m Warm Festoon or 4 LED Par Cans).
  - $81–200$ guests: 2 Ambient Lighting Kits (100m Festoon + 8 LED RGB Par Cans).
  - $> 200$ guests: 3 Kits / Full Stage & Venue Illumination Rig.

### 2.2 Product Compatibility (`allowedEventTypes`)
- Products are filtered strictly by `product.allowedEventTypes.includes(eventType)`.
- Birthday party supplies are never assigned to University or Corporate events.
- University events prioritize durable stacking banquet chairs and high-output audio.
- Weddings prioritize Chiavari seating, gold arch backdrops, and table centerpieces.

---

## 3. Financial Calculation Rules

All prices and quotes are in **Sri Lankan Rupees (LKR)**.

### 3.1 Subtotals & Totals
- **Rental Subtotal:** $\sum (\text{quantity} \times \text{dailyRentalRate})$ for items in `Rental` mode.
- **Purchase Subtotal:** $\sum (\text{quantity} \times \text{purchasePrice})$ for items in `Purchase` mode.
- **Total Package Cost:** $\text{Rental Subtotal} + \text{Purchase Subtotal}$.

### 3.2 Budget Utilization Thresholds
- **`Within Budget`:** Total Package Cost $< 90\%$ of Budget.
- **`Near Budget Limit`:** Total Package Cost $\ge 90\%$ and $\le 100\%$ of Budget.
- **`Exceeds Budget`:** Total Package Cost $> 100\%$ of Budget.

### 3.3 Rental Savings Calculation
- Calculated **only** for items in `Rental` mode that possess a valid comparable `purchasePrice` ($> 0$).
- $C_{\text{rental}} = \sum (\text{quantity} \times \text{dailyRentalRate})$
- $C_{\text{purchase}} = \sum (\text{quantity} \times \text{purchasePrice})$
- $\text{Savings Amount} = C_{\text{purchase}} - C_{\text{rental}}$
- $\text{Savings Percentage} = \text{round}\left( \frac{\text{Savings Amount}}{C_{\text{purchase}}} \times 100 \right)$
- Rental-only items without comparable purchase prices are safely excluded, with a disclaimer rendered to the user.

---

## 4. Package Tiers
The system generates 3 parallel package configurations:
1. **Essential Package:** Cost-conscious setup prioritizing rental hardware and minimal add-ons.
2. **Standard Package (Recommended):** Balanced setup offering full seating, clear audio, thematic backdrop, and centerpieces.
3. **Premium Package:** Deluxe package featuring enhanced staging, concert-grade sound, and full illumination.

---

## 5. Team Integration Requirements

### 5.1 For M04 (Product Catalogue Developer – KKR Chamikara)
The bundle generator expects catalog items with the following structure:
```json
{
  "id": "string",
  "name": "string",
  "category": "string",
  "defaultAcquisition": "Rental | Purchase",
  "rentalPrice": "number (LKR per day)",
  "purchasePrice": "number | null (LKR outright buy)",
  "unitLabel": "string",
  "allowedEventTypes": ["Wedding", "Birthday Party", "University Event", "Corporate Event"],
  "supplierName": "string",
  "location": "string",
  "image": "string (URL)"
}
```

### 5.2 For M07 (Backend API Developer – JMM Tashmika)
Suggested REST endpoints for future backend integration:
- `POST /api/bundles/recommend`: Accepts `{ eventType, guestCount, budget }` and returns computed tiers.
- `GET /api/bundles/rules`: Fetches active scaling ratios and budget thresholds from server.
- `POST /api/bundles/save`: Saves user-configured bundle draft to their account profile.

### 5.3 For M08 (Database Developer – RACC Rajapaksha)
Suggested schema structure for saving customer bundles:
```json
{
  "_id": "ObjectId",
  "customerId": "Ref -> User",
  "eventType": "String",
  "guestCount": "Number",
  "budget": "Number",
  "selectedTier": "String (essential | standard | premium)",
  "items": [
    {
      "productId": "Ref -> Product",
      "quantity": "Number",
      "acquisitionMode": "String (Rental | Purchase)",
      "unitPrice": "Number",
      "lineSubtotal": "Number"
    }
  ],
  "totals": {
    "rentalSubtotal": "Number",
    "purchaseSubtotal": "Number",
    "totalPackageCost": "Number"
  },
  "estimatedSavings": "Number",
  "createdAt": "Timestamp"
}
```
