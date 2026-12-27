// A passenger train between Quedlinburg and Thale: it rolls in, waits at platform 1 and leaves again. Track and platform are mapped.
// A train with an engine has to turn round first: until 2003 the engine left its coaches, ran onto the turntable at the end of the
// tracks, was turned, passed the coaches on track 2 and coupled on at the other end. The switch between the two tracks is assumed.
// Documented: line opened in 1862; today diesel railcars of the type LINT run every hour, since August 2026 for DB Regio.
// Shapes and colours follow photos by eye, without logos. Documented: class 50.35 on the last regular steam train here on 29 October 1988,
// class 132 on a photo of 1990, LINT railcars in blue, white and yellow from December 2005. The other trains are typical ones, assumed.
// Waiting and turning take far less time than in reality.
import * as THREE from './vendor/three.js';
import { kit, paint } from './lifts.js';
import { ground } from './terrain.js';
import { RAILS } from './geo.js';
import { TABLE, bridge } from './station.js';
import { life } from './mini.js';

const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const V = (x, y, z) => new THREE.Vector3(x, y, z), GLASS = 0x0d1317, BLACK = 0x1e2123;
const wheels = (k, xs, r = .42) => { for (const x of xs) for (const s of [-1, 1]) k.wheel(BLACK, r, .12, x, r, s * .72); };
const body = (k, c, len, y0, y1, x = 0, w = 1.38) => { const s = new THREE.Shape([[-w, y0], [w, y0], [w, y1 - .75], [w * .8, y1 - .2], [w * .4, y1], [-w * .4, y1], [-w * .8, y1 - .2], [-w, y1 - .75]].map(p => new THREE.Vector2(...p))); k.add(new THREE.ExtrudeGeometry(s, { depth: len, bevelEnabled: false }).rotateY(Math.PI / 2), c, new THREE.Matrix4().makeTranslation(x - len / 2, 0, 0)); };
const windows = (k, from, to, n, y, h, w, c = GLASS) => { for (let i = 0; i < n; i++) k.box(c, w, h, 2.8, from + (to - from) * (n > 1 ? i / (n - 1) : .5), y, 0); };
// Two-part railcar LINT 41, 41.8 m long, in the colours that the state of Saxony-Anhalt introduced in 2026: white with orange lines,
// a dark blue window band that ends in a point behind the cab, orange doors. Not every train has been repainted yet.
const LIVERY = [0xf2f3f1, 0xf26a1b, 0x1c2b58], GREY = 0x59636a, HALF = 10.4;
// rows of the shell from the skirt to the roof: height, half width, how far the nose reaches forward
const ROWS = [[.5, 1.27, -.22], [.95, 1.36, -.04], [1.22, 1.37, 0], [1.95, 1.37, -.16], [2.12, 1.37, -.3], [3, 1.36, -1.04], [3.34, 1.3, -1.36], [3.6, 1.16, -1.66], [3.86, .8, -2.2], [3.96, .4, -2.7]];
const NOSE = [[2.1, 1], [1.3, .97], [.72, .88], [.26, .66], [.05, .3], [0, 0]]; // behind the tip, share of the half width
// Until December 2018 the same railcars ran in blue, white and yellow.
const lint = (end, hex) => k => {
  const [WHITE, ORANGE, NAVY] = hex ? [0xeef1f2, 0x24439c, 0x24439c] : LIVERY, DOOR = hex ? 0xe9b93a : ORANGE;
  k.base.makeRotationY(end < 0 ? Math.PI : 0); const P = ([y, w, f], c, s) => c < 0 ? V(-HALF + .1, y, w * s) : V(HALF + f - NOSE[c][0] * (y > 3.8 ? .7 : 1), y, w * NOSE[c][1] * s);
  for (const s of [-1, 1]) for (let r = 0; r < ROWS.length - 1; r++) for (let c = -1; c < NOSE.length - 1; c++) {
    const colour = c < 1 ? [GREY, WHITE, WHITE, WHITE, WHITE, WHITE, ORANGE, GREY, GREY][r] : c === 1 ? [GREY, WHITE, WHITE, WHITE, ORANGE, ORANGE, ORANGE, GREY, GREY][r] : c === 2 ? [GREY, WHITE, ORANGE, ORANGE, ORANGE, ORANGE, GREY, GREY, GREY][r] : [BLACK, BLACK, ORANGE, GLASS, GLASS, GLASS, GREY, GREY, GREY][r];
    const q = [P(ROWS[r], c, s), P(ROWS[r], c + 1, s), P(ROWS[r + 1], c + 1, s), P(ROWS[r + 1], c, s)]; if (s < 0) q.reverse(); k.quad(colour, ...q); }
  for (const s of [-1, 1]) {
    const plate = (c, p, off) => { const g = new THREE.ShapeGeometry(new THREE.Shape(p.map(([x, y]) => new THREE.Vector2(x * s, y)))); if (s < 0) g.rotateY(Math.PI); k.add(g, c, new THREE.Matrix4().makeTranslation(0, 0, s * (1.372 + off))); };
    const band = d => [[-HALF + .1, 1.24 - d], [HALF - 3 + d * .4, 1.24 - d], [HALF - 2.25 + d * 1.3, 1.95], [HALF - 3.1 + d * .4, 2.92 + d], [-HALF + .1, 2.92 + d]], rect = (x, w, y0, y1) => [[x - w / 2, y0], [x + w / 2, y0], [x + w / 2, y1], [x - w / 2, y1]];
    if (hex) plate(ORANGE, [[-HALF + .1, .5], [HALF - 1.2, .5], [HALF - 2.4, 1.2], [-HALF + .1, 1.2]], .012); else { plate(ORANGE, band(.07), .012); plate(NAVY, band(0), .03); } plate(BLACK, [[HALF - 3.7, 1.95], [HALF - 2.5, 1.95], [HALF - 3.2, 2.76], [HALF - 3.7, 2.76]], .045);
    for (const x of [5.4, 3.6, 1.8, -2.4, -4.2, -6, -7.8, -9.3]) plate(0x080b10, rect(x, x < -9 ? 1 : 1.5, 1.8, 2.76), .045);
    plate(DOOR, rect(-.3, 1.75, .72, 3.12), .06); for (const e of [-1, 1]) plate(0x0d1218, rect(-.3 + e * .37, .56, .95, 2.85), .075); plate(DOOR, rect(-.3, .05, .8, 3), .09);
    for (const [y, c] of [[1.62, 0xfff6da], [1.62, 0xfff6da]]) k.box(c, .1, .17, .17, HALF - .16, y, s * .86);
  }
  if (hex) k.box(0xe2b03c, 1.7, .1, 2, HALF - 2.4, 3.9, 0);
  k.box(0x23282b, .7, .3, .42, HALF + .05, .86, 0).box(GREY, .12, 2.7, 2.2, -HALF + .04, 2.2, 0); // coupler, gangway
  for (const [x, w] of [[5.2, 1.9], [2.2, 2.6], [-1.6, 1.6], [-5, 3]]) k.box(0x79848a, w, .26, 1.5, x, 4.02, 0); wheels(k, [7.4, 5.5, -9.2]); k.box(0x33393d, 7.5, .5, 2.2, -2, .62, 0); k.base.identity();
};
// Diesel engine of the 1970s and 80s with the cab in the middle, after the type V 100 that is documented here for 1991 and 1992
const diesel = k => { k.box(0x7d2620, 13.4, .5, 2.7, 0, 1.15, 0).box(0x7d2620, 5.4, 1.75, 1.9, 3.9, 2.25, 0).box(0x7d2620, 4.4, 1.75, 1.9, -4.4, 2.25, 0).box(0xd9cfb4, 13.5, .14, 2.74, 0, 1.42, 0); body(k, 0x7d2620, 2.9, 1.4, 4.15, -.5); k.box(GLASS, 3, .75, 2, -.5, 3.25, 0).box(GLASS, 1.9, .75, 2.82, -.5, 3.25, 0).box(0x565c5e, 5, .08, 1.7, 3.9, 3.16, 0).box(0x565c5e, 4, .08, 1.7, -4.4, 3.16, 0);
  for (const e of [-1, 1]) for (const s of [-1, 1]) k.box(0xfff3cf, .12, .2, .2, e * 6.75, 1.7, s * .8); for (let x = 2; x < 6.4; x += .6) for (const s of [-1, 1]) k.box(0x4d1512, .4, 1.1, .04, x, 2.2, s * .96); for (const y of [2.3]) for (const s of [-1, 1]) k.box(0xc9c3b0, 12.8, .04, .04, 0, y, s * 1.3); wheels(k, [-4.9, -2.9, 2.9, 4.9], .5); };
