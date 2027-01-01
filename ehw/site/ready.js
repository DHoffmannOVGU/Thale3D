// Lets the graphics card prepare the surfaces of new things side by side while the page stays quick to touch. Without it the first picture
// of every new surface stops the page until the card has translated its program: seconds on a first visit, above all under Windows.
// A new thing is left out of the picture until its surface is ready, mostly for a fraction of a second. What has been drawn once never goes missing.
let ren = null, stage = [], on = false, live = false, tell = null, timer = 0, drawn = 0; const ready = new WeakMap(), shown = new WeakSet(), fresh = [], waiting = new Map(); // waiting: surface -> its kinds
const pause = ms => new Promise(r => setTimeout(r, ms));

// One surface needs a program of its own for each kind of thing that wears it
const kind = o => { const c = o.geometry?.attributes?.color; return (o.isInstancedMesh ? 1 : 0) | (o.instanceColor ? 2 : 0) | (c ? 4 : 0) | (c?.itemSize === 4 ? 8 : 0) | (o.isPoints ? 16 : 0) | (o.isLine ? 32 : 0) | (o.isSprite ? 64 : 0); };
const known = (m, k) => ready.get(m)?.has(k), keep = (m, k) => (ready.get(m) || ready.set(m, new Set()).get(m)).add(k);
const done = m => { const p = ren.properties.get(m).programs; if (!p) return true; for (const q of p.values()) if (!q.isReady()) return false; return true; };
function order(list, cam, scene) { // starts the work on the card and does not wait for it
  const all = new Set(list.map(l => l[0])); ren.compile({ traverse: f => all.forEach(f), traverseVisible() {} }, cam, scene);
  for (const [o, m] of list) (waiting.get(m) || waiting.set(m, new Set()).get(m)).add(kind(o)); timer ||= setTimeout(look, 8);
}
function look() { timer = 0; let some = false; for (const [m, ks] of waiting) if (done(m)) { ks.forEach(k => keep(m, k)); waiting.delete(m); some = true; } if (waiting.size) timer = setTimeout(look, 16); if (some) tell(); }

// r, cam, scene: the main picture. again(): called when something has become ready and a new picture is due
export function start(r, cam, scene, again) {
  ren = r; stage = [cam, scene]; tell = again; const draw = ren.renderBufferDirect;
  ren.renderBufferDirect = function (cam, scene, geometry, material, o, group) {
    if (on && scene && !shown.has(o)) { const k = kind(o); if (!known(material, k)) { if (!waiting.get(material)?.has(k)) fresh.push([o, material]); return; } shown.add(o); }
    draw.call(ren, cam, scene, geometry, material, o, group);
  };
}
// Draws the main picture. wait: false for a single picture that has to be whole at once, as in tests
export function picture(wait) { const [cam, scene] = stage; live = on = wait; try { ren.render(scene, cam); } finally { on = false; } drawn++; if (fresh.length) order(fresh.splice(0), cam, scene); }
// Resolves when a new picture with all its parts has been drawn, at the latest after ten seconds
export async function whole() { const n = drawn, end = performance.now() + 10000; while ((drawn < n + 2 || waiting.size) && performance.now() < end) await pause(16); }
// Resolves when the surfaces of an object can be drawn at once: for what takes the place of something that is taken away
export async function prepare(root) {
  if (!live) return; const list = []; root.traverse(o => { if (o.material && !Array.isArray(o.material) && !known(o.material, kind(o)) && !waiting.get(o.material)?.has(kind(o))) list.push([o, o.material]); });
  if (list.length) order(list, ...stage); const all = new Set(); root.traverse(o => { if (o.material) all.add(o.material); }); for (const end = performance.now() + 10000; [...all].some(m => waiting.has(m)) && performance.now() < end;) await pause(16);
}
