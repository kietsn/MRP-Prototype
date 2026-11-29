# Verification record

This package was checked as an interactive browser prototype. These checks do not make it a production commerce system.

## Automated checks

Run `npm test` with Node.js 20+.

**42 tests passed:** 14 commerce tests, 13 analysis tests and 15 trend tests. They cover quantity limits, stock availability, code normalization, discount calculation, shipping thresholds, journey reuse, checkout validation, order-to-journey fields, survey updates, cancellation, allowed status changes, KPI counts and denominators, source priority, channel credit totals, period totals and CSV quoting.

Run `python3 tools/check_data.py` with Python 3.

**All data checks passed:** four fixed files match their SHA-256 snapshots; both CSVs, browser records and scenario records agree; each dataset has 1,500 rows and 30 fields; order IDs and money reconcile; the seeded scenario and nine-order revenue bridge reproduce exactly. No dataset is changed by this command.

## Browser checks

The customer and owner screens were checked in the browser. Verified flows include:

- Product selection, quantity, cart and discount calculation.
- Sample checkout, shipping and pickup totals, confirmation and discovery answer.
- New orders and answers appearing in Demo store analysis.
- Tagged campaign link opening a customer journey and retaining campaign fields on the order.
- Order status updates and persistence after reload.
- Cancellation excluding a sale from the KPIs and restoring stock.
- Dataset 1 channel filtering: Unknown gives 13 orders and $592.68 net revenue.
- The fixed Data Analysis view displaying the six expected baseline KPI values.
- Customer and owner layouts at a 390-pixel frame width, with no document-wide horizontal overflow.
- Desktop storefront horizontal overflow checked after the layout correction.

App logic and fixed data tests do not test real payment, delivery, account security or multi-user stock. Those services are not implemented. UI checks use sample data.

## KPI Trends update — November 28, 2026

The 15 new tests cover full period partitioning, the existing period contract, totals and weighted rates, channel subsets, separate scenario dates, N/A gaps, daily/weekly demo windows, period exports, six chart renderings, computed narratives and unchanged data. `npm run build` verifies JavaScript syntax and deployable files.

Browser checks completed: six line charts rendered; the keyboard period slider updated dates and values; Dataset 1 + 10 periods + Unknown reconciled to $592.68; demo-store daily and weekly views responded to filters; the existing active demo sale appeared with one completed order; reset restored the comparison; CSV export produced a download. The customer-to-owner navigation and corrected heat labels were also checked. A 390-pixel phone frame displayed the charts and stories in one column without page-wide horizontal overflow; KPI jump navigation also worked.

The Render configuration is prepared from official Static Site and Blueprint guidance. No deployment in the user’s Render account or creation of a GitHub repository is implied by this package.

## Guided walkthrough update — November 28, 2026

The full guide has eight steps with a total suggested time of 4 minutes 30 seconds. A six-step quick route is also available. Both the customer header and owner menu link to the guide.

Browser checks completed: the full tour opened a tagged customer visit; product selection, cart discount, sample checkout and discovery answer worked while the guide stayed visible; the order appeared in the owner view with the `guided_demo` campaign; its status changed to Preparing; Next opened KPI Trends, Demo store analysis, the scenario comparison and evidence tools; the link builder worked; Finish showed the completion message. The quick route, Back, hide, exit and guide download controls were also checked. The guide does not automatically place an order, change its status or edit source evidence.

All 42 existing automated tests passed. The build checks include the new downloadable guide, and the independent data checks still pass with all four fixed files unchanged.
