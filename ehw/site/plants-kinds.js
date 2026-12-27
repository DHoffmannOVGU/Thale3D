// The shapes of the plants (plants-wild.js), in metres. Trees use the shapes of trees.js with leaves of their own; flowers are built from
// blades (leaves and petals), stalks and small balls. Sizes are typical for each kind; shapes and colours are made by eye, not from outside models.
import * as THREE from './vendor/three.js';
import { KINDS, shape, leafy, leaves } from './trees.js';

const { sin, cos, PI, max, min, abs } = Math, TAU = 2 * PI, V = (x, y, z) => new THREE.Vector3(x, y, z);
export const rng = s => () => (s = s * 16807 % 2147483647) / 2147483647;

/* ---------- trees ---------- */
// One picture for each kind: a cluster of its leaves on the left, plain bark beside it. Grey values only, as in trees.js
const TILE = 256;
function sheet(draw, n, seed = 5) {
  const c = document.createElement('canvas'), q = c.getContext('2d'), rn = rng(seed); c.width = TILE * 3; c.height = TILE * 2;
  q.translate(TILE / 2, TILE / 2);
  for (let i = 0; i < n; i++) { const a = rn() * TAU, r = Math.sqrt(rn()) * (96 + 14 * sin(a * 5)), v = 140 + 105 * i / n * (.7 + .3 * rn()) | 0; q.save(); q.translate(cos(a) * r, sin(a) * r); q.rotate(a + (rn() - .5) * 2.2); q.fillStyle = q.strokeStyle = `rgb(${v},${v},${v})`; draw(q, .8 + rn() * .4, v); q.restore(); }
  q.setTransform(1, 0, 0, 1, 0, 0);
  for (const i of [1, 2]) { q.fillStyle = 'rgb(200,200,200)'; q.fillRect(TILE * i, TILE, TILE, TILE); for (let k = 0; k < 260; k++) { const v = 120 + rn() * 120 | 0; q.fillStyle = `rgb(${v},${v},${v})`; q.fillRect(TILE * i + rn() * TILE, TILE + rn() * TILE, 5, 20 + rn() * 50); } }
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; t.premultiplyAlpha = true; return t;
}
const vein = (q, l, v) => { q.strokeStyle = `rgb(${v * .75 | 0},${v * .75 | 0},${v * .75 | 0})`; q.lineWidth = 1; q.beginPath(); q.moveTo(-l, 0); q.lineTo(l, 0); q.stroke(); };
const LEAF = {
  heart: (q, k, v) => { const l = 13 * k; q.beginPath(); q.moveTo(l * 1.2, 0); q.bezierCurveTo(l * .5, l * .9, -l * .9, l * 1.2, -l * .8, l * .1); q.bezierCurveTo(-l * .9, -l * 1.2, l * .5, -l * .9, l * 1.2, 0); q.fill(); vein(q, l, v); },
  round: (q, k, v) => { q.beginPath(); q.ellipse(0, 0, 11 * k, 9.5 * k, 0, 0, TAU); q.fill(); vein(q, 10 * k, v); },
  lobes: (q, k, v) => { q.beginPath(); for (let i = 0; i <= 40; i++) { const t = i / 40 * TAU, r = (10 + 6 * cos(t * 7) * (cos(t) > -.8 ? 1 : 0)) * k; q.lineTo(cos(t) * r * 1.35, sin(t) * r); } q.fill(); vein(q, 14 * k, v); },
  needles: (q, k) => { q.lineWidth = 1.7; q.beginPath(); for (let i = 0; i < 26; i++) { const a = (i / 25 - .5) * 3.6; q.moveTo(0, 0); q.lineTo(cos(a) * 25 * k, sin(a) * 25 * k); } q.stroke(); },
  spray: (q, k) => { q.lineWidth = 2.6; q.beginPath(); for (let i = 0; i < 12; i++) { const x = (i - 6) * 4.2 * k; for (const s of [-1, 1]) { q.moveTo(x, 0); q.lineTo(x + 5 * k, s * 9 * k * (1 - i / 22)); } } q.moveTo(-26 * k, 0); q.lineTo(24 * k, 0); q.stroke(); }
};
const own = (o, leaf, n) => { let t = null; return { base: .2, puffs: 34, puff: .62, limbs: 30, cards: 15, card: .8, egg: .9, tile: 0, ...o, map: () => t ||= sheet(LEAF[leaf], n) }; };
export const TREES = {
  oak: { ...KINDS.oak, puffs: 34, puff: .62, limbs: 30, cards: 15, card: .8, thick: .032 },
  beech: { ...KINDS.beech, puffs: 44, puff: .56, limbs: 36, cards: 14, card: .8, thick: .019 },
  spruce: KINDS.spruce,
  lime: own({ wide: .66, leaf: 0x67882f, bark: 0x5f564a, puffs: 42, puff: .56, thick: .022 }, 'heart', 260),
  alder: own({ wide: .44, base: .16, leaf: 0x42602c, bark: 0x4b443b, thick: .015 }, 'round', 280),
  pine: own({ wide: .74, base: .44, leaf: 0x7d9a68, bark: 0xa5643c, puffs: 17, puff: .7, cards: 13, thick: .022, card: .72 }, 'needles', 46),
  yew: own({ wide: .92, base: .05, leaf: 0x4a7038, bark: 0x7c4a35, puffs: 46, puff: .5, thick: .04, egg: .3 }, 'spray', 80),
  redoak: own({ wide: .5, base: .34, leaf: 0x7f8a35, bark: 0x77736a, puffs: 20, thick: .011 }, 'lobes', 170)
};
export function tree(kind, h, seed = 3) {
  const K = TREES[kind], o = new THREE.Mesh(shape(K, seed), leafy(K.map ? K.map() : leaves)); o.scale.setScalar(h); o.castShadow = o.receiveShadow = true; return o;
}

