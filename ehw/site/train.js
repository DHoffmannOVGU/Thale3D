// A passenger train between Quedlinburg and Thale: it rolls in, waits at the platform and leaves again. Track and platform are mapped.
// Documented: line opened in 1862; today diesel railcars of the type LINT run every hour, since August 2026 for DB Regio.
// Shapes and colours follow photos by eye, without logos. The trains of earlier years are typical ones, assumed. The wait is far shorter than in reality.
import * as THREE from './vendor/three.js';
import { kit, paint } from './lifts.js';
import { ground } from './terrain.js';
import { RAILS } from './geo.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), GLASS = 0x0d1317, BLACK = 0x1e2123;
const wheels = (k, xs, r = .42) => { for (const x of xs) for (const s of [-1, 1]) k.wheel(BLACK, r, .12, x, r, s * .72); };
const body = (k, c, len, y0, y1, x = 0, w = 1.38) => { const s = new THREE.Shape([[-w, y0], [w, y0], [w, y1 - .75], [w * .8, y1 - .2], [w * .4, y1], [-w * .4, y1], [-w * .8, y1 - .2], [-w, y1 - .75]].map(p => new THREE.Vector2(...p))); k.add(new THREE.ExtrudeGeometry(s, { depth: len, bevelEnabled: false }).rotateY(Math.PI / 2), c, new THREE.Matrix4().makeTranslation(x - len / 2, 0, 0)); };
const windows = (k, from, to, n, y, h, w, c = GLASS) => { for (let i = 0; i < n; i++) k.box(c, w, h, 2.8, from + (to - from) * (n > 1 ? i / (n - 1) : .5), y, 0); };
// Two-part railcar LINT 41, 41.8 m long, in the colours that the state of Saxony-Anhalt introduced in 2026: white with orange lines,
// a dark blue window band that ends in a point behind the cab, orange doors. Not every train has been repainted yet.
const WHITE = 0xf2f3f1, ORANGE = 0xf26a1b, NAVY = 0x1c2b58, GREY = 0x59636a, HALF = 10.4;
// rows of the shell from the skirt to the roof: height, half width, how far the nose reaches forward
const ROWS = [[.5, 1.27, -.22], [.95, 1.36, -.04], [1.22, 1.37, 0], [1.95, 1.37, -.16], [2.12, 1.37, -.3], [3, 1.36, -1.04], [3.34, 1.3, -1.36], [3.6, 1.16, -1.66], [3.86, .8, -2.2], [3.96, .4, -2.7]];
const NOSE = [[2.1, 1], [1.3, .97], [.72, .88], [.26, .66], [.05, .3], [0, 0]]; // behind the tip, share of the half width
const lint = end => k => {
  k.base.makeRotationY(end < 0 ? Math.PI : 0); const P = ([y, w, f], c, s) => c < 0 ? V(-HALF + .1, y, w * s) : V(HALF + f - NOSE[c][0] * (y > 3.8 ? .7 : 1), y, w * NOSE[c][1] * s);
  for (const s of [-1, 1]) for (let r = 0; r < ROWS.length - 1; r++) for (let c = -1; c < NOSE.length - 1; c++) {
    const colour = c < 1 ? [GREY, WHITE, WHITE, WHITE, WHITE, WHITE, ORANGE, GREY, GREY][r] : c === 1 ? [GREY, WHITE, WHITE, WHITE, ORANGE, ORANGE, ORANGE, GREY, GREY][r] : c === 2 ? [GREY, WHITE, ORANGE, ORANGE, ORANGE, ORANGE, GREY, GREY, GREY][r] : [BLACK, BLACK, ORANGE, GLASS, GLASS, GLASS, GREY, GREY, GREY][r];
    const q = [P(ROWS[r], c, s), P(ROWS[r], c + 1, s), P(ROWS[r + 1], c + 1, s), P(ROWS[r + 1], c, s)]; if (s < 0) q.reverse(); k.quad(colour, ...q); }
  for (const s of [-1, 1]) {
    const plate = (c, p, off) => { const g = new THREE.ShapeGeometry(new THREE.Shape(p.map(([x, y]) => new THREE.Vector2(x * s, y)))); if (s < 0) g.rotateY(Math.PI); k.add(g, c, new THREE.Matrix4().makeTranslation(0, 0, s * (1.372 + off))); };
    const band = d => [[-HALF + .1, 1.24 - d], [HALF - 3 + d * .4, 1.24 - d], [HALF - 2.25 + d * 1.3, 1.95], [HALF - 3.1 + d * .4, 2.92 + d], [-HALF + .1, 2.92 + d]], rect = (x, w, y0, y1) => [[x - w / 2, y0], [x + w / 2, y0], [x + w / 2, y1], [x - w / 2, y1]];
    plate(ORANGE, band(.07), .012); plate(NAVY, band(0), .03); plate(BLACK, [[HALF - 3.7, 1.95], [HALF - 2.5, 1.95], [HALF - 3.2, 2.76], [HALF - 3.7, 2.76]], .045);
    for (const x of [5.4, 3.6, 1.8, -2.4, -4.2, -6, -7.8, -9.3]) plate(0x080b10, rect(x, x < -9 ? 1 : 1.5, 1.8, 2.76), .045);
    plate(ORANGE, rect(-.3, 1.75, .72, 3.12), .06); for (const e of [-1, 1]) plate(0x0d1218, rect(-.3 + e * .37, .56, .95, 2.85), .075); plate(ORANGE, rect(-.3, .05, .8, 3), .09);
    for (const [y, c] of [[1.62, 0xfff6da], [1.62, 0xfff6da]]) k.box(c, .1, .17, .17, HALF - .16, y, s * .86);
  }
  k.box(0x23282b, .7, .3, .42, HALF + .05, .86, 0).box(GREY, .12, 2.7, 2.2, -HALF + .04, 2.2, 0); // coupler, gangway
  for (const [x, w] of [[5.2, 1.9], [2.2, 2.6], [-1.6, 1.6], [-5, 3]]) k.box(0x79848a, w, .26, 1.5, x, 4.02, 0); wheels(k, [7.4, 5.5, -9.2]); k.box(0x33393d, 7.5, .5, 2.2, -2, .62, 0); k.base.identity();
};
// Diesel engine of the 1970s and 80s with the cab in the middle, after the type V 100 that is documented here for 1991 and 1992
const diesel = k => { k.box(0x7d2620, 13.4, .5, 2.7, 0, 1.15, 0).box(0x7d2620, 5.4, 1.75, 1.9, 3.9, 2.25, 0).box(0x7d2620, 4.4, 1.75, 1.9, -4.4, 2.25, 0).box(0xd9cfb4, 13.5, .14, 2.74, 0, 1.42, 0); body(k, 0x7d2620, 2.9, 1.4, 4.15, -.5); k.box(GLASS, 3, .75, 2, -.5, 3.25, 0).box(GLASS, 1.9, .75, 2.82, -.5, 3.25, 0).box(0x565c5e, 5, .08, 1.7, 3.9, 3.16, 0).box(0x565c5e, 4, .08, 1.7, -4.4, 3.16, 0);
  for (const e of [-1, 1]) for (const s of [-1, 1]) k.box(0xfff3cf, .12, .2, .2, e * 6.75, 1.7, s * .8); for (let x = 2; x < 6.4; x += .6) for (const s of [-1, 1]) k.box(0x4d1512, .4, 1.1, .04, x, 2.2, s * .96); for (const y of [2.3]) for (const s of [-1, 1]) k.box(0xc9c3b0, 12.8, .04, .04, 0, y, s * 1.3); wheels(k, [-4.9, -2.9, 2.9, 4.9], .5); };
