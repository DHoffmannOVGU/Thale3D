// The two lifts above the Bode gorge, moving at their real speed: the cable car to the Hexentanzplatz and the chair lift to the Roßtrappe.
// Each had predecessors, so every lift has one entry per system with the years it ran. Documented: route, pylon positions, lengths,
// number of cabins and chairs, speeds, the 50 m pylon. Measured: height of every pylon that stands today and its place along the line
// (surface model of 13 August 2024, good to about 0.5 m; it shows the 50 m pylon as 50.0 m; see tools/heights). Modelled by eye after
// photos: shapes and colours. Assumed: pylons of the systems before 2005, the cabins of 1970, the chairs of 1980, and the stations' inner layout.
// The operator's name and logo are left out on purpose.
import * as THREE from './vendor/three.js';
import { mergeGeometries } from './vendor/BufferGeometryUtils.js';
import { toWorld, ground } from './terrain.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ---- One mesh from many simple parts, coloured by vertex ----
const col = new THREE.Color();
export function kit() {
  const parts = [], base = new THREE.Matrix4();
  const add = (g, c, m) => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); if (m) g.applyMatrix4(m); g.applyMatrix4(base); const n = g.attributes.position.count, a = new Float32Array(n * 3); col.set(c); for (let i = 0; i < n; i++) a.set([col.r, col.g, col.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); parts.push(g); return k; };
  const at = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z);
  const k = {
    base, add,
    box: (c, w, h, d, x, y, z, turn = 0) => add(new THREE.BoxGeometry(w, h, d), c, at(x, y, z).multiply(new THREE.Matrix4().makeRotationY(turn))),
    // a round or square bar between two points
    bar: (c, a, b, r, r2 = r, n = 6) => { const d = b.clone().sub(a), g = new THREE.CylinderGeometry(r2, r, d.length(), n, 1); return add(g, c, new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()), V(1, 1, 1))); },
    // a bent tube through points
    tube: (c, p, r, n = 10, seg = 6, closed = false) => add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p, closed, 'catmullrom', .5), n, r, seg, closed), c),
    // a wheel with its axle along z
    wheel: (c, r, w, x, y, z) => add(new THREE.CylinderGeometry(r, r, w, 12).rotateX(Math.PI / 2), c, at(x, y, z)),
    quad: (c, a, b, d, e) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([a, b, d, a, d, e].flatMap(p => [p.x, p.y, p.z]), 3)); g.computeVertexNormals(); return add(g, c); },
    done: () => mergeGeometries(parts)
  }; return k;
}
const STEEL = 0xaab3b8, DARK = 0x3a4145, BLACK = 0x1a1d1f, RUBBER = 0x25282a;
export const paint = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6, ...o });

