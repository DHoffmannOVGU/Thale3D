// What stood on the Hexentanzplatz and the Roßtrappe before today's hotels, and the building site of 2022 and 2023, stage by stage.
// sights-plan.js fetches this file only when one of these years is shown, for the tours in plateau-tour.js and the years of the ironworks.
// By eye from pictures, none of them included: prints of 1854 and about 1860, photographs from the 1890s. Sizes, colours, exact places
// and the first and last year of each stage are assumed.
import * as THREE from './vendor/three.js';
import { ground } from './terrain.js';
import { paint, rad } from './sights-kit.js';
import { digger, heap } from './theatre-past.js';
import { DECK } from './plateau-new.js';
import { FOLK, crowd } from './mini-folk.js';

const PLASTER = 0xe6d3ab, TIMBER = 0x4d3b2e, PLANK = 0x8a7156, OLD = 0x6a5847, SLATE = 0x7a6b69, TILE = 0x9a4b38, RUBBLE = 0x8f8778, ROCK = 0x99907f, WHITE = 0xf1ede2, RAW = 0xcbc8c0, STEEL = 0x5a6066, YELLOW = 0xd9a520, ORANGE = 0xd8721f;
const high = P => Math.max(...P.map(p => ground(...p))), rect = (w, d, x = 0, z = 0) => [[x - w / 2, z - d / 2], [x + w / 2, z - d / 2], [x + w / 2, z + d / 2], [x - w / 2, z + d / 2]];
// a plain house: middle, turn, length, depth, eaves, roof
function house(K, x, z, turn, w, d, eave, rise, { c = PLASTER, roof = TILE, rows, foot = [RUBBLE, .6], beams, wall = c } = {}) { const y = high(rect(w, d, x, z)) + .1; K.at(x, y, z, turn).walls(rect(w, d), 0, eave, { c, foot, rows, beams }).gable(roof, w, d, rise, 0, eave, 0, { wall }).at(); return y; }
// a railing of posts and two rails along points [x, z]; pales: upright boards as on the print of 1854
function rail(K, P, level, pales) { P.forEach((p, i) => { const y = level ?? ground(...p); K.bar(OLD, [p[0], y - 1, p[1]], [p[0], y + 1.15, p[1]], .14); const q = P[i + 1]; if (!q) return; const e = level ?? ground(...q), l = Math.hypot(q[0] - p[0], q[1] - p[1]); for (const h of [.5, 1.1]) K.bar(OLD, [p[0], y + h, p[1]], [q[0], e + h, q[1]], .09); if (pales) for (let s = .25; s < l; s += .3) { const t = s / l, a = p[0] + (q[0] - p[0]) * t, b = p[1] + (q[1] - p[1]) * t; K.bar(PLANK, [a, y + .05, b], [a, y + 1.3, b], .16, .05); } }); }
const flag = (K, x, y, z, h = 6, c = WHITE) => K.bar(OLD, [x, y - .5, z], [x, y + h, z], .11).quad(c, [x, y + h - 1.2, z], [x + 1.7, y + h - 1.35, z + .5], [x + 1.7, y + h - .35, z + .5], [x, y + h - .1, z]);
const table = (K, x, z, turn = 0) => { K.at(x, ground(x, z), z, turn).box(PLANK, 2, .08, .8, 0, .74); for (const s of [-1, 1]) K.box(OLD, 2, .07, .32, 0, .44, s * .85).box(OLD, .12, .74, .6, s * .8).box(OLD, .1, .44, 2, s * .8); K.at(); };
// visitors: [x, z, direction]
function people(list) { const g = new THREE.Group(), DARK = [0x3c3a44, 0x5b4636, 0x6d3b38, 0x3f5146, 0x8c7a5c, 0x7b7f94]; ['man', 'woman'].forEach((k, j) => { const l = list.filter((_, i) => i % 2 === j); if (!l.length) return; const c = crowd(FOLK[k](), l.length); l.forEach(([x, z, a, y], i) => c.paint(i, DARK[(i * 2 + j) % 6]).pose(i, {}).place(i, x, y ?? ground(x, z) + .03, z, a)); g.add(c); }); return g; }

