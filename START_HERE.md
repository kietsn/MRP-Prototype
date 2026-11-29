# Start here

1. Extract `Team3_Prototype_GitHub_Project.zip` and open the `team3-marketing-evidence` folder.
2. With Node.js 20 or newer installed, run `npm start` in that folder. Open `http://localhost:8000/`. You can also open the root `index.html` for a quick preview.
3. Select **Owner view → KPI Trends**. All six line charts appear together.
4. Start with **Compare Dataset 1 & 2**. The brown dashed line is the baseline; the green line is the simulated outcome.
5. Move a chart’s period slider or tap its points. Read the exact dates, counts and percentages below the line.
6. Read **What changed?**, **What should the owner do?**, and the formula.
7. Choose Dataset 1 or Dataset 2 to inspect rises and falls within one scenario. Change Time detail for a wider period or filter the evidence channel.
8. Use **Export chart data** to download the displayed period values. The full table is at the bottom of the page.
9. Return to Customer view, add a product, apply `SOCIAL10`, use the sample checkout details and place a demo order. Answer the discovery question.
10. Open **KPI Trends → Demo store** to see browser activity. The fixed datasets remain separate.

To host it, follow [docs/GITHUB_SETUP.md](docs/GITHUB_SETUP.md), then [docs/RENDER_DEPLOY.md](docs/RENDER_DEPLOY.md). The Render service type is **Static Site**, the build command is `npm test && npm run build`, and the publish directory is `dist`.

This is a classroom demo. No real payment or shipment is processed. Browser orders are not shared with other devices. Share the actual Render URL after deployment; do not submit a localhost URL.