// ---- Cabins. x = direction of travel, y = 0 at the rope, so everything hangs below ----
// The barrel shape: half length and half width by height above the cabin floor, as shares of the size
const BARREL = [[0, .72], [.1, .8], [.2, .87], [.34, .95], [.47, 1], [.62, .985], [.78, .91], [.9, .82], [1, .7]];
function cabin({ len, wide, high, drop, floor }) {
  const body = kit(), fix = kit(), glass = kit(), top = -drop, y = t => top - high * (1 - t), P = (i, sx, sz, k = 1) => V(BARREL[i][1] * len / 2 * sx * k, y(BARREL[i][0]), BARREL[i][1] * wide / 2 * sz * k), N = BARREL.length - 1;
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, -1], [-1, 1]]) body.tube(0xffffff, BARREL.map((_, i) => P(i, sx, sz)), .055, 12, 6);
  for (const i of [0, N]) for (const [a, b] of [[[1, 1], [1, -1]], [[1, -1], [-1, -1]], [[-1, -1], [-1, 1]], [[-1, 1], [1, 1]]]) body.bar(0xffffff, P(i, ...a), P(i, ...b), .055);
  // four sides, row by row: ribbed paint at the foot, a black band, glass above. The doors are on the outer side (+z)
  const sides = [[[1, 1], [1, -1]], [[1, -1], [-1, -1]], [[-1, -1], [-1, 1]], [[-1, 1], [1, 1]]];
  sides.forEach(([a, b], s) => { for (let i = 0; i < N; i++) { const q = [P(i, ...b, .985), P(i, ...a, .985), P(i + 1, ...a, .985), P(i + 1, ...b, .985)], door = s === 3; (i < 1 ? body : i < 3 && !door ? fix : glass).quad(i < 1 ? 0xd8d8d8 : i < 3 && !door ? BLACK : 0xffffff, ...q); }
    if (s % 2 === 0) for (let i = 0; i < 3; i++) { const t = .03 + i * .03, k = .74 + t * .8, x = len / 2 * k * a[0] * 1.02; body.box(0xffffff, .03, .025, wide * k * .9, x, y(t), 0); } });
  for (const f of [-.5, -.05, .05, .5]) fix.tube(BLACK, BARREL.map(([t, k]) => V(len / 2 * k * f, y(t), wide / 2 * k * 1.0)), .028, 10, 4); // door frames
  fix.box(DARK, len * .5, .07, .2, 0, y(0) - .02, wide * .4); // step below the doors
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, -1], [-1, 1]]) { const g = new THREE.SphereGeometry(1, 8, 6); g.scale(.08, .2, .08); fix.add(g, BLACK, new THREE.Matrix4().makeTranslation(len / 2 * 1.03 * sx, y(.45), wide / 2 * 1.03 * sz)); } // rubber buffers
  fix.box(0xc9cfd2, len * .74, .07, wide * .74, 0, top + .03, 0); // roof
  for (const s of [-1, 1]) { fix.box(0x4b5358, .42, .08, wide * .72, s * len * .24, y(.22), 0); fix.box(0x4b5358, .06, .42, wide * .72, s * len * .37, y(.4), 0); } // two benches face to face
  // hanger: from the grip outwards, down past the rollers of the pylons, and back over the roof
  fix.tube(0xb9c1c5, [V(0, .02, 0), V(0, -.12, .2), V(0, -.5, .3), V(0, -drop * .6, .28), V(0, -drop + .32, .06), V(0, -drop + .1, 0)], .07, 12, 6);
  fix.box(0x8d979c, .62, .14, .16, 0, .02, .04).box(0x8d979c, .2, .2, .3, 0, .08, .14).box(0x9aa3a8, .7, .16, .4, 0, -drop + .13, 0);
  for (const s of [-1, 1]) fix.box(0x9aa3a8, .1, .1, wide * .6, s * len * .28, -drop + .1, 0);
  const plate = kit().box(0x6a6f72, len * .7, .05, wide * .7, 0, y(.01), 0);
  // two passengers in every second cabin, invented
  const guests = kit(); [[-1, .18, 0xd8402f, 0x3b2a1e], [1, -.2, 0x3f7fc9, 0xb98a4a]].forEach(([s, z, c, hair]) => { const x = s * len * .22; guests.box(c, .26, .5, .4, x, y(.22) + .3, z).box(0x39424d, .42, .14, .34, x - s * .2, y(.22) + .08, z); const g = new THREE.SphereGeometry(.125, 10, 8), q = new THREE.SphereGeometry(.135, 10, 6, 0, 7, 0, 1.6); guests.add(g, 0xd9a888, new THREE.Matrix4().makeTranslation(x, y(.22) + .7, z)).add(q, hair, new THREE.Matrix4().makeTranslation(x + s * .02, y(.22) + .73, z)); });
  return { paint: body.done(), fix: fix.done(), glass: glass.done(), guests: guests.done(), ...(floor && { floor: plate.done() }) };
}
// Double chair of 2005: a rounded steel frame, black cushions, dark red back, a bar that folds down with a foot rest in the middle.
// Every second chair has a shell with a smoked hood
const WINE = 0x6f1a3f;
function chair2() {
  const fix = kit(), shell = kit(), hood = kit(), seat = -3, W = .78, lo = seat - .28, hi = seat + 1.42, r = .3, ring = [];
  for (const [cz, cy, a0] of [[W - r, hi - r, 0], [-W + r, hi - r, 1], [-W + r, lo + r, 2], [W - r, lo + r, 3]]) for (let i = 0; i <= 3; i++) { const a = (a0 + i / 3) * Math.PI / 2; ring.push(V(-.02, cy + Math.sin(a) * r, cz + Math.cos(a) * r)); }
  fix.tube(0xaeb6ba, ring, .042, 48, 6, true).tube(0xaeb6ba, [V(0, .03, 0), V(0, -.06, .16), V(0, -.3, .27), V(0, -.75, .33), V(0, -1.12, .29), V(0, -1.38, .14), V(0, hi + .05, 0)], .052, 16, 7);
  fix.box(0x8d979c, .5, .13, .16, 0, .01, .03).box(0x8d979c, .16, .22, .2, 0, .06, .1).box(0x9aa3a8, .16, .12, .62, 0, hi + .05, 0).box(0x9aa3a8, .24, .18, .2, 0, hi + .12, 0); // grip, clamp on the frame
  for (const z of [-.34, .34]) { fix.box(BLACK, .5, .11, .64, .2, seat, z).box(0x2a2d2f, .44, .05, .52, .2, seat + .07, z).box(WINE, .05, .5, .63, -.12, seat + .36, z).box(BLACK, .06, .42, .56, -.075, seat + .35, z); fix.bar(BLACK, V(.44, seat - .01, z - .32), V(.44, seat - .01, z + .32), .065, .065, 7); }
  for (const s of [-1, 1]) { fix.tube(BLACK, [V(-.1, seat + .4, s * .67), V(.1, seat + .3, s * .7), V(.3, seat + .2, s * .69), V(.42, seat + .04, s * .67)], .045, 8, 5); fix.bar(0xaeb6ba, V(-.02, seat + .02, s * W), V(.1, seat, s * .6), .03, .03, 5);
    fix.tube(0xc3cacd, [V(-.02, seat + .5, s * (W - .04)), V(.2, seat + .52, s * .7), V(.44, seat + .5, s * .55), V(.54, seat + .47, s * .3), V(.55, seat + .4, s * .06)], .022, 12, 5); }
  fix.bar(0xc3cacd, V(.55, seat + .42, 0), V(.66, seat - .5, 0), .028, .028, 5).box(BLACK, .16, .045, .84, .67, seat - .52, 0);
  // the shell: a rounded half box, open to the front; dark red below, smoked glass above
  const pow = (v, e) => Math.sign(v) * Math.abs(v) ** e, at = (u, v) => V(.02 - .46 * pow(Math.cos(v), .5) * pow(Math.cos(u), .5), seat + .5 + .66 * pow(Math.sin(v), .6), .7 * pow(Math.cos(v), .5) * pow(Math.sin(u), .5)), A = 12, B = 12, U = i => -Math.PI / 2 + Math.PI * i / A, T = j => -Math.PI / 2 + Math.PI * j / B;
  for (let j = 1; j < B; j++) for (let i = 0; i < A; i++) (j < 6 ? shell : hood).quad(j < 6 ? WINE : 0xffffff, at(U(i), T(j)), at(U(i + 1), T(j)), at(U(i + 1), T(j + 1)), at(U(i), T(j + 1)));
  const rim = []; for (let j = 1; j < B * 2; j++) { const v = j <= B ? T(j) : T(2 * B - j), u = j <= B ? -Math.PI / 2 : Math.PI / 2; if (j !== B) rim.push(at(u, v)); } shell.tube(WINE, rim, .04, 40, 5).bar(0x2a2d2f, at(-1.2, T(6)), at(1.2, T(6)), .02, .02, 4);
  return { fix: fix.done(), shell: shell.done(), hood: hood.done() };
}
// Single chair of 1980: shape assumed after chair lifts of the same maker
function chair1() {
  const fix = kit(), seat = -2.7; fix.tube(0x8d979c, [V(0, .02, 0), V(0, -.15, .18), V(0, -1, .34), V(0, -2, .36), V(0, seat + .1, .34), V(0, seat, .3)], .03, 14, 5).box(0x7b8589, .36, .1, .12, 0, 0, .03);
  for (let i = 0; i < 4; i++) fix.box(0x9a7448, .1, .03, .54, -.12 + i * .12, seat, 0); for (let i = 0; i < 3; i++) fix.box(0x9a7448, .03, .1, .54, -.2 - i * .025, seat + .16 + i * .14, 0);
  fix.tube(0x8d979c, [V(-.24, seat + .5, .29), V(-.18, seat, .29), V(.26, seat - .02, .29), V(.3, seat - .02, -.29), V(-.18, seat, -.29), V(-.24, seat + .5, -.29)], .018, 14, 4).bar(0x8d979c, V(.26, seat, 0), V(.36, seat - .42, 0), .016).box(0x8d979c, .1, .03, .42, .36, seat - .43, 0);
  return { fix: fix.done() };
}

