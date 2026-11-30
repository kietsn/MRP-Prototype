# Prototype architecture

The current implementation is a static HTML, CSS and JavaScript application. It has two views and shared calculation rules.

```mermaid
flowchart TD
  A[Customer store] --> B[Commerce rules]
  B --> C[Browser demo records]
  C --> D[Owner orders and analysis]
  E[Fixed synthetic datasets] --> D
  G[Owner promo codes] --> B
  C --> G
  D --> H[CSV exports]
```

## Components

- **Customer UI:** `storefront.js` renders browsing, product details, cart, checkout, receipt, order history and discovery question.
- **Owner UI:** `owner.js` renders overview, orders, KPI Trends, Data Analysis, comparison, evidence tools and methods.
- **Business rules:** `commerce.js` maintains the example product catalogue, validates cart quantities and checkout, calculates amounts in integer cents and updates orders.
- **Measurement rules:** `core.js` checks tag completeness and discovery answers, computes the six KPIs and assigns channel credit.
- **Controller:** `app.js` connects UI actions to the rules, chooses the route and saves local state.
- **Display helpers:** `ui.js` formats numbers, escapes user text and renders charts and original SVG product illustrations.
- **Presentation:** `styles.css` provides desktop and narrow-screen layouts.

- **Trend calculations:** `dist/trends.js` groups dated records and calculates period KPIs using `core.js`.
- **Trend charts and stories:** `dist/trend-dashboard.js` renders six SVG line charts, point details and computed explanations. `dist/trends.css` provides their responsive layout.
- **Render deployment:** `render.yaml` publishes `dist/` as a Static Site. No API server or shared database is added.

All browser source files are under `dist/`.

## Storage boundaries

| Data | Where it lives | What changes it |
| --- | --- | --- |
| Fixed Dataset 1 and Dataset 2 | JavaScript data file and CSV downloads | No UI action |
| Demo cart, journeys and orders | localStorage key `spend-pray-commerce-v1` | Shopping, answers, status updates or demo reset |
| Promo codes | Stored with browser demo records | Owners create codes in Evidence tools. Checkout records each redemption. |

All local storage is specific to the browser and website origin. It is not a secure database. The customer and owner switches do not authenticate users. No real checkout, tracking pixel, email service or payment API is connected. When browser storage is unavailable, state lasts in memory until the tab is closed or refreshed.

## Data contract

Each analysis row represents one journey and has the same 30 fields as the fixed datasets. A completed order has one order ID. Non-buyers remain in the digital denominator. Customer contact details are held in the demo order object; analysis CSVs contain journey fields, not the contact details. Order summary exports also omit contact details.

Prices and discounts use integer cents in the shopping flow. Conversion into dollar fields happens when the journey is updated. Revenue charts and KPIs exclude shipping and tax. Cancellation keeps the order record but clears its sale fields in the analysis journey.

## What is simulated

Products, prices, stock and order delivery are examples. An accepted demo checkout is counted as a sale unless cancelled. Scenario sales increases are assumptions, not measured business impact. The static site does not enforce stock across devices or simultaneous users. A real launch must enforce prices, inventory and permissions on a server.
