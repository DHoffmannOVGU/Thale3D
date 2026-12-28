// The Sommerbad on Blankenburger Straße: swimmers' pool, non-swimmers' pool with slide and island, water playground, terrace, pond and lawn.
// Pools, paving, decks, hedges and sand are traced from the aerial photo of 29 May 2026, all heights are read from the surface model of 2024, and
// the entrance building and the lifeguards' tower follow the state survey's LoD2. Colours, slide, fountains, play figures and starting blocks: by eye from
// the operator's photos. The walls and windows of the long hall and the entrance building, tables, towels and guests are assumed.
import * as THREE from './vendor/three.js';
import { sheet, std, ground } from './terrain.js';
import { forest } from './trees.js';
import { paint } from './sights-kit.js';

const PAVING = 0xc9c1b1, GRATE = 0xe4e6e4, STONE = 0xbab4a6, BRICK = 0xb58366, WOOD = 0x85776a, ROOF = 0x6f767c, WHITE = 0xf1f0ea, FRAME = 0x4a5156, STEEL = 0xb9c0c4, BLUE = 0x1f58c4, SPLASH = 0x1c86d8, SKY = 0x6cc0e0, GREEN = 0x2f9a4c, RED = 0xd23a35, LEAF = 0x4f6f36;
// Its own frame: x along the non-swimmers' pool from its north-west corner, z towards the swimmers' pool in the south; heights above 171 m
const AT = [1020.364, -1010.968], TURN = -37.887, C = Math.cos(TURN / 180 * Math.PI), S = Math.sin(TURN / 180 * Math.PI), spot = (x, z) => [AT[0] + x * C + z * S, AT[1] - x * S + z * C];
const Y = -7.55, WATER = Y - .1, SHALLOW = [0, 0, 29.9, 20.1], LANES = [15.4, 44.2, 27.9, 69.2]; // the paving, the water, both pools as [x0, z0, x1, z1]
// young trees on the lawn and the row along its western edge: x, z in this frame and height, measured in the surface model of 2024; kinds assumed
const TREES = [-38, -16.7, 6.7, -22.8, -14, 6.6, -16.2, -10.4, 2.5, -38.5, -5.2, 6.2, -27.7, -3, 5.1, -50.7, -13.6, 4.9, -48.1, -21.4, 2.5, -16.1, -24.1, 1.4, 12.6, -27.1, 1.7, 17.8, -28.3, 1.6, 12.8, -10.3, 1.9, 23.6, -10.2, 1.4, -6.5, -10.9, 1.5, 35.1, -10.6, 4.7, -53, -6.1, 6.5, -36.3, 9, 5.8, -43.1, 19.7, 7, -30.8, 16.7, 6.7, -36.5, 31, 7, -25.3, 32, 6.1, 0.4, 33.7, 6.6, -13.5, 41.5, 6.2, -4.2, 41.2, 6.7, -35.1, 56, 6.4, -22.7, 55.7, 5.5, -31.6, 63.6, 6.2, 47.4, 14.1, 6.9, 52.7, -26.7, 4.5, 63.6, -32.2, 11.2, -58, 1.5, 5.3, -66.3, 1.4, 3.5, -70.4, 13.8, 2.2, -69, 20.6, 5.9, -67.8, 28.8, 6.6, -67.5, 39, 5.7, -67.2, 45.6, 4.5, -66.4, 54.3, 6.2, -66.1, 60.8, 5.3, -65.4, 68.3, 7.6, -78.9, 7.1, 3.7, -74.9, 21.2, 6.3, -72.3, 37.5, 5, 45.1, 49.5, 11.3, 50.9, 57.2, 12];
const box = ([a, b, c, d]) => [[a, b], [c, b], [c, d], [a, d]], TAU = Math.PI * 2;

