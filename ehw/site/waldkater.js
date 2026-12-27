// The youth hostel in the old Großer Waldkater and the Kleiner Waldkater, at the entrance of the Bode gorge. Outlines, eaves and ridges:
// state survey LoD2 and the surface model of 13 August 2024; the shape of the hostel's roof, with its gables, after the aerial photo of
// 29 May 2026. Fronts, colours and yard of the hostel are read by eye from published photos, its back is assumed. Of the Kleiner Waldkater
// a photo shows only the pale metal roof and the dark timber gable from afar: its windows, balcony and lower walls are assumed.
import * as THREE from './vendor/three.js';
import { SURVEY } from './sights-data.js';
import { HOUSES, ROAD } from './waldkater-data.js';
import { ground, sheet, bands, std } from './terrain.js';
import { paint, faces, GLASS } from './sights-kit.js';

Object.assign(SURVEY, HOUSES);
const CREAM = 0xe9dcb8, BRICK = 0xe6d3a4, EDGE = 0xc4a76f, SLATE = 0x4a4b50, TILE = 0x8a4433, WHITE = 0xf4f2ec, BLUE = 0x6b8fa0, GREY = 0x9a9b98, WOOD = 0x6d5138, FRAME = 0xf2f1ec;
// The hostel's own frame: x along the front from its left corner, seen from the river, z out towards the river
const AT = [-664, 623.4], TURN = 203.6, C = Math.cos(TURN / 180 * Math.PI), S = Math.sin(TURN / 180 * Math.PI), spot = (x, z) => [AT[0] + x * C + z * S, AT[1] - x * S + z * C], FOOT = 14.4;

