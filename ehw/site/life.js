// Life on the site: roads, works railway, vehicles, material piles, pipe bridges, cranes, flues and people.
// Today's roads follow OpenStreetMap. Everything else here is placed by assumption between the known buildings.
import * as THREE from './vendor/three.js';
import { M, track, ribbon, rng } from './build.js';
import { kit, mat, C } from './houses.js';
import { FROM } from './relief.js';

const L = { cobble: mat(0x857c72), asphalt: mat(0x74736f), dirt: mat(0x9d8a68), coal: mat(0x26262a), ore: mat(0x7d4a35), slag: mat(0x6b645c), sand: mat(0xc2a878), scrap: mat(0x7a5a48), scrap2: mat(0x6d747a), scrap3: mat(0x4b4440), iron: mat(0x54585c), steel: mat(0x9aa3a8, { roughness: .5, metalness: .3 }), hot: mat(0xb4532c), wagon: mat(0x6b4234), wagon2: mat(0x4a4f4c), black: mat(0x222427), red: mat(0xa8352a), orange: mat(0xc7672b), blue: mat(0x2b579a), green: mat(0x44664c), cream: mat(0xe6dcc0), yellow: mat(0xd9a527), pipe: mat(0xa9afae), wood: mat(0x8d6b47), straw: mat(0xc6a95f), horse: mat(0x5b3d29), skin: mat(0xd6a985), work: mat(0x3f5673), work2: mat(0x5a5348), light: mat(0xd8d4c8), dark: mat(0x33363a), enamel: mat(0xf2f1ec, { roughness: .35 }), brick: mat(0x74513f), roof: mat(0x43474b) };
const D = 180 / Math.PI;

