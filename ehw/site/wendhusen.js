// Kloster Wendhusen as it stands today: the tower, the half-timbered house wrapped around it, the brick house and the farm buildings.
// Outlines, heights and roofs are surveyed (sights-data.js). The windows of the tower's west front are measured on a photo taken straight
// on, everything else follows photos by eye. What stood here before 1541 is in wendhusen-past.js, the story in wendhusen-tour.js.
import { ground } from './terrain.js';
import { paint, faces } from './sights-kit.js';

// The yard has its own frame: origin in the middle of the tower, x = east along the axis of the church, z = south, y = 0 at the foot of the tower
export const AT = [1833.8, -301.6], TURN = -35.5, W = 2.9, L = 7.6, TOP = 17.35; // half the depth and half the length of the tower, height of its walls
const rad = TURN * Math.PI / 180, cos = Math.cos(rad), sin = Math.sin(rad);
export const spot = (x, z) => [AT[0] + x * cos + z * sin, AT[1] - x * sin + z * cos], FOOT = ground(...AT) - .05;
export const yard = K => K.at(AT[0], FOOT, AT[1], TURN);
export const PLASTER = 0xefe8d2, QUOIN = 0xa3967f, TILE = 0xb4553a, RUBBLE = 0x9d8b72, WHITE = 0xf3f1ea;
const BLUE = 0x4c9c9c, RED = 0x6b2426, CREAM = 0xf1e0b0, FRAME = 0xcdb684, BRICK = 0xa3826b;

export const south = [[1, 0], [0, 1]], west = [[0, 1], [-1, 0]], east = [[0, -1], [1, 0]], north = [[-1, 0], [0, -1]]; // along the wall, outwards
export function quoins(K, x, z, y0, y1) { for (let i = 0, y = y0; y < y1 - .3; i++, y += .42) { const a = i % 2 ? .75 : .4, b = i % 2 ? .4 : .75; K.box(i % 3 ? QUOIN : 0xb3a78f, a, .36, b, x - Math.sign(x) * (a / 2 - .05), y, z - Math.sign(z) * (b / 2 - .05)); } }
// west front, from the photo: [metres south of the middle, height, width, height of the opening, kind]
export const FRONT = [
  [-4.8, 15.2, .5, 1.25, 'arch'], [-.15, 14.9, 1.35, 1.6, 'big'], [4.4, 15.2, .5, 1.25, 'arch'],
  [-4.9, 12.2, .8, 1.6, 'big'], [-.2, 12.4, .5, 1.25, 'arch'], [4.4, 12.2, .85, 1.4, 'blind'],
  [-5, 9.2, .3, .6, 'slit'], [.7, 9.1, .95, .8, 'slit'], [5.1, 9.1, .6, .9, 'arch'],
  [-5.1, 5.5, .5, 1, 'arch'], [-.3, 5.5, .5, 1, 'arch'], [3.8, 3.7, 1.2, 2.2, 'niche'],
  [-4.9, .7, .7, .7, 'slit'], [3.9, 1.1, .6, .9, 'blind']
];
export function front(K, list) {
  for (const [z, y, w, h, kind] of list) {
    if (kind === 'blind' || kind === 'niche') { const x = -W - .05; for (const s of [-1, 1]) K.box(QUOIN, .1, h, .13, x, y, z + s * w / 2); K.box(QUOIN, .1, .13, w + .13, x, y, z); if (kind === 'blind') K.box(QUOIN, .1, .13, w + .13, x, y + h, z); else { for (let i = 0; i < 6; i++) { const a = i * Math.PI / 6, b = a + Math.PI / 6, q = t => [x, y + h + Math.sin(t) * w / 2, z + Math.cos(t) * w / 2]; K.bar(QUOIN, q(a), q(b), .13, .1); } } }
    else K.window([-W, y, z], ...west, w, h, { arch: kind !== 'slit', trim: QUOIN, cross: false, edge: kind === 'big' ? .26 : .14 });
  }
}
export const portal = K => K.window([-W, -.15, -.1], ...west, 1.5, 2, { arch: true, trim: QUOIN, edge: .35, door: 0x3a2a22, cross: false });

// The tower since it became a dwelling: one roof with a cross gable to the west and one to the east
export function tower() {
  const K = yard(paint()), rise = 3.4;
  for (const x of [-W, W]) K.quad(PLASTER, [x, -2, -L], [x, -2, L], [x, TOP, L], [x, TOP, -L]);
  for (const z of [-L, L]) K.quad(PLASTER, [-W, -2, z], [W, -2, z], [W, TOP, z], [-W, TOP, z]);
  K.gable(TILE, 2 * W, 2 * L, rise, 0, TOP, 0, { turned: true, wall: PLASTER, over: .28, edge: 0x5c4a40 });
  K.gable(TILE, 2 * W, 5.4, rise, 0, TOP, 0, { wall: PLASTER, over: .22, edge: 0x5c4a40 });
  for (const x of [-W, W]) for (const z of [-L, L]) quoins(K, x, z, .1, TOP); front(K, FRONT); portal(K);
  K.box(RUBBLE, 1, .9, 5, -W - 1.2, -.5, -5.2).chimney(0x8d5a45, 0, TOP + 2.3, 4.9, 2.2, .75); // low wall beside the portal
  for (const z of [-L, L]) K.window([0, TOP - 1.6, z], ...(z > 0 ? south : north), .42, 1.2, { arch: true, trim: QUOIN, cross: false });
  for (const z of [-4.6, 4.6]) K.window([W, 14.9, z], ...east, .5, 1.3, { arch: true, trim: QUOIN, cross: false });
  K.box(CREAM, 2.5, 2, .7, .2, 12.3, L + .3).hip(TILE, 2.6, .9, .7, .2, 14.3, L + .35, .25, 1.6); for (const x of [-.4, .8]) K.window([x, 12.75, L + .65], ...south, .8, 1.1, { trim: 0x8a7a5c }); // small bay in the south gable
  return K.done();
}

