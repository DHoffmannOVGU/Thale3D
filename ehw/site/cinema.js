// The Central-Theater on Bahnhofstraße, the cinema opposite the station: a house of three floors under a mansard roof, a gate on either side
// and the hall behind it. Outline and heights: state survey LoD2 and the aerial photo of 29 May 2026. Street front, gates, dormers and side
// walls are read by eye from photos of 1993 (Jörg Ostheimer) and 2014 (Olaf Meister) on Wikimedia Commons and one of Bodetal Tourismus.
// Assumed: the back, the small annexes beside the hall, everything the trees hide, and how the front looked before 1993.
// cinema-hall.js holds the inside of the hall, cinema-tour.js the story.
import { ground } from './terrain.js';
import { actual, level as flat } from './relief.js';
import { paint } from './sights-kit.js';
import { cut, spot, AT, TURN } from './cinema-tour.js';

export const W = 11.87, D = 11.95, END = -25.55; // width and depth of the house, back end of the hall, in the frame of cinema-tour.js
// height of the pavement: today's, or on the level ground on which the past is shown (relief.js)
export const level = past => (past ? flat : actual)(() => ground(...spot(W / 2, 1))) + .05, stand = (K, past) => K.at(AT[0], level(past), AT[1], TURN), HEADING = Math.atan2(spot(0, -1)[1] - AT[1], spot(0, -1)[0] - AT[0]); // HEADING: from the street towards the screen

const WHITE = 0xf1ede4, TILE = 0x7d3b30, RED = 0xa63a2c, FELT = 0x77787a, BRICK = 0x9a5140;
const LOOKS = {
  first: { wall: 0xcabfa8, side: 0xc4b89f, pillar: 0xb9ad95, trim: 0xe3dac6, plinth: 0x54404a, door: 0x6a4a34, sign: [0x4a3a30, 0x9c3a2a] },
  1993: { wall: 0x776c60, side: 0xc8ad8a, pillar: 0x6d6358, trim: 0x74828f, plinth: 0x54404a, door: 0xd2ae78, sign: [0xeadcb8, 0xe0523a] },
  now: { wall: 0xbcb4ae, side: 0x8f8a83, pillar: 0xa8979a, trim: 0xa7939a, plinth: 0x6b4640, door: 0x6e2c25, sign: [0x2b323d, 0x2b323d], cafe: true }
};

// A window of several lights side by side, with a transom
function lights(K, p, u, n, w, h, m, trim, o = {}) {
  K.window(p, u, n, w, h, { trim: WHITE, cross: false, edge: .05, sill: trim, ...o }); const q = (a, y, d) => [p[0] + u[0] * a + n[0] * d, p[1] + y, p[2] + u[1] * a + n[1] * d];
  for (let i = 1; i < m; i++) K.bar(WHITE, q((i / m - .5) * w, 0, .13), q((i / m - .5) * w, h, .13), .07, .05); K.bar(WHITE, q(-w / 2, h * .7, .13), q(w / 2, h * .7, .13), .05, .07);
  for (const s of [-1, 1]) K.bar(trim, q(s * (w / 2 + .14), -.1, .05), q(s * (w / 2 + .14), h + .14, .05), .16, .1); K.bar(trim, q(-w / 2 - .2, h + .14, .05), q(w / 2 + .2, h + .14, .05), .1, .16);
}
// The name in an arch over the door, its first letters taller. m = metres per dot
function sign(K, cx, y, z, [ink, first], m = .026) {
  const o = document.createElement('canvas'), w = o.width = 190, h = o.height = 72, g = o.getContext('2d', { willReadFrequently: true }), R = 3.5 / m, s = 'CENTRAL THEATER', big = i => i === 0 || i === 8, font = i => `bold ${big(i) ? 34 : 21}px Georgia, "Times New Roman", serif`;
  const wide = [...s].map((c, i) => { g.font = font(i); return c === ' ' ? 3 : g.measureText(c).width + 1; }), all = wide.reduce((a, b) => a + b, 0), k = Math.min(1, 168 / all); let at = -all * k / 2;
  [...s].forEach((c, i) => { const a = (at + wide[i] * k / 2) / R; at += wide[i] * k; g.save(); g.translate(w / 2 + R * Math.sin(a), 36 + R * (1 - Math.cos(a))); g.rotate(a); g.scale(k, k); g.font = font(i); g.textAlign = 'center'; g.fillStyle = big(i) ? '#f00' : '#00f'; g.fillText(c, 0, big(i) ? 5 : 0); g.restore(); });
  const a = g.getImageData(0, 0, w, h).data, on = (i, j) => i < w && a[(j * w + i) * 4 + 3] > 110 ? 1 + (a[(j * w + i) * 4] > 128) : 0;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const c = on(i, j); if (!c) continue; let e = i; while (on(e, j) === c) e++; const x0 = cx + (i - w / 2) * m, x1 = cx + (e - w / 2) * m, y1 = y + (36 - j) * m; K.quad(c === 2 ? first : ink, [x0, y1 - m, z], [x1, y1 - m, z], [x1, y1, z], [x0, y1, z]); i = e - 1; }
}

