// The early works, 1686 to 1886. What stood here is known only from texts: a furnace fed from the top, a finery forge with
// two bellows, stamps and hammers, all driven by the Hammergraben. Shapes and places are a reconstruction after
// water-powered ironworks of the time, not a record of Thale.
import * as THREE from './vendor/three.js';
import { M, ribbon, rng, frame } from './build.js';
import { kit, mat, C } from './houses.js';
import { L, beam, lay, heap, man, cart, horse } from './life.js';
import { ground } from './terrain.js';
import { forest } from './trees.js';

const E = { stone: mat(0x8f8675), stoneDark: mat(0x6f6759), plank: mat(0x7d6246), beam: mat(0x553f2c), shingle: mat(0x6b6156), shingle2: mat(0x5d544b), clay: mat(0xcdb891), white: mat(0xe5dcc6), tile: mat(0x8a4f3b), water: mat(0x5b93ab, { roughness: .2 }), earth: mat(0x85704f), grass: mat(0x7f8f55), log: mat(0x8a6a47), cut: mat(0xc9a877), char: mat(0x2b2929), glow: new THREE.MeshStandardMaterial({ color: 0xff8a3a, emissive: 0xff5a10, emissiveIntensity: 1.6 }), pot: mat(0x2f4f8f, { roughness: .3 }), pot2: mat(0xf0ece0, { roughness: .3 }), linen: mat(0xc9bb9b), brown: mat(0x6a4e37), grey: mat(0x6d6a62) };
const D = 180 / Math.PI;
// timber framing on the outside of a w × h × d box
const studs = (K, w, h, d, x, z, step = 2.4, y = 0, sides = 'nsew') => { for (const s of sides) { const al = s === 'n' || s === 's', len = al ? w : d, o = (al ? d : w) / 2 * (s === 's' || s === 'e' ? 1 : -1), n = Math.round(len / step), put = (u, yy, a, b) => al ? K.box(E.beam, a, b, .18, x + u, y + yy, z + o) : K.box(E.beam, .18, b, a, x + o, y + yy, z + u); for (let i = 0; i <= n; i++) put(-len / 2 + len * i / n, 0, .24, h); for (const q of [0, h * .5, h - .22]) put(0, q, len + .2, .22); for (const e of [-1, 1]) { const a = e * len / 2, b = a - e * len / n; al ? beam(K, E.beam, [x + a, y + .1, z + o], [x + b, y + h * .5, z + o], .1) : beam(K, E.beam, [x + o, y + .1, z + a], [x + o, y + h * .5, z + b], .1); } } };
const house = (K, w, d, h, x, z, { wall = E.clay, roof = E.shingle, rise = d * .55, base = .8, turned = false } = {}) => { K.box(E.stone, w + .3, base, d + .3, x, 0, z).box(wall, w, h - base, d, x, base, z).gable(roof, w, d, rise, x, h, z, turned, E.plank, .7); studs(K, w, h - base, d, x, z, 2.2, base); K.windows(w, h - base, d, x, z, { floors: h > 5 ? 2 : 1, bay: 2.6, ww: .8, wh: .9, y: base, trim: E.beam, skip: (s, f, i) => (i + f) % 2 === 0 }); };
const people = (K, l) => l.forEach(([x, z, d, a], i) => man(K, x, z, d, [E.linen, E.brown, E.grey][i % 3], { hat: E.brown, arm: a || 0 }));
const logs = (K, x, z, n, len = 4, r = .22) => { for (let j = 0; j < 4; j++) for (let i = 0; i < n - j; i++) { lay(K, E.log, r, len, x, r + j * r * 1.75, z + (i - (n - j) / 2) * r * 2.05, 'x', r, 8); lay(K, E.cut, r * .85, len + .06, x, r + j * r * 1.75, z + (i - (n - j) / 2) * r * 2.05, 'x', r * .85, 8); } };
const barrow = (K, m, x, z) => { K.box(E.plank, 1.1, .4, .8, x, .45, z); K.box(m, 1, .25, .7, x, .8, z); lay(K, E.beam, .28, .1, x + .8, .3, z, 'z'); for (const s of [-.35, .35]) beam(K, E.beam, [x - 1.5, .7, z + s], [x + .8, .4, z + s], .04); };
// a water wheel that turns about local z
function wheel(r, w) { const K = kit(); for (const s of [-1, 1]) K.geo(E.beam, new THREE.TorusGeometry(r, .11, 6, 28), 0, 0, s * w / 2); for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12, g = new THREE.BoxGeometry(.65, .07, w); g.rotateZ(a + .5); K.geo(E.plank, g, Math.cos(a) * (r - .15), Math.sin(a) * (r - .15), 0); } for (let i = 0; i < 4; i++) { const g = new THREE.BoxGeometry(r * 2, .16, .16); g.rotateZ(i * Math.PI / 4); for (const s of [-1, 1]) { const q = g.clone(); K.geo(E.beam, q, 0, 0, s * w / 2); } } lay(K, E.beam, .26, w + 3.4, 0, 0, 0, 'z', .26, 10); return K.done(); }

