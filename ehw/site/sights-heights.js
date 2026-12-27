// Buildings on the Hexentanzplatz and the Roßtrappe; see sights.js for how they are made and what is known.
// The Bergtheater (2025) and the witches' village (2024) are newer than the survey: they are traced from the aerial photo of May 2026,
// heights are measured in the surface model of 13 August 2024, when the new stands of the theatre already stood.
import * as THREE from './vendor/three.js';
import { ground } from './terrain.js';
import { paint, faces, rad, GLASS } from './sights-kit.js';

const WHITE = 0xf3f1ea, CONCRETE = 0xc2beb4, TIMBER = 0x5a4334, LARCH = 0x8b6a4c, ROCK = 0x99907f, ROCKS = 0x857c6d, STEEL = 0x50565c, SHINGLE = 0x77726c, WINE = 0x7d3433;
const inset = (P, d) => { const A = P.reduce((s, p, i) => { const q = P[(i + 1) % P.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0), k = A > 0 ? d : -d, L = P.map((p, i) => { const q = P[(i + 1) % P.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]), u = [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; return [[p[0] - u[1] * k, p[1] + u[0] * k], u]; }); return P.map((p, i) => { const [a, u] = L[(i + L.length - 1) % L.length], [b, v] = L[i], c = u[0] * v[1] - u[1] * v[0]; if (Math.abs(c) < .05) return b; const t = ((b[0] - a[0]) * v[1] - (b[1] - a[1]) * v[0]) / c; return [a[0] + u[0] * t, a[1] + u[1] * t]; }); };
const top = P => Math.max(...P.map(p => ground(...p)));

/* ---------- Harzer Bergtheater, rebuilt and reopened in May 2025 ---------- */
// its rows and scenery are shared with the earlier stages in theatre-past.js
export function bowl(K) {
  const X = -309, Z = 998, at = (R, a, y) => [X + R * Math.cos(a * rad), y, Z + R * Math.sin(a * rad)];
  const rise = R => R < 50 ? 231.85 + (R - 28) * .47 + (R - 28) ** 2 * .0053 : 244.85 + (R - 50) * .58, from = 157.5, to = R => 210 - (R - 29) * .3;
  const arc = (c, R, r, y, h, a0, a1) => { const n = Math.max(1, Math.round((a1 - a0) / 3.5)); for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * i / n, b = a0 + (a1 - a0) * (i + 1) / n; K.top(c, at(R, a, y + h), at(R, b, y + h), at(r, b, y + h), at(r, a, y + h)); K.quad(c, at(R, a, y), at(R, b, y), at(R, b, y + h), at(R, a, y + h)); } }; // top and front of a curved step
  const aisles = R => [from + .3, 172.5, 187.5, to(R) - .3], gap = R => .75 / R / rad;
  const row = (R, deep, y, bench, light) => { arc(light ? 0xd6d2c8 : CONCRETE, R, R + deep, y - 1.6, 1.6, from, to(R)); const A = aisles(R), g = gap(R); for (let i = 0; i < 3; i++) { arc(bench, R + .42, R + .86, y + .38, .1, A[i] + g, A[i + 1] - g); arc(light ? 0xb9b5ab : 0x3d2f27, R + .5, R + .52, y, .38, A[i] + g, A[i + 1] - g); if (!light) arc(bench, R + .84, R + .9, y + .55, .34, A[i] + g, A[i + 1] - g); } };
  return { at, rise, from, to, arc, row, aisles, gap };
}
// The side stand to the north: 14 straight rows on one plane that meets the main stand, with shared stairs in between.
// At its outer edge it stands on a wall high above the old slope. raw: without benches, as on the building site
export function sideStand(K, { at, rise, to }, raw) {
  const A = [-353.3, 964.3], B = [-361.3, 975.2], C = [-341, 977.9], D = [-339.3, 976.4], n = [-.7593, -.6508], u = [-n[1], n[0]]; // corners; uphill; along the rows
  const S = p => (p[0] + 350) * n[0] + (p[1] - 972) * n[1], level = s => 244.32 + s * .6555, first = -9.1, step = 1.12, rows = 14, last = first + rows * step;
  // the part of the outline between two lines across the slope
  const strip = (lo, hi) => { let P = [A, B, C, D]; for (const [v, k] of [[lo, 1], [hi, -1]]) { const Q = []; P.forEach((p, i) => { const q = P[(i + 1) % P.length], a = (S(p) - v) * k, b = (S(q) - v) * k; if (a >= 0) Q.push(p); if (a * b < 0) Q.push([p[0] + (q[0] - p[0]) * a / (a - b), p[1] + (q[1] - p[1]) * a / (a - b)]); }); P = Q; } return P; };
  const flat = (P, y) => { if (P.length > 2) K.top(CONCRETE, ...P.map(p => [p[0], y, p[1]])); };
  // where a line along the rows, at s, enters and leaves the stand
  const ends = s => { const P = strip(s - .02, s + .02), t = P.map(p => p[0] * u[0] + p[1] * u[1]); return [Math.min(...t), Math.max(...t)]; };
  const on = (s, t) => { const c = -350 * n[0] + 972 * n[1] + s; return [u[0] * t + n[0] * c, u[1] * t + n[1] * c]; };
  flat(strip(-99, first), level(first) - .7);
  for (let i = 0; i < rows; i++) {
    const s = first + i * step, y = level(s), [a, b] = ends(s), p = on(s, a), q = on(s, b); const P = strip(s, i === rows - 1 ? 99 : s + step), near = P.filter(p => Math.abs((C[0] - B[0]) * (p[1] - B[1]) - (C[1] - B[1]) * (p[0] - B[0])) < .01); flat(P, y); if (near.length > 1) K.quad(0xb9b5ab, [near[0][0], y - .75, near[0][1]], [near[1][0], y - .75, near[1][1]], [near[1][0], y, near[1][1]], [near[0][0], y, near[0][1]]); K.quad(CONCRETE, [p[0], y - .75, p[1]], [q[0], y - .75, q[1]], [q[0], y, q[1]], [p[0], y, p[1]]);
    if (!raw) { const [c, d] = ends(s + .6), e = on(s + .6, c + .15), f = on(s + .6, d - 1.5); if (d - c > 2.2) K.bar(0xa9a499, [e[0], y + .4, e[1]], [f[0], y + .4, f[1]], .44, .1).bar(0x8f8b82, [e[0], y + .18, e[1]], [f[0], y + .18, f[1]], .1, .36); }
  }
  // shared stairs, from the wall of the plaza down to the lowest rows
  const inner = R => { for (const [p, q] of [[B, C], [C, [-334.6, 982.4]]]) { let a = 0, b = 1; const r = t => Math.hypot(p[0] + (q[0] - p[0]) * t + 309, p[1] + (q[1] - p[1]) * t - 998); if (R > r(0) || R < r(1)) continue; for (let i = 0; i < 20; i++) { const m = (a + b) / 2; if (r(m) > R) a = m; else b = m; } return [p[0] + (q[0] - p[0]) * a, p[1] + (q[1] - p[1]) * a]; } return null; };
  for (let R = 30.5; R < 57.4; R += .5) { const a = inner(R), b = inner(R + .5); if (!a || !b) continue; const y = Math.min(248, rise(R)) - .02, p = at(R, to(R) - 1, y), q = at(R + .5, to(R + .5) - 1, y); K.top(0xb9b5ab, p, q, [b[0], y, b[1]], [a[0], y, a[1]]).quad(CONCRETE, [p[0], y - .5, p[2]], [a[0], y - .5, a[1]], [a[0], y, a[1]], p); if (R < 38) continue; const c = [a[0], y - .9, a[1]], d = [b[0], y - .5, b[1]]; K.quad(0xb9b5ab, c, d, [b[0], y + .1, b[1]], [a[0], y - .1, a[1]]).top(CONCRETE, c, d, [b[0] + 1, y - .5, b[1] - 1.4], [a[0] + 1, y - .9, a[1] - 1.4]); } // closed underneath, where the two flights of steps do not meet exactly
  // outer walls down to the ground, a low parapet and the railing on it
  const E = [[-333.4, 983.8], [-334.6, 982.4], C, D, A, B]; for (let i = 0; i < 5; i++) { const [p, q] = [E[i], E[i + 1]], l = Math.hypot(q[0] - p[0], q[1] - p[1]), m = Math.max(1, Math.round(l / 2)), y = p => Math.min(level(last - step), i > 1 ? level(S(p)) : rise(Math.hypot(p[0] + 309, p[1] - 998))) + .3; for (let j = 0; j < m; j++) { const v = t => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], a = v(j / m), b = v((j + 1) / m), f = Math.min(ground(...a), ground(...b)) - 2; K.quad(CONCRETE, [a[0], f, a[1]], [b[0], f, b[1]], [b[0], y(b), b[1]], [a[0], y(a), a[1]]); K.bar(CONCRETE, [a[0], y(a) - .15, a[1]], [b[0], y(b) - .15, b[1]], .22, .4).bar(STEEL, [a[0], y(a) + .9, a[1]], [b[0], y(b) + .9, b[1]], .06).bar(STEEL, [a[0], y(a), a[1]], [a[0], y(a) + .9, a[1]], .05); } }
}
// round tower, gates and ragged walls beside the stage; Y: height of the stage
export function ruins(K, Y) {
  const wall = (a, b, h, w = .9, y = Y) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 1.3)); for (let i = 0; i < n; i++) { const t = (i + .5) / n, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, q = Math.abs(Math.sin(x * 12.9 + z * 78.2)) * .55; K.at(x, y - 4, z, Math.atan2(-(b[1] - a[1]), b[0] - a[0]) / rad).box(i % 2 ? ROCK : ROCKS, l / n + .02, h + 4 + q, w); } K.at(); }; // ragged top like a ruin
  const gate = (x, z, turn, w, h, y) => { K.at(x, y, z, turn); for (const s of [-1, 1]) K.box(ROCK, 1.1, h + 4, 1.3, s * (w / 2 + .55), -4, 0); for (let i = 0; i < 7; i++) { const a = (i + .5) / 7 * Math.PI, r = w / 2 + .35; K.box(i % 2 ? ROCKS : ROCK, .85, .8, 1.3, r * Math.cos(a), h - .4 + r * Math.sin(a) * .8, 0, [0, 0, a + Math.PI / 2]); } K.at(); };
  const N = Y + 1.2; K.slab(ROCKS, [[-341, 963.5], [-332.5, 964], [-329.5, 972], [-337, 973.5]], N - 9, N, 0x9d8d78); K.cyl(ROCK, 2.3, 10, -339.4, N - 4, 965.6, 2.1, 14).cyl(ROCKS, 2.45, .5, -339.4, N + 6, 965.6, 2.45, 14); for (let i = 0; i < 8; i++) K.at(-339.4, N + 6.5, 965.6, i * 45).box(ROCK, .8, .7, .45, 0, 0, 2.15).at(); for (const q of [.5, 2.4]) K.window([-339.4 + 2.2 * Math.cos(q), N + 3, 965.6 + 2.2 * Math.sin(q)], [-Math.sin(q), Math.cos(q)], [Math.cos(q), Math.sin(q)], .5, 1.3, { arch: true, trim: ROCKS, cross: false });
  wall([-337.4, 965.8], [-334.6, 968.4], 4.6, .9, N); gate(-333.2, 969.8, -45, 2.2, 2.7, N); wall([-331.8, 971.2], [-330, 974], 3.4, .9, N); gate(-317, 989.6, -8, 2.6, 3.4, Y); wall([-320.6, 989.1], [-318.9, 989.3], 5.4, 1, Y); wall([-315, 990], [-313.6, 991.4], 4.4, 1, Y);
}
export function backstage(K) {
  K.survey('theatreHall', { edge: 0x6b7075, wall: () => ({ c: 0x8d9296, rows: [{ y: 1.6, h: 1, w: 1.8, bay: 5, trim: 0x5b6064 }] }), roof: 0x7d8388 });
  for (const [x, z, w, d] of [[-382, 951, 13, 10], [-368, 960, 13, 9]]) { const g = ground(x, z) + .2, t = 35, c = Math.cos(t * rad), s = Math.sin(t * rad), P = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [x + a * w / 2 * c + b * d / 2 * s, z - a * w / 2 * s + b * d / 2 * c]); K.walls(P, g, g + 5.4, { c: 0x4a3b33, foot: [CONCRETE, .5], rows: [{ y: 1, h: 1.3, w: 1.1, bay: 2.6, trim: 0xc9c4b8 }, { y: 3.6, h: 1.2, w: 1.1, bay: 2.6, trim: 0xc9c4b8 }] }); K.at(x, g + 5.4, z, t).gable(0x5d6166, w, d, 3.1, 0, 0, 0, { wall: 0x4a3b33, over: .6 }).at(); }
}
export function theatre() {
  const K = paint(), B = bowl(K), { at, rise, from, to, arc, row } = B;
  for (let i = 0; i < 20; i++) { const R = 29 + i * .985; row(R, 1, rise(R), TIMBER, false); } arc(CONCRETE, 48.7, 50.1, rise(48.7) - 2, 2, from, to(49)); for (let i = 0; i < 5; i++) { const R = 50.1 + i * 1.2; row(R, 1.25, rise(R), 0xa9a499, true); }
  // southern side wall of the stand and the railing along it
  for (let R = 29; R < 56; R += 1.5) { const a = from - .2, p = at(R, a, rise(R)), q = at(R + 1.5, a, rise(R + 1.5)); K.quad(ROCK, [p[0], p[1] - 5, p[2]], [q[0], q[1] - 5, q[2]], [q[0], q[1] + .25, q[2]], [p[0], p[1] + .25, p[2]]); K.bar(STEEL, [p[0], p[1] + 1.1, p[2]], [q[0], q[1] + 1.1, q[2]], .06); K.bar(STEEL, p, [p[0], p[1] + 1.1, p[2]], .05); }
  arc(CONCRETE, 28.2, 29.2, rise(28) - 2.5, 2.5, from, to(29));
  sideStand(K, B);

  // square above the stand with the control booth and the kiosks
  const plaza = [[-378, 974.5], [-361.2, 975], [-360.9, 977.2], [-364.6, 984], [-365.6, 993], [-365.4, 1003], [-363.6, 1012], [-361, 1018.5], [-369, 1022], [-383, 1018], [-386, 996]], y = 248.05; K.slab(CONCRETE, plaza, y - 4, y, 0xb7ada0);
  const edge = [[-362, 975], [-364.6, 984], [-365.6, 993], [-365.4, 1003], [-363.6, 1012], [-361, 1018.5]]; edge.forEach((p, i) => { if (i) K.bar(STEEL, [edge[i - 1][0], y + 1.1, edge[i - 1][1]], [p[0], y + 1.1, p[1]], .06); K.bar(STEEL, [p[0], y, p[1]], [p[0], y + 1.1, p[1]], .06); });
  const hut = (x, z, w, d, h, c, roof, turn, rows) => { K.at(); const t = turn * rad, P = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [x + a * w / 2 * Math.cos(t) + b * d / 2 * Math.sin(t), z - a * w / 2 * Math.sin(t) + b * d / 2 * Math.cos(t)]); K.walls(P, y, y + h, { c, rows }); K.at(x, y + h, z, turn).box(roof, w + .9, .25, d + .9).at(); };
  hut(-366.6, 993, 5, 9, 3.4, 0x6a6e70, 0x3b3f43, 0, [{ y: 1.1, h: 1.6, w: 1.9, bay: 2.1, trim: STEEL, pad: .3 }]); hut(-371.6, 981, 2.7, 6, 2.8, WINE, 0x7f8f55, 0, [{ y: 1, h: 1.3, w: 1.5, bay: 2, trim: 0x4a2020 }]); hut(-374, 991, 2.5, 9.5, 2.8, WINE, 0x7f8f55, 0, [{ y: 1, h: 1.3, w: 1.5, bay: 2.2, trim: 0x4a2020 }]); hut(-374.5, 1018.5, 6, 2.5, 2.8, WINE, 0x7f8f55, 0, [{ y: 1, h: 1.3, w: 1.5, bay: 2.2, trim: 0x4a2020 }]);
  hut(-384.3, 1006, 4, 19.5, 3.6, WINE, 0x76808a, 11, [{ y: .1, h: 2.4, w: 1.9, bay: 3.2, trim: 0x4a2020 }]); // entrance and tickets
  backstage(K); // hall of the stage crew and the two dressing-room houses
  { const P = [[-399, 964], [-390, 961], [-383.5, 970], [-392, 978], [-397, 975]], h = top(P); K.slab(0xe4e2dc, P, h - 4, h + 3.3, 0xeceae4); }

  // stage: a level floor, the platform at the stand's foot and the stone scenery
  const Y = 227.2; K.slab(ROCK, [[-332, 988], [-316, 989.5], [-315, 1008], [-331, 1006]], Y - 9, Y, 0x9d8d78).slab(LARCH, [[-335.6, 990], [-331.6, 989.6], [-331.2, 1003.4], [-335.2, 1004]], Y - 3, Y + 1.5, 0x8a6f57); for (const x of [-336.6, -337.9]) K.box(CONCRETE, .5, 2, 12, x, Y + .4 + (-336 - x) * .7, 997);
  const N = Y + 1.2; ruins(K, Y);
  for (const [a, b] of [[[-337, 973.5], [-330, 972.2]], [[-330, 972.2], [-327.5, 984]]]) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(l / 1.1); for (let i = 0; i <= n; i++) { const x = a[0] + (b[0] - a[0]) * i / n, z = a[1] + (b[1] - a[1]) * i / n; K.bar(LARCH, [x, N - 5, z], [x, N + 1.1, z], .14); if (i < n) { const s = a[0] + (b[0] - a[0]) * (i + 1) / n, t = a[1] + (b[1] - a[1]) * (i + 1) / n; K.bar(LARCH, [x, N + .1, z], [s, N + 1, t], .09).bar(LARCH, [x, N + 1, z], [s, N + .1, t], .09); } } K.bar(LARCH, [a[0], N + 1.1, a[1]], [b[0], N + 1.1, b[1]], .16); }
  // curved roof behind the scenery, the screen and the deck at the back
  for (let i = 0; i < 9; i++) { const c = t => { const s = Math.sin(t * Math.PI) * 3.4; return [-330 + 15 * t + s * .81, 967 + 21 * t - s * .58]; }, [a, b] = c(i / 9), [d, e] = c((i + 1) / 9), h = Y + 4.1, o = 2.1, ax = .81, az = -.58; K.top(0xd9d7d0, [a - ax * o, h, b - az * o], [d - ax * o, h, e - az * o], [d + ax * o, h + .7, e + az * o], [a + ax * o, h + .7, b + az * o]); for (const s of [-1, 1]) K.bar(STEEL, [a + ax * o * s, h - 9, b + az * o * s], [a + ax * o * s, h + (s > 0 ? .7 : 0), b + az * o * s], .13); }
  { const P = [[-311.6, 989], [-307, 991.6], [-311, 1012.5], [-315, 1010.5]]; K.slab(LARCH, P, Y - .6, Y - .2, 0x94785c); for (const [x, z] of P.concat([[-311, 1001], [-314, 1000]])) K.bar(STEEL, [x, ground(x, z) - 2, z], [x, Y - .5, z], .25); for (let z = 992; z < 1011; z += 3) K.bar(STEEL, [-307.4 - (z - 992) * .2, Y - .2, z], [-307.4 - (z - 992) * .2, Y + .9, z], .06); K.bar(STEEL, [-307.4, Y + .9, 992], [-311, Y + .9, 1010], .06); }
  K.at(-313.4, Y + .9, 1000, -4).box(0x14181c, .35, 5.2, 12.2).box(0x2b4a5c, .06, 4.8, 11.7, -.21, .2); for (const s of [-5.9, -2, 2, 5.9]) K.bar(STEEL, [.5, -1.2, s], [.5, 5.3, s], .2).bar(STEEL, [.5, 4.6, s], [2.6, -1, s], .14); K.at();
  for (const [x, z, y0, h] of [[-363.6, 979.6, y, 9], [-362.6, 1015.6, y, 9], [-333, 1010.6, rise(29), 11], [-329, 978.5, Y, 13]]) { K.bar(STEEL, [x, y0 - 4, z], [x, y0 + h, z], .28).box(STEEL, .3, .3, 2.6, x, y0 + h - .2, z); for (const s of [-1, 0, 1]) K.box(0xe9e6da, .5, .4, .5, x + .3, y0 + h - .6, z + s); }
  return K.done();
}

