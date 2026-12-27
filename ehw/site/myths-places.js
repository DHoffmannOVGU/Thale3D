// Where the figures of the Mythenweg stand (myths.js tells about them, myths-figures.js holds their shapes). at = [x, z] in metres, face = the
// way it looks in degrees (0 = +x, 90 = +z), up = height above the ground. sure: a its place is mapped; b the place is mapped as an artwork without
// a name, and street and kind fit (moved a step or two off the pavement); c only the street or a photo is known, so it is placed by eye. aim = height looked at, eye = [degrees off the
// front, height, distance] of the camera. bench: one of the carved benches. A new figure needs an entry here, in FIGURES and in myths.js.
import * as THREE from './vendor/three.js';
import { ground } from './terrain.js';

export const PLACES = {
  midgard: { at: [-317, 322], face: 20, sure: 'c', aim: 1.6, eye: [38, .22, 7.4] },
  nidhoegg: { at: [-224, 16], face: 20, sure: 'c', aim: 1.2, eye: [40, .28, 8] },
  bergmoench: { at: [1.8, 101.4], face: 60, sure: 'a', aim: 1.1, eye: [48, .3, 6.6] },
  nornen: { at: [21.4, 189.4], face: 20, up: .3, sure: 'a', aim: 1.5, eye: [30, .18, 6.4] },
  sleipnir: { at: [86.4, 176.4], face: 200, up: .3, sure: 'a', aim: 2.4, eye: [58, .1, 10.5] },
  aegir: { at: [48, 337], face: -90, sure: 'c', aim: .9, eye: [30, .32, 9] },
  weltesche: { at: [326, 110], face: 200, sure: 'c', aim: 1.7, eye: [30, .2, 8] },
  heimdall: { at: [334.1, 71.1], face: 200, sure: 'a', aim: 1.4, eye: [30, .2, 7] },
  draupnir: { at: [490.3, -64.9], face: 90, sure: 'a', aim: .9, eye: [30, .4, 6.6] },
  wotan: { at: [832.2, -187.2], face: 200, sure: 'a', aim: 2.1, eye: [-38, .2, 11] },
  iduna: { at: [1245.3, -424.6], face: 90, sure: 'b', aim: 1.3, eye: [24, .16, 5.4] },
  welteber: { at: [1463, -483], face: 0, sure: 'c', aim: .95, eye: [48, .28, 6.2] },
  donar: { at: [1595.4, -330.7], face: 0, sure: 'b', aim: 1.4, eye: [26, .14, 5.8] },
  hessi: { at: [1762.9, -363.2], face: 120, sure: 'a', aim: 1, eye: [30, .22, 5.2] },
  schlangen: { bench: true, at: [134, 143.8], face: 175, up: .35, sure: 'a', aim: .75, eye: [30, .35, 5] },
  rossbank: { bench: true, at: [86.9, 154], face: 60, up: .35, sure: 'a', aim: .75, eye: [30, .35, 5] },
  brokk: { bench: true, at: [33.9, 174.6], face: 145, up: .35, sure: 'a', aim: .75, eye: [-26, .35, 5] },
  raben: { bench: true, at: [6.1, 209.9], face: -123, up: .35, sure: 'a', aim: .75, eye: [30, .35, 5] },
  fenrir: { bench: true, at: [71.7, 215.1], face: 133, up: .35, sure: 'a', aim: .75, eye: [-30, .35, 5] },
  sindri: { bench: true, at: [101, 231.6], face: -161, up: .35, sure: 'a', aim: .8, eye: [-26, .35, 5] },
  ringbank: { bench: true, at: [25.8, 256.4], face: -160, up: .35, sure: 'a', aim: .75, eye: [-26, .35, 5] },
  ziegen: { bench: true, at: [422.2, -51], face: 90, sure: 'b', aim: .8, eye: [30, .35, 5.2] },
  freyja: { bench: true, at: [1776, -388], face: 90, sure: 'c', aim: .8, eye: [-26, .35, 5] }
};
const REACH = 330, rad = Math.PI / 180;

/* ---------- part of motion.js: nothing here moves, but the figures are built and shown only when the camera comes near ---------- */
export const FIGS = {};
export function myths(changed) {
  const g = new THREE.Group(); let on = true, shapes = null, queue = Promise.resolve();
  for (const [id, p] of Object.entries(PLACES)) {
    const o = new THREE.Group(), [x, z] = p.at, w = FIGS[id] = { id, p, o, ready: false, wait: null }; o.visible = false; o.rotation.y = -p.face * rad; o.position.set(x, 0, z); g.add(o);
    w.seat = () => { const y = ground(x, z) + (p.up || 0); if (y !== o.position.y) { o.position.y = y; return true; } return false; }; w.seat();
    w.build = () => w.wait ||= (async () => { shapes ||= import('./myths-figures.js'); const { FIGURES } = await shapes; await (queue = queue.then(async () => { const f = await FIGURES[id](); f.traverse(m => { if (m.isMesh) { m.matrixAutoUpdate = false; m.updateMatrix(); } }); o.add(f); w.ready = true; }).catch(e => console.error(id, e))); w.seat(); changed(); })().catch(e => { console.error(id, e); shapes = w.wait = null; });
  }
  const all = Object.values(FIGS);
  return { g, movers: () => [], year(y, open) { on = open && y >= 2026; g.visible = on; },
    approach(cam) { if (!on) return; const { x, y, z } = cam.position; for (const w of all) { const o = w.o, d = Math.hypot(o.position.x - x, o.position.y - y, o.position.z - z), near = d < REACH; if (near && !w.wait) w.build(); const show = near && w.ready; if (show !== o.visible) { o.visible = show; changed(); } if (show && w.seat()) changed(); } } };
}