/* ---------- flowers ---------- */
const col = c => new THREE.Color(c), mix = (a, b, t) => a.clone().lerp(b, t);
class Plant {
  constructor() { this.P = []; this.C = []; this.I = []; this.m = new THREE.Matrix4(); }
  put(p, c, k = 1) { p.applyMatrix4(this.m); this.P.push(p.x, p.y, p.z); this.C.push(c.r * k, c.g * k, c.b * k); return this.P.length / 3 - 1; }
  // turns what f adds: foot at p, its axis y points along d
  on(p, d, f, spin = 0) { const old = this.m.clone(); this.m.multiply(new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize()).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), spin)), V(1, 1, 1))); f(); this.m.copy(old); }
  // A leaf or petal: foot p, heading a, rise e at the foot, bend = how far it turns down on its way; form(t) = width from 0 to 1 along it,
  // cup = edges raised, end(u) = length at the place u from -1 to 1 across it, for teeth and notches
  blade(p, a, e, len, wide, c0, c1, { form = t => sin(PI * min(1, t * .9 + .08)), bend = .6, cup = .15, rows = 5, cols = 2, end = () => 1, rib = .82 } = {}) {
    const path = []; let x = 0, y = 0, r = e; for (let i = 0; i <= rows; i++) { path.push([x, y, r]); x += cos(r) * len / rows; y += sin(r) * len / rows; r -= bend / rows; } const base = this.P.length / 3, A = col(c0), B = col(c1);
    for (let i = 0; i <= rows; i++) for (let j = 0; j <= cols; j++) { const u = j / cols * 2 - 1, t = i / rows * end(u), f = min(rows - .001, t * rows), k = f | 0, g = f - k, q = path[k], n = path[min(rows, k + 1)], w = form(i / rows) * wide / 2, X = q[0] + (n[0] - q[0]) * g, Y = q[1] + (n[1] - q[1]) * g + abs(u) * w * cup * 2; this.put(p.clone().add(V(cos(a) * X - sin(a) * u * w, Y, sin(a) * X + cos(a) * u * w)), mix(A, B, t), abs(u) < .1 ? rib : 1); }
    for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { const q = base + i * (cols + 1) + j, s = q + cols + 1; this.I.push(q, q + 1, s, q + 1, s + 1, s); }
  }
  stalk(points, r0, r1, c, n = 5) { const base = this.P.length / 3, C = col(c); points.forEach((p, i) => { const d = (points[i + 1] || p).clone().sub(points[i - 1] || p).normalize(), s = V(d.y, -d.x, .01).normalize(), t = d.clone().cross(s), r = r0 + (r1 - r0) * i / (points.length - 1); for (let j = 0; j < n; j++) this.put(p.clone().addScaledVector(s, cos(j / n * TAU) * r).addScaledVector(t, sin(j / n * TAU) * r), C, .85 + .15 * cos(j / n * TAU)); }); for (let i = 0; i < points.length - 1; i++) for (let j = 0; j < n; j++) { const a = base + i * n + j, b = base + i * n + (j + 1) % n; this.I.push(a, a + n, b, b, a + n, b + n); } }
  ball(p, r, c, flat = 1, n = 6, m = 4) { const base = this.P.length / 3, C = col(c); for (let i = 0; i <= m; i++) for (let j = 0; j < n; j++) { const e = i / m * PI, a = j / n * TAU; this.put(p.clone().add(V(sin(e) * cos(a) * r, cos(e) * r * flat, sin(e) * sin(a) * r)), C, .75 + .25 * cos(e)); } for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) { const a = base + i * n + j, b = base + i * n + (j + 1) % n; this.I.push(a, b, a + n, b, b + n, a + n); } }
  // a bent stalk from the ground; returns its tip and the direction there
  stem(a, lean, h, r, c, from = V(0, 0, 0)) { const pts = [0, .33, .66, 1].map(t => from.clone().add(V(cos(a) * lean * h * t * t, h * t, sin(a) * lean * h * t * t))); this.stalk(pts, r, r * .7, c); return { tip: pts[3], dir: pts[3].clone().sub(pts[2]).normalize(), at: t => from.clone().add(V(cos(a) * lean * h * t * t, h * t, sin(a) * lean * h * t * t)) }; }
  done() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.C, 3)); g.setIndex(this.I); g.computeVertexNormals(); return g; }
}
const O = V(0, 0, 0), heart = t => t < .12 ? .55 + t * 3.6 : (1 - t) ** .62 * 1.06, spoon = t => t < .55 ? .3 + t * .6 : sin(PI * min(1, .42 + (t - .55) * 1.28)) * .72, wedge = t => .16 + .84 * t ** .8, thin = t => 1 - t ** 3;
// petals around the axis of a flower
const ring = (b, n, e, len, wide, c0, c1, o, turn = 0, y = 0, r0 = 0) => { for (let i = 0; i < n; i++) { const a = turn + i / n * TAU; b.blade(V(cos(a) * r0, y, sin(a) * r0), a, e + (i % 3 - 1) * .05, len * (1 + .06 * sin(i * 5)), wide, c0, c1, o); } };
const teeth = u => .87 + .13 * abs(cos(u * PI * 2.5)) - .06 * u * u;

