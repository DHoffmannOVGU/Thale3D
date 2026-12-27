// The Bergtheater before its reopening in 2025, stage by stage. sights-plan.js fetches this file only when one of these years is shown,
// for the tour (theatre-tour.js) and for the years of the ironworks.
// Measured: the ground, by laser scan before the rebuilding (theatre-past-data.js). By eye from postcards and press photos, none of them
// included: rows, set buildings, building site. The years between which a set stood are assumed, since the postcards are not dated.
import * as THREE from './vendor/three.js';
import { LAND } from './theatre-past-data.js';
import { ints } from './sights-plan.js';
import { ground } from './terrain.js';
import { forest } from './trees.js';
import { paint, rad, GLASS } from './sights-kit.js';
import { bowl, northStand, ruins, backstage } from './sights-heights.js';

const STONE = 0xa79f90, RUBBLE = 0x8f8778, OLD = 0x6a5847, TIMBER = 0x4d3b2e, DARK = 0x3a332e, WHITE = 0xece7da, RAW = 0xcbc8c0, TILE = 0x9a4b38, STEEL = 0x5a6066, ORANGE = 0xd8721f, YELLOW = 0xd9a520;
const H = ints(LAND.h), h = (x, z) => { const { n, s } = LAND, u = Math.max(0, Math.min(n - 1.001, (x - LAND.x) / s)), v = Math.max(0, Math.min(n - 1.001, (z - LAND.z) / s)), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, p = j * n + i; return 200 + ((H[p] * (1 - a) + H[p + 1] * a) * (1 - b) + (H[p + n] * (1 - a) + H[p + n + 1] * a) * b) / 100; };
const rise = R => 231.75 + (R - 28) * .545, FLOOR = 227.05; // level of a row R metres from the middle, and of the stage

