// Hüttenmuseum Thale: the timber-framed house of the works owner with its wings, the brick entrance pavilion, the low building beside it,
// and the garden with the old press and the fireless locomotive “Bode 15”, called “Kuh”.
// Outlines, heights and roof planes: state survey LoD2, checked against the surface model of 13 August 2024. Yard, path and the places of
// locomotive and press: aerial photo of 29 May 2026. Fronts, colours, locomotive and press are read by eye from published photos of 2011 to 2022.
// Assumed: every side turned away from the garden, the west wing's windows and the sizes of locomotive and press parts.
import * as THREE from './vendor/three.js';
import { ground } from './terrain.js';
import { paint, GLASS } from './sights-kit.js';

const WHITE = 0xf5f3ec, WOOD = 0x2e2723, TILE = 0x5f463c, EDGE = 0x43332d, RIDGE = 0xa3978b, BRICK = 0x9c5543, STONE = 0x9b968b, COURSE = 0x4b372f, GREY = 0x8d9194, IRON = 0x222426, ORANGE = 0xa9552f, FLAT = 0x8a8c8a, PANE = 0xd9d4c8;
const GREEN = 0x14735a, DEEP = 0x105f4b, RED = 0xc53a2b, STEEL = 0x8fa3ad, PAVE = 0xa39c90, GRAVEL = 0x8b8379;
// Its own frame: x along the garden front of the main house from its left corner, z out into the garden, heights as in the whole model
const AT = [-75.05, 63.71], TURN = -17, C = Math.cos(TURN / 180 * Math.PI), S = Math.sin(TURN / 180 * Math.PI), land = (x, z) => ground(AT[0] + x * C + z * S, AT[1] - x * S + z * C);