export function sommerbad() {
  const K = paint(), wet = paint(), spray = paint(); for (const k of [K, wet, spray]) k.at(AT[0], 0, AT[1], TURN);
  const low = (x, z) => ground(...spot(x, z)), slab = (c, r, y0, y1, top) => K.slab(c, box(r), y0, y1, top), flat = (k, c, r, y) => k.top(c, ...box(r).map(([x, z]) => [x, y, z]));

  // paving around both pools, in pieces that leave the pools open; their sides are the walls of the pools
  for (const r of [[-24, -3.4, 0, 22.8], [0, -3.4, 29.9, 0], [29.9, -3.4, 35.3, 22.8], [0, 20.1, 29.9, 22.8], [11.7, 22.8, 35.3, 40], [11.7, 40, 32.2, 44.2], [11.7, 44.2, 15.4, 69.2], [27.9, 44.2, 32.2, 69.2], [11.7, 69.2, 32.2, 72.2]]) slab(STONE, r, Y - 1.8, Y, PAVING);
  for (const [a, b, c, d] of [SHALLOW, LANES]) for (const r of [[a - .5, b - .5, c + .5, b], [a - .5, d, c + .5, d + .5], [a - .5, b, a, d], [c, b, c + .5, d]]) flat(K, GRATE, r, Y + .03);
  // water: the flat end of the non-swimmers' pool lies in the west; the swimmers' pool is 25 m long, with five lanes
  for (let i = 0; i < 6; i++) flat(wet, [0x6fcfe0, 0x5cc6dc, 0x48bbd7, 0x35afd1, 0x24a3ca, 0x179ac4][i], [SHALLOW[2] * i / 6, 0, SHALLOW[2] * (i + 1) / 6, SHALLOW[3]], WATER);
  for (const [z0, z1, c] of [[44.2, 61, 0x1590c6], [61, 63.6, 0x0f82ba], [63.6, 69.2, 0x0a74ab]]) flat(wet, c, [LANES[0], z0, LANES[2], z1], WATER);
  for (let i = 1; i < 5; i++) for (let z = 44.4, k = 0; z < 69; z += 1.03, k++) K.bar(k % 6 < 3 ? RED : i % 2 ? WHITE : 0x3f74c8, [15.4 + i * 2.5, WATER + .03, z], [15.4 + i * 2.5, WATER + .03, z + .95], .12);
  for (let i = 0; i < 5; i++) { const x = 16.65 + i * 2.5; K.cyl(STEEL, .1, .6, x, Y, 69.85, .1, 8).box(0xa9aaa6, .62, .16, .6, x, Y + .58, 69.75, [.12, 0, 0]).box(0xa9aaa6, .5, .1, .4, x, Y + .28, 70.2); }
  const ladder = (x, z, u, v) => { for (const s of [-.28, .28]) { const a = x + v * s, b = z + u * s; K.bar(STEEL, [a - u * .5, Y, b - v * .5], [a - u * .3, Y + .9, b - v * .3], .06).bar(STEEL, [a - u * .3, Y + .9, b - v * .3], [a + u * .15, Y + .8, b + v * .15], .06).bar(STEEL, [a + u * .15, Y + .8, b + v * .15], [a + u * .15, Y - .3, b + v * .15], .06); } };
  for (const [x, z, u] of [[15.4, 47, 1], [15.4, 66.5, 1], [27.9, 47, -1], [27.9, 66.5, -1], [29.9, 2, -1], [29.9, 18, -1]]) ladder(x, z, u, 0);

  // round island with three water arches and a fountain, and the steel ring of the whirl
  K.cyl(0xc4c9ca, 2.5, .75, 13.05, WATER - .5, 9.65, 2.5, 36).cyl(0xb5a894, 2.3, .04, 13.05, WATER + .25, 9.65, 2.3, 36);
  const jet = (p, u, v, h, l, c = 0xeaf6f8) => { let a = p; for (let i = 1; i <= 12; i++) { const t = i / 12, b = [p[0] + u * l * t, p[1] + h * 4 * t * (1 - t) * .5 - (p[1] - WATER) * t * t, p[2] + v * l * t]; spray.bar(c, a, b, .045 + t * .05); a = b; } };
  for (const a of [.5, 2.6, 4.7]) { const u = Math.cos(a), v = Math.sin(a), q = (r, y) => [13.05 + u * r, WATER + y, 9.65 + v * r], P = [q(1.6, .2), q(1.6, 1.5), q(1.72, 1.8), q(1.98, 1.9), q(2.3, 1.75)]; for (let i = 0; i < 4; i++) K.bar(STEEL, P[i], P[i + 1], .13); jet(P[4], u, v, .5, 1.7); }
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; jet([13.05, WATER + .3, 9.65], Math.cos(a), Math.sin(a), 4.6, .9); }
  for (let i = 0; i < 24; i++) { const p = k => [24.4 + 1.5 * Math.cos(k / 24 * TAU), WATER + .42, 9.7 + 1.5 * Math.sin(k / 24 * TAU)]; K.bar(STEEL, p(i), p(i + 1), .1); if (i % 4 === 0) K.bar(STEEL, p(i), [p(i)[0], WATER - .2, p(i)[2]], .07); }

  // blue spiral slide on the northern edge
  { const cx = 18.9, cz = -1.5, n = 26, at = (i, r) => { const t = i / n, a = Math.PI * (2.35 - 1.85 * t) + Math.PI; return [cx + r * Math.cos(-a), Y + 2.5 - 2.35 * t, cz + r * Math.sin(-a) + (t > .8 ? (t - .8) * 9 : 0)]; }, up = (p, h) => [p[0], p[1] + h, p[2]];
    for (let i = 0; i < n; i++) { const a = at(i, .6), b = at(i, 1.45), c = at(i + 1, 1.45), d = at(i + 1, .6); K.quad(BLUE, a, b, c, d).quad(BLUE, a, d, up(d, .45), up(a, .45)).quad(BLUE, b, c, up(c, .5), up(b, .5)); }
    K.cyl(BLUE, .14, 3.2, cx, Y, cz, .14, 10); const t = at(0, 1.02), x = t[0], z = t[2] - .75; K.box(BLUE, 1.3, .1, 1.2, x, Y + 2.4, z); for (const a of [-.58, .58]) { for (const b of [-.55, .5]) K.bar(BLUE, [x + a, Y, z + b], [x + a, Y + 3.4, z + b], .08); for (const h of [2.9, 3.4]) K.bar(STEEL, [x + a, Y + h, z - .55], [x + a, Y + h, z + .5], .05); }
    for (const s of [-.4, .4]) K.bar(STEEL, [x + s, Y, z - 1.5], [x + s, Y + 2.5, z - .6], .07); for (let i = 1; i < 8; i++) K.bar(STEEL, [x - .4, Y + i * .31, z - 1.5 + i * .112], [x + .4, Y + i * .31, z - 1.5 + i * .112], .06); }

  // water playground: a blue floor with a tall flower, a frog, jets and a timber hut
  flat(K, SPLASH, [-21.5, -.4, -6.3, 20], Y + .03);
  { const P = [0, 1, 2, 3, 4, 5, 6, 7].map(i => [-14 + Math.sin(i * .8) * .28 + (i > 5 ? (i - 5) * .35 : 0), Y + [0, .8, 1.6, 2.4, 3.1, 3.7, 4.1, 4.2][i], 8.6]); for (let i = 0; i < 7; i++) K.bar(GREEN, P[i], P[i + 1], .2); K.geo(RED, new THREE.ConeGeometry(.55, .8, 10, 1, true), -12.85, Y + 3.95, 8.6, [.2, 0, .5]).geo(0xa9cf3f, new THREE.IcosahedronGeometry(.34, 1).scale(1.3, .5, 1), -14.5, Y + 3.3, 8.6); jet([-12.7, Y + 3.6, 8.6], 1, 0, .2, .8); }
  K.cyl(GREEN, .16, .8, -10.2, Y, 12.6, .13, 10).geo(GREEN, new THREE.SphereGeometry(.62, 14, 8).scale(1, .5, 1), -10.2, Y + .95, 12.6); for (const s of [-.25, .25]) K.geo(0xb9d84a, new THREE.SphereGeometry(.16, 8, 6), -10.2 + s, Y + 1.27, 12.8);
  K.cyl(RED, .06, 1.1, -17.8, Y, 4.2, .06, 8).geo(RED, new THREE.ConeGeometry(.2, .4, 8), -17.8, Y + 1.2, 4.2); for (const [x, z] of [[-18.6, 13], [-15.4, 15.6], [-11.4, 4]]) for (let i = 0; i < 5; i++) jet([x, Y + .05, z], Math.cos(i / 5 * TAU), Math.sin(i / 5 * TAU), 2.6, .55);
  for (const [x, z, u, v] of [[-21.3, -.2, .7, .7], [-21.4, 19.8, .7, -.7], [-6.5, -.2, -.7, .7]]) { K.cyl(STEEL, .06, 1, x, Y, z, .06, 8); jet([x, Y + 1, z], u, v, 2.4, 4.2); }
  K.box(0xa9825a, 2.4, 2, 2.7, -7.9, Y, 18.4).box(WHITE, 2.9, .14, 3.1, -7.9, Y + 2, 18.4); for (const [x, z, w, d] of [[-21.9, 9, .5, 3], [-14, -.9, 3, .5]]) K.box(BLUE, w, .45, d, x, Y, z);

  // raised terrace between the pools, with broad steps to sit on in the north, west and south
  { const L = [[13.4, 24, 29.6, 41.2, -7.24], [14.2, 24.8, 29.4, 40.3, -6.93], [15, 25.6, 29.2, 39.5, -6.62], [15.8, 26.4, 29, 38.7, -6.3]]; L.forEach(([a, b, c, d, y], i) => slab(STONE, [a, b, c, d], Y - .1, y, i === 3 ? 0x9f9b92 : 0xc6c0b2)); slab(STONE, [29, 27, 31.4, 38.7], Y - .1, -6.75, 0x6d5f49);
    for (let i = 0; i < 6; i++) K.geo(LEAF, new THREE.IcosahedronGeometry(.75, 1).scale(1, .8, 1), 30.2, -6.45, 28 + i * 1.95); for (let i = 0; i < 6; i++) K.box(STONE, 1.7, .16 * (i + 1) + .04, .4, 22, Y, 23.9 + i * .42);
    for (const [a, b] of [[[16, 38.4], [28.8, 38.4]], [[28.8, 27], [28.8, 38.4]]]) { for (const h of [.5, 1]) K.bar(FRAME, [a[0], -6.3 + h, a[1]], [b[0], -6.3 + h, b[1]], .05); const n = 7; for (let i = 0; i <= n; i++) { const x = a[0] + (b[0] - a[0]) * i / n, z = a[1] + (b[1] - a[1]) * i / n; K.bar(FRAME, [x, -6.3, z], [x, -5.3, z], .05); } } }

  // wooden deck with sunshades and tables, and the pond with stones, reeds, fish and turtles
  slab(WOOD, [37.4, .6, 49.4, 18], Y - 1, -7.15); for (let x = 38; x < 49.3; x += .6) K.bar(0x74675b, [x, -7.14, .7], [x, -7.14, 17.9], .035, .02);
  for (const [x, z, t] of [[41.9, 6.5, .1], [45.8, 6.3, .16], [41.7, 11.7, .12], [45, 12.3, .08]]) { K.cyl(0x8c8c88, .05, 2.4, x, -7.15, z, .05, 6).geo(0xf3e6e2, new THREE.ConeGeometry(2.05, .5, 4, 1, true), x, -4.7, z, [0, Math.PI / 4 + t, 0]).geo(RED, new THREE.ConeGeometry(.62, .16, 4, 1, true), x, -4.5, z, [0, Math.PI / 4 + t, 0]); }
  for (const [x, z] of [[41.9, 6.5], [45.8, 6.3], [41.7, 11.7], [45, 12.3], [39.4, 2.6], [43.6, 2.6], [47.4, 2.8], [39.2, 15.6], [43, 15.8]]) { K.box(0x5b5148, 1.3, .06, .8, x + .1, -6.42, z).box(FRAME, .1, .7, .1, x + .1, -7.13, z); for (const s of [-1, 1]) K.box(FRAME, .45, .06, .45, x + s * .4, -6.7, z + s * .75).box(FRAME, .45, .5, .05, x + s * .4, -6.7, z + s * .97); }
  for (let i = 0; i < 6; i++) K.box(0xe9e8e2, .7, .55, .7, 38.2 + i * 1.95, -7.15, 17.4).geo(LEAF, new THREE.IcosahedronGeometry(.4, 1), 38.2 + i * 1.95, -6.4, 17.4);
  for (const r of [[37, -5.5, 49.8, -5.05], [37, .05, 49.8, .5], [37, -5.05, 37.45, .05], [49.35, -5.05, 49.8, .05]]) slab(STONE, r, Y - 1.2, -7.05, 0xc9c1ae); flat(wet, 0x4f5a3e, [37.45, -5.05, 49.35, .05], -7.4);
  for (const [x, z, r] of [[43.4, -3.9, .5], [44.6, -4.2, .4], [45.2, -3.2, .6], [46.6, -4, .45], [47.4, -3, .55], [48.2, -3.8, .4], [46.2, -2.2, .5], [47.2, -1.5, .6], [45.4, -1.6, .35], [48.4, -1.9, .45], [44.4, -2.6, .3]]) K.geo(0xa89c89, new THREE.IcosahedronGeometry(r, 1).scale(1.2, .6, 1), x, -7.35, z); K.bar(0x6d5a45, [43.2, -7.2, -1.2], [46.4, -7.05, -2.9], .28);
  for (let i = 0; i < 26; i++) { const x = 44 + (i * 7 % 13) * .1, z = -1.6 + (i * 5 % 11) * .11; K.bar(0x6d8a3c, [x, -7.4, z], [x + ((i % 5) - 2) * .06, -6.7 - (i % 4) * .08, z], .04); }

  // lifeguards' tower with the glazed upper room, and the light huts of kiosk and play corner around it
  { const T = [35.9, 30.7, 40.1, 35.4], P = box(T); K.walls(P, Y, -2.75, i => ({ c: WHITE, rows: i === 3 ? [{ y: .1, h: 2, w: .9, n: 1, door: 0x77858c }] : [] }), -.6); for (const [u, n, x, z, l] of [[[1, 0], [0, -1], 38, 30.7, 4.2], [[1, 0], [0, 1], 38, 35.4, 4.2], [[0, 1], [-1, 0], 35.9, 33.05, 4.7], [[0, 1], [1, 0], 40.1, 33.05, 4.7]]) for (let i = 0; i < 3; i++) { const s = (i - 1) * l / 3.15; K.window([x + u[0] * s, -4.55, z + u[1] * s], u, n, l / 3.7, 1.45, { trim: FRAME, edge: .06, cross: false }); }
    slab(WHITE, [35.2, 30, 40.8, 36.1], -2.75, -2.45, ROOF); }
  slab(0xe8eaea, [36.4, 20, 41.1, 22.9], Y - .8, -5.4, 0xd5d8d8); slab(SKY, [36.5, 24.4, 41, 28.6], Y - .8, Y + .02, 0xbfae95); slab(0xe8eaea, [46, 30.9, 49.1, 35.6], Y - .8, -5.65, 0xd5d8d8); K.window([38.6, -6.6, 22.9], [1, 0], [0, 1], 3, 1, { trim: SKY, cross: false });
  for (const [x, z] of [[43.8, 25.4], [43.6, 27.3]]) for (let i = 0; i < 5; i++) K.box(i % 2 ? WHITE : 0x4f8fd0, 2.2, .08, .26, x, Y + .35, z - .55 + i * .27); K.cyl(0x8c8c88, .04, 2.3, 43.6, Y, 22.8, .04, 6).geo(RED, new THREE.ConeGeometry(1.1, .5, 8, 1, true), 43.6, Y + 2.3, 22.8);
  slab(STONE, [32.9, 41.6, 43.6, 46], Y - .8, Y - .03, 0xa9a59b); slab(STONE, [42.4, 30.6, 43.2, 41.4], Y - .6, Y + .45);

  // light blue climbing frame
  { const y = -4.55, c = 0x8fc8e6, x0 = 39.9, x1 = 44.3; for (const x of [x0, 42.1, x1]) K.bar(c, [x, y, 53], [x, y, 65], .13); for (let z = 53; z < 65.1; z += .8) K.bar(c, [x0, y, z], [x1, y, z], .07); for (const z of [53, 57, 61, 65]) for (const x of [x0, x1]) for (const s of [-.8, .8]) K.bar(c, [x, y, z], [x, low(x, z + s) - .1, z + s], .12); }

  // the long hall with a grey hipped roof, and the entrance building: three hipped pavilions, two low links and the canopy at the gate
  { const s = { c: WHITE, foot: [0x9b9a94, .35], rows: [{ y: 1.7, h: .9, w: 1.3, bay: 3.2, trim: FRAME, cross: false }] }, door = { ...s, rows: [{ y: .1, h: 2.1, w: 1.1, bay: 3.6, door: 0x6e7f88, trim: FRAME }] }; K.walls(box([37, -34.3, 46.3, -14.4]), -7.4, -3.75, i => i === 1 ? door : s, -.9).hip(ROOF, 9.3, 19.9, 1.35, 41.65, -3.75, -24.35, .7);
    const c = { c: 0xefece2, foot: [0x9b9a94, .3], rows: [{ y: 1, h: 1.2, w: 1.2, bay: 2.5, trim: FRAME, cross: false }] }, gate = { ...c, rows: [{ y: .9, h: 1.3, w: 1.8, bay: 2.7, trim: FRAME }] };
    for (const [a, b, e, d, h] of [[56.3, -12.2, 67.8, -2, 1.1], [56.7, 6.2, 65.9, 12.6, .7], [57.5, -26.8, 66.8, -20.6, .7]]) K.walls(box([a + .55, b + .55, e - .55, d - .55]), -7.65, -4.6, i => i === 3 ? gate : c, -2.2).hip(ROOF, e - a - 1.1, d - b - 1.1, h, (a + e) / 2, -4.6, (b + d) / 2, .55);
    for (const [a, b, e, d] of [[60, -21.2, 63.9, -11.6], [59.7, -2.6, 63.3, 6.8]]) K.walls(box([a, b, e, d]), -7.65, -5.1, c, -2.2).gable(ROOF, e - a, d - b, .3, (a + e) / 2, -5.1, (b + d) / 2, { turned: true, over: .3, thick: .12 });
    slab(ROOF, [53.9, -11.2, 56.9, -3.6], -4.95, -4.75); for (const z of [-10.8, -4]) K.cyl(FRAME, .07, 2.7, 54.3, -7.65, z, .07, 8); K.text(0x2f6fa8, 'SOMMERBAD', [53.85, -4.72, -10.6], [0, 1], .75); }

  // sand court with its net
  { const z = 67, y = low(-45, z); for (const x of [-50.3, -39.4]) K.cyl(STEEL, .07, 2.6, x, low(x, z), z, .07, 8); for (const h of [1.5, 1.85, 2.2, 2.4]) K.bar(WHITE, [-50.3, y + h, z], [-39.4, y + h, z], .035); for (let x = -50; x < -39.4; x += .7) K.bar(WHITE, [x, y + 1.5, z], [x, y + 2.4, z], .025); }

  // hedges, benches and lamps
  const hedge = (a, b, w, h) => { const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2)); for (let i = 0; i < n; i++) { const p = t => [a[0] + (b[0] - a[0]) * t / n, a[1] + (b[1] - a[1]) * t / n], q = p(i), r = p(i + 1), y0 = low(...q) - .2, y1 = low(...r) - .2, t = h + (i % 3) * .07; K.bar([0x4a6a32, 0x52723a, 0x4e6e36][i % 3], [q[0], y0 + t / 2, q[1]], [r[0], y1 + t / 2, r[1]], w, t); } };
  for (const [a, b, w, h] of [[[-26, -5.9], [-5, -5.2], 1.3, 1.1], [[-2.6, -5.2], [33.6, -5.2], 1.3, 1.1], [[-25.8, -2], [-25.8, 4.6], 2, 1.7], [[-25.9, 6.2], [-25.9, 13], 2, 1.7], [[-25.9, 14.4], [-25.9, 19.6], 2, 1.7], [[-23.6, 24.6], [-5.6, 24.6], 2, 1.5], [[-2.8, 24.6], [7.4, 24.6], 1.7, 1.5], [[8.6, 29], [8.6, 44], 1.8, 1.8], [[8.6, 45], [8.2, 62], 1.6, 1.8], [[7.8, 63], [6.6, 79], 1.8, 1.8]]) hedge(a, b, w, h);
  for (const [x, z, t] of [[3, -2.8, 0], [9, -2.8, 0], [24.5, -2.8, 0], [28.6, -2.8, 0], [-23.5, 4, 90], [12.2, 48, 90], [12.2, 50.6, 90], [12.2, 62, 90]]) { const u = t ? 0 : 1, v = t ? 1 : 0; for (const o of [0, .18, .36]) K.box(0x5d4a3b, u * 2.4 + v * .14, .05, v * 2.4 + u * .14, x + v * o, Y + .45, z + u * o); K.box(0x5d4a3b, u * 2.4 + v * .05, .3, v * 2.4 + u * .05, x - v * .1, Y + .6, z - u * .1); for (const s of [-1, 1]) K.box(FRAME, u * .06 + v * .5, .45, v * .06 + u * .5, x + u * s + v * .18, Y, z + v * s + u * .18); }
  for (const [x, z] of [[-3.2, 22.3], [12.1, 43], [12.1, 71.6], [31.8, 71.6], [34.8, 21]]) K.cyl(0x9aa1a4, .07, 6.4, x, Y, z, .05, 8).box(0xdfe2e2, .7, .12, .3, x, Y + 6.4, z);

  // guests, all invented: some swim, some stand at the edge, some lie on towels
  const SKIN = [0xd9a985, 0xe6bd9c, 0xa87450, 0xc99572], WEAR = [0xd23a35, 0x2f62b8, 0xe0a62c, 0x2f9a6c, 0x7a4aa0, 0x26303a], head = (x, y, z, i) => K.geo([0x4a3527, 0x8a6338, 0x2b2523, 0xc79f5a][i % 4], new THREE.SphereGeometry(.13, 8, 6), x, y + .05, z).geo(SKIN[i % 4], new THREE.SphereGeometry(.12, 8, 6), x + .03, y, z + .03);
  [[4, 6], [6.5, 13.5], [9, 16], [16.5, 14.6], [18.8, 5.6], [21, 16.4], [24.4, 9.7], [24.9, 9.2], [27, 13], [19.9, 2.2], [16.6, 50], [19.1, 57], [21.7, 47.5], [24.2, 60.5], [26.7, 53]].forEach(([x, z], i) => { head(x, WATER + .16, z, i); K.geo(SKIN[i % 4], new THREE.SphereGeometry(.2, 8, 6).scale(1.3, .5, 1), x, WATER, z + .16); });
  [[-3.4, 6], [-3, 7], [31.4, 9], [22.4, -2.4], [30.4, 58], [13.6, 56], [-12.6, 13.6], [-16.4, 7], [33, 30], [51.4, -2], [51.8, 8.6]].forEach(([x, z], i) => { const y = x < 35 ? Y : low(x, z) + .12; for (const s of [-.08, .08]) K.bar(SKIN[i % 4], [x + s, y, z], [x + s, y + .8, z], .12); K.box(WEAR[i % 6], .34, .3, .22, x, y + .72, z).box(SKIN[i % 4], .34, .42, .2, x, y + 1, z); head(x, y + 1.6, z, i); });
  for (let i = 0; i < 26; i++) { const x = -20 + (i * 37 % 53) * .48, z = 29 + (i * 23 % 47) * .92, y = Math.max(...[-1, 0, 1].flatMap(d => [low(x + d, z), low(x, z + d)])) + .2, a = i * 1.7, u = [Math.cos(a), Math.sin(a)], q = (l, s) => [x + u[0] * l - u[1] * s, y, z + u[1] * l + u[0] * s]; if (x > 6) continue; K.top(WEAR[i % 5], q(-1, -.45), q(1, -.45), q(1, .45), q(-1, .45)); if (i % 3) { const p = l => { const t = q(l, 0); t[1] += .12; return t; }; K.bar(SKIN[i % 4], p(-.8), p(.1), .26, .14).bar(WEAR[(i + 2) % 6], p(-.05), p(.25), .32, .17).bar(SKIN[i % 4], p(.25), p(.6), .34, .17); const t = p(.78); head(t[0], t[1], t[2], i); } }

  const g = K.done(), over = n => ({ polygonOffset: true, polygonOffsetFactor: -n, polygonOffsetUnits: -n });
  const w = wet.done(), pool = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: .12 }), s = spray.done(), mist = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .3, transparent: true, opacity: .55, depthWrite: false });
  for (const [o, m] of [...w.children.map(o => [o, pool]), ...s.children.map(o => [o, mist])]) { o.material = m; o.castShadow = false; g.add(o); }
  // on the land: lawn, brick paths and sand
  const lay = (P, c, up, n) => g.add(sheet(P.map(p => spot(...p)), std(c, over(n)), up, 3));
  lay([[-82, -10], [-52, -13], [-46, -34], [-30, -39], [2, -38], [36, -36], [50, -14], [54, -14], [54, 31], [47, 70], [35, 79], [8, 84], [-74, 87]], 0x7f9a50, .1, 1);
  lay([[-31.3, -9.4], [-26.3, -9.3], [36, -8.2], [36, -13.6], [47, -13.6], [47, -30], [54, -30], [54, 31], [49.9, 31], [49.9, -5.6], [33.6, -5.8], [-26.1, -6.8], [-31.4, -1], [-39.2, -8.4], [-32, -15], [-28, -11]], BRICK, .13, 3);
  lay([[37.2, 18], [50, 18], [50, 41.4], [37.2, 41.4]], BRICK, .13, 3); for (const r of [[-4.7, -7, -3, -3.2], [-5.2, 22.6, -3.2, 28.6]]) lay(box(r), PAVING, .14, 4);
  lay([[-50.2, 58.4], [-40.6, 58], [-39.6, 75.3], [-48.9, 75.9]], 0xdcc795, .14, 4);
  g.add(forest(Array.from({ length: TREES.length / 3 }, (_, i) => { const [x, z, h] = TREES.slice(i * 3, i * 3 + 3); return [...spot(x, z), h, i % 4 ? 'beech' : 'birch', Math.min(8, h * .62)]; }), ground));
  return g;
}