/* ---------- Hexentanzplatz ---------- */
const EDGE = [[-943, 1075], [-939.5, 1069], [-934, 1064.5], [-927, 1061.5]];
const viewers = () => people([[-936, 1068.5, 2.4], [-934.8, 1067.6, 2.3], [-930, 1066, 2], [-921, 1077, 1], [-919.8, 1077.8, -2.2], [-908, 1092, .6]]);
function open() { return viewers(); }
// two small houses on the open edge, with a flag (print of about 1860)
function inns() {
  const K = paint(), rows = [{ y: 1, h: 1.2, w: .9, bay: 2.1, trim: WHITE }]; house(K, -924, 1080, -58, 9, 6.5, 3, 2.7, { rows }); house(K, -910.5, 1094, -52, 8, 6, 2.8, 2.6, { rows, c: 0xd9c49c });
  K.box(0x77726a, .7, 4.6, .7, -923, ground(-923, 1080) + 2, 1080.6); flag(K, -938, ground(-938, 1070), 1070, 7, 0xb8453a); rail(K, EDGE); table(K, -932, 1073, 20); table(K, -928.5, 1069.5, 50); const g = K.done(); g.add(viewers()); return g;
}
// the hotel of the 1890s: a square block of three floors at the edge, a long wing behind it and a walled terrace towards the town
function grand() {
  const K = paint(), X = -922.5, Z = 1081.5, y = high([[X, Z], [X + 14, Z + 22]]) - .2, T = 3.4, trim = 0xf0e6cd, win = (h, o) => ({ y: h, h: 1.6, w: 1, bay: 2.9, trim, ...o }); // local x runs from the edge along the wing, -z looks towards the town
  K.at(X, y, Z, -58); K.walls(rect(12.5, 12), 0, 10.2, { c: PLASTER, foot: [RUBBLE, .8], bands: [[0xcdb88e, 3.6, 3.8], [0xcdb88e, 9.8, 10.15]], rows: [win(1.2), win(4.5), win(7.4, { h: 1.4 })] }, -8).hip(SLATE, 12.5, 12, 1.7, 0, 10.2, 0, .55, 2).box(SLATE, 2.4, .7, 2, 0, 11.7);
  K.walls(rect(27, 9.5, 19.7, .6), 0, 6.8, { c: 0xe2cfa6, foot: [RUBBLE, .8], rows: [win(1.2, { bay: 2.7 }), win(4.3, { h: 1.3, bay: 2.7 })] }, -8).gable(SLATE, 27, 9.5, 2.3, 19.7, 6.8, .6, { wall: 0xe2cfa6 }); for (const s of [13, 24]) K.box(0x77726a, .8, 1.6, .8, s, 8.6, .4);
  K.slab(RUBBLE, rect(26, 8, 14, -9.6), -9, 0, 0xb9ad96); for (let i = 0; i <= 13; i++) K.box(ROCK, .3, 1, .3, 1 + i * 2, 0, -13.4); K.box(ROCK, 26.2, .16, .4, 14, 1, -13.4); K.window([20, -5, -13.62], [1, 0], [0, -1], 1.5, 2.4, { door: 0x3b2f28, trim: ROCK, arch: true });
  K.slab(RUBBLE, rect(7, 12, -9.6, 0), -9, 0, 0xb9ad96); K.at(); const c = (a, b) => [X + a * Math.cos(58 * rad) - b * Math.sin(58 * rad), Z + a * Math.sin(58 * rad) + b * Math.cos(58 * rad)]; rail(K, [c(-6.5, -5.9), c(-13, -5.9), c(-13, 0), c(-13, 5.9), c(-6.5, 5.9)], y);
  const g = K.done(), at = (a, b, d) => [...c(a, b), d, y + .03]; g.add(people([at(-12, -3, 2.1), at(-12, -2, 2.1), at(-11.5, 2, 2.4), at(-9, 3.5, 0), at(5, -12, .5), at(6, -12.2, .5), at(15, -9, 3)])); return g;
}