// ---- The systems ----
// line: points from the valley to the top, [lon, lat, height of the rope above the ground, kind of pylon, rollers per side].
// Kinds: s station, t tube, l lattice with a tube on top, h hold-down (rollers above the rope), b big tube, c low rocker with rollers close to the ground
const HEXE = { y: [1970, 2400], a: [11.0263818, 51.7414762], b: [11.0285793, 51.7350109] };
const NEW6 = [[...HEXE.a, 7.9, 's'], [11.0264912, 51.7411542, 8.2, 'h', 8], [11.0265086, 51.7411032, 9, 'h', 8], [11.0267830, 51.7402957, 49.5, 'l', 10], [11.0280537, 51.7365571, 23.9, 't', 10], [11.0283976, 51.7355455, 10.3, 't', 8], [...HEXE.b, 6, 's']];
const OLD4 = [[...HEXE.a, 7.9, 's'], [11.0267847, 51.7402906, 44, 'b', 6], [11.0280677, 51.7365163, 9, 'c', 12], [11.0283992, 51.7355407, 8, 'c', 12], [...HEXE.b, 6, 's']];
const ROSS = [[11.025951, 51.7426632], [11.0257879, 51.7426375], [11.0243509, 51.7424110], [11.0237870, 51.7423222], [11.0218550, 51.7420177], [11.0208877, 51.7418652], [11.0199934, 51.7417243], [11.0188235, 51.7415399], [11.0178238, 51.7413824], [11.0175416, 51.7413379]];
const between = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
const SYSTEMS = [
  { lift: 'hexe', y: [2012, 2400], line: NEW6, gauge: 5.2, sag: 19, speed: 5, slow: .3, every: 19.6, ropes: 1, cab: { len: 2.05, wide: 1.95, high: 2.15, drop: 2.75, floor: true }, colours: [0x7f1c4d, 0x6fa82e], station: 13.5 },
  { lift: 'hexe', y: [1994, 2011], line: OLD4, gauge: 4.6, sag: 17, speed: 3.5, slow: .3, every: 20.6, ropes: 2, cab: { len: 1.75, wide: 1.55, high: 1.95, drop: 2.6, floor: false }, colours: [0x7f1c4d], station: 13.5 },
  { lift: 'hexe', y: [1970, 1993], line: OLD4, gauge: 4.6, sag: 17, speed: 3.5, slow: .3, every: 20.6, ropes: 2, cab: { old: true }, colours: [0xb8402c, 0xd9a21f, 0x2f6fa3], station: 13.5 },
  { lift: 'ross', y: [2005, 2400], line: ROSS.map((p, i) => [...p, [3.4, 5.3, 7.1, 12.4, 11.1, 8.9, 9.9, 8.6, 5.9, 4][i], i % 9 ? i === 1 ? 'h' : 't' : 's', 6]), gauge: 4.2, sag: 34, speed: 1.5, chairs: 50, ropes: 1, chair: chair2 },
  { lift: 'ross', y: [1980, 2004], line: Array.from({ length: 14 }, (_, i) => [...between(ROSS[0], ROSS[9], [0, .03, ...Array.from({ length: 10 }, (_, k) => .03 + (k + 1) * .0855), .97, 1][i]), i % 13 ? 8 - (i === 1 || i === 12 ? 2.4 : 0) : 3.3, i % 13 ? 't' : 's', 4]), gauge: 3, sag: 30, speed: 2.25, chairs: 44, ropes: 1, chair: chair1 }
];

// Course of the rope on one side: points about every 3 m, hanging in a parabola between two supports.
// sag: metres in the longest span of the cable car, 455 m; shorter ones hang with the square of their length
function course(S) {
  if (S.course) return S.course;
  const p = S.line.map(([lon, lat, h, kind, n]) => { const [x, z] = toWorld(lon, lat); return { x, z, y: ground(x, z) + h, foot: ground(x, z), h, kind, n }; }), A = p[0], B = p.at(-1), run = Math.hypot(B.x - A.x, B.z - A.z), dir = V((B.x - A.x) / run, 0, (B.z - A.z) / run), side = V(-dir.z, 0, dir.x);
  p.forEach(q => { q.d = (q.x - A.x) * dir.x + (q.z - A.z) * dir.z; }); const pts = [];
  for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i], l = b.d - a.d, n = Math.max(2, Math.ceil(l / 3)), s = S.sag * (l / 455) ** 2; for (let k = i > 1 ? 1 : 0; k <= n; k++) { const t = k / n; pts.push(V(A.x + dir.x * (a.d + l * t), a.y + (b.y - a.y) * t - 4 * s * t * (1 - t), A.z + dir.z * (a.d + l * t))); } }
  return S.course = { p, dir, side, pts, run };
}
export const hexe = () => course(SYSTEMS[0]); // today's cable car, for the drawing on the start page
// True where a tree reaching up to `top` would stand in the way of a cabin or a station
export const LIFT_FROM = { hexe: 1969, ross: 1980 }; // the line of the cable car was cleared when building began
export const route = n => course(SYSTEMS[n]); // for the cameras of lift-tour.js
export function underLift(x, z, top) {
  for (const S of [SYSTEMS[0], SYSTEMS[3]]) { const c = course(S), a = c.pts[0], d = (x - a.x) * c.dir.x + (z - a.z) * c.dir.z, off = Math.abs((x - a.x) * c.side.x + (z - a.z) * c.side.z); if (d < -60 || d > c.run + 34 || off > 24) continue;
    if (S.lift === 'ross' && d < -12) continue;
    if (S.lift === 'hexe' ? d < 34 && (d > -32 || off < 20) || d > c.run - 24 : d < 8 && off < 13 || d > c.run - 14 && off < 13) return S.lift;
    if (off < 9 && d >= 0 && d <= c.run) { const i = clamp(Math.round(d / c.run * (c.pts.length - 1)), 0, c.pts.length - 1); let j = i; const at = k => (c.pts[k].x - a.x) * c.dir.x + (c.pts[k].z - a.z) * c.dir.z; while (j > 0 && at(j) > d) j--; while (j < c.pts.length - 1 && at(j) < d) j++; if (top > c.pts[j].y - 7) return S.lift; } }
  return null;
}

