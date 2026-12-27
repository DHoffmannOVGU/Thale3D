// Tools for the buildings in sights.js: everything is drawn with vertex colours, so that one building needs only two meshes, walls and glass.
import * as THREE from './vendor/three.js';
import { SURVEY } from './sights-data.js';
import { ground } from './terrain.js';
import { M } from './build.js';

export const GLASS = -1, rad = Math.PI / 180;
const matte = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .92, vertexColors: true, side: THREE.DoubleSide });
export const solids = [matte, M.pane];
const cut = (p, n) => { // triangles of a flat polygon in space
  if (p.length === 3) return [[0, 1, 2]]; const [i, j] = Math.abs(n.y) > .6 ? [0, 2] : Math.abs(n.x) > Math.abs(n.z) ? [2, 1] : [0, 1]; return THREE.ShapeUtils.triangulateShape(p.map(q => new THREE.Vector2(q[i], q[j])), []); };
const normal = p => { const n = new THREE.Vector3(); for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; n.x += (a[1] - b[1]) * (a[2] + b[2]); n.y += (a[2] - b[2]) * (a[0] + b[0]); n.z += (a[0] - b[0]) * (a[1] + b[1]); } return n.normalize(); };
const holds = (P, x, y, i = 0, j = 1) => { let c = false; for (let a = 0, b = P.length - 1; a < P.length; b = a++) if ((P[a][j] > y) !== (P[b][j] > y) && x < (P[b][i] - P[a][i]) * (y - P[a][j]) / (P[b][j] - P[a][j]) + P[a][i]) c = !c; return c; };
export const within = (P, x, z) => holds(P, x, z);