// Frame of the works: local x runs down the Hammergraben, z away from the river
const AT = [-104, -72, 71];
export function hammerworks(b) {
  const g = new THREE.Group(), cut = new THREE.Group(), stacks = new THREE.Group(), shell = new THREE.Group(); frame(g, b); g.rotation.y = AT[2] / D; shell.add(cut); g.add(shell);
  const K = kit();
  // hammer mill: open front so that the tail hammers and the hearth show
  K.box(E.stone, 24.4, 1, .5, 0, 0, -7).box(E.stone, .5, 4.6, 11, -12, 0, -1.5).box(E.stone, .5, 4.6, 11, 12, 0, -1.5).box(E.plank, 24, 3.6, .25, 0, 1, -7).box(E.earth, 24, .12, 11, 0, 0, -1.5); studs(K, 24, 4.6, 0, 0, -7.15, 2.4, 0, 'n');
  for (let i = 0; i <= 5; i++) { K.box(E.beam, .34, 4.6, .34, -12 + i * 4.8, 0, 4); if (i < 5) for (const s of [0, 1]) beam(K, E.beam, [-12 + (i + s) * 4.8, 3.4, 4], [-12 + (i + s) * 4.8 + (s ? -1.2 : 1.2), 4.6, 4], .11); } K.box(E.beam, 24.4, .34, .34, 0, 4.6, 4).box(E.beam, 24.4, .34, .34, 0, 4.6, -7).gable(E.shingle, 24, 11, 6, 0, 4.8, -1.5, false, E.plank, 1).box(E.shingle2, 5, .2, 2.4, 0, 11.9, -1.5).box(E.plank, 4.4, 1.2, .2, 0, 10.7, -.5).box(E.plank, 4.4, 1.2, .2, 0, 10.7, -2.5);
  // finery hearth with hood, and the two bellows
  K.box(E.stoneDark, 3.4, 1.1, 2.8, -8, 0, -3).box(E.glow, 1.6, .14, 1.2, -8, 1.1, -2.6).box(E.stone, 3, 1.4, 2.4, -8, 3, -3.2).box(E.stone, 1.7, 9.2, 1.7, -8, 4.2, -3.6).box(E.stoneDark, 2, .3, 2, -8, 13.4, -3.6); for (const z of [-4.6, -3.2]) K.prism(E.brown, [[z - .6, .6], [z - .6, 1.7], [z + .6, 1.7], [z + .6, .6]], 2.4, -11, .1);
  // two tail hammers on their camshaft
  for (const x of [-1, 5.5]) { K.box(E.stoneDark, 1.2, .8, 1.2, x, 0, 1.5).box(L.iron, .6, .4, .6, x, .8, 1.5).box(L.hot, .8, .08, .4, x, 1.2, 1.5); beam(K, E.log, [x, 1.75, 1.7], [x, 1.35, -2.8], .15); K.box(L.iron, .5, .8, .55, x, 1.35, 1.5); for (const s of [-.6, .6]) K.box(E.beam, .35, 2.6, .35, x + s, 0, -.6); K.box(E.beam, 1.6, .3, .35, x, 2.6, -.6); } lay(K, E.log, .32, 11, 3, 1.1, -3.2, 'x', .32, 10);
  // plate sheets, tongs bench, water butt
  for (let i = 0; i < 6; i++) K.box(L.iron, 1.4, .06, .9, 9.6, .1 + i * .08, 2.4 - (i % 2) * .15); K.box(E.plank, 2.6, .12, .8, 9.6, .8, -4).cyl(E.plank, .5, .9, -5, 0, 1.6);
  // furnace of 1686: charged from the top across a timber bridge
  const F = kit(); F.loft(E.stone, 7.6, 7.6, 5.2, 5.2, 8.4, 24, 0, -1.5).box(E.stoneDark, 5.6, .5, 5.6, 24, 8.4, -1.5).cyl(E.stoneDark, 1.5, 1.4, 24, 8.9, -1.5, 1.3, 14).cyl(E.glow, 1.1, .1, 24, 10.25, -1.5); for (const y of [2.4, 5.2]) F.box(E.beam, 7.6 - y * .28, .25, 7.6 - y * .28, 24, y, -1.5); F.box(E.char, 2, 2, .3, 24, 0, 2.2).box(E.glow, .9, .7, .34, 24, .1, 2.24).box(E.sand || E.earth, 5, .12, 4.4, 24, .02, 5); for (let i = 0; i < 5; i++) F.box(i ? L.iron : E.glow, .35, .12, 3, 22.4 + i * .8, .12, 5.2);
  for (let i = 0; i < 5; i++) for (const z of [-2.6, -.4]) F.box(E.beam, .25, 8.6 - i * 1.7, .25, 28 + i * 2.6, 0, z); { const a = Math.atan2(8.4, 13), l = Math.hypot(8.4, 13), q = new THREE.BoxGeometry(l, .2, 2.4); q.rotateZ(-a); F.geo(E.plank, q, 27 + 6.4, 8.7 - 4.2, -1.5); for (const z of [-2.7, -.3]) beam(F, E.beam, [27, 9.7, z], [39.8, 1.4, z], .07); } F.box(E.beam, .2, 3, 7, 19, 0, 5).box(E.beam, .2, 3, 7, 29, 0, 5); F.gable(E.shingle, 10, 7, 2.4, 24, 3, 6, false, null, .5); house(F, 7, 5, 3.4, 15.6, -4.6, { wall: E.plank });
  heap(F, E.char, 1.6, 1.1, 34, 5, 0, 1.2); barrow(F, L.ore, 33, 2.4); people(F, [[27, 6.4, 180, 1], [21, 7, 30], [35, 3.4, 170], [30.4, .9, 180]]);
  // stamp mill: four stamps in their frame
  K.box(E.stone, 8, .7, 6, -23, 0, -3.5); studs(K, 8, 4, 6, -23, -3.5, 2, .7, 'nw'); K.box(E.plank, 8, 4, .2, -23, .7, -6.4).box(E.plank, .2, 4, 6, -27, .7, -3.5); for (const x of [-27, -19]) K.box(E.beam, .3, 4.7, .3, x, 0, -.6); K.gable(E.shingle, 8, 6, 3.4, -23, 4.7, -3.5, false, E.plank, .8); for (let i = 0; i < 4; i++) K.box(E.log, .32, 3.6, .32, -24.8 + i * .9, .9 + (i % 2) * .5, -2).box(L.iron, .4, .5, .4, -24.8 + i * .9, .6 + (i % 2) * .5, -2); for (const y of [1.9, 3.7]) K.box(E.beam, 5, .3, .7, -23.4, y, -2); lay(K, E.log, .25, 7, -23, 2.3, -3, 'x', .25, 8);
  // launder that carries water to the wheels
  for (let x = -40; x < 14; x += 4.5) for (const z of [-11.2, -9]) K.box(E.beam, .22, 4.7, .22, x, 0, z); K.box(E.plank, 55, .12, 1.7, -13, 4.7, -10.1).box(E.water, 55, .12, 1.4, -13, 5.05, -10.1); for (const z of [-10.95, -9.25]) K.box(E.plank, 55, .7, .1, -13, 4.7, z);
  cut.add(K.done()); const fur = F.done(); cut.add(fur);
  const wheels = [[-23, 2.1, 1.2], [-3, 2.2, 1.4], [6, 2.2, 1.4]].map(([x, r, w]) => { const o = wheel(r, w); o.position.set(x, 2.25, -10.1); cut.add(o); return o; });
  g.userData = { b, shell, cut, back: new THREE.Group(), stacks, furnace: fur, wheels, spin: t => wheels.forEach((o, i) => { o.rotation.z = -t * (.7 + i * .08); }) }; return g;
}

