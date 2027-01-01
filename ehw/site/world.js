// The shared stage: one renderer, camera, light, sky and landscape for the general view and every focus point.
// A view is an object { show(hash, ms), hide(), frame(dt), place(), size(), text(), theme(night), live }; all but show and hide are optional.
import * as THREE from './vendor/three.js';
import { OrbitControls } from './vendor/OrbitControls.js';
import { landscape } from './terrain.js';
import { plant, around } from './trees.js';
import { motion } from './motion.js';
import { areas } from './areas.js';
import { sights } from './sights-plan.js';
import { streets } from './streets.js';
import { yard } from './yard.js';
import { crag } from './crag.js';
import { hexe } from './hexe.js';
import { schurre } from './schurre.js';
import { townTrees } from './town-trees.js';
import { gardens } from './gardens.js';
import { small } from './phone.js';
import { limits } from './limits.js';
import * as ready from './ready.js';

export const $ = id => document.getElementById(id), root = document.documentElement, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };

export const stage = $('stage'), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(38, 1, 1, 90000);
export const ren = new THREE.WebGLRenderer({ antialias: true }); ren.setPixelRatio(Math.min(devicePixelRatio, 2)); ren.shadowMap.enabled = true; ren.shadowMap.type = THREE.PCFSoftShadowMap; ren.shadowMap.autoUpdate = false; ren.localClippingEnabled = true; ren.toneMapping = THREE.ACESFilmicToneMapping; ren.toneMappingExposure = 1.12; stage.prepend(ren.domElement);
ren.domElement.setAttribute('aria-hidden', 'true'); ready.start(ren, cam, scene, () => { ren.shadowMap.needsUpdate = W.dirty = true; });
export const ctl = new OrbitControls(cam, ren.domElement); ctl.enableDamping = !still; ctl.dampingFactor = .08; ctl.maxDistance = 17000; ctl.zoomToCursor = true;
export const edge = limits(ctl); // how close, flat and low people can move the camera
const hemi = new THREE.HemisphereLight(0xffffff, 0x8a8468, 1.5), sun = new THREE.DirectionalLight(0xfff0d8, 3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .5; scene.add(hemi, sun, sun.target);
export function light(x, z, r, dx = .55, dz = .75, y = 0) { sun.position.set(x + r * dx, y + r * .95, z + r * dz); sun.target.position.set(x, y, z); const c = sun.shadow.camera; c.left = c.bottom = -r; c.right = c.top = r; c.near = 1; c.far = r * 3; c.updateProjectionMatrix(); ren.shadowMap.needsUpdate = true; }
plant(ren); ren.domElement.addEventListener('webglcontextrestored', () => { plant(ren); W.dirty = true; }); // pictures for the far trees
export const land = landscape(small()); scene.add(land.g); // terrain.js: hills, river, woods, outer town
// Something was added. While the world fills, a new picture with new shadows after every small piece would take most of a phone's time, so several share one: at least 200 ms apart, and
// further where a picture takes long
let due = 0, cost = 0; const renew = () => { due ||= setTimeout(() => { due = 0; ren.shadowMap.needsUpdate = W.dirty = true; }, Math.max(200, Math.min(1000, cost * 4))); };
export const moving = motion(land, () => renew()); scene.add(moving.g); land.solid.push(moving.g); // lifts, train and the flowing river
export const wide = areas(land, ren); scene.add(wide.g); const famous = new THREE.Group(), known = sights(famous, () => renew()); scene.add(famous); land.solid.push(famous); // the best-known buildings
export const paving = streets(wide); scene.add(paving.g); land.solid.push(paving.g); // carriageways, footways and lamps near the camera
yard(land, () => renew()).catch(e => console.error(e)); // the works yard of today
townTrees(land);
export const plots = gardens(wide); scene.add(plots.g); land.solid.push(plots.g); // garden walls, hedges and fences near the camera
export const rock = crag(land); scene.add(rock.g); land.solid.push(rock.g); // the Roßtrappe near the camera
export const wand = hexe(land); scene.add(wand.g); land.solid.push(wand.g); // the cliffs of the Hexentanzplatz
export const slide = schurre(land); scene.add(slide.g); land.solid.push(slide.g); // the Schurre behind the Roßtrappe
const far = (y, open) => { rock.year(y, open); slide.year(y, open); wide.year(y, open); paving.year(y, open); plots.year(y, open); known.year(y, open); }; land.also = far; // wide: the villages of the town

// Shared state. lang: what was chosen here before, otherwise German where the browser is set to German. dirty: draw a new picture. fly: the running camera flight. view: the open view. night: chosen with the button in sky.js. rest: nothing moves (calm.js).
export const W = { dirty: true, fly: null, view: null, night: false, rest: false, lang: +((store.get('ehw-lang') || navigator.language || '').slice(0, 2).toLowerCase() === 'de'), sky: null, fog: null };
// What takes long to build waits in this list: the start page shows the land first and then fills it, one step at a time, between pictures.
// Every other view calls finish() before it opens.
// A step is a function, or a function* that stops wherever it can wait. What later() adds comes before the rest, houses first, then the woods and the river; with last it goes to the end.
const todo = [...land.rest, ...moving.rest, () => { land.also = (y, open) => { moving.year(y, open); far(y, open); }; if (W.view) moving.year(2026, true); }]; let filling = false, first = 0, step = null;
// A step with ready() waits until that is true (the woods wait for the map of their trees); the others go ahead. work(): false if all that is left has to wait
const work = () => {
  if (!step) { const i = todo.findIndex(f => !f.ready || f.ready()); if (i < 0) return false; const [f] = todo.splice(i, 1); if (i < first) first--; step = f(); if (!step?.next) { step = null; return true; } }
  if (step.next().done) step = null; return true;
};
export const later = (f, last) => { last ? todo.push(f) : todo.splice(first++, 0, f); }, busy = () => !!step || todo.length > 0, finish = () => { while (busy()) if (!work()) { fill(); break; } };
export const complete = () => !busy() && known.ready && wide.idle; // the start page has all its parts
export function fill() { if (filling || !busy()) return; filling = true; setTimeout(() => { filling = false; let went = 0; for (const end = performance.now() + 24; busy() && performance.now() < end && work();) went++; if (went) renew(); fill(); }, waits() ? 60 : 4); }
const waits = () => !step && !todo.some(f => !f.ready || f.ready());
export function goto(tx, ty, tz, dir, dist, ms = 1400) { const t = new THREE.Vector3(tx, ty, tz), k = cam.aspect < 1 ? Math.min(1.75, 1.15 / cam.aspect) : 1, p = t.clone().add(new THREE.Vector3(...dir).normalize().multiplyScalar(dist * k)); if (still || !ms) { cam.position.copy(p); ctl.target.copy(t); W.fly = null; W.dirty = true; } else W.fly = { a: cam.position.clone(), b: p, c: ctl.target.clone(), d: t, s: performance.now(), ms }; }
export const arrive = () => { const f = W.fly; if (f) { cam.position.copy(f.b); ctl.target.copy(f.d); W.fly = null; W.dirty = true; } }; // ends a flight at once
export const outside = () => { edge.set(); cam.layers.set(0); scene.background = W.sky; scene.fog = W.fog; };

// By day the sun is soft, as through thin cloud: a strong one glares on fields and roofs, above all on a phone
export function theme() {
  const night = W.night, haze = night ? 0x1c2c4c : 0xb9ccd4; W.sky = new THREE.Color(haze); W.fog = new THREE.FogExp2(haze, 4.2e-5);
  land.sky(haze, night ? 0x0b142b : 0x78a9c9); hemi.intensity = night ? .75 : 1.45; hemi.color.set(night ? 0x8fa8dd : 0xf8fbff); sun.intensity = night ? 1.1 : 1.4; sun.color.set(night ? 0xa9c0ff : 0xfff5ea); outside(); paving.night(night); moving.small.night(night); W.view?.theme?.(night); W.dirty = true;
}
// Another light for a view that tells a story, until theme() is called again: low and high = sky, sun and hemi = [colour, strength], haze = density of the fog
export function mood({ low, high, sun: [sc, sk], hemi: [hc, hk], haze = 4.2e-5 }) { W.sky.copy(low); W.fog.color.copy(low); W.fog.density = haze; land.sky(low, high); sun.color.copy(sc); sun.intensity = sk; hemi.color.copy(hc); hemi.intensity = hk; W.dirty = true; }

export function size() { const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return; ren.setSize(w, h); cam.aspect = w / h; W.view?.size?.(w, h); cam.updateProjectionMatrix(); W.dirty = true; }
new ResizeObserver(size).observe(stage);

const dir = new THREE.Vector3(); let clock = 0, last = 0, running = false;
export function frame(dt) {
  const from = performance.now(); clock += dt; const f = W.fly; if (f) { const k = Math.min(1, (performance.now() - f.s) / f.ms), e = k * k * (3 - 2 * k); cam.position.lerpVectors(f.a, f.b, e); ctl.target.lerpVectors(f.c, f.d, e); if (k === 1) W.fly = null; W.dirty = true; }
  W.view?.frame?.(clock, dt); moving.step(cam, dt); around(cam); ready.picture(running); W.view?.place?.(); cost = performance.now() - from;
  const d = cam.getWorldDirection(dir), head = Math.atan2(d.x, -d.z); $('needle').style.transform = `rotate(${(Math.PI / 6 - head)}rad)`; // true north lies 30° clockwise of -z
}
// Keeps the camera above the land and the near plane in proportion to the distance; near is fixed inside halls.
export function follow(near) { ctl.update(); if (!near) { land.keep(cam, edge.low); edge.note(); } const n = near || Math.max(1, Math.min(40, cam.position.distanceTo(ctl.target) * .02)); if (Math.abs(cam.near / n - 1) > .1) { cam.near = n; cam.updateProjectionMatrix(); } }
ctl.addEventListener('change', () => { W.dirty = true; });
ren.domElement.addEventListener('pointerdown', () => { W.fly = null; }); ren.domElement.addEventListener('wheel', () => { W.fly = null; }, { passive: true });
// A view with moving parts sets live. Every other one is drawn only when something changes or when a lift, the train or the river moves
// in view, then at about 30 pictures a second. That saves the battery.
export function run() {
  running = true; frame(0); let owed = 0, pace = 16; const loop = now => {
    requestAnimationFrame(loop); const gap = now - last, dt = Math.min(.2, gap / 1000 || 0) /* real speed down to 5 pictures a second */; last = now; if (!W.fly && !W.view?.live) ctl.update(); if (wide.step(cam, ctl.target) || paving.step(cam, ctl.target)) W.dirty = true; const held = root.classList.contains('start') && !complete(); /* the heavy rocks come after the town */ if (plots.step(cam, ctl.target) | land.rocks.step(cam, held) | (!held && rock.step(cam) | wand.step(cam) | slide.step(cam))) { W.dirty = true; ren.shadowMap.needsUpdate = true; }
    const soon = W.dirty || W.fly || W.view?.live && !W.rest, idle = !soon && !W.rest && !busy() && moving.near(cam); owed = soon || idle ? owed + dt : 0;
    if (idle && gap < 500) pace += (gap - pace) * .05; // a slow phone gets half as many pictures, so that it stays cool and quick to touch
    if (soon || idle && owed > (pace > 34 ? .06 : .028)) { W.dirty = false; frame(W.rest ? 0 : owed); owed = 0; }
  }; requestAnimationFrame(loop);
}