/* ---------- parts, all in local metres with x along the vehicle ---------- */
const beam = (K, m, a, b, r = .12) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), g = new THREE.CylinderGeometry(r, r, d.length(), 6); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); const c = A.add(B).multiplyScalar(.5); return K.geo(m, g, c.x, c.y, c.z); };
const lay = (K, m, r, l, x, y, z, axis = 'x', r2 = r, seg = 14) => { const g = new THREE.CylinderGeometry(r2, r, l, seg); axis === 'x' ? g.rotateZ(Math.PI / 2) : g.rotateX(Math.PI / 2); return K.geo(m, g, x, y, z); };
const heap = (K, m, r, h, x, z, rn, long = 1) => { const g = new THREE.ConeGeometry(r, h, 11, 3).toNonIndexed(), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), n = 1 + .16 * Math.sin(X * 3.1 + Z * 2.3 + r) ; p.setXYZ(i, X * n * long, (Y + h / 2) * (Y > h / 2 - .01 ? .84 : 1), Z * n); } g.computeVertexNormals(); return K.geo(m, g, x, .05, z); };
const scrap = (K, w, d, h, rn, x = 0, z = 0) => { const ms = [L.scrap, L.scrap2, L.scrap3]; for (let i = 0; i < w * d * .55; i++) { const u = rn() * 2 - 1, v = rn() * 2 - 1, y = h * (1 - u * u) * (1 - v * v) * rn(), g = new THREE.BoxGeometry(.4 + rn() * 2.2, .12 + rn() * .5, .3 + rn() * 1.1); g.rotateY(rn() * 3); g.rotateZ(rn() - .5); K.geo(ms[i % 3], g, x + u * w / 2, y + .3, z + v * d / 2); } heap(K, L.scrap3, 1, h * .8, x, z, rn); };
export function man(K, x, z, deg = 0, cloth = L.work, { hat = L.dark, y = 0, stride = .22, arm = 0 } = {}) { // about 1.75 m, eight simple parts
  const t = deg / D, c = Math.cos(t), s = Math.sin(t), P = (a, b) => [x + a * c + b * s, z - a * s + b * c], leg = (b, a) => { const [X, Z] = P(a, b), [U, V] = P(0, b); beam(K, L.dark, [X, y, Z], [U, y + .86, V], .1); };
  leg(-.11, stride); leg(.11, -stride); K.cyl(cloth, .2, .62, x, y + .82, z, .25, 8); for (const b of [-.3, .3]) { const [X, Z] = P(0, b), [U, V] = P(arm ? .5 : b * stride * 2, b); beam(K, cloth, [X, y + 1.4, Z], [U, y + (arm || .85), V], .07); }
  K.geo(L.skin, new THREE.SphereGeometry(.135, 8, 6), x, y + 1.6, z).cyl(hat, .15, .09, x, y + 1.67, z, .12, 8); return K;
}
const wheels = (K, xs, r = .48, g = .75) => { for (const x of xs) for (const s of [-1, 1]) lay(K, L.black, r, .14, x, r + .15, s * g, 'z'); };
const wagon = { // two-axle goods wagons
  open(K, load) { K.box(L.black, 8.2, .3, 2.2, 0, 1, 0); wheels(K, [-2.4, 2.4]); for (const s of [-1, 1]) K.box(L.wagon, 8, 1.3, .12, 0, 1.3, s * 1.3).box(L.wagon, .12, 1.3, 2.6, s * 4, 1.3, 0); for (let i = -3; i < 4; i++) for (const s of [-1, 1]) K.box(L.black, .1, 1.35, .1, i * 1.3, 1.25, s * 1.38); K.box(L.wagon, 8, .1, 2.6, 0, 1.3, 0); if (load) for (let i = -1; i < 2; i++) { const g = new THREE.ConeGeometry(1.45, 1, 8); K.geo(load, g, i * 2.4, 2.75, 0); } if (load) K.box(load, 7.7, .8, 2.4, 0, 1.4, 0); },
  box(K) { K.box(L.black, 8.2, .3, 2.2, 0, 1, 0); wheels(K, [-2.4, 2.4]); K.box(L.wagon, 8, 2.3, 2.7, 0, 1.3, 0); K.prism(L.roof, [[-1.5, 0], [-1, .42], [0, .6], [1, .42], [1.5, 0]], 8.3, 0, 3.6, 0); for (const s of [-1, 1]) K.box(L.wagon2, 1.9, 2.1, .1, 0, 1.4, s * 1.4).box(L.black, .1, 2.2, .1, -2.6, 1.35, s * 1.38).box(L.black, .1, 2.2, .1, 2.6, 1.35, s * 1.38); },
  flat(K, load) { K.box(L.black, 9.4, .3, 2.6, 0, 1.05, 0); wheels(K, [-3, 3]); for (let i = -2; i < 3; i++) load === 'tank' ? 0 : K.box(load === 'hot' ? L.hot : L.iron, 1.3, .8, 1.9, i * 1.75, 1.35, 0); if (load === 'tank') { lay(K, L.blue, 1.25, 7, 0, 2.65, 0); for (const x of [-2.4, 2.4]) K.box(L.wood, .4, .7, 2.2, x, 1.35, 0); } },
  tank(K) { K.box(L.black, 8.2, .3, 2.2, 0, 1, 0); wheels(K, [-2.4, 2.4]); lay(K, L.wagon2, 1.2, 7, 0, 2.6, 0); K.cyl(L.wagon2, .45, .5, 0, 3.7, 0); },
};
const steamLoco = K => { K.box(L.black, 7.6, .5, 2.2, 0, 1, 0); wheels(K, [-2, 0, 2], .58); lay(K, L.black, .85, 4.6, 1.3, 2.5, 0); lay(K, L.dark, .88, .3, 3.5, 2.5, 0); K.box(L.black, 4, 1.5, .7, .9, 1.4, 1.05).box(L.black, 4, 1.5, .7, .9, 1.4, -1.05).box(L.black, 2.2, 2.2, 2.5, -2.3, 1.4, 0).box(L.roof, 2.6, .15, 2.8, -2.3, 3.6, 0).box(M.glass, .1, .7, 1.7, -1.17, 2.7, 0).cyl(L.black, .2, 1.3, 3, 3.2, 0, .28).cyl(L.black, .35, .55, 1.2, 3.25, 0); for (const s of [-1, 1]) K.box(L.red, 4.4, .16, .12, 0, .65, s * .95).box(M.glass, 1.1, .7, .1, -2.3, 2.7, s * 1.23); K.box(L.red, .25, .5, 2.4, 3.9, .8, 0).box(L.red, .25, .5, 2.4, -3.9, .8, 0); };
const dieselLoco = K => { K.box(L.black, 8.6, .5, 2.3, 0, .95, 0); wheels(K, [-2.6, 0, 2.6], .52); K.box(L.orange, 4.6, 1.5, 1.7, 1.7, 1.45, 0).box(L.orange, 1.6, 1.3, 1.7, -3.2, 1.45, 0).box(L.orange, 1.9, 2.3, 2.5, -1.4, 1.45, 0).box(L.dark, 2.2, .15, 2.7, -1.4, 3.75, 0).box(M.glass, 2, .7, 2.1, -1.4, 2.85, 0).box(L.cream, 4.62, .22, 1.74, 1.7, 2.2, 0).box(L.yellow, .2, .45, 2.4, 4.4, .85, 0).box(L.yellow, .2, .45, 2.4, -4.4, .85, 0); };
const truck = (K, c = L.green, load = L.coal) => { for (const x of [-2, 2.1]) for (const s of [-1, 1]) lay(K, L.black, .5, .35, x, .5, s * .95, 'z'); K.box(L.dark, 6.6, .25, 1, 0, .75, 0).box(c, 1.7, 1.7, 2.2, 2.4, .85, 0).box(M.glass, .1, .7, 1.9, 3.27, 1.65, 0); for (const s of [-1, 1]) K.box(M.glass, .8, .6, .1, 2.5, 1.7, s * 1.11).box(L.wood, 4.4, .6, .1, -1.1, 1.15, s * 1.1); K.box(L.wood, 4.4, .15, 2.3, -1.1, 1, 0).box(L.wood, .1, .6, 2.2, -3.3, 1.15, 0).box(L.wood, .1, 1, 2.2, 1.1, 1.15, 0); if (load) K.box(load, 4.1, .55, 2, -1.1, 1.15, 0); };
export const horse = (K, x, z = 0, m = L.horse) => { lay(K, m, .36, 1.7, x, 1.2, z, 'x', .34, 8); for (const a of [-.65, .65]) for (const b of [-.18, .18]) K.cyl(m, .07, 1, x + a, 0, z + b, .1, 6); beam(K, m, [x + .75, 1.35, z], [x + 1.25, 1.95, z], .17); beam(K, m, [x + 1.2, 1.95, z], [x + 1.65, 1.7, z], .13); beam(K, L.black, [x - .85, 1.4, z], [x - 1.05, .7, z], .05); };
export const cart = (K, load, two = false) => { for (const x of two ? [-1.1] : [-1.9, 1]) for (const s of [-1, 1]) { K.geo(L.wood, new THREE.TorusGeometry(.6, .06, 5, 14), x, .62, s * .95); for (let i = 0; i < 4; i++) { const g = new THREE.BoxGeometry(1.15, .06, .05); g.rotateZ(i * Math.PI / 4); K.geo(L.wood, g, x, .62, s * .95); } } K.box(L.wood, two ? 2.6 : 4, .12, 1.6, two ? -1.1 : -.5, .85, 0); for (const s of [-1, 1]) { K.box(L.wood, two ? 2.6 : 4, .5, .07, two ? -1.1 : -.5, .95, s * .8); beam(K, L.wood, [.2, .9, s * .4], [4, 1, s * .4], .05); } if (load) K.box(load, two ? 2.4 : 3.7, .5, 1.4, two ? -1.1 : -.5, .97, 0); horse(K, 2.9); };
const piperack = (K, pts, h, pipes = [[-.7, .45], [.5, .3]], m = L.pipe) => { for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); K.at((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, -Math.atan2(b[1] - a[1], b[0] - a[0]) * D); pipes.forEach(([z, r]) => lay(K, m, r, l + r, 0, h + r, z)); K.box(L.dark, l, .15, .15, 0, h - 1, -1).box(L.dark, l, .15, .15, 0, h - 1, 1); const n = Math.max(1, Math.round(l / 10)); for (let k = 0; k <= n; k++) { const x = -l / 2 + l * k / n; K.box(L.dark, .28, h, .28, x, 0, -1.1).box(L.dark, .28, h, .28, x, 0, 1.1).box(L.dark, .25, .25, 2.6, x, h - .25, 0); if (k < n) for (const s of [-1, 1]) beam(K, L.dark, [x, h, s], [x + l / n, h - 1, s], .06); } } };
const gantry = (K, span, len, h) => { for (const s of [-1, 1]) { K.box(L.dark, len, .35, .5, 0, .05, s * span / 2); for (const x of [-3, 3]) { beam(K, L.yellow, [x, .5, s * span / 2], [x * .4, h, s * span / 2], .28); } K.box(L.yellow, 7.4, .6, .8, 0, .4, s * span / 2); } for (const x of [-1.2, 1.2]) K.box(L.yellow, .5, 1.3, span + 7, x, h, 0); for (let z = -span / 2; z < span / 2; z += 3) K.box(L.yellow, 2.4, .15, .2, 0, h + 1.2, z); K.box(L.dark, 3, 1.1, 2.4, 0, h + 1.3, 2).box(L.cream, 1.7, 2, 1.7, 2.4, h - 2.1, -span / 2 + 2.5).box(M.glass, 1.8, .9, 1.5, 2.45, h - 1.3, -span / 2 + 2.5); K.box(L.black, .08, h - 4, .08, 0, 4, 2).cyl(L.dark, 1.1, .6, 0, 3.6, 2); };
const flue = (K, a, b, h = 2.6) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); K.at((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, -Math.atan2(b[1] - a[1], b[0] - a[0]) * D).box(L.brick, l, h, 2.4).box(L.roof, l, .25, 2.7, 0, h, 0); };
const shed = (K, x, z, w, d, h, rot) => { K.at(x, z, rot).box(L.brick, w, h, d).gable(L.roof, w, d, d * .22, 0, h, 0, false, L.brick, .5).windows(w, h, d, 0, 0, { floors: 1, bay: 3.6, ww: 1.8, wh: 2, trim: L.brick, skip: (s, f, i) => s === 'e' && i === 0 }).box(L.dark, .3, 3.2, 3, w / 2, 0, 0).box(L.roof, w * .5, 1, 1.8, 0, h + d * .2, 0); };
const lamp = (K, x, z) => K.cyl(L.dark, .07, 6.5, x, 0, z, .11, 6).box(L.dark, 1.2, .1, .1, x + .5, 6.4, z).box(M.glass, .6, .16, .3, x + 1, 6.25, z);

