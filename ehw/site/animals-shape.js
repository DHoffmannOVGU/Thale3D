// How the animals are made. A body is a list of round limbs that flow into one another; sculpt() turns it into one closed skin, coloured
// point by point, and ties every point to the bones next to it, so that joints bend softly. Wings are built from single feathers.
// Everything is in metres: x = forwards, y = up, z = to the animal's right side, feet at y = 0.
import * as THREE from './vendor/three.js';
import { mergeGeometries } from './vendor/BufferGeometryUtils.js';
import { small } from './phone.js';

export const rng = s => () => (s = s * 16807 % 2147483647) / 2147483647, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), soft = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const rgb = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; }, mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const hash = (i, j, k) => { let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(k, 1440662683); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
// Smooth noise in space, 0 to 1
export function noise(x, y, z) { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = t => t * t * (3 - 2 * t), a = f(x - i), b = f(y - j), c = f(z - k), l = (p, q, t) => p + (q - p) * t, r = (n, m) => l(hash(i, j + n, k + m), hash(i + 1, j + n, k + m), a); return l(l(r(0, 0), r(1, 0), b), l(r(0, 1), r(1, 1), b), c); }

// Building takes a while on a phone, so it pauses between pictures
let since = 0; const rest = async () => { if (performance.now() - since > 9) { await new Promise(r => setTimeout(r)); since = performance.now(); } };

// A limb: { b: bone, a, c: ends, r, q: radius at each end, k: how softly it joins, w: width sideways as a share, col: colour, m: also mirrored }
const spread = (limbs, bones) => limbs.flatMap(o => { o = { q: o.r, c: o.a, k: .02, w: 1, ...o }; const two = bones[o.b][4]; return o.m ? [{ ...o, b: o.b + (two ? 'R' : '') }, { ...o, b: o.b + (two ? 'L' : ''), a: [o.a[0], o.a[1], -o.a[2]], c: [o.c[0], o.c[1], -o.c[2]] }] : [o]; });
function reach(o, x, y, z) {
  const [ax, ay, az] = o.a, bx = o.c[0] - ax, by = o.c[1] - ay, bz = o.c[2] - az, px = x - ax, py = y - ay, pz = z - az, l = bx * bx + by * by + bz * bz, t = l ? clamp((px * bx + py * by + pz * bz) / l) : 0, u = px - bx * t, v = py - by * t, w = (pz - bz * t) / o.w;
  return (Math.sqrt(u * u + v * v + w * w) - o.r - (o.q - o.r) * t) * Math.min(1, o.w);
}
// bones: { name: [x, y, z, parent] }, with m names mirrored as for limbs. cell: size of the grid. bump(x, y, z): moves the skin outwards
export async function sculpt({ limbs, bones, cell, paint, bump, loose = 1 }) {
  if (small()) cell *= 1.3; // phones: 40 % fewer triangles
  const P = spread(limbs, bones), names = [], joint = []; for (const [n, [x, y, z, up, m]] of Object.entries(bones)) for (const s of m ? [['R', 1], ['L', -1]] : [['', 1]]) { names.push(n + s[0]); joint.push([x, y, z * s[1], up && (bones[up][4] ? up + s[0] : up)]); }
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const o of P) for (const e of [[o.a, o.r], [o.c, o.q]]) for (let i = 0; i < 3; i++) { const r = e[1] * (i === 2 ? Math.max(o.w, .3) : 1) + cell * 2.5; lo[i] = Math.min(lo[i], e[0][i] - r); hi[i] = Math.max(hi[i], e[0][i] + r); }
  const N = lo.map((v, i) => Math.ceil((hi[i] - v) / cell) + 1), [nx, ny, nz] = N, F = new Float32Array(nx * ny * nz).fill(1), at = (i, j, k) => (k * ny + j) * nx + i;
  for (const o of P) { // each limb only touches the part of the grid near it
    const far = Math.max(o.k, cell) * 2 + cell * 2, r = Math.max(o.r, o.q), from = [0, 1, 2].map(i => Math.max(0, Math.floor((Math.min(o.a[i], o.c[i]) - r - far - lo[i]) / cell))), to = [0, 1, 2].map(i => Math.min(N[i] - 1, Math.ceil((Math.max(o.a[i], o.c[i]) + r + far - lo[i]) / cell)));
    for (let k = from[2]; k <= to[2]; k++) { for (let j = from[1]; j <= to[1]; j++) for (let i = from[0]; i <= to[0]; i++) { const p = at(i, j, k), d = reach(o, lo[0] + i * cell, lo[1] + j * cell, lo[2] + k * cell), f = F[p], h = Math.max(o.k - Math.abs(f - d), 0) / o.k; F[p] = Math.min(f, d) - h * h * o.k * .25; } if (!(k & 3)) await rest(); }
  }
  // the skin: one point in every grid cell that the surface crosses
  const id = new Int32Array(F.length).fill(-1), pos = [], idx = [];
  for (let k = 0; k < nz - 1; k++) { for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let n = 0, x = 0, y = 0, z = 0; const v = [0, 1, 2, 3, 4, 5, 6, 7].map(c => F[at(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2))]); if (v.every(q => q > 0) || v.every(q => q <= 0)) continue;
    for (let c = 0; c < 8; c++) for (const e of [1, 2, 4]) { if (c & e) continue; const p = v[c], q = v[c | e]; if (p > 0 === q > 0) continue; const t = p / (p - q); n++; x += (c & 1) + (e === 1 ? t : 0); y += (c >> 1 & 1) + (e === 2 ? t : 0); z += (c >> 2) + (e === 4 ? t : 0); }
    id[at(i, j, k)] = pos.length / 3; pos.push(lo[0] + (i + x / n) * cell, lo[1] + (j + y / n) * cell, lo[2] + (k + z / n) * cell);
  } if (!(k & 3)) await rest(); }
  const face = (a, b, c, d, turn) => turn ? idx.push(a, c, b, b, c, d) : idx.push(a, b, c, b, d, c);
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const s = F[at(i, j, k)] <= 0;
    if (s !== F[at(i + 1, j, k)] <= 0) face(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j - 1, k)], id[at(i, j, k)], !s);
    if (s !== F[at(i, j + 1, k)] <= 0) face(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k - 1)], id[at(i, j, k)], !s);
    if (s !== F[at(i, j, k + 1)] <= 0) face(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i - 1, j, k)], id[at(i, j, k)], !s); }
  await rest();
  const count = pos.length / 3, col = new Float32Array(count * 3), si = new Uint16Array(count * 4), sw = new Float32Array(count * 4), geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  const nor = geo.attributes.normal.array;
  for (let v = 0; v < count; v++) {
    const x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2], w = {}, c = [0, 0, 0]; let sum = 0;
    for (const o of P) { const d = Math.max(0, reach(o, x, y, z)), t = Math.max(o.k * .3, cell * .6) * loose, e = Math.exp(-d / t); w[o.b] = Math.max(w[o.b] || 0, e); const g = Math.exp(-d / (cell * .9)); sum += g; for (let i = 0; i < 3; i++) c[i] += o.col[i] * g; }
    for (let i = 0; i < 3; i++) c[i] /= sum || 1; col.set(paint ? paint(x, y, z, c, nor[v * 3 + 1]) : c, v * 3);
    const top = Object.entries(w).sort((a, b) => b[1] - a[1]).slice(0, 4), all = top.reduce((s, e) => s + e[1] ** 2, 0) || 1; top.forEach(([b, e], i) => { si[v * 4 + i] = names.indexOf(b); sw[v * 4 + i] = e * e / all; });
    if (bump) { const h = bump(x, y, z); for (let i = 0; i < 3; i++) pos[v * 3 + i] += nor[v * 3 + i] * h; } if (!(v & 255)) await rest();
  }
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); if (bump) geo.computeVertexNormals();
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); 
  // where a line from p towards d, both [x, y, z], meets the skin: for eyes and noses
  const field = (x, y, z) => { let f = 1; for (const o of P) { const d = reach(o, x, y, z), h = Math.max(o.k - Math.abs(f - d), 0) / o.k; f = Math.min(f, d) - h * h * o.k * .25; } return f; };
  const hit = (p, d, far) => { const l = Math.hypot(...d); for (let t = 0; t < far; t += cell * .2) { const q = p.map((v, i) => v + d[i] / l * t); if (field(...q) < 0) return q; } return p; };
  return { geo, names, joint, hit };
}
// One living copy of a sculpted body. extras: { bone: [geometry, …] } rigid parts such as eyes, claws and horns, in the body's own coordinates
export function body(model, coat, extras = {}, size = 1) {
  const { geo, names, joint } = model, list = names.map(n => { const b = new THREE.Bone(); b.name = n; return b; }), J = Object.fromEntries(names.map((n, i) => [n, list[i]]));
  names.forEach((n, i) => { const [x, y, z, up] = joint[i], p = up ? joint[names.indexOf(up)] : [0, 0, 0]; list[i].position.set(x - p[0], y - p[1], z - p[2]); if (up) J[up].add(list[i]); });
  const o = new THREE.SkinnedMesh(geo, coat), g = new THREE.Group(); names.forEach((n, i) => { if (!joint[i][3]) o.add(list[i]); }); o.updateMatrixWorld(true); o.bind(new THREE.Skeleton(list)); o.frustumCulled = false; g.add(o); g.scale.setScalar(size);
  o.onBeforeRender = () => o.skeleton.update(); // three.js skips this after a picture with new shadows, and the skin would trail behind eyes and ears
  for (const [n, parts] of Object.entries(extras)) { const [x, y, z] = joint[names.indexOf(n)], m = new THREE.Mesh(parts, hard); m.position.set(-x, -y, -z); J[n].add(m); }
  g.userData.J = J; return g;
}

