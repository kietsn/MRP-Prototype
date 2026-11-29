# Host the project on Render

This package runs as a **Static Site**. It serves the customer shop and owner dashboard from the `dist/` folder. No database, payment service, environment variable or server start command is needed for this browser prototype.

## Before deployment

Upload the extracted project contents to GitHub using [GITHUB_SETUP.md](GITHUB_SETUP.md). Confirm that the repository root contains `package.json`, `render.yaml`, `tests/`, `tools/` and `dist/`.

## Recommended: create a Static Site

1. Sign in to Render.
2. Choose **New → Static Site**.
3. Connect your GitHub repository. If requested, allow Render access to this repository.
4. Enter a site name such as `spend-and-pray-kpi-trends`. Render may require a different available name.
5. Use these exact project settings:

| Setting | Value |
| --- | --- |
| Branch | The branch containing your files, normally `main` |
| Root directory | Leave blank |
| Build command | `npm test && npm run build` |
| Publish directory | `dist` |
| Environment variables | Leave empty |

6. Create/deploy the Static Site and wait for the deployment to succeed.
7. Open the exact `onrender.com` URL shown by Render. Select **Owner view → KPI Trends**.
8. Check the comparison, a period slider, the channel filter and CSV export. Place a sample customer order and view it under Demo store.

Do not select a Python or Node Web Service for this package. The included Node server is an optional local preview helper; the published application is static.

## Alternative: use the Blueprint

Choose **New → Blueprint**, connect the same repository and use its root `render.yaml`. It defines one web service with `runtime: static`, the test/build command and `staticPublishPath: ./dist`. The Blueprint does not request a paid database or a compute plan.

## Updating the site

Commit and push changes to the connected branch. Render can deploy from that branch automatically when auto-deploy is enabled. The repository’s `dist/` files are the application; keep its data downloads with it.

## Common problems

- **package.json not found:** The project is inside an extra folder. Move the contents to the repository root, or set Root directory to that folder.
- **Page missing after deploy:** Publish directory must be `dist`, which contains `index.html`.
- **Tests missing:** Upload `tests/`, `tools/` and `scenario/`, not only the website files.
- **No demo orders on another device:** Expected. Orders use local browser storage. The synthetic datasets are identical across visitors.
- **Nothing in Demo store:** Browse the customer shop and place a sample order first. The fixed Dataset 1/2 views are already populated.
- **Owner login missing:** Expected. This prototype uses a visible owner/customer switch, not secure authentication.

Render hosting does not turn local storage into a shared backend. Use sample customer details; no real payments or shipments are processed.

Official references checked for this package: [Static Sites](https://render.com/docs/static-sites), [Your first deploy](https://render.com/docs/your-first-deploy), and [Blueprint YAML reference](https://render.com/docs/blueprint-spec).