// the measured ground: sand on the stage, trodden earth above the rows, grass in between
// site: earth instead of grass on the slope; cap: rows to keep the ground below
function land(site, cap) {
  const { x, z, s, n } = LAND, P = [], C = [], I = [], c = new THREE.Color(), sand = new THREE.Color(0xc2ab84), grass = new THREE.Color(0x72793f), earth = new THREE.Color(site ? 0xa67f58 : 0xb0a083); let r = 9; const rn = () => (r = r * 16807 % 2147483647) / 2147483647;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const X = x + i * s, Z = z + j * s, e = Math.min(i, j, n - 1 - i, n - 1 - j), k = Math.min(1, e / 4), g = ground(X, Z), y = h(X, Z), R = Math.hypot(X + 309, Z - 998), a = Math.atan2(Z - 998, X + 309) / rad, inside = R > 28 && R < 57 && (a > 150 || a < -140); P.push(X, inside && cap ? Math.max(g + .06, Math.min(y, cap(R) - .9)) : e ? Math.max(g + .06, g + (y + .1 - g) * k) : g - .3, Z);
    const stage = y < 228 && X > -334 && X < -311 && Z > 987 && Z < 1014, top = X < -360 && Z > 972; c.copy(stage ? sand : top || site && inside ? earth : grass).multiplyScalar(.86 + rn() * .26); C.push(c.r, c.g, c.b); if (i && j) { const p = j * n + i; I.push(p, p - 1, p - n, p - 1, p - n - 1, p - n); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide })); m.receiveShadow = true; return m;
}
// 22 curved rows: a rough step of stone and a plank bench on short posts
function rows(K, bench, back, step = STONE, worn = 0) {
  const { arc, at, from, to } = bowl(K), split = R => [from + .4, 176, 194, to(R) - .4], g = R => .7 / R / rad;
  for (let i = 0; i < 22; i++) { const R = 30.2 + i, y = rise(R), A = split(R); arc(i % 2 ? step : RUBBLE, R, R + 1.02, y - 1.3, 1.3, from, to(R)); for (let q = 0; q < 3; q++) { if (worn && (i * 7 + q * 5) % 9 < worn) continue; const a = A[q] + g(R), b = A[q + 1] - g(R); arc(bench, R + .34, R + .74, y + .4, .09, a, b); if (back) arc(bench, R + .8, R + .86, y + .66, .2, a, b); for (let m = 0, w = Math.round((b - a) * rad * R / 2.4); m <= w; m++) { const [px, , pz] = at(R + .6, a + (b - a) * m / w, 0); K.box(TIMBER, .16, back ? .8 : .42, .16, px, y, pz); } } }
  // steps of the aisles and the railing below the first row
  for (const a of [176, 194]) for (let i = 0; i < 44; i++) { const R = 30.2 + i / 2, [px, , pz] = at(R + .25, a, 0); K.at(px, rise(30.2 + Math.floor(i / 2)) + (i % 2 ? .27 : .02), pz, -a).box(step, .5, .26, 1.2).at(); }
  let p = null; for (let a = from; a <= to(29); a += 3.4) { const q = at(29.4, a, rise(29) - .2); K.bar(TIMBER, q, [q[0], q[1] + 1.05, q[2]], .12); if (p) K.bar(TIMBER, [p[0], p[1] + 1, p[2]], [q[0], q[1] + 1, q[2]], .1).bar(TIMBER, [p[0], p[1] + .5, p[2]], [q[0], q[1] + .5, q[2]], .08); p = q; }
}
// flat stone steps that wind from the terrace down to the stage
const steps = K => { for (let i = 0; i < 15; i++) { const t = i / 14, x = -334.6 + 9.4 * t, z = 981.5 + 13.5 * t + 2 * Math.sin(t * Math.PI), y = 232.1 - 4.9 * t; K.at(x, y - 1.6, z, 40 - t * 26).box(i % 2 ? STONE : RUBBLE, 1.35, 1.6, 4.4).at(); } };
const terrace = K => { const P = [[-345, 966], [-336, 963.5], [-330, 969.5], [-329.5, 975], [-334, 979.5], [-338, 978.5]], y = 231.9; K.slab(RUBBLE, P, y - 9, y, 0xa3937a); return y; };
const wall = (K, c, a, b, y, tall, w = .7) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); K.at((a[0] + b[0]) / 2, y - 3, (a[1] + b[1]) / 2, Math.atan2(-(b[1] - a[1]), b[0] - a[0]) / rad).box(c, l, tall + 3, w).at(); };
const arch = (K, x, y, z, turn, w, tall) => { K.at(x, y, z, turn).box(0x1d1b1a, w, tall - w / 2, .1).cyl(0x1d1b1a, w / 2, .1, 0, 0, 0).at(); };
// a dark opening with a round top on a face that looks along n
const door = (K, p, u, n, w, tall) => K.window(p, u, n, w, tall, { arch: true, trim: RUBBLE, cross: false });
// dark timber huts and towers for light and sound above the rows
function huts(K, fallen) {
  const y = 244.3, tower = (x, z) => { K.at(x, y, z).box(0xb9b1a2, 2.4, 2.6, 2.6, 0, -.3).box(DARK, 3.4, 2.5, 3.6, 0, 2.3).box(GLASS, .1, .9, 2.4, 1.72, 3.2).hip(0x4a4a4c, 3.4, 3.6, 1.1, 0, 4.8, 0, .4).at(); };
  if (!fallen) tower(-365.5, 981); tower(-365.5, 1015); const hut = (x, z, w, d, roof) => { K.walls([[x - w / 2, z - d / 2], [x + w / 2, z - d / 2], [x + w / 2, z + d / 2], [x - w / 2, z + d / 2]], y - 1, y + 2.7, { c: DARK, foot: [0xb9b1a2, 1.2], rows: [{ y: 2, h: 1, w: 1.1, bay: 2.6, trim: 0xb8a98c }] }); K.at(x, y + 2.7, z).hip(roof, w, d, 1.7, 0, 0, 0, .7).at(); };
  hut(-379, 984, 5, 11, 0x55565a); if (!fallen) hut(-380, 1008, 5.5, 13, TILE);
}
const heap = (K, x, z, r, tones, seed) => { let s = seed; const rn = () => (s = s * 16807 % 2147483647) / 2147483647, y = Math.max(ground(x, z), h(x, z)); for (let i = 0; i < r * 26; i++) { const a = rn() * 6.3, d = Math.sqrt(rn()) * r, l = .3 + rn() * 1.1; K.box(tones[i % tones.length], l, .16 + rn() * .3, .25 + rn() * .7, x + Math.cos(a) * d, y + (1 - d / r) * r * .42 * rn() - .05, z + Math.sin(a) * d, [rn() - .5, rn() * 3, rn() - .5]); } };
function digger(K, x, z, turn, c, reach = 1) {
  K.at(x, Math.max(ground(x, z), h(x, z)) + .05, z, turn); for (const s of [-1.15, 1.15]) K.box(0x2c2c2d, 3.6, .8, .55, 0, 0, s); K.box(c, 3, 1.3, 2.5, -.3, .95).box(0x3b3d3f, 1.2, 1, 2.4, -1.5, 1.1).box(GLASS, 1.4, 1.5, 1.05, .7, 1.7, .68).box(c, 1.5, .12, 1.15, .7, 3.2, .68);
  K.bar(c, [.9, 1.8, -.3], [3.4 * reach, 5.2, -.3], .42, .5).bar(c, [3.4 * reach, 5.2, -.3], [6.2 * reach, 3.2, -.3], .34, .4).box(0x3b3d3f, 1, .9, 1.1, 6.3 * reach, 2.1, -.3).at();
}

