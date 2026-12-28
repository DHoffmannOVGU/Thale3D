// The small 3D picture of each animal (look.js): one animal, or a few, on a piece of their own ground. Wild ones stand in the wood, on the
// meadow, at the water or glide above the trees; those of the Tierpark have its fence behind them. All of this is a stage set, not a real place.
// A new animal: an entry in SCENES. kind: the shape in KINDS (animals-kinds.js) or ZOOKINDS (animals-zoo.js, zoo: 1)
import * as THREE from './vendor/three.js';
import { gait, loop, stroll } from './animals-wild.js';
import { patch, boulder, many, tuft, leaf, green, wind } from './plants-wild.js';
import { tree, rng } from './plants-kinds.js';
import { small } from './phone.js';
import { W } from './world.js';

const { sin, cos, PI, max, min, abs, hypot, floor } = Math, TAU = 2 * PI, V = (x, y, z) => new THREE.Vector3(x, y, z), soft = (a, b, v) => { const t = max(0, min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const SWING = .55, mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .9, ...o });

// set: what lies around it; eye: direction to the camera, d: distance, aim: height of the point looked at
// walk: a list of animals [x, z, radius of its way, size], pace: as for stroll() in animals-wild.js; perch: a bird that sits, on a branch or on the ground
const wood = { set: 'wood' }, pen = { set: 'pen' }, deer = { v: .5, walk: 4, stand: 14, graze: 1.6, tilt: .7 };
const SCENES = {
  dipper: { set: 'stream', eye: [.55, .3, .8], d: .55, aim: .06 },
  trout: { set: 'river', eye: [.5, .62, .8], d: .85, aim: -.12 },
  salamander: { ...wood, eye: [.5, .5, .75], d: .42, aim: .015, crawl: 1 },
  bats: { set: 'dusk', eye: [.7, .22, .8], d: .5, aim: .42 },
  falcon: { set: 'air', eye: [-.5, .3, .9], d: 1.7, fly: [4.2, .06, -.05, .16], rocks: 1 },
  stork: { set: 'air', eye: [.5, .36, .8], d: 2.9, fly: [1.7, .07, .04, 0] },
  kite: { set: 'air', eye: [.35, .34, 1], d: 2.6, fly: [1.9, .1, -.04, .08], open: 1 },
  lynx: { ...wood, eye: [.8, .2, .8], d: 2.3, aim: .4, walk: [[0, 0, 1]], pace: { v: .55, walk: 7, stand: 9, long: .56 } },
  wildcat: { ...wood, eye: [.8, .22, .8], d: 1.5, aim: .22, walk: [[0, 0, .6]], pace: { v: .32, walk: 6, stand: 9, long: .34 } },
  roe: { set: 'meadow', eye: [.6, .16, .9], d: 3.1, aim: .5, walk: [[0, 0, .9], [-1.9, -2.3, .7, .9]], pace: { ...deer, long: .58, graze: 1.75 } },
  sheep: { set: 'meadow', eye: [-.3, .2, 1], d: 3.2, aim: .42, walk: [[0, 0, .6], [1.9, -1.7, .5, .9], [-1.8, -1.4, .5, .72], [.2, -3.4, .5]], pace: { v: .3, walk: 3.2, stand: 14, graze: 1.35, tilt: .45, long: .56 } },
  zoo: { ...pen, kind: 'wolf', eye: [.75, .16, .8], d: 3.1, aim: .5, walk: [[0, 0, 1.1], [-1.3, -2.2, .9, .94]], pace: { v: .7, walk: 8, stand: 7, long: .68 } },
  bears: { ...pen, kind: 'bear', eye: [.5, .2, .9], d: 4.6, aim: .55, walk: [[0, 0, 1.2], [2.3, -1.2, .8, .7], [-2.2, -1.6, .8, .66]], pace: { v: .55, walk: 7, stand: 8, long: .92, graze: .55, tilt: .1 } },
  fox: { ...pen, eye: [.75, .22, .8], d: 1.8, aim: .24, walk: [[0, 0, .7]], pace: { v: .45, walk: 6, stand: 8, long: .38 } },
  otter: { set: 'pool', zoo: 1, eye: [.6, .32, .85], d: 1.8, aim: .13, walk: [[0, 0, .5]], pace: { v: .45, walk: 5, stand: 6, long: .46 } },
  boar: { ...pen, zoo: 1, eye: [.75, .18, .8], d: 3.3, aim: .42, walk: [[0, 0, .9], [-1.6, -1.9, .7, .9], [1.7, -1.1, .6, .5]], pace: { v: .5, walk: 5, stand: 11, long: .74, graze: .55, tilt: .1 } },
  reddeer: { ...pen, lawn: 1, kind: 'red', eye: [.8, .1, .85], d: 5.2, aim: 1.05, walk: [[0, 0, 1.2], [-2.6, -3, .9, .94]], pace: { ...deer, long: .95 } },
  mouflon: { ...pen, lawn: 1, zoo: 1, eye: [.8, .14, .8], d: 2.7, aim: .5, walk: [[0, 0, .8], [-1.4, -1.9, .7]], pace: { ...deer, long: .58, graze: 1.5, tilt: .65 } },
  arcticfox: { ...pen, zoo: 1, eye: [.75, .22, .8], d: 1.6, aim: .2, walk: [[0, 0, .6], [-.7, -1.2, .5, .94]], pace: { v: .45, walk: 6, stand: 8, long: .36 } },
  raccoon: { ...pen, zoo: 1, eye: [.75, .24, .8], d: 1.5, aim: .18, walk: [[0, 0, .5]], pace: { v: .28, walk: 5, stand: 9, long: .34 } },
  eagleowl: { ...pen, zoo: 1, eye: [1, .08, .22], d: 1.35, aim: .3, perch: .055 },
  snowyowl: { ...pen, zoo: 1, eye: [1, .14, .22], d: 1.25, aim: .28, perch: 0 },
  raven: { ...pen, zoo: 1, eye: [.55, .1, .9], d: 1.15, aim: .24, perch: .045 },
  eagle: { ...pen, zoo: 1, eye: [.7, .08, .8], d: 1.9, aim: .4, perch: .07 },
  capercaillie: { ...wood, zoo: 1, fence: 1, eye: [.6, .14, .9], d: 1.9, aim: .36, perch: 0 },
  whitestork: { ...pen, lawn: 1, zoo: 1, kind: 'stork', eye: [.55, .1, .9], d: 2.3, aim: .52, perch: 0, size: 1 }
};

