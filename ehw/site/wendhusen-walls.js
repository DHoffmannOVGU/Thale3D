// The walls around Kloster Wendhusen, and the plan of the lost church in its lawn. Courses from the map (OpenStreetMap), checked on aerial photos; heights from the length of their
// shadows there, good to about 0.4 m (tools/wendhusen/walls.py). Look of the wall by the road from a photo, the others are assumed alike.
import { ground } from './terrain.js';
import { paint } from './sights-kit.js';
import { yard, spot, FOOT, TURN, W, RUBBLE, QUOIN } from './wendhusen.js';

const BRICK = 0xa2563f, STONES = [RUBBLE, 0x988670, 0xa18f77, 0x96856c], lie = (x, z) => ground(...spot(x, z)) - FOOT;
// height, course in the frame of the yard
const YARD = [2.6, [[-30.1, 27.8], [-10.1, 34.8], [8.3, 32.1], [25.8, 23.5]]], LANE = [2.6, [[32.2, 20.2], [35.8, 18.3], [45.9, 12.8], [51.8, 6.9]]];
const WALLS = [YARD, LANE,
  [2, [[35.8, 18.3], [30.4, 7.4], [29, 7.4]]], [2, [[64.9, -14.2], [70.7, -23.3], [74.9, -30.2], [76.4, -36.2], [75.4, -40.9]]], [2.6, [[75.4, -40.9], [66.4, -51.5], [57.6, -60.8]]],
  [2, [[57.6, -60.8], [37.1, -59], [27.6, -58.5], [3.3, -60], [-8.9, -60.7]]], [2.5, [[-8.9, -60.7], [-21.3, -78.1]]], [1.1, [[-21.3, -78.1], [-46.4, -69.5], [-60.9, -68.7]]],
  [1.8, [[-60.3, -68.7], [-58.3, -41.7]]], [1.8, [[-58.2, -40.1], [-57.7, -33.5], [-53.8, -34.2], [-53.3, -29.6]]], [2.1, [[2.9, -32.6], [3.3, -60]]]];
const ROAD = [2.7, [[-83.1, 10.7], [-79.4, 11.2], [-80.1, 16.2], [-72.1, 18.3], [-66.4, 20.4], [-60.6, 23.1], [-52.1, 27.9], [-24.2, 40.3], [-20, 40.8]]];

// A wall of rubble stone that follows the ground, with a coping
export function masonry(K, h, line, cap = 0x857660, thick = .5) {
  line.slice(1).forEach((q, i) => {
    const p = line[i], l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(l / 2.2)), at = t => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], s = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], o = [-s[1] * thick / 2, s[0] * thick / 2];
    for (let k = 0; k < n; k++) {
      const a = at(k / n), b = at((k + 1) / n), ya = lie(...a), yb = lie(...b), side = (c, m, y0, y1) => { const u = [a[0] + o[0] * m, a[1] + o[1] * m], v = [b[0] + o[0] * m, b[1] + o[1] * m], f = m > 0 ? [u, v, ya, yb] : [v, u, yb, ya]; K.quad(c, [f[0][0], f[2] + y0, f[0][1]], [f[1][0], f[3] + y0, f[1][1]], [f[1][0], f[3] + y1, f[1][1]], [f[0][0], f[2] + y1, f[0][1]]); };
      for (const m of [-1, 1]) { side(0x7f725c, m, -1.6, .35); side(STONES[(k * 3 + i + m + 1) % 4], m, .35, h * .55); side(STONES[(k + i * 2 + 2) % 4], m, h * .55, h); }
      K.bar(cap, [a[0] - s[0] * .06, ya + h, a[1] - s[1] * .06], [b[0] + s[0] * .06, yb + h, b[1] + s[1] * .06], thick + .16, .14);
    }
    for (const [x, z] of [p, q]) K.box(STONES[i % 4], thick, h + 1.55, thick, x, lie(x, z) - 1.6, z); // corners
  });
  return K;
}

