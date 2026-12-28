// Where the plants stand in the model, and what lies around them. Everything is built when someone opens the page of a plant (plants.js).
// The places are chosen by hand and only roughly right; rare plants stand away from any real site, on purpose.
import * as THREE from './vendor/three.js';
import { mergeVertices } from './vendor/BufferGeometryUtils.js';
import { ground } from './terrain.js';
import { riverAt } from './river.js';
import { rocky } from './rock.js';
import { small } from './phone.js';
import { FLOWERS, tree, rng } from './plants-kinds.js';

const { sin, cos, PI, max, min, abs, hypot } = Math, TAU = 2 * PI, V = (x, y, z) => new THREE.Vector3(x, y, z), soft = (a, b, v) => { const t = max(0, min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
// beside the Bode: s metres down the river, off metres to the side of its middle
const bank = (s, off) => { const p = riverAt(s), a = riverAt(s - 3), b = riverAt(s + 3), l = hypot(b.x - a.x, b.z - a.z) || 1; return [p.x - (b.z - a.z) / l * off, p.z + (b.x - a.x) / l * off]; };

// at: [x, z]; eye: [direction to the camera, distance]; aim: height of the point looked at. Trees: tree, h = height. Flowers: grow = kinds
// with their number and how far they spread; on = what they grow on
export const PLACES = {
  oak: { at: [-1127, 630], tree: 'oak', h: 11, eye: [[.35, .16, -1], 19], aim: 5.2 },
  pine: { at: [-1147, 662], tree: 'pine', h: 6.5, eye: [[-.35, .2, -1], 12], aim: 3.4 },
  lime: { at: [-742, 980], tree: 'lime', h: 19, eye: [[-.5, .2, -.85], 32], aim: 9 },
  yew: { at: [-1068, 838], tree: 'yew', h: 8, eye: [[.7, .25, .7], 15], aim: 3.6 },
  beech: { at: [-1331, 5982], tree: 'beech', h: 30, eye: [[-.8, .05, .6], 60], aim: 13.5 },
  alder: { at: bank(200, 13), tree: 'alder', h: 18, eye: [[.5, .12, .8], 30], aim: 8.4 },
  spruce: { at: [-1480, 6130], tree: 'spruce', h: 26, eye: [[-.8, .05, .6], 52], aim: 12 },
  town: { at: [70, 262], tree: 'redoak', h: 4.6, eye: [[.6, .2, .8], 9], aim: 2.3 },
  pink: { at: [-1158, 655], on: 'rock', grow: [['pink', 16, .62]], eye: [[-.4, .5, -.9], .62], aim: .1 },
  aster: { at: [-2150, 90], on: 'rock', grow: [['aster', 22, .62]], eye: [[.5, .45, .8], .6], aim: .1 },
  honesty: { at: [-1057, 829], on: 'leaves', grow: [['honesty', 40, 1.7]], eye: [[.6, .16, .8], 1.35], aim: .56 },
  liverleaf: { at: [-1376, 640], on: 'leaves', grow: [['liverleaf', 34, .95], ['anemone', 40, 1.5]], eye: [[-.6, .55, .7], .62], aim: .05 },
  butterbur: { at: bank(4640, 10), on: 'grass', grow: [['butterbur', 26, 1.5]], eye: [[.5, .32, .8], 1.15], aim: .17 },
  adonis: { at: [3851, 688], on: 'dry', grow: [['adonis', 13, .95]], eye: [[-.6, .4, .8], .85], aim: .17 },
  feather: { at: [3838, 676], on: 'dry', grow: [['feather', 26, 1.5]], eye: [[-.8, .22, .6], 1.6], aim: .42 },
  heather: { at: [3868, 602], on: 'dry', grow: [['heather', 44, 1.4]], eye: [[-.3, .42, -.9], 1.5], aim: .17 }
};

export const wind = { value: 0 };
// Lit from both sides, with some light shining through; sways more the higher it stands
export const green = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .75, side: THREE.DoubleSide });
green.onBeforeCompile = s => { s.uniforms.uWind = wind; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uWind;').replace('#include <begin_vertex>', `#include <begin_vertex>
  #ifdef USE_INSTANCING
  { float at = instanceMatrix[3].x * 1.7 + instanceMatrix[3].z * 2.3, k = position.y * position.y * .22 + position.y * .012; transformed.x += k * (sin(uWind * 1.6 + at) + .4 * sin(uWind * 3.9 + at * 2.)); transformed.z += k * .7 * sin(uWind * 1.3 + at * 1.4); }
  #endif`); s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * .16;'); };

const LAND = { rock: [0x45433d, 0x625f56], leaves: [0x4d3b26, 0x6a5232], grass: [0x5f6a36, 0x7b8445], dry: [0x6c6f3c, 0x8a8850] };
// A piece of even ground; h(x, z) is its height above the middle of the place
export function patch(on, r, seed) {
  const n = 90, g = new THREE.PlaneGeometry(2 * r, 2 * r, n, n).rotateX(-PI / 2), a = g.attributes.position, C = [], [c0, c1] = LAND[on].map(c => new THREE.Color(c)), c = new THREE.Color(), rough = on === 'rock' ? .05 : .018;
  const wave = (x, z) => sin(x * 3.1 + seed) * cos(z * 2.7) + .5 * sin(x * 7.3 + z * 5.1) + .25 * sin(x * 17 - z * 13 + seed) + .12 * sin(x * 41 + z * 37), h = (x, z) => { const d = hypot(x, z) / r; return .12 * (1 - soft(.55, 1, d)) - .5 * soft(.8, 1.1, d) + rough * wave(x, z); };
  for (let i = 0; i < a.count; i++) { const x = a.getX(i), z = a.getZ(i); a.setY(i, h(x, z)); c.copy(c0).lerp(c1, max(0, min(1, .5 + .35 * wave(x * 2, z * 2)))); C.push(c.r, c.g, c.b); } g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals();
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }), o = new THREE.Mesh(g, on === 'rock' ? rocky(m, .3) : m); o.receiveShadow = true; return { o, h };
}
export function boulder(r, flat, seed) { const g = mergeVertices(new THREE.IcosahedronGeometry(1, 14).deleteAttribute('uv').deleteAttribute('normal')), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const p = V().fromBufferAttribute(a, i), q = seed * 1.7, k = .86 + .15 * sin(p.x * 2.7 + q) * cos(p.z * 3.1 + q) + .08 * sin(p.y * 5 + p.x * 4 + q) + .03 * sin(p.x * 13 + q) * cos(p.z * 11) + .012 * sin(p.x * 31 + p.y * 27) * cos(p.z * 29); a.setXYZ(i, p.x * k * r, min(p.y * k, .7 + .04 * sin(p.x * 5 + q) * cos(p.z * 6)) * r * flat, p.z * k * r * .85); } g.computeVertexNormals(); const o = new THREE.Mesh(g, rocky(new THREE.MeshStandardMaterial({ color: 0x5c5a53, roughness: .95 }), .35)); o.castShadow = o.receiveShadow = true; o.rotation.y = seed; return o; }
// Many of one shape, thrown over the patch: list of [x, y, z, turn, size, lean]
export function many(g, m, list, tint) { const o = new THREE.InstancedMesh(g, m, list.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color(); list.forEach(([x, y, z, t, s, l = 0], i) => { o.setMatrixAt(i, M.compose(V(x, y, z), q.setFromEuler(e.set(l * sin(i), t, l * cos(i * 1.7), 'YXZ')), V(s, s, s))); if (tint) o.setColorAt(i, tint(c, i)); }); o.computeBoundingSphere(); o.receiveShadow = true; return o; }
export function tuft(rn, tall, w = .0016) { const P = [], C = []; for (let i = 0; i < 12; i++) { const a = rn() * TAU, l = tall * (.5 + rn() * .5), lean = .2 + rn() * .6, bx = cos(a) * rn() * .02, bz = sin(a) * rn() * .02, at = t => [bx + cos(a) * lean * l * t * t, l * t * (1 - .25 * t * lean), bz + sin(a) * lean * l * t * t], put = (t, s) => { const p = at(t), k = w * (1 - t) * s; P.push(p[0] - sin(a) * k, p[1], p[2] + cos(a) * k); const v = .6 + .5 * t; C.push(v, v, v); }; for (let k = 0; k < 3; k++) { const t = k / 3, u = (k + 1) / 3; put(t, -1); put(t, 1); put(u, 1); put(t, -1); put(u, 1); put(u, -1); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); return g; }

// A dead leaf, slightly curled
export function leaf() { const s = new THREE.Shape(); s.moveTo(0, -.045); s.bezierCurveTo(.034, -.025, .03, .02, 0, .05); s.bezierCurveTo(-.03, .02, -.034, -.025, 0, -.045); const l = new THREE.ShapeGeometry(s, 8).rotateX(-PI / 2), q = l.attributes.position; for (let i = 0; i < q.count; i++) q.setY(i, .25 * abs(q.getX(i)) + 2.2 * q.getZ(i) ** 2); l.computeVertexNormals(); return l; }

const SWING = .55; // how far the picture of a flower turns to each side
const view = (p, r) => ({ eye: V(...p.eye[0]), d: p.eye[1], r });
// Even ground under a tree; the haze hides where it ends
function meadow(h, rn) { const q = new THREE.PlaneGeometry(h * 13, h * 13, 90, 90).rotateX(-PI / 2), n = q.attributes.position.count, [a, b] = LAND.grass.map(c => new THREE.Color(c)), c = new THREE.Color(), C = []; for (let i = 0; i < n; i++) { c.copy(a).lerp(b, rn()); C.push(c.r, c.g, c.b); } q.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); const o = new THREE.Mesh(q, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 })); o.receiveShadow = true; return o; }