const coach = (c, roof) => k => { body(k, c, 18.6, 1, 4); k.box(roof, 18.4, .3, 2.1, 0, 3.86, 0); windows(k, -7.2, 7.2, 10, 2.75, .85, 1.05); for (const e of [-1, 1]) k.box(BLACK, 1, .9, 1.4, e * 9.5, 2.6, 0); wheels(k, [-7.4, -5.4, 5.4, 7.4]); };
const steam = k => { k.add(new THREE.CylinderGeometry(.82, .82, 6.2, 16).rotateZ(Math.PI / 2), BLACK, new THREE.Matrix4().makeTranslation(1.6, 2.45, 0)); k.bar(BLACK, V(4, 3.1, 0), V(4, 4.2, 0), .24, .3, 10).bar(BLACK, V(1.6, 3.1, 0), V(1.6, 3.8, 0), .34, .3, 10); k.box(BLACK, 2.6, 2.7, 2.7, -2.6, 2.5, 0).box(0x2e3336, 3.1, .15, 2.9, -2.6, 3.92, 0).box(GLASS, .9, .7, 2.74, -2.4, 3.1, 0).box(BLACK, 1.7, 1.5, 2.6, -4.6, 1.95, 0).box(BLACK, 5, 1.1, .6, 1, 1.7, 1.02).box(BLACK, 5, 1.1, .6, 1, 1.7, -1.02).box(0x7a1f1a, 9.6, .3, 1.9, -.3, 1.05, 0).box(0x7a1f1a, .2, .5, 2.6, 4.8, 1, 0);
  for (const x of [-1.5, .1, 1.7]) for (const s of [-1, 1]) k.wheel(0x7a1f1a, .62, .13, x, .62, s * .74); wheels(k, [-4.2, 3.7]); for (const s of [-1, 1]) k.box(0x9aa3a8, 3.5, .1, .06, .1, .62, s * .86).wheel(BLACK, .3, .5, 3.6, .8, s * 1.1); };
