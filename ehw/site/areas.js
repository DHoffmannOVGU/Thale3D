// The wider town: Treseburg, Altenbrak, Wendefurth, Allrode, Friedrichsbrunn, Stecklenberg, Neinstedt, Weddersleben, Warnstedt, Westerhausen.
// From afar every village stands as simple houses with its main roads and the Bode (areas/far.js, fetched after the first picture).
// Close to the camera a square of 3.2 km is fetched with finer land, all roads, water, woods and the houses with their measured
// roofs (areas/<column>_<row>.js). Squares that have not been near the camera for longest are dropped again.
// The files are baked by ehw/tools/area-bake/bake.py. The finer squares show today only; earlier years keep the simple houses.
import * as THREE from './vendor/three.js';
import { ground, cover, bytes, grid, picture, surface, sheet, bands, std } from './terrain.js';
import { mergeGeometries } from './vendor/BufferGeometryUtils.js';
import { forest, fell } from './trees.js';
import { PARTS } from './town-roofs.js';
import { small as phone } from './phone.js';
import { inWall, HOLES } from './wall.js';
import { onRiver } from './bed.js';
import { plain, forget } from './paved.js';
import { taken } from './sights-plan.js';
import { cleared } from './clearings.js';
import { map, mask, beside, TYPICAL } from './woods-map.js';

const T = 3200, REACH = phone() ? 1500 : 2400, KEEP = phone() ? 3 : 7, SPARE = phone() ? 5 : 9; // metres to the camera; squares in memory; milliseconds of work per frame
const WALLS = [0xe9dec8, 0xdccdb0, 0xd4c8b6, 0xe6dbcf, 0xc9b592], ROOFS = [0x9e5140, 0x8c4638, 0xa65d44, 0x744740, 0x565e66], FLAT = 0x8d8b86, HALL = 0xd3cec2; // assumed
const SHARE = [[1686, .05], [1862, .1], [1912, .34], [1930, .5], [1950, .7], [1985, .9], [1994, .95], [2026, 1]]; // assumed: how many of today's houses stood already
const share = y => SHARE.reduce((s, [a, k]) => y >= a ? k : s, 0), pick = (l, n) => l[Math.abs(Math.imul(n, 2654435761 | 0) >> 8) % l.length];
const words = async s => new Int16Array(await bytes(s)), pairs = a => { const o = []; for (let i = 0; i < a.length; i += 2) o.push([a[i], a[i + 1]]); return o; };
const blue = std(0x3d676d, { roughness: .4, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), brook = blue.clone(), road = std(0x9c9b97), street = std(0xaaa79f), track = std(0xb9ab88), rail = std(0x6f675e), brick = std(0xffffff, { vertexColors: true }), stone = std(0xa8a59b, { side: THREE.DoubleSide, flatShading: true }), sand = std(0xa79c86, { flatShading: true }), edge = std(0x7d8a58, { side: THREE.DoubleSide });

// Simple houses: walls without floor, a gable roof or a flat lid
const quads = q => { const g = new THREE.BufferGeometry(), v = []; for (const p of q) for (let i = 2; i < p.length; i++) v.push(...p[0], ...p[i - 1], ...p[i]); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return g; };
const h = .5, wallG = quads([[[-h, 0, h], [h, 0, h], [h, 1, h], [-h, 1, h]], [[h, 0, -h], [-h, 0, -h], [-h, 1, -h], [h, 1, -h]], [[h, 0, h], [h, 0, -h], [h, 1, -h], [h, 1, h]], [[-h, 0, -h], [-h, 0, h], [-h, 1, h], [-h, 1, -h]]]);
const gableG = quads([[[-h, 0, h], [h, 0, h], [h, 1, 0], [-h, 1, 0]], [[h, 0, -h], [-h, 0, -h], [-h, 1, 0], [h, 1, 0]], [[h, 0, h], [h, 0, -h], [h, 1, 0]], [[-h, 0, -h], [-h, 0, h], [-h, 1, 0]]]), lidG = quads([[[-h, 1, h], [h, 1, h], [h, 1, -h], [-h, 1, -h]]]);
function boxes(a) { // x, z, width, depth, turn, eaves, roof height; the group's place() sets them on the land, its show() the share of them
  const n = a.length / 7, g = new THREE.Group(); if (!n) return Object.assign(g, { place() {}, show() {} });
  const pit = [], lid = [], c = new THREE.Color(), M = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), s = new THREE.Vector3(); for (let i = 0; i < n; i++) (a[i * 7 + 6] ? pit : lid).push(i);
  const make = (G, l, col) => { const o = new THREE.InstancedMesh(G, std(0xffffff), Math.max(1, l.length)); o.list = l; o.count = l.length; o.castShadow = o.receiveShadow = true; l.forEach((i, k) => o.setColorAt(k, c.setHex(col(i)))); g.add(o); return o; };
  const all = [...Array(n).keys()], wall = make(wallG, all, i => a[i * 7 + 6] ? pick(WALLS, i) : HALL), roof = make(gableG, pit, i => pick(ROOFS, i)), top = make(lidG, lid, () => FLAT);
  g.place = () => { for (const o of [wall, roof, top]) { o.list.forEach((i, k) => { const [x, z, w, d, t, e, r] = a.subarray(i * 7, i * 7 + 7), y = ground(x, z), gable = o === roof; M.compose(p.set(x, gable ? y + e / 10 : y - 5, z), q.setFromAxisAngle(up, t / 1000), s.set(w / 10 + (gable ? .7 : 0), gable ? r / 10 : e / 10 + 5, d / 10 + (gable ? .7 : 0))); o.setMatrixAt(k, M); }); o.instanceMatrix.needsUpdate = true; o.computeBoundingSphere(); } };
  g.show = f => { const to = f * n; for (const o of [wall, roof, top]) { let k = f === 1 ? o.list.length : o.list.findIndex(i => i >= to); if (k < 0) k = o.list.length; o.count = k; o.visible = k > 0; } };
  return g;
}