/* ---------- where things stand ---------- */
// roads of the works: [width, points]; assumed, but close to today's "An der Hütte" streets, which cross the same ground
const ROADS = [
  [6.5, [[0,54],[4,46],[-1,22],[6,4],[4,-40],[28,-68],[62,-74]]], [7, [[258,-14],[212,-26],[160,-62],[110,-72],[62,-74],[64,-110],[72,-170],[74,-225],[78,-258],[130,-262],[173,-256]]],
  [6.5, [[146,-66],[153,-100],[160,-150],[167,-200],[173,-246],[200,-258],[265,-266],[296,-286],[328,-293],[380,-290],[476,-268]]], [5, [[163,-148],[200,-143.5],[246,-137.5],[290,-131.5],[330,-124],[388,-122]]], [5.5, [[78,-258],[128,-265],[139,-300],[131,-340],[143,-372],[122,-384]]], [5, [[-26,32],[-84,-24],[-92,-64],[-88,-92],[-62,-98]]]];
// the street between the eastern halls, before and after they were rebuilt
const EAST = [[5, [[330,-124],[317,-142],[324,-190],[329,-214]]], [6.5, [[270,-8],[272,-60],[284,-128],[298,-190],[318,-284]]]];
const TODAY = [[6, [[-172,41],[-129,62],[-81,94]]], [6.5, [[13,-75],[14,-83],[15,-86],[32,-173],[53,-265],[68,-321],[80,-352],[99,-375],[123,-385],[148,-427],[187,-460]]], [5.5, [[-17,95],[-4,47],[-2,14],[0,-8],[7,-45],[13,-75]]], [5.5, [[-127,-9],[-96,-3],[-2,14]]], [5, [[-96,-3],[-91,-68],[-90,-92],[-83,-126],[-71,-155],[-50,-188],[-29,-215],[3,-258],[17,-267],[53,-265]]], [5, [[13,-75],[-20,-80],[-55,-86],[-90,-92]]], [5.5, [[14,-83],[60,-74],[150,-57],[198,-37],[258,-20],[274,-114],[287,-129],[301,-238],[313,-300]]], [5, [[53,-265],[87,-260],[176,-251],[301,-238]]], [5, [[287,-129],[359,-115],[397,-71],[404,-64]]], [5, [[369,-308],[469,-318],[492,-317]]], [4.5, [[168,-412],[192,-346],[212,-324],[244,-321]]], [4.5, [[258,-20],[302,-3],[333,1],[348,-11],[355,-43],[364,-63]]]];
const LINES = { a: [[243,1],[215,-4],[186,-10],[166,-18],[157,-36],[142,-57],[115,-68],[80,-69],[60,-78],[54,-96],[54,-150],[57,-200]], b: [[403,21],[390,6],[381,-20],[376,-70],[372,-116]], c: [[215,-4],[178,-13],[161,-32],[149,-66],[155,-100],[162,-150],[169,-200],[176,-246],[190,-256],[228,-263],[268,-269]] };
// chimney → the boiler or furnace house built beside it, and the flue between them
const STOKE = [[[275,-236],[290,-235,24,11,8,-7]]];
const FLUES = [[1901,1984,[31,-119],[16,-122]], [1901,1984,[-19,-128],[-6,-130]], [1907,1963,[192.5,-22],[189,-39]], [1963,1992,[195,-359],[182,-350]], [1984,1992,[69,-224],[90,-224]]];

