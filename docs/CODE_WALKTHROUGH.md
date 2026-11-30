# How to explain the code

## The short explanation

“The prototype has two connected views. A customer can choose a product, use a cart and place a demo order. The owner can manage the order and analyze the source data. JavaScript handles the rules, and local browser storage keeps the demo records. Our two fixed synthetic datasets are separate.”

## Follow one customer order

1. **`app.js` reads the page route.** A URL ending in `#shop` opens the store. `#owner/analysis` opens the Data Analysis tab. `storefront.js` and `owner.js` create the page content.
2. **`commerce.js → beginJourney()` creates a visit.** It reads `utm_source`, `utm_medium` and `utm_campaign` from the URL. Viewing another store page with the same active campaign reuses that journey. A new campaign or a new visit after checkout creates another journey.
3. **`updateCart()` checks quantity.** A product must exist. Quantity must be a whole number, no more than 10 of that product, and within remaining demo stock.
4. **`totals()` calculates the price in cents.** Products have integer cent prices. Each code applies its configured percentage. The four starter codes give 10% off. Pickup is free. Shipping is $4.95 unless product net value is at least $35. The prototype has no tax calculation.
5. **`checkout()` validates the form and creates the order.** The order points to one journey. It fills the journey's order ID, converted flag, units and revenue fields. It clears the cart. No payment service is called.
6. **`updateAnswer()` adds a discovery answer.** This can improve source evidence, but it does not create another sale or change revenue.
7. **`core.js → kpis()` calculates the six metrics.** The owner selects Demo store to analyze these browser journeys.
8. **`app.js` saves the state to localStorage.** Refreshing the same site in the same browser retains the demo. Another device or domain has separate storage.

## File responsibilities

| File | What to show when asked |
| --- | --- |
| `commerce.js` | Product catalogue and business rules for cart, totals, checkout, stock and status |
| `core.js` | The six metric formulas, tag rules and source priority |
| `app.js` | The event handler connecting a button or form to its function |
| `owner.js` | Dataset selection, filters, tables and the analysis screen |
| `storefront.js` | Product, cart, checkout and survey screens |
| `ui.js` | Money/percentage display, escaping, charts and bottle SVG artwork |
| `tests/commerce.test.cjs` | Examples proving the cart, checkout and status rules |
| `tests/core.test.cjs` | Examples proving KPI counts and comparison values |
| `tools/check_data.py` | Independent checks of files, record rules and scenario reproduction |

These are readable JavaScript source files. The logic is the prototype's business layer. It is **not a server backend**.

## The six rules in simple words

| KPI | Rule |
| --- | --- |
| Orders with Source Evidence | Count completed orders with complete digital tags OR a valid answer. Count an order only once. |
| Digital Tracking Completeness | Tagged digital journeys / all eligible digital journeys × 100. |
| Discovery Response Coverage | Valid discovery answers on completed orders / all completed orders × 100. |
| Promo Code Conversion Rate | Digital completed orders with a code / all eligible digital journeys × 100. This is a proxy. |
| Net Revenue | Sum product gross revenue − discounts. Shipping, tax and costs are excluded. |
| Completed Sales | Count unique completed order IDs. Cancelled demo orders are excluded. |

Eligible digital platforms are Instagram, Facebook and TikTok. Complete tags need a source matching the platform, a `paid_social` or `influencer` medium, and a non-empty campaign name. Valid answers are the four project channels. “Other”, “Don’t recall” and no answer are not valid numerator entries. A zero denominator is displayed as N/A.

For the main channel chart, complete tags take priority over an answer. If neither is available, the order stays Unknown. Both signals remain in the record, so the team can inspect a difference. A discount code alone does not establish source evidence. Synthetic first-touch, last-touch and linear credit models are optional teaching views for the fixed datasets.

## Order status and stock

An accepted checkout starts as New and counts as a demo completed sale. The owner can move it to Preparing and then Shipped. Before shipping, the owner can cancel it. Cancellation restores inventory and removes its order and money fields from the analysis journey. The order remains in the order list as a cancellation record. Shipped and cancelled orders cannot be reopened.

## Fixed scenarios versus working data

`data.js`, `data/Dataset1.csv` and `data/Dataset2.csv` are the fixed source data. Checkout never writes to those files. Demo store data use different browser records and IDs beginning with `DEMO`. Evidence tools tracks promo codes against demo orders.

Dataset 1 has 32 orders and $1,385.90 net revenue. Dataset 2 has 41 orders and $1,811.82. Nine assumed orders explain the $425.92 gap. Tracking helps explain sources; this synthetic comparison does not prove that tracking caused sales growth.

## Questions you should be ready for

**Where is the backend?** This version runs entirely in the browser. `commerce.js` and `core.js` contain the rules. There is no server API or database yet.

**What happens when someone uses another device?** They get a separate demo store. The fixed scenarios are the same, but local orders are not shared.

**How did AI help?** ChatGPT helped implement and document the prototype and checks. Explain the team's actual review, decisions, analysis and changes. Do not claim work or tests the team has not personally completed.

**What would a real launch need?** A server, database, authentication, server-side price and stock validation, payment integration, shipping integration and appropriate privacy controls.

## Explain the new time charts

The browser files now live under `dist/`. `trends.js` groups existing records into periods, calls the same `core.js` formulas, and exports those values. `trend-dashboard.js` draws the six lines and calculates descriptions from actual changes. The owner can use the slider, inspect denominators, change the reporting period, and compare the two fixed scenarios. See [KPI_TRENDS.md](KPI_TRENDS.md) for the rules and a short presentation walkthrough.