// ---- Pylons ----
function pylon(k, S, q, c, i) {
  const { side } = c, g = S.gauge / 2, pts = c.pts, near = pts.reduce((b, p, j) => Math.hypot(p.x - q.x, p.z - q.z) < Math.hypot(pts[b].x - q.x, pts[b].z - q.z) ? j : b, 0), a = pts[Math.max(0, near - 2)], b = pts[Math.min(pts.length - 1, near + 2)], slope = Math.atan2(b.y - a.y, Math.hypot(b.x - a.x, b.z - a.z)), yaw = Math.atan2(-c.dir.z, c.dir.x);
  const hold = q.kind === 'h', chairs = !!S.chairs, over = hold ? 1 : -1, arm = q.y + over * .62, foot = q.foot - 1.5, H = arm - q.foot;
  k.base.identity();
  const P = (x, y, z) => V(q.x + c.dir.x * x + side.x * z, y, q.z + c.dir.z * x + side.z * z);
  if (q.kind === 'c') { // low rocker of the old line: cabins ride over it on a long row of rollers
    for (const s of [-1, 1]) for (const x of [-5, 0, 5]) { const y = q.y - .6 + x * Math.tan(slope); k.bar(0x8b9399, P(x * 1.25, ground(P(x * 1.25, 0, s * g).x, P(x * 1.25, 0, s * g).z) - 1, s * (g - 1.1)), P(x, y, s * (g - 1.1)), .22, .16).bar(0x8b9399, P(x, y, s * (g - 1.1)), P(x, y, s * (g - .1)), .1); }
    for (const x of [-5, 5]) k.bar(0x8b9399, P(x, q.y - .6 + x * Math.tan(slope), -g), P(x, q.y - .6 + x * Math.tan(slope), g), .12);
  } else if (q.kind === 'l') { // four legs that lean together, braced, with a tube on top
    const top = q.foot + H * .66, w0 = 3.4, w1 = .75, n = 9, w = t => w0 + (w1 - w0) * t, corner = (t, j) => P((j === 0 || j === 3 ? 1 : -1) * w(t), foot + (top - foot) * t, (j < 2 ? 1 : -1) * w(t)); let t = 0; const rows = [0]; for (let r = 1; r <= n; r++) { t += (1.6 - r / n) / 9.4; rows.push(Math.min(1, t)); } rows[n] = 1;
    for (let j = 0; j < 4; j++) { k.bar(STEEL, corner(0, j), corner(1, j), .2, .14); for (let r = 0; r < n; r++) { k.bar(STEEL, corner(rows[r], j), corner(rows[r + 1], (j + 1) % 4), .06, .06, 4); k.bar(STEEL, corner(rows[r], (j + 1) % 4), corner(rows[r + 1], j), .06, .06, 4); k.bar(STEEL, corner(rows[r + 1], j), corner(rows[r + 1], (j + 1) % 4), .06, .06, 4); } }
    k.bar(STEEL, P(0, top - 1.4, 0), P(0, arm + .3, 0), .75, .5, 12);
  } else { const r = q.kind === 'b' ? 1.7 : chairs ? .36 : clamp(H * .035, .5, .72); k.bar(q.kind === 'b' ? 0xa3a9a8 : STEEL, P(0, foot, 0), P(0, arm + (hold || chairs ? .3 : 1.1), 0), r, r * (q.kind === 'b' ? .62 : .8), 14); k.box(0xb9b7ae, r * 4, .7, r * 4, q.x, q.foot + .1, q.z, yaw);
    for (let y = q.foot + 2; y < arm - .5; y += H > 25 ? 1 : .6) k.bar(STEEL, P(-r - .22, y, -.2), P(-r - .22, y, .2), .02, .02, 3); for (const z of [-.2, .2]) k.bar(STEEL, P(-r - .22, q.foot + 1, z), P(-r - .22, arm, z), .03, .03, 4); } // ladder
  // cross arm, then on each side the row of rollers with its walkway
  const n = q.n || 6, step = chairs ? .42 : .56, half = n * step / 2;
  if (q.kind !== 'c') { k.bar(STEEL, P(0, arm, -g + .3), P(0, arm, g - .3), chairs ? .14 : .26, chairs ? .14 : .26, 4); if (chairs) { const up = arm + 1.75; k.bar(STEEL, P(0, up, -g - .1), P(0, up, g + .1), .11, .11, 4); for (const s of [-1, 1]) k.bar(STEEL, P(0, arm, s * .42), P(0, up, s * (g - .35)), .1, .08, 4).bar(STEEL, P(0, arm + .02, s * (g - .3)), P(0, arm + .02, s * (g + .1)), .1, .1, 4); for (const z of [-.17, .17]) k.bar(STEEL, P(0, arm, z), P(0, up + .55, z), .025, .025, 4); for (let y = arm + .3; y < up + .5; y += .3) k.bar(STEEL, P(0, y, -.17), P(0, y, .17), .018, .018, 3); k.box(0xe9b81c, .1, .34, .3, ...P(-.42, arm - .45, 0).toArray(), yaw); }
    else if (!hold) { for (const s of [-1, 1]) k.bar(STEEL, P(0, arm + 1.1, s * g * .72), P(0, arm, s * g * .72), .07, .07, 4); k.bar(STEEL, P(0, arm + 1.1, -g - .2), P(0, arm + 1.1, g + .2), .1, .1, 4); } }
  for (const s of [-1, 1]) {
    k.base.makeRotationFromEuler(new THREE.Euler(0, yaw, slope, 'YZX')).setPosition(P(0, q.y, s * g)); const o = s; // local: x along the rope, z outwards = o
    for (let j = 0; j < n; j++) k.wheel(RUBBER, .2, .1, -half + step * (j + .5), over * .22, 0).wheel(0x8d979c, .11, .14, -half + step * (j + .5), over * .22, 0);
    k.box(STEEL, half * 2, .16, .07, 0, over * .34, -o * .16);
    if (!chairs || n > 4) { const w = half + .3; k.box(0x8f999e, w * 2, .05, .55, 0, over * .5 - .3, -o * .62); for (const x of [-w, -w / 3, w / 3, w]) k.bar(STEEL, V(x, over * .5 - .3, -o * .9), V(x, over * .5 + .7, -o * .9), .025, .025, 4); for (const y of [.25, .7]) k.bar(STEEL, V(-w, over * .5 + y, -o * .9), V(w, over * .5 + y, -o * .9), .022, .022, 4); }
  }
  k.base.identity();
}