export function hostel() {
  const K = paint(), home = () => K.at(AT[0], FOOT, AT[1], TURN), low = (x, z) => ground(...spot(x, z)) - FOOT; home();
  const front = (x, y, w, h, o) => K.window([x, y, o?.z ?? 0], [1, 0], [0, 1], w, h, { trim: FRAME, edge: .06, deep: .05, ...o }), back = (x, y, z, w, h) => K.window([x, y, z], [-1, 0], [0, -1], w, h, { trim: FRAME, edge: .06 }), side = (x, y, z, n, w, h, o) => K.window([x, y, z], [0, -n], [n, 0], w, h, { trim: FRAME, edge: .06, ...o });
  // main house: cream walls, a slate-clad top storey, the brick front of the old hotel between two plain ends
  const L = 45.1, D = 12.9, eave = 16.2, slate = 13.2, r = .456, box = (c, x0, x1, y0, y1, z0, z1) => K.box(c, x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, y0, (z0 + z1) / 2);
  box(CREAM, 0, L, -3, slate, -D, 0); box(SLATE, -.08, L + .08, slate, eave, -D - .08, .08); box(CREAM, 37.4, L, -3, slate, -1, .3); box(SLATE, 37.32, L + .08, slate, eave, -1, .38); box(CREAM, L, 47.3, -3, slate, -D, -4.3); box(SLATE, L, 47.38, slate, eave, -D - .08, -4.22);
  box(GREY, -.06, 13.4, -3, 1.55, -D - .06, .06); box(GREY, 13.4, 37.4, -3, 1.3, -.5, .06); box(BRICK, 13.4, 37.4, 1.3, slate, -.3, .05); for (const y of [5.75, 9.6]) box(EDGE, 13.4, 37.4, y, y + .16, 0, .13); box(0x5a4a3c, 13.4, 37.4, 5.9, 6.02, 0, .15);
  const rows = [[2.35, 2.25], [6.4, 2.15], [10.2, 2]], bay = [13.9, 16.2, 18.5, 20.2, 21.9, 24.6, 27.2, 28.9, 30.7, 33, 35.2];
  for (const [y, h] of rows) { for (const x of [1.5, 3.2, 6.1, 9.1, 10.9]) if (y > 3 || x !== 6.1) front(x, y, x === 6.1 ? 1.75 : 1.05, h); for (const x of [40.1, 42.4]) front(x, y, 1, h - .2, { z: .3 }); }
  for (const x of [1.5, 3.2, 6.1, 9.1, 10.9]) front(x, 13.75, x === 6.1 ? 1.75 : 1.05, 1.65, { z: .08 }); for (const x of [40.1, 42.4]) front(x, 13.8, .9, 1.4, { z: .38 }); for (const x of bay) front(x, 13.95, .95, 1.35, { z: .08 });
  for (const [y, h] of rows) for (const x of bay) { if (y < 3 && x === 24.6) continue; K.window([x, y, .05], [1, 0], [0, 1], 1.02, h, { trim: EDGE, edge: .16, deep: .07, cross: false }); K.box(EDGE, 1.1, .16, .12, x, y + h + .14, .06).box(FRAME, .07, h - .15, .04, x, y, .16).box(FRAME, 1, .07, .04, x, y + h * .64, .16); }
  for (const x of [1.5, 4, 9.9]) K.window([x, .35, .06], [1, 0], [0, 1], 1.1, .75, { trim: WHITE, edge: .05, arch: true, cross: false });
  for (const [y, h] of [...rows, [13.8, 1.4]]) { for (let x = 3; x < 45; x += 3.5) back(x, y, y > 13 ? -D - .08 : -D, 1.05, h); for (const z of [-6.5, -10]) { side(y > 13 ? -.08 : 0, y, z, -1, .8, h); side(y > 13 ? 47.38 : 47.3, y, z, 1, 1.05, h); } } // back and right end: assumed
  for (const [x, z] of [[.25, .16], [15.2, .2], [37.15, .2]]) K.bar(0x77736c, [x, 1, z], [x, eave, z], .12);
  // roof: hipped, with a wide gable to the left, a small one over the entrance and one at the right end towards the river and up the valley
  const roof = (w, d, rise, x, z, turned, o) => K.gable(TILE, w, d, rise, x, eave, z, { turned, wall: SLATE, over: .75, edge: 0x7c3c2c, ...o });
  K.hip(TILE, L, D, r * D / 2 + .3, L / 2, eave - .3, -D / 2, .75, L - D); roof(13.4, 6.6, r * 6.7 + .04, 6.7, -3.22, true); roof(7.7, 4.6, r * 3.85, 41.25, -1.92, true); roof(3, 3, .95, 25, -1.42, true, { over: .4 }); roof(6.4, 8.6, r * 4.3, 44.18, -8.6, false); roof(3.2, 3.6, .8, 1.52, -8.4, false, { over: .3 });
  for (const [x, z] of [[13, -3.2], [36.5, -9]]) K.chimney(0x9c5a45, x, eave + 1.2, z, 2, .9);
  // oriel at the ground floor, entrance under a glass canopy, basement stairs
  { const P = [[4.9, 0], [5.4, 1.1], [7.3, 1.1], [7.8, 0]], Q = [[4.6, 0], [5.2, 1.5], [7.5, 1.5], [8.1, 0]]; K.slab(CREAM, P, 1.5, 5.1).slab(GREY, P, -2, 1.55); for (let i = 0; i < 3; i++) { K.top(0x8f8878, [Q[i][0], 5.05, Q[i][1]], [Q[i + 1][0], 5.05, Q[i + 1][1]], [6.35, 5.85, 0]); const a = P[i], b = P[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; K.window([(a[0] + b[0]) / 2, 2.35, (a[1] + b[1]) / 2], u, [-u[1], u[0]], l - .45, 2.2, { trim: FRAME, edge: .05 }); } }
  const g = low(24.6, 1.5); for (let i = 0; i < 4; i++) K.box(0xb9b6ae, 4 - i * .5, Math.max(.2, 1.45 - g) / 4 + .02, 2.4 - i * .5, 24.6, g + i * Math.max(.2, 1.45 - g) / 4, (2.4 - i * .5) / 2); front(24.6, 1.5, 1.9, 2.7, { door: GLASS, z: .1 }); K.top(0xcfc7a8, [22.4, 4.55, 2], [26.8, 4.55, 2], [26.4, 5.3, .1], [22.8, 5.3, .1]); for (const x of [22.7, 26.5]) K.bar(0x8b8878, [x, 4.5, 1.9], [x, 3.5, .1], .07);

  // the hall to the left: white below, blue boards above, arched gates, and small pointed dormers
  const x0 = -42.9, x1 = -6.1, d = 10.1, e = 6.1, up = 3.25, k = up / (d / 2), base = -.45, H = 3; K.at(AT[0], FOOT + base, AT[1], TURN); const m = (x0 + x1) / 2;
  box(WHITE, x0, x1, -3, H, -d, 0); box(GREY, x0 - .04, x1, -3, .55, -d - .04, .04); box(BLUE, x0 - .1, x1, H, e, -d - .1, .1); for (let x = x0; x < x1; x += .42) for (const z of [.11, -d - .11]) K.box(0x5c7f90, .06, e - H, .04, x, H, z);
  K.gable(TILE, x1 - x0, d, up, m, e, -d / 2, { wall: BLUE, over: .7, edge: 0xe4e0d6 }); for (let z = -d; z <= 0; z += .42) K.box(0x5c7f90, .04, e - H + (d / 2 - Math.abs(z + d / 2)) * k, .06, x0 - .12, H, z);
  { const wall = [[.35, -3], [.35, e + .15], [-d / 2, e + up + .75], [-d - .35, e + .15], [-d - .35, -3]]; for (const x of [x1 - .05, x1 + .35]) K.poly(WHITE, wall.map(p => [x, p[1], p[0]])); wall.slice(1, 4).forEach((p, i, l) => { const q = l[i + 1]; if (q) K.top(0xb9bcbd, [x1 - .1, p[1], p[0]], [x1 + .4, p[1], p[0]], [x1 + .4, q[1], q[0]], [x1 - .1, q[1], q[0]]); }); for (const z of [.35, -d - .35]) K.quad(WHITE, [x1 - .05, -3, z], [x1 + .35, -3, z], [x1 + .35, e + .15, z], [x1 - .05, e + .15, z]); } // fire wall
  for (const x of [-38.8, -35.3]) K.window([x, .1, 0], [1, 0], [0, 1], 2.5, 2.55, { arch: true, trim: BLUE, edge: .08 }).box(FRAME, .1, 2.2, .05, x, .1, .16).box(FRAME, 2.4, .1, .05, x, 1.8, .16);
  for (const x of [-31, -28, -25]) { K.window([x, .1, 0], [1, 0], [0, 1], 2.2, 2.5, { arch: true, trim: 0x7f8f99, door: 0x94a4ad, edge: .08 }); K.box(0x66757e, .06, 2.3, .04, x, .1, .16); }
  front(-22.3, .1, 1, 2.1, { door: 0x94a4ad }); front(-19.2, 1.1, 1.3, 1.2); front(-15.9, .1, 1.1, 2.1, { door: 0x7f8f99 }); front(-12.2, 1.1, 1.7, 1.1); front(-8.3, 1.1, 1.7, 1.1);
  for (const x of [-39.6, -35.6, -22, -18.6, -14, -9.6]) front(x, 3.75, 1.1, 1.35, { z: .1 }); for (const [z, w, h, y] of [[-3.2, 1, 1.9, 3.8], [-5.05, 1.2, 2.9, 3.8], [-6.9, 1, 1.9, 3.8]]) side(x0 - .12, y, z, -1, w, h); side(x0, .9, -5.1, -1, 1.2, 1.7, { arch: true });
  K.box(WHITE, .08, 1.35, 3.2, x0 - .18, 3.2, -1.9).box(0xd6562b, .1, .16, 3, x0 - .19, 3.55, -1.9).text(0x4a4b50, 'JUGENDHERBERGE', [x0 - .25, 4.15, -3.3], [0, 1], .27).text(0x4a4b50, 'THALE', [x0 - .25, 3.8, -3.3], [0, 1], .27);
  for (const x of [-39.1, -35.2, -22.2, -19.8, -17.3, -12.5, -10]) { const z = -1.35, y = e - z * k; K.gable(0x7e929d, 1.5, 2.4, 1.35, x, y - .15, z - 1.2, { turned: true, wall: BLUE, over: .1, thick: .06 }); K.tri(GLASS, [x - .42, y + .1, z + .03], [x + .42, y + .1, z + .03], [x, y + .85, z + .03]); }
  box(BLUE, -29.4, -26.2, e - .3, e + 2, -3, .16); K.gable(TILE, 3.2, 4.6, 1.75, -27.8, e + 2, -2.1, { turned: true, wall: BLUE, over: .5, edge: 0xe4e0d6 }); for (const x of [-28.8, -27.8, -26.8]) front(x, e + .15, .82, 1.6, { z: .16 });
  for (let x = 5; x < 36; x += 4) back(x - 43, 3.7, -d - .1, 1.1, 1.3);
  // the link between the two, over a gate to the backyard
  box(WHITE, -5.75, 0, 2.9, 5.5, -5.6, -.35); K.gable(TILE, 6, 5.3, 1.9, -2.95, 5.5, -2.98, { wall: null, over: .4, edge: 0x7c3c2c }); for (const x of [-4, -1.7]) front(x, 3.6, 1.35, 1.35, { z: -.35 }); K.box(0x5b4632, 4.9, 2.1, .12, -2.5, -.15, -.6).box(0x9b8f7c, .7, 2.4, .7, -5.35, -.3, -.7);

  // the yard towards the river: tables, two of them under little roofs, planters, a climbing tower, a low fence
  const stand = (x, z, t = 0) => { const p = spot(x, z); return K.at(p[0], ground(...p) + .05, p[1], TURN + t); };
  const table = (x, z, t) => { stand(x, z, t); K.box(WOOD, 1.9, .07, .8, 0, .72, 0); for (const s of [-1, 1]) { K.box(WOOD, 1.9, .06, .28, 0, .44, s * .75); for (const q of [-.7, .7]) K.bar(0x57402c, [q, 0, s * .8], [q, .72, s * .15], .09); } }, shelter = (x, z, t) => { table(x, z, t); for (const a of [-1.2, 1.2]) for (const b of [-1, 1]) K.box(0x57402c, .13, 2.2, .13, a, 0, b); K.gable(0x4b4f50, 2.7, 2.4, .8, 0, 2.2, 0, { over: .3, wall: 0x57402c }); };
  for (let i = 0; i < 7; i++) table(2 + i * 2.7, 7.2 + (i % 2) * .4, 84); for (const x of [32.5, 34.8]) table(x, 5.4, 90); shelter(29.8, 5.4, 90); shelter(-17, 5, 0); shelter(-9.5, 5.2, 0); table(-13.3, 5, 90); for (const x of [-34, -31.5, -29, -26.5, -24]) { stand(x, 1.9); K.cyl(0x6e5237, .32, .5, 0, 0, 0, .36, 10).geo(0x6f8a4a, new THREE.SphereGeometry(.4, 7, 5), 0, .7, 0); }
  stand(43, 5); for (const a of [-.9, .9]) for (const b of [-.9, .9]) K.box(WOOD, .2, 3, .2, a, 0, b); K.box(WOOD, 1.9, .12, 1.9, 0, 1.3, 0).gable(0x57402c, 2, 2, .8, 0, 2.9, 0, { wall: WOOD, over: .2 }).bar(0xd9b52c, [-1, 1.4, 0], [-3.4, .15, 0], .55, .08);
  const fence = [...Array(18)].map((_, i) => spot(1 + i * 2, 9.6)), Y = fence.map(p => ground(...p)); K.at(); fence.forEach((p, i) => { K.box(0x57402c, .12, 1, .12, p[0], Y[i] - .1, p[1]); const q = fence[i + 1]; if (q) for (const h of [.35, .75]) K.bar(WOOD, [p[0], Y[i] + h, p[1]], [q[0], Y[i + 1] + h, q[1]], .09, .05); });
  const o = K.done(), gravel = std(0xb7ae9c), yard = [[-60, 6], [-52, -2], [-43.5, .5], [-6, .5], [0, .5], [37, .5], [46, .5], [50, -4], [57, -2], [54, 6], [47, 11], [38, 9], [0, 9.8], [-30, 9], [-52, 12]].map(p => spot(...p)); o.add(sheet(yard, gravel, .1, 3)); return o;
}

const metal = 0xc9ced1, dark = 0x4a3a30;
export function waldkater() {
  const K = paint(), plaster = 0xe6ddc9, wood = { trim: 0xe9e4d8 };
  const H = K.survey('waldkater', { edge: 0x8c9296, thick: .16, wall: w => {
    const gable = faces(w, 149) || faces(w, -30); if (w.y1 < 11 && w.y0 > 2) return null;
    return { c: plaster, foot: [0x9a9284, 1.6], bands: gable ? [[dark, 7.4, 10.7, .07]] : [[dark, 7.4, 10.4, .07]], rows: [{ y: 2.2, h: 1.4, w: 1.2, bay: 2.8, ...wood }, { y: 4.9, h: 1.4, w: 1.2, bay: 2.8, ...wood }, { y: 7.9, h: 1.35, w: 1.1, bay: 2.8, deep: .16, ...wood }] };
  }, roof: metal });
  // dark boards up into both gables, and a long balcony towards the river
  const t = 180 + 30.6, o = [-729 + 5.7, 691 - 9.9]; K.at(o[0], H.y, o[1], t); // x along the river front, z out to the river
  for (const [x, n] of [[-.09, -1], [19.28, 1]]) { K.poly(dark, [[x, 10.5, 0], [x, 10.5, -11.1], [x, 13.45, -5.55]]); K.window([x + n * .02, 10.9, -5.55], [0, -n], [n, 0], 1.3, 1.2, wood); }
  K.box(dark, 17.6, .18, 1.3, 9.6, 7.2, .7); for (const y of [7.75, 8.2]) K.box(0xcfc6b2, 17.6, .1, .06, 9.6, y, 1.3); for (let x = .9; x < 18.5; x += .5) K.box(0xcfc6b2, .06, .95, .05, x, 7.35, 1.3); for (let x = 1; x < 19; x += 4.3) K.bar(dark, [x, 7.2, 1.2], [x, 6.1, .05], .14);
  K.chimney(0x8a5a48, 13.5, 12.2, -7.2, 1.9, .7);
  K.window([9.6, 1.9, .02], [1, 0], [0, 1], 1.3, 2.2, { door: 0x5b3a2a, trim: 0xe9e4d8 }); K.at();
  const g = K.done(), road = std(0xb3a78f), i = ROAD.findIndex((v, k) => k % 2 === 0 && v < -500); g.add(bands([[4.6, ...ROAD.slice(i)]], road, .14)); return g;
}
// Before today: the inns of 1845 and 1852 as plain houses of today's outline, since their earlier look is not worked out here
export function inns() {
  const K = paint(), rows = [2.3, 6, 9.8].map(y => ({ y, h: 1.9, w: 1.05, bay: 2.6, trim: WHITE })); K.survey('hostel', { edge: 0x7c3c2c, wall: () => ({ c: 0xddd3bd, foot: [GREY, 1.4], rows }), roof: TILE }); K.survey('waldkater', { edge: 0x7c3c2c, wall: w => w.y1 < 11 && w.y0 > 2 ? null : { c: 0xddd3bd, foot: [GREY, 1.4], rows }, roof: 0x8a5140 });
  const g = K.done(); g.userData.to = 2025; return g;
}