// 1835: the enamel works of J. C. Bennighaus. Only its founding is documented
export function enamelworks(b) {
  const g = new THREE.Group(), cut = new THREE.Group(), shell = new THREE.Group(), K = kit(); frame(g, b); shell.add(cut); g.add(shell);
  K.box(E.stone, 42.4, 1, 14.4).box(E.white, 42, 6.4, 14, 0, 1, 0).gable(E.tile, 42, 14, 6.4, 0, 7.4, 0, false, E.white, .7).windows(42, 6.4, 14, 0, 0, { floors: 2, bay: 3, ww: 1.2, wh: 1.6, y: 1, trim: C.stone, skip: (s, f, i) => s === 's' && !f && i % 5 === 2 }); for (const x of [-13.8, 1.2, 13.2]) K.box(E.beam, 2.2, 2.7, .3, x, .3, 7.05); K.box(C.stone, 42.2, .25, 14.2, 0, 4.2, 0); for (let i = 0; i < 6; i++) K.dormer(E.white, E.tile, -17 + i * 6.8, 8.2, 6.2, 's', 1.6, 1.7, 3);
  for (const x of [-9, 3, 15]) K.box(C.brick, 1.8, 7, 1.8, x, 10.5, -2).box(C.brickDark, 2.1, .4, 2.1, x, 17.5, -2);
  K.box(C.brick, 9, 3.6, 7, 25.6, 0, -1).gable(E.tile, 9, 7, 2.4, 25.6, 3.6, -1, false, C.brick, .4).box(E.char, .2, 1.6, 1.5, 30.15, .6, -1).box(E.glow, .25, .8, .9, 30.15, .8, -1);
  // pots drying on racks and packed in straw
  for (let r = 0; r < 3; r++) { const x = -12 + r * 9; for (const y of [.9, 1.8]) K.box(E.plank, 6, .08, 1, x, y, 12); for (const q of [-3, 0, 3]) for (const s of [-.45, .45]) K.box(E.beam, .1, 2, .1, x + q, 0, 12 + s); for (let i = 0; i < 16; i++) K.cyl((i + r) % 3 ? E.pot2 : E.pot, .22, .3, x - 2.6 + (i % 8) * .74, (i > 7 ? 1.88 : .98), 12, .27, 10); }
  for (let i = 0; i < 5; i++) K.box(E.plank, 1.4, .9, 1, 15 + i * 1.7, 0, 10.5).box(L.straw, 1.2, .16, .8, 15 + i * 1.7, .88, 10.5); cut.add(K.done());
  g.userData = { b, shell, cut, back: new THREE.Group(), stacks: new THREE.Group() }; return g;
}