/* ---------- Roßtrappe ---------- */
const HOTEL = [-812, 253];
// the smith's stall of 1819: planks, tables, a fire
function stall() {
  const K = paint(), [x, z] = HOTEL; house(K, x, z, 12, 5.4, 3.8, 2.3, 1.3, { c: PLANK, roof: OLD, foot: undefined, beams: { c: TIMBER, step: 1.35, rail: 1.1, w: .13 }, rows: [{ y: .9, h: .9, w: 1.7, n: 1, trim: TIMBER, door: 0x2c241d }] });
  table(K, x - 4, z + 6, 15); table(K, x + 2.5, z + 6.5, -10); table(K, x + 7, z + 2, 60); K.cyl(OLD, .4, .9, x + 4, ground(x + 4, z + 2.6), z + 2.6).cyl(OLD, .4, .9, x + 4.9, ground(x + 4.9, z + 2.2), z + 2.2); const g = K.done(); g.add(people([[x, z + 3.4, -1.5], [x - 1.6, z + 4.3, 1.4], [x + 6, z + 5, 2.6], [x + 6.9, z + 5.6, 2.6]])); return g;
}
// the lookout on the crag: a fenced platform of planks with a flag (print of 1854)
function pulpit() {
  const K = paint(), P = [[-1185, 640.5], [-1180.6, 638.6], [-1177.6, 641.2], [-1178.6, 645.6], [-1183.6, 645.8]], y = high(P) + 1.1; K.slab(PLANK, P, y - .22, y); for (const p of P) K.bar(OLD, [p[0], Math.max(y - 3.4, ground(...p) - 1), p[1]], [p[0], y, p[1]], .2);
  rail(K, [[-1179.4, 639.6], P[1], P[0], P[4], P[3], [-1178.1, 643.4]], y, true); for (let i = 0; i < 6; i++) K.at(-1177.2 + i * .42, y - .2 - i * .2, 642.3, 0).box(PLANK, .4, .12, 1.7).at(); flag(K, -1181.6, y, 641.6, 5.2);
  const g = K.done(); g.add(people([[-1182.6, 642.4, 2.8, y], [-1181.6, 643.8, 2.6, y], [-1172.6, 642.6, 3.1], [-1171, 643.4, 3.1]])); return g;
}
// the hotel before 1909: a house of two floors with a long veranda and a gabled house beside it (photograph from the 1890s)
function lodge() {
  const K = paint(), [x, z] = HOTEL, rows = [{ y: 1.1, h: 1.5, w: 1, bay: 2.3, trim: WHITE }, { y: 4.3, h: 1.4, w: 1, bay: 2.3, trim: WHITE }], y = house(K, x, z, 12, 17, 9, 6.7, 2, { rows, roof: 0xb9aa98, c: 0xead9b8 }); house(K, x - 23, z + 11, 12, 8, 10, 3.6, 3.6, { rows: rows.slice(0, 1), roof: 0xa8674e, c: 0xe3cda2 });
  K.at(x, y, z, 12).slab(RUBBLE, rect(20, 7, 0, 8), -6, 0, 0xb9ad96); for (let i = 0; i <= 8; i++) K.box(TIMBER, .18, 2.9, .18, -9.2 + i * 2.3, 0, 11); K.top(0x8d6a52, [-9.8, 3.6, 4.5], [9.8, 3.6, 4.5], [9.8, 2.8, 11.5], [-9.8, 2.8, 11.5]).box(OLD, 18.6, .12, .1, 0, 1, 11); for (const s of [-6, -2, 2, 6]) K.box(PLANK, 1.8, .75, .8, s, 0, 8.4); K.at();
  flag(K, x - 12, ground(x - 12, z + 14), z + 14, 8); const g = K.done(); g.add(people([[x - 13, z + 17, 2], [x - 12, z + 17.6, 2], [x - 2, z + 16, .4], [x + 4, z + 15, 1.6]])); return g;
}

