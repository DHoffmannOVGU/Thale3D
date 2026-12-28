// The footpath on the west bank of the Bode from the lifts to the Katersteg and on through the gorge to Treseburg, and the Präsidentenweg from it up to the Roßtrappe.
// Courses and flights of steps are mapped (westbank-data.js). Widths, surface and the look of the steps are assumed, and so are the years before the map.
import * as THREE from './vendor/three.js';
import { WEST, GORGE, CLIMB, STEPS } from './westbank-data.js';
import { ground, std } from './terrain.js';
import { onRiver, line } from './bed.js';
import { paint } from './sights-kit.js';

// A path three points wide with close steps, so that it follows the fine ground by the river and the edges of the coarser one. It stops
// at the bridges, which river.js draws; where the mapped line touches the water elsewhere, it runs just above it as a ledge.
// third value: metres from the water at which the path ends; at the Teufelsbrücke steps lead up from the deck (teufelsbruecke.js)
const BRIDGES = [[-1296, 803], [-1317, 422, 5], [-715, 623]];
function path(c, w, step, m) {
  const P = [], v = [], up = [], idx = []; for (let i = 0; i < c.length; i += 2) { const n = i ? Math.ceil(Math.hypot(c[i] - c[i - 2], c[i + 1] - c[i - 1]) / step) : 0; for (let k = 1; k < n; k++) P.push([c[i - 2] + (c[i] - c[i - 2]) * k / n, c[i - 1] + (c[i + 1] - c[i - 1]) * k / n]); P.push([c[i], c[i + 1]]); }
  let on = false;
  P.forEach((p, i) => {
    const wet = onRiver(...p); if (wet && BRIDGES.some(q => wet.d < (q[2] || .8) && Math.hypot(p[0] - q[0], p[1] - q[1]) < 14)) { on = false; return; }
    const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = -(b[1] - a[1]) / l * w / 2, t = (b[0] - a[0]) / l * w / 2, k = v.length / 3, mid = ground(...p);
    for (const s of [1, 0, -1]) { const x = p[0] + u * s, z = p[1] + t * s, r = onRiver(x, z); v.push(x, Math.max(ground(x, z), mid - .5, r && r.d < 1.2 ? line.y[r.i] + .7 : -999) + .17, z); up.push(0, 1, 0); }
    if (on) for (const o of [0, 1]) idx.push(k - 3 + o, k + o, k - 2 + o, k - 2 + o, k + o, k + 1 + o); on = true;
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(up, 3)); g.setIndex(idx); const o = new THREE.Mesh(g, m); o.receiveShadow = true; return o;
}
export function westbank() {
  const K = paint(), stone = 0x8d887c;
  for (const s of STEPS) for (let i = 2; i < s.length; i += 2) { // stone treads every 40 cm
    const x = s[i - 2], z = s[i - 1], dx = s[i] - x, dz = s[i + 1] - z, l = Math.hypot(dx, dz), n = Math.max(1, Math.round(l / .4)), turn = Math.atan2(dx, dz) * 180 / Math.PI;
    for (let k = 0; k < n; k++) { const u = (k + .5) / n, px = x + dx * u, pz = z + dz * u; K.at(px, ground(px, pz), pz, turn); K.box(stone, 1.7, .8, .36, 0, -.46, 0); }
  }
  const g = (K.at(), K.done()), m = std(0x9a8666); m.polygonOffset = true; m.polygonOffsetFactor = m.polygonOffsetUnits = -2; m.side = THREE.DoubleSide;
  g.add(path(WEST, 2.2, 1.5, m), path(GORGE, 1.8, 2, m), path(CLIMB, 1.4, 2, m)); return g;
}