/* ---------- hotel, inns and lookout ---------- */
export function hexentanz() {
  const K = paint(), red = 0x8a3b33, wood = 0x4d382c, frame = 0x5b4031;
  K.survey('hexentanz', { edge: 0x5c2f2a, wall: w => {
    if (w.z < 1090 && w.y1 < 6.5 && w.L < 6) return { c: 0x8c9196, rows: [{ y: 2.1, h: 2.5, w: 1.5, bay: 1.7, pad: .25, trim: 0x6d7276 }] };
    if (w.y1 < 6 && w.y0 > .9 && w.L > 9) return { c: 0x8c9196, rows: [{ y: 2.2, h: 2.2, w: 1.7, bay: 1.95, pad: .3, trim: 0x6d7276 }] };
    return { c: WHITE, foot: [0x8b8172, 1.1], bands: w.y0 < 2 ? [[wood, 1.1, 3.9]] : [], rows: [{ y: 1.7, h: 1.5, w: 1.2, bay: 2.5, trim: 0xd9cdb4 }, { y: 4.5, h: 1.4, w: 1.1, bay: 2.5, trim: frame }, { y: 6.9, h: 1.35, w: 1.1, bay: 2.5, trim: frame }, { y: 9.1, h: 1.1, w: 1, bay: 2.7, trim: frame }] };
  }, roof: p => p.up > .985 ? 0x8d9093 : red });
  { const x = -899.6, z = 1099.5, y = ground(x, z); K.walls([[x - 2, z - 3], [x + 1.6, z - 1], [x - .6, z + 3], [x - 4.2, z + 1]], y, y + 2.9, { c: 0x2f6b4c, rows: [{ y: .3, h: 2.2, w: 1, bay: 1.2, pad: .3, trim: 0x2f6b4c }] }).at(x - 1.3, y + 2.9, z, 29).gable(0x2f6b4c, 4.4, 5, 1, 0, 0, 0, { turned: true, wall: GLASS, over: .3 }).at(); }
  K.survey('berghuette', { edge: 0x7d3a2e, wall: () => ({ c: 0xa3937b, foot: [ROCKS, .6], rows: [{ y: 1, h: 1.35, w: 1.2, bay: 3, trim: 0x9c5b41, arch: true }, { y: 3.9, h: .9, w: .9, bay: 4, trim: 0x6b4a35 }] }), roof: 0xb95a3f });
  return K.done();
}
// inns, stalls and the mystery house around the square. When each was built is not known to us
export function plateau() {
  const K = paint();
  K.survey('restaurant', { edge: 0x5b6064, wall: () => ({ c: 0xe3d9c2, foot: [ROCKS, .6], rows: [{ y: 1.1, h: 1.6, w: 1.4, bay: 2.8, trim: WHITE }, { y: 4.3, h: 1.2, w: 1.1, bay: 3.2, trim: WHITE }] }), roof: 0x70767b });
  K.survey('mystery', { edge: 0x6b7075, wall: () => ({ c: 0x6f6a64, rows: [{ y: .5, h: 2.2, w: 1.7, bay: 5.5, trim: 0x46423e, door: 0x3d3733 }] }), roof: 0x9b9d9e });
  for (const [n, c, r] of [['plateauWest', 0xcfc4ae, 0x8f9294], ['plateauNorth', 0x7d6a55, 0x6b7075], ['plateauRed', 0xd8cbb0, 0xa8503a]]) K.survey(n, { wall: () => ({ c, foot: [ROCKS, .5], rows: [{ y: 1.1, h: 1.3, bay: 3.4, trim: WHITE }] }), roof: r });
  return K.done();
}
// Homburgswarte: an open stone lookout on four corner pillars, 1901
export function homburg() {
  const K = paint();
  const H = K.survey('homburg', { edge: 0x8d4a30, wall: () => ({ c: ROCK, foot: [ROCKS, 1.2], rows: [{ y: 1.2, h: 2, w: 1.1, n: 1, arch: true, trim: ROCKS, cross: false }] }), roof: 0xc0663c }), t = Math.min(7, H.at(-195, 831)); if (t > 2) for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) K.box(ROCKS, .5, .3, .5, -195 + a, H.y + t, 831 + b);
  return K.done();
}

