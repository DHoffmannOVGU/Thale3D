// The figures of the Mythenweg (myths.js): FIGURES[name]() returns a group with its feet at y = 0, looking along x. Everything is in metres.
// They are shapes of our own after the same myths, not copies of the artists' works: subject, material, rough size and posture follow what
// stands in Thale; faces, folds and the run of every wire are made up here. Carved and cast bodies come from sculpt() in animals-shape.js.
import * as THREE from './vendor/three.js';
import { sculpt, tint, ball, rod, join, rgb, mix, noise, rng, soft, clamp } from './animals-shape.js';
import { mergeVertices } from './vendor/BufferGeometryUtils.js';
import { rocky } from './rock.js';
import { small } from './phone.js';

const { sin, cos, PI, max, min, abs, hypot } = Math, TAU = 2 * PI, V = p => new THREE.Vector3(...p);

/* ---------- materials: long fibres for wood, fine specks for stone, cast bronze and forged steel ---------- */
function stuff(look, o) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, ...o }), [x, y, deep] = look;
  m.onBeforeCompile = s => { s.uniforms.fibre = { value: new THREE.Vector3(x, y, deep) };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vIn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvIn = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vIn; uniform vec3 fibre; float h3(vec3 p) { p = fract(p * .3183 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      float n3(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(h3(i), h3(i + vec3(1, 0, 0)), f.x), mix(h3(i + vec3(0, 1, 0)), h3(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(h3(i + vec3(0, 0, 1)), h3(i + vec3(1, 0, 1)), f.x), mix(h3(i + vec3(0, 1, 1)), h3(i + vec3(1, 1, 1)), f.x), f.y), f.z); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      vec3 q = vIn * fibre.xyx; float near = clamp(1.7 - fwidth(vIn.x * fibre.x + vIn.z * fibre.x) * 1.5, 0., 1.), f = (n3(q) * .6 + n3(q * 2.7 + 5.) * .4 - .5) * near, big = n3(vIn * 3.1) - .5; diffuseColor.rgb *= 1. + (f * 1.6 + big * .5) * fibre.z;`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(normal + (vec3(n3(q + 11.), n3(q + 23.), n3(q + 37.)) - .5) * fibre.z * near * .55);'); };
  m.customProgramCacheKey = () => 'carved'; return m;
}
const OAK = stuff([75, 5, .5], { roughness: .72 }), STONE = stuff([120, 120, .16], { roughness: .95 }), CAST = stuff([60, 60, .22], { roughness: .42, metalness: .35 }), STEEL = stuff([90, 90, .2], { roughness: .4, metalness: .3 });
const GRANITE = [0x9c8f78, 0x8d8475, 0xa69a84].map(c => rocky(new THREE.MeshStandardMaterial({ color: c, roughness: .95 }), .12)), WATER = new THREE.MeshStandardMaterial({ color: 0x4f6f70, roughness: .12, metalness: .1, transparent: true, opacity: .82 });
const honey = 0xb87434, oak = 0x9a6230, old = 0x6b4527, pale = 0xc39a66, bronze = 0x5d4a39, brown = 0x754629, iron = 0x2b2f34, sand = 0xe2d9c6, lime = 0xeeebe2;

/* ---------- tools ---------- */
const L = (a, c, r, q = r, o) => ({ b: 'b', a, c, r, q, k: .04, ...o }), M = { m: 1 };
const group = (...a) => { const g = new THREE.Group(); a.flat(9).forEach(o => g.add(o)); return g; };
const put = (o, x = 0, y = 0, z = 0, turn = 0, size = 1) => { o.position.set(x, y, z); o.rotation.y = turn; o.scale.multiplyScalar(size); return o; };
const solid = (g, m) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o; };
// limbs that flow into one body; cuts: dark lines, as depth between 0 and 1 at a point; cap: greatest height at a point
async function carve(limbs, color, m, { cell = .024, bump, cuts, cap } = {}) {
  const c = rgb(color), dark = c.map(v => v * .42);
  const { geo } = await sculpt({ limbs: limbs.flat(9).map(l => ({ col: c, ...l })), bones: { b: [0, 0, 0, null] }, cell, bump, paint: (x, y, z, k, up) => { k = k.map(v => v * (.8 + .2 * soft(-.7, .5, up))); return cuts ? mix(k, k === c ? dark : k.map(v => v * .45), clamp(cuts(x, y, z))) : k; } });
  if (cap) { const p = geo.attributes.position, k = geo.attributes.color; for (let i = 0; i < p.count; i++) { const h = cap(p.getX(i), p.getY(i), p.getZ(i)); if (h < p.getY(i)) { p.setY(i, h); k.setXYZ(i, ...c.map(v => min(1, v * 1.35))); } } geo.computeVertexNormals(); } // sawn off level
  geo.deleteAttribute('skinIndex'); geo.deleteAttribute('skinWeight'); return solid(geo, m);
}
const chain = (p, r, q = r, o) => p.slice(1).map((b, i) => { const n = p.length - 1, f = t => r + (q - r) * t; return L(p[i], b, f(i / n), f((i + 1) / n), { k: .03, ...o }); });
const shift = (limbs, dx, dy, dz, turn = 0, s = 1) => limbs.flat(9).flatMap(l => l.m ? [{ ...l, m: 0 }, { ...l, m: 0, a: [l.a[0], l.a[1], -l.a[2]], c: [l.c[0], l.c[1], -l.c[2]] }] : [l]).map(l => { const f = ([x, y, z]) => [dx + s * (x * cos(turn) + z * sin(turn)), dy + s * y, dz + s * (z * cos(turn) - x * sin(turn))]; return { ...l, a: f(l.a), c: f(l.c), r: l.r * s, q: (l.q ?? l.r) * s, k: (l.k ?? .04) * s }; });
const wire = (c, pts, r, n = pts.length * 4) => tint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => p.isVector3 ? p : V(p))), n, r, 5), c);
const rock = (x, y, z, r, flat = .7, seed = 1) => { let g = new THREE.IcosahedronGeometry(1, small() ? 5 : 8); g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = mergeVertices(g, 1e-4); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const [a, b, c] = [p.getX(i), p.getY(i), p.getZ(i)], k = (.78 + .42 * noise(a * 1.3 + seed * 7, b * 1.3, c * 1.3) + .08 * noise(a * 4 + seed, b * 4, c * 4)) * r; p.setXYZ(i, a * k, max(-.75, b) * k * flat, c * k); } g.computeVertexNormals(); const o = solid(g, GRANITE[seed % 3]); o.position.set(x, y, z); o.rotation.y = seed * 2.4; return o; };
const rocks = (list, seed = 1) => list.map(([x, z, r, y = r * .3, f = .7], i) => rock(x, y, z, r, f, seed + i));
const ringOf = (n, r, size, seed = 3, from = 0, to = TAU) => { const rn = rng(seed * 97 + 5); return Array.from({ length: n }, (_, i) => { const a = from + (to - from) * i / n, d = r * (.94 + rn() * .14); return [cos(a) * d, sin(a) * d, size * (.7 + rn() * .6)]; }); };
const pond = (r, y, sx = 1) => { const o = new THREE.Mesh(new THREE.CircleGeometry(r, 36).rotateX(-PI / 2), WATER); o.scale.x = sx; o.position.y = y; o.receiveShadow = true; return o; };

/* ---------- people ---------- */
// A head of 24 cm with its middle at 0, looking along x
async function head(color, m, o = {}) {
  const l = [L([-.012, .045, 0], [-.02, .02, 0], .098, .1), L([.03, -.025, 0], [.045, -.075, 0], .07, .05), L([.088, .03, .014], [.07, .032, .066], .013, .012, { ...M, k: .02 }), L([.092, .02, 0], [.118 + (o.nose || 0), -.03, 0], .01, .017 + (o.nose || 0) * .3, { k: .014 }), L([.07, -.035, .048], [.066, -.04, .05], .022, .022, { ...M, k: .025 }), L([.092, -.066, .014], [.082, -.066, .026], .011, .008, { ...M, k: .01 }), L([.09, -.1, 0], [.088, -.1, 0], .022), L([-.01, -.09, 0], [-.03, -.2, 0], .055, .06)], cut = [];
  const rn = rng((o.seed || 3) * 131);
  if (o.beard) { const n = 9; for (let i = 0; i < n; i++) { const a = (i / (n - 1) - .5) * 2, z = a * .078, far = o.beard * (1 - .45 * a * a) * (.9 + rn() * .2); l.push(...chain([[.075 - .05 * a * a, -.055 - .015 * (1 - a * a), z], [.1 - .05 * a * a, -.08 - far * .45, z * .85 + (rn() - .5) * .02], [.07 - .03 * a * a, -.08 - far, z * .4 + (rn() - .5) * .02]], .024, .008, { k: .008 })); } l.push(L([.108, -.05, .008], [.08, -.115, .062], .014, .007, { ...M, k: .008 })); }
  if (o.hair) { const n = 13; for (let i = 0; i < n; i++) { const a = PI * (.33 + 1.34 * i / (n - 1)), r = .105, e = o.hair; l.push(...chain([[-.02, .138, 0], [cos(a) * .07 - .02, .112, sin(a) * .07], [cos(a) * r - .015, .045, sin(a) * r], [cos(a) * r * 1.12 - .02, -.09, sin(a) * r * 1.15], [cos(a) * r * 1.1 - .03, -.09 - e, sin(a) * r * 1.35]], .026, .012, { k: .008 })); } }
  if (o.hood) { for (const [x, r, t] of [[.045, .118, .024], [.0, .128, .034], [-.05, .115, .05]]) l.push(...chain(Array.from({ length: 11 }, (_, i) => { const a = -.75 + (PI + 1.5) * i / 10; return [x - max(0, -sin(a)) * .03, .02 + sin(a) * r * 1.08, cos(a) * r]; }), t, t, { k: .012 })); l.push(L([-.05, .03, 0], [-.09, -.12, 0], .1, .1)); if (o.hood > 1) l.push(L([-.03, .13, 0], [-.16, .24, 0], .06, .015)); }
  if (o.band) l.push(...chain(Array.from({ length: 17 }, (_, i) => { const a = TAU * i / 16; return [cos(a) * .105 - .014, .072 + cos(a) * .008, sin(a) * .1]; }), .013, .013, { k: .004 }));
  const h = await carve(l, color, m, { cell: .0095, cuts: (x, y, z) => soft(.02, .008, abs(y + .056)) * soft(.035, .02, abs(z)) * soft(.07, .085, x) * (o.beard ? .3 : .7) }), g = group(h);
  if (o.veil) return g; const e = join([1, -1].flatMap(s => [ball(new THREE.Color(color).multiplyScalar(1.08).getHex(), .0155, .079, .004, s * .036), ball(new THREE.Color(color).multiplyScalar(.3).getHex(), .0065, .0915, .003, s * .037)])); g.add(solid(e, m));
  return g;
}
// A body from its joints, 1.8 m tall. h: hands, e: elbows, f: feet, n: knees, each as [right, left]; robe: skirt to the ground
function figure(o = {}) {
  const w = o.w || 1, H = o.hip || [0, .95, 0], C = o.chest || [H[0], H[1] + .42, H[2]], S = [1, -1].map(s => [C[0], C[1] + .02, C[2] + s * .19 * w]), E = o.e, A = o.h, l = [L(H, [(H[0] + C[0]) / 2, (H[1] + C[1]) / 2, (H[2] + C[2]) / 2], .15 * w, .14 * w, { k: .08 }), L([(H[0] + C[0]) / 2, (H[1] + C[1]) / 2, (H[2] + C[2]) / 2], C, .14 * w, .165 * w, { k: .08 }), L(S[0], S[1], .085 * w, .085 * w, { k: .08 }), L([C[0], C[1] + .06, C[2]], [C[0] + .01, C[1] + .17, C[2]], .06, .055)];
  E?.forEach((e, i) => { l.push(L(S[i], e, .068 * w, .055 * w, { k: .05 }), L(e, A[i], .058 * w, o.sleeve || .04 * w, { k: .03 }), L(A[i], A[i], .05, .05, { k: .015 })); });
  if (o.robe) l.push(L(H, [H[0], .05, H[2]], .17 * w, o.robe, { k: .06 })); else [0, 1].forEach(i => { const s = i ? -1 : 1, hip = [H[0], H[1] - .02, H[2] + s * .09 * w], f = o.f[i]; l.push(L(hip, o.n[i], .1 * w, .075 * w, { k: .05 }), L(o.n[i], [f[0], f[1] + .08, f[2]], .07 * w, .05 * w, { k: .03 }), L([f[0] - .03, f[1] + .05, f[2]], [f[0] + .15, f[1] + .04, f[2] + s * .02], .052, .04, { k: .02 })); });
  if (o.skirt) l.push(L(H, [H[0], H[1] - o.skirt, H[2]], .165 * w, .225 * w, { k: .05 }));
  return l;
}
const folds = (n, d, top) => (x, y, z) => { const a = Math.atan2(z, x), t = clamp((top - y) / top); return d * t * sin(a * n + 2.2 * sin(a * 2 + y * 1.3) + y * .8); };
const foldCuts = (n, top) => (x, y, z) => { const a = Math.atan2(z, x), t = clamp((top - y) / top * 1.6); return .75 * t * soft(-.35, -1, sin(a * n + 2.2 * sin(a * 2 + y * 1.3) + y * .8)); };

/* ---------- beasts ---------- */
const birdAt = (x, y, z, turn, s) => shift([L([0, .24, 0], [-.05, .02, 0], .12, .11, { k: .06 }), L([.02, .32, 0], [.05, .43, 0], .08, .072), L([.1, .435, 0], [.2, .4, 0], .036, .008, { k: .015 }), L([-.02, .26, .1], [-.16, -.1, .06], .055, .02, { ...M, k: .015 }), L([-.05, .24, .115], [-.19, -.02, .085], .045, .016, { ...M, k: .01 }), L([-.1, .02, 0], [-.24, -.16, 0], .06, .035, { k: .02 }), L([.03, .02, .05], [.05, -.08, .055], .028, .02, M)], x, y, z, turn, s);
const plumes = (y0, y1, on = () => true) => (x, y, z) => y > y0 && y < y1 && on(x, y, z) ? .8 * soft(.55, .95, abs(sin(y * 46 + 2.2 * abs(sin(Math.atan2(z, x) * 6))))) : 0;
const eyes = (c, list, r = .014) => solid(join(list.map(p => ball(c, r, ...p))), STEEL);

/* ---------- forged wire: rods along a hull and hoops around it. s: [x, y, z, half height, half width] ---------- */
function cage(s, { rods = 10, hoops = 8, r = .016, twist = .35, seed = 1, c = iron, steps = 30 } = {}) {
  const path = new THREE.CatmullRomCurve3(s.map(p => V(p))), rn = rng(seed * 311 + 7), at = t => { const f = clamp(t) * (s.length - 1), i = min(s.length - 2, Math.floor(f)), k = f - i, e = k * k * (3 - 2 * k); return [3, 4].map(j => s[i][j] + (s[i + 1][j] - s[i][j]) * e); }, side = V([0, 0, 1]);
  const on = (t, a) => { t = clamp(t); const u = path.getUtoTmapping(0, 0), p = path.getPoint(t), T = path.getTangent(t), N = side.clone().cross(T).normalize(), Z = T.clone().cross(N).normalize(), [h, w] = at(t); return p.addScaledVector(N, cos(a) * h).addScaledVector(Z, sin(a) * w); }, out = [];
  for (let i = 0; i < rods; i++) { const a = TAU * i / rods + rn() * .3, q = rn() * TAU, tw = (rn() - .5) * twist * 4; out.push(wire(c, Array.from({ length: steps / 3 + 1 | 0 }, (_, j, n = steps / 3 | 0) => on(j / n, a + tw * j / n + .22 * sin(j * 1.1 + q))), r, steps)); }
  for (let i = 0; i < hoops; i++) { const t = (i + .5 + (rn() - .5) * .5) / hoops, lean = (rn() - .5) * .16, q = rn() * TAU; out.push(wire(c, Array.from({ length: 13 }, (_, j) => on(t + lean * sin(TAU * j / 12 + q), TAU * j / 12)), r * .8, 24)); }
  return out;
}

/* ---------- benches: a seat of split oak between two carved ends, open towards x ---------- */
function plank(z0, z1, back = true, c = honey) {
  const slab = (w, h, d, seed) => { const g = new THREE.BoxGeometry(w, h, d, 4, 2, 24), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i); if (w > h) p.setX(i, p.getX(i) + .035 * sin(z * 4 + seed)); else p.setY(i, p.getY(i) + (p.getY(i) > 0 ? .04 : .02) * sin(z * 5 + seed)); } g.computeVertexNormals(); return g; }, m = (z0 + z1) / 2, d = z1 - z0;
  const g = [tint(slab(.42, .07, d, 1).translate(0, .46, m), c)]; if (back) { g.push(tint(slab(.055, .3, d * .96, 2).rotateZ(.16).translate(-.27, .82, m), c)); for (const s of [-.32, .32]) g.push(rod(0x2a2a2a, [[-.16, .44, m + s * d], [-.2, .5, m + s * d], [-.25, .8, m + s * d]], .02)); }
  return solid(join(g), OAK);
}
const stump = (z, h = .5, r = .26, k = 1) => [L([0, .04, z], [0, h - .1, z], r * 1.1, r, { k: .03 }), ...Array.from({ length: 6 }, (_, i) => { const a = TAU * i / 6 + k; return L([cos(a) * r * .95, .04, z + sin(a) * r * .95], [cos(a) * r * .8, h - .16, z + sin(a) * r * .8], .07, .05, { k: .02 }); })];
const bark = (x, y, z) => y < .4 ? .55 * soft(.5, .9, abs(sin(Math.atan2(z, x) * 7 + 3 * noise(x * 5, y * 2, z * 5)))) : 0;
const wood = (l, c = honey, o) => carve(l, c, OAK, { cell: .02, ...o });

async function dwarf(z, o = {}, c = honey) { // sits on a stump at the end of a bench
  const h = put(await head(c, OAK, { beard: .3, nose: .035, hair: .06, seed: o.seed, hood: o.hood }), .06, 1.13, z, 0, 1.25);
  const l = [stump(z, .52, .25), shift(figure({ w: 1.15, hip: [0, .5, 0], chest: [.03, .86, 0], e: o.e, h: o.h, n: [[.32, .52, .14], [.32, .52, -.14]], f: [[.33, .1, .15], [.33, .1, -.15]] }), 0, 0, z)];
  return [h, await wood(l, c, { cuts: (x, y, w) => bark(x + .3, y, w - z) * (x < .2 ? 1 : 0) + .6 * soft(.02, .008, abs(y - .6)) })];
}
const sawn = (z, h) => (x, y, w) => abs(w - z) < .45 && hypot(x, w - z) < .3 ? h : 9;
const hammer = (a, b, c = honey, s = 1) => { const p = V(a), q = V(b), d = q.clone().sub(p).normalize(), n = Math.abs(d.z) > .8 ? V([1, 0, 0]) : V([0, 0, 1]), g = new THREE.BoxGeometry(.13 * s, .13 * s, .26 * s); g.lookAt(n); return [rod(c, [a, b], .022 * s), tint(g.translate(q.x, q.y, q.z), c)]; };

/* ---------- the figures ---------- */
export const FIGURES = {
  // Oak: the serpent winds upwards as a tall screw, its head on top
  async midgard() {
    const n = small() ? 60 : 84, turns = 5.2, P = Array.from({ length: n + 1 }, (_, i) => { const t = i / n, a = TAU * turns * t, r = .125 * (1 - .45 * t) * min(1, (1 - t) * 9); return [cos(a) * r, .1 + 2.55 * t, sin(a) * r]; }), R = t => .2 - .055 * t;
    const l = P.slice(1).map((p, i) => L(P[i], p, R(i / n), R((i + 1) / n), { k: .012 })), y = 2.86; l.push(L([0, 2.6, 0], [.02, 2.82, 0], .135, .12), L([0, y + .02, 0], [.3, y - .02, 0], .13, .075, { w: 1.15 }), L([-.05, y, 0], [.05, y + .03, 0], .14, .13, { w: 1.2 }), L([.05, y - .13, 0], [.29, y - .15, 0], .06, .045, { w: 1.4, k: .01 }), L([.09, y + .1, .07], [.2, y + .07, .06], .035, .02, M));
    const g = await carve(l, oak, OAK, { cell: .024, cuts: (x, Y, z) => { const a = Math.atan2(z, x), t = (Y - .1) / 2.55; if (t < 0 || t > 1) return .7 * soft(.03, .0, abs(Y - (y - .085))) * soft(.02, .1, x); const u = ((t * turns - a / TAU) % 1 + 1.5) % 1; return .8 * soft(.4, .5, abs(u - .5)) + .45 * soft(.86, 1, abs(sin(a * 7 + Y * 26))) + .45 * soft(.86, 1, abs(sin(a * 7 - Y * 26))); } });
    return group(g, solid(join([ball(0x17110c, .026, .17, y + .06, .098), ball(0x17110c, .026, .17, y + .06, -.098), rod(0x4a2018, [[.33, y - .08, 0], [.47, y - .1, 0]], .012), rod(0x4a2018, [[.47, y - .1, 0], [.55, y - .08, .04]], .009), rod(0x4a2018, [[.47, y - .1, 0], [.55, y - .08, -.04]], .009)]), OAK), rocks(ringOf(9, .55, .27, 2), 4), rocks(ringOf(6, .85, .2, 5), 2));
  },
  // Forged steel: a dragon of bent rods, with head and wings of sheet metal
  async nidhoegg() {
    const hull = [[-1.75, .5, .2, .05, .05], [-1.25, .72, .08, .13, .12], [-.75, .98, 0, .25, .22], [-.1, 1.06, 0, .27, .24], [.45, 1.16, 0, .22, .18], [.85, 1.42, 0, .15, .12], [1.18, 1.58, 0, .12, .1]], g = cage(hull, { rods: 11, hoops: 9, r: .017, seed: 3, steps: 36 });
    g.push(wire(iron, [[-1.7, .5, .2], [-2.1, .34, .42], [-2.3, .42, .75], [-2.1, .62, .9]], .024));
    for (const s of [1, -1]) for (const [x, y, kx, fx] of [[-.72, .92, -.38, -.78], [.38, 1.05, .78, .55]]) { for (const [a, b] of [[0, .02], [.07, -.02], [-.06, .04]]) g.push(wire(iron, [[x + a, y, s * .2], [kx + a * .6, .62 + b, s * (.42 + b)], [fx + a * .4, .16, s * .46]], .017)); for (let i = 0; i < 4; i++) g.push(wire(iron, [[fx, .16, s * .46], [fx + .13, .17, s * (.38 + i * .06)], [fx + .25, .04, s * (.32 + i * .1)]], .013)); }
    for (let i = 0; i < 7; i++) { const t = i / 6, x = -.9 + t * 1.75, y = 1.24 + .1 * t + .22 * t * t; g.push(rod(iron, [[x, y - .06, 0], [x - .1, y + .16, 0]], .03, .003)); }
    // wings: ribs with skin between them
    const tri = [], wing = s => { const root = [-.05, 1.24, s * .12], tip = [[.25, 2.2, 1.25], [-.35, 2.36, 1.4], [-.9, 2.12, 1.3], [-1.25, 1.66, .95]].map(p => [p[0], p[1], p[2] * s]); tip.forEach((p, i) => { const mid = [(root[0] + p[0]) / 2 + .06, (root[1] + p[1]) / 2 + .2, (root[2] + p[2]) / 2]; g.push(wire(iron, [root, mid, p], .017)); const q = tip[i + 1]; if (q) { const m = [(p[0] + q[0]) / 2 * .86 + root[0] * .14, (p[1] + q[1]) / 2 * .86 + root[1] * .14, (p[2] + q[2]) / 2 * .86 + root[2] * .14], md = [(root[0] + q[0]) / 2 + .06, (root[1] + q[1]) / 2 + .2, (root[2] + q[2]) / 2]; tri.push(root, mid, md, mid, p, m, mid, m, md, md, m, q); } }); }; wing(1); wing(-1);
    const sk = new THREE.BufferGeometry(); sk.setAttribute('position', new THREE.Float32BufferAttribute(tri.flat(), 3)); sk.computeVertexNormals();
    const y = 1.62, h = await carve([L([1.12, y, 0], [1.4, y + .05, 0], .12, .11), L([1.4, y + .04, 0], [1.86, y - .06, 0], .1, .055, { w: 1.1 }), L([1.3, y - .1, 0], [1.74, y - .27, 0], .06, .03, { w: 1.4, k: .02 }), L([1.83, y - .02, .03], [1.86, y, .03], .03, .02, M), L([1.38, y + .12, .06], [1.52, y + .1, .07], .035, .025, M), L([1.2, y + .1, .08], [1.0, y + .3, .16], .035, .012, M), L([1.0, y + .3, .16], [.95, y + .46, .15], .012, .004, M), L([1.18, y, .1], [.95, y + .02, .28], .04, .01, M)], 0x343a41, STEEL, { cell: .018 });
    const teeth = []; for (const s of [1, -1]) for (let i = 0; i < 5; i++) teeth.push(rod(0x9aa0a6, [[1.5 + i * .075, y - .035 - i * .012, s * (.075 - i * .006)], [1.5 + i * .075, y - .1 - i * .012, s * (.07 - i * .006)]], .013, .002)); teeth.push(wire(0x5a2a25, [[1.45, y - .14, 0], [1.75, y - .17, 0], [1.98, y - .1, .03]], .018));
    return group(solid(join(g), STEEL), solid(tint(sk, 0x30353b), STEEL), h, solid(join(teeth), STEEL), eyes(0xc9a23a, [[1.46, y + .075, .088], [1.46, y + .075, -.088]], .02), rocks([[-.8, .5, .42], [-.8, -.5, .38], [.6, .5, .4], [.62, -.5, .44], [0, 0, .5], [1.4, .3, .38], [-1.7, .1, .45], [1.2, -.9, .5], [-.1, 1.1, .5], [-1.5, -1, .4], [.4, -1.3, .42]].map(([x, z, r]) => [x, z, r, 0]), 5));
  },
  // Bronze on granite: the mountain monk of Harz miners' tales with hammer and iron
  async bergmoench() {
    const top = 1.0, h = put(await head(bronze, CAST, { beard: .24, hood: 2, nose: .02 }), -.36, 1.62, 0, 0, 1.12), l = figure({ w: 1.05, hip: [-.62, .86, 0], chest: [-.44, 1.27, 0], e: [[-.48, 1.42, .43], [-.2, 1.08, -.3]], h: [[-.34, 1.72, .46], [.02, 1.2, -.14]], n: [[-.5, .5, .15], [-.74, .52, -.14]], f: [[-.62, .1, .18], [-.9, .1, -.17]], skirt: .42 });
    const tool = join([rod(0x4a4038, [[-.34, 1.66, .46], [-.24, 2.0, .46]], .018), tint(new THREE.BoxGeometry(.22, .09, .09).rotateZ(-.28).translate(-.235, 2.02, .46), 0x4a4038), rod(0x4a4038, [[.02, 1.26, -.14], [.12, top, -.13]], .018, .008)]);
    const plate = rock(-.1, .1, 0, 1.3, .2, 7); return group(h, await carve(l, bronze, CAST, { cell: .02, bump: folds(11, .012, 1.0), cuts: foldCuts(11, .95) }), solid(tool, CAST), plate, rock(.32, .48, -.1, .66, .95, 4), rock(-.7, .02, 0, .5, .2, 3));
  },
  // Pale sandstone: three women back to back. Urd is old, Verdandi young, Skuld veiled with the scroll of what is to come
  async nornen() {
    const y0 = .55, all = [], heads = []; for (const [i, o] of [{ hood: 1, nose: .02 }, { hair: .2, band: 1 }, { hood: 1, veil: 1 }].entries()) {
      const a = i * TAU / 3, x = cos(a) * .2, z = -sin(a) * .2, tall = [1.0, 1.05, 1.08][i]; const arms = [{ e: [[.12, 1.12, .3], [.14, 1.08, -.28]], h: [[.27, 1.3, -.02], [.3, .98, .06]] }, { e: [[.08, 1.1, .3], [.06, 1.08, -.27]], h: [[.27, 1.36, .13], [.2, .84, -.2]] }, { e: [[.14, 1.1, .29], [.14, 1.1, -.29]], h: [[.33, 1.2, .1], [.33, .98, -.08]] }][i];
      all.push(shift(figure({ robe: .27, sleeve: .06, ...arms }), x, y0, z, a, tall)); heads.push(put(await head(sand, STONE, { ...o, seed: i + 2 }), x + cos(a) * .035, y0 + 1.68 * tall, z - sin(a) * .035, a, 1.12));
      if (i === 2) all.push(shift([L([.32, 1.34, .05], [.32, .86, .05], .05, .05, { k: .01 }), L([.32, 1.34, -.03], [.32, .86, -.03], .045, .045, { k: .01 }), L([.33, 1.4, .05], [.33, .8, .05], .018, .018, { k: .008 })], x, y0, z, a, tall)); }
    const f = folds(15, .022, 1.75), c = foldCuts(15, 1.75); const body = await carve(all, sand, STONE, { cell: .024, bump: (x, y, z) => f(x, y - y0 + .2, z), cuts: (x, y, z) => .8 * c(x, y - y0 + .2, z) });
    return group(body, heads, solid(tint(new THREE.CylinderGeometry(.62, .68, .6, 6).translate(0, .28, 0), sand), STONE));
  },
  // Wotan's horse, forged from bent rods, rearing on a heap of granite. It really has eight legs: four stand, four gallop in the air
  async sleipnir() {
    const y = .95, up = s => s.map(([a, b, ...r]) => [a, b + y, ...r]), g = cage(up([[-.98, 1.02, 0, .2, .2], [-.78, 1.22, 0, .37, .3], [-.42, 1.5, 0, .38, .33], [0, 1.86, 0, .38, .32], [.3, 2.2, 0, .35, .27], [.42, 2.58, 0, .25, .17], [.5, 2.95, 0, .18, .12], [.62, 3.17, 0, .13, .1]]), { rods: 15, hoops: 15, r: .018, seed: 5, steps: 48, twist: .5 });
    g.push(...cage(up([[.52, 3.2, 0, .13, .1], [.76, 3.17, 0, .135, .1], [1.0, 3.04, 0, .085, .07], [1.2, 2.93, 0, .055, .055]]), { rods: 9, hoops: 4, r: .015, seed: 8, steps: 18 }), wire(iron, up([[.66, 3.05, 0], [.9, 2.92, 0], [1.12, 2.8, 0]]), .03));
    const leg = (p, r, seed) => { g.push(...cage(up(p.map(([a, b, c], i) => [a, b, c, r[i], r[i]])), { rods: 5, hoops: 3, r: .016, seed, steps: 21, twist: .9 })); const [a, b, c] = p.at(-1); g.push(tint(new THREE.CylinderGeometry(.05, .085, .11, 9).translate(a + .02, b + y - .02, c), iron)); };
    for (const s of [1, -1]) { leg([[-.72, 1.15, s * .2], [-.42, .78, s * .25], [-.72, .42, s * .26], [-.62, .06, s * .26]], [.17, .1, .06, .045], 11 + s); leg([[-.86, 1.05, s * .14], [-.78, .7, s * .42], [-1.12, .38, s * .46], [-1.08, .04, s * .47]], [.15, .09, .055, .045], 14 + s);
      leg([[.28, 2.02, s * .2], [.76, 2.18, s * .24], [.98, 1.82, s * .24], [.84, 1.56, s * .24]], [.14, .075, .055, .045], 17 + s); leg([[.18, 1.8, s * .22], [.66, 1.74 + s * .08, s * .36], [.98, 1.52 + s * .1, s * .38], [1.2, 1.62 + s * .14, s * .38]], [.13, .075, .055, .045], 20 + s); }
    const rn = rng(77); for (let i = 0; i < 22; i++) { const t = i / 21, x = .52 - .5 * t - .1 * sin(t * 3), b = 3.32 - 1.2 * t, z = (rn() - .5) * .1; g.push(wire(iron, up([[x, b, z], [x - .22, b + .06 - rn() * .1, z * 2], [x - .36 - rn() * .1, b - .22 - rn() * .1, z * 3]]), .012, 9)); }
    for (let i = 0; i < 9; i++) { const z = (i - 4) * .035; g.push(wire(iron, up([[-1.05, 1.15, z * .5], [-1.38, 1.2 - rn() * .1, z], [-1.62, .8, z * 2.4], [-1.6 - rn() * .2, .4 + rn() * .2, z * 4]]), .014, 14)); }
    for (const s of [1, -1]) g.push(rod(iron, up([[.6, 3.27, s * .06], [.6, 3.47, s * .085]]), .035, .004), ball(iron, .032, .8, 3.22 + y, s * .09));
    return group(solid(join(g), STEEL), rocks([[-.8, .3, .62, .35], [-.75, -.4, .6, .34], [-.2, .1, .62, .4], [-1.3, .1, .55, .25], [.35, .45, .52, .25], [.35, -.5, .55, .28], [-.2, .85, .5, .2], [-.25, -.95, .52, .2], [-1.2, -.8, .45, .15], [-1.25, .85, .45, .15], [.85, 0, .5, .16], [-.55, 0, .5, .62], [-1.0, .05, .4, .6]], 6));
  },
  // Ash wood: the water giant rises from his pond, a mug in one hand
  async aegir() {
    const h = put(await head(honey, OAK, { beard: .3, hair: .12, nose: .02, seed: 9 }), .02, 1.28, 0, 0, 2.9), l = [L([-.12, .3, 0], [-.08, .62, 0], .42, .4, { w: 1.7, k: .1 }), L([-.1, .62, .72], [-.1, .1, .86], .24, .24, { ...M, k: .1 }), L([-.1, .74, .3], [-.1, .68, .66], .2, .22, { ...M, k: .1 })];
    const hand = (x, z, s, lift) => [L([x, .08, z], [x + .02, .3 + lift, z], .16, .17, { k: .05 }), ...[0, 1, 2, 3].map(i => chain([[x + .02, .36 + lift, z + s * (i - 1.5) * .1], [x + .17, .5 + lift, z + s * (i - 1.5) * .1], [x + .28, .4 + lift, z + s * (i - 1.5) * .095], [x + .26, .28 + lift, z + s * (i - 1.5) * .09]], .062, .05, { k: .012 })), L([x + .05, .28 + lift, z - s * .2], [x + .24, .4 + lift, z - s * .16], .06, .05, { k: .015 })];
    const arms = await wood([l, hand(.72, .95, 1, -.12), hand(.62, -1.0, -1, .14)], honey, { cell: .03, cuts: (x, y, z) => x < .4 ? .6 * soft(.016, .006, abs(((y + .02 * sin(z * 5)) % .13) - .06)) * soft(.72, .5, y) : 0 }), mug = join([tint(new THREE.CylinderGeometry(.15, .17, .4, 18).translate(.9, .62, -1.0), 0x8a5426), ...[.46, .76].map(y => tint(new THREE.TorusGeometry(.163, .014, 6, 24).rotateX(PI / 2).translate(.9, y, -1.0), 0x3a3d40)), tint(new THREE.SphereGeometry(.145, 14, 8).scale(1, .45, 1).translate(.9, .83, -1), 0xf3ead2)]);
    return group(h, arms, solid(mug, OAK), put(pond(2.25, 0), .35, .12), rocks(ringOf(20, 2.3, .34, 4).map(([x, z, r]) => [x + .35, z, r]), 3), rocks([[-1.4, .9, .5], [-1.5, -.7, .55], [-1.2, 0, .45]], 8));
  },
  // Oak trunk: the dragon at the root, the squirrel that carries insults up and down, the eagle in the crown
  async weltesche() {
    const l = [L([0, 0, 0], [-.02, 2.75, 0], .23, .1, { k: .05 }), L([-.02, 2.6, 0], [-.08, 3.05, .03], .09, .06), L([-.02, 2.1, 0], [.05, 2.45, .3], .09, .04), L([0, 1.9, 0], [0, 2.2, -.34], .09, .035)]; for (let i = 0; i < 7; i++) { const a = TAU * i / 7; l.push(L([cos(a) * .12, .34, sin(a) * .12], [cos(a) * .42, .02, sin(a) * .42], .09, .05)); }
    l.push(chain(Array.from({ length: 26 }, (_, i) => { const t = i / 25, a = -1 + t * 9.2, r = .3 - .03 * t; return [cos(a) * r, .16 + t * .85, sin(a) * r]; }), .035, .085, { k: .015 }));
    const a = -1 + 9.2, x = cos(a) * .27, z = sin(a) * .27; l.push(L([x, 1.01, z], [.34, 1.13, .02], .085, .085), L([.34, 1.14, .02], [.56, 1.07, .02], .075, .04), L([.36, 1.03, .02], [.52, .98, .02], .035, .022, { k: .01 }), L([.3, 1.2, .07], [.18, 1.32, .12], .025, .008), L([.3, 1.2, -.03], [.18, 1.32, -.08], .025, .008));
    l.push(shift([L([0, 0, 0], [.03, .14, 0], .085, .065), L([.05, .2, 0], [.1, .2, 0], .052, .035), L([.03, .24, .03], [.02, .3, .035], .018, .006, M), ...chain([[-.05, -.03, 0], [-.14, .1, 0], [-.13, .28, 0], [-.05, .36, 0]], .04, .055), L([.05, .1, .04], [.12, .1, .02], .02, .016, M), L([.12, .11, 0], [.12, .11, 0], .035)], .27, 1.6, 0, .5, 1.6), L([.05, 1.38, 0], [.36, 1.47, -.04], .08, .05), birdAt(.12, 2.62, 0, 0, 1.25));
    return group(await wood(l, oak, { cell: .02, cuts: (x, y, z) => y > 2.5 ? plumes(2.3, 3.1, x => x < .19)(x, y, z) * .7 : y < 1.08 && hypot(x, z) > .29 ? .5 * soft(.8, 1, abs(sin(Math.atan2(z, x) * 14))) : .5 * soft(.6, .95, abs(sin(Math.atan2(z, x) * 9 + 3 * noise(x * 6, y * 2, z * 6)))) }), eyes(0x1a120c, [[.42, 1.19, .085], [.42, 1.19, -.045], [.26, 3.19, .062], [.26, 3.19, -.062]], .013), rocks(ringOf(8, .72, .26, 9), 5));
  },
  // Pale limestone in plain facets: the watchman before his rainbow, with horn, shield and sword
  async heimdall() {
    const b = (w, h, d, x, y, z, n = 6, q = 1, turn = 0) => tint(new THREE.CylinderGeometry(q, 1, h, n).rotateY(turn).scale(w, 1, d).translate(x, y + h / 2, z), lime).toNonIndexed(), P = [tint(new THREE.BoxGeometry(1.0, .34, 1.7).translate(0, .17, 0), lime), b(.24, .95, .25, 0, .34, 0, 8, .88), b(.2, .55, .2, 0, 1.29, 0, 8, 1.62), b(.325, .3, .33, 0, 1.84, 0, 8, .5), b(.1, .14, .1, 0, 2.12, 0, 8), b(.13, .3, .12, .01, 2.24, 0, 7, 1.18), b(.155, .1, .14, .01, 2.54, 0, 7, .5)];
    P.push(tint(new THREE.CylinderGeometry(.03, .05, .2, 3).rotateZ(-PI / 2 + 2.9).translate(.15, 2.36, 0), lime)); const arm = (a, b, r, q) => { const p = V(a), d = V(b).sub(p), g = new THREE.CylinderGeometry(q, r, d.length() + .06, 6); return tint(g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V([0, 1, 0]), d.clone().normalize())).translate(...p.addScaledVector(d, .5).toArray()), lime); }; for (const s of [1, -1]) P.push(arm([0, 1.9, s * .33], [.12, 1.48, s * .42], .1, .085), arm([.12, 1.48, s * .42], [.42, 1.4, s * .05], .085, .06), tint(new THREE.BoxGeometry(.05, .022, .07).translate(.128, 2.42, s * .055), 0x6d6a62)); P.push(tint(new THREE.BoxGeometry(.13, .1, .17).translate(.43, 1.4, 0), lime));
    const arch = new THREE.Group(); for (let i = 0; i < 6; i++) { const r = .75 + i * .115, s = new THREE.Shape(); s.absarc(0, 0, r + .1, 0, PI * .56); s.absarc(0, 0, r, PI * .56, 0, true); arch.add(solid(tint(new THREE.ExtrudeGeometry(s, { depth: .22 - abs(i - 2.5) * .03, bevelEnabled: false, curveSegments: 20 }).rotateY(PI / 2), lime), STONE)); } arch.position.set(-.1, .3, .45); arch.rotation.y = PI;
    const sh = join([tint(new THREE.CylinderGeometry(.36, .36, .05, 32).rotateZ(PI / 2), bronze), tint(new THREE.TorusGeometry(.35, .028, 8, 36).rotateY(PI / 2), 0x4a3b2d), tint(new THREE.SphereGeometry(.09, 14, 10).translate(.03, 0, 0), 0x7a6040), ...Array.from({ length: 8 }, (_, i) => ball(0x7a6040, .02, .035, cos(i * PI / 4) * .24, sin(i * PI / 4) * .24))]), shield = put(solid(sh, CAST), .34, .7, .5); shield.rotation.z = .12;
    const sword = solid(join([tint(new THREE.BoxGeometry(.03, .8, .08).translate(0, .42, 0), 0x6d6f70), tint(new THREE.BoxGeometry(.05, .04, .26).translate(0, .81, 0), bronze), rod(bronze, [[0, .82, 0], [0, 1.0, 0]], .022), ball(bronze, .04, 0, 1.02, 0)]), CAST); put(sword, .43, .33, 0);
    const horn = solid(join([rod(bronze, Array.from({ length: 10 }, (_, i) => { const a = -.3 + i * .27; return [0, .28 - cos(a) * .26, sin(a) * .26]; }), .062, .014)]), CAST); put(horn, .1, .92, -.66); return group(solid(join(P), STONE), solid(tint(new THREE.BoxGeometry(.3, .62, .3).translate(.1, .65, -.68), lime), STONE), arch, shield, sword, horn);
  },
  // Steel and bronze: the ring that drips eight new ones every ninth night, upright on granite in a small basin
  async draupnir() {
    const band = (R, w, t, c, inner, seed) => { const n = 96, g = new THREE.CylinderGeometry(R, R, w, n, 5, true), h = new THREE.CylinderGeometry(R - t, R - t, w, n, 1, true), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + .028 * (noise(a * 9 + 20, p.getY(i) * 14, seed) - .3); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } g.computeVertexNormals(); const e = s => new THREE.RingGeometry(R - t, R * 1.012, n).rotateX(PI / 2).translate(0, s * w / 2, 0); return [tint(g, c), tint(h, inner), tint(e(1), 0x3f7f72), tint(e(-1), 0x3f7f72)]; };
    const big = [...band(.82, .26, .09, 0x9fa6a8, 0xa9714a, 2)]; for (let i = 0; i < 36; i++) { const a = TAU * i / 36; for (const s of [-1, 1]) big.push(ball(0xc79a45, .022, cos(a) * .835, s * .1, sin(a) * .835)); } for (let i = 0; i < 7; i++) { const a = PI * 1.5 + (i - 3) * .11; big.push(ball(i % 2 ? 0x2f6a5c : 0xc79a45, i === 3 ? .085 : .06, cos(a) * .85, (i % 2 ? .04 : -.04) * (i === 3 ? 0 : 1), sin(a) * .85)); }
    const G = solid(join(big.map(g => g.index ? g.toNonIndexed() : g)), CAST); G.rotation.set(PI / 2, 0, 0); const up = group(G); put(up, 0, 1.18, 0, .35); const smallRing = solid(join([...band(.22, .13, .03, 0xc79a45, 0xc79a45, 5), ...Array.from({ length: 14 }, (_, i) => ball(0xe0bd6a, .02, cos(i * TAU / 14) * .225, 0, sin(i * TAU / 14) * .225))]), CAST); smallRing.rotation.set(PI / 2, 0, 0); const s2 = put(group(smallRing), .06, .62, .1, 1.0);
    const wall = solid(tint(new THREE.TorusGeometry(2.0, .17, 4, 8).rotateX(PI / 2).rotateY(PI / 8).scale(1, 1.5, 1).translate(0, .16, 0), 0xa9a39a), STONE); return group(up, s2, wall, pond(1.95, .2), rocks([[0, 0, .72, .1, .42], [.75, .35, .5, .1], [-.75, -.2, .55, .12], [.3, -.8, .42, .1], [-.5, .75, .4, .1], [1.1, -.4, .35, .1]], 7), rocks([[.25, .3, .12, .5], [-.1, .32, .1, .5], [.3, .05, .1, .52]], 2));
  },
  // Bronze: one-eyed Wotan at the well of wisdom with spear and horn, his two ravens, and the four dwarfs of the winds
  async wotan() {
    const y = 1.15, s = 1.28, F = figure({ w: 1.12, hip: [0, .98, 0], chest: [.02, 1.42, 0], e: [[.12, 1.16, .43], [.12, 1.2, -.42]], h: [[.42, 1.34, .3], [.36, 1.3, -.44]], n: [[.3, .7, .14], [.02, .52, -.15]], f: [[.26, .26, .15], [-.04, 0, -.18]], skirt: .34 });
    const cloak = Array.from({ length: 9 }, (_, i) => { const a = (i / 8 - .5) * 2; return chain([[-.1 + .06 * a * a, 1.5, a * .24], [-.24 + .1 * a * a, 1.0, a * .3], [-.36 + .1 * a * a, .1, a * .42]], .05, .06, { k: .03 }); });
    const h = put(await head(bronze, CAST, { beard: .34, hair: .16, seed: 6 }), .06 * s, y + 1.75 * s, 0, 0, 1.12 * s), body = await carve(shift([F, cloak], 0, y, 0, 0, s), bronze, CAST, { cell: .025, cuts: (x, Y, z) => .7 * soft(.02, .008, abs(Y - y - 1.0 * s)) + (x < -.2 ? .4 * soft(.7, 1, abs(sin(z * 24))) : 0) });
    const p = (a, b, c) => [a * s, y + b * s, c * s], feather = (sd, i) => { const g = new THREE.SphereGeometry(1, 10, 6).scale(.02, .13 - i * .018, .03).rotateX(-sd * (.35 + i * .28)).translate(.02 - i * .035, 1.96 - i * .035, sd * (.14 + i * .035)); return tint(g.scale(s, s, s).translate(0, y, 0), 0x6d5842); };
    const gear = [rod(0x4b3c2e, [p(.36, .02, -.46), p(.36, 2.35, -.46)], .02), tint(new THREE.ConeGeometry(.055, .32, 4).scale(1, 1, .45).translate(...p(.36, 2.48, -.46)), 0x8a8d8c), tint(new THREE.SphereGeometry(.125 * s, 20, 10, 0, TAU, 0, PI / 2).scale(1, 1.05, 1).translate(...p(.05, 1.81, 0)), 0x54442f), tint(new THREE.TorusGeometry(.124 * s, .014, 6, 26).rotateX(PI / 2).translate(...p(.05, 1.815, 0)), 0x8a6d3f), ...[1, -1].flatMap(k => [0, 1, 2].map(i => feather(k, i))), rod(0x86704f, Array.from({ length: 9 }, (_, i) => { const a = i * .24; return p(.4 + .16 * sin(a) + .02, 1.37 + .22 - .22 * cos(a) - .02, .3 - .06 * i * .2); }).reverse(), .014, .055), rod(0x3b2f25, [p(.02, 1.0, .2), p(-.14, .62, .27)], .03, .012), tint(new THREE.SphereGeometry(.024, 8, 6).scale(.5, 1.1, 1.35).translate(...p(.168, 1.756, .042)), 0x1f1812)];
    const raven = await carve([birdAt(-.85, .98, 1.0, -.7, 1.05), birdAt(-.75, .92, -1.15, .8, 1.05)], 0x3b332c, CAST, { cell: .018, cuts: plumes(.8, 1.3) });
    const wind = await Promise.all([[.5, -.866], [.866, .5], [-.5, .866], [-.866, -.5]].map(async ([nx, nz], i) => { const h = put(await head(bronze, CAST, { beard: .14, nose: .03, hood: 2, seed: 20 + i }), .03, .72, 0, 0, 1.05), b = await carve(shift(figure({ w: 1.25, hip: [0, .6, 0], e: [[.22, .96, .3], [.1, .72, -.36]], h: [[.52, 1.02, .22], [.14, .66, -.16]], n: [[.06, .36, .13], [.06, .36, -.13]], f: [[.03, 0, .14], [.03, 0, -.14]], skirt: .3, chest: [0, .98, 0] }), 0, 0, 0, 0, .56), bronze, CAST, { cell: .017 }); return put(group(h, b), nx * 2.75, .36, nz * 2.75, Math.atan2(-nz, nx)); }));
    const jet = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V([1.0, 1.02, .25]), V([1.2, .92, .27]), V([1.34, .3, .28])]), 12, .035, 7), new THREE.MeshStandardMaterial({ color: 0xdfeef0, roughness: .2, transparent: true, opacity: .6 }));
    return group(h, body, solid(join(gear), CAST), raven, wind, jet, pond(2.45, .3), rocks([[0, -.1, 1.25, .22, .72], [.4, .6, .85, .5, .72], [-.9, .75, .72, .3], [-.85, -.95, .72, .26], [.8, -.75, .68, .2]], 6), rocks(ringOf(24, 2.6, .36, 8), 3));
  },
  // Oak: Iduna carries the apples that keep the gods young
  async iduna() {
    const h = put(await head(pale, OAK, { hood: 1, hair: .16, seed: 4 }), .03, 1.95, 0, 0, 1.2), l = shift([figure({ robe: .27, sleeve: .06, e: [[.12, 1.12, .33], [.12, 1.12, -.33]], h: [[.34, 1.0, .16], [.34, 1.0, -.16]] }), ...Array.from({ length: 7 }, (_, i) => { const a = (i / 6 - .5) * 2; return chain([[-.08 + .06 * a * a, 1.5, a * .22], [-.17 + .1 * a * a, 1.0, a * .28]], .05, .05, { k: .02 }); })], 0, 0, 0, 0, 1.15), basket = [L([.3, 1.02, 0], [.33, 1.17, 0], .17, .23, { k: .03, w: 1.15 })];
    const ap = []; for (const [x, y, z, r] of [[.42, 1.4, .14, .085], [.45, 1.39, -.06, .088], [.3, 1.41, .02, .085], [.32, 1.4, -.2, .08], [.27, 1.4, .22, .08], [.4, 1.5, .03, .085], [.33, 1.49, -.11, .078]]) ap.push(tint(new THREE.SphereGeometry(r, 16, 12).scale(1, .9, 1).translate(x, y, z), 0xb98a55), rod(0x6b4527, [[x, y + r * .8, z], [x + .01, y + r * 1.25, z]], .008));
    return group(h, await wood([l, basket], pale, { cell: .022, bump: folds(13, .012, 1.1), cuts: (x, y, z) => y > .95 && y < 1.42 && x > .17 ? .7 * soft(.75, 1, abs(sin(y * 52))) * soft(.4, .8, abs(sin(Math.atan2(z, x - .32) * 9 + (Math.floor(y * 16.5) % 2) * 1.6))) : foldCuts(13, 1.1)(x, y, z) }), solid(join(ap), OAK));
  },
  // Weathered oak: the boar that feeds Wotan's warriors and is whole again every evening
  async welteber() {
    const c = 0x84694a, l = [L([-.62, .52, 0], [-.1, .82, 0], .4, .39, { k: .1 }), L([-.1, .82, 0], [.35, 1.0, 0], .4, .33, { k: .1 }), L([.35, 1.02, 0], [.72, 1.0, 0], .29, .2), L([.7, .98, 0], [1.12, .9, 0], .17, .095, { k: .06 }), L([1.1, .9, 0], [1.17, .89, 0], .1, .095, { k: .015 }), L([.75, .86, 0], [1.02, .8, 0], .1, .06), L([.5, 1.22, .15], [.4, 1.42, .23], .07, .02, M), L([.25, .72, .24], [.34, .36, .26], .15, .085, M), L([.34, .36, .26], [.32, .06, .26], .08, .07, M), L([.32, .05, .26], [.42, .04, .26], .07, .055, M), L([-.6, .42, .3], [-.25, .28, .4], .26, .16, M), L([-.28, .22, .4], [-.52, .1, .42], .11, .08, M), L([-.52, .08, .42], [-.2, .06, .44], .08, .06, M), ...chain([[-1.0, .52, 0], [-1.12, .6, .06], [-1.1, .7, .02]], .03, .015)];
    for (let i = 0; i < 26; i++) { const t = i / 25, x = -.85 + 1.35 * t, y = .86 + .5 * t - .1 * t * t; l.push(L([x, y, 0], [x - .09, y + .13 + .03 * sin(i * 2.3), .015 * sin(i * 3)], .045, .01, { k: .02 })); }
    const g = await carve(l, c, OAK, { cell: .026, bump: (x, y, z) => .006 * sin(x * 30 + y * 60 + 6 * noise(x * 4, y * 4, z * 4)), cuts: (x, y, z) => x > .85 ? 0 : .45 * soft(.5, 1, sin(x * 34 + y * 62 + 7 * noise(x * 4, y * 4, z * 4))) }), f = [1, -1].flatMap(s => [rod(0xe8dcc0, [[.98, .83, s * .08], [1.04, .9, s * .15], [1.0, 1.02, s * .16]], .024, .005), ball(0x15100c, .024, .8, 1.09, s * .125), ball(0x2a1c14, .02, 1.255, .9, s * .035)]);
    return group(put(group(g, solid(join(f), OAK)), 0, .5, 0), solid(tint(new THREE.BoxGeometry(2.3, .5, 1.15, 12, 4, 8), 0xb5a48c).toNonIndexed().translate(0, .27, 0), STONE));
  },
  // Oak: the thunderer with his hammer on his shoulder
  async donar() {
    const h = put(await head(oak, OAK, { beard: .4, hair: .14, band: 1, seed: 8, nose: .012 }), .05, 2.06, 0, .25, 1.4), l = shift([figure({ w: 1.25, robe: .3, sleeve: .06, e: [[.2, 1.12, .34], [.16, 1.05, -.34]], h: [[.26, 1.42, .23], [.3, .98, -.1]] }), ...Array.from({ length: 9 }, (_, i) => { const a = (i / 8 - .5) * 2; return chain([[-.08 + .08 * a * a, 1.52, a * .22], [-.22 + .16 * a * a, .9, a * .25], [-.27 + .16 * a * a, .1, a * .27]], .06, .07, { k: .025 }); })], 0, 0, 0, 0, 1.2);
    const H = tint(new THREE.CylinderGeometry(.16, .16, .46, 8).rotateX(PI / 2).rotateY(.5).translate(.12, 2.12, .47), oak), shaft = rod(oak, [[.38, 1.42, .2], [.1, 2.25, .5]], .035);
    return group(h, await wood(l, oak, { cell: .024, bump: folds(12, .016, 1.3), cuts: (x, y, z) => foldCuts(12, 1.3)(x, y, z) + .7 * soft(.025, .01, abs(y - 1.14)) }), solid(join([H, shaft]), OAK));
  },
  // Bronze: Count Hessi sits on the stump of the world ash with a book, the old dragon beneath him
  async hessi() {
    const h = put(await head(brown, CAST, { hair: .01, seed: 5 }), .06, 1.54, 0, .1, 1.2), F = figure({ w: 1.12, hip: [-.05, .72, 0], chest: [.02, 1.2, 0], e: [[.26, .92, .36], [.28, .92, -.32]], h: [[.42, .98, .1], [.4, .86, -.1]], n: [[.44, .74, .2], [.46, .72, -.2]], f: [[.46, .06, .22], [.54, .06, -.22]] }), cloak = Array.from({ length: 11 }, (_, i) => { const a = (i / 10 - .5) * 2; return chain([[-.04 + .12 * a * a, 1.34 - .06 * a * a, a * .25], [-.2 + .32 * a * a, .8, a * .42], [-.32 + .55 * a * a, .12, a * .5]], .06, .07, { k: .035 }); }), lap = Array.from({ length: 7 }, (_, i) => { const z = (i - 3) * .1; return chain([[.12, .84, z * .8], [.5, .83, z], [.6, .28 + .05 * sin(i * 2), z * 1.2]], .065, .05, { k: .035 }); });
    const drake = [...chain([[-.5, .1, -.3], [-.35, .12, -.62], [.05, .1, -.7], [.35, .12, -.58], [.5, .2, -.56]], .06, .09), L([.5, .22, -.56], [.74, .2, -.52], .08, .045), L([.46, .3, -.52], [.36, .4, -.5], .025, .008), L([.46, .3, -.62], [.36, .4, -.64], .025, .008)];
    return group(h, await carve([F, cloak, lap, drake, L([-.12, .05, 0], [-.1, .55, 0], .44, .36, { k: .05 })], brown, CAST, { cell: .024, cuts: (x, y, z) => .4 * soft(.6, 1, sin(z * 26 + y * 7 + 3 * noise(x * 4, y * 3, z * 4))) * soft(1.25, .9, y) }), solid(join([tint(new THREE.BoxGeometry(.3, .035, .2).rotateZ(.25).translate(.5, .97, .11), 0x8a5a38), tint(new THREE.BoxGeometry(.3, .035, .2).rotateZ(.25).translate(.5, .97, -.1), 0x8a5a38)]), CAST));
  },

  /* ---------- benches ---------- */
  async fenrir() { // the wolf looks out of his cave, an owl sits at the other end
    const z = -1.05, wolf = shift([L([-.12, .3, 0], [.02, .5, 0], .2, .17, { k: .06 }), L([.04, .6, 0], [.08, .62, 0], .14, .13), L([.16, .58, 0], [.33, .53, 0], .075, .045), L([.17, .5, 0], [.28, .48, 0], .04, .03, { k: .012 }), L([.03, .72, .08], [.02, .86, .1], .045, .01, M), L([.08, .3, .1], [.14, .1, .11], .065, .055, M), L([.12, .08, .11], [.24, .07, .11], .055, .05, M), ...Array.from({ length: 9 }, (_, i) => { const a = -2.1 + i * .52; return L([.02, .6 + cos(a) * .1, sin(a) * .1], [-.02, .55 + cos(a) * .22, sin(a) * .22], .05, .012, { k: .012 }); })], .08, .12, z);
    const cave = [L([-.24, .05, z], [-.24, .8, z], .27, .2, { k: .05 }), L([0, .05, z], [.14, .05, z], .3, .26, { k: .04 }), chain(Array.from({ length: 9 }, (_, i) => { const a = -.35 + (PI + .7) * i / 8; return [-.1, .62 + .47 * sin(a), z + .4 * cos(a)]; }), .075, .075), ...chain([[-.22, .95, z], [-.24, 1.4, z]], .17, .12)];
    const o = [stump(1.05, .72, .22), shift([L([0, .02, 0], [0, .15, 0], .085, .08), L([.05, .16, .032], [.06, .16, .034], .036, .034, { ...M, k: .01 }), L([.09, .14, 0], [.11, .11, 0], .014, .005, { k: .008 }), L([-.01, .2, .055], [-.02, .27, .07], .02, .005, M), L([0, .1, .08], [-.05, -.08, .06], .04, .015, { ...M, k: .01 })], .02, .82, 1.05, 0, 1.9)];
    return group(plank(-.72, .88, true, old), await wood([wolf, cave, o], old, { cuts: (x, y, w) => abs(w - z) < .3 && x > -.06 && y < 1 ? .5 * soft(.6, 1, sin(y * 75 + 5 * noise(x * 8, y * 6, w * 8))) + (x < .0 ? .6 : 0) : .6 * bark(x, y * .3, w - (w > 0 ? 1.05 : z)) }), eyes(0xd9b04a, [[.215, .765, z + .062], [.215, .765, z - .062]], .015), eyes(0x120d09, [[.2, 1.125, 1.115], [.2, 1.125, .985]], .024));
  },
  async raben() { // Hugin and Munin, Wotan's news service, one at each end
    const l = [stump(-1.05, .62, .22), stump(1.05, .62, .22, 2)], b = await wood([birdAt(.02, .74, -1.05, -.35, 1.35), birdAt(.02, .74, 1.05, .35, 1.35)], 0x2e2620, { cell: .016, cuts: plumes(.5, 1.25) });
    return group(plank(-.88, .88), await wood(l, honey, { cuts: (x, y, z) => bark(x, y * .6, z - Math.sign(z) * 1.05) }), b);
  },
  async schlangen() { // the serpent winds around one end, the dragon gnaws at the other
    const Z = 1.05, coil = (z, c, top, s) => chain(Array.from({ length: 22 }, (_, i) => { const t = i / 21, a = t * c; return [cos(a) * (.27 - .05 * t), .1 + top * t, z + s * sin(a) * (.27 - .05 * t)]; }), .035, .072, { k: .012 }), c = TAU * 2;
    const l = [stump(-Z, .95, .17), stump(Z, .8, .19, 2), coil(-Z, c, .85, 1), L([.25, .95, -Z], [.3, 1.05, -Z], .075, .08), L([.3, 1.07, -Z], [.48, 1.05, -Z], .08, .045, { w: 1.2 }), L([.32, 1.0, -Z], [.46, .97, -Z], .035, .025, { k: .01, w: 1.3 }), coil(Z, c, .6, -1), L([.25, .72, Z], [.3, .84, Z], .08, .09), L([.3, .86, Z], [.52, .8, Z], .08, .05), L([.32, .77, Z], [.48, .7, Z], .035, .025, { k: .01 }), L([.27, .92, Z + .05], [.12, 1.05, Z + .1], .025, .008), L([.27, .92, Z - .05], [.12, 1.05, Z - .1], .025, .008)];
    return group(plank(-.92, .9), await wood(l, honey, { cell: .018, cap: (x, y, z) => hypot(x, z + Z) < .2 ? .98 : hypot(x, z - Z) < .2 ? .82 : 9, cuts: (x, y, z) => { const w = z - Math.sign(z) * Z; return hypot(x, w) > .235 ? .5 * soft(.75, 1, abs(sin(Math.atan2(w, x) * 13 + y * 4))) : .5 * bark(x, y * .3, w); } }), eyes(0x17110c, [[.39, 1.11, -Z + .068], [.39, 1.11, -Z - .068], [.38, .9, Z + .066], [.38, .9, Z - .066]], .014));
  },
  async brokk() { // the smith at his anvil, without a back rest, as mapped
    const z = 1.05, d = await dwarf(z, { seed: 3, e: [[.1, .82, .36], [.12, .74, -.3]], h: [[.36, 1.06, .3], [.42, .74, -.12]] }), a = [tint(new THREE.CylinderGeometry(.13, .16, .36, 10).translate(.62, .18, z), old), tint(new THREE.BoxGeometry(.17, .07, .34).translate(.62, .54, z), 0x3a3d40), tint(new THREE.BoxGeometry(.1, .16, .16).translate(.62, .44, z), 0x3a3d40), ...hammer([.36, .98, z + .3], [.52, 1.28, z + .28], 0x5a4632, .9), rod(0xd08a3a, [[.4, .7, z - .12], [.62, .6, z - .02]], .014)];
    return group(plank(-.95, .82, false), d, await wood([stump(-1.05, .66, .22), chain([[0, .6, -1.05], [.02, .8, -1.05], [.05, .92, -1.05]], .12, .09)], honey, { cuts: (x, y, w) => bark(x, y * .6, w + 1.05) }), solid(join(a), OAK));
  },
  async sindri() { // the other smith with his broad hat, and an eagle
    const z = 1.05, d = await dwarf(z, { seed: 7, e: [[.16, .74, .32], [.16, .74, -.32]], h: [[.3, .7, .08], [.3, .74, -.06]] }, old), hat = join([tint(new THREE.CylinderGeometry(.26, .28, .03, 24).rotateZ(-.06).translate(.06, 1.27, z), old), tint(new THREE.CylinderGeometry(.09, .155, .16, 16).rotateZ(.06).translate(.04, 1.35, z), old)]);
    return group(plank(-.88, .82, true, old), d, solid(hat, OAK), await wood([stump(-1.05, .6, .22), birdAt(.02, .74, -1.05, -.2, 1.5)], old, { cell: .018, cuts: (x, y, w) => y > .62 ? plumes(.62, 1.3)(x, y, w + 1.05) : bark(x, y * .6, w + 1.05) }));
  },
  async rossbank() { // Sleipnir's head looks over the end of the bench
    const z = -1.0, l = [stump(z, .55, .27), stump(1.0, .52, .25, 2), L([-.12, .45, z], [.02, .85, z], .19, .14), L([.02, .85, z], [.06, 1.08, z], .14, .11), L([.07, 1.13, z], [.34, .98, z], .1, .06), L([.34, .98, z], [.4, .94, z], .062, .055), L([.1, 1.04, z], [.24, .97, z], .07, .05), L([.05, 1.2, z + .05], [.05, 1.34, z + .07], .035, .008), L([.05, 1.2, z - .05], [.05, 1.34, z - .07], .035, .008), ...Array.from({ length: 11 }, (_, i) => { const t = i / 10; return L([.04 - .16 * t, 1.24 - .55 * t, z], [-.12 - .18 * t, 1.16 - .6 * t, z + .05 * sin(i * 2)], .035, .014, { k: .01 }); })];
    return group(plank(-.8, .82), await wood(l, honey, { cell: .018, cap: sawn(1, .53), cuts: (x, y, w) => (y < .4 ? bark(x, y, w - Math.sign(w)) : 0) + .6 * soft(.012, .004, abs(y - .965 + (x - .34) * .4)) * soft(.24, .3, x) }), eyes(0x17110c, [[.17, 1.13, z + .087], [.17, 1.13, z - .087]], .017));
  },
  async ringbank() { // a dwarf shows the finished ring Draupnir
    const z = 1.05, d = await dwarf(z, { seed: 11, hood: 1, e: [[.18, .8, .32], [.18, .8, -.32]], h: [[.38, .92, .15], [.38, .92, -.15]] });
    return group(plank(-.88, .82), d, solid(tint(new THREE.TorusGeometry(.15, .032, 10, 30).rotateY(PI / 2).translate(.4, .98, z), 0xc79a45), CAST), await wood(stump(-1.05, .7, .23), honey, { cap: sawn(-1.05, .62), cuts: (x, y, w) => bark(x, y * .6, w + 1.05) }));
  },
  async ziegen() { // Donar's two goats, which pull his cart across the sky
    const c = 0xb87a45, goat = (z, s) => shift([L([-.16, .18, 0], [.02, .36, 0], .17, .16, { k: .06 }), L([.04, .4, 0], [.1, .62, 0], .12, .08), L([.1, .68, 0], [.27, .59, 0], .085, .048), L([.21, .56, 0], [.2, .42, 0], .03, .008), L([.06, .7, .06], [.02, .68, .16], .025, .01, M), ...[1, -1].map(k => chain([[.07, .73, k * .035], [-.01, .82, k * .07], [-.13, .81, k * .12], [-.2, .7, k * .15], [-.17, .61, k * .17]], .036, .008)), L([.08, .28, .08], [.17, .06, .08], .05, .035, M), L([.17, .06, .08], [.2, 0, .08], .036, .036, M), L([-.16, .1, .12], [.02, .06, .15], .1, .06, M), ...chain([[-.3, .24, 0], [-.4, .34, 0]], .035, .015)], -.02, .62, z, s * -.35, 1.05);
    const heap = (z, k) => { const rn = rng(k * 37); return Array.from({ length: 17 }, (_, i) => { const a = rn() * TAU, y = .1 + .42 * (i / 17); return L([cos(a) * .17, y, z + sin(a) * .17], [cos(a) * .19, y + .02, z + sin(a) * .19], .13, .12, { k: .008 }); }).concat(L([0, .08, z], [0, .45, z], .2, .2)); };
    return group(plank(-.85, .85, true, honey), await wood([heap(-1.05, 3), heap(1.05, 5)], pale), await wood([goat(-1.05, -1), goat(1.05, 1)], c, { cell: .017, cuts: (x, y, z) => y < 1.24 ? .5 * soft(.6, 1, sin(y * 70 + 6 * noise(x * 9, y * 5, z * 9))) : 0 }));
  },
  async freyja() { // Freyja with one of the cats that draw her carriage
    const z = 1.05, c = 0xa8683a, h = put(await head(c, OAK, { hair: .3, seed: 12 }), .07, 1.27, z, 0, 1.1), l = [stump(z, .5, .26), shift([figure({ hip: [0, .56, 0], chest: [.02, .96, 0], e: [[.12, .72, .28], [.14, .74, -.27]], h: [[.36, .68, .12], [.36, .7, -.1]], n: [[.36, .56, .12], [.36, .56, -.12]], f: [[.38, .1, .12], [.38, .1, -.12]] }), L([.36, .52, .1], [.37, .16, .12], .11, .12, M), L([.33, .5, 0], [.35, .16, 0], .1, .13)], 0, 0, z)];
    const cat = shift([L([-.1, .1, 0], [.02, .3, 0], .13, .095, { k: .06 }), L([.06, .42, 0], [.09, .42, 0], .085, .075), L([.05, .48, .05], [.04, .57, .06], .032, .006, M), L([.15, .4, 0], [.17, .39, 0], .035, .025), L([.07, .24, .05], [.1, .03, .055], .04, .035, M), ...chain([[-.2, .06, 0], [-.22, .05, .2], [.0, .04, .26], [.14, .05, .2]], .04, .025)], .0, .5, -1.05, 0, 1.15);
    return group(plank(-.85, .82, true, c), h, await wood(l, c, { cuts: (x, y, w) => x < .15 ? bark(x, y, w - z) : .4 * soft(.6, 1, sin((w - z) * 40)) * soft(.5, .3, y) }), await wood([stump(-1.05, .56, .22), cat], c, { cell: .017, cuts: (x, y, w) => bark(x, y, w + 1.05) }), eyes(0xd9b04a, [[.16, 1.0, -1.01], [.16, 1.0, -1.09]], .013));
  }
};
