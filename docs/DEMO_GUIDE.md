# A short walkthrough

For a timed presentation, use [the 4½-minute walkthrough](QUICK_WALKTHROUGH.md), or select **4-minute guide** inside either view. The in-app guide has eight steps and a shorter route of about 3 minutes. The examples below are optional practice before presenting.

Use the same browser for the customer and owner views. Keep Dataset 1, Dataset 2 and Demo store clearly separate when speaking.

## 1. Show the customer experience

“Customers can choose a sauce, check its heat level and add it to the cart. The cart calculates the price and discount. This checkout is a demo; it does not collect money.”

- Search for `Mango` or use a category filter.
- Open Mango Habanero and add two bottles.
- Open the cart. Apply `SOCIAL10`.
- Subtotal is $28.00, discount is $2.80, and shipping is $4.95. Total is $30.15.
- Continue to checkout. Select **Use sample details**.
- Choose demo pickup if you want the total to be $25.20.
- Place the demo order. Save a discovery answer after checkout.

## 2. Show the connection to the owner

“An accepted checkout becomes one order linked to one journey. The owner's dashboard reads that journey. The discovery answer helps us explain the order's source.”

- Select **See this order in owner analysis**.
- Check that **Demo store** is selected.
- Show the six KPIs and the record table.
- Open **Orders**, select the new order and move it from New to Preparing.
- Refresh the page to show that browser storage retains it.

## 3. Demonstrate digital tracking

“To collect digital evidence, we use a tagged campaign link. The source, medium and campaign fields travel into the customer journey.”

- Open **Evidence tools**.
- Keep `instagram`, `paid_social` and `winter_sauce`. Build the link.
- Select **Open tagged customer journey**.
- Place a new demo order using a code.
- Return to **Data Analysis → Demo store** and inspect its tag fields.

If you want a clean run, use **Data & methods → Reset demo store** before starting. This clears local cart, visits and orders only. Opening the customer store after a completed purchase starts a new journey, so additional visits may increase the journey denominator without adding sales.

## 4. Explain the fixed project results

“The fixed scenarios let us compare the baseline with a possible improved outcome. They are separate from the orders we just placed.”

Use **Before & after** to show:

| Metric | Dataset 1 | Dataset 2 |
| --- | ---: | ---: |
| Orders with Source Evidence | 19 | 38 |
| Digital Tracking Completeness | 60.02% | 100.00% |
| Discovery Response Coverage | 40.63% | 70.73% |
| Promo Code Conversion Rate | 0.12% | 0.23% |
| Net Revenue | $1,385.90 | $1,811.82 |
| Completed Sales | 32 | 41 |

“Orders with no source fall from 13 to 3. The revenue gap is $425.92 and comes from nine assumed additional orders. This is a synthetic scenario, so we cannot say that tracking alone caused the growth.”

## 5. Show one decision

Open **Data Analysis → Dataset 1** and choose **Unknown** under Evidence channel. It shows 13 orders and $592.68 net revenue without source evidence.

“The owner should improve source collection before making confident decisions about these sales. The evidence tools demonstrate that process.”

On the practice copy, save `Farmers Market` for `BASE-ORD-100005`. Evidence orders become 20 and discovery response coverage becomes 43.75%. Sales stay 32 and revenue stays $1,385.90. Reset the practice copy when finished.

## 6. Show the implementation

Open `commerce.js` for the checkout and stock rules, `core.js` for KPI formulas, and `tests/` for the checks. Describe AI support and the team's own contributions accurately. Read the code walkthrough before the presentation.

## Six KPI line charts

Open **Owner view → KPI Trends**. Compare scenarios or choose one dataset, inspect a period with its slider, and explain the changes under each chart. Choose wider reporting periods for small samples. Demo store uses only browser activity. Read [KPI_TRENDS.md](KPI_TRENDS.md) for a one-minute walkthrough.
