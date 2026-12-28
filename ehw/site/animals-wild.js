// The animals in the landscape: where each kind lives in the model, and what it does there. A kind is only built when the camera comes
// near its place, and it only moves while someone can see it (motion.js). PLACES can be changed freely: the places are chosen by hand.
// Rare animals stand well away from any real den or nest, on purpose. animals.js is the page about them.
import * as THREE from './vendor/three.js';
import { ground } from './terrain.js';
import { riverAt } from './river.js';
import { rocky } from './rock.js';
import { small } from './phone.js';
import { mergeVertices } from './vendor/BufferGeometryUtils.js';

const { sin, cos, PI, max, min, abs, hypot, floor } = Math, TAU = 2 * PI, soft = (a, b, v) => { const t = max(0, min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const rng = s => () => (s = s * 16807 % 2147483647) / 2147483647, V = (x, y, z) => new THREE.Vector3(x, y, z);

// at: middle of the place, [x, z] or metres down the Bode; ring: how far the animals roam; reach: from this distance on they are there;
// eye: [direction to the camera, distance] in the page about them; aim: height of the point looked at
export const PLACES = {
  dipper: { s: 532, ring: 6, reach: 90, eye: [[.55, .22, .8], .95], aim: .09 },
  trout: { s: 300, ring: 9, reach: 110, eye: [[.75, .5, .75], 2.3], aim: .1 },
  salamander: { at: [-2084, 75], ring: 4, reach: 60, eye: [[.5, .62, .7], .75], aim: .02 },
  bats: { s: 4106, ring: 26, reach: 170, eye: [[.9, .3, .5], 2.4], aim: 0 },
  falcon: { at: [-1290, 500], ring: 85, high: 24, reach: 520, eye: [[-.5, .24, .9], 3.4], aim: 0 },
  stork: { at: [-2350, 1150], ring: 90, high: 38, reach: 650, eye: [[.5, .32, .8], 5], aim: 0 },
  kite: { at: [3965, 730], ring: 60, high: 16, reach: 650, eye: [[.35, .3, 1], 4.4], aim: 0 },
  lynx: { at: [-2936, 3925], ring: 12, reach: 320, eye: [[.8, .28, .8], 3.6], aim: .42 },
  wildcat: { at: [-2680, 3830], ring: 7, reach: 200, eye: [[.8, .32, .8], 2], aim: .22 },
  roe: { at: [-1530, 4280], ring: 16, reach: 420, eye: [[.6, .24, .9], 7], aim: .5 },
  sheep: { at: [3795, 824], ring: 18, reach: 550, eye: [[-.3, .3, 1], 9], aim: .4 },
  // Tierpark Hexentanzplatz: in their real enclosures (zoo.js)
  zoo: { at: [-1519, 1229], ring: 14, reach: 300, eye: [[-.75, .3, -.8], 5.5], aim: .5 },
  bears: { at: [-1268.5, 1481], ring: 11, reach: 300, eye: [[-.3, .34, -.9], 7], aim: .6 },
  zoolynx: { at: [-1322, 1417], ring: 6, reach: 200 },
  zoocat: { at: [-1401.5, 1365], ring: 5, reach: 130 },
  zoofox: { at: [-1378, 1367], ring: 5, reach: 130 },
  zoored: { at: [-1218, 1385], ring: 20, reach: 320 },
  zoofallow: { at: [-1388, 1298], ring: 18, reach: 300 },
  zooroe: { at: [-1440, 1250], ring: 14, reach: 260 },
  boar: { at: [-1313, 1357], ring: 13, reach: 260 },
  mouflon: { at: [-1369, 1328], ring: 9, reach: 260 },
  otter: { at: [-1289, 1419], ring: 6, reach: 120 },
  arcticfox: { at: [-1292, 1464], ring: 7, reach: 170 },
  raccoondog: { at: [-1383.5, 1374.7], ring: 3, reach: 100 },
  owls: { at: [-1354.9, 1256.7], ring: 6, reach: 90 },
  zooowl: { at: [-1350.8, 1394.9], ring: 5, reach: 110 },
  uralowl: { at: [-1277, 1385.6], ring: 4, reach: 110 },
  raven: { at: [-1248.6, 1464.3], ring: 3, reach: 110 },
  petting: { at: [-1184.5, 1422], ring: 6, reach: 160 },
  raccoon: { at: [-1475.5, 1308], ring: 4, reach: 130 },
  eagle: { at: [-1477.5, 1199.3], ring: 4, reach: 120 },
  hawkowl: { at: [-1482.4, 1245.7], ring: 3, reach: 90 },
  caper: { at: [-1439.6, 1347], ring: 3, reach: 90 },
  row: { at: [-1290, 1281], ring: 24, reach: 90 },
  redkite: { at: [-1221, 1287.5], ring: 3, reach: 90 },
  zoostork: { at: [-1254, 1498.5], ring: 7, reach: 170 }
};

/* ---------- moving ---------- */
// Walks and pauses in turn. Returns the way covered and how strongly the legs swing, 0 to 1
export function gait(t, v, walk, stand) { const T = walk + stand, n = floor(t / T), u = t - n * T, way = v * (walk - 1), r = min(1, walk / 4), k = u < walk ? min(1, u / r, (walk - u) / r) : 0, d = u >= walk ? walk - r : u < r ? u * u / 2 / r : u > walk - r ? walk - r - (walk - u) ** 2 / 2 / r : u - r / 2; return { way: n * v * (walk - r) + v * d, k, idle: u > walk ? soft(0, 1.2, u - walk) * soft(0, 1.2, T - u) : 0, n, turn: way }; }
// A closed way around a point: [x, z, heading] after d metres
export function loop(x, z, r, d, wob = .16, a0 = 0) { const at = a => { const q = r * (1 + wob * sin(2 * a + 1) + wob * .5 * sin(3 * a)); return [x + cos(a) * q, z + sin(a) * q]; }, a = a0 + d / r, p = at(a), q = at(a + .02); return [p[0], p[1], Math.atan2(q[1] - p[1], q[0] - p[0])]; }
function put(g, x, z, head, long, land = ground) { const dx = cos(head) * long / 2, dz = sin(head) * long / 2, a = land(x + dx, z + dz), b = land(x - dx, z - dz); g.rotation.order = 'YZX'; g.position.set(x, (a + b) / 2, z); g.rotation.set(0, -head, Math.atan2(a - b, long)); }
// Four-legged animal on its way: gait, looking about, tail
export function stroll(a, t, x, z, { r, v, walk, stand, long, a0 = 0, graze = 0, tilt = .7, land }) { // land(x, z): height of the ground, if not the real one
  const u = t + a.phase * 9, w = gait(u, v, walk, stand), [px, pz, h] = loop(x, z, r, w.way, .16, a0), i = w.idle, look = sin(u * .7 + a.phase) * soft(.2, .7, sin(u * .31 + a.phase * 2)); put(a.g, px, pz, h, long, land);
  a.legs(w.way / a.stride, w.k); const eat = graze ? i * soft(0, 1.5, u % (walk + stand) - walk) * (1 - soft(.75, .95, sin(u * .23 + a.phase * 3))) : 0;
  a.pose({ down: eat * graze + w.k * .08, tilt: eat * tilt, turn: look * i * (1 - eat) * .9, nod: sin(w.way / a.stride * TAU * 2) * .04 * w.k + eat * sin(u * 7) * .035 }); a.tail(sin(u * 1.3) * .3 * (1 - w.k * .5), sin(u * .9) * .1);
}
// Circles in the air; now and then some beats of the wings. beat: beats a second, up: how high the wings are held while gliding
function soar(b, t, c, { r, v, beat, up, bend = 0, rest = .75, fold = 0, amp = .55, a0 = 0, dy = 0 }) {
  const a = a0 + v * t / r, q = r * (1 + .1 * sin(a * 2 + a0)), x = c.x + cos(a) * q, z = c.z + sin(a) * q, a2 = a + .01, q2 = r * (1 + .1 * sin(a2 * 2 + a0)), h = Math.atan2(c.z + sin(a2) * q2 - z, c.x + cos(a2) * q2 - x), f = soft(rest, rest + .12, .5 + .5 * sin(t * .55 + a0 * 3)), w = t * beat * TAU, tip = sin(t * .8 + a0) * .05;
  b.g.rotation.order = 'YZX'; b.g.position.set(x, c.y + dy + sin(t * .3 + a0) * 2.5 + f * .06 * sin(w), z); b.g.rotation.set(Math.atan(v * v / r / 9.8) + tip, -h, .03 * f); b.fly(up + f * amp * sin(w), bend - f * amp * .7 * cos(w + .3), fold * (1 - f), tip * 4 + .06 * sin(t * 1.7), .35 * sin(t * .43 + a0));
}

/* ---------- what lies around them ---------- */
const blades = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide }); blades.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);'); }; // lit like the ground, from both sides
// Tufts of grass on the land; they are set again when the land gets finer (areas.js)
function grass(x, z, r, n, tall, bare = 0, color = 0xa3ad62) {
  n *= small() ? 1.2 : 3; n |= 0;
  const rn = rng(floor(abs(x * 7 + z)) + 3), P = [], N = [], C = []; for (let i = 0; i < 9; i++) { const a = rn() * TAU, w = .008 + rn() * .006, l = .6 + rn() * .4, lean = .15 + rn() * .4, bx = cos(a + 2) * rn() * .1, bz = sin(a + 2) * rn() * .1, sx = -sin(a) * w, sz = cos(a) * w, p = t => [bx + cos(a) * lean * l * t * t * .6, l * t, bz + sin(a) * lean * l * t * t * .6], put = (q, e, t) => { const o = p(q); P.push(o[0] + sx * e * (1 - t), o[1], o[2] + sz * e * (1 - t)); N.push(0, 1, 0); const v = .72 + .4 * q; C.push(v, v, v); };
    for (const [q, m] of [[0, .5], [.5, 1]]) { const e0 = q ? .3 : 0, e1 = m === 1 ? 1 : .3; put(q, -1, e0); put(q, 1, e0); put(m, 1, e1); put(q, -1, e0); put(m, 1, e1); put(m, -1, e1); } }
  const g = new THREE.BufferGeometry(); for (const [k, a] of [['position', P], ['normal', N], ['color', C]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, 3)); const o = new THREE.InstancedMesh(g, blades, n), c = new THREE.Color(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), list = [];
  for (let i = 0; i < n; i++) { const a = rn() * TAU, d = bare + (r - bare) * Math.pow(rn(), .7); list.push([x + cos(a) * d, z + sin(a) * d, rn() * TAU, tall * (.5 + rn() * .8) * (1 - .5 * soft(r * .7, r, d))]); o.setColorAt(i, c.set(color).offsetHSL((rn() - .5) * .05, (rn() - .5) * .12, (rn() - .5) * .1)); }
  o.userData.seat = () => { list.forEach(([a, b, t, h], i) => o.setMatrixAt(i, M.compose(V(a, ground(a, b) - .01, b), Q.setFromAxisAngle(V(0, 1, 0), t), V(max(.5, h * 1.6), h, max(.5, h * 1.6))))); o.instanceMatrix.needsUpdate = true; o.computeBoundingSphere(); }; o.userData.seat(); return o;
}
const stoneMat = m => rocky(new THREE.MeshStandardMaterial({ color: 0x4c4a43, roughness: .95 }), m);
function stone(x, y, z, r, flat, seed, m) { const g = mergeVertices(new THREE.IcosahedronGeometry(1, 9).deleteAttribute('uv').deleteAttribute('normal')), a = g.attributes.position, b = seed * 1.7; for (let i = 0; i < a.count; i++) { const p = V().fromBufferAttribute(a, i), k = .88 + .13 * sin(p.x * 2.7 + b) * cos(p.z * 3.1 + b) + .07 * sin(p.y * 5 + p.x * 4 + b) + .025 * sin(p.x * 13 + b) * cos(p.z * 11); a.setXYZ(i, p.x * k * r, max(-.6, min(p.y * k, .72 + .03 * sin(p.x * 5 + b) * cos(p.z * 6))) * r * flat, p.z * k * r * .85); } g.computeVertexNormals(); const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.y = seed; o.receiveShadow = true; return o; }
const seatStone = (o, dig) => { o.userData.seat = () => { o.position.y = ground(o.position.x, o.position.z) + dig; }; o.userData.seat(); return o; };
// Dead leaves on a low mossy rise; h(x, z) is its surface
function litter(x, z, r) {
  const n = 40, g = new THREE.PlaneGeometry(2 * r, 2 * r, n, n).rotateX(-PI / 2), a = g.attributes.position, h = (px, pz) => { const u = px - x, w = pz - z, d = hypot(u, w) / r; return ground(px, pz) + .07 * (1 - soft(.6, 1, d)) - .12 * soft(.75, 1, d) + .02 * sin(u * 3.1) * cos(w * 2.7) + .008 * sin(u * 9 + w * 7); };
  const o = new THREE.Group(), base = new THREE.Mesh(g, rocky(new THREE.MeshStandardMaterial({ color: 0x4a3b28, roughness: 1 }), .9)); base.receiveShadow = true; base.position.set(x, 0, z);
  const s = new THREE.Shape(); s.moveTo(0, -.045); s.bezierCurveTo(.034, -.025, .03, .02, 0, .05); s.bezierCurveTo(-.03, .02, -.034, -.025, 0, -.045); const leaf = new THREE.ShapeGeometry(s, 10).rotateX(-PI / 2), q = leaf.attributes.position; for (let i = 0; i < q.count; i++) q.setY(i, .25 * abs(q.getX(i)) + 2.2 * q.getZ(i) ** 2); leaf.computeVertexNormals();
  const rn = rng(5), m = small() ? 1400 : 2600, L = new THREE.InstancedMesh(leaf, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: .8 }), m), c = new THREE.Color(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), list = []; for (let i = 0; i < m; i++) { const w = rn() * TAU, d = r * .97 * Math.sqrt(rn()); list.push([x + cos(w) * d, z + sin(w) * d, rn() * TAU, (rn() - .5) * .6, (rn() - .5) * .6, (.5 + rn() * .4)]); L.setColorAt(i, c.set([0x8a5a2c, 0x6e4524, 0xa8763c, 0x59391f, 0x7d6a34][floor(rn() * 5)]).multiplyScalar(.6 + rn() * .5)); }
  L.receiveShadow = true; o.add(base, L); o.userData.seat = () => { for (let i = 0; i < a.count; i++) a.setY(i, h(x + a.getX(i), z + a.getZ(i))); a.needsUpdate = true; g.computeVertexNormals(); list.forEach(([u, v, t, e, f, k], i) => L.setMatrixAt(i, M.compose(V(u, h(u, v) + .002 + (i % 5) * .0015, v), Q.setFromEuler(E.set(e * .4, t, f * .4, 'YXZ')), V(k, k, k)))); L.instanceMatrix.needsUpdate = true; L.computeBoundingSphere(); }; o.userData.seat(); return { o, h };
}
const along = (s, off) => { const p = riverAt(s), a = riverAt(s - 3), b = riverAt(s + 3), l = hypot(b.x - a.x, b.z - a.z) || 1; return { x: p.x - (b.z - a.z) / l * off, z: p.z + (b.x - a.x) / l * off, y: p.y, up: Math.atan2(a.z - b.z, a.x - b.x) }; }; // up: heading against the current

