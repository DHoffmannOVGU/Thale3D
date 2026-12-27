// Kloster Wendhusen before it became a manor, stage by stage. sights-plan.js fetches this file only when one of these years is shown.
// Known from digs and standing remains: a hall church without aisles, a horseshoe-shaped apse, a gallery in the west, more than 30 m in all
// with the west building, which stands out over the nave on both sides. Its place follows from the tower that still stands. Width, heights,
// windows and roofs are assumed, and so is everything around the church: no source found describes it.
import * as THREE from './vendor/three.js';
import { ground } from './terrain.js';
import { forest } from './trees.js';
import { paint } from './sights-kit.js';
import { yard, spot, FOOT, W, L, TOP, FRONT, front, portal, quoins, PLASTER, QUOIN, RUBBLE, south, north, east } from './wendhusen.js';

const LIME = 0xe6dec8, SHINGLE = 0x7b6a58, THATCH = 0x9a8759, OAK = 0x5b4636, CHAR = 0x2b2522, SOOT = 0x6f665a, INSIDE = 0xd9cfb6;
const X0 = W, X1 = 24.5, HALF = 4.75, WALL = 7.4, RISE = 4.9, THICK = .85, AX = X1 + 1.6, R = 3.3, BEND = Math.acos(-1.6 / 3.3), LOW = 5.2; // nave from X0 to X1, apse around AX
const arc = (n, r = R) => Array.from({ length: n + 1 }, (_, i) => { const a = -BEND + 2 * BEND * i / n; return [AX + r * Math.cos(a), r * Math.sin(a)]; });
export const OUTLINE = [[X0, -HALF], [X1, -HALF], ...arc(16), [X1, HALF], [X0, HALF]];
const small = { arch: true, trim: QUOIN, cross: false, edge: .16 };