// ---- Stations ----
export const TOP = { low: 6.2, rise: .215 }; // top station: height of the big roof at its low edge, and how it rises to the other side, in metres
const LEAF = 0xdde2a6, BERRY = 0x7c1f45, BROWN = 0x5a4238, PANE = 0x40525c;
// Valley station of the cable car, 1970, painted as today: gabled hall facing the town, a lower front, an open hall towards the mountain
function valley(k, c, past) {
  const a = c.pts[0], y = ground(a.x, a.z), wall = past ? 0xe4dcc6 : LEAF, trim = past ? 0x6a5a4c : BERRY; k.base.makeRotationY(Math.atan2(-c.dir.z, c.dir.x)).setPosition(a.x, y, a.z); // x towards the mountain, z to the right of it
  const roof = (x0, x1, w, eave, ridge, col) => { for (const s of [-1, 1]) { const d = Math.hypot(w, ridge - eave), g = new THREE.BoxGeometry(x1 - x0, .35, d + .2), m = new THREE.Matrix4().makeRotationX(s * Math.atan2(ridge - eave, w)).setPosition((x0 + x1) / 2, (eave + ridge) / 2 + .15, s * w / 2); k.add(g, col, m); } };
  const gable = (x, w, eave, ridge, col, base = 0) => { const s = new THREE.Shape([[-w, base], [w, base], [w, eave], [0, ridge], [-w, eave]].map(p => new THREE.Vector2(...p))); k.add(new THREE.ExtrudeGeometry(s, { depth: .4, bevelEnabled: false }).rotateY(Math.PI / 2), col, new THREE.Matrix4().makeTranslation(x, 0, 0)); };
  gable(-11, 16, 8, 11.6, wall, -2); k.box(wall, 18, 10, .4, -2, 3, -15.8).box(wall, 18, 10, .4, -2, 3, 15.8); roof(-13, 7.5, 17.4, 7.7, 11.8, BROWN);
  gable(6.6, 16, 8, 11.6, wall, 11); k.box(wall, .4, 10, 9, 6.8, 3, -11.3).box(wall, .4, 10, 9, 6.8, 3, 11.3); // open in the middle, where the cabins leave
  for (let i = 0; i < 12; i++) k.box(PANE, .2, 2.3, 1.7, -11.1, 6.1, -11.8 + i * 2.15).box(trim, .3, 2.7, .22, -11.15, 6.1, -12.9 + i * 2.15); for (const h of [4.75, 7.4]) k.box(trim, .3, .2, 26, -11.15, h, 0);
  k.box(wall, 5, 6, 17, -13.2, 1.1, 7.6).box(trim, 5.3, .3, 17.3, -13.2, 4.2, 7.6); for (let i = 0; i < 4; i++) k.box(PANE, .2, 2.7, 2.7, -15.72, 1.9, 1.6 + i * 4).box(trim, .15, .25, 3, -15.74, 3.35, 1.6 + i * 4); k.box(PANE, .2, 2.6, 7, -11.1, 1.5, -6);
  // the open hall: raised floor, columns, white roof beams
  k.box(0xb9b7ae, 26, 4.9, 13, 19.6, .35, 0).box(0x7d918c, 25.6, .06, 12.6, 19.6, 2.83, 0); for (let x = 9; x < 34; x += 5.8) for (const s of [-1, 1]) k.bar(0xe7e9e8, V(x, 2.8, s * 6.3), V(x, 10, s * 6.3), .16); for (let x = 9; x < 34; x += 5.8) k.bar(0xe7e9e8, V(x, 10, -6.4), V(x, 10, 6.4), .14); roof(6.8, 33.4, 7.2, 9.9, 11.2, 0x8a4a40);
  k.box(0xb9b7ae, 18, 4.9, 26, -2, .35, 0); station(k, c.pts[0].y - y, c.gauge / 2, 15); k.base.identity();
}
// The machinery: drive wheel on its column and the curved rail with rubber tyres that slows the cabins down
function station(k, h, r, len, yellow) {
  k.bar(yellow ? 0x3a4145 : 0xd9dcda, V(0, -1, 0), V(0, h + .5, 0), yellow ? .32 : .8, yellow ? .32 : .8, 14); const rim = yellow ? 0xe0ab12 : 0xc7a21c, R = r - .02;
  if (yellow) { // the big wheel of the chair lift: groove for the rope, a guard ring above, broad flat spokes with holes between
    const ring = (rad, t, y) => k.add(new THREE.TorusGeometry(rad, t, 6, 40).rotateX(Math.PI / 2), rim, new THREE.Matrix4().makeTranslation(0, h + y, 0)); ring(R, .1, .1); ring(R - .02, .1, -.12); ring(R + .3, .055, .34); k.add(new THREE.TorusGeometry(R + .03, .045, 5, 40).rotateX(Math.PI / 2), BLACK, new THREE.Matrix4().makeTranslation(0, h, 0)); k.bar(rim, V(0, h - .22, 0), V(0, h + .24, 0), .5, .4, 14);
    for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, c = Math.cos(a), z = Math.sin(a), m = R * .56; k.box(rim, R - .4, .1, .26, c * m, h + .02, z * m, -a).box(rim, R - .4, .24, .05, c * m, h + .02, z * m, -a).bar(rim, V(c * R, h + .1, z * R), V(c * (R + .3), h + .34, z * (R + .3)), .05, .04, 4); }
  } else { k.add(new THREE.TorusGeometry(R, .11, 6, 36).rotateX(Math.PI / 2), rim, new THREE.Matrix4().makeTranslation(0, h, 0)); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; k.bar(rim, V(0, h, 0), V(Math.cos(a) * R, h, Math.sin(a) * R), .1, .07, 4); } }
  if (!yellow) { const rail = [V(len, h + .55, -r), V(len * .5, h + .55, -r), V(0, h + .55, -r)]; for (let i = 1; i < 8; i++) { const a = -Math.PI / 2 - i / 8 * Math.PI; rail.push(V(Math.cos(a) * r, h + .55, Math.sin(a) * r)); } rail.push(V(0, h + .55, r), V(len * .5, h + .55, r), V(len, h + .55, r)); k.tube(0xc9cfd2, rail, .13, 60, 6);
    for (const s of [-1, 1]) for (let x = 1; x < len; x += .75) k.wheel(RUBBER, .3, .12, x, h + .95, s * r); for (let i = 1; i < 12; i++) { const a = -Math.PI / 2 - i / 12 * Math.PI; k.add(new THREE.CylinderGeometry(.3, .3, .12, 10).rotateX(Math.PI / 2).rotateY(-a - Math.PI / 2), RUBBER, new THREE.Matrix4().makeTranslation(Math.cos(a) * r, h + .95, Math.sin(a) * r)); }
    for (const x of [2, len - 1]) k.bar(0xc9cfd2, V(x, h + 1.3, -r), V(x, h + 1.3, r), .12); }
}
// Top station of the cable car: outline from the aerial photo of 2026, roof heights from the laser surface model of 2024, walls and windows assumed
function summit(k, c, past) {
  const b = c.pts.at(-1), y = ground(b.x, b.z), wall = past ? 0xe4dcc6 : LEAF, roof = past ? BROWN : 0x7f8488; k.base.makeRotationY(Math.atan2(c.dir.z, -c.dir.x)).setPosition(b.x, y, b.z); // x towards the valley
  const h = b.y - y, prism = (col, x0, x1, p) => k.add(new THREE.ExtrudeGeometry(new THREE.Shape(p.map(([z, v]) => new THREE.Vector2(-z, v))), { depth: x1 - x0, bevelEnabled: false }).rotateY(Math.PI / 2), col, new THREE.Matrix4().makeTranslation(x0, 0, 0)), up = z => TOP.low + (z + 18.7) * TOP.rise;
  const part = (x0, x1, z0, z1) => prism(wall, x0, x1, [[z0, -3], [z1, -3], [z1, up(z1)], [z0, up(z0)]]); // the big house under one slanting roof; open in front, where the cabins turn
  part(-17, -6, -18.7, 6); part(-6, 6.8, -18.7, -8.2); part(-6, 6.8, 5.4, 6); prism(roof, -17.4, 7.2, [[-19.1, up(-19.1)], [6.4, up(6.4)], [6.4, up(6.4) + .35], [-19.1, up(-19.1) + .35]]); prism(wall, -17, 6.8, [[6, -3], [15, -3], [15, 7.4], [6, 7.4]]); prism(roof, -17.3, 7.1, [[6, 7.4], [15.3, 7.4], [15.3, 7.7], [6, 7.7]]);
  for (let i = 0; i < 5; i++) k.box(PANE, .3, 2.6, 2.6, -17.05, 4, -15.5 + i * 4.2).box(PANE, 2.6, 2.4, .3, -14 + i * 4.4, 3.6, -18.75); for (const z of [-16, -11.5]) k.box(PANE, .3, 2.6, 2.6, 6.85, 3.8, z);
  k.box(0xb9b7ae, 34, 9.4, 13.4, 11, -4, -1.4).box(0x7d918c, 33.6, .06, 13, 11, .73, -1.4); for (let x = 9; x < 28; x += 6) for (const z of [-7.8, 5]) k.bar(0xe7e9e8, V(x, .7, z), V(x, 8.7, z), .16); prism(roof, 6.8, 28.2, [[-8.4, 8.4], [-1.4, 9.6], [5.6, 8.6], [5.6, 8.9], [-1.4, 9.95], [-8.4, 8.7]]);
  station(k, h, c.gauge / 2, 15); k.base.identity();
}
// Chair lift: open ends with the big yellow wheel on a concrete floor and a small wooden shelter; the buildings beside them come from the map
function ends(k, c) {
  for (const [p, s] of [[c.pts[0], 1], [c.pts.at(-1), -1]]) {
    const y = ground(p.x, p.z), w = c.gauge / 2 + 1.5; k.base.makeRotationY(Math.atan2(-c.dir.z * s, c.dir.x * s)).setPosition(p.x, y, p.z);
    k.box(0xa9a69c, 12, 3, w * 2, 1.2, -1.2, 0).box(0x5f8f6c, 4.4, .05, 2, 3.4, .32, c.gauge / 2).box(0x5f8f6c, 4.4, .05, 2, 3.4, .32, -c.gauge / 2); station(k, p.y - y, c.gauge / 2, 0, true);
    for (const x of [-4.2, -1]) for (const z of [w + .4, w + 2.6]) k.bar(0x7c1f45, V(x, -1, z), V(x, z < w + 1 ? 2.9 : 2.5, z), .09, .09, 4); k.add(new THREE.BoxGeometry(4.2, .12, 3.1), 0x8a6544, new THREE.Matrix4().makeRotationX(.18).setPosition(-2.6, 2.8, w + 1.5)); k.box(0x9a7448, 3, .9, .5, -2.6, .75, w + .7);
    for (const z of [-w, w]) for (let x = 2; x < 6; x += 1.6) { k.bar(STEEL, V(x, .3, z), V(x, 1.35, z), .03, .03, 4); if (x < 5) for (const h of [.8, 1.33]) k.bar(STEEL, V(x, h, z), V(x + 1.6, h, z), .025, .025, 4); } k.base.identity();
  }
}

