# Holy Fuego — store, owner workspace and KPI trends

A classroom e-commerce prototype for Team 3’s Master’s Project. Customers can browse six products, use a cart, apply a discount and place a simulated order. Owners can manage demo orders and explore six KPI line charts.

## Take the 4½-minute tour

Select **4-minute guide** in the owner menu, then **Start the full walkthrough**. Eight short steps follow a customer order into the owner workspace. A small guide stays available with Next, Back, hide and exit controls. There is also a shorter route of about 3 minutes.

The tour covers shopping, checkout, order management, all six KPI charts, detailed analysis, the scenario comparison and evidence tools. Read or download [the timed walkthrough](docs/QUICK_WALKTHROUGH.md). The tour starts a tagged visit; it does not automatically place orders or change their status.

## Start with the charts

Open **Owner view → KPI Trends**. The page contains a line chart for every agreed project KPI, plus:

- Dataset 1, Dataset 2, a comparison of both, and browser demo activity.
- 20, 10 or 5 reporting periods for fixed scenarios; daily or weekly demo views.
- A period slider and clickable chart points with dates and numerator/denominator details.
- Calculated descriptions of rises, falls, the largest changes and limited samples.
- An owner action and formula for each KPI.
- Evidence-channel filtering, an exact-value table and a CSV export.

The comparison aligns the first period of each scenario, then the second, and so on. The datasets cover different dates. Labels explain this; the lines do not imply measured business results or a causal effect.

## Run locally

Node.js 20 or newer:

```sh
npm start
```

Open `http://localhost:8000/`. No npm installation is required. Alternatively:

```sh
python3 -m http.server 8000 --directory dist
```

Opening the root `index.html` also forwards to the application, but a local server gives more consistent browser storage.

## GitHub and Render

Upload this project folder’s **contents**, including `dist/`, `tests/`, `tools/`, `scenario/`, `package.json` and `render.yaml`, to a GitHub repository.

Create a **Static Site** on Render connected to that repository:

| Setting | Value |
| --- | --- |
| Root directory | Leave blank |
| Build command | `npm test && npm run build` |
| Publish directory | `dist` |
| Start command | Not used for a Static Site |
| Environment variables | None needed |

The included `render.yaml` provides the same configuration for a Blueprint. See [the complete Render guide](docs/RENDER_DEPLOY.md) and [GitHub setup](docs/GITHUB_SETUP.md).

## Project structure

| Path | Purpose |
| --- | --- |
| `dist/index.html` | Application entry point |
| `dist/storefront.js` | Customer shop, cart, checkout and orders |
| `dist/commerce.js` | Prices, inventory, checkout and order status rules |
| `dist/core.js` | Six KPI formulas and source-evidence rules |
| `dist/trends.js` | Period grouping, comparisons and export values |
| `dist/trend-dashboard.js` | Six SVG line charts, point inspection and calculated stories |
| `dist/owner.js` | Owner navigation, order management and analysis |
| `dist/app.js` | Page routing, UI events and browser storage |
| `dist/walkthrough.js`, `dist/walkthrough.css` | Timed guide page and customer/owner tour controls |
| `dist/QUICK_WALKTHROUGH.md` | Downloadable guide, also available under `docs/` |
| `dist/styles.css`, `dist/trends.css` | Responsive layouts |
| `dist/data.js`, `dist/data/` | Fixed synthetic records and download files |
| `tests/` | 43 automated tests |
| `scenario/` | Reproducible scenario files and mapping |
| `tools/check_data.py` | Independent checks of records and fixed file hashes |
| `render.yaml` | Render Static Site configuration |
| `.github/workflows/check.yml` | Optional GitHub automated checks |

## Validate

```sh
npm test
npm run build
python3 tools/check_data.py
```

The first command runs the automated tests. The second checks deployable assets and JavaScript syntax. The third checks all 3,000 records, preserves the fixed file hashes, and reproduces the scenario calculations.

## Understand the data

- **Dataset 1 and Dataset 2** are fixed synthetic coursework scenarios. Shopping and filters do not edit them.
- **Demo store** data come from visits and orders in the current browser.
- **Promo codes** are saved in the demo store. Evidence tools shows uses, discounts and net product sales for each code.

The six KPIs are Orders with Source Evidence, Digital Tracking Completeness, Discovery Response Coverage, Promo Code Conversion Rate, Net Revenue and Completed Sales. The first KPI is an order count; source coverage is also shown in its point details. Rate totals use the full numerator and denominator, not the average of period percentages. A missing denominator produces N/A and a gap in the line.

## Scope

This is a browser-based prototype. Payments, shipping and products are demonstrations. There is no server API, shared database or secure owner login. Customer and owner activity share local storage only within the same browser and site address. Deploying on Render does not add a backend. This version uses Render’s Static Site hosting.

This is an AI-assisted implementation. Keep [AI_ASSISTANCE.md](AI_ASSISTANCE.md), review the calculations and explain the team’s actual contribution. A GitHub repository provides inspectable code; it does not prove unaided authorship.

Read [the demo guide](docs/DEMO_GUIDE.md), [KPI trend guide](docs/KPI_TRENDS.md), [architecture](docs/ARCHITECTURE.md) and [verification record](docs/VERIFICATION.md).
