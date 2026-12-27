// The fire station of Thale on Karl-Marx-Straße: two vehicle halls side by side, a lower wing to the left and annexes towards the yard.
// Outline, heights and roof planes: state survey LoD2, checked against the surface model of 13 August 2024. The front (gates, windows,
// sign, tiles) is read by eye from a published photo, skylights and paving from the aerial photo of 29 May 2026. The sides, the back, the
// yard shed's doors, the open gate and the look of the two vehicles are assumed; a turntable ladder stood in this spot on the aerial photo of 2024.
import * as THREE from './vendor/three.js';
import { ground, sheet, std } from './terrain.js';
import { paint, GLASS } from './sights-kit.js';

const CREAM = 0xeadfb4, PALE = 0xf0e8cc, TILE = 0x96441f, OLD = 0x8a4636, FELT = 0x7b7f82, LIGHT = 0xd8cdbd, CAP = 0x8d9297, GATE = 0x8e1626, RED = 0xb0191f, FRAME = 0x3d4246, WHITE = 0xf3f1ea, DARK = 0x24282b;
// Its own frame: x along the front from the left end of the tiled roofs, z out into the forecourt, heights above the forecourt
const AT = [963.94, -272.1], TURN = 39.36, C = Math.cos(TURN / 180 * Math.PI), S = Math.sin(TURN / 180 * Math.PI), spot = (x, z) => [AT[0] + x * C + z * S, AT[1] - x * S + z * C];

// a vehicle with its front towards +z of the frame it is drawn in
const wheels = (K, w, at, r = .5) => { for (const z of at) for (const s of [-1, 1]) K.geo(0x1f2022, new THREE.CylinderGeometry(r, r, .34, 14), s * (w / 2 - .16), r, z, [0, 0, Math.PI / 2]).geo(0xb9bdc0, new THREE.CylinderGeometry(r * .5, r * .5, .36, 10), s * (w / 2 - .15), r, z, [0, 0, Math.PI / 2]); };
const cab = (K, w, z, l, h) => { // z: its front
  K.box(RED, w, h - .55, l, 0, .55, z - l / 2).box(WHITE, w + .02, .2, l + .02, 0, 1.15, z - l / 2).box(DARK, w - .1, .3, .12, 0, .5, z + .02).box(0x2f63d8, w * .72, .2, .3, 0, h, z - .5);
  K.window([0, h - 1.35, z], [1, 0], [0, 1], w - .35, 1, { trim: null, deep: 0 }); for (const s of [-1, 1]) { K.window([s * w / 2, h - 1.3, z - l / 2], [0, 1], [s, 0], l - .5, .85, { trim: null, deep: 0 }); K.box(0xf6efcf, .4, .18, .06, s * (w / 2 - .35), .85, z + .03).box(DARK, .1, .5, .22, s * (w / 2 + .16), h - 1.2, z - .1); }
};
function engine(K) { // rescue and pumping vehicle, 8.4 m
  const w = 2.5; K.box(DARK, 2.1, .4, 8, 0, .45, -.1); wheels(K, w, [2.6, -2.1]); cab(K, w, 4.2, 3.1, 3); K.box(RED, w, 2.35, 5.2, 0, .75, -1.6).box(WHITE, w + .02, .2, 5.22, 0, 1.15, -1.6);
  for (const s of [-1, 1]) for (const z of [-3.25, -1.6, .05]) K.box(0xb4babd, .06, 1.45, 1.4, s * w / 2, 1.4, z); K.box(0xb4babd, 1.9, 1.7, .06, 0, 1.15, -4.2); for (const s of [-.28, .28]) K.box(0xcdd2d5, .08, .1, 4.6, s - .5, 3.16, -1.7); for (let i = 0; i < 12; i++) K.box(0xcdd2d5, .56, .06, .06, -.5, 3.18, -3.8 + i * .39);
}
function ladder(K) { // turntable ladder, 10 m
  const w = 2.5; K.box(DARK, 2.1, .4, 8.8, 0, .5, -.6); wheels(K, w, [2.6, -2.4]); cab(K, w, 4.1, 2.3, 2.75); K.box(RED, w, .75, 6.6, 0, .75, -1.6).box(WHITE, w + .02, .16, 6.62, 0, 1.12, -1.6).box(0xb4babd, w - .1, .06, 6.5, 0, 1.5, -1.6);
  for (const s of [-1, 1]) for (const z of [-3.9, 1.1]) K.box(0xd9a420, .3, .35, .3, s * (w / 2 - .1), .5, z); K.cyl(0x8f1c20, .95, .45, 0, 1.55, -2.9, .95, 18).box(RED, 1.5, 1, 1.7, 0, 2, -3.1).box(DARK, .6, .9, .8, 1, 2, -2.8);
  for (const [o, h] of [[.52, 0], [.42, .18], [.32, .34]]) for (const s of [-1, 1]) K.bar(0xe4e7e8, [s * o, 2.75 + h, -4.3], [s * o, 3.05 + h, 4.9 - h], .07).bar(0xe4e7e8, [s * o, 3.05 + h, -4.3], [s * o, 3.3 + h, 4.9 - h], .06); for (let i = 0; i < 22; i++) K.box(0xe4e7e8, 1, .05, .05, 0, 2.78 + i * .0143, -4.1 + i * .43);
  K.box(0xe4e7e8, 1.9, .1, .9, 0, 1.75, 5.35); for (const y of [2.2, 2.75]) K.box(RED, 1.9, .06, .06, 0, y, 5.8).box(RED, .06, .06, .9, -.95, y, 5.35).box(RED, .06, .06, .9, .95, y, 5.35); for (const x of [-.95, .95]) for (const z of [4.92, 5.8]) K.box(0xe4e7e8, .06, 1, .06, x, 1.8, z); K.bar(0xe4e7e8, [0, 1.85, 4.95], [0, 3, 4.75], .12);
}

