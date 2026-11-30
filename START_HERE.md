# Start here

1. Extract `Team3_Prototype_GitHub_Project.zip` and open the `team3-marketing-evidence` folder.
2. With Node.js 20 or newer installed, run `npm start` in that folder. Open `http://localhost:8000/`. You can also open the root `index.html` for a quick preview.
3. Select **4-minute guide** from the owner menu, then **Start the full walkthrough** for a 4½-minute customer-and-owner demo. Use Next, Back, Hide instructions or ×. A quick tour takes about 3 minutes. The downloadable guide is in `docs/QUICK_WALKTHROUGH.md`.
4. For a closer look afterwards, select **Owner view → KPI Trends**. All six line charts appear together.
5. Start with **Compare Dataset 1 & 2**. The brown dashed line is the baseline; the green line is the simulated outcome.
6. Move a chart’s period slider or tap its points. Read the exact dates, counts and percentages below the line.
7. Read **What changed?**, **What should the owner do?**, and the formula.
8. Choose Dataset 1 or Dataset 2 to inspect rises and falls within one scenario. Change Time detail for a wider period or filter the evidence channel.
9. Use **Export chart data** to download the displayed period values. The full table is at the bottom of the page.
10. Return to Customer view, add a product, apply `SOCIAL10`, use the sample checkout details and place a demo order. Answer the discovery question.
11. Open **KPI Trends → Demo store** to see browser activity. The fixed datasets remain separate.

To host it, follow [docs/GITHUB_SETUP.md](docs/GITHUB_SETUP.md), then [docs/RENDER_DEPLOY.md](docs/RENDER_DEPLOY.md). The Render service type is **Static Site**, the build command is `npm test && npm run build`, and the publish directory is `dist`.

This is a classroom demo. No real payment or shipment is processed. Browser orders are not shared with other devices. Share the actual Render URL after deployment; do not submit a localhost URL.
