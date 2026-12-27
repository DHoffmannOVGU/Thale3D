// Two buildings on the heights that the map shows only as boxes: the car park deck on the Hexentanzplatz and the Winzenburg tower on the
// Roßtrappe. Place, size and height come from the map and the state survey, the look is assumed; a photograph from the 1890s shows the
// tower as a plain square shaft. That the large building by the car park is the deck is read from its size and place.
import { ground } from './terrain.js';
import { paint } from './sights-kit.js';

export const DECK = { x: -827, z: 1301, y: 278.4, turn: 214.3, w: 62, d: 34.6, floors: [3.2, 6.4, 9.6] };
export function deck() {
  const K = paint(), { x, z, y, turn, w, d, floors } = DECK, RAW = 0xc2beb4, DARK = 0x50565c, LARCH = 0x9a7a58, PAINT = [0xb8bcc0, 0x2f3437, 0x9c2f2b, 0x355d86, 0xe6e6e2, 0x6d7276]; K.at(x, y, z, turn).box(RAW, w, 3.2, d, 0, -3);
  for (const h of floors) { K.box(RAW, w, .35, d, 0, h - .35); for (const s of [-1, 1]) K.box(LARCH, w, 1.05, .14, 0, h, s * d / 2).box(LARCH, .14, 1.05, d, s * w / 2, h, 0); }
  for (let i = 0; i <= 10; i++) for (const s of [-1, 0, 1]) K.box(i % 10 && s ? DARK : RAW, .4, 9.3, .4, (i / 5 - 1) * (w / 2 - .4), 0, s * (d / 2 - .4)); for (const s of [-1, 1]) K.box(0x8d9296, 5, 12, 5.4, s * (w / 2 + 1.6), 0, s * 9); // stair towers
  const car = (a, h, b, c) => K.box(c, 1.8, .75, 4.3, a, h + .25, b).box(0x23282c, 1.6, .6, 2.3, a, h + 1, b - .2); let k = 5; for (const h of [.2, ...floors]) for (const b of [-14, -4.5, 4.5, 14]) for (let a = -28; a <= 28; a += 2.7) if ((k = k * 16807 % 2147483647) % 10 < 6) car(a, h, b, PAINT[k % 6]);
  return K.at().done();
}
export function winzenburg() {
  const K = paint(), y = ground(-947, 309) - .1, H = 17.6, W = 7, D = 6.4, STONE = 0x99907f, DARK = 0x857c6d, P = [[-W / 2, -D / 2], [W / 2, -D / 2], [W / 2, D / 2], [-W / 2, D / 2]]; K.at(-947, y, 309, 27.5);
  K.walls(P, 0, H, { c: STONE, foot: [DARK, 1.6], bands: [[DARK, 6, 6.3, .1], [DARK, 12, 12.3, .1], [DARK, 17, 17.5, .16]], rows: [{ y: 8.2, h: 1.9, w: .9, n: 1, arch: true, trim: DARK, cross: false }, { y: 13.6, h: 1.9, w: .9, n: 1, arch: true, trim: DARK, cross: false }] }).top(0xa39a8a, ...P.map(p => [p[0], H, p[1]]));
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) K.box(i % 2 ? DARK : STONE, 1.05, 1.5, .5, -W / 2 + .55 + i * 1.965, H, s * (D / 2 - .25)).box(i % 2 ? STONE : DARK, .5, 1.5, 1.05, s * (W / 2 - .25), H, -D / 2 + .55 + i * 1.765);
  K.window([0, .3, D / 2], [1, 0], [0, 1], 1.4, 2.4, { door: 0x3b2f28, trim: DARK, arch: true }); return K.at().done();
}