export function paint() {
  const pos = [[], []], col = [], tone = new THREE.Color(), pale = new THREE.Color(0xb9b4aa), base = new THREE.Matrix4(), one = new THREE.Matrix4(), v = new THREE.Vector3();
  const K = {
    // where the following parts stand: position and turn in degrees, counter-clockwise from above
    at(x = 0, y = 0, z = 0, deg = 0) { base.makeRotationY(deg * rad).setPosition(x, y, z); return K; },
    tri(c, ...p) { const g = c === GLASS, l = pos[+g]; if (!g) tone.setHex(c).lerp(pale, .13); for (const q of p) { v.set(...q).applyMatrix4(base); l.push(v.x, v.y, v.z); if (!g) col.push(tone.r, tone.g, tone.b); } return K; },
    poly(c, p) { const n = normal(p); for (const [a, b, d] of cut(p, n)) { const t = [p[a], p[b], p[d]]; if (normal(t).dot(n) < 0) t.reverse(); K.tri(c, ...t); } return K; },
    top(c, ...p) { return K.poly(c, normal(p).y < 0 ? p.reverse() : p); }, // a face seen from above; the side it faces matters for shadows
    quad(c, a, b, d, e) { return K.tri(c, a, b, d).tri(c, a, d, e); },
    geo(c, g, x = 0, y = 0, z = 0, turn = null) { if (turn) g.applyMatrix4(one.makeRotationFromEuler(new THREE.Euler(...turn))); g = g.index ? g.toNonIndexed() : g; const a = g.attributes.position.array, p = []; for (let i = 0; i < a.length; i += 3) p.push([a[i] + x, a[i + 1] + y, a[i + 2] + z]); return K.tri(c, ...p); },
    box(c, w, h, d, x = 0, y = 0, z = 0, turn) { return K.geo(c, new THREE.BoxGeometry(w, h, d), x, y + h / 2, z, turn); },
    cyl(c, r, h, x = 0, y = 0, z = 0, r2 = r, seg = 12) { return K.geo(c, new THREE.CylinderGeometry(r2, r, h, seg), x, y + h / 2, z); },
    // straight beam from a to b
    bar(c, a, b, w = .2, d = w) { const p = new THREE.Vector3(...a), q = new THREE.Vector3(...b), g = new THREE.BoxGeometry(w, d, p.distanceTo(q)); g.lookAt(q.clone().sub(p)); q.add(p).multiplyScalar(.5); return K.geo(c, g, q.x, q.y, q.z); },
    // upright slab over an outline [[x, z], …]
    slab(c, P, y0, y1, top = c) { P.forEach((p, i) => { const q = P[(i + 1) % P.length]; K.quad(c, [p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]]); }); return K.top(top, ...P.map(p => [p[0], y1, p[1]])); },
    // gable roof with overhang, the ridge along x or, turned, along z; wall: colour of the gable triangles
    gable(c, w, d, rise, x = 0, y = 0, z = 0, { turned = false, wall = null, over = .5, thick = .22, edge = c } = {}) {
      const L = (turned ? d : w) / 2, S = (turned ? w : d) / 2, k = rise / S, p = (a, h, b) => turned ? [x + b, y + h, z + a] : [x + a, y + h, z + b], l = L + over, s = S + over, e = -k * over;
      for (const g of [-1, 1]) { K.top(c, p(-l, e + thick, g * s), p(l, e + thick, g * s), p(l, rise + thick, 0), p(-l, rise + thick, 0)); K.quad(edge, p(-l, e, g * s), p(l, e, g * s), p(l, e + thick, g * s), p(-l, e + thick, g * s)); K.quad(edge, p(-l, e, g * s), p(l, e, g * s), p(l, rise, 0), p(-l, rise, 0));
        for (const q of [-1, 1]) K.quad(edge, p(q * l, e, g * s), p(q * l, e + thick, g * s), p(q * l, rise + thick, 0), p(q * l, rise, 0)); if (wall !== null) K.tri(wall, p(g * L, 0, -S), p(g * L, 0, S), p(g * L, rise, 0)); }
      return K; },
    // hipped roof; ridge: its length along the longer side
    hip(c, w, d, rise, x = 0, y = 0, z = 0, over = .5, ridge = Math.abs(w - d)) { const a = w / 2 + over, b = d / 2 + over, r = ridge / 2, [e, f] = w > d ? [r, 0] : [0, r], T = [[-e, -f], [e, -f], [e, f], [-e, f]].map(p => [x + p[0], y + rise, z + p[1]]), B = [[-a, -b], [a, -b], [a, b], [-a, b]].map(p => [x + p[0], y, z + p[1]]); for (let i = 0; i < 4; i++) K.top(c, B[i], B[(i + 1) % 4], T[(i + 1) % 4], T[i]); return K.quad(c, ...B); },
    // letters from the page's own font, drawn as small tiles; from the left at p, along the unit vector u, h high
    text(c, s, p, u, h) { const o = document.createElement('canvas'), n = 14, g = o.getContext('2d', { willReadFrequently: true }); g.font = `bold ${n}px sans-serif`; const w = Math.ceil(g.measureText(s).width); o.width = w; o.height = n; g.font = `bold ${n}px sans-serif`; g.textBaseline = 'alphabetic'; g.fillText(s, 0, n - 2); const a = g.getImageData(0, 0, w, n).data, k = h / 10;
      for (let j = 0; j < n; j++) for (let i = 0; i < w; i++) if (a[(j * w + i) * 4 + 3] > 110) { let e = i; while (e < w && a[(j * w + e) * 4 + 3] > 110) e++; const y = p[1] + (n - 3 - j) * k, q = (t, y) => [p[0] + u[0] * t * k, y, p[2] + u[1] * t * k]; K.quad(c, q(i, y), q(e, y), q(e, y + k), q(i, y + k)); i = e; } return K; },
    // one window on a wall: p = bottom centre, u = direction along the wall, n = outwards
    window(p, u, n, w, h, { trim = 0xf4f2ea, cross = true, arch = false, shut = null, sill = null, door = null, deep = .09, edge = .13 } = {}) {
      const q = (a, y, o) => [p[0] + u[0] * a + n[0] * o, p[1] + y, p[2] + u[1] * a + n[1] * o], rect = (c, a, b, y, z, o) => K.quad(c, q(a, y, o), q(b, y, o), q(b, z, o), q(a, z, o)), W = w / 2 + edge, H = h + edge;
      const round = (c, w, y, h, o) => { const m = 7, r = Math.min(w, h * .6), P = [q(-w, y, o), q(w, y, o)]; for (let i = 0; i <= m; i++) { const t = i / m * Math.PI; P.push(q(w * Math.cos(t), h - r + r * Math.sin(t), o)); } for (let i = 2; i < P.length; i++) K.tri(c, P[0], P[i - 1], P[i]); };
      if (trim !== null) { if (arch) round(trim, W, -edge, H, deep); else { rect(trim, -W, W, -edge, H, deep); K.quad(trim, q(-W, H, 0), q(W, H, 0), q(W, H, deep), q(-W, H, deep)); for (const s of [-W, W]) K.quad(trim, q(s, -edge, 0), q(s, -edge, deep), q(s, H, deep), q(s, H, 0)); } }
      const o = deep + .03, g = door ?? GLASS; if (arch) round(g, w / 2, 0, h, o); else rect(g, -w / 2, w / 2, 0, h, o); if (door !== null) { rect(trim ?? 0x333333, -.03, .03, 0, h, o + .02); return K; }
      if (cross && trim !== null) { rect(trim, -.04, .04, 0, h, o + .03); if (h > 1.3) rect(trim, -w / 2, w / 2, h * .66 - .035, h * .66 + .035, o + .03); }
      if (shut !== null) for (const s of [-1, 1]) rect(shut, s * (W + .05), s * (W + .05 + w * .5), 0, h, .07); if (sill !== null) K.quad(sill, q(-W - .1, -edge - .1, .02), q(W + .1, -edge - .1, .02), q(W + .1, -edge, .22), q(-W - .1, -edge, .22)); return K; },
    // a flat wall with rows of windows. spec: { c, foot: [colour, height], bands: [[colour, from, to]], rows: [{ y, h, w, bay, n, from, to, … window options }], beams }
    wall(p, spec, zero = 0, low = -4) {
      let L = 0, a, b; for (const s of p) for (const t of p) { const d = Math.hypot(t[0] - s[0], t[2] - s[2]); if (d > L + 1e-6) { L = d; a = s; b = t; } } K.poly(spec.c, p); if (L < .2) return K; const y0 = Math.min(...p.map(q => q[1])), y1 = Math.max(...p.map(q => q[1]));
      let n = normal(p), u = [(b[0] - a[0]) / L, (b[2] - a[2]) / L]; if (Math.abs(n.y) > .2) return K; n = [n.x, n.z]; const flat = p.map(q => [(q[0] - a[0]) * u[0] + (q[2] - a[2]) * u[1], q[1]]), top = zero + low;
      if (y0 < zero + 1.6) for (let i = 0; i < p.length; i++) { const s = p[i], t = p[(i + 1) % p.length]; if (s[1] < y0 + 1.6 && t[1] < y0 + 1.6 && Math.hypot(s[0] - t[0], s[2] - t[2]) > .05) K.quad(spec.foot?.[0] ?? spec.c, [s[0], top, s[2]], [t[0], top, t[2]], t, s); }
      const strip = (c, y, Y, o) => { y = Math.max(y, y0); if (Y > y1 - .02 || y >= Y || !holds(flat, .1, Y) || !holds(flat, L - .1, Y)) return; const q = (s, y, o) => [a[0] + u[0] * s + n[0] * o, y, a[2] + u[1] * s + n[1] * o]; K.quad(c, q(0, y, o), q(L, y, o), q(L, Y, o), q(0, Y, o)).quad(c, q(0, Y, 0), q(L, Y, 0), q(L, Y, o), q(0, Y, o)); };
      if (spec.foot) strip(spec.foot[0], zero - 1, zero + spec.foot[1], .06); for (const [c, y, Y, o = .05] of spec.bands || []) strip(c, zero + y, zero + Y, o);
      for (const r of spec.rows || []) { const span = L - (r.pad ?? .9), m = r.n ?? Math.floor(span / (r.bay || 3)), y = zero + r.y, w = r.w || 1.1, h = r.h || 1.6; for (let i = 0; i < m; i++) { if (r.skip?.(i, m)) continue; const s = L / 2 + (i - (m - 1) / 2) * (span / m); if (![[s - w / 2 - .15, y - .1], [s + w / 2 + .15, y - .1], [s + w / 2 + .15, y + h + .15], [s - w / 2 - .15, y + h + .15]].every(q => holds(flat, ...q))) continue; K.window([a[0] + u[0] * s, y, a[2] + u[1] * s], u, n, w, h, r); } }
      if (spec.beams) { // timber frame: posts, rails and a few struts, clipped to the wall
        const { c, y = 0, step = 1.4, rail = 1.4, w: bw = .18 } = spec.beams, q = (s, y, o) => [a[0] + u[0] * s + n[0] * o, y, a[2] + u[1] * s + n[1] * o], from = Math.max(y0, zero + y), line = (s0, h0, s1, h1) => { let on = null; const N = 14, at = t => [s0 + (s1 - s0) * t, h0 + (h1 - h0) * t]; for (let i = 0; i <= N; i++) { const t = i / N, e = at(t), ok = holds(flat, Math.min(L - .02, Math.max(.02, e[0])), Math.min(y1 - .02, Math.max(y0 + .02, e[1]))); if (ok && on === null) on = t; if ((!ok || i === N) && on !== null) { const A = at(on), B = at(ok ? t : t - 1 / N), l = Math.hypot(B[0] - A[0], B[1] - A[1]); if (l > .2) { const dx = -(B[1] - A[1]) / l * bw / 2, dy = (B[0] - A[0]) / l * bw / 2; K.quad(c, q(A[0] + dx, A[1] + dy, .05), q(B[0] + dx, B[1] + dy, .05), q(B[0] - dx, B[1] - dy, .05), q(A[0] - dx, A[1] - dy, .05)); } on = null; } } };
        const N = Math.max(1, Math.round(L / step)), d = L / N; for (let i = 0; i <= N; i++) line(Math.min(L - bw / 2, Math.max(bw / 2, i * d)), from, Math.min(L - bw / 2, Math.max(bw / 2, i * d)), y1); for (let y = from + bw / 2; y < y1; y += rail) line(0, y, L, y); if (N > 2) for (const [i, k] of [[0, 1], [N - 1, -1]]) line((i + (k > 0 ? 0 : 1)) * d, from, (i + (k > 0 ? 1 : 0)) * d, Math.min(y1, from + rail * 2)); }
      return K; },
    // walls around an outline
    walls(P, y0, y1, spec, low) { const A = P.reduce((s, p, i) => { const q = P[(i + 1) % P.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0); (A > 0 ? [...P].reverse() : P).forEach((p, i, l) => { const q = l[(i + 1) % l.length], w = [[p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]]]; K.wall(w, typeof spec === 'function' ? spec(i, p, q) : spec, y0, low); }); return K; },
    // a roof plane as a slab with edges
    roof(c, p, edge = c, thick = .22) { K.top(c, ...p.map(q => [q[0], q[1] + thick, q[2]])); p.forEach((q, i) => { const r = p[(i + 1) % p.length]; K.quad(edge, q, r, [r[0], r[1] + thick, r[2]], [q[0], q[1] + thick, q[2]]); }); return K; },
    // a surveyed building. wall(w) gives the spec of one wall: w = { az, L, x, z, y0, y1 } with heights above the building's foot, az = the way it faces (0 = +x, 90 = +z)
    survey(name, { wall, roof, edge, thick, foot = -4 }) {
      const s = SURVEY[name], [ox, oy, oz] = s.o, read = a => { const p = []; for (let i = 0; i < a.length; i += 3) p.push([ox + a[i] / 20, oy + a[i + 1] / 20, oz + a[i + 2] / 20]); return p; }, W = s.W.map(read), R = s.R.map(read);
      const d = W.flat().filter(p => p[1] < oy + 1.8).map(p => ground(p[0], p[2]) - p[1]).sort((a, b) => a - b), dy = d.length ? d[d.length >> 1] : 0, y = oy + dy; for (const p of [...W, ...R]) for (const q of p) q[1] += dy; K.at();
      const H = { y, R, at: (x, z) => { let h = -1e9; for (const p of R) if (holds(p, x, z, 0, 2)) { const n = normal(p); if (Math.abs(n.y) > .05) h = Math.max(h, p[0][1] - (n.x * (x - p[0][0]) + n.z * (z - p[0][2])) / n.y); } return h - y; } }; // height of the roof above the foot
      for (const p of W) { const n = normal(p), L = Math.max(...p.flatMap(a => p.map(b => Math.hypot(a[0] - b[0], a[2] - b[2])))), c = [0, 2].map(k => p.reduce((s, q) => s + q[k], 0) / p.length), ys = p.map(q => q[1] - y), spec = wall({ az: Math.atan2(n.z, n.x) / rad, L, x: c[0], z: c[1], y0: Math.min(...ys), y1: Math.max(...ys) }); if (spec) K.wall(p, spec, y, foot); }
      for (const p of R) { const c = typeof roof === 'function' ? roof({ x: p.reduce((s, q) => s + q[0], 0) / p.length, z: p.reduce((s, q) => s + q[2], 0) / p.length, y: Math.max(...p.map(q => q[1])) - y, low: Math.min(...p.map(q => q[1])) - y, up: Math.abs(normal(p).y) }) : roof; if (c !== null) K.roof(c, p, edge ?? c, thick); }
      return H; },
    chimney(c, x, y, z, h = 1.4, w = .6) { return K.box(c, w, h, w, x, y, z).box(0x77726a, w + .15, .12, w + .15, x, y + h, z); },
    done() { const g = new THREE.Group(); pos.forEach((p, i) => { if (!p.length) return; const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3)); if (!i) o.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 3)); o.computeVertexNormals(); const m = new THREE.Mesh(o, solids[i]); m.castShadow = !i; m.receiveShadow = true; g.add(m); }); return g; }
  };
  return K;
}
export const faces = (w, a, by = 40) => Math.abs(((w.az - a) % 360 + 540) % 360 - 180) < by;