export const FLOWERS = {
  // Cheddar pink: a cushion of narrow blue-green leaves, one toothed pink flower to a stalk
  pink(s) {
    const b = new Plant(), rn = rng(s + 11);
    for (let i = 0; i < 130; i++) { const a = rn() * TAU, d = rn() * .075; b.blade(V(cos(a) * d, 0, sin(a) * d), a + (rn() - .5), 1.35 - d * 9 + rn() * .3, .028 + rn() * .024, .0032, 0x5d7f74, 0x9dbbae, { form: thin, bend: .5, rows: 3, cup: .3 }); }
    for (let i = 0; i < 6; i++) { const a = i * 2.4 + rn(), d = rn() * .05, q = b.stem(a, .28 + rn() * .2, .1 + rn() * .055, .0011, 0x7fa08f, V(cos(a) * d, 0, sin(a) * d)); b.blade(q.at(.45), a, 1.1, .02, .002, 0x7fa08f, 0x9dbbae, { form: thin, rows: 2 });
      b.on(q.tip, q.dir.clone().add(V(cos(a) * .5, .1, sin(a) * .5)), () => { b.stalk([V(0, -.004, 0), V(0, .008, 0), V(0, .013, 0)], .0024, .003, 0x8a9f86); ring(b, 5, .28, .0145, .0155, 0xc94a86, 0xf08ab8, { form: wedge, bend: .25, cup: .04, rows: 4, cols: 10, end: teeth, rib: .97 }, i, .0125); ring(b, 5, .3, .005, .004, 0x8f2358, 0xb23a72, { form: thin, rows: 2, bend: 0 }, i, .0131); for (const k of [0, 2, 4]) b.stalk([V(0, .012, 0), V(cos(k) * .003, .021, sin(k) * .003)], .0003, .0003, 0xffe8f0, 3); }, rn() * 6); }
    return b.done();
  },
  // Alpine aster: one large head on a downy stalk
  aster(s) {
    const b = new Plant(), rn = rng(s + 23);
    for (let i = 0; i < 16; i++) b.blade(V((rn() - .5) * .03, 0, (rn() - .5) * .03), i * 2.4, .5 + rn() * .6, .04 + rn() * .03, .012, 0x5d7340, 0x86a05c, { form: spoon, bend: .7 });
    for (let i = 0; i < 2 + s % 2; i++) { const a = i * 2.3 + rn(), q = b.stem(a, .12 + rn() * .14, .11 + rn() * .06, .0014, 0x7f9460, V(cos(a) * .012, 0, sin(a) * .012)); for (const t of [.25, .45, .65]) b.blade(q.at(t), a + t * 9, 1, .024, .004, 0x6d8450, 0x8ea568, { form: thin, rows: 3 });
      b.on(q.tip, q.dir.clone().add(V(cos(a) * .35, 0, sin(a) * .35)), () => { b.ball(V(0, -.001, 0), .0072, 0x6b8048, .6, 10); for (const [n, e, y] of [[16, .16, .002], [15, .02, .001]]) ring(b, n, e, .0165, .0036, 0x7a5fc0, 0xa892e6, { form: t => .55 + .45 * sin(PI * min(1, t * .85 + .1)), bend: .25, rows: 3, cup: .1, rib: .9 }, n, y, .0045); for (let k = 0; k < 70; k++) { const d = Math.sqrt(k / 70) * .0068, w = k * 2.4; b.ball(V(cos(w) * d, .004 - d * d * 22, sin(w) * d), .0009, k % 5 ? 0xf2b41c : 0xd98a10, 1.2, 4, 2); } }, rn() * 6); }
    return b.done();
  },
  // Perennial honesty: tall, large toothed heart-shaped leaves, pale lilac flowers with four petals; s 2: a dry stalk of last year with its silver pods
  honesty(s) {
    const b = new Plant(), rn = rng(s + 31), dry = s === 2, h = dry ? .72 : .74 + rn() * .16, q = b.stem(rn() * TAU, .1, h, .0042, dry ? 0xa89a78 : 0x6f8648);
    if (dry) { for (let i = 0; i < 9; i++) { const a = i * 2.4, t = .55 + i * .052, p = q.at(t), e = p.clone().add(V(cos(a) * .055, .035, sin(a) * .055)); b.stalk([p, e], .0011, .0008, 0xa89a78, 4); b.blade(e, a, .1 - i * .05, .062, .026, 0xe6e2d2, 0xf6f4ea, { bend: .3, cup: 0, form: t => sin(PI * min(1, t * .94 + .03)) ** .7, rib: 1 }); } return b.done(); }
    for (let i = 0; i < 12; i++) { const t = .1 + i * .067, a = i * 2.2 + rn() * .4, p = q.at(t), l = (.2 - t * .13) * (.9 + rn() * .2), e = p.clone().add(V(cos(a) * l * .55, l * .32, sin(a) * l * .55)); b.stalk([p, e], .0018, .0014, 0x7d9152, 4); b.blade(e, a, .1, l, l * .82, 0x47682c, 0x6a8d3c, { form: heart, bend: .8, cup: .1, rows: 8, cols: 6, rib: .8, end: u => 1 - .1 * abs(u) }); }
    for (let i = 0; i < 26; i++) { const a = i * 2.4, d = Math.sqrt(i / 26) * .062, y = h + .035 - d * d * 7 + rn() * .012, p = V(q.tip.x + cos(a) * d, y, q.tip.z + sin(a) * d); b.stalk([q.at(.93 + .07 * (1 - i / 26)), p], .0009, .0006, 0x7d9152, 3); b.on(p, V(cos(a) * d * 11, 1, sin(a) * d * 11), () => { b.ball(V(0, -.002, 0), .0022, 0x8d6f9c, 1.6, 5, 3); ring(b, 4, .3, .0155, .0105, 0xd9c8ea, i % 4 ? 0xf0e6f8 : 0xe2cdf2, { form: t => .25 + .75 * sin(PI * min(1, t * .8 + .06)), bend: .5, rows: 4, cup: .06, rib: .94 }, i); b.ball(V(0, .002, 0), .0014, 0xe8d87a, 1, 5, 3); }); }
    return b.done();
  },
  // Butterbur: thick spikes of many small lilac heads, the round leaves only unfold
  butterbur(s) {
    const b = new Plant(), rn = rng(s + 47);
    if (s === 2) { for (let i = 0; i < 5; i++) { const a = i * 1.4 + rn(), l = .055 + rn() * .045, q = b.stem(a, .5, .06 + rn() * .09, .005, 0x9a7f6a), c = q.tip; for (let k = 0; k < 15; k++) { const w = a + PI + .3 + (k + .5) / 15 * (TAU - .6); b.blade(c, w, .22, l * (.62 + .38 * abs(sin((w - a) / 2 + PI / 2))), l * .6, 0x5b7d34, 0x7c9f48, { form: t => .12 + .88 * t, bend: .35, cup: 0, rows: 4, rib: .8 }); } } return b.done(); }
    const h = .24 + rn() * .1, q = b.stem(rn() * TAU, .08, h, .0095, 0xa9908a, V(0, -.02, 0)); for (let i = 0; i < 12; i++) b.blade(q.at(.06 + i * .055), i * 2.4, 1, .055, .016, 0xb09a72, 0xb87f86, { form: t => 1 - t * t, bend: .5, rows: 3 });
    for (let i = 0; i < 74; i++) { const t = .42 + i / 74 * .6, a = i * 2.4, r = .034 * (1 - ((t - .42) / .62) ** 2.2) + .006, p = q.at(min(1, t)).add(V(cos(a) * r, max(0, t - 1) * h + .006, sin(a) * r)); b.stalk([q.at(min(1, t)), p], .0012, .001, 0xb08c8c, 3); b.on(p, V(cos(a), .45, sin(a)), () => { b.ball(O, .0052, 0x9a5d78, 1.25, 6, 3); for (let k = 0; k < 9; k++) b.stalk([V(0, .003, 0), V(cos(k * 2.4) * .0042, .0125 + (k % 3) * .0015, sin(k * 2.4) * .0042)], .0011, .0016, k % 3 ? 0xdba5bd : 0xf6e6ec, 3); }); }
    return b.done();
  },
  // Liverleaf: leaves with three round lobes close to the ground, blue flowers with white stamens
  liverleaf(s) {
    const b = new Plant(), rn = rng(s + 59);
    for (let i = 0; i < 7; i++) { const a = i * 2.4 + rn() * .5, q = b.stem(a, .75, .04 + rn() * .025, .0008, 0x8a6a58), l = .026 + rn() * .012; for (const w of [-.95, 0, .95]) b.blade(q.tip, a + w, .12, l, l * .95, 0x3f5e30, 0x587a3c, { form: t => .3 + .7 * sin(PI * min(1, t * .72 + .1)), bend: .5, cup: .03, cols: 4, rib: .85 }); }
    for (let i = 0; i < 9; i++) { const a = i * 2.4 + 1, q = b.stem(a, .25 + rn() * .3, .07 + rn() * .045, .0009, 0x9a7468), n = 6 + i % 3; b.on(q.tip, q.dir.clone().add(V(cos(a) * .35, .2, sin(a) * .35)), () => { for (const w of [0, 2.1, 4.2]) b.blade(V(0, -.003, 0), w, .3, .007, .006, 0x6f7f4a, 0x86925a, { rows: 2 }); ring(b, n, .32, .0135, .0082, 0x5a62c8, 0x7f8cf0, { form: t => .3 + .7 * sin(PI * min(1, t * .82 + .06)), bend: .35, rows: 4, cup: .08, rib: .93 }, i, 0, .001); b.ball(V(0, .0012, 0), .0024, 0xb9c98a, .8, 6, 3); for (let k = 0; k < 20; k++) { const w = k * 2.4, d = .003 + (k % 3) * .001, t = V(cos(w) * d, .005 - (k % 3) * .0008, sin(w) * d); b.stalk([V(cos(w) * .001, .001, sin(w) * .001), t], .0002, .0002, 0xffffff, 3); b.ball(t, .00062, 0xffffff, 1, 4, 2); } }, rn() * 6); }
    return b.done();
  },
  // Wood anemone, which flowers beside it
  anemone(s) {
    const b = new Plant(), rn = rng(s + 67), q = b.stem(rn() * TAU, .2, .11 + rn() * .04, .0011, 0x8d7a55), c = q.at(.62);
    for (let i = 0; i < 3; i++) { const a = i * TAU / 3 + s; for (const w of [-.6, 0, .6]) b.blade(c, a + w, .2, .036, .015, 0x4e7430, 0x73994a, { form: t => sin(PI * min(1, t * .85 + .1)) * (1 - .25 * abs(sin(t * 14))), bend: .6, rows: 7 }); }
    b.on(q.tip, q.dir.clone().add(V(rn() - .5, .4, rn() - .5)), () => { ring(b, 6, .35, .0165, .0095, 0xf4eef2, 0xffffff, { form: t => .3 + .7 * sin(PI * min(1, t * .82 + .06)), bend: .3, rows: 4, cup: .1, rib: .95 }, 0, 0, .001); b.ball(V(0, .0015, 0), .0022, 0xb8c65a, 1, 6, 3); for (let k = 0; k < 18; k++) b.ball(V(cos(k * 2.4) * .0044, .004, sin(k * 2.4) * .0044), .0008, 0xf0cf3a, 1, 4, 2); }); return b.done();
  },
  // Spring pheasant’s eye: large shining yellow flowers above leaves like fine feathers
  adonis(s) {
    const b = new Plant(), rn = rng(s + 71);
    for (let i = 0; i < 6; i++) { const a = i * 2.4 + rn() * .5, q = b.stem(a, .2 + rn() * .25, .17 + rn() * .09, .0021, 0x7d8f4c, V(cos(a) * .015, 0, sin(a) * .015)); for (let k = 0; k < 46; k++) { const t = .3 + k / 46 * .68, w = k * 2.4, p = q.at(t), l = .03 + .014 * sin(k * 3); b.blade(p, w, .55, l, .0013, 0x55802f, 0x86ad4c, { form: thin, rows: 3 }); for (const e of [-.5, .5]) b.blade(p.clone().add(V(cos(w) * l * .4, l * .2, sin(w) * l * .4)), w + e, .5, l * .6, .0012, 0x5c8833, 0x8fb553, { form: thin, rows: 2 }); }
      b.on(q.tip, q.dir.clone().add(V(cos(a) * .3, .2, sin(a) * .3)), () => { const e = i === 5 ? 1.15 : .42; for (const w of [0, 1.26, 2.51, 3.77, 5.03]) b.blade(O, w, e - .1, .017, .011, 0x7a7a42, 0x8f7f50, { rows: 3 }); ring(b, 8, e, .031, .0105, 0xe09a00, 0xffc400, { form: t => .3 + .7 * sin(PI * min(1, t * .78 + .05)), bend: .35, rows: 5, cup: .1, rib: .94 }, 0, .001, .002); ring(b, 7, e + .22, .027, .0095, 0xe09a00, 0xffcc10, { form: t => .3 + .7 * sin(PI * min(1, t * .78 + .05)), bend: .3, rows: 5, cup: .1, rib: .94 }, .4, .002, .002); b.ball(V(0, .003, 0), .0045, 0x9aa83a, 1, 8, 4); for (let k = 0; k < 40; k++) { const d = .0055 + (k % 4) * .001; b.ball(V(cos(k * 2.4) * d, .006 - (k % 4) * .0008, sin(k * 2.4) * d), .001, 0xf4b800, 1.4, 4, 2); } }, rn() * 6); }
    return b.done();
  },
  // Hair-like feather grass: a tuft of threads, stalks with long waving awns
  feather(s) {
    const b = new Plant(), rn = rng(s + 83);
    for (let i = 0; i < 90; i++) { const a = rn() * TAU, d = rn() * .035; b.blade(V(cos(a) * d, 0, sin(a) * d), a + (rn() - .5), 1.5 - rn() * .5, .28 + rn() * .18, .002, 0x7d8a4a, 0xb9b06a, { form: thin, bend: 1.2 + rn(), rows: 6, cup: .3 }); }
    for (let i = 0; i < 12; i++) { const a = i * 2.4 + rn(), h = .48 + rn() * .18, q = b.stem(a, .2 + rn() * .16, h, .0011, 0xb0a860, V(cos(a) * .02, 0, sin(a) * .02)); for (let k = 0; k < 9; k++) { const p = q.at(.74 + k * .03), w = a + (rn() - .5) * 2.6, l = .13 + rn() * .06, pts = Array.from({ length: 8 }, (_, j) => { const t = j / 7; return p.clone().add(V(cos(w) * l * (.45 * t + .4 * t * t) + sin(t * 9 + k) * .007 * t, l * (.75 * t - .5 * t * t), sin(w) * l * (.45 * t + .4 * t * t) + cos(t * 8 + k) * .007 * t)); }); b.blade(p, w, 1.2, .018, .003, 0xb99b58, 0xd8c88a, { form: thin, rows: 2 }); b.stalk(pts, .0011, .0006, 0xf6eecb, 3); } }
    return b.done();
  },
  // Heather: many upright twigs, each with a one-sided spike of small bells
  heather(s) {
    const b = new Plant(), rn = rng(s + 97);
    for (let i = 0; i < 64; i++) { const a = rn() * TAU, d = Math.sqrt(rn()) * .17, h = .19 + rn() * .13 - d * .3, q = b.stem(a, .12 + d * 2.2, h, .0014, 0x6a5038, V(cos(a) * d, 0, sin(a) * d)); for (let k = 0; k < 11; k++) b.blade(q.at(.18 + k * .036), k * 2.4 + a, 1, .022, .006, 0x4a5f2c, 0x7a9046, { rows: 2 }); for (let k = 0; k < 15; k++) { const t = .55 + k * .031, w = a + (k % 3 - 1) * 1.1 + rn(), r = .0055; b.ball(q.at(t).add(V(cos(w) * r, 0, sin(w) * r)), .0046 * (1.15 - t * .35), [0xb565a8, 0xc77cba, 0xa4579c][k % 3], 1.35, 4, 2); } }
    return b.done();
  }
};