export function feuerwehr() {
  const K = paint(), y = ground(...spot(16, 2)), stand = (x, z, turn = 0) => { const p = spot(x, z); return K.at(p[0], ground(...p), p[1], TURN + turn); }, home = () => K.at(AT[0], y, AT[1], TURN); home();
  const L = 18.02, R = 32, eave = 6.2, ridge = 10.3, low = -2.5; // L: where the two halls meet, R: right end
  const face = (c, x0, x1, y0, y1, z = 0) => K.quad(c, [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]), side = (c, x, ...P) => K.poly(c, P.map(([z, h]) => [x, h, z]));
  const win = (x, h0, w, h, z = 0, n = 1, o) => K.window([x, h0, z], [n, 0], [0, n], w, h, { trim: FRAME, edge: .07, ...o }), flank = (x, h0, z, w, h, n, o) => K.window([x, h0, z], [0, -n], [n, 0], w, h, { trim: WHITE, edge: .08, ...o });

  // left hall, the older one: cream plaster, a row of small windows above four roller gates, a brick cornice, and a flat roof behind the tiles
  face(CREAM, 0, L, low, eave); K.box(0x9c4a36, L - .3, .16, .16, L / 2, 5.72, .06); for (let i = 0; i < 60; i++) K.box(0x9c4a36, .15, .22, .14, .3 + i * .296, 5.5, .05);
  for (const x of [2, 5.1, 8.4, 11.4, 14.1, 16.8]) win(x, 4.4, 1.05, 1.05, 0, 1, { sill: 0xb9b2a0 });
  for (const [a, b] of [[.15, 3.45], [3.6, 6.7], [7.8, 11.2], [12.9, 16.7]]) { const m = (a + b) / 2, w = b - a; K.box(RED, w, 3.95, .1, m, 0, .02).box(RED, w + .06, .38, .42, m, 3.62, .2); for (let i = 0; i < 17; i++) K.box(i % 2 ? GATE : 0x7b1220, w - .3, .2, .08, m, .04 + i * .21, .06); }
  K.box(0x33363a, .95, .7, .06, 12.05, 2.75, .04); // the plate between the gates, its emblem left out
  K.roof(TILE, [[-.05, eave - .1, .3], [L, eave - .1, .3], [L, ridge, -2.5], [-.05, ridge, -2.5]], 0x7d3f2a).box(CAP, L, .14, .16, L / 2, eave - .16, .38); K.bar(CAP, [.1, eave - .1, .32], [.1, 0, .12], .1);
  const back = [[0, -15.6], [9.85, -15.75], [9.85, -14.4], [L, -14.6]]; K.roof(FELT, [[0, ridge, -2.5], [L, ridge, -2.5], [L, 9.35, -14.6], [9.85, 9.35, -14.4], [9.85, 9.35, -15.75], [0, 9.35, -15.6]], 0x5e6265, .1);
  K.roof(OLD, [[0, 9.35, -15.6], [9.85, 9.35, -15.75], [9.35, 3.6, -18.4], [0, 3.6, -18.4]], 0x5d3226, .12).roof(OLD, [[9.85, 9.35, -14.4], [L, 9.35, -14.6], [L, 3.6, -17], [10.3, 3.6, -16.8]], 0x5d3226, .12).roof(OLD, [[9.85, 9.35, -15.75], [9.85, 9.35, -14.4], [10.3, 3.6, -16.8], [9.35, 3.6, -18.4]], 0x5d3226, .12);
  face(CREAM, 0, 9.4, low, 3.7, -18.3); face(CREAM, 10.2, L, low, 3.7, -16.75); K.quad(CREAM, [9.4, low, -18.3], [10.2, low, -16.75], [10.2, 3.7, -16.75], [9.4, 3.7, -18.3]);
  for (const x of [5.6, 8]) win(x, 1.1, 1.1, 1.3, -18.3, -1, { trim: WHITE }); for (const x of [12.4, 14.6]) win(x, 1.1, 1.1, 1.3, -16.75, -1, { trim: WHITE }); win(16.8, .1, 1, 2.1, -16.75, -1, { door: 0x7b2a2a, trim: WHITE });
  for (const [x, z, d] of [[2.6, -16.95, 0], [5, -16.95, 0], [12.4, -15.7, 0], [15.4, -15.7, 0]]) K.box(FRAME, .85, 1.1, .5, x, 6.2 + d, z);
  // walls between the roofs, with metal caps; the left one shows above the lower wing
  const cap = (x, P, up = .35) => { for (const s of [-.16, .16]) side(CREAM, x + s, ...P.map(([z, h]) => [z, h + up]), [P.at(-1)[0], low], [P[0][0], low]); P.slice(1).forEach((q, i) => { const p = P[i]; K.bar(CAP, [x, p[1] + up, p[0]], [x, q[1] + up, q[0]], .44, .1); }); K.quad(CREAM, [x - .16, low, P[0][0]], [x + .16, low, P[0][0]], [x + .16, P[0][1] + up, P[0][0]], [x - .16, P[0][1] + up, P[0][0]]); };
  cap(0, [[.12, eave], [-2.5, ridge], [-15.6, 9.35], [-18.3, 3.7]]); cap(L, [[.12, eave], [-2.5, ridge], [-14.6, 9.35], [-16.75, 7.75]]);
  for (const [a, b] of [[3.6, 0], [2.9, .9], [3.6, 1.7]]) K.cyl(0xb7bcbf, .035, 4.2 - b, a, ridge - .3, -3.4 - b, .025, 6); K.bar(0xb7bcbf, [2.9, 13, -4.3], [3.6, 13, -3.4], .05); // aerials

  // right hall: two wide sectional gates, a red door and the sign. The left gate stands open with an engine in it
  const g0 = 20.9, g1 = 25.7, h0 = 26.4, h1 = 31.2, top = 4.35, deep = -9.5; face(PALE, L, g0, low, eave); face(PALE, g1, R, low, eave); face(PALE, g0, g1, top, eave); face(PALE, g0, g1, low, .02);
  K.poly(0x8d8b86, [[g0, .03, 0], [g1, .03, 0], [g1, .03, deep], [g0, .03, deep]]).poly(0x9a968c, [[g0, top, 0], [g1, top, 0], [g1, top, deep], [g0, top, deep]]); face(0xb8b3a4, g0, g1, 0, top, deep); side(0xc6c1b1, g0, [0, 0], [deep, 0], [deep, top], [0, top]); side(0xc6c1b1, g1, [0, 0], [deep, 0], [deep, top], [0, top]);
  for (const [a, b] of [[g0, g1], [h0, h1]]) K.box(FRAME, .12, top, .1, a, 0, .03).box(FRAME, .12, top, .1, b, 0, .03).box(FRAME, b - a + .12, .12, .1, (a + b) / 2, top, .03); K.box(RED, g1 - g0, .55, .08, (g0 + g1) / 2, top - .55, -.12); // its last panel hangs below the lintel
  { const m = (h0 + h1) / 2, w = h1 - h0; K.box(RED, w, top, .06, m, 0, .02); for (let i = 1; i < 8; i++) K.box(0x96191f, w, .035, .03, m, i * .545, .06); for (let i = 0; i < 5; i++) for (const h of [1.72, 2.27]) win(h0 + w * (i + .5) / 5, h, w / 5 - .16, .42, .05, 1, { trim: 0xd9d4cb, cross: false, edge: .03, deep: .02 }); }
  win(19.5, .05, 1, 2.2, 0, 1, { door: RED, trim: 0x96191f }); win(19.5, 1.15, .62, .85, .11, 1, { trim: null }); K.box(RED, .28, .6, .16, 20.45, .75, .1);
  K.box(0x9a1f24, 3.9, .52, .1, 26.1, 5.05, .06).text(WHITE, 'Freiwillige Feuerwehr Thale', [24.24, 5.21, .13], [1, 0], .2).box(0x55595c, .3, .16, .3, 26.05, 4.72, .16);
  K.roof(TILE, [[L, eave - .1, .3], [R + .15, eave - .1, .3], [R + .15, ridge, -2.5], [L, ridge, -2.5]], 0x7d3f2a).box(0x5f6468, R - L, .14, .16, (L + R) / 2, eave - .16, .38).bar(CAP, [L + .3, eave - .1, .32], [L + .3, 0, .12], .1).roof(FELT, [[L, ridge, -2.5], [R, ridge, -2.5], [R, 7.65, -16.8], [L, 7.65, -16.8]], 0x5e6265, .1);
  const slope = 4.1 / 2.8; for (const x of [21.6, 24.2, 26.8, 29.3]) for (const s of [-.42, .42]) { const q = (a, z, o) => [x + s + a, eave - .1 + (.3 - z) * slope + .22 + o, z]; K.quad(FRAME, q(-.4, -.78, .05), q(.4, -.78, .05), q(.4, -1.62, .05), q(-.4, -1.62, .05)).quad(GLASS, q(-.31, -.86, .08), q(.31, -.86, .08), q(.31, -1.54, .08), q(-.31, -1.54, .08)); } // four pairs of skylights
  side(PALE, R, [0, low], [0, eave], [-2.5, ridge], [-16.8, 7.65], [-16.8, low]); face(PALE, L, R, low, 7.65, -16.8); for (const z of [-5, -9, -13]) flank(R, 1.5, z, 1.2, 1.2, 1);
  for (const [x, z, w, d, h] of [[20.3, -10.2, 1.2, 1.5, .8], [20.5, -4.6, .8, .7, .5], [30.3, -4.4, .8, .7, .5], [16.6, -11.4, 1, 1, .6]]) K.box(0xd9dcdd, w, h, d, x, ridge - .2 - (z + 2.5) * -(x > L ? .185 : .078), z); // roof lights and vents

  // lower wing on the left with a roof falling away from the halls, a timber-roofed strip beside it and the small annex behind
  const a = -9.5, H = 6.95, h = 5.5; K.poly(CREAM, [[a, low, 0], [0, low, 0], [0, H, 0], [a, h + .9, 0]]); side(CREAM, a, [0, low], [0, h + .9], [-18.7, h], [-18.7, low]); K.poly(CREAM, [[a, low, -18.7], [0, low, -18.7], [0, H, -18.7], [a, h, -18.7]]); K.roof(0x7f868b, [[a - .1, h, -.25], [-.1, H, -.25], [-.1, H, -18.8], [a - .1, h, -18.8]], CAP, .1); K.bar(CAP, [a, h + .95, .02], [-.1, H + .1, .02], .3, .14);
  for (const x of [-1.6, -4.2, -6.9]) win(x, 4.05, 1.05, 1.15, 0, 1, { sill: 0xb9b2a0 }); win(-1.7, .05, 1.3, 2.2, 0, 1, { door: 0xc98a78, trim: 0xb9745f }); win(-4.4, .05, 2.1, 2.7, 0, 1, { door: 0xc98a78, trim: 0xb9745f }); win(-7.3, 1.2, 1.05, 1.2, 0, 1, { sill: 0xb9b2a0 });
  for (const z of [-9.5, -12.5, -15.5]) for (const q of [1.2, 3.8]) flank(a, q, z, 1.1, 1.3, -1); for (const x of [-7.6, -2]) win(x, 3.8, 1.1, 1.3, -18.7, -1, { trim: WHITE });
  K.slab(CREAM, [[-13, -.2], [a, -.2], [a, -7.2], [-13, -7.2]], low, 2.7, 0x6d6a66).slab(CREAM, [[a, -18.7], [-4, -18.7], [-4, -24.7], [a, -24.7]], low, 2.8, LIGHT).slab(0xc9c2b2, [[-2.4, -18.7], [3.5, -18.4], [3.5, -24.2], [-2.4, -24.2]], low, 2.6, 0xa8a49a); win(-6.7, .1, 2.2, 2.1, -24.7, -1, { door: 0x7d8488, trim: WHITE }); win(.6, .1, 2.6, 2.1, -24.2, -1, { door: 0x7d8488, trim: WHITE });
  // annex behind the right hall
  K.slab(PALE, [[L, -16.8], [R - .4, -16.8], [R - .4, -25.6], [L, -25.6]], low, 5.35, LIGHT); K.box(CAP, .3, .2, 8.8, L + .1, 5.35, -21.2).box(CAP, .2, .2, 8.8, R - .45, 5.35, -21.2); for (const z of [-18.6, -21.2, -23.8]) for (const q of [1, 3.4]) if (q > 1 || z < -20) flank(L, q, z, 1.2, 1.3, -1); flank(L, .05, -18.6, 1.1, 2.1, -1, { door: 0x7b2a2a }); for (const x of [21.5, 25, 28.5]) for (const q of [1, 3.4]) win(x, q, 1.2, 1.3, -25.6, -1, { trim: WHITE });

  // yard shed: long and low under a red roof, with a grey part at its end
  { const P = [[929.6, -304.4], [949.4, -308.8], [947.8, -315.8], [928.1, -311.4]], Q = [[949.4, -308.8], [954.3, -309.9], [952.7, -316.9], [947.8, -315.8]], g = Math.min(...[...P, ...Q].map(p => ground(...p))), b = ground(939, -304); K.at(0, 0, 0).slab(0xcbbfa8, P, g - .5, b + 2.85, 0x8f4a45).slab(0xcbbfa8, Q, g - .5, b + 2.55, 0x8a8d90); const l = Math.hypot(19.8, 4.4), u = [19.8 / l, -4.4 / l], n = [-u[1], u[0]]; for (let i = 0; i < 6; i++) { const t = (i + .5) * l / 6; K.window([929.6 + u[0] * t, b + .05, -304.4 + u[1] * t], u, n, 2.7, 2.2, { door: 0x7a4a3a, trim: 0xb5aa94 }); } }

  // low wall towards the street, with the drive between its two parts; its height is assumed
  K.at(); for (const [a, b] of [[[967.6, -254.7], [982.8, -260.3]], [[991.2, -263.4], [1001.6, -267.2]]]) { const n = 3, p = i => [a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]; for (let i = 0; i < n; i++) { const q = p(i), r = p(i + 1), h = Math.max(ground(...q), ground(...r)); K.bar(0xb7afa0, [q[0], h - .2, q[1]], [r[0], h - .2, r[1]], .25, 2.1).bar(0x8d887d, [q[0], h + .9, q[1]], [r[0], h + .9, r[1]], .34, .1); } }

  // an engine looking out of the open gate, the turntable ladder in front
  { const p = spot(23.3, -3.1); K.at(p[0], y + .03, p[1], TURN); } engine(K); stand(20.2, 8.6, -14); ladder(K);
  const g = K.at().done(), flat = (c, P, up) => g.add(sheet(P, std(c, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), up, 3)); // forecourt down to the street and yard, from the aerial photo
  flat(0x9b9893, [[958, -267.2], [963.94, -272.1], [988.7, -292.4], [990.2, -291], [1001.6, -267], [991.2, -263.4], [994.6, -254.8], [983.6, -251], [982.6, -260.2], [968.4, -254.7]], .1);
  flat(0xa8a297, [[930.4, -303.6], [954.8, -309.2], [957.6, -323], [978.6, -326.6], [981, -314], [990, -300.6], [988.7, -292.4], [972.4, -312.2], [962, -303.6], [967.5, -296.6], [958, -291], [945, -289], [938, -286]], .08);
  return g;
}
