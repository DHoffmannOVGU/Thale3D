// The Bodetal Therme: long planted flat roofs, a turned glass hall with a tilted timber roof towards the Bode, the glazed entrance on
// the car park, two red sauna pavilions in the garden, and both outdoor pools.
// Outlines and heights: state survey LoD2 and surface model of 13 August 2024. Pools, terraces, roof lights, parasols and the wide roofs of
// the pavilions: traced from the aerial photo of 29 May 2026. Colours, glazing, timber, sign and flue: by eye from published photos. The north
// and east walls, the lean of the glass, the inside of the hall and the exact furniture are assumed. The operator's logo is left out on purpose.
import * as THREE from './vendor/three.js';
import { sheet, std } from './terrain.js';
import { paint, GLASS } from './sights-kit.js';

const PLASTER = 0xdedad0, LILAC = 0xdcdee4, RED = 0xb01824, FASCIA = 0xd9dce2, WHITE = 0xf2f2ee, FRAME = 0x3f474d, PLANTED = 0x746b4c, TIMBER = 0xb87f47, METAL = 0xc9cfd4, PAVING = 0xcdc8bc, DECK = 0x9a948b, STONE = 0xb9b5ab, LOUNGE = 0x6d655c;
// Its own frame: x across the long building from its north-west corner, z along it to the south; heights above 171 m, as in the survey
const AT = [-108.18, 191.67], TURN = -17.23, C = Math.cos(TURN / 180 * Math.PI), S = Math.sin(TURN / 180 * Math.PI), spot = (x, z) => [AT[0] + x * C + z * S, AT[1] - x * S + z * C];
const HALL = [-109.03, 230, -62.08], POOL = 5.15, TOP = 13.75, LOW = 9.75; // garden level, upper and lower flat roof
const arc = (x, z, r, a, b, n = 18) => Array.from({ length: n + 1 }, (_, i) => { const t = (a + (b - a) * i / n) * Math.PI / 180; return [x + r * Math.cos(t), z + r * Math.sin(t)]; });
const grow = (P, d) => P.map((p, i) => { // outline moved outwards by d
  const a = P[(i + P.length - 1) % P.length], b = P[(i + 1) % P.length], n = (s, t) => { const l = Math.hypot(t[0] - s[0], t[1] - s[1]) || 1; return [(t[1] - s[1]) / l, -(t[0] - s[0]) / l]; }, u = n(a, p), v = n(p, b), k = Math.max(.35, 1 + u[0] * v[0] + u[1] * v[1]); return [p[0] + (u[0] + v[0]) * d / k, p[1] + (u[1] + v[1]) * d / k]; });

// flat roof with planting behind a pale parapet
function flat(K, P, y, edge = WHITE, w = .55) {
  K.top(PLANTED, ...P.map(p => [p[0], y, p[1]])); const I = grow(P, -w); P.forEach((p, i) => { const j = (i + 1) % P.length, q = P[j], a = I[i], b = I[j], h = y + .28; K.quad(edge, [p[0], y - .3, p[1]], [q[0], y - .3, q[1]], [q[0], h, q[1]], [p[0], h, p[1]]).quad(edge, [a[0], y, a[1]], [b[0], y, b[1]], [b[0], h, b[1]], [a[0], h, a[1]]).top(edge, [p[0], h, p[1]], [q[0], h, q[1]], [b[0], h, b[1]], [a[0], h, a[1]]); });
}
const parasol = (K, x, z, r = 1.7, c = WHITE, y = POOL) => { K.cyl(0x8c8c88, .04, 2.5, x, y, z, .04, 6).geo(c, new THREE.ConeGeometry(r * 1.3, .55, 4, 1, true), x, y + 2.5, z, [0, Math.PI / 4 + .3, 0]); };
const lounger = (K, x, z, deg, y = POOL, c = LOUNGE) => { const a = deg / 180 * Math.PI, u = [Math.cos(a), Math.sin(a)], n = [-u[1] * .3, u[0] * .3], q = (t, h, s) => [x + u[0] * t + n[0] * s, y + h, z + u[1] * t + n[1] * s]; K.quad(c, q(-.95, .36, -1), q(.35, .32, -1), q(.35, .32, 1), q(-.95, .36, 1)).quad(c, q(.35, .32, -1), q(.95, .85, -1), q(.95, .85, 1), q(.35, .32, 1)); for (const t of [-.7, .3]) K.bar(0xb9bcbd, q(t, .3, -1), q(t, 0, -1), .05).bar(0xb9bcbd, q(t, .3, 1), q(t, 0, 1), .05); };

