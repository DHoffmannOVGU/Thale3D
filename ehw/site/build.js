// Geometry helpers: halls, roofs, chimneys, landscape.
import * as THREE from './vendor/three.js';
import { mergeGeometries } from './vendor/BufferGeometryUtils.js';
import { bytes } from './unpack.js';
import { ROOFS } from './town-roofs.js';

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .88, metalness: 0, ...o });
export const M = {
  brick: std(0x76533f), brick2: std(0xa4664c), plaster: std(0xe2d8c3), timber: std(0x8a6544), concrete: std(0xb7b6ae),
  roof: std(0x484d52), tile: std(0x77473a), trim: std(0xd9cdb8), floor: std(0x8f8d85), glass: std(0x2b4357, { roughness: .35, emissive: 0xffb45a, emissiveIntensity: 0 }),
  pane: std(0x3a4a57, { roughness: .4, side: THREE.DoubleSide }),
  steel: std(0x77838c, { metalness: .45, roughness: .5 }), dark: std(0x32383d, { metalness: .3, roughness: .6 }), bright: std(0xc9d0d4, { metalness: .6, roughness: .3 }),
  green: std(0x2d6350), red: std(0xb3261e), blue: std(0x173f8a, { roughness: .3 }), white: std(0xf6f5f0, { roughness: .3 }), yellow: std(0xe9b21a), wood: std(0x9a7448), sand: std(0x6d6a66),
  hot: new THREE.MeshStandardMaterial({ color: 0xff7a2a, emissive: 0xff4a08, emissiveIntensity: 1.5 }),
  arc: new THREE.MeshBasicMaterial({ color: 0xdff2ff }),
  certA: std(0x1c56b8), certB: std(0xf0b429), certC: std(0xd9d9d4), certD: std(0xe07a2f), certE: std(0x2f9e8f)
};
for (const k of ['brick','brick2','plaster','timber','concrete','roof','tile']) M[k].side = THREE.DoubleSide;

export const box = (w, h, d, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };
export const cyl = (r, h, m, x = 0, y = 0, z = 0, axis = 'y', r2 = r, seg = 24) => {
  const o = new THREE.Mesh(new THREE.CylinderGeometry(r2, r, h, seg), m); o.position.set(x, y, z);
  if (axis === 'x') o.rotation.z = Math.PI / 2; if (axis === 'z') o.rotation.x = Math.PI / 2;
  o.castShadow = o.receiveShadow = true; return o; };