export function early() {
  const root = new THREE.Group(), add = (from, to, o) => { o.userData.y = [from, to]; root.add(o); return o; }, rn = rng(1686);
  // pond above the works, filled by the Hammergraben, with its dam and sluice
  { const K = kit().at(...AT), P = new THREE.Shape(); for (let i = 0; i <= 26; i++) { const a = i / 26 * Math.PI * 2, r = 1 + .09 * Math.sin(a * 3 + 1), x = -58 + Math.cos(a) * 17 * r, z = -8 + Math.sin(a) * 9.5 * r; i ? P.lineTo(x, -z) : P.moveTo(x, -z); } const w = new THREE.ShapeGeometry(P); w.rotateX(-Math.PI / 2); K.geo(E.water, w, 0, .32, 0); const bank = new THREE.TorusGeometry(1, .085, 5, 36); bank.rotateX(Math.PI / 2); bank.scale(18.5, 7, 11); K.geo(E.grass, bank, -58, .1, -8);
    K.prism(E.earth, [[-16, 0], [-14, 1.8], [-3, 1.8], [-1, 0]], 3, -40, 0, 0).box(E.beam, .4, 3.6, .4, -40, 0, -11.6).box(E.beam, .4, 3.6, .4, -40, 0, -8.6).box(E.beam, .5, .35, 4, -40, 3.6, -10.1).box(E.plank, .2, 1.6, 2.4, -40, 1.2, -10.1).box(E.beam, .2, 2, .2, -40, 2.6, -10.1); add(1686, 1861, K.done()); }
  const road = l => ribbon(l, 3.6, L.dirt, .16); add(1686, 1862, road([[-40, 120], [-46, 60], [-60, 10], [-84, -40], [-88, -80], [-70, -130], [-30, -190]])); add(1686, 1862, road([[-60, 10], [-30, -20], [20, -40], [90, -30]])); add(1686, 1862, road([[-86, -60], [-93, -66], [-97, -72]]));
  // charcoal burners, ore and wood
  { const K = kit(); K.at(...AT); heap(K, L.ore, 3.2, 1.9, -22, 6.5, 0, 1.2); heap(K, L.ore, 2.2, 1.3, -16.5, 8, 0); heap(K, E.char, 3, 1.8, 3, 15, 0, 1.3); logs(K, -8, 13, 9); logs(K, 12, 16, 8); logs(K, 12, 21.5, 7); barrow(K, E.char, -2, 9); house(K, 12, 7, 4.2, -30, 15, { wall: E.plank }); K.at(-104, -72, 71);
    for (const [x, z, r] of [[44, 26, 4], [56, 20, 4.6], [58, 33, 3.6]]) { const d = new THREE.SphereGeometry(r, 16, 7, 0, Math.PI * 2, 0, Math.PI / 2); d.scale(1, .72, 1); K.geo(E.char, d, x, 0, z); const c = new THREE.SphereGeometry(r * 1.03, 16, 7, 0, 5, .5, Math.PI / 2 - .5); c.scale(1, .72, 1); K.geo(E.earth, c, x, 0, z).cyl(E.char, .5, .5, x, r * .7, z); beam(K, E.log, [x + r, 0, z], [x + r * .25, r * .8, z], .08); } logs(K, 47, 16, 7, 2.6, .14); { const h = new THREE.ConeGeometry(2.2, 3.4, 9); K.geo(E.shingle2, h, 50, 1.7, 39); }
    K.at(...AT); people(K, [[-1, 2.9, 90, 1], [5.5, 3, 90, 1], [-6, -1.6, 180, 1.1], [-19, 1.5, 200], [-15, 6, 20], [2, 11, 260], [9, 12.6, 40, 1.1], [15, 13.6, 200], [52, 27, 300], [49, 34, 140], [-37, -4, 90]]);
    K.at(-87, -52, 100); cart(K, E.char); K.at(-52, 32, 125); cart(K, E.log, true); K.at(0, 0); people(K, [[-84, -47, 90], [-54, 36, 120], [-56, 28, 300]]); add(1686, 1862, K.done()); }
  // dwellings of the smiths; fields and fences
  const homes = (l, o) => { const K = kit(); l.forEach(([x, z, d, w = 9]) => { K.at(x, z, d); house(K, w, 6.5, 4.6, 0, 0, o); K.box(C.brickDark, .8, 2.6, .8, w * .22, 7, 0); for (let i = 0; i < 9; i++) { K.box(E.plank, .12, 1, .12, -w / 2 + i * w / 8, 0, 8); } K.box(E.plank, w, .1, .08, 0, .75, 8).box(E.plank, w, .1, .08, 0, .4, 8).box(E.earth, w - 1, .08, 2.6, 0, 0, 5.9); for (let i = 0; i < 7; i++) K.box(E.grass, .4, .4, 2.2, -w / 2 + 1 + i * (w - 2) / 6, .05, 5.9); }); return K.done(); };
  add(1686, 1819, homes([[-54, -20, 60], [-40, -88, 75, 8], [-30, -112, 60]], { roof: E.shingle }));
  add(1820, 1862, homes([[-24, -8, 32, 12], [-6, -20, 25, 12], [14, -28, 15, 12], [36, -30, 5, 12]], { wall: E.white, roof: E.tile, rise: 3.6 }));
  // axle forge of about 1830 with its stock of axles, wheels and a carriage
  { const K = kit().at(-66, -112, 71); K.box(E.stone, 22, 4.6, 10).gable(E.tile, 22, 10, 5, 0, 4.6, 0, false, E.stone, .6).windows(22, 4.6, 10, 0, 0, { floors: 1, bay: 3.4, ww: 1.6, wh: 1.9, trim: C.stone, skip: (s, f, i) => s === 's' && i === 2 }).box(E.beam, 2.8, 3.2, .3, -1.8, 0, 5.05); for (const x of [-7, 6]) K.box(C.brick, 1.5, 5, 1.5, x, 7, -1).box(C.brickDark, 1.8, .3, 1.8, x, 12, -1); for (let j = 0; j < 4; j++) for (let i = 0; i < 9; i++) K.box(L.iron, 1.9, .1, .1, 6 + (j % 2) * 2.4, .1 + (j > 1 ? .28 : 0), 7.4 + i * .28); for (let i = 0; i < 5; i++) { const t = new THREE.TorusGeometry(.6, .06, 5, 16); t.rotateY(.3); K.geo(E.beam, t, -8.4 + i * .5, .66, 7.2); } people(K, [[3.4, 8, 20, 1], [9, 11, 200], [-5, 8.6, 160]]); add(1830, 1862, K.done());
    const Q = kit().at(-42, -36, 28); cart(Q, E.plank); Q.at(-34, -52, 10); cart(Q, L.straw); Q.at(0, 0); people(Q, [[-62, -45, 20], [-56, -44, 190, 1.1], [-47, -45, 10], [-66, -44, 200], [-38, -34, 25], [-41, -41, 200], [-22, 2, 60], [-70, 40, 90], [-67, 41, 260]]); add(1835, 1862, Q.done()); }
  // woods that still reached the works
  const trees = add(1686, 1836, new THREE.Group()), wood = (n, test, from, to) => { const l = []; let k = 0; while (l.length < n && k++ < 9000) { const x = -120 + rn() * 520, z = -420 + rn() * 480; if (!test(x, z)) continue; const v = rn(); l.push([x, z, 9 + rn() * 9, v < .5 ? 'oak' : v < .85 ? 'beech' : 'birch']); } return add(from, to, forest(l, ground)); }; root.remove(trees);
  const land = (x, z) => z > -4.1 * (x + 60) * .55 - 170 && z > -430 && x + z * -.05 > -100 && Math.hypot(x + 74, z + 70) > 66 && Math.abs((x + 76) * .3 + (z - 69)) > 14 && Math.hypot(x + 50, z - 50) > 70;
  const lane = [[-40, 120], [-46, 60], [-60, 10], [-84, -40], [-88, -80], [-70, -130], [-30, -190], [-60, 10], [-30, -20], [20, -40], [90, -30]], clear = (x, z) => lane.every((p, i) => { const q = lane[i + 1]; if (!q || i === 6) return true; const dx = q[0] - p[0], dz = q[1] - p[1], t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (z - p[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(p[0] + t * dx - x, p[1] + t * dz - z) > 9; });
  wood(640, (x, z) => (land(x, z) || x > -70 && z > -70 && z < 40 && Math.hypot(x + 50, z - 50) > 30) && Math.hypot(x + 84, z + 70) > 58 && clear(x, z), 1686, 1800); { const near = (x, z) => Math.hypot(x + 84, z + 70), inland = (x, z) => x > -70 && x + z * .4 > -84 && Math.hypot(x + 40, z + 100) > 14 && Math.hypot(x + 54, z + 20) > 12; wood(70, (x, z) => near(x, z) > 46 && near(x, z) < 95 && inland(x, z) && clear(x, z), 1686, 1800); const K = kit(); let n = 0, k = 0; while (n < 70 && k++ < 4000) { const x = -90 + rn() * 110, z = -130 + rn() * 150; if (near(x, z) < 34 || near(x, z) > 80 || !inland(x, z) || !clear(x, z)) continue; const r = .22 + rn() * .25; K.cyl(E.log, r * 1.2, .5, x, 0, z, r, 8).cyl(E.cut, r * .9, .02, x, .5, z, r * .9, 8); n++; } add(1686, 1800, K.done()); } wood(300, (x, z) => land(x, z) && Math.hypot(x + 20, z + 60) > 105 && !(z > -70), 1801, 1862);
  return { root, show(y, on) { root.visible = on && y <= 1862; root.children.forEach(o => { o.visible = y >= o.userData.y[0] && y <= o.userData.y[1]; }); } };
}