// red pavilion under a wide white roof slab: W walls, R roof, both [x0, z0, x1, z1] in the frame of the building
function pavilion(K, W, R, y, top, spec) {
  const O = ([a, b, c, d]) => [[a, b], [c, b], [c, d], [a, d]], under = top - .95; K.walls(O(W), y, under + .05, spec, -2.5);
  K.poly(WHITE, O(R).map(p => [p[0], under, p[1]])); O(R).forEach((p, i, l) => { const q = l[(i + 1) % 4]; K.quad(FASCIA, [p[0], under, p[1]], [q[0], under, q[1]], [q[0], top, q[1]], [p[0], top, p[1]]); }); flat(K, O(R), top - .05, FASCIA, .5);
}

export function therme() {
  const K = paint(), clear = paint(), home = () => K.at(AT[0], 0, AT[1], TURN); home();
  const wall = (P, y0, y1, spec, low = -3) => { for (let i = 0; i < P.length - 1; i++) { const [a, b] = [P[i], P[i + 1]]; K.wall([[a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]], typeof spec === 'function' ? spec(i) : spec, y0, low); } };
  const dark = { trim: FRAME, edge: .06, cross: false };

  // long building: north wing by the car park, wider middle part, single-storey south wing. The outline steps in behind the glass hall
  const N = [[0, 0], [21.04, 0], [21.04, 22.2], [30.5, 22.2], [30.5, 83], [15.03, 83], [15.03, 60.7], [18.3, 56.5], [4.9, 43.3], [0, 47.8]], Z = [[15.03, 83], [30.55, 83], [30.55, 113], [15.03, 113]];
  wall([N[1], N[0]], POOL, TOP, { c: LILAC, rows: [{ y: .1, h: 2.4, w: 2.2, bay: 9, door: 0x8a9094, trim: FRAME }] });
  wall([N[0], [0, 30]], POOL, TOP, { c: PLASTER, rows: [{ y: 6.2, h: 1.1, w: 1.45, bay: 1.6, n: 9, pad: 14, ...dark }] }); wall([[0, 30], N[9]], POOL, TOP, { c: PLASTER });
  wall([N[2], N[1]], 8.2, TOP, { c: LILAC }, -4); wall([N[3], N[2]], 9, TOP, { c: LILAC }, -4);
  wall([N[4], N[3]], 9.4, TOP, { c: PLASTER, rows: [{ y: 2.4, h: 1.2, w: 1.9, bay: 2.1, n: 9, pad: 40, ...dark }] }, -5); wall([N[5], N[4]], 9.6, TOP, { c: PLASTER });
  wall([N[6], N[5]], POOL, TOP, { c: PLASTER, rows: [{ y: 6.3, h: .95, w: 1.35, bay: 1.45, n: 6, pad: 12, ...dark }, { y: .1, h: 2.5, w: 1.7, bay: 2.6, n: 7, trim: FRAME, edge: .06 }] });
  for (const z of [64.5, 79.5]) K.window([15.03, 9.2, z], [0, 1], [-1, 0], .6, 3.2, { trim: FRAME, edge: .06, cross: false });
  flat(K, N, TOP);
  // south wing: glazed from the floor up under a grey fascia, with slim white columns in front
  wall([Z[0], Z[3]], POOL, LOW, { c: PLASTER, rows: [{ y: .08, h: 2.25, w: 1.5, bay: 1.62, n: 16, pad: 2, trim: FRAME, edge: .06 }, { y: 2.45, h: 1.3, w: 1.5, bay: 1.62, n: 16, pad: 2, ...dark }] }); wall([Z[2], Z[3]], LOW - 1.5, LOW, { c: PLASTER }); wall([Z[1], Z[2]], LOW - 1.5, LOW, { c: PLASTER });
  flat(K, Z, LOW, FASCIA); K.box(FASCIA, 1.1, .5, 27.6, 14.6, LOW - .45, 97); for (let z = 85; z < 110; z += 4.8) K.cyl(WHITE, .11, LOW - POOL - .4, 14.25, POOL, z, .11, 8);

  // on the roofs, from the aerial photo: roof lights, vents, the round flue head, ducts and the open well
  const up = (x, z, f, y = TOP) => { const a = x - AT[0], b = z - AT[1]; f(a * C - b * S, a * S + b * C, y); };
  for (const [x, z] of [[-115.2, 228.3], [-106.7, 231], [-101.5, 232.6], [-119.2, 304.7]]) up(x, z, (a, b, y) => K.box(WHITE, 1.3, .35, 1.3, a, y, b).box(0x6f8792, .8, .05, .8, a, y + .35, b), x < -119 ? LOW : TOP);
  for (const [x, z] of [[-90.4, 225], [-98.8, 227.6], [-99.3, 231], [-108.6, 268.3], [-107.2, 267.4], [-116, 272], [-106, 275.2], [-107, 260.5]]) up(x, z, (a, b, y) => K.cyl(METAL, .32, .9, a, y, b, .32, 10).cyl(0xe6e8e8, .45, .12, a, y + .95, b, .3, 10));
  up(-92.4, 232, (a, b, y) => { K.cyl(0x5a6165, 1.15, 2, a, y, b, 1.15, 20); for (let i = 0; i < 4; i++) K.cyl(0x8d9599, 1.3, .1, a, y + .45 + i * .45, b, 1.3, 20); });
  up(-104.5, 259.3, (a, b, y) => K.box(METAL, 6.6, .8, .8, a, y + .4, b).box(METAL, 1.2, 1.5, 1.4, a + 3.3, y, b)); up(-103.8, 272.2, (a, b, y) => { for (const [w, d, u, v] of [[4.4, .3, 0, -1.6], [4.4, .3, 0, 1.6], [.3, 3.4, -2.1, 0], [.3, 3.4, 2.1, 0]]) K.box(WHITE, w, .5, d, a + u, y, b + v); K.box(0x33383b, 4, .06, 3, a, y, b); });
  up(-116.3, 295.2, (a, b, y) => { K.box(WHITE, 4, .45, 4, a, y, b); for (let i = 0; i < 4; i++) { const p = [[-1.7, -1.7], [1.7, -1.7], [1.7, 1.7], [-1.7, 1.7]], q = p[i], r = p[(i + 1) % 4]; K.tri(GLASS, [a + q[0], y + .46, b + q[1]], [a + r[0], y + .46, b + r[1]], [a, y + 1.35, b]).bar(WHITE, [a + q[0], y + .46, b + q[1]], [a, y + 1.38, b], .09); } }, LOW);

  // entrance on the car park: tall glazing under a roof that rises towards the guests, on timber rafters
  { const z0 = 9.6, z1 = 22.9, x0 = 14.4, x1 = 23.6, h0 = 13.9, h1 = 15, floor = 9.15, g = 21.15; K.quad(FRAME, [g, floor, z0 + .5], [g, floor, 22.1], [g, 14.5, 22.1], [g, 14.5, z0 + .5]); const n = 7, w = (22.1 - z0 - .5) / n;
    for (let i = 0; i < n; i++) for (const [y, h] of [[floor + .08, 2.3], [floor + 2.5, 1.45], [floor + 4.05, 1.1]]) K.window([g, y, z0 + .5 + w * (i + .5)], [0, 1], [1, 0], w - .16, h, { trim: null, deep: 0, cross: false });
    K.roof(METAL, [[x0, h0, z0], [x1, h1, z0], [x1, h1, z1], [x0, h0, z1]], WHITE, .35).poly(TIMBER, [[x0, h0 - .02, z0], [x1, h1 - .02, z0], [x1, h1 - .02, z1], [x0, h0 - .02, z1]]); for (let i = 0; i < 9; i++) { const z = z0 + .3 + i * 1.58; K.bar(TIMBER, [19.6, 14.35, z], [23.4, 14.8, z], .16, .34); }
    for (const z of [z0 + .3, z1 - .3]) K.quad(PLASTER, [x0 + .2, TOP, z], [g, TOP, z], [g, 14.7, z], [x0 + .2, h0, z]); for (const z of [11.5, 16, 20.6]) K.cyl(WHITE, .09, h1 - .4 - floor, 23, floor, z, .09, 8);
    K.box(STONE, 3.4, 2.2, 12.6, 22.8, floor - 2.2, 16.2); for (let i = 0; i < 6; i++) K.box(STONE, .34, .16, 3, 24.7 + i * .34, floor - .32 - i * .16, 20.6); K.box(STONE, 1.9, 1.3, .22, 25.4, 8, 18.8); for (const y of [.55, 1]) K.bar(0x9aa1a5, [24.4, floor + y, 10], [24.4, floor + y, 18.9], .05); for (let z = 10; z < 19; z += 1.48) K.bar(0x9aa1a5, [24.4, floor, z], [24.4, floor + 1, z], .05); // landing, steps and railing
    K.box(0x2e3438, .12, 2.1, 7, 21.12, 10.6, 5).text(0x4aa3d8, 'Bodetal Therme', [21.2, 11.55, 7.95], [0, -1], .52).text(WHITE, 'im Sagenharz', [21.2, 10.95, 6.2], [0, -1], .3); // plain letters instead of the logo
    K.cyl(0xb4b6b2, .55, 14, 17.2, 5, -.85, .55, 14).cyl(0x8d9290, .58, .12, 17.2, 16.2, -.85, .58, 14).cyl(0x777c7c, .4, .5, 17.2, 19, -.85, .3, 10); }

  // shelter with the ticket machine on the car park, and the low concrete walls that lead the way there
  { K.at(); const P = [[-79.4, 206.9], [-71.9, 209.4], [-73.6, 215.3], [-81.2, 212.9]], y = 9, h = 12.65; K.roof(METAL, P.map(p => [p[0], h, p[1]]), FRAME, .32).poly(0x7c776e, P.map(p => [p[0], h - .02, p[1]])); for (const p of grow(P, -.5)) K.cyl(0x6d757a, .08, h - 7.5, p[0], 7.5, p[1], .08, 8);
    K.slab(STONE, [[-76.9, 209.3], [-73.2, 210.6], [-74.4, 214.5], [-78, 213.4]], y - 1.5, h).box(0x2f78b5, .5, 1.9, .9, -78.3, y - .1, 211.6);
    for (const [a, b, u, v] of [[[-88.4, 213.6], [-81.6, 215.6], 9.6, 10.4], [[-78.5, 216.8], [-61.6, 222.2], 10.6, 10.8], [[-64, 212], [-58.9, 213.6], 10.4, 10.6], [[-58.9, 213.6], [-61.2, 221.2], 10.6, 10.8]]) { const l = [[a, u], [b, v]]; for (const s of [-.12, .12]) K.quad(STONE, ...[[a, 7, 0], [b, 7, 0], [b, v, 0], [a, u, 0]].map(([p, q]) => [p[0] + s, q, p[1] + s])); K.bar(0xc7c3b9, ...l.map(([p, q]) => [p[0], q, p[1]]), .36, .1); } home(); }

  // red pavilions: one closes the sauna garden in the south, one stands on a raised deck above the river
  const band = { trim: FRAME, edge: .07, cross: false }, tall = { y: .1, h: 2.45, w: 1.9, bay: 2, trim: FRAME, edge: .07 };
  pavilion(K, [-3.5, 112.6, 15.1, 120.8], [-5.8, 110.1, 15.1, 122.7], POOL, 9.25, i => ({ c: RED, rows: [[{ y: 1.6, h: .6, w: 1.45, bay: 1.5, n: 4, pad: 9, ...band }], [], [], [{ y: 1.4, h: .7, w: 1.4, bay: 1.5, n: 3, ...band }]][i] ?? [] }));
  for (const x of [8.2, 10.2, 12.2]) K.window([x, POOL + .1, 112.6], [1, 0], [0, -1], 1.85, 2.45, { trim: FRAME, edge: .07 });
  { const y = 6.1; pavilion(K, [-23.5, 93.5, -15.7, 105.1], [-26, 91.2, -13.3, 107.4], y, 10.25, i => ({ c: RED, rows: i % 2 ? [{ ...tall, n: 5, pad: 1 }] : [{ y: 1.3, h: .8, w: 1.5, bay: 1.6, n: 3, ...band }] }));
    const D = [[-25.8, 91.6], [-13.1, 91.6], [-13.1, 107.2], [-25.8, 107.2]]; K.slab(0x6f7478, D, y - .55, y - .02, DECK); for (const x of [-25, -19.5, -14]) for (const z of [92.4, 99.4, 106.4]) K.box(STONE, .35, 6, .35, x, y - 6.5, z);
    for (const [a, b] of [[D[1], D[0]], [D[0], D[3]], [D[3], D[2]], [D[2], [-13.1, 101.3]], [[-13.1, 98.7], D[1]]]) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 1.6)); K.bar(0xc3c9cc, [a[0], y + 1.02, a[1]], [b[0], y + 1.02, b[1]], .06); for (let i = 0; i <= n; i++) { const x = a[0] + (b[0] - a[0]) * i / n, z = a[1] + (b[1] - a[1]) * i / n; K.bar(0xc3c9cc, [x, y, z], [x, y + 1.02, z], .05); } clear.at(AT[0], 0, AT[1], TURN).quad(0xcfe6e2, [a[0], y + .1, a[1]], [b[0], y + .1, b[1]], [b[0], y + .95, b[1]], [a[0], y + .95, a[1]]); }
    for (let i = 0; i < 5; i++) K.box(DECK, .34, .1, 2.4, -12.9 + i * .34, y - .2 - i * .18, 100); for (const z of [94, 95.2, 103.5, 104.7]) lounger(K, -14.5, z, 180, y); }
  K.cyl(METAL, .45, .9, 0, 9.2, 113, .45, 14).cyl(METAL, .4, .8, -20.5, 10.2, 96.5, .4, 14);

  // glass hall, in its own frame: x along the front, z out towards the river. The roof rises outwards and hangs over on all sides
  K.at(HALL[0], 0, HALL[1], HALL[2]); const X0 = .6, X1 = 19.4, foot = 15.35, head = 16.45, lie = z => 14.42 + z * .118, R = [[-.9, -.7], [20.9, -.7], [20.9, 18.1], [-.9, 18.1]];
  K.roof(METAL, R.map(([x, z]) => [x, lie(z), z]), 0xaab2b8, .42).poly(TIMBER, R.map(([x, z]) => [x, lie(z) - .02, z])); for (let x = -.5; x < 20.8; x += 1.88) K.bar(TIMBER, [x, lie(6) - .2, 6], [x, lie(17.9) - .16, 17.9], .2, .36); K.bar(TIMBER, [-.7, lie(16.4) - .3, 16.4], [20.7, lie(16.4) - .3, 16.4], .24, .4);
  const pane = (a, b, c, d) => clear.at(HALL[0], 0, HALL[1], HALL[2]).quad(0xa9c4cc, a, b, c, d), lean = y => foot + (head - foot) * (y - POOL) / (lie(16.4) - POOL), T = lie(16.4) - .1, rows = [POOL + .1, 7.35, 9.9, 12.4, T], n = 11;
  pane([X0, POOL, foot], [X1, POOL, foot], [X1, T, head], [X0, T, head]); for (let i = 0; i <= n; i++) { const x = X0 + (X1 - X0) * i / n; K.bar(FRAME, [x, POOL, foot], [x, T, head], .1, .22); } for (const y of rows) K.bar(FRAME, [X0, y, lean(y)], [X1, y, lean(y)], .1, .09);
  for (const i of [1, 2, 5, 8, 9]) { const w = (X1 - X0) / n; for (let k = 0; k < 6; k++) { const y = T - .3 - k * .27; K.bar(FRAME, [X0 + i * w + .08, y, lean(y) + .08], [X0 + (i + 1) * w - .08, y, lean(y) + .08], .05, .13); } } // louvres under the eaves
  for (const [x, z0] of [[X0, .4], [X1, .4]]) { const low = TOP + .25, m = 7; pane([x, low, z0], [x, low, 16.3], [x, lie(16.3) - .05, 16.3], [x, lie(z0) - .05, z0]); for (let i = 0; i <= m; i++) { const z = z0 + (16.1 - z0) * i / m; K.bar(FRAME, [x, low, z], [x, lie(z), z], .1, .1); } K.bar(FRAME, [x, low, z0], [x, low, 16.2], .12, .12); const s = x < 9 ? 14.6 : 12.6; pane([x, POOL, s], [x, POOL, foot], [x, low, 16.2], [x, low, s]); K.bar(FRAME, [x, POOL, s], [x, low, s], .12); for (const y of rows.slice(1, 4)) K.bar(FRAME, [x, y, s], [x, y, lean(y)], .08); }
  K.quad(PLASTER, [X0, TOP, .4], [X1, TOP, .4], [X1, lie(.4), .4], [X0, lie(.4), .4]);
  // inside: pale walls, a gallery with loungers, the pool, white columns and the reed roof over the bar
  K.quad(0xe6dcc6, [X0, POOL, 8.5], [X1, POOL, 8.5], [X1, TOP, 8.5], [X0, TOP, 8.5]).poly(0xe3e0d8, [[X0, TOP - .1, .4], [X1, TOP - .1, .4], [X1, TOP - .1, 8.5], [X0, TOP - .1, 8.5]]).box(0xc9bda2, X1 - X0, 3, 13.1 - 6, 10, POOL - 2.95, 11.9).box(0xcdbf9f, X1 - X0, .95, 1.7, 10, POOL, 9.35);
  for (const x of [2.6, 7.6, 12.6, 17.4]) K.cyl(WHITE, .27, lie(12.6) - POOL, x, POOL, 12.6, .27, 14); K.geo(0xa88350, new THREE.CylinderGeometry(1.3, 2.4, 1, 24, 1, true), 14.6, 8.5, 11.4).cyl(0x5b4a3a, 1.2, 1.1, 14.6, POOL, 11.4, 1.2, 18); for (let i = 0; i < 7; i++) lounger(K, 2 + i * 2.4, 9.5, 90, POOL + .95, 0xe3e1da);

  // garden: terraces, planters, parasols and loungers. Outlines in the common coordinates
  K.at(); const outer = [[-136.1, 224.1], [-131, 219.6], ...arc(-126.6, 225.1, 7.05, 235, 397, 20), [-123.6, 230.6], [-121.3, 231.4], [-121.6, 234.3], [-127, 232.6], [-129.4, 231.2], [-131.6, 231.9]], sauna = [...arc(-131.1, 288.5, 5, 40, 322, 26), [-126.2, 288.6], [-123, 290], [-123.4, 291.6], [-126.4, 291.3]];
  const pave = (c, P, y = POOL) => K.slab(c, P, y - 2.5, y);
  pave(PAVING, [[-138.9, 223.6], [-131.6, 217.6], [-127, 215.9], [-125, 211], [-115, 213.6], [-122.6, 238.4], [-124.8, 238.9], [-131.3, 236.6]]); pave(DECK, [[-131.3, 236.6], [-124.9, 238.6], [-121, 239.5], [-112.4, 256], [-114.4, 264.2], [-118.4, 261.6]], POOL + .01);
  pave(PAVING, [[-138.2, 281], [-119.7, 280.4], [-126.2, 301.6], [-140.6, 297.2], [-141.6, 289]]); pave(DECK, [[-139, 272.4], [-134.5, 268.4], [-116.6, 266.5], [-120.2, 281], [-138.4, 280.8]], POOL + .02); pave(PAVING, [[-150.6, 281], [-138.6, 283.6], [-139.8, 287.4], [-151.6, 284.6]]);
  for (const [P, c] of [[outer, 0xd8d6cd], [sauna, 0x7ea3b4]]) { const O = grow(P, -.38), I = grow(P, .38), W = Math.abs(area(O)) > Math.abs(area(I)) ? O : I; W.forEach((p, i) => { const j = (i + 1) % P.length, q = W[j], a = P[i], b = P[j], y = POOL + .34; K.quad(c, [p[0], y - .6, p[1]], [q[0], y - .6, q[1]], [q[0], y, q[1]], [p[0], y, p[1]]).quad(0x5e93ad, [a[0], y - .6, a[1]], [b[0], y - .6, b[1]], [b[0], y, b[1]], [a[0], y, a[1]]).top(c, [p[0], y, p[1]], [q[0], y, q[1]], [b[0], y, b[1]], [a[0], y, a[1]]); }); }
  for (const [x, z] of [[-129.6, 285], [-128.2, 285.6], [-133.6, 220.9]]) { K.bar(0xb9c2c6, [x, POOL, z], [x, POOL + 1.5, z], .1).bar(0xb9c2c6, [x, POOL + 1.5, z], [x - .5, POOL + 1.55, z + .7], .1).bar(0xb9c2c6, [x - .5, POOL + 1.55, z + .7], [x - .7, POOL + 1.2, z + 1], .1); } // water spouts
  for (const [x, z] of [[-122.4, 250.4], [-118.8, 257.8], [-117, 261.2], [-129, 276.2], [-128, 280], [-123, 277.8], [-121.8, 269], [-118.6, 270.4]]) parasol(K, x, z); for (const [x, z] of [[-142.5, 246], [-146, 251]]) K.cyl(0x8c8c88, .04, 2.6, x, POOL, z, .04, 6).geo(0xc22a2e, new THREE.ConeGeometry(.26, 1.7, 8), x, POOL + 1.9, z, [Math.PI, 0, 0]); // the red ones stay closed, as on the photo
  for (let i = 0; i < 9; i++) { lounger(K, -124.9 + i * .95, 241.6 + i * 1.8, 28); if (i % 3) lounger(K, -128 + i * 1.05, 241.4 + i * 1.9, 28); } for (const [x, z, a] of [[-133, 283.4, 60], [-136, 285, 30], [-137, 290, 0], [-134.8, 293.8, -50], [-130, 295.4, -90], [-128.2, 294.6, -100], [-132.6, 274.4, 80], [-131, 275.4, 80], [-126, 274.6, 70]]) lounger(K, x, z, a);
  for (const [x, z, t, c] of [[-133.2, 258.3, 25, WHITE], [-144.8, 257.8, -25, 0x5f7f9f]]) { K.at(x, POOL - .05, z, t); for (const a of [-1.5, 1.5]) for (const b of [-2.4, 2.4]) K.cyl(0xb9bcbd, .05, 2.3, a, 0, b, .05, 6); K.gable(c, 3.2, 5.2, .5, 0, 2.3, 0, { turned: true, over: .1, thick: .06 }); } K.at(); // sun sails on the lawn
  for (const [a, b, h] of [[[-153, 259.6], [-142.6, 263], 1.6], [[-139.6, 264.4], [-116.3, 268.2], 1.5], [[-136, 208.4], [-115.2, 212.6], 1.5], [[-150.2, 262.2], [-157, 270.6], 1.2]]) { const n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2.4); for (let i = 0; i < n; i++) { const p = t => [a[0] + (b[0] - a[0]) * t / n, a[1] + (b[1] - a[1]) * t / n], q = p(i), r = p(i + 1), y = POOL + h / 2 - .1; K.bar(i % 2 ? 0x4e6b3a : 0x587544, [q[0], y, q[1]], [r[0], y, r[1]], 1, h + .3 + (i % 3) * .08); } } // hedges between the gardens
  for (const [x, z] of [[-125.4, 236.6], [-119.4, 254.8], [-139, 278.4], [-137.6, 293.6], [-125.6, 283.4]]) K.box(0x33383c, 1, .9, 1, x, POOL, z).geo(0x55713f, new THREE.IcosahedronGeometry(.62, 1), x, POOL + 1.3, z); for (const [x, z, r] of [[-144.5, 288, .8], [-143, 290, .6], [-145.6, 291.4, .9], [-142.6, 286.4, .5], [-137.4, 270, .7]]) K.geo(0xa39a8a, new THREE.IcosahedronGeometry(r, 1).scale(1, .6, 1), x, POOL + .15, z);

  const g = K.done(), wet = new THREE.MeshStandardMaterial({ color: 0x5cc0d4, roughness: .12, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  const inner = [[X0 + .4, 10.9], [12, 10.9], [12.6, 13.4], [X1 - .4, 13.8], [X1 - .4, 15], [X0 + .4, 15]].map(([x, z]) => { const a = HALL[2] / 180 * Math.PI, c = Math.cos(a), s = Math.sin(a); return [HALL[0] + x * c + z * s, HALL[1] - x * s + z * c]; });
  for (const [P, y] of [[outer, POOL + .22], [sauna, POOL + .22], [inner, POOL + .12]]) { const o = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(P.map(p => new THREE.Vector2(p[0], -p[1])))).rotateX(-Math.PI / 2), wet); o.position.y = y; o.receiveShadow = true; g.add(o); }
  // see-through glass in one mesh of its own
  const c = clear.at().done(), pale = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: .15, transparent: true, opacity: .3, side: THREE.DoubleSide, depthWrite: false }); c.children.forEach(o => { o.material = pale; o.castShadow = o.receiveShadow = false; o.renderOrder = 2; }); g.add(...c.children);
  // paths on the lawn
  for (const P of [[[-142.6, 263], [-139.8, 264.3], [-145, 281], [-147.6, 280.2]], [[-148.4, 285.4], [-145.4, 286.2], [-149.6, 297], [-152.4, 296]]]) g.add(sheet(P, std(0xa39b8a, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), .1, 3));
  return g;
}
const area = P => P.reduce((s, p, i) => { const q = P[(i + 1) % P.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;
