// Streets in detail near the camera: carriageways, footways with kerbs, car parks, centre lines and lamps.
// Baked by tools/street-bake: courses are mapped (OpenStreetMap), widths and footways are read from the state's aerial photos where the
// street can be seen (126 of 313 km, 78 % in the centre of Thale), elsewhere the usual width of the street or its class is used.
// Assumed: lamps, centre lines, kerb height, bridges other than those over the Bode, and that streets had the same course since 1912.
// One file for each square of 3.2 km, fetched when the camera comes close. Until then terrain.js and areas.js show plain bands (paved.js).
import * as THREE from './vendor/three.js';
import { mergeGeometries } from './vendor/BufferGeometryUtils.js';
import { ground, cover, drape, std, bytes } from './terrain.js';
import { actual, settle, leave } from './relief.js';
import { onRiver, line } from './bed.js';
import { small as phone } from './phone.js';
import { pave } from './paved.js';
import SQUARES from './streets/squares.js';

const T = 3200, CELL = 640, UP = .42, KERB = .13, DEEP = .65, BANK = .7, REACH = phone() ? 500 : 1100, HIGH = phone() ? 900 : 1300, KEEP = phone() ? 2 : 5, SPARE = phone() ? 4 : 7; // metres; squares in memory; milliseconds of work per frame
const COLOURS = { a: 0x8d8c89, s: 0xa79d90, g: 0xb5a88b, p: 0x9a9894 }, core = (x, z) => Math.abs(x) < T && Math.abs(z) < T; // asphalt, paving, gravel, car parks
const under = (k, o) => std(0xffffff, { polygonOffset: true, polygonOffsetFactor: -k, polygonOffsetUnits: -k, ...o });
const way = under(3, { vertexColors: true }), old = under(3, { color: 0x9c9283 }), lot = under(3, { color: COLOURS.p }), foot = under(4, { color: 0xbdb5a6 }), edge = under(4, { color: 0xcfc9bc, side: THREE.DoubleSide }), face = under(4, { color: 0xb1a99a }), bank = std(0xffffff, { vertexColors: true }), white = under(6, { color: 0xf2f0ea }), slab = std(0xb3ada0), steel = std(0x5d6a63), post = std(0x6f7672), head = std(0xd9dcd8, { emissive: 0xffd9a0, emissiveIntensity: 0 });

