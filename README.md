# iChill

Interactive prototype of an operations workspace for data center critical facilities teams. The site, people, companies, readings and faults are fictional. Company and product names are invented.

## Run it

Open `index.html` in a browser. No server or install is needed.

## Change it

```
npm install
npm run build
```

This rebuilds `app.js` from `src/`, plus `preview.html`, a single self-contained file used to update the Claude artifact (not stored in git).

To test the main workflows and every screen in a browser:

```
npx playwright install chromium
npm test
```

Screenshots go to `test-output/`.

- `src/model.js`: equipment, telemetry, cooling and PUE calculations
- `src/store.js`: starting data and workflow actions
- `src/insights.js`: predictive insights and intervention projections
- `src/pages1.jsx`, `src/pages2.jsx`: the eight sections
- `src/ops.js`: response options, data coverage and failure impact
- `src/overview.jsx`: the overview, which adapts to operating state and role
- `src/risk.jsx`: comparing, approving, tracking and closing a response
- `src/topo.jsx`, `src/data.jsx`: system map and data sources
- `src/willis.jsx`: the simulated assistant
- `src/ui.jsx`, `src/style.css`: shared components and styling

State is kept in the browser session only. There is no backend and no external API.

## Working on it

`main` is the version testers see. Make changes on a branch such as `round-2`, run the build and tests, review the preview, then merge into `main`.