/* ---------- Walpurgishalle, 1901 ---------- */
export function walpurgis() {
  const K = paint(), wood = 0x4b2f2e, dark = 0x35211f, bronze = 0x8a6a3a;
  const H = K.survey('walpurgis', { edge: dark, wall: w => ({ c: w.y0 > 3 ? dark : wood, foot: [ROCKS, 1], beams: { c: dark, y: 1, step: 1.1, rail: 1.6, w: .16 }, rows: faces(w, 131) || faces(w, -49) ? [{ y: 2, h: 1.5, w: .9, bay: 2.6, trim: 0x6d4a3a }] : [] }), roof: p => p.up > .985 ? 0x7d7b78 : 0x6e7072 });
  // the front towards the north-west: stone pillars, carved boards, the gate and the head of Wotan above it
  const a = -139 * rad, n = [Math.cos(a), Math.sin(a)], u = [-n[1], n[0]], c = [-453.6, 961.5], q = (s, y, o) => [c[0] + u[0] * s + n[0] * o, H.y + y, c[1] + u[1] * s + n[1] * o];
  for (const s of [-1, 1]) { K.bar(ROCK, q(s * 3.1, -1, .75), q(s * 3.1, 3.6, .75), .85).bar(dark, q(s * 3.1, 3.6, .75), q(s * 3.1, 9.8, .75), .3); K.geo(bronze, new THREE.ConeGeometry(.35, .7, 6), ...q(s * 3.1, 10.1, .75)); let p = null; for (let i = 0; i <= 8; i++) { const t = i / 8, e = q(s * 4.6 * (1 - t), 4.1 + 5 * t - Math.sin(t * Math.PI) * .55, .95); if (p) K.bar(0x6d4136, p, e, .18, .5); p = e; } }
  K.window(q(0, .3, .02), u, n, 2.2, 2.7, { door: 0x5d3a30, trim: dark, arch: true }); K.quad(0x6d4136, q(-2.4, 3.5, .3), q(2.4, 3.5, .3), q(2.4, 4.2, .3), q(-2.4, 4.2, .3)).text(0xe0c68a, 'WALPURGISHALLE', q(2.1, 3.7, .34), [-u[0], -u[1]], .32);
  K.geo(bronze, new THREE.SphereGeometry(.62, 10, 8), ...q(0, 5.9, .55)); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) K.tri(bronze, q(s * .4, 5.7 + i * .2, .5), q(s * (2 - i * .18), 6.1 + i * .38, .45), q(s * .4, 6 + i * .2, .5)); K.tri(bronze, q(-.42, 5.6, .7), q(.42, 5.6, .7), q(0, 4.7, .75));
  return K.done();
}