// ---- Motion ----
// The way of one cabin: up on one side, round the wheel, down on the other. Returns positions by time.
function loop(S) {
  const c = course(S), r = S.gauge / 2, P = [], put = (p, s) => P.push(p.clone().addScaledVector(c.side, s * r)), turn = (p, s) => { for (let i = 1; i < 10; i++) { const a = i / 10 * Math.PI; P.push(p.clone().addScaledVector(c.side, Math.cos(a) * r * s).addScaledVector(c.dir, Math.sin(a) * r * s)); } };
  c.pts.forEach(p => put(p, 1)); turn(c.pts.at(-1), 1); [...c.pts].reverse().forEach(p => put(p, -1)); turn(c.pts[0], -1); P.push(P[0].clone());
  // denser points, so that braking in the stations is smooth
  const Q = [P[0]]; for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], n = Math.max(1, Math.ceil(a.distanceTo(b) / 1.5)); for (let k = 1; k <= n; k++) Q.push(a.clone().lerp(b, k / n)); }
  const len = c.run, T = new Float32Array(Q.length), zone = 3.4, brake = S.slow ? (S.speed ** 2 - S.slow ** 2) / 2 : 0; // 1 m/s² on the way in and out
  const v = p => { if (!S.slow) return S.speed; const d = (p.x - c.pts[0].x) * c.dir.x + (p.z - c.pts[0].z) * c.dir.z, e = Math.min(d, len - d) - zone; return e <= 0 ? S.slow : e >= brake ? S.speed : Math.sqrt(S.slow ** 2 + 2 * e); };
  for (let i = 1; i < Q.length; i++) T[i] = T[i - 1] + Q[i].distanceTo(Q[i - 1]) * 2 / (v(Q[i]) + v(Q[i - 1]));
  const total = T.at(-1), out = V(), last = Q.length - 1;
  return { total, Q, at(t, p, d) { t = (t % total + total) % total; let a = 0, b = last; while (b - a > 1) { const m = a + b >> 1; T[m] > t ? b = m : a = m; } const k = (t - T[a]) / (T[b] - T[a] || 1); p.lerpVectors(Q[a], Q[b], k); out.subVectors(Q[Math.min(last, b + 1)], Q[Math.max(0, a - 1)]); d.copy(out); return p; } };
}
const glassy = (color, opacity, o) => new THREE.MeshStandardMaterial({ color, roughness: .12, metalness: .2, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false, ...o });