/* ---------- the kinds ---------- */
// Each returns { all: objects, first: the animal the camera follows, move(t) }
// A small herd at rest in an enclosure: grazing places as [x, z, radius] around the middle; the first animal carries antlers
const herd = (kind, spots, long) => async (K, p) => { const make = await K[kind](), all = spots.map(([u, w, r], i) => ({ a: make(i, i ? .92 + (i % 3) * .04 : 1), u, w, r })); return { all: all.map(o => o.a.g), first: all[0].a.g, move(t) { for (const { a, u, w, r } of all) stroll(a, t, p.at[0] + u, p.at[1] + w, { r, v: .6, walk: 5, stand: 14, long, a0: u, graze: 1.6, tilt: .7 }); } }; };
// The same for the kinds in animals-zoo.js. Spots are checked against the measured trunks
const guests = async name => (await import('./animals-zoo.js')).ZOOKINDS[name](), pack = (kind, list, o) => async (K, p) => { const make = await guests(kind), all = list.map(([u, w, r, s = 1], i) => ({ a: make(i, s), u, w, r })); return { all: all.map(o => o.a.g), first: all[0].a.g, move(t) { all.forEach(({ a, u, w, r }, i) => stroll(a, t, p.at[0] + u, p.at[1] + w, { r, a0: i * 2, ...o })); } }; };
// Birds on a perch: [kind, x, y above the ground, z, heading, size]
const perch = list => async () => { const all = await Promise.all(list.map(async ([kind, x, y, z, head, s = 1]) => { const b = (await guests(kind))(s); b.g.rotation.y = head; b.g.userData.seat = () => b.g.position.set(x, ground(x, z) + y, z); b.g.userData.seat(); return b; })); return { all: all.map(b => b.g), first: all[0].g, move(t) { all.forEach((b, i) => { const u = t * .32 + i * 1.7, n = floor(u), side = k => sin(k * 7.3 + i) * 1.25; b.look(side(n) + (side(n + 1) - side(n)) * soft(.8, .95, u - n), sin(t * .5 + i) * .06); }); } }; };
const LIFE = {
  dipper: async (K, p) => { const make = await K.dipper(), m = stoneMat(.45), birds = [[0, 1.4, 1], [2.6, -2.2, 2]].map(([ds, off, k]) => { const q = along(p.s + ds, off), r = .5 + k * .08, rock = stone(q.x, q.y - .04, q.z, r, .55, k * 2.1, m), b = make(); return { rock, b, y: q.y - .04, x: q.x, z: q.z, k, up: q.up }; }), ray = new THREE.Raycaster();
    for (const o of birds) { o.rock.updateMatrixWorld(); ray.set(V(o.x, o.y + 3, o.z), V(0, -1, 0)); o.top = ray.intersectObject(o.rock)[0]?.point.y ?? o.y + .3; }
    return { all: birds.flatMap(o => [o.rock, o.b.g]), first: birds[0].b.g, move(t) { for (const { b, x, z, k, up, top } of birds) { const u = t * .9 + k * 2.3, n = floor(u / 3.4), f = u / 3.4 - n, side = i => sin(i * 12.9 + k) * 1.1, turn = side(n) + (side(n + 1) - side(n)) * soft(.86, 1, f), hop = soft(.86, .93, f) * soft(1, .93, f), dip = max(0, sin(u * 5.2)) ** 3 * (f > .8 ? 0 : 1) * (sin(u * .9) > -.4 ? 1 : 0); b.g.position.set(x, top - .001 + hop * .035, z); b.g.rotation.y = -up + turn; b.bob(dip, sin(u * 1.9) * .5 * soft(-.2, .3, sin(u * .8)), sin(u * 1.1) * .08); } } }; },
  trout: async (K, p) => { const make = await K.trout(), rn = rng(9), fish = Array.from({ length: 6 }, (_, i) => ({ f: make(), s: p.s + (i ? (rn() - .5) * 7 : 0), off: i ? (rn() - .5) * 7 : 0, k: i })), rings = [0, 1].map(() => { const o = new THREE.Mesh(new THREE.RingGeometry(.93, 1, 48).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: 0xdfeaea, transparent: true, depthWrite: false })); o.renderOrder = 3; return o; }), drops = new THREE.InstancedMesh(new THREE.SphereGeometry(.009, 6, 5), new THREE.MeshStandardMaterial({ color: 0xe8f2f2, roughness: .1 }), 26), M = new THREE.Matrix4(); drops.frustumCulled = false;
    const EVERY = 4.6, UP = .85, spray = Array.from({ length: 26 }, () => [rn() * TAU, .3 + rn() * .5, .9 + rn() * 1.3]); // one of them jumps every few seconds
    return { all: [...fish.map(o => o.f.g), ...rings, drops], first: fish[0].f.g, move(t) { const n = floor(t / EVERY), who = n % 2 ? 1 + (n >> 1) % 5 : 0, u = t - n * EVERY; for (const { f, s, off, k } of fish) { const q = along(s + sin(t * .23 + k * 2) * .5, off + sin(t * .31 + k) * .4), j = who === k && u < UP ? u / UP : -1, hop = j >= 0 ? j : 0, dir = q.up + sin(t * .5 + k) * .12; f.g.rotation.order = 'YZX'; f.g.position.set(q.x + cos(dir) * (hop - .5 * (j >= 0)) * .75, q.y - .075 - .02 * sin(t + k) + (j >= 0 ? .62 * 4 * j * (1 - j) : 0), q.z + sin(dir) * (hop - .5 * (j >= 0)) * .75); f.g.rotation.set(j >= 0 ? sin(j * 3) * .5 : 0, -dir, j >= 0 ? 1.05 * (1 - 2 * j) : 0); f.swim(t * (j >= 0 ? 26 : 7) + k, j >= 0 ? 1.5 : 1);
        if (who === k) { const w = q.y + .015; rings.forEach((r, i) => { const e = u - i * UP, on = e > 0 && e < 1.8; r.visible = on; if (on) { r.position.set(q.x + cos(dir) * (i - .5) * .75, w, q.z + sin(dir) * (i - .5) * .75); r.scale.setScalar(.06 + e * .42); r.material.opacity = .5 * (1 - e / 1.8); } }); const e = u > UP ? u - UP : u, side = u > UP ? .375 : -.375; spray.forEach(([a, v, h], i) => { const y = h * e - 4.9 * e * e; M.makeTranslation(q.x + cos(dir) * side + cos(a) * v * e, y > 0 && e < .6 ? w + y : -999, q.z + sin(dir) * side + sin(a) * v * e); drops.setMatrixAt(i, M); }); drops.instanceMatrix.needsUpdate = true; } } } }; },
  salamander: async (K, p) => { const make = await K.salamander(), [x, z] = p.at, { o, h } = litter(x, z, 3.2), m = stoneMat(.95), all = [make(), make()], rocks = [[1.1, -.5, .32, 1], [-1.2, .7, .42, 2], [.4, 1.3, .22, 3]].map(([a, b, r, k]) => seatStone(stone(x + a, 0, z + b, r, .7, k, m), .06));
    return { all: [o, ...rocks, ...all.map(a => a.g)], first: all[0].g, move(t) { all.forEach((a, i) => { const w = gait(t + i * 7, .045, 11, 5), [px, pz, d] = loop(x + (i ? -.75 : .05), z + (i ? -.55 : .1), .42 + i * .1, w.way, .12, i * 2), e = .06, y0 = h(px + cos(d) * e, pz + sin(d) * e), y1 = h(px - cos(d) * e, pz - sin(d) * e); a.g.rotation.order = 'YZX'; a.g.position.set(px, (y0 + y1) / 2 + .006, pz); a.g.rotation.set(0, -d, Math.atan2(y0 - y1, 2 * e)); a.crawl(w.way / a.stride, .35 + .65 * w.k); }); } }; },
  bats: async (K, p) => { const make = await K.bat(), n = 9, all = Array.from({ length: n }, () => make()), way = (i, t) => { const u = t * (.42 + .03 * (i % 4)) + i * 1.9, q = along(p.s + 15 * sin(u) + 4 * sin(u * 2.3 + i), 4.6 * sin(u * 1.7 + i * 2)); return [q.x, q.y + .55 + .5 * (1 + sin(u * 2.9 + i)) * (.5 + (i % 3) * .5), q.z]; };
    return { all: all.map(a => a.g), first: all[0].g, move(t) { all.forEach((a, i) => { const [x, y, z] = way(i, t), [x2, y2, z2] = way(i, t + .06), [x3, , z3] = way(i, t + .22), h = Math.atan2(z2 - z, x2 - x), h2 = Math.atan2(z3 - z2, x3 - x2), l = hypot(x2 - x, z2 - z); a.g.rotation.order = 'YZX'; a.g.position.set(x, y, z); a.g.rotation.set(max(-1, min(1, Math.atan2(sin(h2 - h), cos(h2 - h)) * 2.2)), -h, Math.atan2(y2 - y, l) * .7 + .1); a.flap(t * 42 + i * 2); }); } }; },
  falcon: async (K, p) => { const make = await K.falcon(), all = [make(), make()], c = p.air(); return { all: all.map(b => b.g), first: all[0].g, move(t) { soar(all[0], t, c, { r: p.ring, v: 13, beat: 4.2, up: .06, bend: -.05, rest: .42, fold: .16 }); soar(all[1], t, c, { r: p.ring * .72, v: 12, beat: 4.2, up: .06, bend: -.05, rest: .5, fold: .16, a0: 2.4, dy: 14 }); } }; },
  stork: async (K, p) => { const make = await K.stork(), all = [make(), make()], c = p.air(); return { all: all.map(b => b.g), first: all[0].g, move(t) { all.forEach((b, i) => soar(b, t, c, { r: p.ring * (1 - i * .16), v: 10.5, beat: 1.7, up: .07, bend: .04, rest: .7, amp: .5, a0: i * .35, dy: i * 6 })); } }; },
  kite: async (K, p) => { const make = await K.kite(), all = [make(), make(), make()], c = p.air(); return { all: all.map(b => b.g), first: all[0].g, move(t) { all.forEach((b, i) => soar(b, t, c, { r: p.ring * (1 - i * .22), v: 8.5 - i, beat: 1.9, up: .1, bend: -.04, rest: .68, fold: .08, amp: .5, a0: i * 2.2, dy: i * 9 })); } }; },
  lynx: async (K, p) => { const a = (await K.lynx())(), [x, z] = p.at; return { all: [a.g, grass(x, z, 17, 1500, .2), ...[[4, 2, .7, 1], [-5, 4, 1, 2], [2, -5, .8, 3]].map(([u, w, r, k]) => seatStone(stone(x + u, 0, z + w, r, .7, k, stoneMat(.8)), .1))], first: a.g, move: t => stroll(a, t, x, z, { r: p.ring, v: .75, walk: 13, stand: 7, long: .56 }) }; },
  wildcat: async (K, p) => { const a = (await K.wildcat())(), [x, z] = p.at; return { all: [a.g, grass(x, z, 12, 1200, .13), seatStone(stone(x + 1, 0, z + 1, .7, .7, 4, stoneMat(.8)), .08)], first: a.g, move: t => stroll(a, t, x, z, { r: p.ring, v: .42, walk: 9, stand: 8, long: .34 }) }; },
  roe: async (K, p) => { const make = await K.roe(), [x, z] = p.at, herd = [[0, 0, 5], [4.5, 7, 3], [-7, 5, 3.5], [8, -5, 3], [-5, -6, 2.6]].map(([u, w, r], i) => ({ a: make(i, i ? .9 + (i % 3) * .04 : 1), u, w, r })); return { all: [...herd.map(o => o.a.g), grass(x, z, 20, 2200, .17)], first: herd[0].a.g, move(t) { for (const { a, u, w, r } of herd) stroll(a, t, x + u, z + w, { r, v: .55, walk: 5, stand: 13, long: .58, a0: u, graze: 1.75, tilt: .75 }); } }; },
  sheep: async (K, p) => { const make = await K.sheep(), [x, z] = p.at, rn = rng(21), spots = []; for (let i = 0; i < 4000 && spots.length < 18; i++) { const a = rn() * TAU, d = (p.ring - 3) * Math.sqrt(rn()), u = cos(a) * d, w = sin(a) * d * .75; if (spots.every(q => hypot(q[0] - u, q[1] - w) > 2.9)) spots.push([u, w]); } spots.sort((a, b) => hypot(...a) - hypot(...b)); const flock = spots.map(([u, w], i) => ({ a: make(i, i % 4 === 3 ? .72 : .95 + (i % 3) * .05), u, w }));
    return { all: [...flock.map(o => o.a.g), grass(x, z, 20, 2200, .07, 0, 0x98a25c)], first: flock[0].a.g, move(t) { for (const { a, u, w } of flock) stroll(a, t, x + u, z + w, { r: .8, v: .3, walk: 3.2, stand: 15, long: .56, a0: u * 2, graze: 1.35, tilt: .45 }); } }; },
  // Rama and Akela, the two that the operator names; the pack of 2021 had four
  zoo: async (K, p) => { const wolf = await K.wolf(), [x, z] = p.at, pack = [wolf(0), wolf(1, .94)]; return { all: [...pack.map(a => a.g), grass(x, z, 14, 500, .1, 0, 0x6d7d3c)], first: pack[0].g, move(t) { pack.forEach((a, i) => stroll(a, t, x, z, { r: 5.5 - i * 1.7, v: .95 - i * .1, walk: 15, stand: 5, long: .68, a0: i * .5 })); } }; },
  // Idun with Asta Petra and Felix Kenai, her cubs of January 2025
  bears: async (K, p) => { const bear = await K.bear(), [x, z] = p.at, all = [bear(0), bear(1, .72), bear(2, .68)]; return { all: [...all.map(a => a.g), grass(x, z, 15, 1100, .1, 0, 0x7f8f48)], first: all[0].g, move(t) { stroll(all[0], t, x, z, { r: 4.6, v: .6, walk: 12, stand: 8, long: .92, graze: .55, tilt: .1 }); all.slice(1).forEach((a, i) => stroll(a, t, x + (i ? 3 : -2), z + (i ? -4 : 5), { r: 2.4 + i * .5, v: .7, walk: 7, stand: 5, long: .66, a0: 2 + i * 2, graze: .5, tilt: .1 })); } }; },
  zoolynx: async (K, p) => { const make = await K.lynx(), [x, z] = p.at, all = [make(0), make(1, .93)]; return { all: all.map(a => a.g), first: all[0].g, move(t) { all.forEach((a, i) => stroll(a, t, x + i * 4 - 2, z - i * 5, { r: 3 - i * .6, v: .6, walk: 8, stand: 9, long: .56, a0: i * 2 })); } }; },
  zoocat: async (K, p) => { const a = (await K.wildcat())(), [x, z] = p.at; return { all: [a.g], first: a.g, move: t => stroll(a, t, x, z, { r: 2.6, v: .35, walk: 6, stand: 10, long: .34 }) }; },
  zoofox: async (K, p) => { const a = (await K.fox())(), [x, z] = p.at; return { all: [a.g], first: a.g, move: t => stroll(a, t, x, z, { r: 3, v: .5, walk: 7, stand: 7, long: .38 }) }; },
  zoored: herd('red', [[0, 0, 6], [9, 7, 3], [-12, 6.5, 4], [6, -10, 4], [-6, -9, 3]], .95),
  zoofallow: herd('fallow', [[0, 0, 5], [8, 5, 3], [-8, 6, 3], [6.5, -5.5, 3.4], [-7, -7, 3], [13, -3, 2.6]], .72),
  zooroe: herd('roe', [[0, 0, 4], [6, 5, 3], [-6, 3, 3]], .58),
  boar: pack('boar', [[0, 0, 4.4], [15, 4, 4, .9], [-15, -10, 5.5, .94], [-11, 7.5, 2.8, .86], [2, -2, 2, .5]], { v: .55, walk: 6, stand: 12, long: .74, graze: .55, tilt: .1 }),
  mouflon: pack('mouflon', [[0, 0, 5], [2, 4, 3], [-3, -3, 2.6], [15, -23, 4.5]], { v: .6, walk: 5, stand: 14, long: .58, graze: 1.5, tilt: .65 }),
  otter: pack('otter', [[0, 0, 2.3], [-6, 7, 1.6, .92]], { v: .6, walk: 6, stand: 5, long: .46 }),
  arcticfox: pack('arcticfox', [[0, 0, 5], [0, 0, 3], [-1, 1, 1.6]], { v: .7, walk: 8, stand: 8, long: .36 }),
  raccoondog: pack('raccoondog', [[1.6, 1.6, 1.1]], { v: .3, walk: 5, stand: 10, long: .38 }),
  owls: perch([['tawnyowl', -1357.2, 1.5, 1253.4, -2.5], ['littleowl', -1356.1, 1.5, 1255, -2.5], ['littleowl', -1354.9, 1.5, 1256.7, -2.5, 1.12]]),
  zooowl: perch([['eagleowl', -1350.6, 1.6, 1394.6, 1.1], ['snowyowl', -1371.6, .6, 1382, .9], ['snowyowl', -1373, .02, 1381.2, 1.3, .94]]),
  uralowl: perch([['uralowl', -1277.4, 2, 1385.9, 1.2]]),
  raven: perch([['raven', -1248.95, 1.4, 1464.06, .5], ['raven', -1248.25, 1.4, 1464.54, .9, .95]]),
  raccoon: pack('raccoon', [[0, 0, 2.5], [0, 0, 1.4, .9]], { v: .3, walk: 6, stand: 9, long: .34 }),
  eagle: perch([['eagle', -1477.95, 1.5, 1199.44, -.5], ['eagle', -1477.05, 1.5, 1199.16, -.9, 1.06]]),
  hawkowl: perch([['hawkowl', -1482.4, 1.5, 1245.7, .1]]),
  caper: perch([['capercaillie', -1439.8, .02, 1347, -1.2]]),
  row: perch([['pheasant', -1259.5, .02, 1280.8, -1.9], ['crow', -1280, 1.5, 1280, -1.4], ['buzzard', -1308, 1.5, 1282, -1.5], ['buzzard', -1303.4, 1.5, 1281.6, -1.2, .95]]),
  redkite: perch([['redkite', -1221, 1.5, 1287.5, -1.9]]),
  zoostork: perch([['stork', -1254.4, .02, 1498.8, 2.2], ['stork', -1252.6, .02, 1497.4, 2.9, .95]]),
  petting: async (K, p) => { const make = await K.sheep(), all = [[0, 0, 1.6], [12, 2, 1.8], [2, 3, 1.1]].map(([u, w, r], i) => ({ a: make(i, .82 - i * .06), u, w, r })); return { all: all.map(o => o.a.g), first: all[0].a.g, move(t) { for (const { a, u, w, r } of all) stroll(a, t, p.at[0] + u, p.at[1] + w, { r, v: .35, walk: 4, stand: 14, long: .5, a0: u, graze: 1.2, tilt: .45 }); } }; }
};