// Houses with their measured roof faces. Walls stand under every roof edge that no second face shares.
function* houses(a, x0, z0) {
  const P = [], C = [], c = new THREE.Color(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3(); let i = 0, n = 0;
  const tri = (p, q, r) => { P.push(...p, ...q, ...r); for (let k = 0; k < 3; k++) C.push(c.r, c.g, c.b); };
  while (i < a.length) {
    const x = x0 + a[i] / 10, z = z0 + a[i + 1] / 10, kind = a[i + 2], faces = a[i + 3], id = a[i] * 31 + a[i + 1], y = ground(x, z), edges = new Map(), F = []; i += 4;
    for (let f = 0; f < faces; f++) { const m = a[i++], p = []; for (let k = 0; k < m; k++, i += 3) p.push([x + a[i] / 10, y + a[i + 2] / 10, z + a[i + 1] / 10, a[i] + ',' + a[i + 1] + ',' + a[i + 2]]); F.push(p); for (let k = 0; k < m; k++) { const u = p[k][3], v = p[(k + 1) % m][3], w = u < v ? u + ';' + v : v + ';' + u; edges.set(w, (edges.get(w) || 0) + 1); } }
    const tile = kind === 3 ? 0x5b5f63 : pick(ROOFS, id), wall = kind === 2 ? HALL : kind === 3 ? 0xcfc4ae : kind === 1 ? 0xc9bfa9 : pick(WALLS, id); let cx = 0, cz = 0, m = 0; for (const p of F) for (const v of p) { cx += v[0]; cz += v[2]; m++; } cx /= m; cz /= m; if (taken(cx, cz)) continue;
    for (const p of F) {
      let nx = 0, ny = 0, nz = 0; for (let k = 0; k < p.length; k++) { const u = p[k], v = p[(k + 1) % p.length]; nx += (u[1] - v[1]) * (u[2] + v[2]); ny += (u[2] - v[2]) * (u[0] + v[0]); nz += (u[0] - v[0]) * (u[1] + v[1]); }
      c.setHex(Math.abs(ny) / Math.hypot(nx, ny, nz) > .987 ? FLAT : tile); const flat = p.map(v => new THREE.Vector2(v[0] - x, v[2] - z));
      for (const t of THREE.ShapeUtils.triangulateShape(flat, [])) { const [u, v, w] = t.map(k => p[k].slice(0, 3)); e1.set(v[0] - u[0], 0, v[2] - u[2]); e2.set(w[0] - u[0], 0, w[2] - u[2]); e1.z * e2.x - e1.x * e2.z > 0 ? tri(u, v, w) : tri(u, w, v); }
      c.setHex(wall); for (let k = 0; k < p.length; k++) { let u = p[k], v = p[(k + 1) % p.length]; const w = u[3] < v[3] ? u[3] + ';' + v[3] : v[3] + ';' + u[3]; if (edges.get(w) > 1) continue; if ((ny > 0) === false) [u, v] = [v, u]; // outline runs so that the wall faces outwards
        const b = y - 4, A = [u[0], b, u[2]], B = [v[0], b, v[2]]; tri(A, B, v.slice(0, 3)); tri(A, v.slice(0, 3), u.slice(0, 3)); }
    }
    if (++n % 40 === 0) yield;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); const o = new THREE.Mesh(g, brick); o.castShadow = o.receiveShadow = true; return o;
}

// A dam: crest on the water side, a steep face behind it, and a sloping back down to its foot
function dam([y, ...a]) {
  const v = [], idx = []; for (let i = 0; i < a.length; i += 4) { const [x, z, X, Z] = a.slice(i, i + 4), l = Math.hypot(X - x, Z - z) || 1, k = Math.min(.45, 6 / l), low = Math.min(y, ground(X, Z)) - 2, n = v.length / 3; v.push(x, Math.min(ground(x, z), y) - 40, z, x, y, z, x + (X - x) * k, y, z + (Z - z) * k, X, low, Z); if (n) for (let q = 0; q < 3; q++) idx.push(n - 4 + q, n + q, n - 3 + q, n - 3 + q, n + q, n + 1 + q); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(idx); g.computeVertexNormals(); const o = new THREE.Mesh(g, stone); o.castShadow = o.receiveShadow = true; return o;
}

// Mapped rocks; their heights are assumed
function outcrops(list) {
  const o = new THREE.Mesh(mergeGeometries(list.map((r, k) => { const P = pairs(r).map(([x, z]) => new THREE.Vector2(x, -z)), top = Math.abs(THREE.ShapeUtils.area(P)) > 900 ? 15 : 6, q = new THREE.ExtrudeGeometry(new THREE.Shape(P), { depth: 1, steps: 2, bevelEnabled: false }).rotateX(-Math.PI / 2), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = p.getY(i); p.setY(i, ground(x, z) + (y < .01 ? -6 : y * top * (.75 + .3 * Math.sin(x / 5 + k) * Math.cos(z / 6)))); } q.deleteAttribute('uv'); q.computeVertexNormals(); return q; })), sand); o.castShadow = true; return o;
}
// Woods of one square: one tree for every 20 m, with the measured height and the kind at its place (woods-map.js). seen: the map of the square; without it all is assumed
function* woods(x0, z0, seen) {
  const d = phone() ? 25 : seen ? 20 : 18, list = [], lost = [], used = new Set(); let r = 1 + Math.abs(x0 * 7 + z0 * 13); const rn = () => (r = r * 16807 % 2147483647) / 2147483647; rn();
  for (let gx = 0; gx < T; gx += d) { if (gx / d % 20 === 19) yield; for (let gz = 0; gz < T; gz += d) { let x = x0 + Math.min(T - 1, gx + rn() * d * .9), z = z0 + Math.min(T - 1, gz + rn() * d * .9); const s = .78 + rn() * .45;
    if (seen) {
      const c = seen.cell(x, z), t = c < 0 || used.has(c) ? null : seen.tree(c); if (!t) continue; used.add(c); const k = cover(t.x, t.z), slim = t.kind === 'spruce' || t.kind === 'larch', h = t.h || (t.lost ? TYPICAL : 19) * s; if (k !== 1 && k !== 2 && k !== 5 || inWall(t.x, t.z) || cleared(t.x, t.z) || onRiver(t.x, t.z)?.d < 5) continue;
      const wide = Math.max(slim ? 0 : h * .42, Math.min(h * (slim ? .45 : 1.2), d * (slim ? .62 : t.kind === 'birch' ? .72 : 1.05) * s)), one = { x: t.x, z: t.z, h }; for (const o of slim ? [one, ...beside(one)] : [one]) (t.lost ? lost : list).push([o.x, o.z, o.h, t.kind, wide]); continue;
    }
    if (cover(x, z) !== 1 || inWall(x, z) || cleared(x, z)) continue; const y = ground(x, z), steep = Math.hypot(ground(x + 8, z) - y, ground(x, z + 8) - y) / 8; if (steep > .95 && rn() < .75) continue;
    const high = Math.max(0, y - 80), k = rn() < .08 + high / 480 ? 'spruce' : steep > .7 && rn() < .4 || rn() < .06 ? 'birch' : rn() < .62 - high / 700 ? 'oak' : 'beech'; list.push([x, z, 23 * s * (steep > .5 ? .72 : 1) * (k === 'spruce' ? 1.12 : k === 'birch' ? .85 : 1), k, d * (k === 'spruce' ? .62 : k === 'birch' ? .72 : 1.05) * s]); } }
  const g = new THREE.Group(); g.lost = new THREE.Group(); g.lost.visible = false; g.add(g.lost); // conifers that are gone today, for the forest view
  for (const [to, all] of [[g, list], [g.lost, lost]]) { const cells = new Map(); for (const t of all) { const k = Math.floor(t[0] / 800) + ',' + Math.floor(t[1] / 800); cells.get(k)?.push(t) ?? cells.set(k, [t]); } for (const l of cells.values()) { yield; to.add(forest(l, ground, { size: 800, seed: l.length })); } } return g;
}

export function areas(land, ren) {
  const g = new THREE.Group(), far = new Map(), live = new Map(), failed = new Map(); let now = 2026, open = true, job = null, busy = false, asked = 0, fresh = false, look = 0, clock = 0; const seat = new THREE.Vector3(1e9, 0, 0); // seat: where the camera was; while it rests, more work fits between two pictures
 
  const name = (i, j) => i + '_' + j, today = () => open && now === 2026, HOME = new Set(['-1_-1', '-1_0', '0_-1', '0_0']) /* Thale itself, in terrain.js: meets without a step */, up = () => [...live.values()].filter(t => t.ready && t.level && today()).map(t => t.level);
  const squares = () => { // after a square came or went: holes in the coarse land, stitches along the edges, simple houses hidden
    const on = today(); land.areas(up()); for (const t of live.values()) { t.g.visible = on && t.ready; t.sides?.forEach(([s, i, j]) => { const n = live.get(name(i, j)); s.visible = !(n?.ready && n.level || HOME.has(name(i, j))); }); }
    for (const [k, f] of far) { const t = live.get(k), hide = !!(t?.ready && on); f.near.visible = !hide; if (f.fine !== hide) { f.fine = hide; if (f.part) land.simple(f.part, hide); if (t?.level || !t) f.beyond.place(); if (!hide) f.near.place(); } }
    ren.shadowMap.needsUpdate = true;
  };
  function drop(k) { const t = live.get(k); live.delete(k); forget(k); squares(); t.trees && fell(t.trees); t.g.removeFromParent(); t.g.traverse(o => { if (o.isMesh) { o.geometry.dispose(); if (o.userData.own) { o.material.map?.dispose(); o.material.dispose(); } } }); }

  async function overview() {
    const list = (await import('./areas/far.js')).default; for (const t of list) { const near = new THREE.Group(), a = boxes(await words(t.b)), beyond = boxes(await words(t.o)), roads = t.r.length ? bands(t.r, road, .6) : null, river = t.l.length ? bands(t.l, brook, .6) : null; near.add(a); roads && near.add(roads); river && near.add(river); near.place = () => a.place(); a.place(); beyond.place(); g.add(near, beyond); far.set(name(t.i, t.j), { k: name(t.i, t.j), i: t.i, j: t.j, near, beyond, a, roads, fine: false, x: (t.i + .5) * T, z: (t.j + .5) * T }); }
    for (const part of PARTS) { const [i, j] = part.split('_').map(Number), k = 'town_' + part, none = { place() {}, show() {} }; far.set(k, { k, i, j, part, near: none, beyond: none, a: none, fine: false, x: (i + .5) * T, z: (j + .5) * T }); } // Thale itself: only the roofs, its land is there already
    year(now, open); squares();
  }
  // Builds one square in small steps, so that the picture keeps moving
  let wild = false, standing = false;
  function* build(k, i, j, d, level, home, seen) {
    const t = { i, j, g: new THREE.Group(), level, ready: false, used: clock }, x0 = i * T, z0 = j * T, put = o => { t.g.add(o); return o; }, built = o => { t.made.add(o); return o; }; let old = null; t.made = new THREE.Group(); t.made.visible = !wild; t.g.add(t.made);
    if (level) {
      const m = yield* picture(level); yield; const o = put(surface(level, HOLES)); o.frustumCulled = true; o.userData.own = true; o.material.map = m; yield;
      t.sides = [[0, -1], [0, 1], [-1, 0], [1, 0]].map(([di, dj]) => { const v = [], idx = []; for (let q = 0; q <= 160; q++) { const x = di ? x0 + (di > 0 ? T : 0) : x0 + q * 20, z = dj ? z0 + (dj > 0 ? T : 0) : z0 + q * 20, a = di ? q * 161 + (di > 0 ? 160 : 0) : (dj > 0 ? 160 * 161 : 0) + q, n = v.length / 3; v.push(x, level.H[a], z, x, land.coarse(x, z), z); if (q && !inWall(x, z)) idx.push(n - 2, n, n - 1, n - 1, n, n + 1); } const s = new THREE.BufferGeometry(); s.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); s.setIndex(idx); s.computeVertexNormals(); return [put(new THREE.Mesh(s, edge)), i + di, j + dj]; });
      yield; land.areas([...up(), level], up()); old = true; // from here on heights are read from the finer square; the coarse one is still drawn until everything stands
    }
    try {
      built(yield* houses(home, x0, z0)); yield;
      if (level) {
        for (const [m, list, h] of [[road, d.r.filter(r => r[0] >= 6), .4], [street, d.r.filter(r => r[0] >= 5 && r[0] < 6), .4], [track, d.r.filter(r => r[0] < 5), .35], [rail, d.t.map(l => [4, ...l]), .5], [brook, d.l, .4]]) for (let q = 0; q < list.length; q += 40) { { const o = (m === brook ? put : built)(bands(list.slice(q, q + 40), m, h)); if (m === road || m === street) plain(k, o); } yield; }
        for (const [, ...c] of d.w) { put(sheet(pairs(c), blue, .4)); yield; } const bare = d.s.filter(r => !inWall(r[0], r[1])); if (bare.length) { put(outcrops(bare)); yield; } for (const a of d.d) put(dam(a));
        t.trees = yield* woods(x0, z0, seen); t.trees.lost.visible = standing; t.g.add(t.trees);
      }
    } finally { if (old) land.areas(up()); }
    t.ready = true; live.set(k, t); g.add(t.g); squares();
  }
  async function fetchOne(f) {
    busy = true; const k = f.k; try { const d = (await import(`./areas/${k}.js`)).default, level = d.h ? await grid({ n: 161, s: 20, m: 320, cx: f.x, cz: f.z, h: d.h, c: d.c }) : null; let seen = null; if (level) try { const w = (await import(`./areas/wood_${k}.js`)).default; seen = await map(w); level.open = await mask(w.open); } catch (e) { console.error(e); } job = build(k, f.i, f.j, d, level, await words(d.b), seen); } catch (e) { failed.set(k, clock + 20000 * 3 ** (failed.get(k + '#') || 0)); failed.set(k + '#', (failed.get(k + '#') || 0) + 1); busy = false; }
  }
  const gap = (f, p) => Math.hypot(Math.max(0, Math.abs(p.x - f.x) - T / 2), Math.max(0, Math.abs(p.z - f.z) - T / 2));
  function year(y, o) { now = y; open = o; g.visible = o; for (const f of far.values()) { f.a.show(share(y)); f.beyond.show(share(y)); if (f.roads) f.roads.visible = y >= 1800; } if (far.size) squares(); }
  return { g, year,
    lost(on) { standing = on; for (const t of live.values()) if (t.trees) t.trees.lost.visible = on; }, // conifers that are gone today stand again (forest.js)
    bare(on) { wild = on; for (const t of live.values()) t.made.visible = !on; }, // land without houses and roads near the camera (legends.js)
    get idle() { return asked === 2 && !busy; }, get squares() { return [...live.keys()]; },
    // Called with every frame. Works for a few milliseconds at most; true if there is something new to draw.
    step(cam, target) {
      const t0 = performance.now(), rests = seat.distanceTo(cam.position) < .5; seat.copy(cam.position); clock = t0; if (!asked) { asked = 1; look = t0; return false; } if (asked === 1) { if (t0 > look) { asked = 1.5; overview().then(() => { asked = 2; fresh = true; }, () => { asked = 1; look = performance.now() + 20000; }); } return false; }
      if (job) { let r; do r = job.next(); while (!r.done && performance.now() - t0 < (rests ? SPARE * 4 : SPARE)); if (r.done) { job = null; busy = false; look = 0; return true; } return false; }
      if (fresh) { fresh = false; return true; } if (busy || t0 < look || asked < 2 || !today()) return false; look = t0 + 250;
      // what lies around the point looked at counts by its distance alone: the same from above as from the side
      const p = cam.position, high = p.y - ground(p.x, p.z), aim = p.distanceTo(target) < 3600 ? target : p, want = (aim === p && high > (phone() ? 1600 : 1100) ? [] : [...far.values()]).map(f => [Math.min(Math.hypot(gap(f, p), Math.max(0, high - 300)), gap(f, aim) + p.distanceTo(aim) * .5), f]).filter(w => w[0] < REACH).sort((a, b) => a[0] - b[0]); let room = KEEP; const wish = want.filter(([, f]) => f.part || room-- > 0);
      for (const [, f] of wish) { const t = live.get(f.k); if (t) t.used = t0; } const next = wish.find(([, f]) => !live.has(f.k) && !(failed.get(f.k) > t0)), lands = [...live].filter(([k]) => !k.startsWith('town'));
      if (next) { if (!next[1].part && lands.length >= KEEP) drop(lands.sort((a, b) => a[1].used - b[1].used)[0][0]); fetchOne(next[1]); } return false;
    } };
}