// The big six-axle diesel, class 132, dark red with a pale stripe
const ludmilla = k => { body(k, 0x8a2a22, 19.6, 1.15, 3.95, 0, 1.42); k.box(0x6e7274, 17, .2, 2.1, 0, 3.95, 0).box(0xe0d6b8, 19.7, .3, 2.88, 0, 1.75, 0).box(0x3a3d3e, 19.7, .35, 2.5, 0, 1.05, 0).box(0x2c2f30, 6, .75, 2.3, 0, .75, 0);
  for (const e of [-1, 1]) { k.box(GLASS, .1, .8, 2.1, e * 9.82, 2.95, 0).box(0x8a2a22, .14, .85, .16, e * 9.83, 2.95, 0).box(0xe0d6b8, .1, .3, 2.7, e * 9.82, 1.75, 0).box(BLACK, .5, .3, 2.6, e * 10, 1, 0); for (const s of [-1, 1]) { k.box(GLASS, 1, .75, 2.86, e * 8.6, 2.95, 0).box(0xfff3cf, .12, .22, .22, e * 9.84, 1.4, s * .9); k.box(0x5d1a15, .8, 1.9, 2.86, e * 7.3, 2.3, 0); } wheels(k, [e * 7.9, e * 6.2, e * 4.5], .52); k.box(0x2c2f30, 4.6, .5, 2.2, e * 6.2, .75, 0); }
  for (let x = -4.8; x < 5; x += 1.6) for (const s of [-1, 1]) k.box(0x5d1a15, 1.1, .7, .04, x, 3, s * 1.43).add(new THREE.CylinderGeometry(.62, .62, .1, 12), 0x3a3d3e, new THREE.Matrix4().makeTranslation(x * .8, 4.05, 0)); };
