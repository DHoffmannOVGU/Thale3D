// The town's best-known buildings, one by one. Outlines, heights and roof planes are surveyed (sights-data.js); windows, colours and
// ornaments are read by eye from published photos. What no photo shows, mostly the backs, is assumed. Buildings on the Hexentanzplatz
// and the Roßtrappe are in sights-heights.js. sights-plan.js lists which plain houses and trees make room.
import { rampart } from './rampart.js';
import { VILLAGE } from './sights-data.js';
import { ground, bands, std } from './terrain.js';
import { paint, faces, GLASS } from './sights-kit.js';
import { theatre, hexentanz, witches, walpurgis, rosstrappe } from './sights-heights.js';
import { leisure } from './sights-park.js';

const WHITE = 0xf3f1ea, CREAM = 0xefe3c4, GREY = 0x8f9498, SLATE = 0x565c63, TILE = 0xa8503a, STONE = 0xa99f8d, DARK = 0x3a3634, WOOD = 0x7a5a3f;

// Town hall: a terracotta rotunda with a glazed upper band under a tilted metal roof, a glazed link and a cream wing
function rathaus() {
  const K = paint(), cx = 857.5, cz = -183.7, clay = 0xb75f45, wine = 0x7b2a2a, far = w => Math.hypot(w.x - cx, w.z - cz);
  const win = (y, o) => ({ y, h: 1.7, w: 1.25, bay: 2.6, trim: WHITE, ...o });
  const H = K.survey('rathaus', { edge: 0xc9c9c4, wall: w => {
    if (w.L > 14 && w.y0 > 12) return { c: clay, rows: [{ y: 12.9, h: .75, w: .75, bay: 1.7, arch: true, trim: WHITE, cross: false }] }; // round windows between the two roof halves
    if (far(w) < 10.6) return { c: clay }; if (w.x < 873.5 && w.z < -165.5) return { c: wine, rows: [1, 4.1, 7.1].map(y => ({ y, h: 2.3, w: 1.05, bay: 1.35, pad: .3, trim: 0xd9d4cc })) };
    if (w.y1 < 4) return { c: 0xe9dcc0, foot: [STONE, .4], rows: [win(1)] };
    return { c: CREAM, foot: [0xb9a68a, .7], bands: [[clay, 3.5, 3.75], [clay, 6.7, 6.95]], rows: [win(1.2), win(4.35), win(7.5)] };
  }, roof: p => p.y > 14.5 || p.low > 9.8 && p.x > 873 ? TILE : p.up > .99 ? 0x9b9a94 : GREY });
  for (let a = 78; a < 345; a += 13.4) { const n = [Math.cos(a * Math.PI / 180), Math.sin(a * Math.PI / 180)], u = [-n[1], n[0]], top = Math.max(9, ...[9.3, 8.6, 7.8].map(r => H.at(cx + n[0] * r, cz + n[1] * r) + (r - 9.3) * .4)), p = y => [cx + n[0] * 9.68, H.y + y, cz + n[1] * 9.68];
    for (const y of a > 188 && a < 215 ? [3.9] : [.9, 3.9]) K.window(p(y), u, n, 1.25, 1.75, { trim: 0xe7ddd0 }); for (const s of [-.31, .31]) { const b = a + s * 21.6 / 2, m = [Math.cos(b * Math.PI / 180), Math.sin(b * Math.PI / 180)]; K.window([cx + m[0] * 9.66, H.y + 6.6, cz + m[1] * 9.66], [-m[1], m[0]], m, .98, Math.max(.8, top - 7.4), { trim: 0xdcdcd8, edge: .07 }); } }
  // entrance towards the square
  { const a = 201 * Math.PI / 180, n = [Math.cos(a), Math.sin(a)], u = [-n[1], n[0]], p = [cx + n[0] * 9.7, H.y, cz + n[1] * 9.7]; K.window(p, u, n, 3.2, 2.7, { trim: 0xdcdcd8 }); K.at(p[0] + n[0] * 1.2, H.y + 2.95, p[2] + n[1] * 1.2, -201 + 180).box(GREY, 2.6, .16, 4.4).at(); }
  // the square: paving, green lamps and the figure of Wotan on its rocks, only hinted at
  for (const [x, z] of [[845, -169], [838, -178], [838, -194], [847, -202]]) { const y = ground(x, z); K.cyl(0x2f5a41, .07, 3.6, x, y, z, .05, 6).cyl(0xf4f0dc, .2, .42, x, y + 3.6, z, .26, 8).cyl(0x2f5a41, .3, .16, x, y + 4.02, z, .04, 8); }
  { const [x, z] = [832, -188], y = ground(x, z); [[0, 0, 1.5, 1.1], [1.1, .7, 1, .7], [-1, .6, 1.1, .8], [.2, -1, 1, .6]].forEach(([a, b, r, h]) => K.cyl(0x8b867b, r, h, x + a, y - .1, z + b, r * .7, 6)); K.cyl(0x4c4a40, .45, 1.7, x, y + 1, z, .3, 8).cyl(0x4c4a40, .2, .4, x, y + 2.7, z, .16, 8).bar(0x4c4a40, [x - .7, y + 1, z - .3], [x - .7, y + 4, z - .3], .08); }
  return K.done();
}

