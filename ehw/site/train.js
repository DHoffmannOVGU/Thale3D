// A passenger train between Quedlinburg and Thale: it rolls in, waits at the platform and leaves again. Track and platform are mapped.
// Documented: line opened in 1862; today diesel railcars of the type LINT run every hour. Shapes are simplified, colours neutral and
// without the operator's marks; the trains of earlier years are typical ones, assumed. The wait is far shorter than in reality.
import * as THREE from './vendor/three.js';
import { kit, paint } from './lifts.js';
import { ground } from './terrain.js';
import { RAILS } from './geo.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), GLASS = 0x232d34, BLACK = 0x1e2123;
const wheels = (k, xs, r = .42) => { for (const x of xs) for (const s of [-1, 1]) k.wheel(BLACK, r, .12, x, r, s * .72); };
const body = (k, c, len, y0, y1, x = 0, w = 1.38) => { const s = new THREE.Shape([[-w, y0], [w, y0], [w, y1 - .75], [w * .8, y1 - .2], [w * .4, y1], [-w * .4, y1], [-w * .8, y1 - .2], [-w, y1 - .75]].map(p => new THREE.Vector2(...p))); k.add(new THREE.ExtrudeGeometry(s, { depth: len, bevelEnabled: false }).rotateY(Math.PI / 2), c, new THREE.Matrix4().makeTranslation(x - len / 2, 0, 0)); };
const windows = (k, from, to, n, y, h, w, c = GLASS) => { for (let i = 0; i < n; i++) k.box(c, w, h, 2.8, from + (to - from) * (n > 1 ? i / (n - 1) : .5), y, 0); };
// Two-part railcar, 41.8 m long
const lint = end => k => { body(k, 0xe9ebea, 20.4, .75, 4.1, end * .1); k.box(GLASS, 17.4, 1.05, 2.8, end * -.6, 2.45, 0); for (const x of [-3.6, 4.4]) k.box(0xc3c9cb, 1.5, 2.3, 2.84, x * end, 1.95, 0).box(GLASS, 1.1, 1.3, 2.88, x * end, 2.3, 0); k.box(0x8a9296, 20, .3, 2.8, 0, .9, 0);
  const x = end * 10.4, q = [V(x, .8, 0), V(x, 3.9, 0)]; k.add(new THREE.BoxGeometry(1.5, 2.5, 2.5), 0xe9ebea, new THREE.Matrix4().makeRotationZ(end * .24).setPosition(q[0].x - end * .25, 2.05, 0)); k.add(new THREE.BoxGeometry(.2, 1.35, 2.2), GLASS, new THREE.Matrix4().makeRotationZ(end * .24).setPosition(x + end * .43, 2.6, 0)); for (const s of [-1, 1]) k.box(0xfff3cf, .15, .2, .35, x + end * .72, 1.35, s * .9); wheels(k, [end * 7.4, end * 5.5, -end * 9.2]); };
const diesel = k => { body(k, 0x7c2222, 13.6, 1, 4.1); k.box(0xd9cfb4, 13.7, .22, 2.82, 0, 2, 0); windows(k, -5.6, 5.6, 2, 3, .8, 1.1); windows(k, -2.6, 2.6, 4, 3, .6, .8); for (const e of [-1, 1]) { k.box(GLASS, .1, .8, 2.1, e * 6.82, 3.05, 0); for (const s of [-1, 1]) k.box(0xfff3cf, .15, .22, .22, e * 6.85, 1.5, s * .95); } wheels(k, [-4.9, -2.9, 2.9, 4.9], .5); };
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