const curve = pts => new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], 0, p[1])), false, 'catmullrom', .35);
const roads = (list, m, y) => { const g = new THREE.Group(); list.forEach(([w, p], i) => g.add(ribbon(p, w, m, y + i * .006))); return g; };
// put a part on a track, s metres from its start
const on = (K, c, s, make, flip) => { const u = THREE.MathUtils.clamp(s / c.getLength(), 0, 1), p = c.getPointAt(u), t = c.getTangentAt(u); K.at(p.x, p.z, -Math.atan2(t.z, t.x) * D + (flip ? 180 : 0), .12); make(K); };

function works(late, crowd = false) { // late: 1950 to 1991, else 1896 to 1949
  const K = kit(), rn = rng(late ? 1985 : 1912), a = curve(LINES.a), b = curve(LINES.b), c = curve(LINES.c), cloth = late ? [L.blue, L.work, L.work2] : [L.work2, L.work, L.dark];
  // standing wagons
  [14, 23].forEach((s, i) => on(K, c, 250 + s, () => wagon.open(K, i ? L.ore : L.coal))); [262 - 170, 271 - 170, 280 - 170].forEach((s, i) => on(K, c, s, () => i === 1 ? wagon.box(K) : wagon.open(K, i ? null : L.scrap))); [60, 69.5, 79].forEach((s, i) => on(K, b, s, () => i === 2 ? wagon.box(K) : wagon.flat(K, late || i ? 'tank' : ''))); on(K, c, 330, () => wagon.tank(K));
  // coal, ore, limestone and scrap north of the steelworks, with the gantry crane over the scrap
  K.at(0, 0); [[112,-322,8,4.6,L.coal],[96,-330,7,4,L.coal],[112,-346,7,4,L.coal],[118,-285,5,3,L.ore],[72,-345,9,3.4,L.slag],[92,-352,8,3,L.slag],[108,-262,4.5,2.6,L.sand],[246,-28,4,2.2,L.sand],[236,-13,3.6,2,L.coal],[-76,-198,4,2.4,L.coal]].forEach(([x, z, r, h, m]) => { if (late && x === 118) return; heap(K, m, r, h, x, z, rn, 1.25); });
  late ? K.at(168, -385, 10) : K.at(100, -290, -35); scrap(K, 26, 11, 3.6, rn, -8, 0); scrap(K, 15, 10, 2.8, rn, 18, 1); for (let i = 0; i < 24; i++) K.box(L.iron, 2.2, .7, .7, -16 + (i % 8) * 2.6, Math.floor(i / 8) * .75, 10.5); if (late) gantry(K, 27, 64, 12);
  // ingots cooling between blooming mill and steelworks, sheet by the rolling mill
  K.at(44, -160, -102.5); for (let i = 0; i < 36; i++) K.box(i % 7 === 2 ? L.hot : L.iron, .7, 1.7, .7, -20 + (i % 18) * 2, 0, i < 18 ? -1 : 1); K.at(84, -57, -9); for (let i = 0; i < 9; i++) K.box(L.wood, 2.4, .15, 1.4, -40 + i * 4.4, 0, 4).box(L.steel, 2.2, .3 + rn() * .9, 1.2, -40 + i * 4.4, .15, 4);
  // baths by the foundry, drums and tanks by the vessel works, crates by the enamel works
  if (late) { K.at(410, -205, -105.7); for (let i = 0; i < 7; i++) { const r = 1.1 + (i % 3) * .45; lay(K, i % 3 ? L.steel : L.blue, r, 6.5, -46 + i * 9, r + .4, i % 2 * 4, 'z'); K.box(L.wood, 2.6, .5, .5, -46 + i * 9, 0, i % 2 * 4 - 2).box(L.wood, 2.6, .5, .5, -46 + i * 9, 0, i % 2 * 4 + 2); } K.at(280, -85, -97); for (let i = 0; i < 4; i++) { lay(K, L.blue, 1.3, 5, -16 + i * 8, 1.7, 0); } }
  else { K.at(318, -56, -7); for (let i = 0; i < 40; i++) { K.box(L.enamel, 1.7, .5, .75, -14 + (i % 10) * 2.1, .15 + Math.floor(i / 20) * .62, (i % 20 < 10 ? 0 : 1.2)); } K.at(255, -248, -7); for (let i = 0; i < 12; i++) lay(K, i % 3 ? L.iron : L.steel, .9, 3.6, -34 + i * 5, 1, i % 2 * 3, 'z'); }
  K.at(205, -253, -7); for (let i = 0; i < 26; i++) K.box(L.wood, 1.3, 1, 1.1, -30 + (i % 13) * 1.9, Math.floor(i / 13) * 1.05, 6.2);
  // vehicles on the roads
  const go = (x, z, deg, f) => { K.at(x, z, deg); f(); };
  if (late) { go(66, -120, 90, () => truck(K, L.green, L.scrap)); go(120, -76, 6, () => truck(K, L.blue, null)); go(155, -112, 98, () => truck(K, L.cream, L.sand)); go(300, -205, 104, () => truck(K, L.green, L.steel)); go(246, -266, -14, () => truck(K, L.red, L.wood)); go(133, -330, 80, () => truck(K, L.green, L.coal)); go(5, -25, 90, () => truck(K, L.blue, L.steel)); }
  else { go(66, -120, 90, () => cart(K, L.coal)); go(120, -76, 6, () => cart(K, L.wood)); go(155, -112, 98, () => cart(K, L.straw)); go(321, -170, 98, () => cart(K, L.iron)); go(5, -25, 90, () => cart(K, L.wood)); go(133, -330, 80, () => cart(K, L.coal)); go(246, -266, -14, () => cart(K, null)); }
  // pipe bridges and lamps
  const pipe = (p, h, q) => piperack(K, p, h, q); if (late) { pipe([[172,-322],[172,-282],[171,-216],[168,-204],[64,-208]], 6.5, [[-.8,.5],[.3,.35],[1,.2]]); pipe([[171,-216],[250,-272]], 6.5); pipe([[50,-206],[50,-96]], 6, [[-.6,.45],[.5,.3]]); pipe([[176,-34],[158,-12]], 6); } else pipe([[50,-206],[50,-96]], 6, [[0,.7]]);
  K.at(0, 0); for (const [x, z] of [[71,-100],[71,-140],[71,-180],[196,-100],[196,-140],[196,-180],[277,-60],[290,-150],[306,-200],[125,-72],[95,-72],[240,-274],[295,-289],[360,-298],[27,-20],[27,-45],[-88,-40]]) lamp(K, x, z);
  if (!crowd) return K.done();
  // people: along the roads, by the piles and at the works gate
  const spots = []; ROADS.forEach(([w, p]) => { const q = curve(p), n = Math.round(q.getLength() / 26); for (let i = 1; i < n; i++) { if (rn() < .3) continue; const u = i / n, P = q.getPointAt(u), t = q.getTangentAt(u), o = (rn() < .5 ? -1 : 1) * (w / 2 - .7), k = rn() < .4 ? 2 : 1; for (let j = 0; j < k; j++) spots.push([P.x - t.z * (o + j * .8), P.z + t.x * (o + j * .8), -Math.atan2(t.z, t.x) * D + (o > 0 ? 180 : 0)]); } });
  spots.push([112,-312,60],[104,-320,200],[150,-374,20],[176,-372,100],[182,-392,250],[-14,-160,70],[-19,-140,250],[70,-60,10],[88,-51,190],[412,-190,40],[405,-215,300],[186,-128,80],[330,-134,20],[8,40,60],[12,43,70],[14,37,65],[4,34,60],[17,46,240]);
  const P = kit(); spots.forEach(([x, z, d], i) => man(P, x, z, d, cloth[i % 3], { hat: late ? i % 2 ? L.yellow : L.orange : L.dark, arm: i % 9 === 4 ? 1.1 : 0 }));
  return P.done();
}