// Klubhaus: the works' house of culture, a cream hall with a high hipped roof and a flat red foyer from 2007 towards the road
function klubhaus() {
  const K = paint(), red = 0x9c2f2b, brown = 0x7a2f28;
  const H = K.survey('klubhaus', { edge: 0x8d4a34, wall: w => {
    if (w.x < 387 && w.y1 < 8 && w.y0 < 3 && w.z > 728) return { c: red };
    if (w.y1 < 3) return { c: STONE }; if (w.y1 < 9 && w.z < 746) return { c: 0xc9c7c0, rows: [{ y: 3.6, h: 1.2, w: 2, bay: 4.4, trim: 0x8b8d90 }] };
    return { c: CREAM, foot: [STONE, 1.5], rows: [{ y: 2.6, h: 2.1, w: 1.25, bay: 3, trim: brown, arch: true }, { y: 5.9, h: 1.5, w: 1.1, bay: 3, trim: brown }, { y: 8.6, h: 1.4, w: 1.1, bay: 3, trim: brown }, { y: 11.1, h: 1.3, w: 1.1, bay: 3, trim: brown, skip: i => i === 0 }] };
  }, roof: p => p.up > .985 ? 0x94928c : 0xb8603a });
  // half-timbered oriel under its own steep gable at the north end
  { const a = -149, x = 394.1, z = 725.2, t = 0x5a3b2c; K.at(x, H.y, z, -a + 90).box(CREAM, 4.6, 4, 2.6, 0, 8.4, -.3).gable(0xb8603a, 4.6, 6.4, 3.7, 0, 12.4, -2.2, { turned: true, wall: CREAM, over: .55, edge: t });
    for (const p of [-2.25, -1.15, 0, 1.15, 2.25]) K.box(t, .17, 4, .08, p, 8.4, 1.04); for (const y of [8.4, 9.7, 12.2]) K.box(t, 4.6, .2, .09, 0, y, 1.04); for (const s of [-1, 1]) K.bar(t, [s * 2.2, 8.6, 1.05], [s * 1.2, 9.7, 1.05], .15, .08).bar(t, [s * 1.2, 12.4, 1.05], [s * .5, 14.4, 1.05], .15, .08).bar(t, [s * 2, 7.4, .1], [s * 2, 8.5, 1], .2); K.bar(t, [0, 12.4, 1.05], [0, 15.6, 1.05], .16, .08).bar(t, [-1.3, 13.8, 1.05], [1.3, 13.8, 1.05], .16, .08);
    for (const s of [-1.7, -.58, .58, 1.7]) K.window([s, 9.95, 1.02], [1, 0], [0, 1], .75, 1.5, { trim: 0xece6d8 }); K.at(); }
  // foyer front: three white double doors and the name of the house
  const a = -149 * Math.PI / 180, n = [Math.cos(a), Math.sin(a)], u = [-n[1], n[0]], c = [377.6, 738.4]; for (const s of [-1, 1.2, 3.4]) K.window([c[0] + u[0] * s, H.y + 2.7, c[1] + u[1] * s], u, n, 1.6, 2.4, { door: GLASS, trim: 0xd9d5cc });
  K.text(0xf6f3ea, 'KLUBHAUS THALE', [c[0] + u[0] * 6.4 + n[0] * .15, H.y + 6, c[1] + u[1] * 6.4 + n[1] * .15], [-u[0], -u[1]], .95);
  return K.done();
}