// A prism from a 2D profile in (depth, height), extruded along the given length and centred.
function prism(pts, len, m) {
  const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1])));
  const g = new THREE.ExtrudeGeometry(s, { depth: len, bevelEnabled: false }); g.translate(0, 0, -len / 2); g.rotateY(Math.PI / 2);
  const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o;
}
// Wall panel in its own plane, facing +z, with window bays merged into one mesh.
function wall(len, h, mat, floors = 1) {
  const g = new THREE.Group(); g.add(box(len, h, .5, mat, 0, h / 2, 0));
  const n = Math.max(1, Math.round(len / 6)), step = len / n, fh = h / floors, geos = [], trims = [];
  for (let f = 0; f < floors; f++) for (let i = 0; i < n; i++) {
    const w = Math.min(2.6, step * .5), wh = fh * .5, x = -len / 2 + step * (i + .5), y = fh * f + fh * .55;
    const a = new THREE.BoxGeometry(w, wh, .7); a.translate(x, y, 0); geos.push(a);
    const b = new THREE.BoxGeometry(w + .5, .28, .22); b.translate(x, y - wh / 2 - .14, .3); trims.push(b);
  }
  if (len > 14) for (let i = 0; i <= n; i++) { const p = new THREE.BoxGeometry(.7, h, .3); p.translate(-len / 2 + step * i * .998 + .03, h / 2, .32); trims.push(p); }
  const gl = new THREE.Mesh(mergeGeometries(geos), M.glass), tr = new THREE.Mesh(mergeGeometries(trims), mat === M.plaster || mat === M.concrete ? M.trim : mat);
  tr.castShadow = true; g.add(gl, tr); return g;
}
function gable(w, d, rise, mat, over = .6) { return prism([[-d / 2 - over, 0], [0, rise], [d / 2 + over, 0]], w + over, mat); }
function hip(w, d, rise, m = M.tile) {
  const a = w / 2 + .5, b = d / 2 + .5, r = Math.max(.2, a - b), v = [[-a,0,b],[a,0,b],[a,0,-b],[-a,0,-b],[-r,rise,0],[r,rise,0]];
  const f = [0,1,5, 0,5,4, 1,2,5, 2,3,4, 2,4,5, 3,0,4], p = []; f.forEach(i => p.push(...v[i]));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals();
  const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o;
}
function roof(kind, w, d, h) {
  const g = new THREE.Group(); g.position.y = h;
  const bays = +(/\d/.exec(kind) || [1])[0];
  if (kind === 'flat') { g.add(box(w + .4, 1, d + .4, M.roof, 0, .5, 0)); for (let x = -w / 2 + 8; x < w / 2 - 4; x += 12) g.add(box(5, .8, d * .55, M.glass, x, 1.3, 0)); }
  else if (kind === 'hip') g.add(hip(w, d, d * .32));
  else if (kind === 'slate') g.add(hip(w, d, d * .34, M.roof));
  else if (kind === 'gableZ') { const r = gable(d, w, w * .5, M.tile); r.rotation.y = Math.PI / 2; g.add(r); }
  else if (kind === 'saw') {
    const n = Math.round(w / 10), s = w / n;
    for (let i = 0; i < n; i++) {
      const x = -w / 2 + s * i, r = prism([[-s / 2, 0], [-s / 2, 4], [s / 2, 0]], d, M.roof); r.rotation.y = -Math.PI / 2; r.position.x = x + s / 2; g.add(r);
      g.add(box(.15, 2.6, d - 2, M.glass, x + s * .5 + (s / 2) + .02, 1.9, 0));
    }
  } else {
    const bd = d / bays;
    for (let i = 0; i < bays; i++) {
      const z = -d / 2 + bd * (i + .5), rise = Math.min(6, bd * .24), r = gable(w, bd, rise, kind === 'gable' && w < 45 ? M.tile : M.roof, bays > 1 ? 0 : .6); r.position.z = z; g.add(r);
      if (kind === 'mon' || bays > 1) {
        const mw = Math.min(6, bd * .24), L = w * .82, y = rise * .72;
        g.add(box(L, 2.4, mw, M.glass, 0, y + 1.2, z)); const c = gable(L, mw, 1.1, M.roof, .5); c.position.set(0, y + 2.4, z); g.add(c);
      }
    }
  }
  return g;
}
// Chimneys: pale brick with a dark mouth as in 1930; the arc furnaces of 1984 got a slim steel one
const shaft = std(0xb39f8a), sheetSteel = std(0x9fb4bf, { metalness: .3, roughness: .5 });
export function chimney(x, z, h, from = 0) {
  if (from >= 1984) { const g = new THREE.Group(); g.position.set(x, 0, z); g.add(cyl(1.5, h, sheetSteel, 0, h / 2, 0, 'y', 1.3, 18), cyl(2, 6, sheetSteel, 0, h - 6, 0), cyl(2.6, 5, M.concrete, 0, 2.5, 0)); return g; }
  const g = new THREE.Group(), r = h * .032 + .7; g.position.set(x, 0, z);
  g.add(box(r * 3, 4, r * 3, M.brick, 0, 2, 0), cyl(r, h - 4, shaft, 0, 4 + (h - 4) / 2, 0, 'y', r * .62, 18), cyl(r * .66, h * .06, M.dark, 0, h * .97, 0, 'y', r * .64, 18), cyl(r * .78, 1.2, M.dark, 0, h - .6, 0, 'y', r * .78, 18));
  return g;
}
// Engine no. 7 and its mill share one frame, fixed by the outline of the engine house.
export const F7 = { x: -64.75, z: -138.66, r: -102.5 * Math.PI / 180 };
export function frame(g, b) {
  if (b.f) { const c = Math.cos(F7.r), s = Math.sin(F7.r), x = -b.p[0], z = b.p[1]; g.position.set(F7.x + x * c + z * s, 0, F7.z - x * s + z * c); g.rotation.y = F7.r; g.scale.x = -1; }
  else { g.position.set(b.p[0], 0, b.p[1]); g.rotation.y = (b.rot || 0) * Math.PI / 180; }
}
export function hall(b) {
  const [w, d, h] = b.wdh, mat = M[b.wall], g = new THREE.Group(), f = b.floors || 1;
  frame(g, b);
  const shell = new THREE.Group(), cut = new THREE.Group(), back = new THREE.Group(); shell.add(back, cut); g.add(shell);
  const fl = box(w, .3, d, M.floor, 0, .12, 0); fl.castShadow = false; back.add(fl);
  const F = wall(w, h, mat, f), K = wall(w, h, mat, f), R = wall(d, h, mat, f), L = wall(d, h, mat, f);
  F.position.z = d / 2 - .25; K.position.z = -d / 2 + .25; K.rotation.y = Math.PI; R.position.x = w / 2 - .25; R.rotation.y = Math.PI / 2; L.position.x = -w / 2 + .25; L.rotation.y = -Math.PI / 2;
  cut.add(F, R, roof(b.roof, w, d, h)); back.add(K, L);
  if (b.tower) { cut.add(box(3.4, 11 * b.tower, 3.4, mat, 0, 5.5 * b.tower, d / 2 - 1)); const s = cyl(2.7, 5 * b.tower, M.roof, 0, 13.4 * b.tower, d / 2 - 1, 'y', .05, 4); s.rotation.y = Math.PI / 4; cut.add(s); }
  if (b.wheel) { const wh = new THREE.Group(); for (let i = 0; i < 12; i++) { const p = box(.2, 1.1, 1.8, M.wood); p.position.set(Math.cos(i * Math.PI / 6) * 2.4, Math.sin(i * Math.PI / 6) * 2.4, 0); p.rotation.z = i * Math.PI / 6 + Math.PI / 2; wh.add(p); } const rim = new THREE.Mesh(new THREE.TorusGeometry(2.3, .15, 6, 24), M.wood); wh.add(rim); wh.position.set(2, 2.2, d / 2 + 1.4); shell.add(wh); g.userData.wheel = wh; }
  const stacks = new THREE.Group(); (b.st || []).forEach(s => { const c = chimney(...s); c.userData.s = s; stacks.add(c); });
  g.userData = { ...g.userData, b, shell, cut, back: K, stacks }; return g;
}
// Enamel mural on the east gable: 28 by 12 plates of 51 cm. Placeholder pattern, not Neubert's design.
export function mural() {
  const g = new THREE.Group(), cols = [0x173f8a, 0xc9362b, 0xeeb62c, 0xf4f1e8, 0x2d7f78, 0x20262c], by = cols.map(() => []);
  for (let i = 0; i < 28; i++) for (let j = 0; j < 12; j++) {
    const v = Math.sin(i * .42 + j * .3) + Math.cos(j * .7 - i * .16), k = Math.min(5, Math.max(0, Math.floor((v + 2) / 4 * 6)));
    const p = new THREE.BoxGeometry(.49, .49, .08); p.translate((i - 13.5) * .51, (j - 5.5) * .51, 0); by[k].push(p); }
  by.forEach((a, k) => a.length && g.add(new THREE.Mesh(mergeGeometries(a), std(cols[k], { roughness: .25 })))); return g;
}
export function loco() {
  const g = new THREE.Group();
  g.add(box(7.4, .5, 2.2, M.red, 0, 1.2, 0), cyl(1.15, 5, M.green, -.9, 2.6, 0, 'x'), box(1.9, 2.4, 2.4, M.green, 2.6, 2.6, 0), box(2.3, .2, 2.7, M.dark, 2.6, 3.9, 0), cyl(.35, .7, M.dark, -1, 4, 0));
  for (const x of [-2.4, -.4, 1.6]) for (const z of [-.9, .9]) g.add(cyl(.55, .2, M.red, x, .75, z, 'z'));
  for (const z of [-.72, .72]) g.add(box(11, .15, .1, M.dark, 0, .15, z)); return g;
}
const sleeper = new THREE.BoxGeometry(.26, .12, 2.5), SLEEPER = std(0x5f5148), ONE = new THREE.Vector3(1, 1, 1); M.rail = std(0x6d5a50, { metalness: .3, roughness: .55 });
export function track(pts, ground = () => 0) {
  const g = new THREE.Group(), curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], 0, p[1])), false, 'catmullrom', .15), L = curve.getLength(), n = Math.round(L / 4), rail = [], c = Math.round(L / .72), S = new THREE.InstancedMesh(sleeper, SLEEPER, c);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0);
  for (let i = 0; i < n; i++) {
    const a = curve.getPointAt(i / n), b = curve.getPointAt((i + 1) / n), dir = b.clone().sub(a), len = dir.length(); q.setFromUnitVectors(X, dir.normalize()); const c = a.clone().add(b).multiplyScalar(.5);
    const place = (geo, y) => { m.compose(new THREE.Vector3(c.x, y + ground(c.x, c.z), c.z), q, new THREE.Vector3(1, 1, 1)); geo.applyMatrix4(m); return geo; };
    for (const z of [-.72, .72]) { const r = new THREE.BoxGeometry(len + .1, .16, .12); r.translate(0, 0, z); rail.push(place(r, .36)); }
  }
  for (let i = 0; i < c; i++) { const u = (i + .5) / c, p = curve.getPointAt(u); q.setFromUnitVectors(X, curve.getTangentAt(u)); S.setMatrixAt(i, m.compose(p.setY(.24 + ground(p.x, p.z)), q, ONE)); }
  const r = new THREE.Mesh(mergeGeometries(rail), M.rail); S.receiveShadow = true; g.add(S, r); return g;
}
export function ribbon(pts, w, m, y) {
  const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], y, p[1]))), n = 90, pos = [], idx = [];
  for (let i = 0; i <= n; i++) { const p = curve.getPoint(i / n), t = curve.getTangent(i / n); pos.push(p.x - t.z * w / 2, y, p.z + t.x * w / 2, p.x + t.z * w / 2, y, p.z - t.x * w / 2); if (i < n) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const o = new THREE.Mesh(g, m); m.side = THREE.DoubleSide; o.receiveShadow = true; return o;
}
export function rng(seed) { return () => (seed = (seed * 16807) % 2147483647) / 2147483647; }

