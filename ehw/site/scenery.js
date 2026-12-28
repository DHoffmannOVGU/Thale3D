// Pieces of scenery for the small 3D pictures (look.js): ground, stones, trunks, grass, dead leaves, water. Used by plants-wild.js and animals-look.js.
import * as THREE from './vendor/three.js';
import { mergeVertices } from './vendor/BufferGeometryUtils.js';
import { rocky } from './rock.js';
import { small } from './phone.js';
import { rng } from './plants-kinds.js';

const { sin, cos, PI, max, min, abs, hypot } = Math, TAU = 2 * PI, V = (x, y, z) => new THREE.Vector3(x, y, z), soft = (a, b, v) => { const t = max(0, min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
export const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .9, ...o });

export const wind = { value: 0 };
// Lit from both sides, with some light shining through; sways more the higher it stands
export const green = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .75, side: THREE.DoubleSide });
green.onBeforeCompile = s => { s.uniforms.uWind = wind; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uWind;').replace('#include <begin_vertex>', `#include <begin_vertex>
  #ifdef USE_INSTANCING
  { float at = instanceMatrix[3].x * 1.7 + instanceMatrix[3].z * 2.3, k = position.y * position.y * .22 + position.y * .012; transformed.x += k * (sin(uWind * 1.6 + at) + .4 * sin(uWind * 3.9 + at * 2.)); transformed.z += k * .7 * sin(uWind * 1.3 + at * 1.4); }
  #endif`); s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * .16;'); };

export const LAND = { rock: [0x45433d, 0x625f56], leaves: [0x4d3b26, 0x6a5232], grass: [0x5f6a36, 0x7b8445], dry: [0x6c6f3c, 0x8a8850] };
// A piece of even ground; h(x, z) is its height above the middle of the place
export function patch(on, r, seed) {
  const n = 90, g = new THREE.PlaneGeometry(2 * r, 2 * r, n, n).rotateX(-PI / 2), a = g.attributes.position, C = [], [c0, c1] = LAND[on].map(c => new THREE.Color(c)), c = new THREE.Color(), rough = on === 'rock' ? .05 : .018;
  const wave = (x, z) => sin(x * 3.1 + seed) * cos(z * 2.7) + .5 * sin(x * 7.3 + z * 5.1) + .25 * sin(x * 17 - z * 13 + seed) + .12 * sin(x * 41 + z * 37), h = (x, z) => { const d = hypot(x, z) / r; return .12 * (1 - soft(.55, 1, d)) - .5 * soft(.8, 1.1, d) + rough * wave(x, z); };
  for (let i = 0; i < a.count; i++) { const x = a.getX(i), z = a.getZ(i); a.setY(i, h(x, z)); c.copy(c0).lerp(c1, max(0, min(1, .5 + .35 * wave(x * 2, z * 2)))); C.push(c.r, c.g, c.b); } g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals();
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }), o = new THREE.Mesh(g, on === 'rock' ? rocky(m, .3) : m); o.receiveShadow = true; return { o, h };
}
export function boulder(r, flat, seed, color = 0x5c5a53, moss = .35) { const g = mergeVertices(new THREE.IcosahedronGeometry(1, 14).deleteAttribute('uv').deleteAttribute('normal')), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const p = V().fromBufferAttribute(a, i), q = seed * 1.7, k = .86 + .15 * sin(p.x * 2.7 + q) * cos(p.z * 3.1 + q) + .08 * sin(p.y * 5 + p.x * 4 + q) + .03 * sin(p.x * 13 + q) * cos(p.z * 11) + .012 * sin(p.x * 31 + p.y * 27) * cos(p.z * 29); a.setXYZ(i, p.x * k * r, min(p.y * k, .7 + .04 * sin(p.x * 5 + q) * cos(p.z * 6)) * r * flat, p.z * k * r * .85); } g.computeVertexNormals(); const o = new THREE.Mesh(g, rocky(new THREE.MeshStandardMaterial({ color, roughness: .95 }), moss)); o.castShadow = o.receiveShadow = true; o.rotation.y = seed; return o; }
// Many of one shape, thrown over the patch: list of [x, y, z, turn, size, lean]
export function many(g, m, list, tint) { const o = new THREE.InstancedMesh(g, m, list.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color(); list.forEach(([x, y, z, t, s, l = 0], i) => { o.setMatrixAt(i, M.compose(V(x, y, z), q.setFromEuler(e.set(l * sin(i), t, l * cos(i * 1.7), 'YXZ')), V(s, s, s))); if (tint) o.setColorAt(i, tint(c, i)); }); o.computeBoundingSphere(); o.receiveShadow = true; return o; }
export function tuft(rn, tall, w = .0016) { const P = [], C = []; for (let i = 0; i < 12; i++) { const a = rn() * TAU, l = tall * (.5 + rn() * .5), lean = .2 + rn() * .6, bx = cos(a) * rn() * .02, bz = sin(a) * rn() * .02, at = t => [bx + cos(a) * lean * l * t * t, l * t * (1 - .25 * t * lean), bz + sin(a) * lean * l * t * t], put = (t, s) => { const p = at(t), k = w * (1 - t) * s; P.push(p[0] - sin(a) * k, p[1], p[2] + cos(a) * k); const v = .6 + .5 * t; C.push(v, v, v); }; for (let k = 0; k < 3; k++) { const t = k / 3, u = (k + 1) / 3; put(t, -1); put(t, 1); put(u, 1); put(t, -1); put(u, 1); put(u, -1); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); return g; }

// A dead leaf, slightly curled
export function leaf() { const s = new THREE.Shape(); s.moveTo(0, -.045); s.bezierCurveTo(.034, -.025, .03, .02, 0, .05); s.bezierCurveTo(-.03, .02, -.034, -.025, 0, -.045); const l = new THREE.ShapeGeometry(s, 8).rotateX(-PI / 2), q = l.attributes.position; for (let i = 0; i < q.count; i++) q.setY(i, .25 * abs(q.getX(i)) + 2.2 * q.getZ(i) ** 2); l.computeVertexNormals(); return l; }

export const behind = (f, a, r) => [sin(f + PI + a) * r, cos(f + PI + a) * r]; // a point on the far side of the camera, which stands at the angle f
// A clump of blades that can be seen from some metres away, unlike the fine ones beside a flower
export const clumps = (h, r, n, tall, w, cs, rn, bare = 0) => [0, 1].map(k => many(tuft(rng(k + 5), tall, w), green, Array.from({ length: n * (small() ? .5 : 1) / 2 | 0 }, () => { const a = rn() * TAU, d = bare + (r - bare) * Math.pow(rn(), .7), x = cos(a) * d, z = sin(a) * d; return [x, h(x, z) - .004, z, rn() * TAU, .5 + rn() * .7, .1]; }), (c, i) => c.set(cs[i % cs.length]).multiplyScalar(.75 + .4 * abs(sin(i * 7.7)))));
export const litter = (h, r, n, s, rn) => many(leaf(), mat(0xffffff, { side: THREE.DoubleSide, roughness: .85 }), Array.from({ length: n * (small() ? .5 : 1) | 0 }, () => { const a = rn() * TAU, d = r * Math.pow(rn(), .7), x = cos(a) * d, z = sin(a) * d; return [x, h(x, z) + .003, z, rn() * TAU, s * (.5 + rn() * .6), .3]; }), (c, i) => c.set([0x8a5a2c, 0x6e4524, 0x9a7040, 0x59391f, 0x7d6a34][i % 5]).multiplyScalar(.75 + .45 * abs(sin(i * 7.7))));
export function trunk(r, h, seed) { const g = new THREE.CylinderGeometry(r * .8, r, h, 22, 24, true).translate(0, h / 2, 0), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), z = a.getZ(i), q = Math.atan2(z, x), k = 1 + .9 * Math.exp(-y / (r * 1.3)) * (.6 + .4 * cos(q * 4 + seed)) + .04 * sin(q * 7 + y * 2 / r + seed) + .03 * sin(q * 13 - y); a.setXYZ(i, x * k + .04 * h * sin(y / h * 2 + seed), y, z * k); } g.computeVertexNormals(); const o = new THREE.Mesh(g, mat(seed % 3 > 1 ? 0x6d675c : 0x574b3d)); o.castShadow = o.receiveShadow = true; return o; }
// Water with small waves that catch the light of the sky
export function water(r, y, seen, sky) {
  const u = { uT: { value: 0 }, uSky: { value: new THREE.Color(sky) } }, m = mat(0x35544f, { roughness: .12, transparent: true, opacity: seen, depthWrite: false });
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vAt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position.xz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uT; uniform vec3 uSky; varying vec2 vAt;').replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
  { vec2 p = vAt * 9.; float a = cos(p.x * 1.3 + p.y * .7 + uT * 2.1) + .7 * cos(p.x * 2.9 - p.y * 2.2 + uT * 2.9) + .4 * cos(p.x * 5.3 + p.y * 6.1 + uT * 4.), b = cos(p.y * 1.7 - p.x * .5 + uT * 1.7) + .6 * cos(p.y * 3.7 + p.x * 1.9 - uT * 2.6); normal = normalize(normal + (viewMatrix * vec4(a, 0., b, 0.)).xyz * .05); }`).replace('#include <opaque_fragment>', `float edge = pow(1. - max(0., dot(normal, normalize(vViewPosition))), 3.); outgoingLight = mix(outgoingLight, uSky, .75 * edge); diffuseColor.a = mix(diffuseColor.a, 1., edge);\n#include <opaque_fragment>`); };
  const o = new THREE.Mesh(new THREE.CircleGeometry(r, 48).rotateX(-PI / 2), m); o.position.y = y; o.renderOrder = 3; o.userData.flow = t => { u.uT.value = t; }; return o;
}
export const stones = (g, list, h) => list.forEach(([x, z, r, flat, dig = .3], i) => { const o = boulder(r, flat, i * 2.3 + 1); o.position.set(x, h(x, z) - r * flat * dig, z); g.add(o); });