function gate(late) { // wall towards the railway and the gatehouse; position assumed
  const K = kit(); const seg = (a, b, h = 2.4) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); K.at((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, -Math.atan2(b[1] - a[1], b[0] - a[0]) * D).box(L.brick, l, h, .4).box(L.light, l, .15, .6, 0, h, 0); for (let i = 0; i <= l / 6; i++) K.box(L.brick, .6, h + .3, .6, -l / 2 + i * 6, 0, 0); };
  if (late) seg([330, 6], [396, 3]); seg([400, 0], [404, -122]); seg([406, -132], [478, -240]); K.at(12, 52, 30).box(L.cream, 5, 3.2, 4).hip(L.roof, 5, 4, 1.4, 0, 3.2, 0).windows(5, 3.2, 4, 0, 0, { floors: 1, bay: 1.7, wh: 1.3 }); return K.done();
}
function stoke() { const K = kit(); STOKE.forEach(([c, s]) => { shed(K, ...s); flue(K, c, [s[0], s[1]], 2.4); }); return K.done(); }

function early() { // 1874 to 1895: a young works with horse carts, coal and pig iron
  const K = kit(), rn = rng(1880); K.at(0, 0); [[52,-150,4.5,2.6,L.coal],[60,-162,4,2.2,L.coal],[50,-176,4.5,2.4,L.ore],[258,-88,4,2.2,L.coal],[262,-104,3.6,1.8,L.sand],[-30,-60,3.4,1.8,L.coal]].forEach(([x, z, r, h, m]) => heap(K, m, r, h, x, z, rn, 1.2));
  K.at(44, -125, -100); for (let i = 0; i < 40; i++) K.box(L.iron, 1.2, .22, .3, (i % 8) * 1.5 - 5, Math.floor(i / 8) * .24, 0); K.at(275, -62, -98); for (let i = 0; i < 24; i++) K.box(L.iron, 1.7, .5, .75, -12 + (i % 12) * 2.1, .1 + Math.floor(i / 12) * .6, 0);
  [[60,-110,95,L.coal],[258,-50,80,L.iron],[-20,-30,40,L.wood],[150,-72,8,L.wood]].forEach(([x, z, d, m]) => { K.at(x, z, d); cart(K, m); });
  K.at(0, 0); [[55,-146,30],[50,-140,120],[46,-120,200],[63,-106,95],[-36,-46,20],[-44,-44,200],[-24,-34,40],[256,-82,10],[270,-70,170],[262,-46,80],[146,-70,8],[154,-75,188],[20,-30,120],[21,-29,300]].forEach(([x, z, d], i) => man(K, x, z, d, i % 2 ? L.work2 : L.dark)); return K.done();
}
function today() { // visitors on the open ground; numbers are only illustrative
  const K = kit(), rn = rng(27), q = [L.red, L.blue, L.green, L.yellow, L.light, L.work], camper = () => { K.box(L.light, 5.6, 2.1, 2.2, -.4, .5, 0).box(L.light, 1.5, 1.2, 2.1, 3, .5, 0).box(M.glass, .1, .7, 1.8, 3, 1.8, 0).box(L.steel, 5.6, .25, 2.24, -.4, 1.3, 0); for (const x of [-2, 2.6]) for (const s of [-1, 1]) lay(K, L.black, .36, .25, x, .36, s * .95, 'z'); };
  for (let i = 0; i < 6; i++) { K.at(46 + i * 5.2, -186 - i * 1.2, 80); camper(); } K.at(0, 0);
  [[-60,-122,40],[-58,-120,60],[-57,-123,300],[-52,-118,200],[-50,-116,210],[-47,-122,20],[-88,44,70],[-85,46,250],[-84,43,100],[-60,40,10],[24,-20,90],[25,-18,90],[22,0,80],[-14,82,100],[-12,84,100],[-30,90,10],[20,-62,170],[60,-80,190],[8,-50,80],[40,-180,30],[44,-176,220],[-92,-60,85],[-93,-58,85],[-80,-140,240],[-34,-205,220],[150,-62,10],[262,-40,80]].forEach(([x, z, d], i) => man(K, x, z, d, q[i % 6], { hat: i % 3 ? L.horse : L.straw })); for (const [x, z] of [[4,-30],[10,-62],[17,-110],[26,-160],[38,-212],[-88,-50],[-60,-6],[-30,2],[110,-70],[170,-52],[230,-30]]) lamp(K, x, z); return K.done();
}