// Class 50.35, ten coupled wheels and a tender, 22.9 m
const fifty = k => { const at = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z), RED = 0x9a2219;
  k.add(new THREE.CylinderGeometry(.92, .92, 8.6, 18).rotateZ(Math.PI / 2), BLACK, at(5.1, 3.05, 0)).add(new THREE.CylinderGeometry(.96, .96, .3, 18).rotateZ(Math.PI / 2), 0x2b2e30, at(9.5, 3.05, 0)).box(BLACK, 2.6, 1.7, 2, 1, 2.6, 0); k.bar(BLACK, V(8.5, 3.8, 0), V(8.5, 4.35, 0), .3, .33, 12); for (const x of [6.6, 4.8, 3]) k.box(BLACK, 1.1, .55, .9, x, 4, 0);
  k.box(BLACK, 2.5, 2.3, 2.8, -1.4, 2.85, 0).box(0x2e3336, 3, .16, 3, -1.4, 4.05, 0).box(GLASS, .9, .65, 2.86, -1.1, 3.3, 0).box(BLACK, 11.4, .12, 2.7, 4.3, 1.95, 0).box(RED, 11, .35, 1.2, 4.4, 1.1, 0).box(RED, .2, .55, 2.7, 10.7, 1.05, 0); for (const s of [-1, 1]) { k.add(new THREE.CylinderGeometry(.36, .36, 1.4, 12).rotateZ(Math.PI / 2), BLACK, at(8.7, 1, s * 1.15)).box(0xaab3b8, 6.6, .13, .06, 3.5, .7, s * .92).box(0xaab3b8, 3, .1, .06, 6.8, .85, s * .98).box(BLACK, 1.7, 1.5, .07, 9.4, 2.75, s * 1.35).box(0xfff3cf, .12, .22, .22, 10.75, 1.55, s * .8); for (const x of [.6, 2.1, 3.6, 5.1, 6.6]) k.wheel(RED, .7, .13, x, .7, s * .74); }
  wheels(k, [9.4], .42); k.box(BLACK, 6.8, 2.1, 2.7, -7.4, 2.25, 0).box(0x1c1a19, 4.2, .5, 2.2, -6.8, 3.4, 0).box(RED, 7, .3, 2, -7.4, 1, 0); for (const s of [-1, 1]) for (const x of [-4.8, -6.4, -8.4, -10]) k.wheel(RED, .48, .13, x, .48, s * .74); };
