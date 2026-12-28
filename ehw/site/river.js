// The Bode: its bed and banks (bed.js, from the laser scan), the flowing water, boulders, bridges and spray.
// Course, width and water level are measured. Assumed: depth, boulders, foam. The speed follows from slope and depth
// (Manning's formula, roughness 0.06), about 0.6 m/s on level stretches and up to 2.5 m/s in the rapids.
//
// waterMaterial() can be used for other stretches: a ribbon with the attributes uv = [metres across from the middle, metres along the
// flow] and flow = [speed in m/s, foam from 0 to 1, depth in metres]; call flowTo(seconds) to move them all.
import * as THREE from './vendor/three.js';
import { ground, coarse } from './terrain.js';
import { patches, patchAt, fine, line, arm, onRiver } from './bed.js';
import { small } from './phone.js';
import { blocks, blockAt, change, level, height, today } from './relief.js';
import { teufelsbruecke } from './teufelsbruecke.js';
import { friedensbruecke } from './friedensbruecke.js';
import { rocky } from './rock.js';
import { mergeVertices, mergeGeometries } from './vendor/BufferGeometryUtils.js';

const rng = s => () => (s = s * 16807 % 2147483647) / 2147483647, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), soft = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const { n: N, step: STEP } = line;
const MAIN = { from: 0, n: N }, at = (a, s, c = MAIN) => { const u = c.from + clamp(s / STEP, 0, c.n - 1.001), i = Math.floor(u); return a[i] + (a[i + 1] - a[i]) * (u - i); };
// A point of the river, s metres below the beginning. c: the river itself, or the side arm
export const riverAt = (s, c = MAIN) => ({ x: at(line.x, s, c), z: at(line.z, s, c), y: at(line.y, s, c), w: at(line.w, s, c), d: at(line.d, s, c) });
export const LENGTH = (N - 1) * STEP;
// The measured stretch. Before and after it the water rises to the coarser land of the wider town (see river-bake/bake.py), without foam or spray
export const FROM = 140, TO = LENGTH - 104;
const slope = (s, r, c) => Math.max(0, at(line.y, s - r, c) - at(line.y, s + r, c)) / (2 * r);