/* ---------- witches' village, 2024 ---------- */
export function witches() {
  const K = paint(), beam = 0x6a5c4f, slab = 0x9b9a95, coats = [0xb8453a, 0xe0b04a, 0xd9803f, 0x6d9560, 0x5a86a3, 0xe9ddbf];
  const blocks = [[[-860.8, 1130], [-858.6, 1141.5], [-852.2, 1145.8], [-839, 1142], [-839.5, 1135.6], [-848.8, 1138.6], [-853, 1136.4], [-854.6, 1128.2]], [[-855.3, 1155.8], [-853, 1154], [-835, 1146.3], [-833.3, 1152], [-848, 1159], [-849.5, 1160.5], [-849.5, 1165], [-854, 1168], [-856.3, 1163]], [[-868.5, 1170], [-863, 1170], [-859.5, 1174], [-857, 1183], [-853, 1189], [-857.5, 1192], [-863, 1185], [-864, 1179], [-870.5, 1175.5]]];
  const towers = [[-858.3, 1140, -35], [-847.7, 1144.3, 15], [-839.8, 1141.5, 10], [-852.5, 1152.8, 28], [-842, 1148.3, 22], [-855.2, 1162, -80], [-863.5, 1171.3, -20], [-864, 1179.5, 80], [-854.6, 1186.4, -55]];
  let k = 0; for (const P of blocks) {
    const y = Math.max(...P.map(p => ground(...p))) + .05, I = inset(P, .75); K.walls(I, y, y + 3.4, (i, p, q) => { const l = Math.hypot(p[0] - q[0], p[1] - q[1]); return { c: coats[k++ % 6], beams: { c: beam, step: 1.25, rail: 1.65, w: .2 }, rows: [{ y: .15, h: 2.1, w: 1.05, n: 1, trim: 0x5a4a3d, door: 0x7c4a35, pad: 0 }, { y: 1.1, h: 1.1, w: 1.05, bay: 2.4, trim: 0x5a4a3d, skip: (i, m) => m % 2 && i === (m - 1) / 2, sill: 0x5a4a3d }] }; });
    const O = inset(P, -.1), T = inset(P, .55), v = (p, h) => [p[0], y + h, p[1]]; K.top(slab, ...T.map(p => v(p, 3.55))); P.forEach((_, i) => { const j = (i + 1) % P.length; K.top(SHINGLE, v(O[i], 2.95), v(O[j], 2.95), v(T[j], 4), v(T[i], 4)).quad(0x5a4f46, v(T[i], 3.5), v(T[j], 3.5), v(T[j], 4), v(T[i], 4)); }); }
  for (const [x, z, t] of towers) { // small gabled turrets on posts, a little crooked, with a lantern beam
    const y = ground(x, z) + .05, w = 2.9; K.at(x, y, z, t); for (const a of [-1, 1]) K.bar(beam, [a * 1.35, -1, 1.35], [a * 1.25, 3.6, 1.35], .22); K.box(0x5a4638, w, 1.9, w, 0, 3.5, 0, [0, 0, .025]).gable(SHINGLE, w, w, 2, 0, 5.3, 0, { turned: true, wall: 0x4d3b2f, over: .45, edge: beam }); for (let i = -4; i < 5; i++) K.box(0x4d3b2f, .05, 1.8, .04, i * .31, 3.55, w / 2 + .04); K.window([0, 4.2, w / 2 + .02], [1, 0], [0, 1], .8, .85, { trim: beam }); K.bar(beam, [0, 6.3, 1.4], [0, 6.35, 2.7], .14).box(0xf0c25a, .28, .4, .28, 0, 5.7, 2.55).at(); }
  // hall with a shingled tent roof and two peaks (surface heights of August 2024)
  { const Q = [[-896.5, 1166], [-876.8, 1163.8], [-875.4, 1177.6], [-897, 1179.5]], y = Math.max(...Q.map(p => ground(...p))), peaks = [[-891, 1173, 9.4], [-882.9, 1171.4, 8.6]], n = 22, m = 16, g = (s, t) => { const a = [0, 1].map(i => (Q[0][i] * (1 - s) + Q[1][i] * s) * (1 - t) + (Q[3][i] * (1 - s) + Q[2][i] * s) * t), e = Math.min(s * 21, (1 - s) * 21, t * 13.7, (1 - t) * 13.7), b = 2.7 + e * .56; let h = b; for (const p of peaks) { const d = Math.max(0, 1 - Math.hypot(a[0] - p[0], a[1] - p[1]) / 5.2); h = Math.max(h, b + (p[2] - b) * d ** 1.5); } return [a[0], y + h, a[1]]; };
    K.walls(inset(Q, .9), y, y + 3.1, { c: 0x5a4638, foot: [ROCKS, .7], rows: [{ y: .9, h: 1.7, w: 1.7, bay: 2.7, trim: beam }] }); for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) K.top((i * 7 + j * 5) % 3 ? 0x6f7176 : 0x67696e, g(i / n, j / m), g((i + 1) / n, j / m), g((i + 1) / n, (j + 1) / m), g(i / n, (j + 1) / m)); }
  return K.done();
}