// Rings or lines, in decimetres from the middle of the square, as differences
function rings(a, mx, mz) { const out = []; for (let i = 0; i < a.length;) { const l = []; for (let n = a[i++]; n--;) { const r = []; let x = 0, z = 0; for (let m = a[i++]; m--;) { x += a[i++]; z += a[i++]; r.push([mx + x / 10, mz + z / 10]); } l.push(r); } out.push(l); } return out; }
const mesh = (v, m, c) => { const g = new THREE.BufferGeometry(), n = v.length / 3, N = new Float32Array(v.length); for (let i = 1; i < N.length; i += 3) N[i] = 1; g.setAttribute('position', new THREE.BufferAttribute(v instanceof Float32Array ? v : new Float32Array(v), 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); if (c) g.setAttribute('color', new THREE.BufferAttribute(c, 3)); const o = new THREE.Mesh(g, m); o.receiveShadow = n > 0; return o; };
// Points at most step metres apart along a line, each with its direction
function along(P, step) { const o = []; for (let i = 1; i < P.length; i++) { const [a, b] = P[i - 1], dx = P[i][0] - a, dz = P[i][1] - b, l = Math.hypot(dx, dz) || 1, n = Math.ceil(l / step); for (let k = i > 1 ? 1 : 0; k <= n; k++) o.push([a + dx * k / n, b + dz * k / n, dx / l, dz / l]); } return o; }

const LAMP = (() => { const cyl = (r, R, h, y) => new THREE.CylinderGeometry(r, R, h, 6).translate(0, y, 0); return { pole: mergeGeometries([cyl(.055, .09, 6.6, 3.3), new THREE.CylinderGeometry(.04, .045, 1.5, 5).rotateZ(Math.PI / 2 - .15).translate(.72, 6.68, 0)]), head: new THREE.BoxGeometry(.75, .12, .28).translate(1.6, 6.8, 0) }; })();

// Builds one square in small steps
export function* build(d, i, j) {
  const g = new THREE.Group(), mx = (i + .5) * T, mz = (j + .5) * T, mid = core(mx, mz), step = mid ? 5 : 9, all = {}; for (const k of ['a', 's', 'g', 'p', 'f', 'k', 'm']) all[k] = rings(new Int16Array(d[k]), mx, mz); yield;
  // bridges: straight from end to end, clear of the water
  const over = d.b.map(([x0, z0, x1, z1, w]) => { const L = Math.hypot(x1 - x0, z1 - z0) || 1, ux = (x1 - x0) / L, uz = (z1 - z0) / L; return { x0, z0, ux, uz, L, w, a: ground(x0 - ux * 1.5, z0 - uz * 1.5), b: ground(x1 + ux * 1.5, z1 + uz * 1.5) }; });
  const height = (x, z) => { let h = ground(x, z); for (const b of over) { const X = x - b.x0, Z = z - b.z0, t = X * b.ux + Z * b.uz; if (t < -1 || t > b.L + 1 || Math.abs(X * b.uz - Z * b.ux) > b.w) continue; const o = onRiver(x, z), y = b.a + (b.b - b.a) * Math.max(0, Math.min(1, t / b.L)); h = Math.max(y, o && o.d < 1 ? line.y[o.i] + 2.3 : -1e9); } return h; };
  const flat = (x, z) => { const h = height(x, z); return Math.abs(h) < .01 ? .1 - UP : h; };
  const cells = l => { const by = new Map(); for (const r of l) { const [x, z] = r[1] ? r[1][0] : r[0], k = Math.floor(x / CELL) + '_' + Math.floor(z / CELL); (by.get(k) || by.set(k, []).get(k)).push(r); } return by; };
  function* areas(l, up) { // rings to triangles that follow the land
    const out = []; let n = 0; for (const rs of l) { const V = rs.map(r => r.map(p => new THREE.Vector2(...p))), P = rs.flat(), t = THREE.ShapeUtils.triangulateShape(V[0], V.slice(1)).map(q => q.map(i => P[i])), v = drape(t, up, step, flat, .05); out.push(v); n += v.length; yield; } const all = new Float32Array(n); let at = 0; for (const v of out) { all.set(v, at); at += v.length; } return all;
  }
  const c = new THREE.Color(), ways = cells([...all.a.map(r => ['a', r]), ...all.s.map(r => ['s', r]), ...all.g.map(r => ['g', r])]);
  for (const l of ways.values()) { const V = [], C = []; for (const k of ['a', 's', 'g']) { const v = yield* areas(l.filter(r => r[0] === k).map(r => r[1]), UP); c.setHex(COLOURS[k]); V.push(v); const q = new Float32Array(v.length); for (let n = 0; n < q.length; n += 3) q.set([c.r, c.g, c.b], n); C.push(q); } const join = l => { const o = new Float32Array(l.reduce((s, v) => s + v.length, 0)); let at = 0; for (const v of l) { o.set(v, at); at += v.length; } return o; }; const o = mesh(join(V), way, join(C)); o.userData.way = true; g.add(o); yield; }
  for (const [l, m, up, tag] of [[all.p, lot, UP - .02, 'lot'], [all.f, foot, UP + KERB, 'foot']]) for (const r of cells(l.map(r => ['', r])).values()) { const o = mesh(yield* areas(r.map(q => q[1]), up), m); o.userData[tag] = true; g.add(o); yield; }
  // banks along the footways: from their outer edge down to the land, in its colour, so that they neither float nor look like a wall.
  const kerbs = new Map(), cell = (x, z) => Math.floor(x) * 65536 + Math.floor(z); for (const [P] of all.k) for (const [x, z] of along(P, .5)) { const k = cell(x, z); (kerbs.get(k) || kerbs.set(k, []).get(k)).push(x, z); } yield;
  const kerbed = (x, z) => { for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) { const l = kerbs.get(cell(x + i, z + j)); if (l) for (let n = 0; n < l.length; n += 2) if (Math.abs(l[n] - x) + Math.abs(l[n + 1] - z) < .7) return true; } return false; }; // none is needed beside a kerb
  for (const l of cells(all.f).values()) { const v = [], C = []; for (const [q, rs] of l.entries()) { if (q % 12 === 11) yield; for (const [n, r] of rs.entries()) { let turn = 0; r.forEach(([x, z], i) => { const [X, Z] = r[(i + 1) % r.length]; turn += x * Z - X * z; }); const P = (turn > 0) === !n ? r : r.toReversed(), Q = along([...P, P[0]], step).filter((q, i, l) => !i || Math.abs(q[0] - l[i - 1][0]) + Math.abs(q[1] - l[i - 1][1]) > .01), m = Q.length - 1; // the footway lies to the right
    const out = Q.map((q, i) => { const e = Q[i || m], f = Q[i < m ? i + 1 : 1], u = e[3] + f[3], w = -e[2] - f[2], k = BANK / Math.max(1, Math.hypot(u, w)) * Math.min(2, 2 / Math.max(.5, Math.hypot(u, w))); return [q[0] + u * k, q[1] + w * k]; }); // away from both edges that meet there
    for (let i = 1; i <= m; i++) { const [x, z] = Q[i - 1], [X, Z] = Q[i]; if (kerbed((x + X) / 2, (z + Z) / 2)) continue; const [a, b] = out[i - 1], [A, B] = out[i], y = flat(x, z) + UP + KERB, Y = flat(X, Z) + UP + KERB, q = [[x, y, z], [X, Y, Z], [a, y - DEEP, b], [A, Y - DEEP, B]]; c.setHex(cover(a, b) === 4 ? 0xa9a682 : 0x9aa86a); for (const k of [0, 1, 2, 2, 1, 3]) { v.push(...q[k]); C.push(c.r, c.g, c.b); } } } } const o = mesh(v, bank, new Float32Array(C)); o.userData.foot = true; g.add(o); yield; }
  // kerbs: a pale edge and its face, drawn from both sides since the lines run either way
  for (const l of cells(all.k).values()) { const v = [], F = []; for (const [P] of l) { const Q = along(P, step); for (let i = 1; i < Q.length; i++) { const [x, z, a, b] = Q[i - 1], [X, Z] = Q[i], y = flat(x, z) + UP + KERB + .01, Y = flat(X, Z) + UP + KERB + .01, n = -b * .1, m = a * .1, q = [[x + n, y, z + m], [X + n, Y, Z + m], [x - n, y, z - m], [X - n, Y, Z - m], [x, y - KERB - .05, z], [X, Y - KERB - .05, Z], [x, y, z], [X, Y, Z]]; for (const k of [0, 1, 2, 2, 1, 3]) v.push(...q[k]); for (const k of [4, 5, 6, 6, 5, 7, 6, 5, 4, 7, 5, 6]) F.push(...q[k]); } } for (const o of [mesh(v, edge), mesh(F, face)]) { o.userData.foot = true; g.add(o); } yield; }
  // centre lines: dashes of 3 m with gaps of 6 m
  const v = []; for (const [P] of all.m) { const Q = along(P, 1.5); for (let i = 1; i < Q.length; i++) { if (i % 6 > 2 || i % 6 === 0) continue; const [x, z, a, b] = Q[i - 1], [X, Z] = Q[i], y = flat(x, z) + UP + .02, Y = flat(X, Z) + UP + .02, n = -b * .08, m = a * .08, q = [[x + n, y, z + m], [X + n, Y, Z + m], [x - n, y, z - m], [X - n, Y, Z - m]]; for (const k of [0, 1, 2, 2, 1, 3]) v.push(...q[k]); } } if (v.length) { const o = mesh(v, white); o.material.side = THREE.DoubleSide; o.userData.line = true; g.add(o); } yield;
  // small bridges that river.js does not draw: slab and railing
  const S = [], R = [], box = (l, a, b, w, h, up, s, o) => { const L = Math.hypot(b[0] - a[0], b[2] - a[2]), q = new THREE.BoxGeometry(L, h, w).rotateZ(Math.atan2(b[1] - a[1], L)).translate(0, up, s).rotateY(-Math.atan2(b[2] - a[2], b[0] - a[0])).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); l.push(q); };
  for (const b of over) { const cx = b.x0 + b.ux * b.L / 2, cz = b.z0 + b.uz * b.L / 2; if (Math.floor(cx / T) !== i || Math.floor(cz / T) !== j || b.L < 5 || onRiver(cx, cz)?.d < 6) continue; const p = [b.x0, b.a + UP, b.z0], q = [b.x0 + b.ux * b.L, b.b + UP, b.z0 + b.uz * b.L], w = b.w - 1.7; box(S, p, q, w * 2, .5, -.3, 0); for (const s of [-w, w]) { box(R, p, q, .06, .06, 1.05, s); box(R, p, q, .05, .05, .6, s); const n = Math.max(2, Math.round(b.L / 2)); for (let i = 0; i <= n; i++) R.push(new THREE.BoxGeometry(.06, 1.05, .06).translate(p[0] + (q[0] - p[0]) * i / n - b.uz * s, p[1] + (q[1] - p[1]) * i / n + .5, p[2] + (q[2] - p[2]) * i / n + b.ux * s)); } }
  for (const [l, m] of [[S, slab], [R, steel]]) if (l.length) { const o = new THREE.Mesh(mergeGeometries(l), m); o.castShadow = o.receiveShadow = true; g.add(o); } yield;
  const n = d.l.length / 3; if (n) { const M = new THREE.Matrix4(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0); for (const [G, m] of [[LAMP.pole, post], [LAMP.head, head]]) { const o = new THREE.InstancedMesh(G, m, n); for (let i = 0; i < n; i++) o.setMatrixAt(i, M.compose(p.set(d.l[i * 3], ground(d.l[i * 3], d.l[i * 3 + 1]) + UP, d.l[i * 3 + 1]), q.setFromAxisAngle(Y, -d.l[i * 3 + 2]), one)); o.castShadow = m === post && !phone(); o.userData.lamp = true; g.add(o); } }
  return g;
}