function build(S) {
  const g = new THREE.Group(), c = course(S), way = loop(S); c.gauge = S.gauge; const k = kit(), past = S.y[1] < 2012;
  c.p.forEach((q, i) => { if (q.kind !== 's') pylon(k, S, q, c, i); }); if (S.station) { valley(k, c, past); summit(k, c, past); } else ends(k, c);
  const m = new THREE.Mesh(k.done(), paint({ side: THREE.DoubleSide })); m.castShadow = m.receiveShadow = true; g.add(m);
  // ropes: the old cable car had a carrying rope above the moving one
  const rope = new THREE.LineBasicMaterial({ color: 0x2f363a, transparent: true, opacity: .75 }); for (const s of [-1, 1]) for (let n = 0; n < S.ropes; n++) g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(c.pts.map(p => p.clone().addScaledVector(c.side, s * S.gauge / 2).add(V(0, n * .32, 0)))), rope));
  // cabins or chairs: one set of positions, shared by the paint, the fittings and the glass
  const n = S.chairs || Math.round(way.total / S.every), shapes = S.chair ? S.chair() : S.cab.old ? cabin70() : cabin(S.cab), all = new THREE.InstancedBufferAttribute(new Float32Array(n * 16), 16), some = new THREE.InstancedBufferAttribute(new Float32Array(Math.ceil(n / 2) * 16), 16); all.setUsage(THREE.DynamicDrawUsage); some.setUsage(THREE.DynamicDrawUsage);
  const mats = { paint: paint({ roughness: .35, side: THREE.DoubleSide }), fix: paint({ roughness: .5, side: THREE.DoubleSide }), glass: glassy(0x2a3a42, .5), floor: paint({ roughness: .8 }), guests: paint({ roughness: .8 }), shell: paint({ roughness: .4, side: THREE.DoubleSide }), hood: glassy(0x4a3a44, .5) }, ball = new THREE.Sphere().setFromPoints(way.Q); ball.radius += 5;
  for (const part in shapes) { const half = ['hood', 'shell', 'floor', 'guests'].includes(part), o = new THREE.InstancedMesh(shapes[part], mats[part], half ? some.count : n); o.instanceMatrix = half ? some : all; o.boundingSphere = ball; o.renderOrder = part === 'glass' || part === 'hood' ? 2 : 0; if (part === 'paint') for (let i = 0; i < n; i++) o.setColorAt(i, col.set(S.colours[i % S.colours.length])); g.add(o); }
  const p = V(), d = V(), M = new THREE.Matrix4(), a = all.array, b = some.array;
  const move = t => { for (let i = 0; i < n; i++) { way.at(t + i / n * way.total, p, d); const l = Math.hypot(d.x, d.z) || 1, x = d.x / l, z = d.z / l, sway = S.chairs ? 0 : .012 * Math.sin(t * 1.1 + i * 2.4); M.set(x, 0, -z, p.x, 0, 1, sway, p.y, z, 0, x, p.z, 0, 0, 0, 1); M.toArray(a, i * 16); if (!(i % 2)) M.toArray(b, i * 8); } all.needsUpdate = some.needsUpdate = true; };
  move(0); g.userData = { S, ball, move, n, way, reach: 2600 }; return g;
}
// Cabin of 1970: a small box with rounded corners and windows all round, two benches for four people
function cabin70() {
  const body = kit(), fix = kit(), glass = kit(), L = .8, W = .68, top = -2.5, y = top - 1.75;
  body.box(0xffffff, L * 2, .78, W * 2, 0, y + .39, 0).box(0xe8e8e8, L * 2 - .1, .1, W * 2 - .1, 0, top, 0); for (const x of [-L + .05, -.02, L - .05]) for (const z of [-W + .04, W - .04]) body.box(0xffffff, .08, 1, .07, x, top - .5, z);
  glass.box(0xffffff, L * 2 - .06, .92, W * 2 - .06, 0, top - .5, 0); for (const s of [-1, 1]) fix.box(0x4b3a2e, .36, .07, W * 1.8, s * .52, y + .85, 0); fix.box(DARK, L * 2 + .1, .07, W * 2 + .1, 0, y, 0);
  fix.tube(0x8d979c, [V(0, .3, 0), V(0, .1, .2), V(0, -.6, .32), V(0, -1.6, .28), V(0, top + .25, .04), V(0, top, 0)], .055, 12, 6).box(0x7b8589, .9, .12, .12, 0, .42, .02); for (const x of [-.36, .36]) fix.wheel(0x8d979c, .12, .08, x, .4, 0);
  return { paint: body.done(), fix: fix.done(), glass: glass.done() };
}