/* ---------- the stages ---------- */
// 1903: a half-timbered hall with a thatched roof on the open ledge; where people sat is assumed
function green() {
  const K = paint(), g = new THREE.Group(), brick = 0x9d7a66, thatch = 0x8d7d5e, w = 5.4, l = 6, eave = 3, top = 8.1, cut = 5.9; K.at(-316.5, FLOOR - .1, 1000.5, 186);
  const front = l, k = (top - eave) / w, half = (top - cut) / k; // looks along +x before the turn, towards the audience
  K.box(brick, 2 * l, eave, 2 * w - .5).poly(OLD, [[front, eave, -w + .25], [front, eave, w - .25], [front, cut, half], [front, cut, -half]]).poly(OLD, [[-l, eave, -w + .25], [-l, eave, w - .25], [-l, top, 0]]);
  for (const s of [-1, 1]) K.top(thatch, [front + .9, eave - .45, s * (w + .5)], [-l - .5, eave - .45, s * (w + .5)], [-l - .5, top + .35, 0], [front - 2, top + .35, 0], [front + .9, cut + .35, s * half]).quad(0x6f6249, [front + .9, eave - .75, s * (w + .4)], [-l - .5, eave - .75, s * (w + .4)], [-l - .5, eave - .45, s * (w + .5)], [front + .9, eave - .45, s * (w + .5)]).bar(0x6f6249, [front + .9, eave - .6, s * (w + .4)], [front + .9, cut + .2, s * half], .35, .3);
  K.top(thatch, [front + .95, cut + .3, -half - .1], [front + .95, cut + .3, half + .1], [front - 2, top + .4, 0]);
  const f = front + .04; for (let i = 0; i <= 8; i++) { const z = -w + .35 + i * (2 * w - .7) / 8; if (Math.abs(z) > 1.7) K.box(TIMBER, .12, eave, .2, f, 0, z); } for (const y of [0, 1.45, eave - .2]) for (const s of [-1, 1]) K.box(TIMBER, .13, .2, w - 2, f, y, s * (w + 1.65) / 2); K.box(TIMBER, .16, .28, 2 * w - .4, f, eave - .05);
  for (const s of [-1, 1]) { K.bar(TIMBER, [f, .2, s * 3.6], [f, 2.8, s * 1.8], .13, .18); for (let i = 1; i < 6; i++) K.box(TIMBER, .12, eave, .2, l * (1 - i / 3), 0, s * (w - .22)); } K.box(0x7a6852, .16, 2.1, 3.3, f, 0, 0).geo(0x7a6852, new THREE.CylinderGeometry(1.65, 1.65, .16, 20), f, 2.1, 0, [0, 0, Math.PI / 2]).box(0x1c1a18, .22, 2.3, 1.3, f, 0, 0).at();
  let p = null; for (const q of [[-326, 1011], [-321, 1012], [-316, 1011], [-311.5, 1008], [-309.5, 1003], [-309, 998], [-309.5, 993.5]]) { const y = FLOOR - .1; K.box(OLD, .16, 1.15, .16, q[0], y, q[1]); if (p) for (const u of [.55, 1.05]) K.bar(OLD, [p[0], y + u, p[1]], [q[0], y + u, q[1]], .1); p = q; }
  const { arc, at, to } = bowl(K); for (let i = 0; i < 11; i++) { const R = 30 + i * 1.7; for (const [a, b] of [[162, 180], [183, to(R) - 5]]) { arc(OLD, R + .3, R + .62, rise(R) + .32, .08, a, b); for (let m = 0; m <= 4; m++) { const [x, , z] = at(R + .46, a + (b - a) * m / 4, 0); K.box(TIMBER, .14, .6, .14, x, rise(R) - .25, z); } } }
  g.add(K.done()); return [g, [[-322, 982, 9, 'birch', 5], [-326, 986, 7, 'oak', 5], [-333, 976, 9, 'oak', 6], [-340, 972, 8, 'oak', 6], [-311, 987, 6, 'birch', 3.5], [-327, 1016, 8, 'oak', 5], [-333, 1020, 10, 'oak', 6]]];
}
// about 1930: rows of stone and planks, beside them a little round lookout
function pabst() {
  const K = paint(), g = new THREE.Group(), y = terrace(K), x = -334, z = 970.5; rows(K, OLD, true); steps(K);
  K.cyl(RUBBLE, 2, 3, x, y, z, 1.9, 14).cyl(TIMBER, 2.5, .22, x, y + 3, z, 2.5, 14).cyl(0x5f5a52, 2.8, 1.5, x, y + 5.5, z, .1, 14); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, b = a + Math.PI / 4, p = (t, u, r = 2.3) => [x + r * Math.cos(t), y + u, z + r * Math.sin(t)]; K.bar(TIMBER, p(a, 3.2), p(a, 5.6), .16).bar(TIMBER, p(a, 4.15), p(b, 4.15), .12).bar(TIMBER, p(a, 3.3), p(b, 4.1), .07); }
  K.bar(0xd8d2c4, [x, y + 6.9, z], [x, y + 9, z], .07); wall(K, RUBBLE, [-343.5, 967.5], [-336, 969.5], y, 2.5); door(K, [-339.6, y, 969.1], [.96, 0, .26].filter((_, i) => i !== 1), [-.26, .96], 1.3, 2); wall(K, RUBBLE, [-316, 990], [-311.5, 996], FLOOR, 2.2); wall(K, RUBBLE, [-329, 1014.5], [-321, 1012.5], FLOOR, 1.6);
  g.add(K.done()); return [g, [[-320, 985.5, 12, 'oak', 8], [-326, 975, 11, 'oak', 7], [-315, 987, 11, 'beech', 7], [-318, 1013, 12, 'oak', 8], [-327, 1018, 13, 'oak', 8]]];
}
// about 1958: two white set houses joined by a wall
function festival() {
  const K = paint(), g = new THREE.Group(), y = terrace(K); rows(K, OLD, true); steps(K); backstage(K); huts(K);
  K.at(-341, y - 3, 969, -28).box(WHITE, 4.6, 6, 4.2).box(TIMBER, 4.9, .2, 4.5, 0, 6); for (const a of [-2.2, 0, 2.2]) for (const b of [-2, 2]) K.box(WHITE, .3, 2.3, .3, a, 6.2, b); K.box(WHITE, 2, 2.3, 4, -1.2, 6.2).hip(0xb5ada0, 4.6, 4.2, 1, 0, 8.5, 0, .45).at();
  K.at(-331.5, y - 3, 972, -28).box(WHITE, 3.2, 8.4, 3.2).box(TIMBER, 3.7, .2, 3.7, 0, 8.4); for (const a of [-1.55, 1.55]) for (const b of [-1.55, 1.55]) K.box(WHITE, .32, 2.7, .32, a, 8.6, b); for (const s of [-1, 1]) K.box(OLD, 3.3, .9, .08, 0, 8.6, s * 1.55).box(OLD, .08, .9, 3.3, s * 1.55, 8.6); K.hip(0xb5ada0, 3.2, 3.2, .9, 0, 11.3, 0, .5).at();
  wall(K, 0xcfc6b4, [-339, 971.6], [-332.5, 973.8], y, 2.9); const u = [.883, .469], n = [-.469, .883]; for (const [x, z, w, t] of [[-341.2, 971, 1.5, 2.2], [-332.2, 973.5, 1.1, 2.2]]) door(K, [x, y, z], u, n, w, t); wall(K, WHITE, [-313.5, 990], [-312.5, 996], FLOOR, 3.6); wall(K, WHITE, [-327, 1013.2], [-322, 1012.4], FLOOR, 2);
  for (let i = 0; i < 9; i++) { const a = i / 8 * Math.PI; K.box(RUBBLE, 1.5, .45, .8, -322 + 5 * Math.cos(a), FLOOR - .1, 1000 + 6 * Math.sin(a), [0, -a + .5, 0]); }
  g.add(K.done()); return [g, [[-318, 988, 13, 'birch', 7], [-345, 962, 14, 'spruce', 5], [-325, 974, 13, 'oak', 8], [-324, 1017, 14, 'oak', 9]]];
}
// 1994 to 2019: only stone and trees again
function natural() {
  const K = paint(), g = new THREE.Group(); rows(K, OLD, false, 0xa39a8a); steps(K); backstage(K); huts(K); ruins(K, FLOOR);
  K.slab(RUBBLE, [[-316.5, 991.5], [-312.5, 992], [-312.8, 998], [-316.8, 997.5]], FLOOR - 1, FLOOR + 3.4, 0x9d9382).box(0x24211f, .2, 2.5, 3.6, -316.75, FLOOR, 994.4);
  g.add(K.done()); return [g, [[-322, 984, 16, 'oak', 11], [-329, 975.5, 13, 'oak', 9], [-315, 987, 14, 'beech', 9], [-319, 1013.5, 17, 'oak', 11], [-325, 1018, 15, 'oak', 9], [-346, 960, 19, 'spruce', 6]]];
}
// December 2020 to 2022: the buildings above the rows come down
function rubble() {
  const K = paint(), g = new THREE.Group(); rows(K, 0x7b6d5e, false, 0xa39a8a, 2); steps(K); backstage(K); huts(K, true); ruins(K, FLOOR); const y = 244.3;
  K.at(-379, y - .3, 1003).box(0xc08a6a, 5, 5.6, 5.4).box(TIMBER, 5.4, .2, 5.8, 0, 5.6).hip(TILE, 5, 5.4, 2, 0, 5.8, 0, .7); for (const u of [.9, 3.6]) for (const s of [-1.2, 1.2]) K.box(0x1d1b1a, .1, 1.4, 1.1, 2.5, u, s); K.at();
  heap(K, -367, 987, 3.6, [0xd8d3c8, DARK, 0x8a7a66, 0xb7a68c], 5); heap(K, -371, 1012, 4.4, [DARK, OLD, 0xc7beb0], 11); heap(K, -388, 1016, 3, [0xd8d3c8, TILE, RUBBLE], 23); digger(K, -372.5, 995, -40, ORANGE); digger(K, -379, 1013, -160, YELLOW, .8);
  g.add(land(true, rise), K.done()); return [g, [[-322, 984, 16, 'oak', 11], [-315, 987, 14, 'beech', 9], [-319, 1013.5, 17, 'oak', 11], [-325, 1018, 15, 'oak', 9]], true];
}
// June 2023: new rows of bare concrete, the upper ones still without steps, and the frame of the extra stand
function concrete() {
  const K = paint(), g = new THREE.Group(), { at, arc, from, to } = bowl(K), up = R => .4 + (R < 50 ? 231.5 + (R - 28) * .5227 : 243 + (R - 50) * .63);
  for (let i = 0; i < 20; i++) { const R = 29 + i * .985; arc(i < 13 ? i % 2 ? RAW : 0xb8b5ad : i % 2 ? 0xab8573 : 0x9f7b69, R, R + 1, up(R) - 1.6, 1.6, from, to(R)); } arc(RAW, 48.7, 50.1, up(48.7) - 2, 2, from, to(49)); for (let i = 0; i < 5; i++) { const R = 50.1 + i * 1.2; arc(0xd9d6cf, R, R + 1.25, up(R) - 1.6, 1.6, from, to(R)); } arc(RAW, 28.2, 29.2, up(28) - 2.5, 2.5, from, to(29));
  for (const a of [172.5, 187.5]) for (let i = 0; i < 40; i++) { const R = 29 + i * .49, [x, , z] = at(R + .25, a, 0); K.at(x, up(29 + Math.floor(i / 2) * .985) + (i % 2 ? .26 : .02), z, -a).box(0xe1ded7, .5, .26, 1.2).at(); }
  for (const e of [from - .2, null]) for (let R = 29; R < 56; R += 1.5) { const a = e ?? to(R) + .2, b = e ?? to(R + 1.5) + .2, p = at(R, a, up(R)), q = at(R + 1.5, b, up(R + 1.5)); K.quad(RAW, [p[0], p[1] - 5, p[2]], [q[0], q[1] - 5, q[2]], [q[0], q[1] + .25, q[2]], [p[0], p[1] + .25, p[2]]); }
  northStand(K, up, true); backstage(K); ruins(K, FLOOR); steps(K);
  // site above: the first new house, a crane, vans, containers, heaps of earth
  const y = 244.4; K.walls([[-386.3, 997], [-382.3, 996.2], [-380.6, 1013.6], [-384.6, 1014.4]], y, y + 2.9, { c: 0xa8b0b4, rows: [{ y: .1, h: 2.3, w: 1.8, bay: 3.4, trim: STEEL }] }); K.at(-374.5, y, 981).box(0xb0745a, 3.6, 3, 8).gable(0x3f4245, 3.6, 8, 1.3, 0, 3, 0, { turned: true, wall: 0xb0745a }).at();
  const cx = -372, cz = 992, t = 15; K.at(cx, y, cz, 20).box(0x3c3f42, 5.6, 1, 2.6, 0, .4).box(ORANGE, 4.6, 1.3, 2.4, -.2, 1.4); for (const s of [-.6, .6]) for (const u of [-.6, .6]) K.bar(ORANGE, [s, 2.6, u], [s, t, u], .14); for (let i = 0; i < 8; i++) K.bar(ORANGE, [i % 2 ? .6 : -.6, 2.6 + i * 1.55, .6], [i % 2 ? -.6 : .6, 4.15 + i * 1.55, .6], .09).bar(ORANGE, [.6, 2.6 + i * 1.55, i % 2 ? .6 : -.6], [.6, 4.15 + i * 1.55, i % 2 ? -.6 : .6], .09); for (const u of [-.45, .45]) K.bar(ORANGE, [-5, t, u], [19, t + .5, u], .16); K.bar(ORANGE, [0, t, 0], [0, t + 3.4, 0], .2).bar(0x2f3133, [0, t + 3.4, 0], [17, t + .5, 0], .05).bar(0x2f3133, [0, t + 3.4, 0], [-4.6, t, 0], .05).box(0x8d9092, 1.4, 1.7, 1.7, -4.4, t - 1.6).bar(0x2f3133, [13, t + .3, 0], [13, t - 6, 0], .05).box(RAW, 2.4, .5, 1, 13, t - 6.5).at();
  for (const [x, z, a] of [[-378, 988.5, 70], [-388, 990, 10]]) K.at(x, y, z, a).box(0xe9ebec, 4.8, 1.7, 1.9, 0, .4).box(GLASS, 1, .7, 1.94, 1.7, 1.3).box(0x222324, 4, .5, 2, 0, 0).at(); for (const u of [0, 2.6]) K.at(-393, ground(-393, 984) + u, 984, 30).box(u ? 0xe6e8ea : 0x6f8fa8, 6, 2.5, 2.5).box(GLASS, 1.4, 1, .06, 1, 1, 1.27).at();
  heap(K, -367.5, 1001, 3.4, [0xa67f58, 0x94714e, 0xb08c66], 7); heap(K, -376, 1019, 3, [0x9d8a78, RAW, 0xa67f58], 13); digger(K, -368, 1009, 150, ORANGE);
  g.add(land(true, up), K.done()); return [g, [[-319, 985, 14, 'oak', 9], [-315, 1012, 15, 'oak', 9], [-325, 1018, 14, 'oak', 9]], true];
}

// first and last year of each stage
const STAGES = [[1903, 1925, green], [1926, 1945, pabst], [1946, 1993, festival], [1994, 2019, natural], [2020, 2022, rubble], [2023, 2025, concrete]], made = new Set();
// Builds the stage of a year when it is shown for the first time. Returns true if there is something new
export function past(root, year) {
  const s = STAGES.find(([a, b]) => year >= a && year <= b); if (!s || made.has(s)) return false; made.add(s); const [g, trees, own] = s[2](); if (!own) g.add(land(false, s[0] > 1903 && rise));
  g.add(forest(trees, (x, z) => Math.max(ground(x, z), h(x, z)), { seed: s[0] })); g.name = 'theatre ' + s[0]; g.userData = { y: s[0], to: s[1] }; root.add(g); return true;
}