// Spa: a high glazed hall towards the river between flat wings
function therme() {
  const K = paint(), wall = 0xf4f4f0, grey = 0x7d8488, timber = 0xa9774a;
  const H = K.survey('therme', { edge: 0xd8d8d2, thick: .35, wall: w => {
    if (w.y1 > 12) return { c: 0x59626a, rows: [.3, 3.1, 5.9].map(y => ({ y, h: 2.6, w: 1.85, bay: 1.95, pad: .3, trim: 0x4b5359, cross: false })).concat({ y: 8.7, h: 2.6, w: 1.85, bay: 1.95, pad: .3, trim: 0x4b5359, cross: false }) };
    if (w.y1 > 9) return { c: wall, rows: [{ y: .9, h: 1.7, w: 1.7, bay: 4.2, trim: grey }, { y: 6.1, h: 1.2, w: 1.5, bay: 1.8, trim: grey, cross: false, pad: 5 }] };
    return { c: wall, rows: [{ y: 1, h: 1.9, w: 2.1, bay: 3, trim: grey }] };
  }, roof: p => p.y > 12 ? null : p.y > 10 ? 0xa9b0b5 : 0x8a7a63 });
  { const p = H.R.find(p => Math.max(...p.map(q => q[1])) > H.y + 12), m = [0, 2].map(k => p.reduce((s, q) => s + q[k], 0) / p.length); K.roof(0x8d99a4, p.map(q => [m[0] + (q[0] - m[0]) * 1.16, q[1] + .1, m[1] + (q[2] - m[1]) * 1.16]), 0xb9c0c5, .4); } // the wide wing of a roof over the glass hall
  // sauna pavilion above the river
  { const P = [[-159, 272], [-149.4, 274.8], [-153.6, 289.4], [-163.4, 286.4]], y = Math.max(...P.map(p => ground(...p))), O = [[-161, 270], [-147.4, 274], [-152.6, 291.4], [-165.6, 287.4]]; K.walls(P, y, y + 3.1, { c: wall, rows: [{ y: .3, h: 2.4, w: 1.8, bay: 2.1, pad: .4, trim: 0x4b5359 }] }).slab(0xe9e9e4, O, y + 3.1, y + 3.5, 0x8a7a63).poly(0xe9e9e4, O.map(p => [p[0], y + 3.1, p[1]])); }
  // timber canopy at the entrance
  const y = ground(-90, 203); for (let i = 0; i < 6; i++) K.bar(timber, [-90 - i * .75, y + 4.4, 197.5 + i * 2.4], [-83 - i * .75, y + 5, 199.5 + i * 2.4], .22, .4); for (const [x, z] of [[-83.6, 199.8], [-85.6, 206.2], [-86.9, 210.6]]) K.bar(timber, [x, y - .5, z], [x, y + 4.9, z], .3); K.bar(timber, [-83.3, y + 4.7, 198.8], [-87.4, y + 4.7, 212.1], .25, .3);
  // pools outside
  for (const [x, z, w, d, t] of [[-127, 227, 13, 8, 28], [-132, 290, 10, 7, -17]]) { const g = Math.max(...[[-5, 0], [5, 0], [0, 4], [0, -4], [0, 0]].map(q => ground(x + q[0], z + q[1]))); K.at(x, g, z, t).box(0xcfcabd, w + 2.4, 1.6, d + 2.4, 0, -1.4).box(0x4fa6bd, w, .1, d, 0, .16).at(); }
  return K.done();
}