// small stock along the hall walls, kept clear of buildings, roads and tracks; seeded, so it is the same on every visit
function stock(y, solids, late) {
  const K = kit(), P = kit(), rn = rng(y), here = solids.filter(s => y >= s.y[0] && y <= s.y[1]), lanes = [...ROADS, EAST[late ? 1 : 0]].map(([w, p]) => [w / 2 + 1.6, curve(p).getSpacedPoints(90)]).concat(Object.values(LINES).map(p => [3, curve(p).getSpacedPoints(120)])), put = [];
  const free = (x, z, r) => !here.some(s => { const X = x - s.x, Z = z - s.z, c = Math.cos(s.r), n = Math.sin(s.r); return Math.abs(X * c - Z * n) < s.w / 2 + r && Math.abs(X * n + Z * c) < s.d / 2 + r; }) && !lanes.some(([w, q]) => q.some(p => Math.hypot(p.x - x, p.z - z) < w + r)) && !put.some(p => Math.hypot(p[0] - x, p[1] - z) < p[2] + r + .8) && z < 2 && x + z * -.42 > -118 && !(x > 398 && z > -130);
  const kinds = [
    [1.9, () => { for (let i = 0; i < 5; i++) K.box(L.wood, 1, .8, .9, -1.1 + (i % 3) * 1.1, i > 2 ? .82 : 0, i > 2 ? 0 : (i % 2) * .15); }], [1.6, () => { for (let i = 0; i < 6; i++) K.cyl(late ? i % 2 ? L.blue : L.red : L.wood, .3, .9, -.8 + (i % 3) * .75, 0, i > 2 ? .4 : -.4, .3, 9); }],
    [2.4, () => { for (let i = 0; i < 8; i++) lay(K, L.iron, .16, 4, 0, .17 + Math.floor(i / 4) * .3, -.5 + (i % 4) * .34 + Math.floor(i / 4) * .16, 'x', .16, 8); }], [2.2, () => { K.box(L.wood, 3.6, .15, 1.6); for (let i = 0; i < 6; i++) K.box(L.steel, 3 - (i % 2) * .2, .12, 1.4, (i % 3) * .05, .16 + i * .14, 0); }],
    [2.3, () => { for (let i = 0; i < 9; i++) K.box(L.wood, 4, .16, .5, (i % 2) * .12, .02 + Math.floor(i / 3) * .2, -.6 + (i % 3) * .6); }], [2.2, () => scrap(K, 3.6, 2.6, 1.1, rn)], [1.8, () => { for (let i = 0; i < 3; i++) { const g = new THREE.TorusGeometry(.62, .24, 7, 16); K.geo(i ? L.iron : L.steel, g, -.7 + i * .7, .86, i * .3); } }], [2, () => { K.box(L.dark, 3, 1.1, 1.6, 0, .25, 0).box(L.scrap, 2.7, .3, 1.3, 0, 1.2, 0); }]];
  here.forEach(s => { const c = Math.cos(s.r), n = Math.sin(s.r); for (let k = 0, N = Math.round((s.w + s.d) / 9); k < N; k++) { const long = rn() < s.w / (s.w + s.d), sg = rn() < .5 ? -1 : 1, u = (rn() - .5) * .92, off = 2.4 + rn() * 2.6, lx = long ? u * s.w : sg * (s.w / 2 + off), lz = long ? sg * (s.d / 2 + off) : u * s.d, x = s.x + lx * c + lz * n, z = s.z - lx * n + lz * c, [r, f] = kinds[Math.floor(rn() * kinds.length)]; if (!free(x, z, r * .72)) continue; put.push([x, z, r]); K.at(x, z, s.r * D + (long ? 0 : 90)); f(); if (rn() < .3) { const ox = x + (long ? c : n) * (r + .7), oz = z + (long ? -n : c) * (r + .7); if (free(ox, oz, .1)) man(P, ox, oz, rn() * 360, late ? [L.blue, L.work, L.work2][k % 3] : [L.work2, L.work, L.dark][k % 3], { hat: late ? k % 2 ? L.yellow : L.orange : L.dark, arm: k % 3 ? 0 : 1.1 }); } } });
  return [K.done(), P.done()];
}