/* ---------- the stage ---------- */
const behind = (f, a, r) => [sin(f + PI + a) * r, cos(f + PI + a) * r]; // a point on the far side of the camera, which stands at the angle f
// A clump of blades that can be seen from some metres away, unlike the fine ones beside a flower
const clumps = (h, r, n, tall, w, cs, rn, bare = 0) => [0, 1].map(k => many(tuft(rng(k + 5), tall, w), green, Array.from({ length: n * (small() ? .5 : 1) / 2 | 0 }, () => { const a = rn() * TAU, d = bare + (r - bare) * Math.pow(rn(), .7), x = cos(a) * d, z = sin(a) * d; return [x, h(x, z) - .004, z, rn() * TAU, .5 + rn() * .7, .1]; }), (c, i) => c.set(cs[i % cs.length]).multiplyScalar(.75 + .4 * abs(sin(i * 7.7)))));
const litter = (h, r, n, s, rn) => many(leaf(), mat(0xffffff, { side: THREE.DoubleSide, roughness: .85 }), Array.from({ length: n * (small() ? .5 : 1) | 0 }, () => { const a = rn() * TAU, d = r * Math.pow(rn(), .7), x = cos(a) * d, z = sin(a) * d; return [x, h(x, z) + .003, z, rn() * TAU, s * (.5 + rn() * .6), .3]; }), (c, i) => c.set([0x8a5a2c, 0x6e4524, 0x9a7040, 0x59391f, 0x7d6a34][i % 5]).multiplyScalar(.75 + .45 * abs(sin(i * 7.7))));
function trunk(r, h, seed) { const g = new THREE.CylinderGeometry(r * .8, r, h, 22, 24, true).translate(0, h / 2, 0), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), z = a.getZ(i), q = Math.atan2(z, x), k = 1 + .9 * Math.exp(-y / (r * 1.3)) * (.6 + .4 * cos(q * 4 + seed)) + .04 * sin(q * 7 + y * 2 / r + seed) + .03 * sin(q * 13 - y); a.setXYZ(i, x * k + .04 * h * sin(y / h * 2 + seed), y, z * k); } g.computeVertexNormals(); const o = new THREE.Mesh(g, mat(seed % 3 > 1 ? 0x6d675c : 0x574b3d)); o.castShadow = o.receiveShadow = true; return o; }
// The fence of an enclosure: posts, two rails and wire between them
function fence(g, f, r, h, H) {
  const n = 9, P = Array.from({ length: n + 1 }, (_, i) => behind(f, (i / n - .5) * 2.9, r)), m = mat(0x7a6a55), W = []; P.forEach(([x, z], i) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(H * .035, H * .04, H * 1.3, 8).translate(0, H * .4, 0), m); o.position.set(x, h(x, z), z); o.castShadow = true; g.add(o); if (!i) return; const [u, w] = P[i - 1], l = hypot(x - u, z - w), y0 = h(u, w), y1 = h(x, z);
    for (const t of [.06, .98]) { const b = new THREE.Mesh(new THREE.BoxGeometry(l, H * .05, H * .03), m); b.position.set((x + u) / 2, (y0 + y1) / 2 + H * t, (z + w) / 2); b.rotation.set(0, -Math.atan2(z - w, x - u), 0); g.add(b); }
    for (let k = 1; k < 12; k++) W.push(u, y0 + H * k / 12, w, x, y1 + H * k / 12, z); for (let k = 0; k < 16; k++) { const t = k / 16, X = u + (x - u) * t, Z = w + (z - w) * t, y = y0 + (y1 - y0) * t; W.push(X, y, Z, X, y + H, Z); } });
  const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(W, 3)); g.add(new THREE.LineSegments(q, new THREE.LineBasicMaterial({ color: 0x5d625c, transparent: true, opacity: .45 })));
}
// Water with small waves that catch the light of the sky
function water(r, y, seen, sky) {
  const u = { uT: { value: 0 }, uSky: { value: new THREE.Color(sky) } }, m = mat(0x35544f, { roughness: .12, transparent: true, opacity: seen, depthWrite: false });
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vAt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position.xz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uT; uniform vec3 uSky; varying vec2 vAt;').replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
  { vec2 p = vAt * 9.; float a = cos(p.x * 1.3 + p.y * .7 + uT * 2.1) + .7 * cos(p.x * 2.9 - p.y * 2.2 + uT * 2.9) + .4 * cos(p.x * 5.3 + p.y * 6.1 + uT * 4.), b = cos(p.y * 1.7 - p.x * .5 + uT * 1.7) + .6 * cos(p.y * 3.7 + p.x * 1.9 - uT * 2.6); normal = normalize(normal + (viewMatrix * vec4(a, 0., b, 0.)).xyz * .05); }`).replace('#include <opaque_fragment>', `float edge = pow(1. - max(0., dot(normal, normalize(vViewPosition))), 3.); outgoingLight = mix(outgoingLight, uSky, .75 * edge); diffuseColor.a = mix(diffuseColor.a, 1., edge);\n#include <opaque_fragment>`); };
  const o = new THREE.Mesh(new THREE.CircleGeometry(r, 48).rotateX(-PI / 2), m); o.position.y = y; o.renderOrder = 3; o.userData.flow = t => { u.uT.value = t; }; return o;
}
const stones = (g, list, h) => list.forEach(([x, z, r, flat, dig = .3], i) => { const o = boulder(r, flat, i * 2.3 + 1); o.position.set(x, h(x, z) - r * flat * dig, z); g.add(o); });