const coach = (c, roof) => k => { body(k, c, 18.6, 1, 4); k.box(roof, 18.4, .3, 2.1, 0, 3.86, 0); windows(k, -7.2, 7.2, 10, 2.75, .85, 1.05); for (const e of [-1, 1]) k.box(BLACK, 1, .9, 1.4, e * 9.5, 2.6, 0); wheels(k, [-7.4, -5.4, 5.4, 7.4]); };
const steam = k => { k.add(new THREE.CylinderGeometry(.82, .82, 6.2, 16).rotateZ(Math.PI / 2), BLACK, new THREE.Matrix4().makeTranslation(1.6, 2.45, 0)); k.bar(BLACK, V(4, 3.1, 0), V(4, 4.2, 0), .24, .3, 10).bar(BLACK, V(1.6, 3.1, 0), V(1.6, 3.8, 0), .34, .3, 10); k.box(BLACK, 2.6, 2.7, 2.7, -2.6, 2.5, 0).box(0x2e3336, 3.1, .15, 2.9, -2.6, 3.92, 0).box(GLASS, .9, .7, 2.74, -2.4, 3.1, 0).box(BLACK, 1.7, 1.5, 2.6, -4.6, 1.95, 0).box(BLACK, 5, 1.1, .6, 1, 1.7, 1.02).box(BLACK, 5, 1.1, .6, 1, 1.7, -1.02).box(0x7a1f1a, 9.6, .3, 1.9, -.3, 1.05, 0).box(0x7a1f1a, .2, .5, 2.6, 4.8, 1, 0);
  for (const x of [-1.5, .1, 1.7]) for (const s of [-1, 1]) k.wheel(0x7a1f1a, .62, .13, x, .62, s * .74); wheels(k, [-4.2, 3.7]); for (const s of [-1, 1]) k.box(0x9aa3a8, 3.5, .1, .06, .1, .62, s * .86).wheel(BLACK, .3, .5, 3.6, .8, s * 1.1); };