// Returns { g, spot } and what else look.js wants to know: a group at its place, and the point the camera looks at
export function build(id) {
  const p = PLACES[id], [x, z] = p.at, y = ground(x, z), g = new THREE.Group(), rn = rng(Math.round(abs(x * 3 + z)) + 7); g.position.set(x, y, z);
  if (p.tree) { const o = tree(p.tree, p.h); o.position.y = -.02 * p.h; o.rotation.y = 1; g.add(meadow(p.h, rn), o); if (id === 'yew') g.add(arils(o, rn)); return { ...view(p, p.h * 1.5), g, spot: V(x, y + p.aim, z), near: p.h, far: p.h * 5 }; }
  const wide = max(...p.grow.map(q => q[2])) * 2.4 + .8, few = small() ? .6 : 1, { o, h } = patch(p.on, wide, rn() * 9); g.add(o); let top = h;
  if (p.on === 'rock') { const rocks = [[0, -.05, .95, .42], [1.05, .5, .6, .6], [-1, .55, .55, .5], [.5, -1.05, .7, .55], [-.75, -.85, .5, .5]].map(([a, b, r, f], i) => { const q = boulder(r, f, i * 2.3 + 1); q.position.set(a, h(a, b) - r * f * .25, b); q.updateMatrixWorld(); g.add(q); return q; }), ray = new THREE.Raycaster(); top = (a, b) => { ray.set(V(a, 6, b), V(0, -1, 0)); return max(h(a, b), ray.intersectObjects(rocks)[0]?.point.y ?? -9); }; }
  const front = Math.atan2(p.eye[0][0], p.eye[0][2]), dist = p.eye[1] * cos(Math.atan(p.eye[0][1] / hypot(p.eye[0][0], p.eye[0][2]))), inWay = (u, w) => { const d = hypot(u, w), a = Math.atan2(u, w) - front; return d > dist * .6 && d < dist * 1.45 && cos(a) > cos(SWING + .35); }; // none where the camera passes
  for (const [kind, n, r] of p.grow) { const sets = [[], [], []], put = []; for (let i = 0; i < 900 && put.length < max(8, n * few); i++) { const a = rn() * TAU, d = put.length ? r * Math.sqrt(rn()) : 0, u = cos(a) * d, w = sin(a) * d; if (inWay(u, w) || put.some(q => hypot(q[0] - u, q[1] - w) < r * 1.15 / Math.sqrt(n))) continue; put.push([u, w]); sets[put.length === 1 ? 0 : put.length % 5 === 3 ? 2 : put.length % 2].push([u, top(u, w) - .004, w, rn() * TAU, .82 + rn() * .32, .06]); }
    sets.forEach((l, i) => { if (!l.length) return; const m = many(FLOWERS[kind](i), green, l); m.castShadow = true; g.add(m); }); }
  // grass and leaves lie evenly over the patch
  const spread = (n, lift, s0, s1, lean, r = wide * .86) => Array.from({ length: n * few | 0 }, () => { const a = rn() * TAU, d = r * Math.sqrt(rn()), u = cos(a) * d, w = sin(a) * d; return [u, top(u, w) + lift, w, rn() * TAU, s0 + rn() * (s1 - s0), lean]; });
  const tint = cs => (c, i) => c.set(cs[i % cs.length]).multiplyScalar(.75 + .45 * abs(sin(i * 7.7)));
  if (p.on === 'leaves') { const l = leaf(); g.add(many(l, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: .85 }), spread(5200, .003, .5, 1, .3), tint([0x8a5a2c, 0x6e4524, 0x9a7040, 0x59391f, 0x7d6a34]))); }
  const [tall, n, cs] = { rock: [.09, 160, [0x9aa05c, 0xb4ad6a]], leaves: [.12, 160, [0x6f8a3c]], grass: [.2, 2600, [0x7f9a44, 0x94a850, 0x6c863a]], dry: [.16, 4200, [0xb7ac68, 0xa3a45c, 0xc9bd80, 0x8f9a50]] }[p.on];
  for (const k of [0, 1]) g.add(many(tuft(rng(k + 5), tall), green, spread(n / 2, -.004, .5, 1.15, .1), tint(cs)));
  return { ...view(p, 2.6), g, spot: V(x, y + top(0, 0) + p.aim, z), near: wide * .25, far: wide * .8, swing: SWING, low: .15, live: true, move: t => { wind.value = t % 3600; } };
}
// The red fruits of the yew, on the outside of its crown. Drawn a little larger than they are, or nobody would see them
function arils(o, rn) { const a = o.geometry.attributes.position, l = []; for (let i = 0; i < 420; i++) { const k = rn() * a.count | 0; if (a.getY(k) > .12) l.push([a.getX(k) * o.scale.x * .95, a.getY(k) * o.scale.y, a.getZ(k) * o.scale.z * .95, 0, .7 + rn() * .5]); } const m = many(new THREE.SphereGeometry(.022, 7, 5), new THREE.MeshStandardMaterial({ color: 0xd3261c, roughness: .35 }), l); m.rotation.y = 1; return m; }
// Gives the memory of a place back
export function drop(g) { g.removeFromParent(); g.traverse(m => { if (!m.isMesh) return; m.geometry.dispose(); m.dispose?.(); if (m.material !== green) { m.material.dispose(); } }); }