export function cinema(name = 'now', past = false) {
  const L = LOOKS[name], K = stand(paint(), past), P = 1.12, TOP = 11.2, face = (c, x0, x1, y0, y1, z = 0) => K.quad(c, [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]), U = [1, 0], N = [0, 1], low = -2.5;
  const DOOR = [5.05, 7.05, 3.75];

  // street front: plinth of glazed brick, four pilasters over the full height, the open porch in the middle
  face(L.wall, 0, DOOR[0], low, TOP); face(L.wall, DOOR[1], W, low, TOP); face(L.wall, DOOR[0], DOOR[1], DOOR[2], TOP);
  for (const [a, b] of [[0, .7], [2.85, 3.7], [8.5, 9.4], [11.35, W]]) K.box(L.pillar, b - a, TOP - P, .14, (a + b) / 2, P, .07);
  for (const [a, b] of [[-.02, DOOR[0]], [DOOR[1], 10.05], [11.05, W + .02]]) { K.box(L.plinth, b - a, P + 2.5, .18, (a + b) / 2, low, .09); for (let i = 1; i < 5; i++) K.box(0x3f3033, b - a, .025, .01, (a + b) / 2, i * .22, .185); }
  const [d0, d1, dh] = DOOR, deep = -1.7; K.quad(L.pillar, [d0, 0, 0], [d0, 0, deep], [d0, dh, deep], [d0, dh, 0]).quad(L.pillar, [d1, 0, 0], [d1, 0, deep], [d1, dh, deep], [d1, dh, 0]).quad(L.wall, [d0, dh, 0], [d1, dh, 0], [d1, dh, deep], [d0, dh, deep]); face(L.pillar, d0, d1, 0, dh, deep);
  for (let i = 0; i < 6; i++) K.box(i % 2 ? 0xb9a98d : 0xae9e83, d1 - d0 - .02, .19, 1.75 - i * .27 + .3, (d0 + d1) / 2, i * .19, (deep + .35 - i * .27) / 2); // steps
  K.window([6.3, P + .03, deep], U, N, 1.15, 2.35, { door: L.door, trim: WHITE }); K.window([6.3, P + .9, deep + .1], U, N, .6, 1.3, { trim: null }); for (const [x, w] of [[(d0 - .07), .14], [d1 + .07, .14]]) K.box(WHITE, w, dh - P + .14, .1, x, P, .05); K.box(WHITE, d1 - d0 + .28, .14, .1, (d0 + d1) / 2, dh, .05);
  K.bar(0x2a2a2c, [6.05, 0, .7], [6.05, 1, .7], .05).bar(0x2a2a2c, [6.05, 1, .7], [6.05, 2.1, -.7], .06).bar(0x2a2a2c, [6.05, P, -.7], [6.05, 2.1, -.7], .05); // rail in the middle of the steps
  for (const x of [d0 - .55, d1 + .5]) K.box(L.cafe ? 0xe9e7e2 : 0x3a3430, .2, .38, .2, x, 2.75, .2).box(L.cafe ? 0xe9e7e2 : 0x3a3430, .28, .07, .28, x, 3.13, .2).box(0xfff0c8, .14, .26, .22, x, 2.8, .2);
  sign(K, 6.1, 4.72, .1, L.sign);

  // left: the wide shop window, above it windows of four lights
  K.window([1.78, P + .1, 0], U, N, 1.85, 2.62, { trim: WHITE, cross: false, edge: .16 });
  if (L.cafe) { K.text(0xe8d9a0, 'KINO-CAFÉ', [1.02, 2.65, .16], U, .26); K.box(0x7f2f2a, .62, .9, .03, 1.75, 1.45, .15).box(0xc9b48c, .5, .42, .03, 1.75, 1.8, .16); } else for (const [x, y, w, h, c] of [[1.4, 1.5, .55, .8, 0xc9b48c], [2.1, 1.5, .5, .7, 0x9c4a3a], [1.78, 2.9, 1.7, .6, 0x33302c]]) K.box(c, w, h, .03, x, y, .15);
  for (const y of [5.65, 9.05]) lights(K, [1.78, y, 0], U, N, 1.65, 2, 4, L.trim);
  // middle: two windows of three lights, over them the bay that swells out of the wall
  for (const x of [4.95, 7.2]) lights(K, [x, 5.75, 0], U, N, 1.25, 1.95, 3, L.trim);
  { const n = 10, arc = (r, y) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [6.1 + (t - .5) * 4.3, y, .78 * r * (1 - (2 * t - 1) ** 2) + .02]; }), A = [arc(.55, 7.98), arc(1, 8.35), arc(1, TOP)], rim = arc(1.12, 8.42), rim0 = arc(1.12, 8.3);
    for (let i = 0; i < n; i++) { for (let j = 0; j < 2; j++) K.quad(j ? L.wall : L.pillar, A[j][i], A[j][i + 1], A[j + 1][i + 1], A[j + 1][i]); K.quad(L.trim, rim0[i], rim0[i + 1], rim[i + 1], rim[i]).tri(L.pillar, [6.1, 7.8, 0], A[0][i], A[0][i + 1]); }
    for (let i = 0; i < 5; i++) { const a = A[2][i * 2], b = A[2][i * 2 + 2], l = Math.hypot(b[0] - a[0], b[2] - a[2]), u = [(b[0] - a[0]) / l, (b[2] - a[2]) / l], q = A[2][i * 2 + 1]; K.window([q[0], 9.05, q[2]], u, [-u[1], u[0]], .5, 2, { trim: WHITE, cross: false, edge: .06, sill: L.trim }); K.bar(WHITE, [q[0] - u[1] * .14, 10.4, q[2] + u[0] * .14], [q[0] - u[1] * .14 + u[0] * .01, 10.47, q[2] + u[0] * .14], .5, .05); } }
  // right, over the stairs: the floors are shifted. A narrow door, two pairs of windows, an oval one on top
  K.window([10.55, .05, 0], U, N, .92, 2.05, { door: L.door, trim: WHITE }); for (const y of [3.7, 7]) for (const x of [9.93, 10.85]) lights(K, [x, y, 0], U, N, .62, 1.85, 1, L.trim);
  { const ring = (a, b, z) => Array.from({ length: 18 }, (_, i) => [10.4 + a * Math.cos(i / 9 * Math.PI), 10.05 + b * Math.sin(i / 9 * Math.PI), z]); K.poly(L.trim, ring(.62, .46, .06)).poly(-1, ring(.48, .33, .1)).box(WHITE, .05, .64, .02, 10.4, 9.73, .11).box(WHITE, .94, .05, .02, 10.4, 10.02, .11); }

  // side walls. The right one looks to the park, the left one to the car park
  K.quad(L.side, [W, low, 0], [W, low, -D], [W, TOP, -D], [W, TOP, 0]).quad(L.side, [0, low, 0], [0, low, -D], [0, TOP, -D], [0, TOP, 0]); for (const y of [5.3, 8.6]) K.window([W, y, -7.3], [0, -1], [1, 0], .7, 1.5, { trim: WHITE, cross: false });
  for (const [z, w] of [[-5.6, .7], [-7.4, .7]]) K.window([0, 7.4, z], [0, 1], [-1, 0], w, 1.1, { trim: WHITE, cross: false });
  K.quad(L.side, [0, 7.7, -D], [W, 7.7, -D], [W, TOP, -D], [0, TOP, -D]); for (const x of [2.2, 4.8, 7.4, 9.8]) K.window([x, 9.2, -D], [-1, 0], [0, -1], 1, 1.4, { trim: WHITE });
  K.bar(0x8d8f90, [W + .1, 11, -D + .15], [W + .1, 0, -D + .15], .11);

  // mansard roof: soffit, flared eaves, steep part, flat part to a point. Dormers on every side, the wide one to the street
  const ring = (o, y) => [[-o, y, o], [W + o, y, o], [W + o, y, -D - o], [-o, y, -D - o]], Q = [ring(.85, 11.15), ring(.1, 11.75), ring(-1.4, 14.2)], tip = [W / 2, 17.5, -D / 2]; K.poly(0xb39a78, Q[0]);
  for (let i = 0; i < 4; i++) { const e = (i + 1) % 4; for (let j = 0; j < 2; j++) K.quad(TILE, Q[j][i], Q[j][e], Q[j + 1][e], Q[j + 1][i]); K.tri(name === 'now' && i % 3 ? 0xa4553c : TILE, Q[2][i], Q[2][e], tip); K.bar(0x8d8f90, Q[0][i], Q[0][e], .14, .14).bar(0x5d2c25, Q[1][i], Q[2][i], .2).bar(0x5d2c25, Q[2][i], tip, .2).bar(0x5d2c25, Q[2][i], Q[2][e], .16); }
  const dormer = (m, u, n, w, k) => { const out = -.28, long = 1.5, c = [m[0] + n[0] * (out - long / 2), m[1] + n[1] * (out - long / 2)], b = [Math.abs(u[0]) * (w + .3) + Math.abs(n[0]) * long, Math.abs(u[1]) * (w + .3) + Math.abs(n[1]) * long]; K.box(TILE, b[0], 2, b[1], c[0], 11.95, c[1]).box(0x5d2c25, b[0] + .2, .12, b[1] + .2, c[0], 13.95, c[1]); lights(K, [m[0] + n[0] * out, 12.15, m[1] + n[1] * out], u, n, w, 1.6, k, WHITE, { sill: null }); };
  dormer([5.95, 0], U, N, 2.2, 3); dormer([W, -4.3], [0, -1], [1, 0], .8, 1); dormer([W, -7.8], [0, -1], [1, 0], .8, 1); dormer([0, -4.4], [0, 1], [-1, 0], 1.5, 2); dormer([0, -7.9], [0, 1], [-1, 0], .75, 1); for (const x of [3.2, 5.95, 8.7]) dormer([x, -D], [-1, 0], [0, -1], .9, 1);
  K.chimney(BRICK, W / 2 + 1, 16, -D / 2 + .8, 2.8, .75).chimney(BRICK, W / 2 - 1.9, 15.6, -D / 2 + .9, 1.9, .6); if (name === '1993') { K.bar(0x55585a, [3.6, 15, -4], [3.6, 20, -4], .06); for (const h of [18.6, 19.5]) K.bar(0x55585a, [2.7, h, -4], [4.5, h, -4], .04); } // aerial of the photo of 1993

  // a gate on either side under its own hipped roof, on the right with a showcase beside it, on the left with a timber gate
  for (const s of [-1, 1]) {
    const X = d => s < 0 ? -d : W + d, B = (c, a, b, y, h, z0, z1) => K.box(c, b - a, h, z0 - z1, X((a + b) / 2), y, (z0 + z1) / 2), w = 2.95;
    B(L.wall, .02, .5, low, 6.05, 0, -2.6); B(L.wall, 2.5, w, low, 6.05, 0, -2.6); B(L.wall, .5, 2.5, 2.7, .85, 0, -2.6); B(L.pillar, .5, 2.5, 0, 2.7, -.75, -.85); B(L.plinth, .02, .5, low, 3.35, .06, 0); B(L.plinth, 2.5, w + .05, low, 3.35, .06, 0);
    K.window([X(1.5), .05, -.75], U, N, 1.7, 2.45, { door: s > 0 && L.cafe ? 0x7c2f22 : L.door, trim: WHITE }); for (const a of [.46, 2.54]) B(WHITE, a - .06, a + .06, 0, 2.76, .05, 0); B(WHITE, .4, 2.6, 2.7, .12, .05, 0);
    const c = L.cafe ? RED : TILE, E = [[X(0), 3.5, .35], [X(w + .35), 3.5, .35], [X(w + .35), 3.5, -2.9], [X(0), 3.5, -2.9]], M = [[X(0), 4.2, -.35], [X(2.35), 4.2, -.35], [X(2.35), 4.2, -2.25], [X(0), 4.2, -2.25]], T = [[X(0), 5.35, -1.05], [X(1.6), 5.35, -1.05], [X(1.6), 5.35, -1.55], [X(0), 5.35, -1.55]];
    for (let i = 0; i < 3; i++) K.quad(c, E[i], E[i + 1], M[i + 1], M[i]).quad(c, M[i], M[i + 1], T[i + 1], T[i]).bar(0xb58a45, E[i], E[i + 1], .1, .14); K.poly(c, T).poly(0xb39a78, E);
    if (s > 0) { B(L.wall, w, 5.4, low, 5.7, 0, -.4); B(L.plinth, w, 5.42, low, 3.5, .06, 0); K.window([X(4.1), 1.2, 0], U, N, 1.95, 1.45, { trim: WHITE, edge: .14 }); for (const [x, q] of [[3.65, 0xd9c9a0], [4.55, 0x5f8296]]) K.box(q, .6, .95, .03, X(x), 1.42, .15);
      K.quad(c, [X(w), 3.15, .2], [X(5.3), 3.15, .2], [X(5.3), 3.6, -.3], [X(w), 3.6, -.3]).quad(c, [X(w), 3.2, -.55], [X(5.3), 3.2, -.55], [X(5.3), 3.6, -.3], [X(w), 3.6, -.3]); B(L.wall, 5.25, 5.85, low, 6.3, .05, -.6); const p = [X(5.55), 4.3, -.28], e = [[X(5.12), 3.78, .2], [X(5.98), 3.78, .2], [X(5.98), 3.78, -.76], [X(5.12), 3.78, -.76]]; e.forEach((q, i) => K.tri(c, q, e[(i + 1) % 4], p)); }
    else { for (let i = 0; i < 14; i++) B(i % 2 ? 0x8a5a3a : 0x7f5234, 3.05 + i * .18, 3.21 + i * .18, 0, 2.25, -.2, -.26); K.box(L.wall, .4, 2.5, .4, X(5.8), 0, -.2); if (!L.cafe) K.box(0x2c2a28, .55, 1, .08, X(2.74), 1.35, .08).box(0xd8d3c4, .42, .8, .02, X(2.74), 1.45, .13); }
  }
  // stairs along the left side, under a sloping roof that the survey shows too
  { const c = 0xd9d2c2, x = -2.45, O = [[-2.6, low], [-2.6, 3.8], [-7.7, 6.75], [-10.35, 6.75], [-10.35, low]]; K.poly(c, O.map(([z, y]) => [x, y, z])).quad(c, [x, low, -10.35], [0, low, -10.35], [0, 6.75, -10.35], [x, 6.75, -10.35]).roof(TILE, [[x - .15, 3.75, -2.5], [0, 3.75, -2.5], [0, 6.75, -7.7], [x - .15, 6.75, -7.7]], 0x5d2c25, .14).roof(FELT, [[x - .15, 6.75, -7.7], [0, 6.75, -7.7], [0, 6.75, -10.45], [x - .15, 6.75, -10.45]], 0x5e6265, .14); K.window([x, 4, -9], [0, 1], [-1, 0], .95, 1.5, { trim: WHITE }); }

  // the hall behind the house and its annexes, a shell of its own: cinema-hall.js opens it
  const H = stand(paint(), past), wall = L.side, x0 = .2, x1 = W + .25, m = W / 2 + .2; H.quad(wall, [0, low, -D], [W, low, -D], [W, 8, -D], [0, 8, -D]);
  H.quad(wall, [x0, low, -D], [x0, low, END], [x0, 7.8, END], [x0, 7.8, -D]).quad(wall, [x1, low, -D], [x1, low, END], [x1, 7.8, END], [x1, 7.8, -D]).poly(wall, [[x0, low, END], [x1, low, END], [x1, 7.8, END], [m, 8.8, END], [x0, 7.8, END]]);
  H.roof(FELT, [[x0 - .2, 7.75, -D], [m, 8.8, -D], [m, 8.8, END - .25], [x0 - .2, 7.75, END - .25]], 0x5e6265, .16).roof(FELT, [[x1 + .2, 7.75, -D], [m, 8.8, -D], [m, 8.8, END - .25], [x1 + .2, 7.75, END - .25]], 0x5e6265, .16);
  for (const [a, b, z0, z1, e] of [[x1, 14.4, -D, -15.6, 4.6], [x1, 15.5, -19.5, -25.4, 4.9]]) H.slab(wall, [[a, z0], [b, z0], [b, z1], [a, z1]], low, e).gable(TILE, b - a, z0 - z1, .9, (a + b) / 2, e, (z0 + z1) / 2, { over: .2, wall }).window([b, 2.3, (z0 + z1) / 2], [0, -1], [1, 0], 1, 1.3, { trim: WHITE });
  H.window([4, .9, END], [-1, 0], [0, -1], 1.6, 2.3, { door: 0x5c5f60, trim: WHITE }).window([x0, .9, -23], [0, 1], [-1, 0], 1.2, 2.2, { door: 0x5c5f60, trim: WHITE });
  const g = K.done(), shell = H.done(); shell.visible = !cut.on; cut.shells.push(shell); g.add(shell); return g;
}