// Town houses from their outlines. Four-cornered ones get a gable roof along the longer side, others a hipped roof
// drawn in towards the middle, and large ones a flat roof. Roof and wall colours vary; windows are regular.
// Surveyed roof faces of a house, by the first two corners of its outline: points in metres from the middle of the outline and the ground
const faces = new Map(); { const a = new Int16Array(await bytes(ROOFS)); for (let i = 0; i < a.length;) { const key = a.slice(i, i + 4).join(), F = []; let n = a[i + 4]; i += 5; while (n--) { const p = []; let m = a[i++]; while (m--) { p.push([a[i] / 10, a[i + 2] / 10, a[i + 1] / 10]); i += 3; } F.push(p); } faces.set(key, F); } }
// Draws such a house: roof faces, and a wall under every edge that no second face shares or runs along
function surveyed(F, cx, cz, flat, tri, wall, wc, w, roof, rc, r, win) {
  const id = (p, q) => { const a = p.join(), b = q.join(); return a < b ? a + ';' + b : b + ';' + a; }, edges = new Map(), at = (p, y = p[1]) => [cx + p[0], y, cz + p[2]], along = (p, x, y, z) => { // does another face run through this point
    for (const q of F) if (q !== p) for (let i = 0; i < q.length; i++) { const c = q[i], e = q[(i + 1) % q.length], X = e[0] - c[0], Y = e[1] - c[1], Z = e[2] - c[2], u = Math.max(0, Math.min(1, ((x - c[0]) * X + (y - c[1]) * Y + (z - c[2]) * Z) / (X * X + Y * Y + Z * Z || 1))); if ((x - c[0] - X * u) ** 2 + (y - c[1] - Y * u) ** 2 + (z - c[2] - Z * u) ** 2 < .09) return true; } return false; },
    joined = (p, a, b) => [.1, .5, .9].every(t => along(p, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t)); F.forEach(p => p.forEach((q, i) => { const k = id(q, p[(i + 1) % p.length]); edges.set(k, (edges.get(k) || 0) + 1); }));
  for (const face of F) {
    let A = 0, p = face; p.forEach((a, i) => { const b = p[(i + 1) % p.length]; A += a[0] * b[2] - b[0] * a[2]; }); if (A < 0) p = [...p].reverse(); const ys = p.map(q => q[1]), low = Math.min(...ys), level = Math.max(...ys) - low < .5;
    for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(p.map(q => new THREE.Vector2(q[0], q[2])), [])) { const n = (p[j][0] - p[i][0]) * (p[k][2] - p[i][2]) - (p[j][2] - p[i][2]) * (p[k][0] - p[i][0]); tri(roof, rc, level ? flat : r, at(p[i]), at(p[n > 0 ? k : j]), at(p[n > 0 ? j : k])); }
    p.forEach((a, i) => { const b = p[(i + 1) % p.length]; if (edges.get(id(a, b)) > 1 || joined(face, a, b)) return; tri(wall, wc, w, at(a, 0), at(a), at(b, 0)); tri(wall, wc, w, at(b, 0), at(a), at(b));
      const L = Math.hypot(b[0] - a[0], b[2] - a[2]), h = Math.min(a[1], b[1]); if (L < 4 || h < 2.4 || !win) return; const dx = (b[0] - a[0]) / L, dz = (b[2] - a[2]) / L, m = Math.floor(L / 3.2), fl = Math.max(1, Math.round(h / 3)); for (let f = 0; f < fl; f++) for (let j = 0; j < m; j++) { const s = L * (j + .5) / m, y = h / fl * (f + .32), t = h / fl * .46, u = e => [cx + a[0] + dx * (s + e) + dz * .06, cz + a[2] + dz * (s + e) - dx * .06], [x0, z0] = u(-.5), [x1, z1] = u(.5); win.push(x0, y, z0, x0, y + t, z0, x1, y, z1, x1, y, z1, x0, y + t, z0, x1, y + t, z1); } });
  }
}
// Heights and roofs come from the survey where it knows the house; the others get assumed ones
export function town(list, mw, mr, base) {
  const wall = [], roof = [], wc = [], rc = [], win = [], tone = new THREE.Color(), W = [0xf0e6d2, 0xe3d3b4, 0xd9cdbb, 0xcfb994, 0xe8dcd0, 0xb98a6c], R = [0xa8543f, 0x96493a, 0xb36449, 0x7d4a40, 0x565e66, 0xa05a45];
  const tri = (a, c, col, ...v) => { v.forEach(p => { a.push(...p); c.push(col.r, col.g, col.b); }); };
  list.forEach((P, k) => {
    const from = [wall.length, roof.length, win.length]; let A = 0, cx = 0, cz = 0; P.forEach((p, i) => { const q = P[(i + 1) % P.length]; A += p[0] * q[1] - q[0] * p[1]; cx += p[0] / P.length; cz += p[1] / P.length; });
    const pts = A > 0 ? P : [...P].reverse(), n = pts.length, a = Math.abs(A) / 2, big = a > 420, small = a < 50, h = big ? 9 : small ? 2.8 : 5.6 + k * 7 % 3, seed = Math.abs(Math.round(cx * 13 + cz * 7)), w = tone.setHex(big ? 0xddd4c3 : W[seed % 6]).clone(), r = tone.setHex(big ? 0x7f8386 : R[seed % 11 % 6]).clone();
    const len = pts.map((p, i) => Math.hypot(pts[(i + 1) % n][0] - p[0], pts[(i + 1) % n][1] - p[1])), at = (i, y) => [pts[i % n][0], y, pts[i % n][1]];
    const F = faces.get([...P[0], ...P[1]].join()); if (F) surveyed(F, cx, cz, tone.setHex(0x8d8b86).clone(), tri, wall, wc, w, roof, rc, big ? tone.setHex(0x8c5a48).clone() : r, small ? null : win);
    else {
    pts.forEach((p, i) => { tri(wall, wc, w, at(i, 0), at(i, h), at(i + 1, 0)); tri(wall, wc, w, at(i + 1, 0), at(i, h), at(i + 1, h));
      if (small || len[i] < 4) return; const q = pts[(i + 1) % n], dx = (q[0] - p[0]) / len[i], dz = (q[1] - p[1]) / len[i], m = Math.floor(len[i] / 3.2), fl = big ? 3 : 2; for (let f = 0; f < fl; f++) for (let j = 0; j < m; j++) { const s = len[i] * (j + .5) / m, y = h / fl * (f + .32), t = h / fl * .46, u = b => [p[0] + dx * (s + b) + dz * .06, p[1] + dz * (s + b) - dx * .06], [x0, z0] = u(-.5), [x1, z1] = u(.5); win.push(x0, y, z0, x0, y + t, z0, x1, y, z1, x1, y, z1, x0, y + t, z0, x1, y + t, z1); } });
    if (n === 4 && !big) {
      const s = len[0] + len[2] >= len[1] + len[3] ? 0 : 1, half = (len[s + 1] + len[(s + 3) % 4]) / 4, top = h + half * (small ? .5 : .85), mid = (i, j, y) => [(pts[i % 4][0] + pts[j % 4][0]) / 2, y, (pts[i % 4][1] + pts[j % 4][1]) / 2], g1 = mid(s + 1, s + 2, top), g0 = mid(s + 3, s, top);
      tri(wall, wc, w, at(s + 1, h), g1, at(s + 2, h)); tri(wall, wc, w, at(s + 3, h), g0, at(s, h));
      // eaves and gable ends stand out a little
      const o = .45, L = Math.max(1, Math.hypot(g1[0] - g0[0], g1[2] - g0[2])), ux = (g1[0] - g0[0]) / L, uz = (g1[2] - g0[2]) / L, out = (p, e, side) => { const q = [p[0] + ux * o * e, p[1], p[2] + uz * o * e]; if (side) { q[0] += (p[0] - (side < 0 ? g0 : g1)[0]) / half * o; q[2] += (p[2] - (side < 0 ? g0 : g1)[2]) / half * o; q[1] -= (top - h) / half * o; } return q; }, up = p => [p[0], p[1] + .12, p[2]];
      const a0 = up(out(at(s, h), -1, -1)), a1 = up(out(at(s + 1, h), 1, 1)), b1 = up(out(at(s + 2, h), 1, 1)), b0 = up(out(at(s + 3, h), -1, -1)), r0 = up(out(g0, -1)), r1 = up(out(g1, 1)); tri(roof, rc, r, a0, r0, a1); tri(roof, rc, r, a1, r0, r1); tri(roof, rc, r, b1, r1, b0); tri(roof, rc, r, b0, r1, r0);
    } else {
      const inn = big ? 1 : .42, rise = big ? .15 : 3.4, T = i => { const p = pts[i % n]; return [cx + (p[0] - cx) * inn, h + rise, cz + (p[1] - cz) * inn]; };
      if (!big) pts.forEach((p, i) => { tri(roof, rc, r, at(i, h), T(i), at(i + 1, h)); tri(roof, rc, r, at(i + 1, h), T(i), T(i + 1)); });
      THREE.ShapeUtils.triangulateShape(pts.map(p => new THREE.Vector2(p[0], p[1])), []).forEach(t => { const [p, q, s] = t; tri(roof, rc, r, T(p), T(s), T(q)); });
    }
    }
    const y0 = base ? base(cx, cz) : 0; if (y0) [wall, roof, win].forEach((l, i) => { for (let j = from[i] + 1; j < l.length; j += 3) l[j] += !i && l[j] < .01 ? y0 - 3 : y0; });
  });
  const mk = (p, c, m) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); if (c) g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); const o = new THREE.Mesh(g, m); o.castShadow = !!c; o.receiveShadow = true; return o; };
  for (const m of [mw, mr]) { m.side = THREE.DoubleSide; m.vertexColors = true; m.color.setHex(0xffffff); }
  const g = new THREE.Group(); g.add(mk(wall, wc, mw), mk(roof, rc, mr)); if (win.length) g.add(mk(win, null, M.pane)); return g;
}
export function area(P, m, y) { const o = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(P.map(p => new THREE.Vector2(p[0], -p[1])))), m); o.rotation.x = -Math.PI / 2; o.position.y = y; o.receiveShadow = true; return o; }
