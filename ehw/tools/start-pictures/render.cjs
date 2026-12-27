// Renders the pictures of the ironworks for the start page: the same view in four years. Run it again when the works model changes.
// 1. python3 -m http.server 8123 --directory ehw/site    2. node ehw/tools/start-pictures/render.cjs <output folder>    (needs Playwright)
// 3. Convert to WebP, quality 68, into ehw/site/start/.
const { chromium } = require('playwright'), out = process.argv[2] || '.';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const one = async y => {
    const p = await b.newPage({ viewport: { width: 1400, height: 940 } }); await p.goto('http://localhost:8123/?manual#y' + y); await p.waitForFunction(() => window.ehw, null, { timeout: 80000 });
    await p.addStyleTag({ content: 'header,#tabs{display:none!important}#stage>:not(canvas){visibility:hidden!important}' }); await p.waitForTimeout(500);
    await p.evaluate(async () => { const { goto, land } = await import('./world.js'); goto(140, 0, -215, [-.5, .42, .9], 860, 0); land.tags.visible = false; ehw.cam.clearViewOffset(); for (let i = 0; i < 3; i++) thale.frame(.5); });
    await p.screenshot({ path: `${out}/works-${y}.png` }); await p.close();
  };
  await Promise.all([one(1880), one(1912)]); await Promise.all([one(1985), one(2026)]); await b.close();
})();