/* ---------- water ---------- */
const clockU = { value: 0 }, skyU = { value: new THREE.Color(0xcfe0e6) };
export const flowTo = t => { clockU.value = t % 3600; };
// Ripples and foam in one small picture that repeats: red and green = slope of the ripples, blue = foam
let picture = null;
function ripples() {
  if (picture) return picture; const n = 128, h = new Float32Array(n * n), f = new Float32Array(n * n), rn = rng(77);
  const waves = Array.from({ length: 46 }, (_, i) => { const a = Math.round((rn() - .5) * 2 * (3 + i / 3)), b = Math.round((rn() - .5) * 2 * (3 + i / 3)); return [a, b, rn() * 6.283, 1 / (1.5 + Math.hypot(a, b))]; });
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let v = 0, u = 0; for (const [a, b, p, k] of waves) { const c = Math.sin((a * i + b * j) / n * 6.2832 + p); v += c * k; u += Math.abs(Math.sin((b * i - a * j) / n * 6.2832 + p * 2)) * k; } h[j * n + i] = v; f[j * n + i] = u; }
  const lo = Math.min(...f), hi = Math.max(...f), d = new Uint8Array(n * n * 4); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const p = j * n + i, gx = h[j * n + (i + 1) % n] - h[j * n + (i + n - 1) % n], gz = h[(j + 1) % n * n + i] - h[(j + n - 1) % n * n + i]; d.set([128 + clamp(gx * 130, -127, 127), 128 + clamp(gz * 130, -127, 127), 255 * (f[p] - lo) / (hi - lo), 255], p * 4); }
  picture = new THREE.DataTexture(d, n, n); picture.wrapS = picture.wrapT = THREE.RepeatWrapping; picture.magFilter = THREE.LinearFilter; picture.minFilter = THREE.LinearMipmapLinearFilter; picture.generateMipmaps = true; picture.anisotropy = 8; picture.needsUpdate = true; return picture;
}
let shared = null;
export function waterMaterial() {
  if (shared) return shared; const m = shared = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .2, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { clock: clockU, sky: skyU, ripple: { value: ripples() } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 flow; varying vec3 vFlow; varying vec2 vRun;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFlow = flow; vRun = uv;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform float clock; uniform vec3 sky; uniform sampler2D ripple; varying vec3 vFlow; varying vec2 vRun; float white;
      // The picture drifts with the current. Two copies take turns, so that fast and slow stretches do not tear it apart.
      vec3 drift(float t, float o) { float v = vFlow.x * t; return .6 * texture2D(ripple, vec2(vRun.x / 9. + o, (vRun.y - v) / 17. + o)).rgb + .4 * texture2D(ripple, vec2(vRun.x / 3.1 + o * 2., (vRun.y - v * 1.25) / 5.3)).rgb; }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      float a = fract(clock / 5.), b = fract(clock / 5. + .5); vec3 tex = mix(drift(a * 5., .13), drift(b * 5., .61), abs(2. * a - 1.));
      float edge = smoothstep(.0, .12, vFlow.z), far = smoothstep(180., 850., length(vViewPosition)); white = smoothstep(1. - .72 * vFlow.y, 1.3 - .72 * vFlow.y, tex.b + .2 * vFlow.y) * step(.02, vFlow.y);
      vec3 body = mix(vec3(.16, .15, .075), vec3(.035, .075, .06), smoothstep(.1, .9, vFlow.z)); body = mix(body, vec3(.12, .33, .45), far * .9);
      diffuseColor.rgb = mix(body, vec3(.8, .87, .87) * (.62 + .5 * tex.b), white * .9); diffuseColor.a = edge * mix(mix(.62, .93, smoothstep(.1, .8, vFlow.z)), .97, max(white, far));`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(.16, .9, white);')
      .replace('#include <normal_fragment_maps>', 'vec2 g = (tex.rg - .502) * (.7 + 1.3 * vFlow.y) * (1. - .8 * far); normal = normalize((viewMatrix * vec4(normalize(vec3(-g.x, 1., -g.y)), 0.)).xyz);')
      .replace('#include <opaque_fragment>', 'vec3 eye = normalize(vViewPosition); float glance = pow(1. - clamp(dot(eye, normal), 0., 1.), 4.), high = inverseTransformDirection(reflect(-eye, normal), viewMatrix).y; outgoingLight = mix(outgoingLight, mix(vec3(.05, .06, .035), sky, max(far, smoothstep(.12, .85, high))), (.04 + .62 * glance) * (1. - white)); // what is mirrored: banks low down, sky above\n#include <opaque_fragment>');
  };
  return m;
}
const tint = (_, scene) => { if (scene.background?.isColor) skyU.value.copy(scene.background); };

// White water where the river drops fast, most of all at the weirs and in the Bodekessel
const foam = s => s < FROM || s > TO ? 0 : clamp(soft(.006, .055, slope(s, 9)) * .8 + soft(.06, .2, slope(s - 3, 5)) * .6);
function water(c = MAIN) {
  const S = []; for (let s = 0; s <= (c.n - 1) * STEP; s += c !== MAIN ? 2 : slope(s, 6) > .02 ? 1.5 : 4) S.push(s);
  const across = [-1, -.8, -.5, -.2, .2, .5, .8, 1], K = across.length, g = new THREE.Group();
  for (let q = 0; q < S.length - 1; q += 110) { // pieces, so that only what is in view is drawn
    const part = S.slice(q, q + 111), pos = [], uv = [], flow = [], idx = [];
    part.forEach((s, i) => { const p = riverAt(s, c), a = riverAt(s - 3, c), b = riverAt(s + 3, c), l = Math.hypot(b.x - a.x, b.z - a.z) || 1, nx = -(b.z - a.z) / l, nz = (b.x - a.x) / l, f = c === MAIN ? foam(s) : soft(.012, .06, slope(s, 5, c)) * .5, W = p.w + 1, fade = c === MAIN ? 1 : clamp(Math.min(s, (c.n - 1) * STEP - s) / 12); // the side arm melts into the river at both ends
      const v = clamp(Math.pow(p.d * .7, 2 / 3) * Math.sqrt(slope(s, 14, c) + .0008) / .06, .35, 2.6);
      across.forEach((c, k) => { const o = c * W, dep = fade * Math.max(0, p.d * Math.pow(Math.max(0, 1 - (o / (p.w + .6)) ** 2), .7)); pos.push(p.x + nx * o, p.y, p.z + nz * o); uv.push(o, s); flow.push(v * (.55 + .45 * (1 - c * c)), f, dep); if (i && k) { const e = i * K + k; idx.push(e - K - 1, e - K, e - 1, e - 1, e - K, e); } }); });
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setAttribute('flow', new THREE.Float32BufferAttribute(flow, 3)); geo.setIndex(idx);
    const o = new THREE.Mesh(geo, waterMaterial()); o.renderOrder = 1; o.receiveShadow = true; o.onBeforeRender = tint; g.add(o);
  }
  return g;
}

// Details that are only drawn while the camera is within reach metres
function nearby(o, x, y, z, reach) { const l = new THREE.LOD(); l.position.set(x, y, z); o.position.set(-x, -y, -z); l.addLevel(o, 0); l.addLevel(new THREE.Object3D(), reach); return l; }

/* ---------- bed and banks ---------- */
const hash = (i, j) => { let h = Math.imul(i, 374761393) + Math.imul(j, 668265263); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
// Replaces the cells of the terrain along the river by the finer ones. They share the terrain's material and picture. A second, see-through
// skin adds gravel at the water and bare granite where it is steep.
function* bed(land) { // in steps, see world.js. The coarse cells go last, so that no hole shows meanwhile
  const g = new THREE.Group(), all = [], skin = rocky(new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
  const then = new THREE.Group(), now = new THREE.Group(); g.add(then, now); // the level works yard and the real one, see relief.js
  // One piece: list of squares of k by k steps of e metres from X0, Z0. y: height of a point, h: of the land around it
  const piece = (to, l, mesh, e, X0, Z0, k, list, y0, h) => {
    const span = l.x1 - l.x0, pos = [], nor = [], uv = [], col = [], idx = [], over = [], id = new Map(), point = (i, j) => { const key = j * 8192 + i; let v = id.get(key); if (v !== undefined) return v; v = pos.length / 3; id.set(key, v); let x = X0 + i * e, z = Z0 + j * e, y = y0(x, z, i, j); const o = onRiver(x, z), d = o ? o.d : 99, a = (h(x + e, z) - h(x - e, z)) / (2 * e), b = (h(x, z + e) - h(x, z - e)) / (2 * e), q = 1 / Math.hypot(a, b, 1);
      if (Math.abs(d - 1) < e * .5 && Math.abs(x) < 3199) { const dx = (onRiver(x + .5, z)?.d ?? d) - d, dz = (onRiver(x, z + .5)?.d ?? d) - d, m = Math.hypot(dx, dz) || 1; x += dx / m * (1 - d); z += dz / m * (1 - d); y = line.y[o.i] - .06; } // points next to the shore move onto it, which gives a smooth edge
      pos.push(x, y, z); nor.push(-a * q, q, -b * q); uv.push((x - l.x0) / span, (z - l.z0) / span);
      const r = hash(i, j), r2 = hash(i >> 2, j >> 2), wet = 1 - soft(.8, Math.max(3.6, e * 1.9), d + r2 * .8), cliff = soft(.75, 1.5, Math.hypot(a, b) + (r2 - .5) * .3) * (1 - soft(9, 18, d)) * (1 - .6 * soft(-660, -560, x)) * (1 - soft(500, 560, x)), s = .2 + .04 * r + .06 * r2;
      const m = cliff / (cliff + wet || 1), t = d < 0 ? .7 : 1; col.push(s * (1.25 * t * (1 - m) + m), s * (1.14 * t * (1 - m) + .97 * m), s * (.9 * t * (1 - m) + .9 * m), Math.max(cliff, wet) * .95); return v; };
    for (const [a, b] of list) for (let j = b * k; j < (b + 1) * k; j++) for (let i = a * k; i < (a + 1) * k; i++) { const q = [point(i, j), point(i, j + 1), point(i + 1, j), point(i + 1, j + 1)]; idx.push(q[0], q[1], q[2], q[2], q[1], q[3]); if (q.some(v => col[v * 4 + 3] > .02)) over.push(q[0], q[1], q[2], q[2], q[1], q[3]); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); const o = new THREE.Mesh(geo, mesh.material); o.receiveShadow = true; to.add(o); if (to !== now) all.push([geo.attributes.position, geo.attributes.position.array.slice()]);
    if (over.length) { const top = new THREE.BufferGeometry(); for (const n of ['position', 'normal']) top.setAttribute(n, geo.attributes[n]); top.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); top.setIndex(over); const s = new THREE.Mesh(top, skin); s.receiveShadow = true; const c = Math.floor(pos.length / 6) * 3; to.add(nearby(s, pos[c], pos[c + 1], pos[c + 2], 900)); }
    return geo;
  };
  const group = (m, key, v) => (m.get(key) || m.set(key, []).get(key)).push(v);
  for (const p of patches) {
    const { l, mesh } = land.levels.find(o => o.l.name === p.level), k = l.s / p.step, size = l.s === 8 ? 24 : 12, chunks = new Map(), X0 = l.x0 + p.a * l.s, Z0 = l.z0 + p.b * l.s, h = (x, z) => { x = clamp(x, l.x0, l.x1); z = clamp(z, l.z0, l.z1); return coarse(l, x, z) + fine(l, x, z); };
    for (let c = 0; c < p.cells.length; c += 2) { const a = p.cells[c], b = p.cells[c + 1], yard = blockAt(X0 + (a + .5) * l.s, Z0 + (b + .5) * l.s) ? 'yard' : ''; group(chunks, Math.floor(a / size) + ',' + Math.floor(b / size) + yard, [a, b]); }
    for (const [key, list] of chunks) { piece(key.endsWith('yard') ? then : g, l, mesh, p.step, X0, Z0, k, list, (x, z, i, j) => coarse(l, x, z) + p.D[j * p.nx + i], h); yield; }
  }
  const chunks = new Map(), [x0, z0] = [Math.min(...blocks.map(b => b.x)), Math.min(...blocks.map(b => b.z))], fine_ = (x, z) => today(x, z) ?? ground(x, z); for (const b of blocks) { const { l, mesh } = land.levels.findLast(({ l }) => b.x + 10 > l.x0 && b.x + 10 < l.x1 && b.z + 10 > l.z0 && b.z + 10 < l.z1), a = (b.x - x0) / 20, c = (b.z - z0) / 20; group(chunks, [l.name, b.step, Math.floor(a / 9), Math.floor(c / 9)].join(), [a, c, l, mesh]); }
  const yard = []; for (const [key, list] of chunks) { const e = +key.split(',')[1]; yard.push(piece(now, list[0][2], list[0][3], e, x0, z0, 20 / e, list, (x, z) => height(x, z), fine_)); yield; } land.yard = yard;
  for (const { l, mesh } of land.levels) { // the holes
    if (l.s > 20) continue; const I = mesh.geometry.index.array, P = mesh.geometry.attributes.position.array, keep = [], real = [];
    for (let i = 0; i < I.length; i += 3) { const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3; const x = (P[a] + P[b] + P[c]) / 3, z = (P[a + 2] + P[b + 2] + P[c + 2]) / 3; if (patchAt(l, x, z)) continue; keep.push(I[i], I[i + 1], I[i + 2]); if (!blockAt(x, z)) real.push(I[i], I[i + 1], I[i + 2]); }
    mesh.geometry.setIndex(keep); if (real.length === keep.length) continue; const A = mesh.geometry.index; mesh.geometry.setIndex(real); const B = mesh.geometry.index; change(on => mesh.geometry.setIndex(on ? B : A));
  }
  // a short skirt along the outer edge hides hairline gaps to the coarser land
  { const v = [], e = 2; for (const b of blocks) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { if (blockAt(b.x + 10 + dx * 20, b.z + 10 + dz * 20)) continue; for (let t = 0; t < 20; t += e) { const at = t => dx ? [b.x + (dx > 0 ? 20 : 0), b.z + t] : [b.x + t, b.z + (dz > 0 ? 20 : 0)], [x, z] = at(t), [X, Z] = at(t + e), y = height(x, z), Y = height(X, Z); for (const q of [[x, y, z], [X, Y, Z], [x, y - .7, z], [x, y - .7, z], [X, Y, Z], [X, Y - .7, Z]]) v.push(...q); } } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(v.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); now.add(new THREE.Mesh(q, new THREE.MeshStandardMaterial({ color: 0x7f8f5a, roughness: 1, side: THREE.DoubleSide }))); }
  change(on => { now.visible = on; then.visible = !on; });
  land.ramp = low => { for (const [a, was] of all) { for (let i = 0; i < was.length; i += 3) a.array[i + 1] = low(was[i], was[i + 1], was[i + 2]); a.needsUpdate = true; } };
  return g;
}

/* ---------- boulders, bridges, spray ---------- */
// Granite boulders in the steep gorge. Their places are assumed; the laser scan does not show single stones in the water.
function boulders() {
  const g = new THREE.Group(), rn = rng(1784), geo = mergeVertices(new THREE.IcosahedronGeometry(1, small() ? 1 : 2).deleteAttribute('uv').deleteAttribute('normal')), a = geo.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), z = a.getZ(i), r = .86 + .17 * Math.sin(x * 3.1 + 1) * Math.cos(z * 2.7) + .1 * Math.sin(y * 5.3 + x * 4) + (rn() - .5) * .1, flat = v => Math.sign(v) * Math.min(Math.abs(v), .8); a.setXYZ(i, flat(x) * r, flat(y) * r * .72, flat(z) * r); } geo.computeVertexNormals();
  const m = rocky(new THREE.MeshStandardMaterial({ roughness: .95 }), .35), lists = new Map();
  for (let s = 0; s < 5000; s += small() ? 5 : 3) { const f = slope(s, 14), many = .12 + soft(.004, .03, f); if (at(line.x, s) > -640 || rn() > many) continue; for (let k = rn() < f * 18 ? 2 : 1; k; k--) { const p = riverAt(s + rn() * 3), q = riverAt(s + 4), l = Math.hypot(q.x - p.x, q.z - p.z) || 1, side = rn() * 2 - 1, o = Math.sign(side) * Math.pow(Math.abs(side), .55) * (p.w + 1.2), r = .35 + rn() ** 2.2 * Math.min(1.9, p.w * .32), x = p.x - (q.z - p.z) / l * o, z = p.z + (q.x - p.x) / l * o, y = Math.max(ground(x, z), p.y - r * .45) + r * .12; if (y > p.y + .7) continue; const key = Math.floor(s / 450); (lists.get(key) || lists.set(key, []).get(key)).push([x, y, z, r]); } }
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), c = new THREE.Color(); for (const l of lists.values()) { const o = new THREE.InstancedMesh(geo, m, l.length); l.forEach(([x, y, z, r], i) => { M.compose(new THREE.Vector3(x, y, z), Q.setFromEuler(E.set(rn() * .7, rn() * 6.3, rn() * .7)), new THREE.Vector3(r * (.9 + rn() * .5), r, r * (.8 + rn() * .4))); o.setMatrixAt(i, M); const v = .2 + rn() * .12; o.setColorAt(i, c.setRGB(v, v * .97, v * .88)); }); o.castShadow = o.receiveShadow = true; o.computeBoundingSphere(); const q = o.boundingSphere.center; g.add(nearby(o, q.x, q.y, q.z, 800)); }
  return g;
}
// Mapped crossings (OpenStreetMap): end points, width, kind, and the height of the deck at both ends, measured in the surface model of
// 13 August 2024 (tools/heights). Shown from 1912 on, like the streets; that and what is below the deck are assumed, except that the
// Jungfernbrücke is a stone bridge. The Friedensbrücke and the Teufelsbrücke have their own files
const BRIDGES = [[-1299, 795, -1293, 812, 2.6, 'arch', 33.6, 35.2], [-720, 614, -710, 632, 2, 'steel', 15.2, 16.5], [-250, 368, -227, 386, 4.5, 'beam', 6.7, 7.4], [-167, 41, -191, 29, 8, 'beam', 2.7, 2.8], [-124, -144, -92, -130, 2.5, 'beam', .2, 1.7], [108, -398, 186, -502, 3, 'beam', -.2, -.9], [1203, -319, 1235, -365, 2.5, 'beam', -16.1, -16.5], [1563, -283, 1523, -217, 10, 'beam', -16.6, -16.8]];
function bridges() {
  const g = new THREE.Group(), parts = new Map(), stone = new THREE.MeshStandardMaterial({ color: 0x8f8876, roughness: 1 }), steel = new THREE.MeshStandardMaterial({ color: 0x4d5a50, roughness: .7 }), deck = new THREE.MeshStandardMaterial({ color: 0xa39e92, roughness: 1 }), box = (m, w, h, d, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };
  for (const [x0, z0, x1, z1, w, kind, h0, h1] of BRIDGES) {
    let ends = []; const L0 = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / L0, uz = (z1 - z0) / L0; for (let t = -8; t <= L0 + 8; t += .5) { const o = onRiver(x0 + ux * t, z0 + uz * t); if (o && o.d < 1.2) ends.push([t, line.y[o.i]]); } if (!ends.length) continue;
    const a = ends[0][0] - 1.5, b = ends.at(-1)[0] + 1.5, len = b - a, lvl = ends[0][1], o = new THREE.Group(), fall = (h1 - h0) / L0, y = h0 + fall * (a + b) / 2; o.position.set(x0 + ux * (a + b) / 2, y, z0 + uz * (a + b) / 2); o.rotation.set(0, -Math.atan2(uz, ux), Math.atan(fall), 'YXZ');
    if (kind === 'arch') { const s = new THREE.Shape(), h = y - lvl + 1.4, r = len / 2; s.moveTo(-r - 1, .25); s.lineTo(r + 1, .25); s.lineTo(r + 1, -h); s.lineTo(r - .6, -h); s.quadraticCurveTo(r * .72, -.55, 0, -.55); s.quadraticCurveTo(-r * .72, -.55, -r + .6, -h); s.lineTo(-r - 1, -h); const e = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false, curveSegments: 10 }).translate(0, 0, -w / 2), stone); e.castShadow = e.receiveShadow = true; o.add(e, box(stone, len + 2, .8, .3, 0, .65, w / 2 - .15), box(stone, len + 2, .8, .3, 0, .65, -w / 2 + .15)); }
    else { o.add(box(kind === 'steel' ? steel : deck, len + 1, .35, w, 0, .05, 0)); for (const e of [-1, 1]) { o.add(box(stone, 1, y - lvl + 1.6, w + .4, e * len / 2, -(y - lvl + 1.6) / 2, 0), box(steel, len + 1, .07, .07, 0, 1.2, e * (w / 2 - .1)), box(steel, len + 1, .05, .05, 0, .75, e * (w / 2 - .1))); const c = Math.max(3, Math.round(len / 2)); for (let i = 0; i <= c; i++) o.add(box(steel, .07, 1.1, .07, -len / 2 + len * i / c, .7, e * (w / 2 - .1))); } if (len > 24) o.add(box(stone, 1.2, y - lvl + 1.6, w * .8, 0, -(y - lvl + 1.6) / 2, 0)); }
    o.updateMatrixWorld(true); o.traverse(m => { if (m.isMesh) { const q = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry; q.deleteAttribute('uv'); q.applyMatrix4(m.matrixWorld); (parts.get(m.material) || parts.set(m.material, []).get(m.material)).push(q); } });
  }
  for (const [m, l] of parts) { const o = new THREE.Mesh(mergeGeometries(l), m); o.castShadow = o.receiveShadow = true; g.add(o); } return g;
}
// Fine spray over the steepest drops
function spray() {
  const site = []; for (let s = FROM; s < TO; s += 2) if (at(line.y, s - 4) - at(line.y, s + 4) > .85 && !(s - (site.at(-1) ?? -99) < 14)) site.push(s); const n = small() ? 22 : 40, pos = [], seed = [], rn = rng(8);
  for (const s of site) { const p = riverAt(s + 3); for (let i = 0; i < n; i++) { const a = rn() * 6.3, r = Math.sqrt(rn()) * p.w * .9; pos.push(p.x + Math.cos(a) * r, p.y, p.z + Math.sin(a) * r); seed.push(rn()); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('seed', new THREE.Float32BufferAttribute(seed, 1)); const height = { value: 800 };
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { clock: clockU, tall: height, sky: skyU }, vertexShader: 'attribute float seed; uniform float clock, tall; varying float a; void main(){ float t = fract(clock * (.35 + seed * .3) + seed * 7.); vec3 p = position + vec3((seed - .5) * t * 1.6, .1 + 1.3 * t * (1.3 - t) * (.5 + seed), (fract(seed * 9.) - .5) * t * 1.6); vec4 q = modelViewMatrix * vec4(p, 1.); float d = -q.z; a = .34 * sin(t * 3.14) * (1. - smoothstep(90., 220., d)); gl_PointSize = clamp((.5 + seed * .9) * (.6 + t) * tall / d, 0., 90.); gl_Position = projectionMatrix * q; }', fragmentShader: 'uniform vec3 sky; varying float a; void main(){ float r = length(gl_PointCoord - .5) * 2.; if (r > 1. || a < .004) discard; gl_FragColor = vec4(mix(sky, vec3(1.), .5), a * (1. - r) * (1. - r)); \n#include <colorspace_fragment>\n}' });
  const o = new THREE.Points(g, m); o.renderOrder = 2; o.frustumCulled = false; o.onBeforeRender = r => { height.value = r.domElement.height * 1.2; }; return o;
}

export function* river(land) {
  const ground = yield* bed(land), g = new THREE.Group(), w = water(), side = water(arm), mist = spray(), over = new THREE.Group(), past = level(bridges), real = bridges(), peace = friedensbruecke(); over.add(past, real, teufelsbruecke()); change(on => { real.visible = on; past.visible = !on; }); land.g.add(ground, boulders(), over, peace.g); w.add(...side.children); g.add(w, mist);
  // The water is only worth moving where someone can see it, so it is checked in pieces
  const balls = []; for (let s = 0; s < LENGTH; s += 240) { const p = riverAt(s + 120); balls.push(new THREE.Sphere(new THREE.Vector3(p.x, p.y, p.z), 130)); }
  w.userData = { balls, reach: 900, move: flowTo }; let open = true;
  return { g, movers: () => open ? [w] : [], year(y, o) { open = o; mist.visible = o; over.visible = o && y >= 1912; peace.year(o ? y : 0); } };
}
