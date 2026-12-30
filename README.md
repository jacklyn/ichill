# iChill

Interactive prototype of an operations workspace for data center critical facilities teams. The site, people, companies, readings and faults are fictional. Company and product names are invented.

## Run it

Open `index.html` in a browser. No server or install is needed.

## Change it

```
npm install
npm run build
```

This rebuilds `app.js` from `src/`.

- `src/model.js`: equipment, telemetry, cooling and PUE calculations
- `src/store.js`: starting data and workflow actions
- `src/insights.js`: predictive insights and intervention projections
- `src/pages1.jsx`, `src/pages2.jsx`: the eight sections
- `src/willis.jsx`: the simulated assistant
- `src/ui.jsx`, `src/style.css`: shared components and styling

State is kept in the browser session only. There is no backend and no external API.