/* ---------- materials ---------- */
export const hard = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .35, side: THREE.DoubleSide });
export const plume = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, side: THREE.DoubleSide }); plume.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight += diffuseColor.rgb * .55;\n#include <opaque_fragment>'); }; // light shines through feathers
// Fur, wool or feathers: fine strands along the body, and a light rim where hair stands against the light. fine: strands per metre
export function coat(fine, { long = 5, deep = .5, rim = .35, rough = .95 } = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rough }); if (!fine) return m;
  m.onBeforeCompile = s => { s.uniforms.fine = { value: new THREE.Vector4(fine / long, fine, deep, rim) };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vHair;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvHair = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vHair; uniform vec4 fine; float h3(vec3 p) { p = fract(p * .3183 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      float n3(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(h3(i), h3(i + vec3(1, 0, 0)), f.x), mix(h3(i + vec3(0, 1, 0)), h3(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(h3(i + vec3(0, 0, 1)), h3(i + vec3(1, 0, 1)), f.x), mix(h3(i + vec3(0, 1, 1)), h3(i + vec3(1, 1, 1)), f.x), f.y), f.z); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      vec3 hp = vHair * fine.yyy; hp.x = vHair.x * fine.x + vHair.y * fine.x * 1.4; float near = clamp(1.6 - fwidth(vHair.y * fine.y) * 1.6, 0., 1.), strand = n3(hp) * .6 + n3(hp * 2.3 + 7.) * .4, tuft = n3(vHair * fine.x * .9); diffuseColor.rgb *= 1. + ((strand - .5) * 1.7 * near + (tuft - .5) * .5) * fine.z;`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(normal + (vec3(strand, n3(hp + 31.), tuft) - .5) * fine.z * near * .9);')
      .replace('#include <opaque_fragment>', 'outgoingLight += diffuseColor.rgb * fine.w * pow(1. - abs(dot(normalize(vViewPosition), normalize(vNormal))), 2.5);\n#include <opaque_fragment>'); };
  m.customProgramCacheKey = () => 'coat'; return m;
}

/* ---------- rigid parts ---------- */
export const tint = (g, c) => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); const n = g.attributes.position.count, a = new Float32Array(n * 3), k = Array.isArray(c) ? c : rgb(c); for (let i = 0; i < n; i++) a.set(k, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
export const ball = (c, r, x, y, z) => tint(new THREE.SphereGeometry(r, 10, 8).translate(x, y, z), c);
export const rod = (c, pts, r, q = r) => mergeGeometries(pts.slice(1).map((b, i) => { const a = new THREE.Vector3(...pts[i]), d = new THREE.Vector3(...b).sub(a), n = pts.length - 1, g = new THREE.CylinderGeometry(r + (q - r) * (i + 1) / n, r + (q - r) * i / n, d.length(), 6); return tint(g.applyMatrix4(new THREE.Matrix4().compose(a.addScaledVector(d, .5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()), new THREE.Vector3(1, 1, 1))), c); }));
export const both = f => mergeGeometries([f(1), f(-1)]), join = l => mergeGeometries(l);
// A flat piece: outline as [x, y, z] points around the first one; cols: one colour or one per point
export const sheet = (pts, cols) => { const p = [], c = [], k = i => Array.isArray(cols[0]) ? cols[i] : cols; for (let i = 1; i < pts.length - 1; i++) for (const j of [0, i, i + 1]) { p.push(...pts[j]); c.push(...k(j)); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); return g; };
// One feather from a towards c, wide metres broad. shade(t) gives its colour from root (0) to tip (1); up lifts it a little above its neighbour
export function feather(a, c, wide, shade, up = 0, tip = .55) {
  const p = [], q = [], d = [c[0] - a[0], c[2] - a[2]], l = Math.hypot(...d) || 1, s = [-d[1] / l, d[0] / l], rows = [[0, .45], [.25, .9], [.6, 1], [.85, .8], [.96, tip], [1, tip * .35]].map(([t, w]) => [-1, 0, 1].map(e => [[a[0] + d[0] * t + s[0] * e * w * wide / 2, a[1] + (c[1] - a[1]) * t + up + (e ? 0 : wide * .06), a[2] + d[1] * t + s[1] * e * w * wide / 2], shade(t).map(v => v * (e ? 1 : .8))]));
  for (let i = 0; i < 5; i++) for (let e = 0; e < 2; e++) for (const [m, n] of [[0, 0], [1, 0], [0, 1], [0, 1], [1, 0], [1, 1]]) { const [x, k] = rows[i + m][e + n]; p.push(...x); q.push(...k); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(q, 3)); g.computeVertexNormals(); return g;
}
// A spread wing on the side s (1 or -1) that beats at the shoulder and bends at the wrist. span: from shoulder to tip, arm: share up to the wrist,
// deep: breadth at the body, hand: breadth of the outer wing, sweep: how far the tip lies back, fingers: gaps between the outer feathers.
// col(kind, along 0-1, t) gives the colour; kind is 'flight', 'cover' or 'edge'
export function wing({ span, arm = .45, deep, hand, sweep = .1, fore = .06, fingers = .5, primaries = 10, seconds = 12, s, col }) {
  const W = span * arm, w = [span * fore, 0, W * s], A = [], H = [], at = t => [w[0] * Math.sin(t * Math.PI / 2), 0, W * t * s], tipX = -span * sweep;
  for (let i = 0; i < seconds; i++) { const t = (i + .5) / seconds, b = at(t), len = deep + (hand - deep) * t * .7; A.push(feather([b[0], 0, b[2]], [b[0] - len, -.01 * span, b[2] + s * len * .08 * t], W / seconds * 2.1, k => col('flight', t * arm, k), i * .0006 * span)); }
  for (let i = 0; i < seconds; i++) { const t = (i + .5) / seconds, b = at(t); A.push(feather([b[0] + deep * .1, .012 * span, b[2]], [b[0] - deep * .52, .006 * span, b[2]], W / seconds * 2.3, k => col('cover', t * arm, k), i * .0005 * span), feather([b[0] + deep * .12, .02 * span, b[2]], [b[0] - deep * .24, .014 * span, b[2]], W / seconds * 2.3, k => col('edge', t * arm, k), i * .0005 * span)); }
  A.push(rod(col('edge', 0, 0), [[0, .004 * span, 0], at(.5), [w[0], 0, w[2]]].map(p => [p[0] + deep * .06, p[1], p[2]]), deep * .1, deep * .055));
  const P = p => [p[0] - w[0], p[1], p[2] - w[2]];
  for (let i = 0; i < primaries; i++) { // fan from "straight back" to "straight out"
    const t = i / (primaries - 1), a = t ** 1.15 * 1.42, len = hand + (span * (1 - arm) - hand) * soft(0, .9, t) * 1.0, r = [w[0] - deep * .04 * (1 - t), 0, w[2] + s * span * (1 - arm) * .22 * t], c = [r[0] - Math.cos(a) * len + tipX * t * t, 0, w[2] + s * (Math.sin(a) * len + span * (1 - arm) * .05)];
    H.push(feather(P(r), P(c), span * .075 * (1.35 - .55 * fingers * t), k => col('flight', arm + (1 - arm) * t, k), i * .0008 * span, fingers > .3 ? .5 : .35));
    H.push(feather(P([r[0] + deep * .05, .01 * span, r[2]]), P([r[0] + (c[0] - r[0]) * .42, .008 * span, r[2] + (c[2] - r[2]) * .42]), span * .085, k => col('cover', arm + (1 - arm) * t, k), i * .0006 * span));
  }
  H.push(rod(col('edge', 1, 0), [P([w[0] + deep * .06, 0, w[2]]), P([w[0] - deep * .02, 0, w[2] + s * span * (1 - arm) * .28])], deep * .055, deep * .02));
  const inner = new THREE.Group(), outer = new THREE.Group(); outer.position.set(...w); const ma = new THREE.Mesh(join(A), plume), mh = new THREE.Mesh(join(H), plume); outer.add(mh); inner.add(ma, outer);
  // up: beat of the shoulder, bend: of the wrist, fold: hand drawn back
  return { g: inner, pose(up, bend = 0, fold = 0) { inner.rotation.x = -up * s; outer.rotation.x = -bend * s; outer.rotation.y = fold * s; } };
}