// the house that stands on its head, there before the village: photographed in October 2018
export function upside() {
  const K = paint();
  // upside-down house: its floor is on top, the roof points down
  { const x = -830.4, z = 1168.8, y = ground(x, z), w = 7.4, e = 3.7, h = 7.9, P = [[-w / 2, -w / 2], [w / 2, -w / 2], [w / 2, w / 2], [-w / 2, w / 2]]; K.at(x, y, z, 45);
    K.walls(P, e, h, (i) => ({ c: i % 2 ? 0xa9644a : 0xefe8d8, beams: { c: 0x5b3b29, step: 1.25, rail: 1.4, w: .2 }, rows: [{ y: 1.7, h: 1.2, w: 1, bay: 2.3, trim: 0xa8322c, shut: 0x3f7350, sill: null }] }), .01);
    K.box(0x6b7176, w + 1.5, .5, w + 1.5, 0, h, 0).box(0x26384c, w - .4, .1, w - .4, 0, h + .55, 0); for (let i = -3; i <= 3; i++) K.box(0x9fb0bd, .06, .03, w - .4, i * 1, h + .65, 0);
    for (const s of [-1, 1]) { K.quad(0x8c3f33, [-w / 2 - .5, e + .35, s * (w / 2 + .6)], [w / 2 + .5, e + .35, s * (w / 2 + .6)], [w / 2 + .5, .25, 0], [-w / 2 - .5, .25, 0]).quad(0x7a352b, [-w / 2 - .5, e + .1, s * (w / 2 + .3)], [w / 2 + .5, e + .1, s * (w / 2 + .3)], [w / 2 + .5, .45, 0], [-w / 2 - .5, .45, 0]); K.tri(0xefe8d8, [s * w / 2, e, -w / 2], [s * w / 2, e, w / 2], [s * w / 2, .4, 0]); K.window([s * w / 2, 2.2, 0], [0, 1], [s, 0], 1, 1, { trim: 0xa8322c }); for (const q of [-1, 1]) K.bar(0x5b3b29, [s * w / 2 + s * .05, e - .1, q * 3.4], [s * w / 2 + s * .05, .5, 0], .2).bar(0x5b3b29, [s * 3, -.5, q * 3], [s * 1.6, 1.9, q * 1.6], .22); }
    K.box(0x8c3f33, .7, 1.3, .7, 1.8, .9, -1.4).at(); }
  return K.done();
}