/* ---------- 2022 and 2023: the car park deck and the square under construction ---------- */
function works() {
  const K = paint(), { x, z, y, turn, w, d, floors } = DECK; K.at(x, y, z, turn); for (const [i, h] of floors.slice(0, 3).entries()) { const l = i === 2 ? w * .55 : w; K.box(RAW, l, .35, d, (l - w) / 2, h - .35); } for (let i = 0; i <= 8; i++) for (const s of [-1, 0, 1]) K.box(i % 2 ? RAW : 0xb8b5ad, .45, i < 5 ? 9.3 : 6.2, .45, (i / 4 - 1) * (w / 2 - .6), 0, s * (d / 2 - .6));
  for (let i = 0; i < 16; i++) K.bar(STEEL, [-w / 2 + i * 4.1, 0, d / 2 + 1.1], [-w / 2 + i * 4.1, 8.2, d / 2 + 1.1], .1); for (const h of [2, 4, 6, 8]) K.bar(STEEL, [-w / 2, h, d / 2 + 1.1], [w / 2, h, d / 2 + 1.1], .1).box(0xb59a6a, w, .08, 1, 0, h - .1, d / 2 + .6);
  // crane
  const cx = w / 2 + 6, H = 30; K.box(RAW, 5, .8, 5, cx, 0, -4); for (const a of [-.7, .7]) for (const b of [-.7, .7]) K.bar(YELLOW, [cx + a, .8, b - 4], [cx + a, H, b - 4], .18); for (let i = 0; i < 14; i++) for (const s of [-.7, .7]) { const a = i % 2 ? -.7 : .7; K.bar(YELLOW, [cx + a, .8 + i * 2.08, s - 4], [cx - a, 2.9 + i * 2.08, s - 4], .09).bar(YELLOW, [cx + s, .8 + i * 2.08, a - 4], [cx + s, 2.9 + i * 2.08, -a - 4], .09); }
  K.box(0xe9ebec, 1.5, 2, 1.5, cx, H - 1, -2.4).bar(YELLOW, [cx + 11, H + .6, -4], [cx - 36, H + .6, -4], .7, .5).bar(YELLOW, [cx, H, -4], [cx, H + 6, -4], .5).bar(STEEL, [cx, H + 6, -4], [cx - 27, H + .8, -4], .08).bar(STEEL, [cx, H + 6, -4], [cx + 10, H + .8, -4], .08).box(RAW, 2.6, 2.4, 1.4, cx + 9.5, H - 1.6, -4).bar(0x222324, [cx - 22, H, -4], [cx - 22, 15, -4], .07).box(RAW, 4, .3, 1.4, cx - 22, 14.6, -4); K.at();
  // the square: earth heaps, diggers, containers, the first timber frames of the village
  heap(K, -846, 1150, 4, [0xa67f58, 0x94714e, 0xb08c66], 7); heap(K, -872, 1186, 3.4, [0xa67f58, RAW, 0x94714e], 13); heap(K, -884, 1150, 3, [RAW, 0x9d8a78, TILE], 29); digger(K, -857, 1156, -30, ORANGE); digger(K, -866, 1176, 140, YELLOW, .85);
  for (const [a, b, t] of [[-893, 1158, 10], [-893, 1163, 10]]) K.at(a, ground(a, b), b, t).box(0x3f6f8f, 6, 2.5, 2.4).at(); K.at(-893, ground(-893, 1158) + 2.5, 1158, 10).box(0xe9ebec, 6, 2.5, 2.4).at();
  K.at(-846, ground(-846, 1139), 1139, -20); for (let i = 0; i < 4; i++) { for (const s of [-2, 2]) K.bar(0xc9a46a, [i * 3 - 4.5, 0, s], [i * 3 - 4.5, 3.2, s], .2); K.bar(0xc9a46a, [i * 3 - 4.5, 3.2, -2.4], [i * 3 - 4.5, 5, 0], .18).bar(0xc9a46a, [i * 3 - 4.5, 3.2, 2.4], [i * 3 - 4.5, 5, 0], .18); } for (const s of [-2, 2]) K.bar(0xc9a46a, [-4.6, 3.2, s], [4.6, 3.2, s], .2); K.bar(0xc9a46a, [-4.6, 5, 0], [4.6, 5, 0], .2).at();
  return K.done();
}

// first and last year of each stage
const STAGES = [[1780, 1844, open], [1845, 1879, inns], [1880, 1911, grand], [1819, 1848, stall], [1850, 1888, pulpit], [1849, 1911, lodge], [2022, 2023, works]], made = new Set();
// Builds the stages of a year when they are shown for the first time. Returns true if there is something new
export function past(root, year) { let fresh = false; for (const s of STAGES) { const [a, b, make] = s; if (year < a || year > b || made.has(s)) continue; made.add(s); const g = make(); g.name = 'plateau ' + make.name; g.userData = { y: a, to: b }; root.add(g); fresh = true; } return fresh; }