// The building site of 1969: both stations as shells, the first pylon just put up, and the tall crane beside it (assumed)
export function site() {
  const S = SYSTEMS[2], c = course(S), k = kit(), q = c.p[1]; c.gauge = S.gauge; pylon(k, S, q, c, 1); valley(k, c, true); summit(k, c, true);
  const at = (x, y, z) => { const p = V(q.x + c.dir.x * x + c.side.x * z, 0, q.z + c.dir.z * x + c.side.z * z); p.y = ground(p.x, p.z) + y; return p; }, foot = at(-9, 2.6, 15), tip = at(-1.5, 0, 3.4); tip.y = q.y + 15; const RED = 0xb5532a, yaw = Math.atan2(-c.side.z, c.side.x);
  // undercarriage with outriggers, cabin, then a lattice boom that narrows to both ends
  k.base.makeRotationY(yaw).setPosition(foot.x, foot.y - 2.6, foot.z); k.box(0x4a4f4a, 10, 1, 2.8, 1, 1.3, 0).box(RED, 5.5, 2.1, 2.9, 1.6, 2.9, 0).box(0x5b5f5c, 1.6, 1.8, 2.9, 5, 2.8, 0).box(0x2b3338, 1.5, 1.1, .1, -.4, 3.3, 1.46); for (const x of [-3, -1.4, 3, 4.6]) for (const z of [-1.35, 1.35]) k.wheel(RUBBER, .62, .5, x, .62, z); for (const x of [-3.6, 5.6]) { k.box(0x4a4f4a, .4, .4, 7, x, 1, 0); for (const z of [-3.4, 3.4]) k.box(0x7a5c3c, 1.2, 1.6, 1.2, x, 0, z); } k.base.identity();
  const n = 30, dir = tip.clone().sub(foot), len = dir.length(); dir.divideScalar(len); const u = V().crossVectors(dir, UP).normalize(), v = V().crossVectors(u, dir), P = (i, j) => { const t = i / n, w = .15 + .75 * Math.min(1, t * 7, (1 - t) * 7); return foot.clone().addScaledVector(dir, len * t).addScaledVector(u, (j === 0 || j === 3 ? 1 : -1) * w).addScaledVector(v, (j < 2 ? 1 : -1) * w); };
  for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) k.bar(RED, P(i, j), P(i + 1, j), .12, .12, 4).bar(RED, P(i, j), P(i + 1, (j + 1) % 4), .06, .06, 3);
  const back = foot.clone().add(V(0, 5, 0)).addScaledVector(c.side, 4); k.bar(RED, foot, back, .12, .12, 4).bar(DARK, back, P(n - 1, 0), .06, .06, 3).bar(DARK, tip, V(tip.x, q.y + 3.4, tip.z), .06, .06, 3).box(0xe9b81c, .6, .9, .5, tip.x, q.y + 3, tip.z);
  // timber and parts of the next pylons on the ground
  for (let i = 0; i < 4; i++) { const p = at(-15 - i * .9, .5, -7), r = at(-15 - i * .9, .5, -15); k.bar(0xa3a9a8, p, r, .4, .4, 10); } for (let i = 0; i < 3; i++) for (let j = 0; j < 6; j++) k.bar(0xa37d4e, at(-20 - j * .32, .15 + i * .22, 6), at(-20 - j * .32, .15 + i * .22, 11), .1, .1, 4);
  const m = new THREE.Mesh(k.done(), paint({ side: THREE.DoubleSide })), g = new THREE.Group(); m.castShadow = m.receiveShadow = true; g.add(m); return g;
}

// The lifts of a year; each system is built when it is first shown
export function lifts() {
  const g = new THREE.Group(), made = new Map(); let on = [];
  return { g, movers: () => on,
    year(y, open) { on = []; for (const S of SYSTEMS) { const yes = open && y >= S.y[0] && y <= S.y[1]; if (yes && !made.has(S)) { made.set(S, build(S)); g.add(made.get(S)); } const o = made.get(S); if (o) { o.visible = yes; if (yes) on.push(o); } } } };
}
