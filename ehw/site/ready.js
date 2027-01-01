// Lets the graphics card prepare the surfaces of new things side by side while the page stays quick to touch. Without it the first picture
// of every new surface stops the page until the card has translated its program: seconds on a first visit, above all under Windows.
// A new thing, and the shadow it casts, is left out of the picture until its surface is ready, mostly for a fraction of a second.
// What has been drawn once never goes missing. When the haze changes its kind, the camera enters a hall or a view cuts the land open
// (changed), many surfaces need new programs: then the last picture stays until they are ready.
import { Mesh, PlaneGeometry, Scene, ShaderMaterial, WebGLRenderTarget } from './vendor/three.js';

let ren = null, cam = null, scene = null, on = false, live = false, tell = null, timer = 0, drawn = 0, sort = '', hint = false, held = 0, cuts = false; const pause = ms => new Promise(r => setTimeout(r, ms));
const ready = new WeakMap(), shown = new WeakMap(), fresh = [], waiting = new Map(); // waiting: surface -> its kinds
const other = new WebGLRenderTarget(1, 1), plain = { isScene: true, fog: null, environment: null, traverseVisible: f => scene.traverseVisible(f) }; // shadows are drawn without haze into a picture of their own

// One surface needs a program of its own for each kind of thing that wears it
const planes = (m, shade) => !shade || m.clipShadows ? m.clippingPlanes?.length || 0 : 0;
const kind = (o, m, shade) => { const c = o.geometry?.attributes?.color; const n = planes(m, shade); return sort + (shade ? 'shade' + m.side : '') + (n ? 'cut' + n + m.clipIntersection : '') + ((o.isInstancedMesh ? 1 : 0) | (o.instanceColor ? 2 : 0) | (c ? 4 : 0) | (c?.itemSize === 4 ? 8 : 0) | (o.isPoints ? 16 : 0) | (o.isLine ? 32 : 0) | (o.isSprite ? 64 : 0)); };
const known = (m, k) => ready.get(m)?.has(k), asked = (m, k) => waiting.get(m)?.has(k), add = (map, m, k) => (map.get(m) || map.set(m, new Set()).get(m)).add(k);
const done = m => { const p = ren.properties.get(m).programs; if (!p) return true; for (const q of p.values()) if (!q.isReady()) return false; return true; };
// three.js counts the cutting planes while it draws, so a speck with the same planes is drawn before the surfaces are handed over
const speck = new Mesh(new PlaneGeometry(), new ShaderMaterial()), desk = new Scene().add(speck); speck.frustumCulled = false;
function cut(m, n) { if (!n && !cuts) return; cuts = true; speck.material.clippingPlanes = n ? m.clippingPlanes : null; speck.material.clipIntersection = m.clipIntersection; ren.render(desk, cam); }
// Starts the work on the card and does not wait for it. list: [thing, surface, kind, side, if it is for the shadow]
function order(list) {
  const go = (l, s) => ren.compile({ traverse: f => l.forEach(f), traverseVisible() {} }, cam, s), old = ren.getRenderTarget(), groups = new Map(); for (const [o, m, , , shade] of list) if (!shade) add(groups, planes(m) ? `${planes(m)}${m.clipIntersection}` : '', o);
  for (const l of groups.values()) { const m = [[...l][0].material].flat().find(m => planes(m)) || [...l][0].material; ren.setRenderTarget(other); cut(m, planes(m)); ren.setRenderTarget(null); go(l, scene); } ren.setRenderTarget(other);
  for (const [o, m, , side, shade] of list) if (shade) { const was = m.side; m.side = side; cut(m, planes(m, true)); go([Object.create(o, { material: { value: m } })], plain); m.side = was; }
  ren.setRenderTarget(old); for (const [, m, k] of list) add(waiting, m, k); timer ||= setTimeout(look, 8);
}
function look() { timer = 0; let some = false; for (const [m, ks] of waiting) if (done(m)) { ks.forEach(k => add(ready, m, k)); waiting.delete(m); some = true; } if (waiting.size) timer = setTimeout(look, 16); if (some) tell(); }
const wanted = (root, all) => { const list = [], walk = o => { if (!all && !o.visible) return; if (o.material && (all || cam.layers.test(o.layers))) for (const m of [o.material].flat()) { const k = kind(o, m); if (!known(m, k) && !asked(m, k)) list.push([o, m, k, m.side, false]); } o.children.forEach(walk); }; walk(root); return list; };

// c, s: camera and scene of the main picture. again(): called when something has become ready and a new picture with new shadows is due
export function start(r, c, s, again) {
  ren = r; cam = c; scene = s; tell = again; const draw = ren.renderBufferDirect;
  ren.renderBufferDirect = function (eye, space, geometry, m, o, group) {
    if (on) { const shade = !space; if (shade || shown.get(o) !== sort) { const k = kind(o, m, shade); if (!known(m, k)) { if (!asked(m, k)) fresh.push([o, m, k, m.side, shade]); return; } if (!shade) shown.set(o, sort); } }
    draw.call(ren, eye, space, geometry, m, o, group);
  };
}
// Something that has been drawn before may need new programs: look through all of the next picture
export const changed = () => { hint = true; };
// Draws the main picture. wait: false for a single picture that has to be whole at once, as in tests
export function picture(wait) {
  live = wait; const s = `${scene.fog ? scene.fog.isFogExp2 ? 2 : 1 : 0}${scene.environment ? 'e' : ''}${cam.layers.mask} `;
  if (wait && (hint || s !== sort)) { hint = false; sort = s; const list = wanted(scene); if (list.length) { order(list); if (!held && list.some(l => shown.has(l[0]))) held = performance.now() + 5000; } }
  if (held) { if (waiting.size && performance.now() < held) return; held = 0; }
  on = wait; try { ren.render(scene, cam); } finally { on = false; } drawn++; if (fresh.length) order(fresh.splice(0));
}
// Resolves when a new picture with all its parts has been drawn, at the latest after ten seconds
export async function whole() { const n = drawn, end = performance.now() + 10000; while ((drawn < n + 2 || waiting.size) && performance.now() < end) await pause(16); }
// Resolves when the surfaces of an object can be drawn at once: for what takes the place of something that is taken away
export async function prepare(root) {
  if (!live) return; const list = wanted(root, true); if (list.length) order(list);
  const all = new Set(); root.traverse(o => { if (o.material) [o.material].flat().forEach(m => all.add(m)); }); for (const end = performance.now() + 10000; [...all].some(m => waiting.has(m)) && performance.now() < end;) await pause(16);
}
