// Writes heights of the level ground of the model, every 10 m, for fit.py. Serve ehw/site first, then: node heights.cjs http://localhost:8123 heights.json
const { chromium } = require('playwright'), fs = require('fs'), [, , url, out] = process.argv;
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 300, height: 200 } });
  await p.goto(url + '/?manual#map', { waitUntil: 'domcontentloaded' }); await p.waitForFunction(() => window.thale, null, { timeout: 180000 });
  fs.writeFileSync(out, JSON.stringify(await p.evaluate(async () => {
    const t = await import('./terrain.js'), x0 = -1300, z0 = -1500, s = 10, n = 320, H = [];
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) H.push(+t.flatland(x0 + i * s, z0 + j * s).toFixed(1));
    return { x0, z0, s, n, H };
  }))); await b.close();
})();