// A small engine and short compartment coaches of the first decades
const early = k => { const at = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z), G = 0x2e4a38, RED = 0x7a1f1a; k.add(new THREE.CylinderGeometry(.62, .62, 4, 16).rotateZ(Math.PI / 2), G, at(2.5, 2, 0)).add(new THREE.CylinderGeometry(.65, .65, .25, 16).rotateZ(Math.PI / 2), BLACK, at(4.6, 2, 0)); k.bar(BLACK, V(4.2, 2.4, 0), V(4.2, 3.9, 0), .17, .2, 10).bar(BLACK, V(4.2, 3.85, 0), V(4.2, 4.05, 0), .3, .22, 10).bar(0xb98d3a, V(2.2, 2.5, 0), V(2.2, 3.2, 0), .32, .26, 12); k.box(G, 1.4, 1.5, 2.2, -.3, 1.95, 0).box(G, .1, 1.1, 2.2, .35, 3.1, 0).box(0x2e3336, 1.7, .1, 2.4, -.5, 3.7, 0).box(GLASS, .14, .5, 1.6, .35, 3.1, 0).box(RED, 6.6, .28, 1.8, 1.8, 1.05, 0).box(RED, .2, .4, 2.3, 5.1, 1, 0); for (const s of [-1, 1]) { k.bar(0x2e3336, V(-1.2, 1.2, s * 1.1), V(-1.2, 3.7, s * 1.1), .04).box(0xaab3b8, 2, .1, .06, 1.2, .75, s * .86).add(new THREE.CylinderGeometry(.24, .24, .8, 10).rotateZ(Math.PI / 2), BLACK, at(3.7, .9, s * 1)); for (const x of [.3, 2.1]) k.wheel(RED, .76, .12, x, .76, s * .74); k.wheel(RED, .48, .12, 4, .48, s * .74); }
  k.box(G, 3.8, 1.1, 2.2, -3.8, 1.7, 0).box(0x1c1a19, 3, .4, 1.7, -3.8, 2.35, 0); wheels(k, [-2.7, -4.9], .48); };
const compartments = c => k => { k.box(c, 8.6, 1.95, 2.5, 0, 2.05, 0).box(0x5b5b57, 8.9, .14, 2.7, 0, 3.1, 0).box(0x5b5b57, 8.8, .12, 1.8, 0, 3.22, 0).box(BLACK, 8.8, .25, 2, 0, .95, 0); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const x = -3.2 + i * 2.14; k.box(GLASS, .55, .6, .04, x, 2.5, s * 1.26); for (const d of [-.68, .68]) k.box(GLASS, .42, .55, .04, x + d, 2.5, s * 1.26); k.box(0xc9a85a, .05, 1.7, .03, x - .36, 2.05, s * 1.26).box(0xc9a85a, .05, 1.7, .03, x + .36, 2.05, s * 1.26).box(0x4b4442, 8, .06, .35, 0, .75, s * 1.35); } wheels(k, [-3, 3], .46); };
// A flat wagon with tree trunks between stakes
const timber = n => k => { k.box(0x7a3a2a, 14, .28, 2.5, 0, 1.15, 0).box(BLACK, 13, .3, 1.2, 0, .9, 0); wheels(k, [-5.6, -4, 4, 5.6]); for (let i = 0; i < 8; i++) for (const s of [-1, 1]) k.box(0x3b3f42, .1, 1.7, .1, -6.3 + i * 1.8, 2.1, s * 1.25); for (const x of [-3.4, 3.4]) for (let r = 0; r < 4; r++) for (let i = 0; i < 4 - (r > 2); i++) k.bar([0x8a6a48, 0x9b7a54, 0x75573b][(r + i + n) % 3], V(x - 3 - (i * n % 3) * .1, 1.55 + r * .5, -.85 + i * .55 + (r > 2) * .27), V(x + 3 + (i + n) % 3 * .1, 1.55 + r * .5, -.85 + i * .55 + (r > 2) * .27), .25, .22, 8); };
// years, engine (if any) and cars from the front (towards Thale) with their length over buffers; stack = place of the chimney
const GREEN = coach(0x4d6141, 0x6d716e), OLD = coach(0x4a5a3c, 0x5b5b57);
const TRAINS = [
  { y: [2019, 2400], cars: [[lint(-1), 20.9], [lint(1), 20.9]], guests: [[[fifty, 22.9], [GREEN, 19.6], [GREEN, 19.6], [GREEN, 19.6], [ludmilla, 20.8]], [[ludmilla, 20.8], [timber(1), 15], [timber(2), 15], [timber(3), 15], [timber(4), 15], [timber(5), 15]]] }, { y: [1996, 2018], cars: [[lint(-1, true), 20.9], [lint(1, true), 20.9]] },
  { y: [1989, 1995], engine: [ludmilla, 20.8], cars: [[GREEN, 19.6], [GREEN, 19.6], [GREEN, 19.6]] }, { y: [1988, 1988], engine: [fifty, 22.9], stack: [8.5, 4.4], cars: [[GREEN, 19.6], [GREEN, 19.6], [GREEN, 19.6]] },
  { y: [1970, 1987], engine: [diesel, 14.8], cars: [[GREEN, 19.6], [GREEN, 19.6], [GREEN, 19.6]] }, { y: [1897, 1969], engine: [steam, 11.2], stack: [4, 4.2], cars: [[OLD, 19.6], [OLD, 19.6]] },
  { y: [1862, 1896], engine: [early, 11.6], stack: [4.2, 4.1], cars: [[compartments(0x6b3b2a), 9.4], [compartments(0x47603f), 9.4], [compartments(0xa98c4d), 9.4]] }
];
// Two further trains take turns today, a steam special and a timber train. They are invented, like everything in mini.js, and follow the
// railcar into track 2 and out again after LATE seconds. They stay away during the tours and when the miniature life is switched off.
const LATE = 36, visiting = () => life.on && !document.documentElement.classList.contains('tour');
const TOP = 14, A = .45, GONE = 12, WAIT = 40; // m/s, m/s²: about 50 km/h