// years, cars from the front (towards Thale) with their length over buffers
const TRAINS = [
  { y: [1996, 2400], cars: [[lint(-1), 20.9], [lint(1), 20.9]] },
  { y: [1970, 1995], cars: [[diesel, 14.8], [coach(0x4d6141, 0x6d716e), 19.6], [coach(0x4d6141, 0x6d716e), 19.6], [coach(0x4d6141, 0x6d716e), 19.6]] },
  { y: [1862, 1969], cars: [[steam, 11.2], [coach(0x4a5a3c, 0x5b5b57), 19.6], [coach(0x4a5a3c, 0x5b5b57), 19.6]], turn: true }
];
const LINE = [...RAILS[0].slice(1), ...RAILS[14].slice(1)].filter(p => p[0] < 3140 && p[0] > 100); // from the platform eastwards; the end lies beyond the last houses
const STOP = 0, WAIT = 40, TOP = 14, A = .45, GONE = 12; // m/s, m/s²: about 50 km/h

export function train() {
  const g = new THREE.Group(), made = new Map(), P = LINE.map(p => V(p[0], 0, p[1])); P.unshift(V(140, 0, P[0].z + (P[0].x - 140) * .11)); const L = [0]; for (let i = 1; i < P.length; i++) L[i] = L[i - 1] + P[i].distanceTo(P[i - 1]);
  const at = s => { s = Math.max(0, Math.min(L.at(-1) - .01, s)); let i = 1; while (L[i] < s) i++; return P[i - 1].clone().lerp(P[i], (s - L[i - 1]) / (L[i] - L[i - 1])); }, height = p => ground(p.x, p.z);
  // distance from the platform by time: brake, wait, start again
  const far = L.at(-1) - 90, ramp = TOP * TOP / A / 2, tr = TOP / A, run = (far - ramp) / TOP + tr, total = 2 * run + WAIT + GONE, dist = t => t < tr ? A * t * t / 2 : Math.min(far, ramp + (t - tr) * TOP), pos = t => { t %= total; return t < run ? dist(run - t) : t < run + WAIT ? STOP : dist(t - run - WAIT); };
  const set = (o, t) => { t += run - 24; const s = pos(t); o.visible = t % total < total - GONE; let x = s; o.userData.cars.forEach(([m, len]) => { const a = at(x + len * .18), b = at(x + len * .82); a.y = height(a); b.y = height(b); const d = b.clone().sub(a); m.position.copy(a).add(b).multiplyScalar(.5).y += .44; m.rotation.set(0, Math.atan2(-d.z, d.x), 0); m.rotateZ(Math.atan2(d.y, Math.hypot(d.x, d.z))); x += len; }); o.userData.ball.center.copy(at(s + 30)); o.userData.ball.center.y = height(o.userData.ball.center); };
  let on = []; return { g, movers: () => on,
    year(y, open) { on = []; for (const S of TRAINS) { const yes = open && y >= S.y[0] && y <= S.y[1]; let o = made.get(S);
      if (yes && !o) { o = new THREE.Group(); const m = paint({ roughness: .5, side: THREE.DoubleSide }); o.userData = { cars: S.cars.map(([f, len], i) => { const k = kit(); f(k); const c = new THREE.Mesh(k.done().rotateY(S.turn && !i ? Math.PI : 0), m); o.add(c); return [c, len]; }), ball: new THREE.Sphere(V(0, 0, 0), 45), move: t => set(o, t), reach: 1800, always: true }; o.userData.balls = [o.userData.ball, new THREE.Sphere(V(240, 0, 40), 120)]; made.set(S, o); g.add(o); set(o, 0); }
      if (o) { o.userData.hide = !yes; if (yes) on.push(o); else o.visible = false; } } } };
}
