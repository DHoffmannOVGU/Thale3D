// node land.cjs ../../site land.json: writes what trees.py needs to know from the page: land cover and ground on a grid of 8 m, and for
// the town on a grid of 4 m whether a point lies west of the Bode (1), in the works yard (2) or on a street (4). Needs Playwright.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const [dir, out] = process.argv.slice(2), TYPE = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css' };

(async () => {
  const server = http.createServer((q, r) => { const f = path.join(dir, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': TYPE[path.extname(f)] || 'application/octet-stream' }); r.end(b || ''); }); }).listen(0);
  const browser = await chromium.launch(), page = await browser.newPage(); page.on('pageerror', e => console.error(e.message));
  await page.goto(`http://localhost:${server.address().port}/index.html#y2026`); await page.waitForFunction(() => window.ehw?.halls?.long, null, { timeout: 60000 });
  const land = await page.evaluate(async () => {
    const T = await import('./terrain.js'), G = await import('./geo.js'), Y = await import('./yard.js'), R = await import('./terrain-data.js'), cover = [], ground = [], town = [];
    for (let z = -3196; z < 3200; z += 8) for (let x = -3196; x < 3200; x += 8) { cover.push(T.cover(x, z)); ground.push(+T.ground(x, z).toFixed(1)); }
    for (let z = -898; z < 600; z += 4) for (let x = -478; x < 1220; x += 4) town.push((G.west(x, z) ? 1 : 0) | (Y.inYard(x, z) ? 2 : 0) | (T.onStreet(x, z) ? 4 : 0));
    return { cover, ground, town, rocks: R.ROCKS.map(r => [...r]), houses: [...G.HOUSES, ...G.NEW, ...G.WESTSIDE, ...G.CENTRE], lawn: G.PARK.lawn, river: G.RIVER };
  });
  fs.writeFileSync(out, JSON.stringify(land)); await browser.close(); server.close();
})();
