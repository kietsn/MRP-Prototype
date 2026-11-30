# How to explain the six KPI trend charts

## The simple explanation

“Each point shows the KPI for one reporting period. We can see when the result rose or fell. Selecting a point shows the dates and the records behind it. The text explains the change and suggests what the owner should check next.”

## What each chart tells the owner

| KPI | Story to look for | Useful next action |
| --- | --- | --- |
| Orders with Source Evidence | How many completed orders can be connected to valid source evidence? | Review missing sources and compare the count with total orders. |
| Digital Tracking Completeness | Do digital visits keep complete campaign tags over time? | Fix broken source, medium or campaign fields. |
| Discovery Response Coverage | Are buyers providing valid discovery answers? | Make the question clear and easy to answer. |
| Promo Code Conversion Rate | How often does a digital journey end in a code order? | Check sample size, discounts and net revenue. |
| Net Revenue | Which periods bring more or less product revenue? | Compare completed sales, order size and discounts. |
| Completed Sales | In which periods do more or fewer orders occur? | Review visits and the checkout journey. |

## Reading the comparison

Dataset 1 contains January 1, 2025–August 30, 2026. Dataset 2 contains August 31, 2026–April 28, 2028. These are synthetic scenario dates, including planned dates, not observed business history.

Both windows contain 607 days. The default view divides each window into 10 consecutive periods of 60–61 days. P1 compares the first period of each window; it does not mean the same calendar dates. Choose 20 periods for more detail or 5 for a wider view. Exact date ranges appear under every chart and in the data table.

The chart lines show the period values. The large number above a chart is the whole-selection value for Dataset 2, with its difference from Dataset 1. It is not the final plotted point. Single-scenario views show that scenario’s total and its latest period change.

## Calculation details

- `core.js → kpis()` remains the source of the six formulas.
- `trends.js → boundaries()` creates reporting windows from the records’ dates.
- `series()` calculates the KPIs separately inside each period.
- `makeView()` applies the selected evidence-channel filter, creates the lines and calculates overall totals.
- Overall percentages use total counts. They are not averages of period percentages.
- A zero denominator gives N/A. The chart leaves a gap instead of displaying a false zero or joining across it.
- Count and revenue zeros remain visible.
- `trend-dashboard.js → narrative()` finds actual adjacent-period rises/falls or differences between matched scenario periods.
- `exportRows()` supplies the same period values and denominators to the CSV.

Only two digital code orders occur in Dataset 2. The promo chart therefore has sparse activity. The app states this limitation instead of making a stronger conclusion. Tracking completeness is 100% throughout Dataset 2 because every eligible digital journey has complete tags in that scenario; a flat line is the correct result.

Evidence-channel filters use available evidence, not the hidden synthetic marketing label. This changes the population and denominator. Use All channels to discuss whole-store tracking completeness.

## Browser demo

Demo store displays the latest 30 calendar days or 12 consecutive seven-day periods ending on its latest activity date. Dates without orders show zero sales; rates without eligible records show N/A. Demo activity is kept separate from both fixed scenarios.

## Demonstrate it in about one minute

1. Open Owner view → KPI Trends.
2. Point to the six metrics and the two scenario colours.
3. Move the Digital Tracking slider and explain the tagged/eligible journey counts.
4. Open Net Revenue, select a period and compare its values with Completed Sales.
5. Choose Dataset 1 alone to show actual rises and falls within that scenario.
6. Export the chart data and show the calculation formula if asked.

The graphs support decisions and questions. They do not prove that tracking caused sales growth, and net revenue is not profit.
