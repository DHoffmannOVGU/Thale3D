// node dump.cjs ../../site model.json: opens the page and writes the outer shape of every works hall that stands today, as triangles in
// the hall's own frame (x along the width, y up from the floor, z along the depth), with its place and turn. Needs Playwright.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const [dir, out] = process.argv.slice(2), TYPE = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.json': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml' };
const HALLS = ['museum', 'admin', 'sheet', 'vessel', 'engine', 'powder', 'vessel2', 'zehn', 'church', 'long', 'mft', 'btz', 'lantern'], SHEDS = [[-164, -88], [258, -380], [361.5, -284.5]];

(async () => {
  const server = http.createServer((q, r) => { const f = path.join(dir, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': TYPE[path.extname(f)] || 'application/octet-stream' }); r.end(b || ''); }); }).listen(0);
  const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 700, height: 500 } }); page.on('pageerror', e => console.error(e.message));
  await page.goto(`http://localhost:${server.address().port}/index.html#y2026`); await page.waitForFunction(() => window.ehw?.halls?.long, null, { timeout: 60000 });
  const model = await page.evaluate(([HALLS, SHEDS]) => {
    const { halls, sheds, THREE } = ehw, model = {};
    const add = (name, g) => {
      g.updateMatrixWorld(true); const E = g.matrixWorld.elements, inv = g.matrixWorld.clone().invert(), t = [], v = new THREE.Vector3();
      const walk = (o, seen) => { seen = seen && (o === g || o.visible); if (!seen || o.userData.trees) return; if (o.isMesh && !o.isInstancedMesh) { const P = o.geometry.attributes.position, I = o.geometry.index, m = inv.clone().multiply(o.matrixWorld); for (let i = 0; i < (I || P).count; i++) { v.fromBufferAttribute(P, I ? I.getX(i) : i).applyMatrix4(m); t.push(+v.x.toFixed(2), +v.y.toFixed(2), +v.z.toFixed(2)); } } o.children.forEach(c => walk(c, seen)); };
      walk(g, true); model[name] = { p: [E[12], E[14]], x: [E[0], E[2]], z: [E[8], E[10]], size: g.userData.b.wdh.slice(0, 2), t };
    };
    for (const k of HALLS) add(k, halls[k]);
    for (const g of sheds) { const p = g.userData.b.p; if (SHEDS.some(s => s[0] === p[0] && s[1] === p[1])) add('shed ' + p[0], g); }
    return model;
  }, [HALLS, SHEDS]);
  fs.writeFileSync(out, JSON.stringify(model)); await browser.close(); server.close();
})();
