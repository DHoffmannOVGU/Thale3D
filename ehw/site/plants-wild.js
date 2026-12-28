// Where the plants stand in the model, and what lies around them. Everything is built when someone opens the page of a plant (plants.js).
// The places are chosen by hand and only roughly right; rare plants stand away from any real site, on purpose.
import * as THREE from './vendor/three.js';
import { ground } from './terrain.js';
import { riverAt } from './river.js';
import { small } from './phone.js';
import { FLOWERS, tree, rng } from './plants-kinds.js';
import { boulder, many, tuft, leaf, green, wind } from './scenery.js';
import { habitat } from './plants-habitat.js';

const { sin, cos, PI, max, min, abs, hypot } = Math, TAU = 2 * PI, V = (x, y, z) => new THREE.Vector3(x, y, z), soft = (a, b, v) => { const t = max(0, min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
// beside the Bode: s metres down the river, off metres to the side of its middle
const bank = (s, off) => { const p = riverAt(s), a = riverAt(s - 3), b = riverAt(s + 3), l = hypot(b.x - a.x, b.z - a.z) || 1; return [p.x - (b.z - a.z) / l * off, p.z + (b.x - a.x) / l * off]; };

// at: [x, z]; eye: [direction to the camera, distance]; aim: height of the point looked at. Trees: tree, h = height. Flowers: grow = kinds
// with their number and how far they spread; on = what they grow on
export const PLACES = {
  oak: { at: [-1127, 630], tree: 'oak', h: 11, eye: [[.35, .16, -1], 21], aim: 5.2 },
  pine: { at: [-1147, 662], on: 'rock', tree: 'pine', h: 6.5, eye: [[-.35, .2, -1], 12], aim: 3.4 },
  lime: { at: [-742, 980], tree: 'lime', h: 19, eye: [[-.5, .2, -.85], 32], aim: 9 },
  yew: { at: [-1068, 838], tree: 'yew', h: 8, eye: [[.7, .25, .7], 15], aim: 3.6 },
  beech: { at: [-1331, 5982], tree: 'beech', h: 30, eye: [[-.8, .05, .6], 60], aim: 13.5 },
  alder: { at: bank(200, 13), tree: 'alder', h: 18, eye: [[.5, .2, .8], 34], aim: 7.6 },
  spruce: { at: [-1480, 6130], tree: 'spruce', h: 26, eye: [[-.8, .05, .6], 52], aim: 12 },
  town: { at: [70, 262], tree: 'redoak', h: 4.6, eye: [[.6, .2, .8], 9], aim: 2.3 },
  pink: { at: [-1158, 655], on: 'rock', grow: [['pink', 16, .62]], eye: [[-.4, .17, -.9], .8], aim: .1 },
  aster: { at: [-2150, 90], on: 'rock', stone: 0x4c4f52, grow: [['aster', 22, .62]], eye: [[.5, .16, .8], .8], aim: .1 },
  honesty: { at: [-1057, 829], on: 'leaves', grow: [['honesty', 40, 1.7]], eye: [[.6, .16, .8], 1.35], aim: .56 },
  liverleaf: { at: [-1376, 640], on: 'leaves', grow: [['liverleaf', 34, .95], ['anemone', 40, 1.5]], eye: [[-.6, .2, .7], .72], aim: .05 },
  butterbur: { at: bank(4640, 10), on: 'grass', grow: [['butterbur', 26, 1.5]], eye: [[.5, .2, .8], 1.6], aim: .17 },
  adonis: { at: [3851, 688], on: 'dry', grow: [['adonis', 13, .95]], eye: [[-.6, .1, .8], 1], aim: .24 },
  feather: { at: [3838, 676], on: 'dry', grow: [['feather', 26, 1.5]], eye: [[-.8, .1, .6], 1.8], aim: .42 },
  heather: { at: [3868, 602], on: 'dry', grow: [['heather', 44, 1.4]], eye: [[-.3, .14, -.9], 1.7], aim: .26 }
};


const SWING = .55; // how far the picture of a flower turns to each side; neighbours stand behind and beside the plant, so that nothing gets between
const view = (p, r) => ({ eye: V(...p.eye[0]), d: p.eye[1], r });

// Returns { g, spot } and what else look.js wants to know: a group at its place, and the point the camera looks at
export function build(id) {
  const p = PLACES[id], [x, z] = p.at, y = ground(x, z), g = new THREE.Group(), rn = rng(Math.round(abs(x * 3 + z)) + 7), front = Math.atan2(p.eye[0][0], p.eye[0][2]); g.position.set(x, y, z);
  const wide = p.tree ? 0 : max(...p.grow.map(q => q[2])) * 2.4 + .8, few = small() ? .6 : 1, { h, xz, bare, bushes, near, far, swing = SWING, move } = habitat(id, g, front, p.eye[1], wide, p.h);
  const more = { near, far, swing, live: true, move: t => { wind.value = t % 3600; move(t); } };
  if (p.tree) { let up = h(0, 0); if (p.on === 'rock') { g.updateMatrixWorld(true); up = new THREE.Raycaster(V(x, y + 9, z), V(0, -1, 0)).intersectObjects(g.children.filter(m => m.isMesh && !m.isInstancedMesh))[0].point.y - y; } const o = tree(p.tree, p.h); o.position.y = up - .02 * p.h; o.rotation.y = 1; g.add(o); if (id === 'yew') { const a = arils(o, rn); a.position.y = o.position.y; g.add(a); } return { ...view(p, p.h * 1.8), ...more, g, spot: V(x, y + up + p.aim, z) }; }
  let top = h;
  if (p.on === 'rock') { const rocks = [[0, -.05, .95, .42], [1.05, .5, .6, .6], [-1, .55, .55, .5], [.5, -1.05, .7, .55], [-.75, -.85, .5, .5]].map(([a, b, r, f], i) => { const q = boulder(r, f, i * 2.3 + 1, p.stone); q.position.set(a, h(a, b) - r * f * .25, b); q.updateMatrixWorld(); g.add(q); return q; }), ray = new THREE.Raycaster(); top = (a, b) => { ray.set(V(a, 6, b), V(0, -1, 0)); return max(h(a, b), ray.intersectObjects(rocks)[0]?.point.y ?? -9); }; }
  const dist = p.eye[1] * cos(Math.atan(p.eye[0][1] / hypot(p.eye[0][0], p.eye[0][2]))), inWay = (u, w) => { const d = hypot(u, w), a = Math.atan2(u, w) - front; return d > dist * .6 && d < dist * 1.45 && cos(a) > cos(SWING + .35); }; // none where the camera passes
  for (const [kind, n, r] of p.grow) { const sets = [[], [], []], put = []; for (let i = 0; i < 900 && put.length < max(8, n * few); i++) { const a = rn() * TAU, d = put.length ? r * Math.sqrt(rn()) : 0, u = cos(a) * d, w = sin(a) * d; if (inWay(u, w) || put.some(q => hypot(q[0] - u, q[1] - w) < r * 1.15 / Math.sqrt(n))) continue; put.push([u, w]); sets[put.length === 1 ? 0 : put.length % 5 === 3 ? 2 : put.length % 2].push([u, top(u, w) - .004, w, rn() * TAU, .82 + rn() * .32, .06]); }
    sets.forEach((l, i) => { if (!l.length) return; const m = many(kind === 'heather' && small() ? thin(FLOWERS[kind](i), 2) : FLOWERS[kind](i), green, l); m.castShadow = true; g.add(m); }); }
  // grass and leaves lie evenly over the patch
  const spread = (n, lift, s0, s1, lean, r = wide * .86) => Array.from({ length: n * few | 0 }, () => { const a = rn() * TAU, d = r * Math.sqrt(rn()), u = cos(a) * d, w = sin(a) * d; return [u, top(u, w) + lift, w, rn() * TAU, s0 + rn() * (s1 - s0), lean]; }).filter(q => !bare?.(q[0], q[2]));
  const tint = cs => (c, i) => c.set(cs[i % cs.length]).multiplyScalar(.75 + .45 * abs(sin(i * 7.7)));
  if (p.on === 'leaves') { const l = leaf(); g.add(many(l, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: .85 }), spread(6500, .012, .5, 1, .3), tint([0x8a5a2c, 0x6e4524, 0x9a7040, 0x59391f, 0x7d6a34]))); }
  const [tall, n, cs] = { rock: [.09, 160, [0x9aa05c, 0xb4ad6a]], leaves: [.12, 160, [0x6f8a3c]], grass: [.2, 2600, [0x7f9a44, 0x94a850, 0x6c863a]], dry: [.16, id === 'feather' ? 2200 : 4200, [0xb7ac68, 0xa3a45c, 0xc9bd80, 0x8f9a50]] }[p.on];
  for (const k of [0, 1]) g.add(many(tuft(rng(k + 5), tall), green, spread(n / 2, -.004, .5, 1.15, .1), tint(cs)));
  if (bushes) { const [n, s0, s1] = bushes, l = Array.from({ length: n * few | 0 }, () => { const s = s0 + (s1 - s0) * rn(), [u, w] = xz((rn() - .5) * (4 + s * 2), s); return [u, h(u, w), w, rn() * TAU, 1.1 + rn() * .8, .06]; }); g.add(many(thin(FLOWERS[id](1), 30), green, l)); }
  return { ...view(p, 2.6), g, spot: V(x, y + top(0, 0) + p.aim, z), ...more, low: .1 };
}
// The same plant for further away: one triangle out of n, enlarged to fill the gaps
function thin(g, n) {
  const q = g.index ? g.toNonIndexed() : g, o = new THREE.BufferGeometry(), k = Math.sqrt(n) * .8, count = q.attributes.position.count / 3;
  for (const name in q.attributes) { const s = q.attributes[name], l = []; for (let i = 0; i < count; i += n) for (let v = 0; v < 3; v++) for (let c = 0; c < s.itemSize; c++) { const at = j => s.array[(i * 3 + j) * s.itemSize + c], mid = (at(0) + at(1) + at(2)) / 3; l.push(name === 'position' ? mid + (at(v) - mid) * k : at(v)); } o.setAttribute(name, new THREE.Float32BufferAttribute(l, s.itemSize)); }
  return o;
}
// The red fruits of the yew, on the outside of its crown. Drawn a little larger than they are, or nobody would see them
function arils(o, rn) { const a = o.geometry.attributes.position, l = []; for (let i = 0; i < 420; i++) { const k = rn() * a.count | 0; if (a.getY(k) > .12) l.push([a.getX(k) * o.scale.x * .95, a.getY(k) * o.scale.y, a.getZ(k) * o.scale.z * .95, 0, .7 + rn() * .5]); } const m = many(new THREE.SphereGeometry(.022, 7, 5), new THREE.MeshStandardMaterial({ color: 0xd3261c, roughness: .35 }), l); m.rotation.y = 1; return m; }
// Gives the memory of a place back
export function drop(g) { g.removeFromParent(); g.traverse(m => { if (!m.isMesh) return; m.geometry.dispose(); m.dispose?.(); if (m.material !== green) { m.material.dispose(); } }); }