/* ---------- Berghotel Roßtrappe ---------- */
export function rosstrappe() {
  const K = paint(), pink = 0xe0a48c, green = 0x3f5244, red = 0x7e3a33, row = (y, o) => ({ y, h: 1.4, w: 1.05, bay: 2.3, trim: WHITE, ...o });
  K.survey('rosstrappe', { edge: 0x5a2f2b, wall: w => w.y0 > 6.5 ? { c: green, rows: [row(9), row(11.2, { h: 1.1 }), row(13.2, { h: 1 })] } : { c: green, foot: [ROCKS, 1.9], bands: [[pink, 1.9, 5.3]], rows: [row(2.8, { h: 1.7, w: 1.2 }), row(6.1), row(8.7), row(11.2, { h: 1.1 })] }, roof: p => p.up > .985 ? 0x8e9092 : red });
  K.survey('rossSaal', { edge: 0x8d4a30, wall: () => ({ c: 0xc9705a, foot: [ROCKS, .8], rows: [row(1.4, { h: 2.1, w: 1.5, bay: 2.4 }), row(5, { h: 1.2, bay: 2.8 })] }), roof: p => p.up > .985 ? 0x8e9092 : 0xc0663c });
  K.survey('rossHaus', { edge: 0x8d4a30, wall: () => ({ c: 0xe9d9bd, foot: [ROCKS, .8], rows: [row(1.4), row(4.6), row(8.2, { h: 1.1 })] }), roof: p => p.up > .985 ? 0x8e9092 : 0xc0663c });
  K.survey('rossShed', { edge: 0x5b6064, wall: () => ({ c: 0xb9b2a4, rows: [row(1.2, { bay: 4 })] }), roof: 0x84898c });
  return K.done();
}