// Central-Theater, the cinema opposite the station
function central() {
  const K = paint(), stone = 0xa86e52, plaster = 0xb9b5ab;
  const H = K.survey('central', { edge: 0x7d3a2e, wall: w => {
    if (w.y1 > 11) return { c: plaster, foot: [stone, 2.6], bands: [[0xd9d5ca, 7.6, 7.9, .12], [0xd9d5ca, 2.6, 2.8, .1]], rows: [{ y: .5, h: 1.7, bay: 2.9, trim: WHITE, skip: (i, m) => faces(w, 175) && i === m - 1 }, { y: 3.4, h: 1.7, w: 1.15, bay: 2.3, trim: WHITE }, { y: 5.7, h: 1.6, w: 1.15, bay: 2.3, trim: WHITE }, { y: 8.4, h: 1.4, w: 1, bay: 2.9, trim: WHITE }] };
    return { c: 0xc7c0b0, foot: [stone, 1], rows: [{ y: 2.2, h: 1.4, bay: 3.2, trim: WHITE }] };
  }, roof: p => p.up > .985 ? 0x8f8c86 : TILE });
  const x = 229.6, z = 93, y = H.y; K.box(plaster, 1.1, 5, 4.4, x - .3, y + 2.8, z).box(0xd9d5ca, 1.4, .25, 4.8, x - .3, y + 7.8, z); for (const q of [3.4, 5.7]) for (const s of [-1.3, 0, 1.3]) K.window([x - .86, y + q, z + s], [0, 1], [-1, 0], .95, 1.6, { trim: WHITE });
  for (const s of [-1.1, 1.1]) K.window([x - .1, y + .1, z + s], [0, 1], [-1, 0], 1.5, 2.2, { door: 0x5b3a2a, trim: 0xd9d5ca });
  K.box(0x2f3a44, .16, .9, 5.8, x - 1, y + 2.35, z).text(0xf3d27a, 'CENTRAL THEATER', [x - 1.12, y + 2.62, z - 2.55], [0, 1], .42);
  return K.done();
}

// Wendhusen Abbey: the medieval tower with its two red gables, the half-timbered house and the yard
function kloster() {
  const K = paint(), blue = 0x3f9a94, white = 0xf0ece0;
  K.survey('kloster', { edge: 0x8d3d2c, wall: w => {
    if (w.y1 > 16 || w.y0 > 6.9 || w.L < 7.5 && w.z < -293 && w.x < 1846 && Math.abs(Math.abs(w.az) - 54) < 3) return { c: white, rows: [{ y: 13.4, h: 1.5, w: .75, bay: 2.6, arch: true, trim: 0xb9ab93 }, { y: 9.6, h: 1.1, w: .6, bay: 5, arch: true, trim: 0xb9ab93 }, { y: 17.9, h: 1, w: .6, bay: 9, arch: true, trim: 0xb9ab93, pad: 0, n: 1 }] };
    if (w.y1 < 4) return { c: 0xb8a888 };
    return { c: 0xefe4c8, foot: [STONE, 1], beams: { c: 0x6d4a36, y: 3.4, step: 1.35, rail: 1.7 }, rows: [{ y: 1.3, h: 1.3, bay: 2.8, trim: WHITE, shut: blue }, { y: 4.4, h: 1.3, bay: 2.8, trim: WHITE, shut: blue }] };
  }, roof: p => p.y > 17 ? 0xb2452f : 0x9a4433 });
  K.survey('klosterWing', { edge: 0x9a4a2e, wall: () => ({ c: 0xa85b44, foot: [STONE, .8], rows: [{ y: 1.4, h: 1.5, bay: 3, trim: WHITE, shut: blue }, { y: 4.4, h: 1.4, bay: 3, trim: WHITE, shut: blue }] }), roof: 0xc0643f });
  K.survey('klosterHouse', { edge: 0x8d3d2c, wall: () => ({ c: 0xe9dcc0, foot: [STONE, .8], rows: [{ y: 1.2, h: 1.4, bay: 3, trim: WHITE }, { y: 4, h: 1.4, bay: 3, trim: WHITE }] }), roof: 0xa9503a });
  for (const n of ['klosterBarn', 'klosterYard']) K.survey(n, { edge: 0x8d3d2c, wall: () => ({ c: 0xb8a888, foot: [STONE, .6], rows: [{ y: 1.6, h: .9, w: .7, bay: 4.4, trim: 0x8c7f68, cross: false }] }), roof: 0xa9583f });
  return K.done();
}