// The hall church. cut: the south side of the west end is left out, so that one looks in
function church(K, cut) {
  const from = cut ? 15.6 : X0;
  for (const s of [-1, 1]) { const a = s > 0 ? from : X0, z = s * HALF; K.box(LIME, X1 - a, WALL + 2, THICK, (a + X1) / 2, -2, z - s * THICK / 2); for (let x = 5.3; x < X1 - 1; x += 3.4) if (x > a + .8) K.window([x, 4.6, z], ...(s > 0 ? south : north), .55, 1.35, small); if (cut && s < 0) for (let x = 5.3; x < X1 - 1; x += 3.4) K.window([x, 4.6, z + THICK], ...south, .55, 1.35, small); }
  for (const x of [X0 + THICK / 2, X1 - THICK / 2]) { if (x < 9) K.box(LIME, THICK, WALL + 2, 2 * HALF, x, -2); const g = x < 9 ? x - THICK / 2 : x + THICK / 2; for (const q of [g, g + (x < 9 ? THICK : -THICK)]) K.tri(LIME, [q, WALL, -HALF], [q, WALL, HALF], [q, WALL + RISE, 0]); }
  // east wall with the arch to the apse
  const e = new THREE.Shape([[-HALF, -2], [HALF, -2], [HALF, WALL], [-HALF, WALL]].map(p => new THREE.Vector2(...p))), h = new THREE.Path(); h.moveTo(-2, -1.9); h.lineTo(-2, 2.7); h.absarc(0, 2.7, 2, Math.PI, 0, true); h.lineTo(2, -1.9); e.holes.push(h); K.geo(LIME, new THREE.ExtrudeGeometry(e, { depth: THICK, bevelEnabled: false }), X1 - THICK, 0, 0, [0, Math.PI / 2, 0]);
  const P = arc(16); P.forEach((p, i) => { const q = P[i + 1]; if (!q) return; K.quad(LIME, [p[0], -2, p[1]], [q[0], -2, q[1]], [q[0], LOW, q[1]], [p[0], LOW, p[1]]); if ([3, 8, 13].includes(i)) { const m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], n = [(m[0] - AX) / R, m[1] / R], l = Math.hypot(...n); n[0] /= l; n[1] /= l; K.window([m[0], 2.4, m[1]], [-n[1], n[0]], n, .45, 1.2, small); } });
  const E = arc(16, R + .4); E.forEach((p, i) => { const q = E[i + 1]; if (q) K.top(SHINGLE, [Math.max(X1, p[0]), LOW - .1, p[1]], [Math.max(X1, q[0]), LOW - .1, q[1]], [X1 + .05, LOW + 2.1, 0]); });
  // roof: with the cut its southern half ends early
  if (!cut) K.gable(SHINGLE, X1 - X0, 2 * HALF, RISE, (X0 + X1) / 2, WALL, 0, { over: .35, edge: OAK }); else { K.gable(SHINGLE, X1 - from, 2 * HALF, RISE, (from + X1) / 2, WALL, 0, { over: .35, edge: OAK }); K.top(SHINGLE, [X0 - .3, WALL - .3, -HALF - .4], [from - .3, WALL - .3, -HALF - .4], [from - .3, WALL + RISE + .2, 0], [X0 - .3, WALL + RISE + .2, 0]);
    for (let x = X0 + 1.4; x < from; x += 1.9) K.bar(OAK, [x, WALL, -HALF + .3], [x, WALL + RISE - .1, 0], .16, .2).bar(OAK, [x, WALL, -HALF + .3], [x, WALL, HALF - .5], .2, .22); }
}
// The gallery of the canonesses over a low western room; the column with the mushroom capital carries its floor
function gallery(K) {
  const x = 9, floor = 3.1, z = HALF - THICK; K.box(0xb9ab90, X1 - X0, .3, 2 * z, (X0 + X1) / 2, -.2);
  const arcs = (y0, y1, spring, r, places, d) => { const s = new THREE.Shape([[-z, y0], [z, y0], [z, y1], [-z, y1]].map(p => new THREE.Vector2(...p))); for (const c of places) { const h = new THREE.Path(); h.moveTo(c - r, y0 + .02); h.lineTo(c - r, spring); h.absarc(c, spring, r, Math.PI, 0, true); h.lineTo(c + r, y0 + .02); s.holes.push(h); } K.geo(INSIDE, new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }), x - d, 0, 0, [0, Math.PI / 2, 0]); };
  arcs(0, floor, 1.35, 1.05, [-2.2, 2.2], .7); arcs(floor + .3, 6.3, 4.9, .8, [-2.4, 0, 2.4], .6);
  K.box(0xb59f7a, x - X0 - THICK, .3, 2 * z, (x + X0 + THICK) / 2, floor); K.box(OAK, .12, .1, 2 * z, x - .1, floor + 1.3);
  const c = 6.3, t = 2.4; K.box(QUOIN, .75, .25, .75, c, .1, t).cyl(0xcbbfa5, .27, 1.55, c, .35, t, .23, 16).cyl(0xd8ccb2, .25, .12, c, 1.9, t, .3, 16).cyl(0xd8ccb2, .28, .4, c, 2, t, .58, 18).cyl(0xd8ccb2, .58, .16, c, 2.4, t, .5, 18).box(QUOIN, 1.1, .5, 1.1, c, 2.58, t);
  K.box(QUOIN, 1.1, 1.05, 1.7, X1 + 1.2, .1).box(0xf0ead8, 1.2, .06, 1.8, X1 + 1.2, 1.15); // altar
}
// Everything around the church is assumed: a wall, thatched houses, beds of herbs
function around(K, bare) {
  const Q = [[-16, -30], [8, -36], [34, -30], [44, -8], [42, 18], [26, 31], [-2, 34], [-17, 22]], lie = (x, z) => ground(...spot(x, z)) - FOOT;
  Q.forEach((p, i) => { const q = Q[(i + 1) % Q.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.round(l / 3); for (let k = 0; k < n; k++) { if (i === 7 && Math.abs(k - n / 2 + .5) < 1) continue; const at = t => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], a = at(k / n), b = at((k + 1) / n), y = lie((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); K.bar(k % 2 ? RUBBLE : 0x958369, [a[0], y + .6, a[1]], [b[0], y + .6, b[1]], .7, 2.4).bar(0x857660, [a[0], y + 1.85, a[1]], [b[0], y + 1.85, b[1]], .85, .16); } });
  if (bare) return; for (const [x, z, w, d] of [[13, -21, 14, 6], [31, -17, 9, 5.5], [-6, 21, 10, 5.5]]) { const y = lie(x, z); K.walls([[x - w / 2, z - d / 2], [x + w / 2, z - d / 2], [x + w / 2, z + d / 2], [x - w / 2, z + d / 2]], y, y + 2.4, { c: 0xc9b58e, foot: [RUBBLE, .35], beams: { c: OAK, y: .2, step: 1.7, rail: 2 } }, -1); K.gable(THATCH, w, d, 3.6, x, y + 2.4, z, { over: .7, thick: .4, wall: 0xa98f66, edge: 0x7d6b45 }).window([x, y, z + d / 2], ...south, 1.1, 1.9, { door: OAK, trim: OAK }); }
  for (let i = 0; i < 4; i++) { const x = 25 + i * 3, z = 20, y = lie(x, z); K.box(OAK, 2.2, .3, 5, x, y - .05, z); for (let k = 0; k < 14; k++) K.cyl([0x6f8f45, 0x86a04f, 0x9d8bb5, 0x5f7f3f][(i + (k >> 2)) % 4], .28, .35 + (k * 7 % 5) * .06, x + (k % 3 - 1) * .65, y + .2, z - 2 + (k / 3 | 0) * 1, .1, 6); }
}
// The cell of Liutbirg against the church wall: a hut with one small window, coals glowing inside, dyed yarn drying in front
function cell() {
  const K = yard(paint()), x = 19.4, w = 3.4, z0 = HALF, z1 = HALF + 2.7;
  K.walls([[x - w / 2, z0], [x + w / 2, z0], [x + w / 2, z1], [x - w / 2, z1]], 0, 2.3, { c: RUBBLE }, -1); for (const s of [-1, 1]) K.tri(RUBBLE, [x + s * w / 2, 2.3, z0], [x + s * w / 2, 2.3, z1], [x + s * w / 2, 3.9, z0]);
  K.roof(SHINGLE, [[x - w / 2 - .3, 4.05, z0], [x + w / 2 + .3, 4.05, z0], [x + w / 2 + .3, 2.05, z1 + .4], [x - w / 2 - .3, 2.05, z1 + .4]], OAK, .16);
  K.window([x + .3, 1.15, z1], ...south, .5, .55, { trim: OAK, door: 0xf0812e, cross: false, edge: .1 });
  const a = x - 4.2, b = x + 2.4, z = z1 + 2.6; for (const q of [a, b]) K.box(OAK, .14, 2.3, .14, q, -.2, z); K.bar(OAK, [a, 1.95, z], [b, 1.95, z], .06); [0xb23a2e, 0xe0b13a, 0x3f6d9b, 0xb23a2e, 0x7f8f3c, 0xe0b13a, 0xc9683a, 0x3f6d9b].forEach((c, i) => K.box(c, .42, 1.05 + (i % 3) * .12, .13, a + .55 + i * .78, .75 - (i % 3) * .12, z));
  K.cyl(0x3b3330, .5, .6, x - 2.8, -.05, z1 + .8, .55, 12).cyl(0x8f2f28, .5, .04, x - 2.8, .5, z1 + .8, .5, 12); return K.done();
}
const trees = l => forest(l.map(([x, z, ...r]) => [...spot(x, z), ...r]), ground, { seed: 825 });
const GREEN = [[-22, -24, 13, 'oak', 9], [-24, 10, 15, 'oak', 11], [38, -24, 11, 'birch', 6], [48, 2, 14, 'oak', 10], [36, 30, 9, 'birch', 5], [12, 38, 12, 'oak', 9], [-12, 36, 10, 'birch', 5]];
const stage = (...parts) => { const g = new THREE.Group(); g.add(...parts); return g; };

const hall = () => { const K = yard(paint()); church(K); K.window([X0, 0, 0], [0, 1], [-1, 0], 1.4, 2.3, { ...small, door: OAK }); around(K); return stage(K.done(), trees(GREEN)); };
const open = () => { const K = yard(paint()); church(K, true); gallery(K); around(K); return stage(K.done(), trees(GREEN)); };
// The west building. burnt: after 1525, without roofs
function westwork(K, burnt) {
  const c = burnt ? 0xc9bda6 : PLASTER, mid = 14.2, z0 = 2.7;
  for (const x of [-W, W]) K.quad(c, [x, -2, -L], [x, -2, L], [x, mid, L], [x, mid, -L]); for (const z of [-L, L]) K.quad(c, [-W, -2, z], [W, -2, z], [W, TOP, z], [-W, TOP, z]);
  K.top(burnt ? CHAR : SHINGLE, [-W, mid - .2, -L], [W, mid - .2, -L], [W, mid - .2, L], [-W, mid - .2, L]);
  for (const s of [-1, 1]) { const a = s * z0, b = s * L; for (const x of [-W, W]) { K.quad(c, [x, mid, a], [x, mid, b], [x, TOP, b], [x, TOP, a]); K.window([x, 14.9, s * 5.1], ...(x < 0 ? [[0, 1], [-1, 0]] : east), .55, 1.4, small); } K.quad(c, [-W, mid - .2, a], [W, mid - .2, a], [W, TOP, a], [-W, TOP, a]); K.window([0, 14.7, b], ...(s > 0 ? south : north), .55, 1.4, small);
    if (!burnt) K.hip(SHINGLE, 2 * W, L - z0, 4.6, 0, TOP, s * (L + z0) / 2, .3, 0); else { K.top(CHAR, [-W, TOP - .5, a], [W, TOP - .5, a], [W, TOP - .5, b], [-W, TOP - .5, b]); for (const x of [-W, W]) for (let i = 0; i < 5; i++) K.box(i % 2 ? SOOT : c, .7, .25 + (i * 3 % 4) * .18, .9, x - Math.sign(x) * .35, TOP - .05, a + (b - a) * (i + .5) / 5); } }
  if (!burnt) K.gable(SHINGLE, 2 * W, 2 * z0, 2.4, 0, mid, 0, { over: .2, wall: c, edge: OAK });
  for (const x of [-W, W]) for (const z of [-L, L]) quoins(K, x, z, .1, TOP - .2); front(K, FRONT.filter(f => f[1] < 14 && f[4] !== 'blind' && f[4] !== 'niche')); portal(K);
}
const romanesque = () => { const K = yard(paint()); church(K); westwork(K); around(K); return stage(K.done(), trees(GREEN)); };
// 1525: the walls of the nave stand open and black
function ruin() {
  const K = yard(paint()); westwork(K, true); around(K, true); let s = 1525; const rn = () => (s = s * 16807 % 2147483647) / 2147483647;
  const wall = (a, b, h0, h1) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / .6)), wave = rn() * 6; for (let i = 0; i < n; i++) { const t = (i + .5) / n, h = h0 + (h1 - h0) * t + Math.sin(i * .55 + wave) * .55 + Math.sin(i * 1.7 + wave) * .25 + (rn() - .5) * .2, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, turn = [0, -Math.atan2(b[1] - a[1], b[0] - a[0]), 0]; [[-2, .45, 0xcabfa8], [.45, .7, 0xa3988a], [.7, 1, SOOT]].forEach(([p, q, c]) => { const y0 = p < 0 ? p : p * h, y1 = q * h; K.geo(c, new THREE.BoxGeometry(l / n + .03, y1 - y0, .85), x, (y0 + y1) / 2, z, turn); }); } };
  wall([X0, -HALF + .4], [X1, -HALF + .4], 7.2, 5); wall([X0, HALF - .4], [X1, HALF - .4], 6.6, 2.6); wall([X1, -HALF], [X1, -1.9], 6, 5.4); wall([X1, 1.9], [X1, HALF], 4, 3); const P = arc(9, R - .3); P.forEach((p, i) => P[i + 1] && wall(p, P[i + 1], 3.6 - i * .2, 3.4 - i * .2));
  for (const z of [-HALF, HALF - .8]) for (const x of [5.3, 8.7, 12.1, 15.5]) K.window([x, 3.4, z + (z > 0 ? .8 : .82)], ...south, .55, 1.3, { ...small, door: CHAR });
  for (let i = 0; i < 16; i++) { const x = X0 + 2 + i * 1.25, a = (rn() - .5) * 3; K.bar(CHAR, [x, .3 + rn(), -3.6], [x + a, 1 + rn() * 4.2, 2 + rn() * 1.6], .22, .26); } for (let i = 0; i < 130; i++) K.box([CHAR, SOOT, RUBBLE, 0x4a3f36][i % 4], .3 + rn() * .9, .2 + rn() * .45, .3 + rn() * .7, X0 + 1 + rn() * 21, -.05 + rn() * .3, (rn() - .5) * 8, [rn() - .5, rn() * 3, rn() - .5]);
  for (let i = 0; i < 9; i++) K.box(0xe0702a, .25, .08, .2, X0 + 3 + rn() * 17, .55, (rn() - .5) * 6); return stage(K.done(), trees(GREEN));
}

// first and last year of each stage
const STAGES = [[825, 999, hall], [840, 870, cell], [1000, 1149, open], [1150, 1524, romanesque], [1525, 1540, ruin]], made = new Set();
// Builds the stages of a year when they are shown for the first time. Returns true if there is something new
export function past(root, year) {
  let fresh = false; for (const s of STAGES) { if (year < s[0] || year > s[1] || made.has(s)) continue; made.add(s); const g = s[2](); g.name = 'wendhusen ' + s[0]; g.userData = { y: s[0], to: s[1] }; root.add(g); fresh = true; } return fresh;
}
// The outline of the vanished church in today's lawn, for the last stop of the tour
export function outline() {
  const K = yard(paint()), P = [...OUTLINE.slice(1, -1), OUTLINE.at(-1)]; [[12, -HALF], ...P.slice(0, -1)].forEach((p, i, l) => { const q = l[i + 1]; if (!q) return; const y = r => ground(...spot(...r)) - FOOT + .14; K.bar(0xf3efe2, [p[0], y(p), p[1]], [q[0], y(q), q[1]], .8, .16); }); return K.done();
}