/* ---------- part of motion.js ---------- */
export const WILD = {}; // the places by name, for animals.js
export function wild() {
  const g = new THREE.Group(); let year = true, kinds = null;
  for (const [id, p] of Object.entries(PLACES)) {
    const q = p.s === undefined ? { x: p.at[0], z: p.at[1] } : riverAt(p.s); p.at ||= [q.x, q.z];
    p.air = () => { let y = -1e9; for (let i = 0; i < 48; i++) for (const r of [.7, .9, 1.1]) y = max(y, ground(q.x + cos(i / 48 * TAU) * p.ring * r, q.z + sin(i / 48 * TAU) * p.ring * r)); return V(q.x, y + p.high, q.z); };
    const o = new THREE.Group(), w = WILD[id] = { id, p, o, life: null, wait: null, floor: NaN }; o.visible = false; g.add(o);
    w.build = () => w.wait ||= (async () => { kinds ||= import('./animals-kinds.js'); const life = await LIFE[id]((await kinds).KINDS, p); life.all.forEach(a => o.add(a)); w.life = life; o.userData.move(last); })().catch(e => console.error(id, e));
    o.userData = { reach: p.reach, ball: new THREE.Sphere(V(q.x, ground(q.x, q.z), q.z), p.ring * 1.3 + (p.high || 0)), move(t) { last = t; if (!w.life) return; const y = ground(p.at[0], p.at[1]) + ground(p.at[0] + 5, p.at[1]) + ground(p.at[0], p.at[1] + 5); if (y !== w.floor) { w.floor = y; o.userData.ball.center.y = y / 3; for (const a of w.life.all) a.userData.seat?.(); } w.life.move(t); } };
    w.cast = on => w.life?.all.forEach(a => a.traverse(m => { if (m.isMesh) { m.castShadow = on && !m.isInstancedMesh; m.receiveShadow = true; } })); // shadows, for the page about them
  }
  let last = 0; const all = Object.values(WILD);
  return { g, movers: () => year ? all.filter(w => w.life && w.o.visible).map(w => w.o) : [], year(y, open) { year = open && y >= 2026; g.visible = year; },
    // builds what the camera comes close to, and hides what is far away
    approach(cam) { if (year) for (const w of all) { const d = w.o.userData.ball.center.distanceTo(cam.position), on = d < w.p.reach + w.o.userData.ball.radius; if (on && !w.life && !w.wait) w.build(); w.o.visible = on && !!w.life; } } };
}
