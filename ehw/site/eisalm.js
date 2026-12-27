// The Eis-Alm, an ice cream parlour by the Bode. The survey has no 3D building of it. Outline: © OpenStreetMap contributors, the same as
// the roof on the aerial photo of 29 May 2026, which also shows the awning. Heights: surface model of 13 August 2024. Front, colours and
// the row of arched windows are read by eye from a published photo; the sides and the back are assumed to match.
import * as THREE from './vendor/three.js';
import { ground } from './terrain.js';
import { paint } from './sights-kit.js';

const RED = 0x9a1c1f, EDGE = 0x8f9296, WALL = 0xd9d0c4, FRAME = 0x2c3034, STONE = 0xb39c7d, WOOD = 0x9a6238, HEDGE = 0x5e7a3a;
const AT = [-204.3, -5.7], TURN = -13.9, W = 12.5, D = 8.75; // middle, turn, half width and half depth of the roof; the front looks along +z of its own frame

const rock = r => new THREE.IcosahedronGeometry(r, 1).scale(1.25, .75, 1);

export function eisalm() {
  const K = paint(), rad = Math.PI / 180, c = Math.cos(TURN * rad), s = Math.sin(TURN * rad), spot = (x, z) => [AT[0] + x * c + z * s, AT[1] - x * s + z * c], y = ground(...spot(-W, D)), low = (x, z) => ground(...spot(x, z)) - y;
  K.at(AT[0], y, AT[1], TURN);
  const eave = 3.9, a = W - 1.4, b = D - 1.4, X = 6.7, Z = 3.5, foot = 5.65, head = 6.85, top = 7.8; // X, Z: half size of the raised middle part
  // walls set back under the wide roof, on a base that follows the falling ground
  const ring = (c, x, z, y0, y1, cut = 0) => { const P = [[-x, -z], ...cut ? [[x - cut, -z], [x, -z + cut * .85]] : [[x, -z]], [x, z], [-x, z]]; P.forEach((p, i) => { const q = P[(i + 1) % P.length]; K.quad(c, [p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]]); }); };
  ring(WALL, a, b, -.1, eave, 3.4); ring(STONE, a + .05, b + .05, -4, .12, 3.4); K.top(STONE, ...[[-a, -b], [a - 3.4, -b], [a, -b + 2.9], [a, b], [-a, b]].map(p => [p[0], .1, p[1]]));
  // lower roof: four slopes up to the middle part, the corner towards the car park cut off, as are the walls below it
  const O = [[-W, -D], [W - 4, -D], [W, -D + 3.4], [W, D], [-W, D]], I = [[-X, -Z], [X, -Z], [X, Z], [-X, Z]], o = i => [O[i][0], eave, O[i][1]], u = i => [I[i][0], foot, I[i][1]];
  K.top(RED, o(0), o(1), u(1), u(0)).top(RED, o(1), o(2), u(1)).top(RED, o(2), o(3), u(2), u(1)).top(RED, o(3), o(4), u(3), u(2)).top(RED, o(4), o(0), u(0), u(3));
  O.forEach((p, i) => { const q = O[(i + 1) % 5]; K.quad(EDGE, [p[0], eave - .22, p[1]], [q[0], eave - .22, q[1]], [q[0], eave, q[1]], [p[0], eave, p[1]]); }); K.top(0xcfc4b4, ...O.map(p => [p[0], eave - .2, p[1]]));
  // raised middle with arched windows, and the upper roof
  ring(WALL, X, Z, foot - .3, head); K.hip(RED, 2 * X, 2 * Z, top - head, 0, head, 0, .7, 6.4); ring(EDGE, X + .7, Z + .7, head - .16, head + .02);
  const arched = (n, half, side, wide) => { for (let i = 0; i < n; i++) { const t = (i - (n - 1) / 2) * 2 * half / n; for (const k of [-1, 1]) K.window(side ? [k * X, foot + .28, t] : [t, foot + .28, k * Z], side ? [0, k] : [k, 0], side ? [k, 0] : [0, k], wide, .82, { arch: true, trim: FRAME, cross: false, edge: .06 }); } };
  arched(6, X - .3, false, 1.55); arched(3, Z - .3, true, 1.5);
  // glass fronts between the pillars; the wide one is the entrance
  const pane = (p, u, n, w, h) => K.window(p, u, n, w, h, { trim: FRAME, edge: .08, deep: .06 });
  for (const [t, w] of [[-8.7, 2.5], [-5.6, 1.3], [-2.8, 3.2], [.1, 1.4], [3, 2.4], [6.5, 2.2], [9.5, 2]]) pane([t, .15, b], [1, 0], [0, 1], w, 3.1);
  for (const t of [-4.6, -1.5, 1.6, 4.7]) for (const k of [-1, 1]) if (k < 0 || t > -4) pane([k * a, .15, t], [0, k], [k, 0], 2, 3.1); for (const t of [-8.5, -4, .5, 5]) K.window([t, 1.4, -b], [-1, 0], [0, -1], 1.4, 1.2, { trim: FRAME, edge: .08 });
  for (const x of [-a, a]) K.bar(EDGE, [x, 0, D - .15], [x, eave - .1, D - .15], .1);
  // forecourt of pinkish paving, the red awning with tables under it, hedges, boulders, a sign of raw wood and the red cow
  const flat = (c, P, h) => K.slab(c, P, Math.min(...P.map(p => low(...p))) - 1.5, h);
  flat(0xb98f74, [[-12, b], [12, b], [11.2, 17], [3, 14.5], [-7, 11.5], [-12, 10]], .06);
  const A = [[-2.6, D + .3], [5.6, D + .3], [7.6, 13.6], [1.4, 16.2]]; K.top(0xb01d22, ...A.map((p, i) => [p[0], i < 2 ? 2.9 : 2.3, p[1]])); A.forEach((p, i) => K.bar(EDGE, [p[0], 0, p[1]], [p[0], i < 2 ? 2.9 : 2.3, p[1]], .1));
  [[.6, 10.6], [3.4, 10.4], [5.4, 11.8], [2.6, 13], [9.4, 9.6], [9.8, 12.4]].forEach(([x, z], i) => { K.cyl(0x3a3d40, .5, .06, x, .75, z).cyl(0x3a3d40, .05, .72, x, .05, z); for (let j = 0; j < 4; j++) { const t = j * Math.PI / 2 + .6, d = [0xb5402f, 0x3f6fa0, 0x5b9a5a][(i + j) % 3], cx = x + .85 * Math.cos(t), cz = z + .85 * Math.sin(t); K.box(d, .42, .06, .42, cx, .47, cz).box(d, .42, .5, .05, cx, .5, cz + (Math.sin(t) > 0 ? .2 : -.2)); for (const m of [-.17, .17]) K.box(d, .04, .45, .04, cx + m, .04, cz); } });
  for (const [x, z, w, d] of [[-.4, 11.4, 1.1, 2.2], [11, 14.4, .9, 2.2]]) K.box(HEDGE, w, 1.35, d, x, 0, z);
  for (const [x, z, r] of [[-11.4, 9.7, .7], [-9.6, 11, .85], [-6.6, 12, .8], [8.8, 16.6, 1], [-13.4, 5, .6], [-13.6, 1, .6]]) K.geo(0xb29b7c, rock(r), x, low(x, z) + r * .35, z);
  for (const x of [-4.6, -2.2]) K.box(WOOD, .18, 1.3, .18, x, 0, 12.6); K.box(0xb0713c, 3.1, .75, .12, -3.4, .65, 12.72).text(0xf3e6c8, 'Eis-Alm', [-4.5, .83, 12.8], [1, 0], .4);
  const m = -12.6, n = 8.6; K.box(RED, 1.7, .75, .6, m, .75, n).box(RED, .5, .5, .42, m - 1.05, 1.15, n).box(0xe7dcc8, .16, .3, .36, m - 1.36, 1.15, n); for (const i of [-.65, .65]) for (const j of [-.2, .2]) K.box(RED, .16, .8, .16, m + i, 0, n + j);
  return K.at().done();
}
