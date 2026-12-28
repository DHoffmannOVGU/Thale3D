// Lines on the land that stay equally wide on the screen, for the hiking trails. They are drawn in front of woods and small bumps (SEEN metres
// closer than they are), but a mountain in front still hides them.
import * as THREE from './vendor/three.js';
import { ground } from './terrain.js';

const SEEN = 70, STEP = 25;
// Unpacks a line of trails-data.js into points at most STEP metres apart, with s = metres from the start
export function course(text) {
  const n = text.split(' ').map(Number), P = []; let x = n[0], z = n[1], s = 0; P.push([x, z, 0]);
  for (let i = 2; i < n.length; i += 2) { const l = Math.hypot(n[i], n[i + 1]), k = Math.max(1, Math.ceil(l / STEP)); for (let j = 1; j <= k; j++) P.push([x + n[i] * j / k, z + n[i + 1] * j / k, s + l * j / k]); x += n[i]; z += n[i + 1]; s += l; }
  return P;
}
const vertex = `attribute vec3 before, after; attribute float side, at, lane; uniform vec2 screen; uniform float wide, till, gap; varying float s;
  vec4 look(vec3 p) { return projectionMatrix * viewMatrix * vec4(p, 1.); }
  void main() {
    vec4 c = look(position), a = look(before), b = look(after); vec2 h = screen * .5, d = b.xy / max(b.w, 1.) * h - a.xy / max(a.w, 1.) * h; d = length(d) > 1e-4 ? normalize(d) : vec2(1., 0.);
    vec4 v = viewMatrix * vec4(position, 1.); float l = length(v.xyz); vec4 f = projectionMatrix * vec4(v.xyz * max(.35, 1. - ${SEEN.toFixed(1)} / l), 1.);
    gl_Position = vec4(c.xy + vec2(-d.y, d.x) * (side * wide + lane * gap) / h * c.w, f.z / f.w * c.w, c.w); s = at;
  }`;
const fragment = 'uniform vec3 color; uniform float alpha, dash, till; varying float s; void main() { if (s > till || dash > 0. && fract(s / dash) > .55) discard; gl_FragColor = vec4(color, alpha); }';
const screen = { value: new THREE.Vector2(1, 1) }; // shared by all lines; in pixels of the page

// lines: courses. Returns a mesh with { wide, color, alpha, dash } to set, and lay(), which puts it onto the land again
export function ribbon(lines, { wide = 3, color = '#fff', alpha = 1, dash = 0, order = 5 } = {}) {
  let n = 0; for (const l of lines) n += l.length; const p = new Float32Array(n * 6), a = new Float32Array(n * 6), b = new Float32Array(n * 6), side = new Float32Array(n * 2), at = new Float32Array(n * 2), lane = new Float32Array(n * 2), idx = []; let k = 0;
  for (const l of lines) l.forEach((q, i) => { for (const s of [1, -1]) { side[k] = s; at[k] = q[2]; k++; } if (i) idx.push(k - 4, k - 2, k - 3, k - 3, k - 2, k - 1); });
  const g = new THREE.BufferGeometry(); for (const [name, v, size] of [['position', p, 3], ['before', a, 3], ['after', b, 3], ['side', side, 1], ['at', at, 1], ['lane', lane, 1]]) g.setAttribute(name, new THREE.BufferAttribute(v, size)); g.setIndex(idx);
  const c = new THREE.Color().setStyle(color, THREE.LinearSRGBColorSpace), m = new THREE.ShaderMaterial({ vertexShader: vertex, fragmentShader: fragment, transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { screen, wide: { value: wide / 2 }, color: { value: c }, alpha: { value: alpha }, dash: { value: dash }, gap: { value: 0 }, till: { value: 1e9 } } });
  const o = new THREE.Mesh(g, m), u = m.uniforms; o.renderOrder = order; o.frustumCulled = false; o.onBeforeRender = r => { r.getSize(screen.value); };
  o.lay = () => { let k = 0; for (const l of lines) { const Y = l.map(q => ground(q[0], q[1]) + 1.5); l.forEach((q, i) => { const e = Math.max(0, i - 1), f = Math.min(l.length - 1, i + 1); for (let s = 0; s < 2; s++, k += 3) { p[k] = q[0]; p[k + 1] = Y[i]; p[k + 2] = q[1]; a[k] = l[e][0]; a[k + 1] = Y[e]; a[k + 2] = l[e][1]; b[k] = l[f][0]; b[k + 1] = Y[f]; b[k + 2] = l[f][1]; } }); } for (const q of ['position', 'before', 'after']) g.attributes[q].needsUpdate = true; return o; };
  o.set = (w, al) => { u.wide.value = w / 2; u.alpha.value = al; o.visible = al > 0; }; o.till = s => { u.till.value = s; };
  o.lanes = (L, gap) => { let k = 0; for (const l of L) for (const v of l) { lane[k++] = v; lane[k++] = v; } g.attributes.lane.needsUpdate = true; u.gap.value = gap; }; // moves each point sideways by its number of lanes, gap pixels wide; one list for each line
  return o.lay();
}