/* ---------- the pictures ---------- */
export async function look(id) {
  const S = SCENES[id], sky = W.night ? 0x33456a : 0xcfe0e4, g = new THREE.Group(), rn = rng(id.length * 31 + id.charCodeAt(0)), e = V(...S.eye), f = Math.atan2(e.x, e.z), D = S.d, R = D * 3.6, spot = V(0, S.aim || 0, 0), kind = S.kind || id;
  const make = S.zoo ? await (await import('./animals-zoo.js')).ZOOKINDS[kind]() : await (await import('./animals-kinds.js')).KINDS[kind === 'bats' ? 'bat' : kind]();
  const out = { g, spot, eye: e, d: D, r: D * 1.25, near: D * .7, far: R * .82, swing: SWING, low: .06, live: true, cast: true }; let act, flow = null; const air = S.set === 'air';
  if (air) { // high above the woods or the fields
    const y = -13, q = new THREE.Mesh(new THREE.PlaneGeometry(260, 260).rotateX(-PI / 2), mat(S.open ? 0x8f9a55 : 0x55663a, { roughness: 1 })); q.position.y = y; g.add(q);
    const t = tree('beech', 1), n = S.open ? 26 : small() ? 90 : 150, l = Array.from({ length: n }, () => { const a = rn() * TAU, d = 4 + 62 * Math.sqrt(rn()); return [cos(a) * d, y, sin(a) * d, rn() * TAU, 7 + rn() * 4]; }); g.add(many(t.geometry, t.material, l));
    if (S.open) for (const [x, z, w, d, c] of [[-12, -26, 22, 60, 0xa39a56], [12, -34, 20, 50, 0x71873f], [34, -20, 22, 70, 0xa8a05c], [-36, -10, 22, 60, 0x7d9147], [4, 24, 60, 30, 0x86944c]]) { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-PI / 2), mat(c, { roughness: 1 })); o.position.set(x, y + .06, z); g.add(o); }
    if (S.rocks) stones(g, [-.75, -.3, .2, .7].map((a, i) => { const [x, z] = behind(f, a, 15 + i % 2 * 4); return [x, z, 4 + i % 3, 3.1, .1]; }), () => y);
    const b = make(), [beat, up, bend, fold] = S.fly; g.add(b.g); Object.assign(out, { r: D, near: 14, far: 62, swing: undefined, low: .12, cast: false });
    act = t => { const k = soft(.55, .7, .5 + .5 * sin(t * .55)), w = t * beat * TAU; b.g.rotation.x = .12 * sin(t * .4); b.g.position.y = k * .06 * sin(w); b.fly(up + k * .5 * sin(w), bend - k * .35 * cos(w + .3), fold * (1 - k), .06 * sin(t * 1.7), .35 * sin(t * .43)); };
  } else if (S.set === 'dusk') { // over the river, after sunset
    const w = water(14, 0, .96, 0x4a5c80), far = Array.from({ length: 9 }, (_, i) => { const [x, z] = behind(f, (i - 4) * .3, 7 + i % 3); return [x, -.3, z, i, 4 + i % 4]; }), t = tree('alder', 1); g.add(w, many(t.geometry, t.material, far)); flow = w.userData.flow;
    const l = [[0, .42, 0], [-.4, .52, -.5], [.45, .5, -.8]].map((p, i) => ({ b: make(i), p })); l.forEach(o => g.add(o.b.g)); Object.assign(out, { near: 3, far: 13, cast: false, dusk: true });
    act = t => l.forEach(({ b, p: [x, y, z] }, i) => { b.g.position.set(x + .1 * sin(t * 1.3 + i * 2), y + .05 * sin(t * 2.1 + i), z + .08 * cos(t * 1.1 + i)); b.g.rotation.set(.25 * sin(t * 1.3 + i), .3 * sin(t * .7 + i), .1); b.flap(t * 30 + i * 2); });
  } else if (S.set === 'stream' || S.set === 'river') { // the bed of the Bode
    const deep = S.set === 'river', w = water(R, deep ? 0 : -.055, deep ? .3 : .8, sky), bed = patch('rock', R, 2), y = deep ? -.42 : -.24; bed.o.position.y = y; const h = (x, z) => bed.h(x, z) + y; g.add(bed.o, w); flow = w.userData.flow;
    stones(g, Array.from({ length: deep ? 34 : 9 }, (_, i) => { const [x, z] = deep ? [(rn() - .5) * D * 3, (rn() - .5) * D * 3] : behind(f, (rn() - .5) * 2.2, .45 + rn() * 1); return [x, z, (deep ? .04 : .1) + rn() * .11, deep ? .5 : .85, .2]; }), h);
    if (deep) { const l = [[0, 0, 0], [-.3, -.02, -.24], [.34, -.05, -.42]].map((p, i) => ({ b: make(i), p })); l.forEach(o => g.add(o.b.g)); act = t => l.forEach(({ b, p: [x, y0, z] }, i) => { b.g.position.set(x + .05 * sin(t * .5 + i * 2), -.15 + y0 + .01 * sin(t * .8 + i), z + .03 * sin(t * .37 + i)); b.g.rotation.y = .1 * sin(t * .45 + i); b.swim(t * 6 + i, 1); }); out.low = .45; }
    else { const o = boulder(.27, .5, 1.4); o.position.y = -.1; o.updateMatrixWorld(); g.add(o); const top = new THREE.Raycaster(V(0, 3, 0), V(0, -1, 0)).intersectObject(o)[0]?.point.y ?? 0, b = make(); o.position.y -= top; g.add(b.g); act = t => b.bob(max(0, sin(t * 4.7)) ** 3 * (sin(t * .8) > -.4 ? 1 : 0), sin(t * 1.7) * .5 * soft(-.2, .3, sin(t * .7)), sin(t) * .08); }
  } else {
    const lawn = S.lawn || S.set === 'meadow', leaves = !lawn, { o, h } = patch(lawn ? 'grass' : 'leaves', R, 3 + rn() * 4), big = max(1, D / 1.6), y0 = h(0, 0); g.add(o);
    if (leaves) g.add(litter(h, R * .8, 2600, min(1.5, D / 1.4) * (S.crawl ? 1.6 : 1), rn), ...clumps(h, R * .8, 260, .16 * min(1.6, big), .0016 * big * 1.6, [0x6f8a3c, 0x7f8f48], rn, D * .35));
    else g.add(...clumps(h, R * .8, 5200, .13 * min(1.5, big), .0016 * big * 1.5, [0x7f9a44, 0x94a850, 0x6c863a, 0xa3ad62], rn));
    const shut = S.set === 'pen' || S.fence, far = shut ? D * 1.9 : D * 1.5;
    for (let i = 0; i < (lawn ? 0 : 9); i++) { const [x, z] = behind(f, (i / 8 - .5) * 2.7 + rn() * .15, D * (i % 2 ? 1.25 : 2) + rn() * D * .3), r = D * (.05 + rn() * .045), q = trunk(r, D * 3, i + 1); q.position.set(x, h(x, z) - .03, z); g.add(q); }
    if (lawn) for (let i = 0; i < 5; i++) { const [x, z] = behind(f, (i - 2) * .5, D * 2.5), t = tree(['beech', 'oak', 'lime'][i % 3], D * (1 + i % 2 * .3)); t.position.set(x, h(x, z) - .05, z); t.rotation.y = i; g.add(t); }
    if (shut) fence(g, f, far, h, max(.9, min(1.7, D * .55)));
    stones(g, [[-.95, .8], [1.05, .95], [.35, 1.15]].map(([a, k], i) => { const [x, z] = behind(f, a, D * k); return [x, z, D * (.1 + i * .035), .6]; }), h);
    if (S.set === 'pool') { const [x, z] = behind(f, .1, D * .95), w = water(D * .62, h(x, z) + .035, .9, sky); w.position.x = x; w.position.z = z; g.add(w); flow = w.userData.flow; }
    if (S.walk) { const all = S.walk.map(([x, z, r, s = 1], i) => { const [a, b] = i ? [x * cos(f) + z * sin(f), -x * sin(f) + z * cos(f)] : [0, 0]; return { a: make(i, s), x: a, z: b, r }; }); all.forEach(q => g.add(q.a.g)); // places are given as seen from the camera: right, away
      const t0 = S.pace.walk * .5, a0 = Math.atan2(e.z, e.x) + PI - .5 - gait(t0, S.pace.v, S.pace.walk, S.pace.stand).way / S.walk[0][2]; // the first one begins side-on, then turns towards the camera
      act = t => { all.forEach(({ a, x, z, r }, i) => stroll(a, t + t0, x, z, { ...S.pace, r, a0: a0 + i * 2, land: h })); const p = all[0].a.g.position; spot.set(p.x * .9, y0 + S.aim, p.z * .9); };
    } else if (S.crawl) { const a = make(); g.add(a.g); act = t => { const w = gait(t, .035, 11, 5), [x, z, d] = loop(0, 0, .16, w.way, .12), y = h(x, z), q = .06, a1 = h(x + cos(d) * q, z + sin(d) * q), a2 = h(x - cos(d) * q, z - sin(d) * q); a.g.rotation.order = 'YZX'; a.g.position.set(x, max(y, (a1 + a2) / 2) + .006, z); a.g.rotation.set(0, -d, Math.atan2(a1 - a2, 2 * q)); a.crawl(w.way / a.stride, .35 + .65 * w.k); spot.set(x * .9, y0 + S.aim, z * .9); }; }
    else { // a bird that sits: on the ground, or on a branch well above it
      const b = await make(S.size || 1), up = S.perch ? 1.1 : 0, y = y0 + up; b.g.position.y = y; g.add(b.g);
      if (up) { const w = S.perch, c = new THREE.CatmullRomCurve3([V(0, y - w - .02, -D * .75), V(.02, y - w, -.25), V(0, y - w, .1), V(-.03, y - w + .03, D * .6)]), m = new THREE.Mesh(new THREE.TubeGeometry(c, 30, w, 10), mat(0x5d5040)); m.castShadow = m.receiveShadow = true; g.add(m); const q = trunk(w * 2.2, 4, 2); q.position.set(0, h(0, -D * .75) - .03, -D * .75); g.add(q); }
      spot.y = y + S.aim; act = t => { const u = t * .32, n = floor(u), side = k => sin(k * 7.3) * 1.1; b.look(side(n) + (side(n + 1) - side(n)) * soft(.8, .95, u - n), sin(t * .5) * .06); };
    }
  }
  g.traverse(m => { if (m.isMesh && !m.isInstancedMesh && !m.material.transparent) { m.castShadow = !air && m.geometry.type !== 'PlaneGeometry'; m.receiveShadow = true; } });
  let begin = null; out.move = t => { begin ??= t; wind.value = t % 3600; flow?.(t); act(t - begin); }; act(0);
  out.drop = () => g.traverse(m => { m.skeleton?.dispose(); m.geometry?.dispose(); if (m.isInstancedMesh) m.dispose(); }); // the materials are few, and some are shared
  return out;
}