// The house of about 1700 around the tower, and the low brick house at its corner
export function house() {
  const K = paint(), beams = { c: FRAME, y: 0, step: 1.35, rail: 1.75 }, rows = [{ y: 1, h: 1.45, bay: 2.45, trim: 0xdfe5e4, shut: BLUE }, { y: 4.3, h: 1.45, bay: 2.45, trim: 0xdfe5e4, shut: BLUE }];
  K.survey('kloster', { edge: 0x7d4030, wall: w => {
    if (w.y1 < 1 || w.y1 > 16 || w.y0 > 6.9 || faces(w, -144.5, 20) || faces(w, -54.5, 20) && w.x < 1841) return null; // the tower itself
    if (w.y1 < 4 || w.x > 1849) return { c: BRICK, foot: [RUBBLE, .5], rows: [{ y: 1, h: 1.35, bay: 3.4, trim: 0xdfe5e4, shut: BLUE }] };
    return { c: CREAM, foot: [RUBBLE, .3], beams, rows: faces(w, 125.5, 20) ? rows.map((r, i) => i ? r : { ...r, skip: (k, m) => k === (m >> 1) - 1 }) : rows };
  }, roof: p => p.y > 17 || p.y < 1.5 || (p.x - AT[0]) * cos - (p.z - AT[1]) * sin < -2 ? null : p.y < 8 ? 0xc4623f : 0xa5503a });
  yard(K); const a = L, b = 10.85, x = -W; K.quad(0x85705f, [x, -2, a], [x, -2, b], [x, 5.3, b], [x, 5.3, a]).wall([[x, 5.3, a], [x, 5.3, b], [x, 7.2, b], [x, 7.2, a]], { c: CREAM, beams: { c: FRAME, y: 5.3, step: 1.4, rail: 1.7 } }, 0, 0); // brick side towards the yard
  K.roof(0xa5503a, [[x - .4, 6.95, a], [x - .4, 6.95, b + .55], [x + 1.3, 9.6, b - 1.5], [x + 1.3, 9.6, a]], 0x7d4030);
  for (const y of [.9, 3.5]) K.window([x, y, 9.3], ...west, .95, 1.4, { trim: 0xdfe5e4, shut: BLUE });
  K.window([3.4, .1, 10.95], ...south, 1.25, 2.6, { door: 0x7fa3b5, trim: 0xdfe5e4 }); for (const s of [-1, 1]) K.window([3.4 + s * 1.25, .9, 10.95], ...south, .5, 1.5, { trim: 0xdfe5e4, cross: false });
  return K.done();
}

// The farm of the manor: barns of rubble stone with dark red gates, and a half-timbered house by the road
export function estate() {
  const K = paint(), slits = { y: 4.7, h: 1.2, w: .8, bay: 6.5, trim: QUOIN, door: RED }, stone = { c: RUBBLE, rows: [slits, { ...slits, y: 1.4, h: 1, bay: 8 }] };
  K.survey('klosterWing', { edge: 0x7d4030, wall: () => stone, roof: 0xb9583c });
  yard(K); K.window([-8.3, 0, -7.55], ...south, 3, 2.9, { door: RED, trim: QUOIN, arch: true }); K.window([-6.9, 5.3, -7.55], ...south, 1, 1.7, { door: 0x4e3a2e, trim: QUOIN }); K.at();
  K.survey('klosterHouse', { edge: 0x7d4030, wall: () => stone, roof: 0xb9583c });
  K.survey('klosterBarn', { edge: 0x7d4030, wall: w => w.y0 > 5 ? { c: 0xe3d6b8, beams: { c: 0x7a5f48, y: 6, step: 1.8, rail: 1.8 } } : stone, roof: 0xb4543a });
  K.survey('klosterYard', { edge: 0x7d4030, wall: () => ({ c: WHITE, foot: [RUBBLE, 2.2], beams: { c: 0x8a7461, y: 3.2, step: 1.5, rail: 1.8 }, rows: [{ y: 1, h: 1.3, bay: 3, trim: WHITE }, { y: 4.2, h: 1.4, bay: 2.8, trim: WHITE }] }), roof: 0xb9583c });
  return K.done();
}