export function walls() {
  const K = yard(paint()); for (const w of WALLS) masonry(K, ...w); masonry(K, ...ROAD, BRICK);
  // by the road: the small door beside the barn and two framed boards, then the open drive between two pillars
  const [p, q] = YARD[1], l = Math.hypot(q[0] - p[0], q[1] - p[1]), u = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], n = [-u[1], u[0]], on = (t, y) => { const x = p[0] + u[0] * t + n[0] * .25, z = p[1] + u[1] * t + n[1] * .25; return [x, lie(x + n[0], z + n[1]) + y, z]; };
  K.window(on(1.5, 0), u, n, 1.15, 1.95, { door: 0x6b2426, arch: true, trim: BRICK, edge: .24, cross: false }); for (const t of [5, 9.2]) K.window(on(t, .95), u, n, .85, 1.5, { door: 0xd9dcd2, trim: 0x8c8272, edge: .16, cross: false });
  for (const [x, z] of [YARD[1].at(-1), LANE[1][0]]) K.box(QUOIN, .75, 4.3, .75, x, lie(x, z) - 1.5, z).box(0x857660, .95, .16, .95, x, lie(x, z) + 2.8, z);
  return K.done();
}
// The same ring before the manor was built: closed along the west and south-east, where buildings stand in it today
export const RING = [YARD[1], [...LANE[1], ...WALLS[3][1], ...WALLS[4][1].slice(1), ...WALLS[5][1].slice(1), ...WALLS[6][1].slice(1), ...WALLS[7][1].slice(1), [-58.3, -41.7], [-56, -20], [-57.6, 15.5], [-30.1, 27.8]]];

// Ground plan of the church before 1525: nave from X0 to X1 and HALF to each side, apse of radius R around AX, a little narrower where it
// meets the nave. Its axis lies SHIFT south of the middle of the tower. The museum laid the dug foundations out in the lawn as bands of pale
// stone with gravel between; they are traced from aerial photos. The south side lies under the brick house and is mirrored
export const X0 = W, X1 = 26.9, HALF = 5.4, AX = 32, R = 4.1; const NECK = 3.8, SHIFT = -.3;
export const nave = K => { const [x, z] = spot(0, SHIFT); return K.at(x, FOOT, z, TURN); };
export const arc = (n, r = R) => { const o = Array.from({ length: n - 1 }, (_, i) => { const a = -1.75 + 3.5 * i / (n - 2); return [AX + r * Math.cos(a), r * Math.sin(a)]; }); return [[X1, -(NECK + r - R)], ...o, [X1, NECK + r - R]]; };
// today's lawn
export function plan() {
  const K = nave(paint()), y = (x, z, h) => [x, lie(x, z + SHIFT) + h, z], band = (a, b, w) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / l * w / 2, (b[0] - a[0]) / l * w / 2], m = Math.ceil(l / 1.5); for (let k = 0; k < m; k++) { const p = [a[0] + (b[0] - a[0]) * k / m, a[1] + (b[1] - a[1]) * k / m], q = [a[0] + (b[0] - a[0]) * (k + 1) / m, a[1] + (b[1] - a[1]) * (k + 1) / m]; K.top(k % 2 ? 0xe3dcc8 : 0xd6cdb6, y(p[0] - n[0], p[1] - n[1], .16), y(p[0] + n[0], p[1] + n[1], .16), y(q[0] + n[0], q[1] + n[1], .16), y(q[0] - n[0], q[1] - n[1], .16)); } };
  const half = x => x < X1 ? HALF : x < AX - .7 ? NECK + (R - NECK) * (x - X1) / (AX - .7 - X1) : Math.sqrt(Math.max(0, R * R - (x - AX) ** 2));
  for (let x = 10; x < AX + R - .2; x += .7) for (let z = -1; z < 1; z += .25) { const b = Math.min(x + .7, AX + R - .05), h = half(x + .01), g = half(b - .01); K.top(0xb9ae98, y(x, z * h, .11), y(b, z * g, .11), y(b, (z + .25) * g, .11), y(x, (z + .25) * h, .11)); }
  const r = R - .4, P = arc(18, r), z = HALF - .4; band([10, -z], [X1, -z], .8); band([10, z], [X1, z], .8); band([X1 - .4, -HALF], [X1 - .4, HALF], .7); P.slice(1).forEach((q, i) => band(P[i], q, .8));
  const S = [[55, -17.3], [64.8, -14.4], [54.1, 4.8], [46.5, 4.8]], f = lie(55, -5); yard(K).walls(S, f, f + 3, { c: RUBBLE }, -1.5).roof(0xa9a69f, S.map(([x, z]) => [x, f + 3, z]), 0x77736b, .2); // long flat shed that closes the ring by the road; outline and height from the same photos
  return K.done();
}
