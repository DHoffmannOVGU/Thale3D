// What stands around each plant in its small picture (plants-wild.js): the wood, the river bank, the rocks or the steppe where it grows.
// A stage set after the kind of place that the sources name, not a copy of a real spot; that is said in the notes in plants.js.
// Everything is laid out as seen by the camera: t metres to the right, s metres further away, the plant at 0, 0.
import * as THREE from './vendor/three.js';
import { rocky } from './rock.js';
import { small } from './phone.js';
import { W } from './world.js';
import { LAND, boulder, many, tuft, trunk, clumps, litter, water, green, mat } from './scenery.js';
import { tree, rng } from './plants-kinds.js';

const { sin, cos, PI, max, min, abs, hypot } = Math, TAU = 2 * PI, soft = (a, b, v) => { const t = max(0, min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const SAND = 0xa58f6c, SLATE = 0x4c4f52, GRANITE = 0x6a675f, FALLEN = [0x8a5a2c, 0x6e4524, 0x9a7040, 0x59391f, 0x7d6a34];

// Fallen leaves or short grass as a small grey picture that repeats over the ground
const floors = [];
function floor(dead) {
  const id = dead ? 1 : 0; if (floors[id]) return floors[id]; const n = 512, c = document.createElement('canvas'), q = c.getContext('2d'), rn = rng(id + 4); c.width = c.height = n; q.fillStyle = '#c4c4c4'; q.fillRect(0, 0, n, n);
  for (let i = 0; i < (dead ? 1500 : 5200); i++) { const x = rn() * n, y = rn() * n, a = rn() * TAU, v = 120 + 135 * rn() | 0, l = dead ? 9 + rn() * 8 : 5 + rn() * 9; q.fillStyle = `rgb(${v},${v},${v})`; for (const u of [-n, 0, n]) for (const w of [-n, 0, n]) { if (x + u < -20 || x + u > n + 20 || y + w < -20 || y + w > n + 20) continue; q.beginPath(); q.ellipse(x + u, y + w, l, dead ? l * .55 : 1.1, a, 0, TAU); q.fill(); } }
  const t = floors[id] = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; t.colorSpace = THREE.SRGBColorSpace; return t;
}

// Ground in rings, fine in the middle and coarse far away; rise(t, s) is its shape, `rough` the small bumps
function land(S, R, rough, f, seed) {
  const n = 120, m = 170, r0 = R / 600, P = [0, 0, 0], C = [], I = [], [c0, c1, c2, c3] = [...S.on, ...(S.far || S.on)].map(c => new THREE.Color(c)), c = new THREE.Color(), d = new THREE.Color(), F = [sin(f), cos(f)];
  const wave = (x, z) => sin(x * 3.1 + seed) * cos(z * 2.7) + .5 * sin(x * 7.3 + z * 5.1) + .25 * sin(x * 17 - z * 13 + seed) + .12 * sin(x * 41 + z * 37), at = (x, z) => [x * F[1] - z * F[0], -x * F[0] - z * F[1]];
  const k = S.grain || 1, h = (x, z) => rough * wave(x / k, z / k) + (S.rise ? S.rise(...at(x, z)) : 0);
  for (let i = 1; i <= n; i++) for (let j = 0; j < m; j++) { const r = r0 * 600 ** ((i - 1) / (n - 1)), a = j / m * TAU; P.push(cos(a) * r, 0, sin(a) * r); }
  for (let i = 0; i < P.length; i += 3) { const x = P[i], z = P[i + 2], w = max(0, min(1, .5 + .35 * wave(x * 2 / k, z * 2 / k))), e = S.far ? soft(...S.edge, S.by ? S.by(...at(x, z)) : hypot(x, z)) : 0; P[i + 1] = h(x, z); c.copy(c0).lerp(c1, w).lerp(d.copy(c2).lerp(c3, w), e); C.push(c.r, c.g, c.b); }
  for (let j = 0; j < m; j++) { const q = (j + 1) % m; I.push(0, 1 + q, 1 + j); for (let i = 0; i < n - 1; i++) { const a = 1 + i * m, b = a + m; I.push(a + j, a + q, b + j, a + q, b + q, b + j); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals();
  if (!S.stony) { const s = .5 * k ** .6; g.setAttribute('uv', new THREE.Float32BufferAttribute(Array.from({ length: P.length / 3 * 2 }, (_, i) => P[(i >> 1) * 3 + (i % 2) * 2] / s), 2)); }
  const q = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, map: S.stony ? null : floor(S.on === L.leaves || S.dead && !S.rocks) }), o = new THREE.Mesh(g, S.stony ? rocky(q, .3) : q); o.receiveShadow = true; return { o, h };
}

// on: colours near the plant, far: further away from edge[0] to edge[1] metres (by: measured in another way); rise(t, s): shape of the ground
// trees: [kind, [[t, s, height], …]]; poles: trunks of a wood [how many, radius, from, to]; rocks: [t, s, radius, height / radius, colour, moss, height of its top]
// grass: [how many, height, width of a blade, colours, bare middle]; dead: fallen leaves [how many, size, bare middle]; river: [s of its middle, half its width, level]
const L = LAND, GREENS = [0x7f9a44, 0x94a850, 0x6c863a], DRY = [0xb7ac68, 0xa3a45c, 0xc9bd80, 0x8f9a50];
// a row of the same kind on both sides and behind, a little irregular
const stand = (seed, h, rows, gap) => { const rn = rng(seed), l = []; rows.forEach(([s, half], i) => { for (let t = -half; t <= half; t += gap) { const u = t + (rn() - .5) * gap * .6 + (i % 2) * gap / 2, v = s + (rn() - .5) * gap * .5; if (abs(u) > gap * .7 || v > gap * .8) l.push([u, v, h * (.8 + rn() * .3)]); } }); return l; };
// the broken sandstone ribs of the Teufelsmauer, from t0 to t1
const ribs = (s, t0, t1, H, seed) => { const rn = rng(seed), l = []; for (let t = t0; t < t1; t += H * (.32 + rn() * .3)) { const h = H * (.35 + .65 * rn() ** .7); l.push([t, s + (rn() - .5) * H * .25, H * (.26 + rn() * .16), h / H * 3.1, SAND, .12]); } return l; };
const HABITAT = {
  // trees: metres of the real tree
  oak: { on: [0x6f6a42, 0x8a8354], far: L.leaves, edge: [16, 40], grain: 7, R: 170, rise: (t, s) => .05 * s - 26 * soft(9, 46, -t - s * .12) - 2.4 * soft(6, 18, -s), swing: .5, fog: [6, 110],
    trees: { oak: [[8.5, 4, 9.5], [13.5, 11, 11], [4.5, 12, 10], [-3.5, 17, 9], [19, 3, 10], [10, 20, 12], [0, 27, 11], [19, 24, 12], [26, 14, 12], [8, 33, 12], [-7, 33, 10], [30, 30, 12]], pine: [[-7.2, 6.5, 6]] },
    rocks: [[-4.6, 1.5, 2.6, .8], [-6.6, -1.5, 2.2, .7], [-8, 4, 3, 1], [2.6, -3.4, 1.1, .6], [-1.8, -2.6, .8, .6], [5, 1.5, 1.4, .7], [-46, 66, 26, 1.5], [-76, 44, 24, 1.3], [-14, 104, 30, 1.2]], grass: [2600, .42, .014, [0xa9a262, 0x8f9a4c, 0xb9ac70], .5], dead: [1200, 1.6, 0] },
  pine: { on: L.rock, far: L.grass, edge: [36, 60], stony: 1, grain: 4, R: 170, rise: (t, s) => -42 * soft(3.5, 34, s) - 26 * soft(4.5, 34, abs(t)) * (1 - soft(20, 50, s)) - 9 * soft(4, 13, -s) + 46 * soft(46, 120, s), swing: .5, fog: [14, 150],
    trees: { beech: stand(21, 13, [[62, 80], [74, 90], [86, 100], [100, 110], [116, 120]], 9), pine: [[4.6, 3, 4], [-4.4, 1.8, 3.2], [6.6, 1, 2.6], [-6.4, 5, 5]] },
    rocks: [[0, .4, 3.3, .5], [-3.2, 1.6, 2.4, .8], [3.4, 1.9, 2.7, .75], [1.6, -2.2, 1.7, .6], [-2.4, -1.9, 1.3, .7], [5.8, .2, 2.2, .8], [-6, 3.6, 2.9, 1], [-34, 54, 11, 4.4, 3], [-19, 84, 13, 3.8, 6], [21, 68, 10, 4.6, 1], [44, 78, 14, 3.6, 7], [70, 56, 14, 3.6, 5], [-66, 74, 16, 3.2, 8]].map(r => [...r.slice(0, 4), GRANITE, .22, r[4]]), grass: [260, .3, .012, DRY, .6], top: 1 },
  lime: { on: L.leaves, far: L.grass, edge: [30, 70], grain: 9, R: 230, rise: (t, s) => .34 * s * soft(-14, 14, s) + .06 * s, swing: .5, fog: [16, 130], blocks: [130, 26, .45, 1.7],
    trees: { lime: stand(4, 17, [[13, 34], [26, 44], [40, 60]], 13).concat([[-15, 2, 16], [16, 3, 18]]) }, grass: [1500, .5, .02, [0x6f8a3c, 0x5f7a38], 1], dead: [2600, 2.4, 0] },
  yew: { on: L.leaves, grain: 5, R: 130, rise: (t, s) => .5 * s * soft(-9, 9, s) + .1 * s, swing: .5, fog: [5, 62], poles: [46, .3, 5, 42], blocks: [34, 12, .3, 1.3],
    trees: { beech: [[-9, 13, 24], [8, 15, 25], [0, 24, 26], [-19, 20, 25], [19, 22, 25]], yew: [[-7.5, 6, 5.5], [9, 9, 6.5]] }, grass: [2200, .4, .02, [0x5f7a38, 0x4f6c34], .8], dead: [6500, 1.7, 0] },
  beech: { on: L.leaves, grain: 14, R: 330, rise: (t, s) => .03 * s, swing: .5, fog: [30, 140],
    trees: { beech: stand(9, 30, [[15, 100], [28, 100], [42, 100], [58, 100]], 15).concat([[-24, -3, 29], [25, -1, 31]]) }, grass: [900, .5, .03, [0x6f8a3c, 0x5f7a38], 1], dead: [7000, 4, 0], rocks: [[9, -6, 1.1, .6], [-7, 4, 1.5, .6]] },
  alder: { on: L.grass, grain: 9, tame: .5, R: 230, river: [9.5, 6, -1], rise: (t, s) => -2.2 * (1 - soft(4.4, 8, abs(s - 9.5 + 1.3 * sin(t * .09)))) + .03 * max(0, s - 16), swing: .5, fog: [18, 150],
    trees: { alder: stand(12, 16, [[.6, 62]], 11.5).concat(stand(5, 15, [[20, 60]], 9)), beech: stand(6, 22, [[36, 80], [54, 100]], 15) },
    rocks: [[-4, 5.4, 1.1, .8], [5, 6, 1.5, .8], [8.5, 9.6, 1.6, 1], [-7.5, 10, 1.7, 1], [-13, 7, 1.4, .9], [15, 7, 1.6, .9], [-3.4, 12.4, 1.3, 1], [3, -3, .7, .6], [19, 11, 1.7, 1]].map(r => [...r, GRANITE, .4]), grass: [5200, .7, .02, GREENS, .6] },
  spruce: { on: [0x5a4229, 0x6e5434], far: L.leaves, edge: [60, 120], grain: 12, R: 300, rise: (t, s) => .03 * s, swing: .5, fog: [22, 115],
    trees: { spruce: stand(7, 26, [[13, 85], [21, 85], [30, 85], [42, 90]], 8.5).concat([[-12, 3, 23], [13, 4, 24], [-21, -1, 25], [22, 0, 26]]) }, grass: [1500, .5, .03, [0x7c9440, 0x90a050], 1], dead: [900, 2, 0], stumps: [[8, -9], [-6, -7], [-11, -12]] },
  town: { on: L.grass, grain: 2, tame: .3, R: 120, rise: () => 0, swing: .5, fog: [14, 80], town: 1, trees: { lime: [[-9, 11, 9], [11, 12, 10], [-19, 9, 9], [22, 11, 10]], redoak: [[5.4, 2.6, 4.2], [-5.6, 2.8, 4.4], [10.6, 2.4, 4.5], [-11, 3, 4.2]] }, grass: [5000, .07, .008, GREENS, 0] },
  // flowers: everything a hand's breadth to a few steps away, and what stands behind
  liverleaf: { on: L.leaves, R: 34, rise: (t, s) => .1 * max(0, s - 1), fog: [1.2, 17], poles: [44, .17, 1.9, 20], dead: [2600, 1.1, 2.6], rocks: [[1.5, 1.3, .32, .6], [-2.4, 2.4, .5, .6]], grass: [260, .16, .004, [0x6f8a3c], 1.6], roots: 1 },
  honesty: { on: L.leaves, far: [0x4a4a2a, 0x5f6436], edge: [3, 9], R: 34, rise: (t, s) => .38 * max(0, s - 1.6), fog: [1.4, 17], poles: [34, .19, 3.4, 20], dead: [2200, 1.1, 3], rocks: [[1.9, 1.7, .6, .7], [-2, 2.1, .8, .7], [3.6, 3, 1.1, .8], [-4.2, 3.4, 1.2, .7], [.4, 4.4, 1.1, .7], [6, 5.4, 1.6, .8], [-1.6, 6.6, 1.3, .8]].map(r => [...r, GRANITE, .85]), grass: [900, .34, .008, [0x5f7a38, 0x6f8a3c], 1.8] },
  butterbur: { on: L.grass, far: [0x6d675a, 0x8a8372], edge: [.9, 1.5], by: (t, s) => s, R: 46, river: [6.3, 3.6, -.34], rise: (t, s) => -.16 * soft(1.2, 2.6, s) - .6 * soft(2.4, 4.2, s) + 1.25 * soft(8.8, 11.6, s), fog: [4, 40], pebbles: [1600, 1, 3.4],
    rocks: [[1.8, 2.6, .24, .6], [-2.2, 3.4, .4, .7], [3.4, 4.4, .6, .7], [-.6, 5.2, .45, .8], [-5, 5.6, .7, .7], [6.6, 6.8, .8, .8], [1.8, 7.4, .5, .8]].map(r => [...r, GRANITE, .25]), trees: { alder: stand(3, 11, [[13, 22], [18, 28], [25, 34]], 4.6) }, reeds: [900, .7, .012, GREENS, 9.6, 14] },
  adonis: { on: L.dry, R: 90, rise: (t, s) => .035 * max(0, s - 1.5), fog: [9, 74], grass: [5200, .3, .006, DRY, 2.4, 15], rocks: [...ribs(30, -26, 26, 6.6, 5), [-2.2, 3.6, .5, .5, SAND, .1], [3.4, 6, .7, .5, SAND, .1]] },
  feather: { on: L.dry, R: 90, rise: (t, s) => .05 * max(0, s - 2) + .02 * t, fog: [9, 74], grass: [5200, .4, .007, DRY, 3, 16], rocks: [...ribs(28, -6, 34, 6.8, 8), ...ribs(33, -28, -9, 4.6, 3), [2.7, 3.4, .5, .6, SAND, .1], [-3.8, 6, .8, .5, SAND, .1]] },
  heather: { on: [0x7d7048, 0xa39468], R: 90, rise: (t, s) => .05 * max(0, s - 2), fog: [9, 70], grass: [2600, .3, .006, DRY, 2.6, 16], bushes: [220, 2.6, 15], rocks: [...ribs(24, -22, 5, 6.4, 11), ...ribs(29, 6, 28, 4.4, 2), [1.9, 2.2, .42, .6, SAND, .15], [-3, 4.4, .7, .6, SAND, .15], [4.6, 6, .9, .6, SAND, .15]], trees: { pine: [[7, 10, 5], [10.5, 14, 6.5], [-13, 13, 6], [14, 19, 7]] } },
  pink: { on: L.rock, far: L.grass, edge: [28, 50], stony: 1, R: 150, rise: (t, s) => -34 * soft(1.3, 26, s) - 8 * soft(2.6, 14, abs(t)) * (1 - soft(20, 40, s)) + 44 * soft(34, 84, s), fog: [14, 120],
    rocks: [[-1.9, 1.1, .75, .9], [2.1, 1.3, .8, .8], [-15, 36, 6, 5, 5], [7, 52, 8, 4.4, 9], [25, 40, 7, 4.6, 6], [-36, 52, 10, 4, 10], [44, 62, 12, 3.6, 12], [-9, 76, 12, 3.6, 14]].map(r => [...r.slice(0, 4), GRANITE, .22, r[4]]), trees: { beech: stand(23, 11, [[48, 60], [58, 70], [68, 80], [80, 90]], 6.5), pine: [[-2.9, 2, 1.9], [4.4, 3.2, 2.4]] } },
  aster: { on: [0x3a3d3f, 0x565a5c], far: L.grass, edge: [28, 50], stony: 1, R: 150, rise: (t, s) => -32 * soft(1.3, 26, s) - 8 * soft(2.6, 14, abs(t)) * (1 - soft(20, 40, s)) + 44 * soft(34, 84, s), fog: [14, 120],
    rocks: [[2, 1.2, .8, .7], [-2.2, 1.4, .9, .6], [-21, 38, 8, 3.8, 5], [3, 56, 10, 3.6, 9], [27, 44, 9, 3.6, 6], [-42, 60, 13, 3.2, 11]].map(r => [...r.slice(0, 4), SLATE, .25, r[4]]), trees: { beech: stand(24, 11, [[48, 60], [58, 70], [68, 80], [80, 90]], 6.5), oak: [[-3.6, 2.2, 1.9], [4.6, 3, 2.2]] } }
};

// Few simple houses with a tiled roof, a path and a bench: a street with a lawn
function town(g, put) {
  const wall = mat(0xe6dcc6), tile = mat(0x9b4a35), glass = mat(0x4a5560, { roughness: .4 }), frame = mat(0xf4f1ea), wood = mat(0x7a5434), iron = mat(0x33383a), box = (m, w, h, d, t, y, s) => { const o = put(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m), t, y + h / 2, s); o.castShadow = o.receiveShadow = true; return o; };
  const panes = [], frames = [];
  for (const [t, s, w, h, c] of [[-27, 24, 12, 6.4, 0xe9d9b0], [-12, 25, 13, 5.8, 0xe8e2d6], [4, 25, 12, 6.6, 0xd9c2a0], [19, 24, 13, 5.9, 0xe6dcc6], [34, 23, 12, 6.5, 0xdfe0d8]]) {
    const o = box(wall.clone(), w, h, 8, t, 0, s); o.material.color.set(c); const r = new THREE.Shape([[-4.6, 0], [4.6, 0], [0, 4.4]].map(q => new THREE.Vector2(...q))), roof = put(new THREE.Mesh(new THREE.ExtrudeGeometry(r, { depth: w + .6, bevelEnabled: false }).translate(0, 0, -w / 2 - .3).rotateY(PI / 2), tile), t, h, s); roof.castShadow = true;
    for (const y of [1.6, 4.3]) for (let i = 0; i < 4; i++) { const x = t + (i - 1.5) * w / 4.3; if (y < 2 && i === 2) box(wood, 1.1, 2.3, .12, x, 0, s - 4.02); else { panes.push([x, y, s - 4.05]); frames.push([x, y, s - 4.01]); } }
  }
  for (const [l, m, w, h] of [[frames, frame, 1.25, 1.6], [panes, glass, 1, 1.35]]) for (const [t, y, s] of l) put(new THREE.Mesh(new THREE.BoxGeometry(w, h, .08), m), t, y, s);
  box(mat(0xb9ad95), 90, .05, 2.2, 0, .0, 5.6); box(mat(0x77787a), 110, .05, 6, 0, 0, 15.5); box(mat(0xb4b2ab), 110, .12, 1.6, 0, 0, 19.2); // path, street, pavement
  for (const y of [.42, .72, .9]) box(wood, 1.7, y < .5 ? .05 : .1, y < .5 ? .42 : .04, 2.6, y, y < .5 ? 4.1 : 4.32); for (const t of [1.95, 3.25]) box(iron, .06, .92, .42, t, 0, 4.14);
  for (const [t, s] of [[-.42, .3], [.42, .3], [0, -.48]]) { const o = put(new THREE.Mesh(new THREE.CylinderGeometry(.035, .04, 1.9, 8), mat(0xa58a62)), t, .95, s); o.castShadow = true; } // stakes that hold the young tree
}

// Puts the surroundings into g. f: direction of the camera, d: its distance, room: metres around the plant that stay free of loose stones; returns { h, fog, move, swing }
export function habitat(id, g, f, d, room, tall) {
  const S = HABITAT[id], rn = rng(id.length * 131 + id.charCodeAt(0)), few = small() ? .55 : 1, F = [sin(f), cos(f)], xz = (t, s) => [t * F[1] - s * F[0], -t * F[0] - s * F[1]], flow = [];
  const { o, h } = land(S, S.R, S.stony ? .05 * (S.grain || 1) ** .5 : .018 * (S.tame || 1) * (S.grain || 1) ** .8, f, 3), sky = W.night ? 0x33456a : 0xcfe0e4; g.add(o);
  const top = (t, s) => h(...xz(t, s)), put = (q, t, y, s) => { const [x, z] = xz(t, s); q.position.set(x, y, z); q.rotation.y += f + PI; g.add(q); return q; };
  const clear = (t, s, r) => !(s < 0 && abs(t) < r + .75 * -s); // nothing between the camera and the plant
  // the same geometry for all trees of a kind; dark trunks of the wood behind them
  for (const [kind, l] of Object.entries(S.trees || {})) for (const k of [0, 1]) { const part = l.filter((_, i) => i % 2 === k); if (!part.length) continue; const q = tree(kind, 1, 11 + k * 6), m = many(q.geometry, q.material, part.map(([t, s, H], i) => { const [x, z] = xz(t, s); return [x, h(x, z) - .02 * H, z, i * 2.4 + k, H]; })); m.castShadow = true; g.add(m); }
  if (S.poles) { const [n, r, s0, s1] = S.poles, sets = [[], [], []]; for (let i = 0; i < n; i++) { const s = s0 + (s1 - s0) * rn() ** 1.3, t = ((i * .618 + rn() * .2) % 1 - .5) * (4 + s * 2.1), [x, z] = xz(t, s); sets[i % 3].push([x, h(x, z) - .1 * r, z, rn() * TAU, .7 + rn() * .6, .05]); } sets.forEach((l, i) => { const q = trunk(r, r * 46, i + 1), m = many(q.geometry, q.material, l); m.castShadow = true; g.add(m); }); }
  (S.rocks || []).forEach(([t, s, r, flat, c, moss, up], i) => { const q = boulder(r, flat, i * 2.3 + 1, c, moss); put(q, t, up ? up - .7 * r * flat : top(t, s) - r * flat * (flat > 1.4 ? .12 : .3), s); });
  if (S.blocks) { const [n, R, r0, r1] = S.blocks, sets = [[], [], []]; for (let i = 0; i < n; i++) { const a = rn() * TAU, e = R * rn() ** .6, t = cos(a) * e, s = sin(a) * e, k = r0 + (r1 - r0) * rn() ** 2.2; if (e < r1 * .8 || !clear(t, s, .2)) continue; const [x, z] = xz(t, s); sets[i % 3].push([x, h(x, z) + .1 * k, z, rn() * TAU, k, .4]); } sets.forEach((l, i) => { const q = boulder(1, .75, i * 3 + 2, GRANITE, .7), m = many(q.geometry, q.material, l); m.castShadow = true; g.add(m); }); }
  if (S.river) { const y = S.river[2], k = tall ? 9 : 2.2, w = water(S.R / k, y, .72, sky); w.scale.set(k, 1, k); g.add(w); flow.push(w.userData.flow); }
  if (S.pebbles) { const [n, s0, s1] = S.pebbles, q = boulder(1, .6, 4, 0x8d877a, 0), l = []; for (let i = 0; i < n * few; i++) { const t = (rn() - .5) * 11, s = s0 + (s1 - s0) * rn(), [x, z] = xz(t, s); l.push([x, h(x, z), z, rn() * TAU, .018 + .05 * rn() ** 3]); } const o = new THREE.IcosahedronGeometry(1, 2).scale(1, .6, .8); q.geometry.dispose(); g.add(many(o, q.material, l, (c, i) => c.setHSL(.09, .1, .5 + .4 * abs(sin(i * 3.3))))); }
  if (S.stumps) for (const [t, s] of S.stumps) { const q = trunk(.32, .7, t); put(q, t, top(t, s) - .05, s); const c = put(new THREE.Mesh(new THREE.CircleGeometry(.27, 20).rotateX(-PI / 2), mat(0xb08d5c)), t, top(t, s) + .62, s); c.receiveShadow = true; }
  const blades = ([n, H, w, cs, bare = 0, R]) => { for (const m of clumps(h, R || (tall ? tall * 2.2 : S.R * .4), n, H, w, cs, rn, bare)) { g.add(m); } };
  if (S.grass) blades(S.grass);
  if (S.reeds) { const [n, H, w, cs, s0, s1] = S.reeds, l = Array.from({ length: n * few | 0 }, () => { const t = (rn() - .5) * 30, s = s0 + (s1 - s0) * rn(), [x, z] = xz(t, s); return [x, h(x, z), z, rn() * TAU, .5 + rn() * .8, .1]; }); g.add(many(tuft(rng(8), H, w), green, l, (c, i) => c.set(cs[i % cs.length]).multiplyScalar(.75 + .4 * abs(sin(i * 7.7))))); }
  if (S.dead) { const [n, k, bare] = S.dead, R = tall ? tall * 2.2 : 16; if (!bare) g.add(litter(h, R, n, k, rn)); else { const l = Array.from({ length: n * few | 0 }, () => { const a = rn() * TAU, e = bare + (R - bare) * rn(), x = cos(a) * e, z = sin(a) * e; return [x, h(x, z) + .004, z, rn() * TAU, k * (.6 + rn() * .7), .3]; }), m = litter(h, 1, 2, 1, rn); g.add(many(m.geometry, m.material, l, (c, i) => c.set(FALLEN[i % 5]).multiplyScalar(.75 + .45 * abs(sin(i * 7.7))))); } }
  if (S.town) town(g, put);
  return { h, xz, bare: S.pebbles && ((x, z) => -x * F[0] - z * F[1] > 1.1), bushes: S.bushes, swing: S.swing, near: S.fog[0], far: S.fog[1], move: t => flow.forEach(w => w(t)) };
}
