// Builds app.js (used by index.html) and preview.html (one self-contained file for the Claude artifact).
const fs = require('fs'), path = require('path'), esbuild = require('esbuild');
const root = path.join(__dirname, '..'), at = f => path.join(root, f);
esbuild.buildSync({
  entryPoints: [at('src/app.jsx')], outfile: at('app.js'), bundle: true, minify: true, jsx: 'automatic', target: 'es2022',
  define: { 'process.env.NODE_ENV': '"production"' }, logLevel: 'warning', nodePaths: (process.env.NODE_PATH || '').split(path.delimiter).filter(Boolean),
});
const css = fs.readFileSync(at('src/style.css'), 'utf8'), js = fs.readFileSync(at('app.js'), 'utf8').replaceAll('</script', '<\\/script');
const labels = fs.readFileSync(at('index.html'), 'utf8').match(/<script>(new MutationObserver[\s\S]*?)<\/script>/)[1];
fs.writeFileSync(at('preview.html'), `<title>iChill</title>
<meta name="claude:viewport-fit-sides" content="cover">
<meta name="claude:search" content="Interactive prototype of iChill, an operations workspace for data center critical facilities teams. People review a shift briefing, investigate predictive insights, compare response options, complete equipment rounds, track service and ask the Willis assistant. Blue, white and gray enterprise app with a sidebar, charts, tables and detail drawers. Similar to a BMS, DCIM or CMMS dashboard.">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Public+Sans:wght@400..750&display=swap">
<style>${css}</style>
<div id="root"></div>
<script>${labels}</script>
<script>${js}</script>
`);
console.log('Built app.js and preview.html');