function locomotive(K) { // on its own piece of track, boiler to the left, cab to the right, 8.5 m over the buffers. y = 0 at the ground
  const r = .24, along = (c, R, l, x, y, z = 0, R2 = R, n = 20) => K.geo(c, new THREE.CylinderGeometry(R2, R, l, n), x, y, z, [0, 0, Math.PI / 2]), across = (c, R, l, x, y, z, n = 20) => K.geo(c, new THREE.CylinderGeometry(R, R, l, n), x, y, z, [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 15; i++) K.box(0x6a5a4c, .24, .14, 2.3, -4.1 + i * .58, 0, 0); for (const s of [-1, 1]) K.box(0x6b4a3b, 8.7, .14, .1, 0, .1, s * .74);
  K.box(RED, 7.1, .42, 1.1, .1, r + .62, 0); for (const x of [-3.45, 3.7]) K.box(RED, .14, .4, 2.5, x, r + .72, 0); // frame and buffer beams
  for (const x of [-1, 1]) for (const s of [-1, 1]) along(IRON, .1, .5, x * 3.8 + .1, r + .92, s * .87, .1, 10); for (const x of [-4.12, 4.28]) for (const s of [-1, 1]) along(IRON, .21, .08, x, r + .92, s * .87, .21, 14);
  for (const x of [-1.37, .15, 1.66]) for (const s of [-1, 1]) { // spoked wheels: tyre, spokes, hub, counterweight
    K.geo(0x4b4a48, new THREE.TorusGeometry(.45, .045, 6, 28), x, r + .49, s * .76); K.geo(RED, new THREE.TorusGeometry(.385, .05, 6, 28), x, r + .49, s * .76); across(RED, .11, .2, x, r + .49, s * .78, 12); for (let i = 0; i < 5; i++) K.box(RED, .05, .74, .05, x, r + .12, s * .77, [0, 0, i * Math.PI / 5]); across(RED, .07, 1.5, x, r + .49, 0, 8); }
  for (const s of [-1, 1]) { const z = s * .93; K.bar(RED, [-1.37, r + .4, z], [1.66, r + .4, z], .07, .1).bar(0xb9babb, [.15, r + .43, z + s * .09], [2.6, r + .7, z + s * .09], .06, .09); for (const x of [-1.37, .15, 1.66]) across(IRON, .09, .16, x, r + .4, z, 10);
    along(IRON, .34, .78, 2.9, r + .72, s * 1.02, .34, 18); K.box(IRON, .72, .42, .5, 2.9, r + .82, s * .98); // cylinder below the cab
    K.box(RED, 6.6, .07, .42, -.15, r + 1.18, s * 1.06); along(RED, .24, 1.3, -1.95, r + 1.0, s * 1.12); along(RED, .15, .8, 1.85, r + 1.4, s * 1.1); // running board and air tanks
    K.box(IRON, .5, .95, .3, -.65, r + .75, s * 1.12).cyl(IRON, .17, .5, -.65, r + 1.5, s * 1.12); K.bar(DEEP, [-1.1, r + 2.95, s * .55], [-.95, r + 2.6, s * .9], .05).bar(DEEP, [-.95, r + 2.6, s * .9], [-.5, r + 1.9, s * 1.06], .05).bar(DEEP, [-2.9, r + 2.66, s * .82], [1.9, r + 2.66, s * .82], .045);
    for (const a of [-1.62, -1.26]) K.bar(DEEP, [a, r + 1.2, s * 1.14], [a, r + 2.7, s * .97], .04).bar(DEEP, [a, r + 2.7, s * .97], [a, r + 3.1, s * .42], .04); for (let i = 0; i < 6; i++) K.box(DEEP, .36, .04, .04, -1.44, r + 1.42 + i * .25, s * (1.115 - i * .028)); // ladder to the dome
    K.bar(RED, [-3.45, r + .2, s * 1.18], [-3.45, r + 1.2, s * 1.18], .05).bar(RED, [-2.75, r + .2, s * 1.18], [-2.75, r + 1.2, s * 1.18], .05).box(RED, .75, .05, .4, -3.1, r + .2, s * 1.05).bar(RED, [3.5, r + .22, s * 1.2], [3.5, r + 1.1, s * 1.2], .05).bar(RED, [3.95, r + .22, s * 1.2], [3.95, r + 1.1, s * 1.2], .05); for (const y of [.25, .6]) K.box(RED, .5, .05, .25, 3.72, r + y, s * 1.15); }
  along(GREEN, .93, 5.2, -.45, r + 2.16, 0, .93, 40); K.geo(GREEN, new THREE.SphereGeometry(.93, 40, 10).scale(.34, 1, 1), -3.05, r + 2.16, 0); for (const x of [-2.9, -1, .6]) along(DEEP, .945, .06, x, r + 2.16, 0, .945, 40); // tank for the stored steam
  K.box(GREEN, .66, .52, .8, -1.44, r + 2.96, 0).box(DEEP, .74, .06, .88, -1.44, r + 3.48, 0).cyl(GREEN, .38, .62, .1, r + 2.96, 0, .38, 20).cyl(DEEP, .4, .05, .1, r + 3.58, 0, .4, 20);
  for (const s of [-1, 1]) K.box(0x16181a, .56, .15, .02, -.15, r + 2.62, s * .83).text(0xf3f1ea, 'Bode 15', s > 0 ? [-.4, r + 2.655, .85] : [.1, r + 2.655, -.85], [s, 0], .09);
  const x0 = 2.15, x1 = 3.9, y0 = r + 1.2, y1 = r + 3.02; K.box(GREEN, x1 - x0, y1 - y0, 2.5, (x0 + x1) / 2, y0, 0); // cab with a rounded roof
  { for (const [l, open] of [[.25, true], [0, false]]) K.geo(open ? DEEP : GREEN, new THREE.CylinderGeometry(2.6, 2.6, x1 - x0 + l, 16, 1, open, Math.PI / 2 - .53, 1.06), (x0 + x1) / 2, y1 - 2.24 - (open ? 0 : .01), 0, [0, 0, Math.PI / 2]); K.box(DEEP, .9, .08, .7, 3, y1 + .36, 0); }
  for (const s of [-1, 1]) { for (const x of [2.63, 3.42]) K.window([x, r + 2.2, s * 1.25], [s, 0], [0, s], .44, .54, { trim: 0xcfd4d0, edge: .04, deep: .02, cross: false }); K.box(DEEP, .7, 1.6, .02, 3.42, y0 + .05, s * 1.255).box(0xf0eee6, .52, .36, .02, 2.62, r + 1.62, s * 1.26); for (const z of [.66]) { K.window([x1, r + 2.25, s * z], [0, -1], [1, 0], .5, .5, { trim: 0xcfd4d0, edge: .04, deep: .02, cross: false }); K.window([x0, r + 2.62, s * (z + .3)], [0, 1], [-1, 0], .3, .3, { trim: null, deep: .02 }); } }
}

function press(K) { // drawing press for copper kettles: foot, table, four columns, a crosshead with its cylinder. y = 0 at the ground
  K.box(0xa9a59b, 2.3, .18, 2, 0, 0, 0).box(STEEL, 1.9, .55, 1.6, 0, .18, 0).box(STEEL, 1.6, .16, 1.35, 0, 1.1, 0).cyl(STEEL, .42, .45, 0, .7, 0, .42, 18).box(STEEL, 1.95, .3, 1.65, 0, 2.35, 0).cyl(STEEL, .5, .35, 0, 2.65, 0, .42, 18).cyl(IRON, .2, .45, 0, 1.95, 0, .2, 14);
  for (const x of [-.76, .76]) for (const z of [-.62, .62]) { K.cyl(0xc3c9cc, .085, 2.4, x, .6, z, .085, 10).cyl(STEEL, .15, .16, x, 2.65, z, .15, 6).cyl(STEEL, .15, .14, x, 2.21, z, .15, 6).cyl(STEEL, .15, .14, x, .73, z, .15, 6); }
  K.cyl(0x5b4438, .36, .3, 0, 1.26, 0, .44, 18); for (const y of [.55, 1.45]) K.geo(STEEL, new THREE.TorusGeometry(.3, .045, 6, 18), 1.12, y, .2, [0, Math.PI / 2, 0]).geo(IRON, new THREE.CylinderGeometry(.04, .04, .4, 8), 1, y, .2, [0, 0, Math.PI / 2]); K.bar(IRON, [-1.02, .7, .5], [-1.02, 2.4, .5], .06);
}

export function museum() {
  const K = paint(), home = () => K.at(AT[0], 0, AT[1], TURN), low = 1.2, g0 = land(6, 4); home();
  const stand = (x, z, turn = 0, y = land(x, z)) => K.at(AT[0] + x * C + z * S, y, AT[1] - x * S + z * C, TURN + turn);
  const front = (c, x0, x1, y0, y1, z) => K.quad(c, [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]), flank = (c, x, z0, z1, y0, y1) => K.quad(c, [x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0]);
  const win = (x, y, z, w, h, n = 1, o) => K.window([x, y, z], [n, 0], [0, n], w, h, { trim: WHITE, edge: .07, ...o }), side = (x, y, z, w, h, n = 1, o) => K.window([x, y, z], [0, -n], [n, 0], w, h, { trim: WHITE, edge: .07, ...o });
  const ridge = (a, b, w = .3) => K.bar(RIDGE, a, b, w, .12);

  // a tiled roof plane: the slab, and a line along every third course of tiles
  const tiles = (p, t = .22) => { K.roof(TILE, p, EDGE, t); const ys = p.map(q => q[1]), hi = Math.max(...ys); for (let y = Math.min(...ys) + .4; y < hi - .1; y += .4) { const cut = []; p.forEach((q, i) => { const r = p[(i + 1) % p.length]; if ((q[1] > y) !== (r[1] > y)) { const f = (y - q[1]) / (r[1] - q[1]); cut.push([q[0] + (r[0] - q[0]) * f, y + t + .02, q[2] + (r[2] - q[2]) * f]); } }); if (cut.length === 2) K.bar(COURSE, ...cut, .05, .03); } return tiles; };

  // Main house: white ground floor, timber frame above, half-hipped gable towards the garden
  const W = 11.1, D = -10.7, m = W / 2, eave = 9.28, top = 14.08, hip = 12.16, k = (top - eave) / m, h = (top - hip) / k, floor = 6.72;
  const gable = z => K.poly(WHITE, [[0, low, z], [W, low, z], [W, eave, z], z ? [m, top, z] : [m + h, hip, z], ...z ? [] : [[m - h, hip, z]], [0, eave, z]]); gable(0); gable(D); flank(WHITE, 0, 0, D, low, eave); flank(WHITE, W, 0, D, low, eave);
  K.box(STONE, W + .1, .5 + g0 - low, .1, m, low, .02); K.box(STONE, .1, .5 + g0 - low, -D, W + .02, low, D / 2);
  { const o = .55, e = eave - o * k, zf = .5, zb = D - .3, rf = -2.5, t = .2; // eaves, the ridge starts behind the half hip
    tiles([[-o, e, zf], [-o, e, zb], [m, top, zb], [m, top, rf], [m - h - .02, hip, zf]], t)([[W + o, e, zf], [W + o, e, zb], [m, top, zb], [m, top, rf], [m + h + .02, hip, zf]], t)([[m - h - .02, hip, zf], [m + h + .02, hip, zf], [m, top, rf]], t);
    ridge([m, top + .24, rf], [m, top + .24, zb]); for (const s of [-1, 1]) { ridge([m, top + .24, rf], [m + s * h, hip + .22, zf], .24); K.bar(WOOD, [m + s * (m + o), e, zf - .02], [m + s * h, hip, zf - .02], .1, .34); } K.bar(WOOD, [m - h, hip, zf - .02], [m + h, hip, zf - .02], .1, .26); }
  const post = (x, y0, y1, w = .17) => K.box(WOOD, w, y1 - y0, .06, x, y0, .03), rail = (y, x0 = 0, x1 = W, w = .2) => K.box(WOOD, x1 - x0, w, .07, (x0 + x1) / 2, y, .035), roofAt = x => Math.min(hip, eave + Math.min(x, W - x) * k);
  rail(floor - .1, 0, W, .24); rail(eave - .16, 0, W, .26); rail(7.42); // storeys
  for (let i = 0; i < 5; i++) { const x = 1.5 + i * 2.02; K.box(WOOD, 1.5, .58, .06, x, floor + .13, .03); K.poly(WHITE, [[x - .46, 7.14, .075], [x, 6.88, .075], [x + .46, 7.14, .075], [x, 7.4, .075]]); win(x, 7.62, .02, 1.02, 1.42, 1, { trim: WOOD, edge: .12 }); K.box(WHITE, .05, 1.42, .03, x, 7.62, .15).box(WHITE, 1.02, .05, .03, x, 8.5, .15); for (const s of [-.75, .75]) post(x + s, floor, eave, .16); }
  for (const x of [.09, W - .09]) post(x, floor, eave, .18);
  for (let i = 1; i < 17; i++) { const x = i * W / 17; if (Math.abs(x - 4.1) > .62 && Math.abs(x - 7) > .62) post(x, eave, roofAt(x) - .1, .14); else { post(x, eave, 9.75, .14); if (roofAt(x) > 11.6) post(x, 11.25, roofAt(x) - .1, .14); } } rail(9.72, .75, W - .75, .15);
  for (const x of [4.1, 7]) { win(x, 9.95, .02, 1.05, 1.15, 1, { trim: WOOD, edge: .12 }); K.box(WHITE, .05, 1.15, .03, x, 9.95, .15).box(WHITE, 1.05, .05, .03, x, 10.7, .15); }
  // garden side of the ground floor: double door under a small glass canopy, lamps
  win(6.95, g0, .02, 1.7, 2.45, 1, { door: 0x3b2822, trim: 0x33231e }); for (const s of [-.42, .42]) K.window([6.95 + s, g0 + 1.35, .12], [1, 0], [0, 1], .42, .8, { trim: null, deep: .02 }); K.box(PAVE, 2.4, .16, 1, 6.95, g0 - .06, .5);
  K.quad(GLASS, [5.8, g0 + 2.95, .02], [8.1, g0 + 2.95, .02], [8.1, g0 + 2.7, 1.25], [5.8, g0 + 2.7, 1.25]); for (const x of [5.8, 6.95, 8.1]) K.bar(IRON, [x, g0 + 2.95, .02], [x, g0 + 2.68, 1.25], .05).bar(IRON, [x, g0 + 2.4, .04], [x, g0 + 2.76, .85], .04); K.bar(IRON, [5.8, g0 + 2.68, 1.25], [8.1, g0 + 2.68, 1.25], .05);
  for (const x of [5.55, 8.4]) K.box(IRON, .16, .3, .16, x, g0 + 1.95, .2).box(0xf6e7b8, .11, .18, .17, x, g0 + 2, .2); win(9.75, g0 + .95, .02, 1, 1.35, 1, { trim: WOOD, edge: .1 });
  // the side towards the low building: frame above, plain below
  { const n = 14; for (let i = 0; i <= n; i++) K.box(WOOD, .06, eave - floor, .15, W + .03, floor, D * i / n * .985 - .08); for (const y of [floor - .1, 7.95, eave - .16]) K.box(WOOD, .07, .18, -D, W + .035, y, D / 2); for (const z of [-2.2, -5.3, -8.4]) side(W + .02, 7.55, z, .95, 1.3, 1, { trim: WOOD, edge: .1 }); for (const z of [-3, -7]) side(W, g0 + 1, z, 1, 1.3, 1, { trim: WOOD }); }
  for (const x of [2.4, 5.5, 8.7]) { win(x, 7.4, D, 1, 1.4, -1, { trim: WOOD }); win(x, g0 + 1, D, 1, 1.4, -1, { trim: WOOD }); }

  // Lower wing to the left with its roof running down over the lean-to in front of the house
  const wx = -9.5; front(WHITE, wx, 5.7, low, 6.1, 1.75); front(WHITE, -16.3, 0, low, 6.2, -10.2); flank(WHITE, -16.2, -10.2, -4.3, low, 6.2); flank(WHITE, 5.7, 0, 1.75, low, 6.2);
  tiles([[-16.7, 6.1, -10.55], [.05, 6.1, -10.55], [.05, 11.56, -5.35], [-9.68, 11.56, -5.35]])([[wx - .1, 7.27, -1.05], [0, 7.27, -1.05], [0, 11.56, -5.35], [-9.68, 11.56, -5.35]])([[wx - .1, 7.27, -1.05], [0, 7.27, -1.05], [0, 6.05, 2.25], [wx - .1, 6.05, 2.25]])([[-16.7, 6.1, -10.55], [-16.3, 6.2, -4.25], [-12.8, 9.86, -2.64], [-9.68, 11.56, -5.35]]);
  K.tri(TILE, [-9.68, 11.78, -5.35], [-12.8, 10.08, -2.64], [-9.6, 7.49, -1.05]); ridge([-9.68, 11.8, -5.35], [.2, 11.8, -5.35]); ridge([-9.68, 11.8, -5.35], [-16.7, 6.33, -10.55], .24);
  tiles([[0, 6.87, .05], [5.6, 6.87, .05], [6.15, 6.05, 2.25], [0, 6.05, 2.25]], .18)([[5.6, 6.87, .05], [6.15, 6.05, .05], [6.15, 6.05, 2.25]], .18); K.box(GREY, 15.6, .12, .14, -1.7, 5.98, 2.32).cyl(GREY, .05, 6 - g0, 5.75, g0, 1.95, .05, 8);
  { const q = (x, t, o) => [x, 7.27 + (11.56 - 7.27) * t + .22 + o, -1.05 - 4.3 * t]; K.quad(0xd8d8d2, q(-2.5, .1, .06), q(-1.4, .1, .06), q(-1.4, .42, .06), q(-2.5, .42, .06)).quad(GLASS, q(-2.4, .13, .09), q(-1.5, .13, .09), q(-1.5, .39, .09), q(-2.4, .39, .09)); } // skylight
  win(3.4, g0 + 1.2, 1.76, .9, .75, 1, { trim: WHITE, edge: .06 }); for (const x of [-14, -11, -8, -5, -2]) win(x, g0 + 1.1, -10.2, 1.05, 1.4, -1); K.chimney(BRICK, -6, 10.9, -6.2, 1.6, .7);
  // west wing and its cross end
  const cw = z => -16 + (z + 4.25) / 18.1 * 1.3; K.quad(WHITE, [cw(-4.3), low, -4.3], [cw(13.9), low, 13.9], [cw(13.9), 7.2, 13.9], [cw(-4.3), 7.2, -4.3]); flank(WHITE, -9.4, 1.7, 13.9, low, 7.2);
  tiles([[-16.4, 7, -4.25], [-15.1, 7, 13.87], [-12.1, 9.86, 16.35], [-12.8, 9.86, -2.64]])([[-9.2, 7.05, -1.05], [-8.95, 7.05, 13.87], [-11.84, 9.86, 16.35], [-12.8, 9.86, -2.64]]); ridge([-12.8, 10.1, -2.64], [-11.9, 10.1, 16.35]);
  K.poly(WHITE, [[-14.5, low, 13.87], [-14.5, low, 18.8], [-14.5, 7.27, 18.8], [-14.5, 9.86, 16.35], [-14.5, 7.27, 13.87]]).poly(WHITE, [[-5.1, low, 13.87], [-5.1, low, 18.8], [-5.1, 7.27, 18.8], [-5.1, 9.86, 16.35], [-5.1, 7.27, 13.87]]); front(WHITE, -14.5, -5.1, low, 7.27, 18.8); front(WHITE, -9.4, -5.1, low, 7.27, 13.9);
  tiles([[-14.9, 7, 13.6], [-4.75, 7, 13.6], [-4.75, 9.86, 16.35], [-14.9, 9.86, 16.35]])([[-14.9, 6.98, 19.1], [-4.75, 6.98, 19.1], [-4.75, 9.86, 16.35], [-14.9, 9.86, 16.35]]); ridge([-14.9, 10.1, 16.35], [-4.75, 10.1, 16.35]);
  for (const x of [-13, -10.8, -8.6, -6.5]) win(x, g0 + 1.5, 18.8, 1, 1.4); side(-5.1, g0 + 1.4, 16.35, 1.1, 1.4); for (const z of [0, 3, 6, 9, 12]) K.window([cw(z), g0 + 1.4, z], [.07, 1], [-1, .07], 1, 1.4, { trim: WHITE, edge: .07 }); for (const z of [3.7, 11.2]) side(-9.4, g0 + 1.4, z, 1, 1.4);
  // flat annex further west, light bars on a pale roof
  { const P = [[-22.25, -1.4], [-15.9, -1.8], [-15.3, 5.4], [-21.7, 5.9]]; K.walls(P, low, 5.7, { c: WHITE }, 0); K.top(0xc9c7bf, ...P.map(([x, z]) => [x, 5.72, z])); for (let i = 0; i < 4; i++) K.bar(0xe6e5de, [-21.4 + i * 1.6, 5.82, -1.1], [-20.9 + i * 1.6, 5.82, 5.4], .14); for (const x of [-20, -17.3]) win(x, g0 + 1.2, 5.75, 1.1, 1.2); }

  // Brick entrance pavilion with its tiled pyramid, flat links to both wings and the porch
  const a = -6.76, b = 1.45, c = 4.02, d = 12.46, mid = [(a + b) / 2, (c + d) / 2], up = 6.76;
  K.walls([[a, c], [b, c], [b, d], [a, d]], low, up, { c: BRICK }, 0); { const o = .5, e = up - o * .93, q = [[a - o, e, c - o], [b + o, e, c - o], [b + o, e, d + o], [a - o, e, d + o]], t = [mid[0], 10.68, mid[1]]; q.forEach((p, i) => { tiles([p, q[(i + 1) % 4], t], .2); ridge([p[0], p[1] + .22, p[2]], [t[0], t[1] + .2, t[2]], .22); }); K.quad(EDGE, ...q); }
  K.cyl(IRON, .03, 1.5, mid[0], 10.8, mid[1], .02, 6).box(IRON, .7, .26, .03, mid[0] + .2, 11.8, mid[1]).cyl(0xc9a13b, .1, .2, mid[0], 11.3, mid[1], .06, 8); K.box(IRON, 7, .06, .06, mid[0], 7.35, d - .25).box(IRON, 7, .06, .06, mid[0], 7.5, d - .25); // weathervane and snow guard
  for (let y = g0 + .35; y < up - .3; y += .35) { K.box(0x8a4939, b - a, .03, .02, mid[0], y, d + .005).box(0x8a4939, .02, .03, d - c, b + .005, y, mid[1]); }
  K.box(0xefece2, 4.6, .62, .06, mid[0], 5.35, d + .03).text(0x2a2d2f, 'Hüttenmuseum Thale', [mid[0] - 2.03, 5.55, d + .08], [1, 0], .28); for (const x of [-5.2, -2.66, -.1]) win(x, g0 + .9, d, 1.35, 1.5, 1, { trim: GREY, edge: .09 }); for (const z of [5.4, 8]) side(b, g0 + .9, z, 1.2, 1.5, 1, { trim: GREY, edge: .09 });
  for (const [x0, x1, z0, z1, y] of [[-4.45, -1.3, 1.7, 4.05, 5.9], [-9.45, a, 6.2, 9.2, 5.86], [b, 3.75, 9.7, 12.6, 5.5]]) { K.slab(BRICK, [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], low, y, FLAT); K.box(GREY, x1 - x0 + .16, .16, z1 - z0 + .16, (x0 + x1) / 2, y - .06, (z0 + z1) / 2); }
  // glazed double door in grey frames, facing the path
  win(2.6, land(2.6, 13), 12.6, 1.75, 2.2, 1, { trim: GREY, edge: .1, cross: false }); K.box(GREY, .08, 2.2, .05, 2.6, land(2.6, 13), 12.76); K.box(0xefece2, 2, .3, .05, 2.6, 5.05, 12.65).text(0x2a2d2f, 'Eingang Hüttenmuseum', [1.72, 5.15, 12.69], [1, 0], .11);

  // Low building on the other side of the yard: white and brick, a patched flat roof, in front an orange-tiled lean-to of timber and glass
  { const P = [[12.36, -19.44], [21.5, -19.84], [22.35, 2.2], [13.05, 2.28]]; K.walls(P, low, 6, { c: WHITE }, 0).walls(P, 6, 7.75, { c: BRICK }, 0); K.top(FLAT, ...P.map(([x, z], i) => [x, 7.78, z])); P.forEach((p, i) => { const q = P[(i + 1) % 4]; K.bar(0x6f716f, [p[0], 7.8, p[1]], [q[0], 7.8, q[1]], .3, .16); });
    for (const [x, z, w, l] of [[15.4, -14, 3.4, 5], [18.6, -7, 4.6, 3.6], [15.6, -2, 3, 4]]) K.box(0x9d9f9b, w, .03, l, x, 7.8, z); for (const z of [-3, -7, -11, -15]) { K.window([12.95 - (z + 3) * -.03, g0 + 1.2, z], [0, 1], [-1, 0], 1.2, 1.3, { trim: WOOD, edge: .08 }); K.window([22.2 + (z + 3) * .04, g0 + 1.2, z], [0, -1], [1, 0], 1.2, 1.3, { trim: WHITE, edge: .08 }); }
    const y = land(17.5, 4), e = 4.95, w = 0x7a3b28; K.roof(ORANGE, [[12.8, 6.75, 2.1], [22.6, 6.75, 2.1], [22.7, y + 2.55, e + .4], [12.9, y + 2.55, e + .4]], 0x8c452a, .16); K.box(WHITE, 9.2, .75 + y - low, .16, 17.75, low, e); for (let i = 0; i <= 8; i++) K.box(w, .14, 1.9, .14, 13.2 + i * 1.14, y + .7, e); for (const h of [.72, 2.45]) K.box(w, 9.25, .14, .16, 17.75, y + h, e); K.quad(GLASS, [13.2, y + .8, e], [22.3, y + .8, e], [22.3, y + 2.5, e], [13.2, y + 2.5, e]); for (const x of [13.15, 22.35]) { K.poly(w, [[x, low, 2.2], [x, low, e], [x, y + 2.55, e], [x, 6.6, 2.2]]); }
    K.box(w, 1.15, 2.3, .1, 18.34, y, e + .06); }

  // Garden: paved yard, the ramp down from the gate with its railings, kerbs, benches, flowers and bike racks
  const patch = (col, x0, x1, z0, z1, up = .05) => { const nx = Math.max(1, Math.ceil((x1 - x0) / .8)), nz = Math.max(1, Math.ceil((z1 - z0) / .8)), q = (i, j) => { const z = z0 + (z1 - z0) * j / nz, x = x0 + (x1 - x0) * i / nx; return [x, land(x, z) + up, z]; }; for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) K.top(col, q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1)); };
  patch(PAVE, 1.5, 22.6, 1.8, 9.7, .12); patch(PAVE, 3.8, 13.2, 9.7, 13, .12); patch(PAVE, 1.3, 4.4, 12.6, 26, .13); patch(PAVE, 4.4, 26, 12.1, 12.9, .11); patch(GRAVEL, 18.2, 27.4, 13.8, 16.8, .1);
  const fence = (p, q, s = 1.7) => { const L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(L / s)), at = t => { const x = p[0] + (q[0] - p[0]) * t, z = p[1] + (q[1] - p[1]) * t; return [x, land(x, z), z]; }; for (let i = 0; i <= n; i++) { const o = at(i / n); K.cyl(IRON, .035, 1.05, ...o, .035, 6); if (i < n) { const r = at((i + 1) / n); for (const h of [.35, .7, 1.03]) K.bar(IRON, [o[0], o[1] + h, o[2]], [r[0], r[1] + h, r[2]], .035); } } };
  fence([1.1, 14.2], [1.1, 25.8]); fence([4.6, 13.8], [4.6, 25.8]);
  for (const [x, z] of [[8.2, 11.4], [11.4, 11.4]]) { stand(x, z); K.box(0xf1f0ea, 1.6, .06, .45, 0, .43, 0).box(0xf1f0ea, 1.6, .4, .05, 0, .55, .24); for (const s of [-.65, .65]) K.box(IRON, .07, .45, .42, s, 0, 0); }
  stand(12.2, 13.6); K.cyl(0x8b8f90, .4, .4, 0, 0, 0, .48, 12); for (let i = 0; i < 26; i++) { const t = i * 2.4, r = .1 + (i % 5) * .085; K.box(i % 4 ? 0xcf2f2f : 0x4d7a3a, .13, .13, .13, Math.cos(t) * r, .42 + (i % 3) * .06, Math.sin(t) * r); }
  for (let i = 0; i < 4; i++) { stand(5.4 + i * .7, 10.6); for (const s of [-.35, .35]) K.cyl(GREY, .025, .75, 0, 0, s, .025, 6); K.bar(GREY, [0, .75, -.35], [0, .75, .35], .05); }
  stand(17.9, 9.2); K.geo(0x7c4a33, new THREE.CylinderGeometry(.75, .75, 2.2, 18), 0, .8, 0, [0, 0, Math.PI / 2]); for (const s of [-.7, .7]) K.box(0x9b968b, .3, .25, 1.3, s, 0, 0); // an old iron drum
  stand(10.05, 2.6); press(K); stand(22.8, 15.25); locomotive(K); home();
  return K.done();
}