// A line of points as a path: at(s) is the point s metres from its start
function path(pts) { const P = pts.map(p => V(p[0], 0, p[1])), L = [0]; for (let i = 1; i < P.length; i++) L[i] = L[i - 1] + P[i].distanceTo(P[i - 1]);
  return { long: L.at(-1), at: s => { s = Math.max(0, Math.min(L.at(-1) - .01, s)); let i = 1; while (L[i] < s) i++; return P[i - 1].clone().lerp(P[i], (s - L[i - 1]) / (L[i] - L[i - 1])); }, near: x => { let i = 1; while (i < P.length - 1 && P[i].x < x) i++; return L[i - 1] + (L[i] - L[i - 1]) * (x - P[i - 1].x) / (P[i].x - P[i - 1].x); } }; }
const EAST = RAILS[14].slice(1).filter(p => p[0] < 3140); // the end lies beyond the last houses
const ONE = path([TABLE, ...RAILS[3].slice(0, 1), ...RAILS[3].slice(1), ...EAST]), TWO = path([TABLE, ...RAILS[0].slice(0, 2), [300, 32.4], [332, 32.8], ...RAILS[3].filter(p => p[0] > 340), ...EAST]);
const S0 = ONE.near(151), S1 = TWO.near(151), smooth = (a, b, t, T) => { const k = Math.max(0, Math.min(1, t / T)); return a + (b - a) * k * k * (3 - 2 * k); };
let puffs = null; const puff = () => { if (!puffs) { const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'), g = x.createRadialGradient(16, 16, 1, 16, 16, 16); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 32, 32); const map = new THREE.CanvasTexture(c); puffs = Array.from({ length: 8 }, (_, i) => new THREE.SpriteMaterial({ map, color: 0xd6d3cf, transparent: true, depthWrite: false, opacity: .6 * (1 - i / 8) })); } return puffs; };

export function train() {
  const g = new THREE.Group(), made = new Map(), table = bridge(), height = p => ground(p.x, p.z); g.add(table); let now = 0;
  // puts a car on a path, its end nearer to Thale s metres from the path's start; flip: turned round
  const put = (m, line, s, len, flip = 0) => { const a = line.at(s + len * .18), b = line.at(s + len * .82); a.y = height(a); b.y = height(b); const d = b.clone().sub(a); m.position.copy(a).add(b).multiplyScalar(.5).y += .44; m.rotation.set(0, Math.atan2(-d.z, d.x) + flip, 0); m.rotateZ((flip > 1 ? -1 : 1) * Math.atan2(d.y, Math.hypot(d.x, d.z))); };
  const make = S => {
    const o = new THREE.Group(), m = paint({ roughness: .5, side: THREE.DoubleSide }), mesh = (f, to = o) => { const k = kit(); f(k); const c = new THREE.Mesh(k.done(), m); to.add(c); return c; };
    const E = S.engine && [mesh(S.engine[0]), S.engine[1]], cars = S.cars.map(([f, len]) => [mesh(f), len]), le = E ? E[1] : 0, tail = cars.reduce((s, c) => s + c[1], 0), smoke = S.stack && puff().map(q => { const s = new THREE.Sprite(q); o.add(s); return s; });
    // times: roll in, turn the engine round (or just wait), leave
    const guests = (S.guests || []).map(l => { const c = new THREE.Group(); o.add(c); return { g: c, cars: l.map(([f, len]) => [mesh(f, c), len]), long: l.reduce((s, q) => s + q[1], 0), steam: l[0][0] === fifty && puff().map(q => { const s = new THREE.Sprite(q); c.add(s); return s; }), at: new THREE.Sphere(V(0, 0, 0), 60) }; });
    const far = ONE.long - S0 - Math.max(le + tail, ...guests.map(q => q.long)) - 20, ramp = TOP * TOP / A / 2, tr = TOP / A, run = (far - ramp) / TOP + tr, dist = t => t < tr ? A * t * t / 2 : Math.min(far, ramp + (t - tr) * TOP);
    const T = { off: 7, table: 24, spin: 15, pass: 38, back: 17, wait: 12 }, stay = E ? T.off + T.table + 2 + T.spin + 2 + T.pass + 3 + T.back + T.wait : WAIT, gone = GONE + (guests.length ? LATE + 14 : 0), total = 2 * run + stay + gone, end = TWO.near(345);
    const u = o.userData = { ball: new THREE.Sphere(V(0, 0, 0), 50), reach: 1800, always: true, at: run - 24, cues: { platform: run + 2, table: run + T.off + T.table - 7, arrive: run - 24, leave: run + stay - 3 },
      move(t) {
        now = t; const round = Math.floor((t + u.at) / total); t = ((t + u.at) % total + total) % total; const railcar = t < total - gone; cars.forEach(c => { c[0].visible = railcar; }); if (E) E[0].visible = railcar; if (smoke) smoke.forEach(s => { s.visible = railcar; });
        guests.forEach((q, i) => { const w = t - LATE; q.g.visible = visiting() && w > 0 && w < total - gone && Math.abs(round) % guests.length === i; if (!q.g.visible) { q.at.center.set(0, -1e6, 0); return; } const e = w < run ? dist(run - w) : w < run + stay ? 0 : dist(w - run - stay); let s = S1 + e; q.cars.forEach(([c, len], n) => { put(c, TWO, s, len, n ? 0 : Math.PI); s += len; }); const c = q.cars[0][0], y = q.at.center.copy(q.cars[2][0].position);
          if (q.steam) { y.set(8.5, 4.4, 0).applyEuler(c.rotation).add(c.position); q.steam.forEach((p, n) => { const a = (n + now * 1.6 % 1) / q.steam.length, k = .8 + a * 4.6; p.position.set(y.x + a * a * 5, y.y + a * 9, y.z - a * 3); p.scale.set(k, k, 1); }); y.copy(q.cars[2][0].position); } }); const d = t < run ? dist(run - t) : t < run + stay ? 0 : dist(t - run - stay); let s = S0 + d + le; for (const [c, len] of cars) { put(c, ONE, s, len); s += len; }
        let angle = table.userData.one; if (E) { let q = t - run, x = V(0, 0, 0); // the engine
          if (q < T.off) put(E[0], ONE, S0 + d, le, Math.PI);
          else if ((q -= T.off) < T.table) put(E[0], ONE, smooth(S0, -le / 2, q, T.table) , le, Math.PI);
          else if ((q -= T.table) < T.spin + 4) { angle = smooth(table.userData.one, table.userData.two - Math.PI, q - 2, T.spin); }
          else if ((q -= T.spin + 4) < T.pass) { angle = table.userData.two; put(E[0], TWO, smooth(-le / 2, end, q, T.pass), le); }
          else if ((q -= T.pass + 3) < T.back) { angle = table.userData.two; put(E[0], TWO, 0, le); const s1 = smooth(ONE.near(345), S0 + le + tail, q, T.back); put(E[0], ONE, s1, le); }
          else put(E[0], ONE, S0 + d + le + tail, le);
          const c = E[0].position; if (t > run && (Math.hypot(c.x - TABLE[0], c.z - TABLE[1]) < le)) { const on = t - run - T.off - T.table; if (on > 0 && on < T.spin + 4) { E[0].position.set(TABLE[0], .5, TABLE[1]); E[0].rotation.set(0, angle + Math.PI, 0); } }
          if (smoke) { x.set(S.stack[0], S.stack[1], 0).applyEuler(E[0].rotation).add(c); smoke.forEach((p, i) => { const a = (i + now * 1.6 % 1) / smoke.length, k = .7 + a * 3.4; p.position.set(x.x + a * a * 4, x.y + a * 7, x.z - a * 2.5); p.scale.set(k, k, 1); }); } }
        table.rotation.y = angle; const mid = ONE.at(S0 + d + 35); u.ball.center.set(mid.x, height(mid), mid.z);
      } }; u.where = q => { const round = Math.floor((q + u.at) / total), t = ((q + u.at) % total + total) % total, l = [], go = (line, s, w, long) => { const e = w < run ? dist(run - w) : w < run + stay ? 0 : dist(w - run - stay); l.push([line, s + e, s + e + long]); }; if (t < total - gone) go(ONE, S0, t, le + tail); guests.forEach((q, i) => { const w = t - LATE; if (visiting() && w > 0 && w < total - gone && Math.abs(round) % guests.length === i) go(TWO, S1, w, q.long); }); return l; }; // where the trains are at another moment
    u.call = (x, lead) => { const e = ONE.near(x) - S0; let w = 0; while (dist(w) < e && w < run) w += .25; u.at = run - w - lead - now; };
    u.balls = [u.ball, new THREE.Sphere(V(170, 0, 50), 190), ...guests.map(q => q.at)]; g.add(o); return o;
  };
  let on = []; return { g, movers: () => on, get now() { return now; },
    // for the level crossings (gates.js): is a train at this x of the line within so many seconds? call: the next one is there after lead seconds
    due(x, t, ahead) { for (const o of on) for (let q = 0; q <= ahead; q += 1.5) for (const [line, a, b] of o.userData.where(t + q)) { const c = line.near(x); if (a < c + 7 && b > c - 7) return true; } return false; },
    call(x, lead) { for (const o of on) { o.userData.call(x, lead); o.userData.move(now); } },
    // starts the train at a chosen moment: platform, table, arrive or leave
    cue(k) { for (const o of on) { const c = o.userData; c.at = c.cues[k] - now; c.move(now); } },
    year(y, open) { on = []; table.visible = open && y < 2003; for (const S of TRAINS) { const yes = open && y >= S.y[0] && y <= S.y[1]; let o = made.get(S); if (yes && !o) { made.set(S, o = make(S)); if (still) o.userData.at = o.userData.cues.platform; o.userData.move(now); } if (o) { if (yes) on.push(o); else o.visible = false; } } } };
}