/* ---------- shown by year ---------- */
export function life(groups) {
  const solids = groups.map(([g, y]) => ({ x: g.position.x, z: g.position.z, r: g.rotation.y, w: g.userData.b.wdh[0], d: g.userData.b.wdh[1], y }));
  const root = new THREE.Group(), parts = [], add = (from, to, g, c = 'c') => { g.userData.y = [from, to]; g.userData.c = c; root.add(g); parts.push(g); return g; }, one = f => { const K = kit(); f(K); return K.done(); };
  const early1 = [ROADS[1], ROADS[3], EAST[0]]; add(1874, 1895, roads(early1, L.dirt, .1)); add(1896, 1949, roads([...ROADS, EAST[0]], L.cobble, .1)); add(1950, 1991, roads([...ROADS, EAST[1]], L.asphalt, .1)); add(1995, FROM - 1, roads(TODAY, L.asphalt, .15), 'a'); // later: yard.js
  add(1896, 1992, track(LINES.a)); add(1896, 1992, track(LINES.b)); add(1896, 1992, track(LINES.c));
  add(1874, 1895, early()); add(1896, 1949, works(false)); add(1950, 1991, works(true)); add(1896, 1932, works(false, true)); add(1950, 1991, works(true, true)); // no figures in the war years: nothing is known that could be shown honestly
  add(1896, 1949, gate(false)); add(1950, 1991, gate(true)); add(1896, 1962, stoke()); add(2026, 2026, today()); FLUES.forEach(([a, b, p, q]) => add(a, b, one(K => flue(K, p, q)), 'c'));
  { const [a, p] = stock(1912, solids, false), [b, q] = stock(1985, solids, true); add(1901, 1949, a); add(1901, 1932, p); add(1963, 1991, b); add(1963, 1991, q); }
  // a shunting train on the works siding
  const path = curve(LINES.a), len = path.getLength(), trains = [[1896, 1949, steamLoco], [1950, 1991, dieselLoco]].map(([a, b, engine]) => { const cars = [engine, K => wagon.open(K, L.coal), K => wagon.open(K, L.scrap), K => wagon.flat(K, 'hot')].map((f, i) => { const g = add(a, b, one(f)); g.userData.off = i * 10; return g; }); return cars; });
  const update = t => { const span = len - 48, k = t * .035 % 2, e = k < 1 ? k : 2 - k, s = 40 + span * (e * e * (3 - 2 * e)); trains.forEach(cars => cars.forEach(g => { if (!g.visible) return; const u = (s - g.userData.off) / len, p = path.getPointAt(u), d = path.getTangentAt(u); g.position.set(p.x, .12, p.z); g.rotation.y = -Math.atan2(d.z, d.x); })); };
  parts.forEach(g => { g.visible = true; }); update(9);
  return { root, parts, update, show(y, on) { root.visible = on; parts.forEach(g => { g.visible = y >= g.userData.y[0] && y <= g.userData.y[1]; }); } };
}
export { L, beam, lay, heap };