export function streets(wide) {
  const g = new THREE.Group(), live = new Map(), failed = new Map(); let now = 2026, open = true, job = null, busy = null, look = 0, fresh = false; g.visible = true;
  const show = () => { const on = open && now >= 1912; g.visible = on; for (const [k, t] of live) { pave(k, on); t.g.traverse(o => { const u = o.userData; if (u.way) o.material = now < 1950 ? old : way; if (u.lot) o.visible = now >= 1985; if (u.line || u.lamp) o.visible = now >= 1950; }); } };
  const drop = k => { const t = live.get(k); live.delete(k); pave(k, false); leave(t.g); t.g.removeFromParent(); t.g.traverse(o => { if (o.isInstancedMesh) o.dispose(); else if (o.isMesh) o.geometry.dispose(); }); };
  const land = k => { const [i, j] = k.split('_').map(Number); return core((i + .5) * T, (j + .5) * T) || wide.squares.includes(k); }; // the finer land has to be there first
  async function load(k) {
    busy = k; try { const d = { ...(await import(`./streets/${k}.js`)).default }; for (const q of 'asgpfkm') d[q] = await bytes(d[q]); job = build(d, ...k.split('_').map(Number)); } catch { failed.set(k, performance.now() + 30000); busy = null; }
  }
  return { g, year(y, o) { now = y; open = o; show(); }, night(on) { head.emissiveIntensity = on ? 2.2 : 0; }, get idle() { return !busy; }, get squares() { return [...live.keys()]; },
    // Called with every frame; true if there is something new to draw
    step(cam, target) {
      const t0 = performance.now();
      if (job) { if (!land(busy)) { job = busy = null; return false; } let r; do r = actual(() => job.next()); while (!r.done && performance.now() - t0 < SPARE); if (r.done) { live.set(busy, { g: r.value, used: t0 }); g.add(settle(r.value, true, UP - .1)); job = busy = null; show(); return true; } return false; }
      if (fresh) { fresh = false; return true; } if (busy || t0 < look || !open || now < 1912) return false; look = t0 + 300; for (const k of [...live.keys()]) if (!land(k)) { drop(k); fresh = true; }
      const p = cam.position, high = p.y - ground(p.x, p.z), far = p.distanceTo(target); if (high > HIGH && far > HIGH * 2) return fresh; const at = far < 2600 ? target : p;
      const want = SQUARES.map(k => { const [i, j] = k.split('_').map(Number), gap = q => Math.hypot(Math.max(0, Math.abs(q.x - (i + .5) * T) - T / 2), Math.max(0, Math.abs(q.z - (j + .5) * T) - T / 2)); return [Math.min(gap(p), gap(at)), k]; }).filter(([d, k]) => d < REACH && land(k)).sort((a, b) => a[0] - b[0]).slice(0, KEEP);
      for (const [, k] of want) if (live.has(k)) live.get(k).used = t0; const next = want.find(([, k]) => !live.has(k) && !(failed.get(k) > t0));
      if (next) { if (live.size >= KEEP) drop([...live].sort((a, b) => a[1].used - b[1].used)[0][0]); load(next[1]); } return fresh;
    } };
}