// Ferienhausdorf Thale. Outlines are mapped, ridge heights measured; which house has which colour is assumed.
const LANES = [[5, -165, -173.3, -162.5, -181.3, -153.3, -185.8, -130, -191.7, -120, -203.3, -106.7, -236.7, -101.3, -255, -104.2, -265.8, -115.8, -270.3], [5, -31.7, -318.3, -63.3, -285.8, -76.7, -276.3, -86.7, -272.7, -123.3, -271, -135, -265.8, -150, -254.7, -171.7, -226.7, -183.3, -208.3, -182.5, -198.3, -176.7, -190.8, -163.3, -183.3], [5, -186.7, -201.3, -200, -202.5, -225, -214.2, -231.7, -213.3, -250, -195, -259.2, -178.3, -265, -161.7], [5, -230, -214.7, -222.5, -235, -205, -251.7, -180, -276.7, -160.8, -290.3, -138.3, -268], [4, -248.3, -187.5, -230, -178, -238.3, -161.7, -249.2, -139.2], [5, -165, -173.3, -170.8, -165, -180, -146.7, -186.7, -128.3]];
const COATS = [0xe0b54a, 0x6e9a58, 0x3f6f9e, 0x9cc3d8, 0x8b2f2c, 0x2f3236, 0xe0b54a, 0x9cc3d8, 0x8b2f2c, 0x6e9a58];
function village() {
  const K = paint(), roof = 0x45484c, trim = WHITE, deck = 0x9a8b74;
  VILLAGE.forEach(([x, z, L, , turn, ridge], i) => {
    const tall = ridge > 5, c = COATS[(i * 7 + (i >> 2)) % COATS.length], w = 6.5, porch = 2.2, l = 8.9, e = tall ? 3.95 : 2.35, rise = ridge - e, y = Math.max(...[[0, 0], [3, 4], [-3, 4], [3, -4], [-3, -4]].map(q => ground(x + q[0], z + q[1]))) + .1; if (Math.abs(turn) < 45) turn += 90;
    K.at(x, y, z, turn > 0 ? turn - 90 : turn + 90); const b = -.75, s0 = b - l / 2, s1 = b + l / 2; // here the ridge runs along z and the terrace lies at +z, as on the aerial photo
    K.box(0x8d8a84, w + .1, 3.2, l + .1, 0, -3, b).box(deck, w, 2.2, porch + .4, 0, -2.05, s1 + porch / 2); const P = [[-w / 2, s0], [w / 2, s0], [w / 2, s1], [-w / 2, s1]];
    P.forEach((p, k) => { const q = P[(k + 1) % 4]; K.quad(c, [p[0], .2, p[1]], [q[0], .2, q[1]], [q[0], e, q[1]], [p[0], e, p[1]]); }); K.gable(roof, w, l + porch, rise - .2, 0, e, b + porch / 2, { turned: true, over: .45, edge: 0xe9e7e0 }); for (const g of [s0, s1]) K.tri(c, [-w / 2, e, g], [w / 2, e, g], [0, ridge - .2, g]);
    for (const [px, pz] of P) K.box(trim, .16, e - .2, .16, px, .2, pz); for (const g of [-1, 1]) K.box(trim, .15, e, .15, g * (w / 2 - .15), 0, s1 + porch - .15); // white corner boards and posts
    for (const g of [-1, 1]) { const u = [0, 1], n = [g, 0]; for (const s of [-2.8, .2, 2.7]) K.window([g * w / 2, .95, b + s], u, n, s ? 1 : .7, 1.15, { trim }); if (tall) for (const s of [-2.6, 2.4]) K.window([g * w / 2, 2.75, b + s], u, n, .8, .85, { trim, cross: false }); }
    for (const s of [-1.75, .3]) K.window([s, .15, s1], [1, 0], [0, 1], 1.5, 2, { trim }); K.window([2.2, .15, s1], [1, 0], [0, 1], .95, 2, { trim, door: 0xefece4 }); for (const s of [-1.5, 1.5]) K.window([s, .95, s0], [1, 0], [0, -1], 1, 1.1, { trim });
    if (tall) { K.box(deck, w - .3, .16, porch - .2, 0, 2.7, s1 + porch / 2 - .1); for (const s of [-1.1, 1.1]) K.window([s, 2.95, s1], [1, 0], [0, 1], 1.3, 1.9, { trim }); K.window([0, 3.6, s0], [1, 0], [0, -1], 1.3, 1.2, { trim }); K.box(trim, w - .3, .08, .08, 0, 3.75, s1 + porch - .25); for (let q = -3; q <= 3.01; q += .4) K.box(trim, .05, .95, .05, q, 2.8, s1 + porch - .25); K.box(0x54585c, .4, 1, .4, 1.2, ridge - .8, b - 1); }
    else for (let q = -3; q <= 3.01; q += 1.5) if (Math.abs(q) > 1) K.box(trim, 1.3, .07, .07, q * .85, .95, s1 + porch - .2);
  });
  K.at(); K.survey('reception', { edge: 0x6d3a2e, wall: () => ({ c: 0xe7d9b8, foot: [STONE, .7], rows: [{ y: 1.1, h: 1.4, bay: 2.9, trim: WHITE }, { y: 4, h: 1.3, bay: 2.9, trim: WHITE }] }), roof: p => p.up > .985 ? 0x8f8c86 : 0x8d5a4b });
  K.survey('factory', { edge: 0x6d6f72, wall: () => ({ c: 0xd9d4c6, rows: [{ y: 1.6, h: 1.8, w: 2.4, bay: 4.6, trim: 0x8b8d90 }] }), roof: 0x6c7075 });
  // sports court and playground
  const flat = (c, P, up) => { const y = Math.max(...P.map(p => ground(...p))) + up; K.slab(c, P, y - 3, y); return y; }, y = flat(0x4f8a5f, [[-113.5, -318.5], [-91, -334.5], [-78, -309], [-102, -297]], .15); K.bar(0xe9ede6, [-101, y + .04, -326.5], [-90, y + .04, -303], .1, .04); flat(0xd8c49a, [[-142, -289], [-120, -307], [-113.5, -300], [-137, -284]], .1); flat(0xd8c49a, [[-150, -225], [-141, -222], [-137, -219], [-142, -214.5], [-149, -216]], .1);
  const g = K.done(); g.add(bands(LANES, std(0xa3a09a), .14)); return g;
}

// first year each is shown; earlier stages are not modelled
const LIST = [[2026, rathaus], [1912, klubhaus], [2026, therme], [1944, central], [0, kloster], [2026, village], [2026, leisure], [2026, theatre], [0, rampart], [1912, hexentanz], [2026, witches], [1912, walpurgis], [1912, rosstrappe]];
export async function sights(root, pause) { for (const [y, make] of LIST) { const g = make(); g.name = make.name; g.userData.y = y; g.traverse(o => { if (o.isMesh) { o.matrixAutoUpdate = false; o.updateMatrix(); } }); root.add(g); await pause(); } }
