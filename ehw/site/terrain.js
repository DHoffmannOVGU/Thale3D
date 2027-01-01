// The real landscape: nested square levels of elevation and land cover around the works.
// Coordinates are those of the whole model: metres, x along the railway (30° north of east), y = 0 at works level, about 171 m
// above sea level. Each level is a square grid; a finer one replaces the coarser one inside its square. To extend the model into
// the Harz, bake another square (terrain-bake/bake.py) after the level that holds it; mesh, ground() and textures follow.
import * as THREE from './vendor/three.js';
import { changed } from './ready.js';
import { mergeGeometries } from './vendor/BufferGeometryUtils.js';
import { LEVELS, MORE, ROADS, RAILS2, WATERS, ROCKS } from './terrain-data.js';
import { fetchWoods, treeAt, beside, opened, TYPICAL } from './woods-map.js';
import { west, WESTSIDE, RIVER } from './geo.js';
import { bytes } from './unpack.js';
import { plain } from './paved.js';
import { HEIGHTS } from './town-roofs.js';
import { painted, MARK } from './ground.js';
import { forest, stand, stir } from './trees.js';
import { underLift, LIFT_FROM } from './lifts.js';
import { WALL, HOLES, RIVER as BODE, inWall, fit, wall } from './wall.js';
import { fine, onRiver, line, patches, patchAt } from './bed.js';
import { taken, clear, levelled, pit, garden, bath, inZoo } from './sights-plan.js';
import { TREES as ZOO_TREES } from './zoo-data.js';
import { BEARS } from './zoo-land.js';
import { LAND as TOR } from './bodetor-data.js';
import { LAND as CRAG, TREES as OAKS } from './crag-data.js';
import { LAND as HEXE, FINE as HEXE_AT, CLIFF as HEXE_MAP, TREES as HEXE_TREES } from './hexe-data.js';
import { LAND as SCHURRE, PATHS as SCHURRE_PATHS } from './schurre-data.js';
import { cleared } from './clearings.js';
import { relief, today, settle, show, FROM } from './relief.js';

export const SEA = 171; // height of y = 0 above sea level
const LON = 11.028333, LAT = 51.745556, KX = 111320 * Math.cos(LAT * Math.PI / 180), KY = 111240, C = Math.cos(Math.PI / 6), S = Math.sin(Math.PI / 6);
export const toWorld = (lon, lat) => { const e = (lon - LON) * KX, n = (lat - LAT) * KY; return [e * C + n * S, e * S - n * C]; };
export const toLonLat = (x, z) => [LON + (x * C + z * S) / KX, LAT + (x * S - z * C) / KY];

export { bytes };
export const grid = async l => { // unpacks a square of heights and land cover
  const d = new Int16Array(await bytes(l.h)), n = l.n, per = l.per || 5, H = new Float32Array(n * n); let row = 0;
  for (let j = 0; j < n; j++) { let v = row += d[j * n]; H[j * n] = v / per; for (let i = 1; i < n; i++) { v += d[j * n + i]; H[j * n + i] = v / per; } }
  const half = (n - 1) * l.s / 2; return { ...l, H, K: new Uint8Array(await bytes(l.c)), x0: l.cx - half, z0: l.cz - half, x1: l.cx + half, z1: l.cz + half };
};
const L = await Promise.all([...LEVELS, BEARS, TOR, SCHURRE, HEXE, CRAG].map(grid)), AREAS = []; for (const l of L) if (l.s < 20) for (let i = 0; i < l.H.length; i++) l.H[i] = levelled(l.x0 + i % l.n * l.s, l.z0 + Math.floor(i / l.n) * l.s, l.H[i]); else if (l.s === 20) l.H.forEach((h, i) => { l.H[i] = bath(l.x0 + i % l.n * l.s, l.z0 + Math.floor(i / l.n) * l.s, h); }); // AREAS: finer squares further out, loaded when needed (areas.js)
const MINE = await grid(WALL); // the square of the Teufelsmauer (wall.js), finer than all others there
const HEXE_CELLS = new Uint8Array(await bytes(HEXE_MAP)), HIGH = new Int16Array(await bytes(HEXE_TREES)), CRAG_TREES = new Int16Array(await bytes(OAKS)), HOMES = new Int16Array(await bytes(MORE)), TALL = new Int16Array(await bytes(HEIGHTS)); // TALL: surveyed eaves and roof height of each house in decimetres, -1 if unknown, 0 if the house is gone
const levelAt = (x, z, all = true) => { if (all && inWall(x, z)) return MINE; for (let k = L.length + AREAS.length - 1; k >= 0; k--) { const l = k > 1 + AREAS.length ? L[k - AREAS.length] : k > 1 ? AREAS[k - 2] : L[k]; if (x >= l.x0 && x <= l.x1 && z >= l.z0 && z <= l.z1 && !l.out?.(x, z)) return l; } return null; };
const sample = (l, x, z) => { const n = l.n, u = (x - l.x0) / l.s, v = (z - l.z0) / l.s, i = Math.min(n - 2, Math.floor(u)), j = Math.min(n - 2, Math.floor(v)), a = u - i, b = v - j, H = l.H, p = j * n + i;
  return a + b <= 1 ? H[p] + a * (H[p + 1] - H[p]) + b * (H[p + n] - H[p]) : H[p + n + 1] + (1 - a) * (H[p + n] - H[p + n + 1]) + (1 - b) * (H[p + 1] - H[p + n + 1]); };
{ // the bear forest and the Bodetor (every metre), the cliffs of the Hexentanzplatz (every 4 m) and the Roßtrappe (every 2 m) run into the coarser land around them over their last six metres
  const around = L.find(o => o.s === 8), [schurre, hexe, crag] = L.slice(-3), mid = (v, o) => Math.floor((v - o) / 8) * 8 + o + 4;
  crag.out = schurre.out = (x, z) => !!patchAt(around, x, z); // all three leave the banks of the Bode to bed.js
  hexe.out = (x, z) => z < HEXE_AT[2] || z > HEXE_AT[3] || .853 * mid(x, around.x0) + .525 * mid(z, around.z0) > -42 /* the survey data end here */ || !!patchAt(around, x, z);
  hexe.K.forEach((k, i) => { if (!k) hexe.K[i] = around.K[Math.floor((hexe.z0 + Math.floor(i / hexe.m) * 8 + 4 - around.z0) * around.m / (around.z1 - around.z0)) * around.m + Math.floor((hexe.x0 + i % hexe.m * 8 + 4 - around.x0) * around.m / (around.x1 - around.x0))]; });
  for (const l of [schurre, hexe, crag]) { l.bank = []; for (let x = l.x0 + 4; x < l.x1; x += 8) for (let z = l.z0 + 4; z < l.z1; z += 8) if (l.out(x, z) && [[8, 0], [-8, 0], [0, 8], [0, -8], [8, 8], [8, -8], [-8, 8], [-8, -8]].some(([a, b]) => !l.out(x + a, z + b))) l.bank.push([x, z]); }
  for (const l of L.slice(-5)) { const n = l.n; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = l.x0 + i * l.s, z = l.z0 + j * l.s; let e = Math.min(i, l === crag ? n : j, n - 1 - i, l === schurre ? Math.hypot(Math.max(0, x - crag.x0), n - 1 - j ? (n - 1 - j) * l.s : 0) / l.s : n - 1 - j) * l.s / 6; /* the slope of the Schurre and the Roßtrappe share an edge, where both have the same heights */ for (const b of l.bank || []) e = Math.min(e, Math.max(0, Math.abs(b[0] - x) - 4, Math.abs(b[1] - z) - 4) / 6); if (e < 1) l.H[j * n + i] = l.H[j * n + i] * e + sample(around, x, z) * (1 - e); } }
}
export const cliff = L.at(-1), steep = L.at(-2), scree = L.at(-3); // the Roßtrappe, the Hexentanzplatz and the Schurre, for crag.js, hexe.js and schurre.js
const trodden = new Set(); for (const p of SCHURRE_PATHS) for (let i = 2; i < p.length; i += 2) for (let k = 0; k < 4; k++) for (const a of [-1.5, 0, 1.5]) for (const b of [-1.5, 0, 1.5]) trodden.add(Math.round((p[i - 2] + (p[i] - p[i - 2]) * k / 4 + a) / 2) + ',' + Math.round((p[i - 1] + (p[i + 1] - p[i - 1]) * k / 4 + b) / 2)); // the paths there, kept free of trees
// Is this cell of 4 m part of the cliffs below the Hexentanzplatz?
export const onSteep = (x, z) => { const [a, b, c, d] = HEXE_AT; if (x < a || x >= b || z < c || z >= d) return false; const k = Math.floor((z - c) / 4) * (b - a) / 4 + Math.floor((x - a) / 4); return !!(HEXE_CELLS[k >> 3] >> 7 - (k & 7) & 1) && !steep.out(x, z); };
{ // the pit of the power plant and the level garden of the Therme: the finer ground keeps its measured height where the coarser one changes under it
  const l = L.find(o => o.s === 8), near = (x, z) => x > -180 && x < -85 && z > 160 && z < 335, todo = []; for (const p of patches) if (p.level === l.name) for (let k = 0; k < p.nx * p.nz; k++) { const x = l.x0 + p.a * l.s + k % p.nx * p.step, z = l.z0 + p.b * l.s + Math.floor(k / p.nx) * p.step; if (near(x, z)) todo.push([p.D, k, x, z, sample(l, x, z) + p.D[k]]); }
  l.H.forEach((h, i) => { const x = l.x0 + i % l.n * l.s, z = l.z0 + Math.floor(i / l.n) * l.s; if (near(x, z)) l.H[i] = garden(x, z, h); }); for (const [D, k, x, z, y] of todo) D[k] = garden(x, z, pit(x, z, y)) - sample(l, x, z);
}
const join = () => fit(MINE, (x, z) => sample(levelAt(x, z, false), x, z)); join();
// Height of the land at a point, on the drawn surface, with the finer bed and banks of the Bode (bed.js). flatland(): with the level works
// yard of the past, exactly 0 there, at the station and on the railway up to x = 600 m. ground(): as shown now, see relief.js.
export const flatland = (x, z) => { const l = levelAt(x, z); return l ? sample(l, x, z) + fine(l, x, z) : 0; };
export const ground = (x, z) => (relief.real ? today(x, z) : null) ?? flatland(x, z); relief.then = flatland;
export const coarse = sample; // the same without the river, for one level: river.js cuts its bed into it
// Land cover: 1 forest, 2 grass, 3 fields, 4 built-up, 5 bare, 6 water
export const cover = (x, z) => { const l = levelAt(x, z); if (!l) return 2; const t = (l.x1 - l.x0) / l.m, i = Math.min(l.m - 1, Math.floor((x - l.x0) / t)), j = Math.min(l.m - 1, Math.floor((z - l.z0) / t)); return l.K[j * l.m + i]; };
// Lift instances or plain vertices that were built at y = 0 onto the land
export const lift = o => { o.traverse(m => { if (m.isInstancedMesh) { const a = m.instanceMatrix.array; for (let i = 0; i < m.count; i++) a[i * 16 + 13] += ground(a[i * 16 + 12], a[i * 16 + 14]); m.instanceMatrix.needsUpdate = true; } }); return o; };

export const std = (color, o) => new THREE.MeshStandardMaterial({ color, roughness: 1, ...o }), rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const hash = (i, j) => { let h = Math.imul(i, 374761393) + Math.imul(j, 668265263); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
const noise = (x, z) => { const i = Math.floor(x), j = Math.floor(z), a = x - i, b = z - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b); return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v; };
const RGB = h => [h >> 16, h >> 8 & 255, h & 255];
const FOREST = RGB(0x55683a), WOOD = RGB(0x465a32), LAWN = RGB(0x9aa86a), TOWN = RGB(0xa9a682), BARE = RGB(0xa39d8c), WATER = RGB(0x5b93ab), CLIFF = RGB(0x8f8a7e), FIELD = [0xb9b27a, 0xa9b174, 0xc6bb84, 0x93a65f, 0xb4a877].map(RGB);
// The Bode reservoirs in the upper valley were dammed from the 1950s on
const LAKES = (x, z) => { const [a, b] = toLonLat(x, z); return a > 10.83 && a < 10.97 && b > 51.66 && b < 51.765; };

// Open fields north of the Bode on the 1930 photo, wooded or built over today
const OPEN = (x, z) => x > -150 && x < 900 && z < -450 && z > -1700;

function* painting(l, past, old, open, rough) { // in steps, so that a large picture can be spread over several frames; rough: fewer points, for the first picture of the start page; past: before today's houses west of the Bode; old: before the town and the reservoirs
  const near = l.s <= 30, k = rough ? 1 : l.s < 20 ? 4 : near ? 2 : 1, n = l.m * k, t = (l.x1 - l.x0) / n, a = new Uint8Array(n * n * 4), rot = 1.1;
  for (let j = 0; j < n; j++) { if (j % 16 === 15) yield; for (let i = 0; i < n; i++) {
    const x = l.x0 + (i + .5) * t, z = l.z0 + (j + .5) * t, w = near ? 12 : 0, X = x + (hash(i, j) - .5) * w, Z = z + (hash(j, i + 9) - .5) * w;
    const ii = Math.max(0, Math.min(l.m - 1, Math.floor((X - l.x0) / t / k))), jj = Math.max(0, Math.min(l.m - 1, Math.floor((Z - l.z0) / t / k))); let c = l.K[jj * l.m + ii];
    if (near && c <= 2 && (cleared(x, z) || (l.open || opened)(x + (noise(x / 14, z / 14) - .5) * 34, z + (noise(z / 14, x / 14 + 9) - .5) * 34))) c = past ? 1 : 2;
    if (near && c === 4 && past && west(x, z)) c = 1; if (near && c === 4 && old) c = 2; if (near && open && c === 1 && OPEN(x, z)) c = hash(Math.floor((x + z * .3) / 90), Math.floor((z - x * .3) / 160)) < .6 ? 3 : 2; if (near && c === 6) c = 2; if (c === 6 && old && LAKES(x, z)) c = 1;
    let q = c === 1 ? (near && Math.max(Math.abs(x), Math.abs(z)) < 2100 ? FOREST : WOOD) : c === 3 ? FIELD[Math.floor(hash(Math.floor((x * Math.cos(rot) + z * Math.sin(rot)) / (open ? 210 : 420)), Math.floor((z * Math.cos(rot) - x * Math.sin(rot)) / (open ? 60 : 170))) * 5)] : c === 4 ? TOWN : c === 5 ? BARE : c === 6 ? WATER : LAWN, r = 0;
    if (near && c === 1 || near && c === 2) { const h = sample(l, x, z), D = l.s * 1.01, gx = (sample(l, x + D > l.x1 ? x - D : x + D, z) - h) / D, gz = (sample(l, x, z + D > l.z1 ? z - D : z + D) - h) / D; const steep = Math.sqrt(gx * gx + gz * gz); if (steep > .59) /* below that never rock, whatever the noise */ r = Math.max(0, Math.min(1, (steep - .85 + (noise(x / 25, z / 25) - .5) * .5) * 2.6)); }
    const v = .86 + .16 * noise(x / (t * 9), z / (t * 9)) + .1 * hash(i + 3, j), p = (j * n + i) * 4; for (let m = 0; m < 3; m++) a[p + m] = Math.min(255, (q[m] * (1 - r) + CLIFF[m] * r) * v); a[p + 3] = MARK[c]; /* for ground.js */
  } }
  const T = new THREE.DataTexture(a, n, n); T.colorSpace = THREE.SRGBColorSpace; T.magFilter = THREE.LinearFilter; T.minFilter = THREE.LinearMipmapLinearFilter; T.generateMipmaps = true; T.anisotropy = 8; T.needsUpdate = true; return T;
}
const paint = (...a) => { const p = painting(...a); let r; do r = p.next(); while (!r.done); return r.value; };
export const picture = l => painting(l, false, false, false); // today
// Triangles of a square, without the cells that a finer square covers
const cells = (l, child) => { const n = l.n, I = []; for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) { const x = l.x0 + (i + .5) * l.s, z = l.z0 + (j + .5) * l.s, p = j * n + i; if (child.some(c => x > c.x0 && x < c.x1 && z > c.z0 && z < c.z1 && !c.out?.(x, z)) || l.out?.(x, z)) continue; I.push(p, p + n, p + 1, p + 1, p + n, p + n + 1); } return I; };
export function surface(l, child) {
  const n = l.n, P = new Float32Array(n * n * 3), N = new Float32Array(n * n * 3), U = new Float32Array(n * n * 2), H = l.H;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const p = j * n + i, a = H[p + (i < n - 1 ? 1 : 0)] - H[p - (i ? 1 : 0)], b = H[p + (j < n - 1 ? n : 0)] - H[p - (j ? n : 0)], q = 1 / Math.hypot(a, b, 2 * l.s), v = p * 3, u = p * 2; P[v] = l.x0 + i * l.s; P[v + 1] = H[p]; P[v + 2] = l.z0 + j * l.s; N[v] = -a * q; N[v + 1] = 2 * l.s * q; N[v + 2] = -b * q; U[u] = i / (n - 1); U[u + 1] = j / (n - 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setIndex(cells(l, child));
  const o = new THREE.Mesh(g, painted(std(0xffffff), l.s > 30)); o.receiveShadow = l.s <= 30; o.frustumCulled = false; o.renderOrder = 1; /* after trees and houses: hidden ground costs nothing */ return o;
}
// A footpath on rough or steep land: three points across, close together along the way, each as high as the highest land around it, so that no hump shows through. list as for bands()
export function trails(list, m, up, step = 1.2) {
  const v = [], idx = [], high = (x, z) => { let h = -1e9; for (const [a, b] of [[0, 0], [.6, 0], [-.6, 0], [0, .6], [0, -.6]]) h = Math.max(h, ground(x + a, z + b)); return h; };
  for (const [w, ...c] of list) { const P = [[c[0], c[1]]]; for (let i = 2; i < c.length; i += 2) { const n = Math.max(1, Math.ceil(Math.hypot(c[i] - c[i - 2], c[i + 1] - c[i - 1]) / step)); for (let k = 1; k <= n; k++) P.push([c[i - 2] + (c[i] - c[i - 2]) * k / n, c[i - 1] + (c[i + 1] - c[i - 1]) * k / n]); }
    P.forEach((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l * w / 2, nz = (b[0] - a[0]) / l * w / 2, k = v.length / 3; for (const s of [1, 0, -1]) { const x = p[0] + nx * s, z = p[1] + nz * s; v.push(x, high(x, z) + up, z); } if (i) for (const o of [0, 1]) idx.push(k - 3 + o, k + o, k - 2 + o, k - 2 + o, k + o, k + 1 + o); }); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(v.map((_, k) => k % 3 === 1 ? 1 : 0), 3)); g.setIndex(idx); m.polygonOffset = true; m.polygonOffsetFactor = m.polygonOffsetUnits = -2; const o = new THREE.Mesh(g, m); o.receiveShadow = true; return o;
}
// Outline laid over the land. P: [[x, z], …], up: height above the land (0.12 on level ground), step: longest edge of a triangle
//: triangles are split until they follow it
export function sheet(P, m, up, step) {
  const v = drape(THREE.ShapeUtils.triangulateShape(P.map(p => new THREE.Vector2(...p)), []).map(t => t.map(i => P[i])), up, step), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(v, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(v.length).map((_, k) => k % 3 === 1 ? 1 : 0), 3)); const o = new THREE.Mesh(g, m); o.receiveShadow = true; return o;
}
export function drape(T, up, step, height = ground, loose = 0) { // T: triangles of [x, z]; loose: longer edges may stay where the land is even to this many metres
  const long = (a, b) => { const l = Math.hypot(a[0] - b[0], a[1] - b[1]); if (l <= (step || (levelAt(a[0], a[1])?.s < 8 || levelAt(b[0], b[1])?.s < 8 ? 6 : 24))) return 0; if (!loose || l > 4 * step) return l; for (const p of [a, b]) p[2] ??= height(p[0], p[1]); return Math.abs(height((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) - (a[2] + b[2]) / 2) > loose ? l : 0; };
  const todo = T.slice(), done = []; while (todo.length) { const t = todo.pop(), size = [0, 1, 2].map(i => Math.hypot(t[i][0] - t[(i + 1) % 3][0], t[i][1] - t[(i + 1) % 3][1])), k = size.indexOf(Math.max(...size)); if (!long(t[0], t[1]) && !long(t[1], t[2]) && !long(t[2], t[0])) { done.push(t); continue; } const a = t[k], b = t[(k + 1) % 3], c = t[(k + 2) % 3], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; todo.push([a, m, c], [m, b, c]); } // always the longest edge, so that thin triangles stay few
  T = done.map(t => (t[1][0] - t[0][0]) * (t[2][1] - t[0][1]) - (t[1][1] - t[0][1]) * (t[2][0] - t[0][0]) > 0 ? [t[0], t[2], t[1]] : t); // face up
  const v = new Float32Array(T.length * 9); let i = 0; for (const t of T) for (const p of t) { const h = p[2] ?? height(p[0], p[1]); v.set([p[0], h + (Math.abs(h) < .01 ? .12 : up), p[1]], i); i += 3; }
  return v;
}
// Bands along lines: roads, railway, brooks. list: [width, x, z, x, z …]
export function bands(list, m, up) {
  const v = [], idx = [];
  for (const [w, ...c] of list) { const P = []; for (let i = 0; i < c.length; i += 2) { if (i) { const n = Math.ceil(Math.hypot(c[i] - c[i - 2], c[i + 1] - c[i - 1]) / Math.min(9, levelAt(c[i], c[i + 1])?.s || 9)); for (let k = 1; k <= n; k++) P.push([c[i - 2] + (c[i] - c[i - 2]) * k / n, c[i - 1] + (c[i + 1] - c[i - 1]) * k / n]); } else P.push([c[0], c[1]]); }
    const wet = P.map(p => { const o = onRiver(...p); return o && o.d < 2.5 ? o : null; }), Y = P.map(p => ground(...p)); // a bridge: straight from bank to bank, clear of the water
    for (let i = 0; i < P.length; i++) if (wet[i]) { let j = i; while (wet[j + 1]) j++; const clear = k => line.y[wet[k].i] + 1.8, a = Y[i - 1] ?? Y[j + 1] ?? clear(i), b = Y[j + 1] ?? a; for (let k = i; k <= j; k++) Y[k] = Math.max(a + (b - a) * (k - i + 1) / (j - i + 2), clear(k)); i = j; }
    P.forEach((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l * w / 2, nz = (b[0] - a[0]) / l * w / 2, k = v.length / 3; for (const s of [1, -1]) { const x = p[0] + nx * s, z = p[1] + nz * s, h = wet[i] ? Y[i] : ground(x, z); v.push(x, h + (Math.abs(h) < .01 ? .09 : up), z); } if (i) idx.push(k - 2, k, k - 1, k - 1, k, k + 1); }); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(v.map((_, k) => k % 3 === 1 ? 1 : 0), 3)); g.setIndex(idx); m.polygonOffset = true; m.polygonOffsetFactor = m.polygonOffsetUnits = -2; const o = new THREE.Mesh(g, m); o.receiveShadow = true; return o;
}
const inside = (P, x, z) => { const b = P.frame ||= [0, 1].flatMap(k => [Math.min(...P.map(p => p[k])), Math.max(...P.map(p => p[k]))]); if (x < b[0] || x > b[1] || z < b[2] || z > b[3]) return false; let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };

// Park, station and hotel grounds: their trees are placed in park.js and app.js
const TENDED = [[-160, 40], [-160, 110], [-95, 175], [-85, 270], [-40, 360], [95, 370], [175, 345], [210, 245], [290, 245], [290, 20]];
// Squares of 4 m that today's streets cover: no tree stands there
const street = new Set(); export const onStreet = (x, z) => street.has(Math.round(x / 4) + ',' + Math.round(z / 4));
for (const [w, ...p] of ROADS) if (w >= 5) for (let i = 2; i < p.length; i += 2) { const dx = p[i] - p[i - 2], dz = p[i + 1] - p[i - 1], n = Math.ceil(Math.hypot(dx, dz) / 3), e = w / 2 + 1; for (let k = 0; k <= n; k++) for (const u of [-e, 0, e]) for (const v of [-e, 0, e]) street.add(Math.round((p[i - 2] + dx * k / n + u) / 4) + ',' + Math.round((p[i - 1] + dz * k / n + v) / 4)); }
// Woods, dense near the works and in larger clumps further out, in blocks so that hidden ones are skipped.
// Near Thale each tree has its measured height and place and the kind that satellites saw there (woods-map.js). Without that map kinds are
// assumed, with more conifers on the high ground.
function woods(small) {
  const all = new THREE.Group(), young = new THREE.Group(), later = new THREE.Group(), gone = new THREE.Group() /* conifers lost by 2024 (clearings.js) */, rn = rng(411), homes = WESTSIDE.map(P => { const x = P.reduce((s, p) => s + p[0], 0) / P.length, z = P.reduce((s, p) => s + p[1], 0) / P.length; return [x, z, Math.max(...P.map(p => Math.hypot(p[0] - x, p[1] - z))) + 8]; });
  const before = { hexe: new THREE.Group(), ross: new THREE.Group() }; // trees that had to go when a lift was built
  const lists = [0, 1, 2, 3, 4, 5].map(() => [[], []]); // each: near the works (casts shadows), further out
  for (let i = 0; i < ZOO_TREES.length; i += 3) { const [x, z, h] = [0, 1, 2].map(k => ZOO_TREES[i + k] / 10); lists[0][0].push([x, z, h, hash(i, 7) < .55 ? 'beech' : 'oak', Math.min(12.5, 3 + h * .4)]); } // the Tierpark: each tree at its measured place and height
  const crag = CRAG_TREES; for (let i = 0; i < crag.length; i += 4) { const h = crag[i + 2] / 10, q = hash(i, 5); lists[0][0].push([cliff.x0 + crag[i] / 5, cliff.z0 + crag[i + 1] / 5, h, q < .62 ? 'oak' : q < .84 ? 'birch' : 'beech', crag[i + 3] / 10]); } // the same for the Roßtrappe, kinds assumed
  const foot = new Map(), stands = (x, z) => foot.get(x + ',' + z) ?? ground(x, z); // on the cliffs below the Hexentanzplatz each tree brings its own height, as the ground is steeper than its grid
  for (let i = 0; i < HIGH.length; i += 5) { const x = HEXE_AT[0] + HIGH[i] / 5, z = HEXE_AT[2] + HIGH[i + 1] / 5, h = HIGH[i + 2] / 10, q = hash(i, 9); if (!onSteep(x, z)) continue; foot.set(x + ',' + z, HIGH[i + 4] / 10); const under = underLift(x, z, HIGH[i + 4] / 10 + h); lists[under === 'hexe' ? 3 : 0][0].push([x, z, h, q < .5 ? 'oak' : q < .7 ? 'birch' : q < .97 ? 'beech' : 'spruce', HIGH[i + 3] / 10]); }
  const bode = []; for (let i = 0; i < RIVER.length; i++) { const a = RIVER[i], b = RIVER[(i + 1) % RIVER.length], n = Math.ceil(Math.hypot(a[0] - b[0], a[1] - b[1]) / 8); for (let k = 0; k < n; k++) bode.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); } const wet = new Set(bode.flatMap(p => [-1, 0, 1].flatMap(i => [-1, 0, 1].map(j => Math.round(p[0] / 8 + i) + ',' + Math.round(p[1] / 8 + j)))));
  // rows: spacing, from, to (metres from the works), mean tree height where none is measured. The outer rows stand wider apart, with broader crowns.
  // the steps that fill the groups; they take a while, so the start page runs them after the first picture (see world.js)
  const used = new Set(), rows = [[10, 0, 1250, 19], [15, 1250, 2100, 19], [20, 2100, 3200, 19]].map(([d, r0, r1, h0], ring) => function* () { if (small) d *= 1.3; let n = 0; for (let gx = -r1; gx < r1; gx += d) { if (n++ % 4 === 3) yield; for (let gz = -r1; gz < r1; gz += d) { let x = gx + rn() * d * .8, z = gz + rn() * d * .8; const m = Math.max(Math.abs(x), Math.abs(z)), s = .78 + rn() * .45; if (m < r0 || m > r1) continue;
    const spot = treeAt(x, z), t = spot?.tree; if (t) { if (used.has(spot.key)) continue; used.add(spot.key); x = t.x; z = t.z; }
    const c = cover(x, z), w = west(x, z), y = ground(x, z); if (Math.abs(flatland(x, z)) < .01 && !w || wet.has(Math.round(x / 8) + ',' + Math.round(z / 8)) || inWall(x, z) || inside(RIVER, x, z) || Math.abs((x + 164) * -.438 + (z + 88) * .899) < 52 && Math.abs((x + 164) * .899 + (z + 88) * .438) < 17) continue;
    if (inside(TENDED, x, z) || clear(x, z) || levelAt(x, z) === cliff || onSteep(x, z) || trodden.has(Math.round(x / 2) + ',' + Math.round(z / 2))) continue; const water = onRiver(x, z); if (water && water.d < 5) continue; const steep = ring < 2 ? Math.hypot(ground(x + 8, z) - y, ground(x, z + 8) - y) / 8 : 0; if (steep > .95 && rn() < .75) continue;
    const h = w && homes.some(q => Math.hypot(q[0] - x, q[1] - z) < q[2]), lost = t ? t.lost && (c <= 2 || c === 5) : !spot && c <= 2 && cleared(x, z), list = (t ? (c <= 2 || c === 5) && !t.lost || lost && c === 1 : c === 1 && !spot) && !h ? OPEN(x, z) ? 2 : 0 : w && x > -700 && (c === 4 || h) ? 1 : -1;
    if (lost && c !== 1 && !h && !onStreet(x, z) && !inZoo(x, z)) { const o = { x, z, h: t?.h || TYPICAL * s }; for (const q of ring === 2 ? [o, ...beside(o)] : [o]) lists[5][ring ? 1 : 0].push([q.x, q.z, q.h, 'spruce', Math.min(q.h * .45, d * .62 * (ring < 2 ? s : 1))]); } // open on the land cover map of 2021 already
    if (list < 0) continue;
    const high = Math.max(0, y - 80), any = rn() < .08 + high / 480 ? 'spruce' : steep > .7 && rn() < .4 || rn() < .06 ? 'birch' : rn() < .62 - high / 700 ? 'oak' : 'beech', k = lost && list === 0 ? 'spruce' : t && list !== 1 ? t.kind : any, slim = k === 'spruce' || k === 'larch', tall = list !== 1 && t?.h || (lost ? TYPICAL * s : h0 * s * (steep > .5 ? .72 : 1) * (k === 'spruce' ? 1.12 : k === 'birch' ? .85 : 1));
    if (onStreet(x, z) || inZoo(x, z)) continue; const lift = list === 0 && underLift(x, z, y + tall); if (list === 1 && underLift(x, z, y + tall)) continue;
    const to = lists[lift ? lift === 'hexe' ? 3 : 4 : lost && list === 0 ? 5 : list][ring ? 1 : 0], wide = Math.max(slim ? 0 : tall * .42, Math.min(tall * (slim ? .45 : ring ? 1.2 : .85), d * (slim ? .62 : k === 'birch' ? .72 : 1.05) * (ring < 2 ? s : 1))); to.push([x, z, tall, k, wide]); if (slim && t && ring === 2) for (const o of beside({ x, z, h: tall })) if (!onStreet(o.x, o.z)) to.push([o.x, o.z, o.h, k, wide]); } } });
  const plant = lists.flatMap((l, i) => l.map((t, far) => () => { if (t.length) [all, young, later, before.hexe, before.ross, gone][i].add(far ? forest(t, ground, { shadow: false }) : settle(forest(t, stands))); }));
  all.add(young, later, before.hexe, before.ross, gone, stand);
  let there = false, asked = false; const ready = () => { if (!asked) { asked = true; fetchWoods().then(() => { there = true; }); } return there; }, rest = [...rows, ...plant]; for (const f of rest) f.ready = ready; // the map of the trees is fetched when their turn comes
  return { all, young, later, gone, before, rest };
}
// Houses further out, from today's outlines: position, size and most heights are real, colours and dates are assumed
function outskirts() {
  const wallG = new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0), s = new THREE.Shape([[-.5, 0], [.5, 0], [0, 1]].map(p => new THREE.Vector2(...p))), roofG = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }).translate(0, 0, -.5).rotateY(Math.PI / 2), rn = rng(1938), sets = {}, M = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), c = new THREE.Color(), W = [0xe9dec8, 0xdccdb0, 0xd4c8b6, 0xe6dbcf, 0xc9b592], R = [0x9e5140, 0x8c4638, 0xa65d44, 0x744740, 0x565e66], since = [1686, 1862, 1912, 1930, 1985], share = [.05, .1, .34, .7, .95], g = new THREE.Group();
  for (let i = 0; i < HOMES.length; i += 5) { const [x, z, w10, d10, a] = HOMES.subarray(i, i + 5), w = w10 / 10, d = d10 / 10, A = w * d, slab = w > 34 && d < 17, big = A > 400, v = rn(); if (x > 2150 && z > 2350 /* Stecklenberg: areas.js */ || Math.hypot(x + 573, z - 1025) < 5 || Math.hypot(x + 518, z - 859) < 8 || taken(x, z) || TALL[i / 5 * 2] === 0) continue; /* top station: lifts.js; a pylon that the map data takes for a house */ let y = slab || big ? 1985 : since[Math.max(0, share.findIndex(k => v <= k))] || 1985; if (v > .95) y = 1994; if (x < 600 && z < -430 && y < 1950) y = 1950; if (west(x, z) && x > -650) y = 2026; (sets[y] ||= []).push([x, z, w, d, a / 1000, ...(TALL[i / 5 * 2] > 0 ? [TALL[i / 5 * 2] / 10, !TALL[i / 5 * 2 + 1], TALL[i / 5 * 2 + 1] / 10] : [slab ? 15 : big ? 7.5 : A < 55 ? 2.8 : 5.6 + v, slab || big, d * .42]), TALL[i / 5 * 2] > 0 ? Math.floor(x / 3200) + '_' + Math.floor(z / 3200) : 'unknown']); }
  for (const y in sets) for (const part of new Set(sets[y].map(h => h[8]))) { const l = sets[y].filter(h => h[8] === part), pit = l.filter(h => !h[6]), wall = new THREE.InstancedMesh(wallG, std(0xffffff), l.length), roof = new THREE.InstancedMesh(roofG, std(0xffffff), pit.length || 1); roof.count = pit.length; const set = (o, i, [x, z, w, d, a], y0, h, e, col) => { M.compose(new THREE.Vector3(x, ground(x, z) + y0, z), q.setFromAxisAngle(up, a), new THREE.Vector3(w + e, h, d + e)); o.setMatrixAt(i, M); o.setColorAt(i, c.setHex(col)); };
    l.forEach((h, i) => set(wall, i, h, -3, h[5] + 3, 0, h[6] ? 0xd3cec2 : W[Math.floor(rn() * 5)])); pit.forEach((h, i) => set(roof, i, h, h[5], h[7], .8, R[Math.floor(rn() * 5)])); const u = new THREE.Group(); u.add(wall, roof); u.userData = { y: +y, part }; g.add(u); }
  return g;
}
// Small outcrops mapped in OpenStreetMap. Those near the works stand 8 to 16 m above the smoothed ground, measured in the laser scan (tools/heights); the other heights are assumed. The Teufelsmauer itself is in wall.js.
function ribs() {
  const geos = ROCKS.filter(r => !inWall(r[0], r[1]) && !['tor', 'schurre', 'hexe', 'crag'].includes(levelAt(r[0], r[1]).name) /* bodetor.js, schurre.js, hexe.js, crag.js */).map((r, k) => { const P = []; for (let i = 0; i < r.length; i += 2) P.push(new THREE.Vector2(r[i], -r[i + 1])); const A = Math.abs(THREE.ShapeUtils.area(P)), big = A > 900, near = Math.max(Math.abs(r[0]), Math.abs(r[1])) < 3190, top = near ? r[0] < -730 && r[1] > 700 ? 17 : 9 : big ? 17 : 6, g = new THREE.ExtrudeGeometry(new THREE.Shape(P), { depth: 1, steps: 2, bevelEnabled: false }); g.rotateX(-Math.PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = p.getY(i); p.setY(i, ground(x, z) + (y < .01 ? -6 : y * top * (.45 + .9 * noise(x / 9 + k, z / 9)))); } g.deleteAttribute('uv'); g.computeVertexNormals(); return g; });
  const o = new THREE.Mesh(mergeGeometries(geos), std(0xa79c86, { flatShading: true })); o.castShadow = true; return o;
}
const PLACES = [['Brocken 1141 m', 10.6156, 51.7991, 90], ['Hexentanzplatz 454 m', 11.0252, 51.7328, 55], ['Roßtrappe 403 m', 11.0187, 51.7352, 45], ['Teufelsmauer', 11.0835, 51.7577, 50], ['Viktorshöhe', 11.0689, 51.6836, 60], ['Quedlinburg', 11.147, 51.789, 60], ['Blankenburg', 10.955, 51.79, 60], ['Halberstadt', 11.05, 51.895, 80]];
const css = k => getComputedStyle(document.documentElement).getPropertyValue(k).trim();
function names() {
  const g = new THREE.Group(); for (const [t, lon, lat, up] of PLACES) { const c = document.createElement('canvas'), q = c.getContext('2d'), f = '600 34px Barlow, system-ui, sans-serif'; q.font = f; const w = Math.ceil(q.measureText(t).width) + 28; c.width = w; c.height = 78; q.font = f; q.fillStyle = css('--thale-white'); q.beginPath(); q.roundRect(0, 0, w, 50, 8); q.fill(); q.fillRect(w / 2 - 1.5, 50, 3, 28); q.fillStyle = css('--thale-forest'); q.textAlign = 'center'; q.fillText(t, w / 2, 37); const T = new THREE.CanvasTexture(c); T.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: T, sizeAttenuation: false, fog: false, transparent: true, toneMapped: false })); s.center.set(.5, 0); const k = .017; s.scale.set(k * w / 50, k * 78 / 50, 1); const [x, z] = toWorld(lon, lat); s.position.set(x, ground(x, z) + up, z); s.name = t; g.add(s); }
  return g;
}

// Strips that close the step between the outer edge of a square and the coarser land around it, one for each 3.2 km of the edge.
// Each comes with a point outside, to hide it when a finer square (areas.js) lies there. The two surfaces meet there without a step.
function hem(l, around) {
  const T = 3200, m = std(0x7f8f5a, { side: THREE.DoubleSide }), out = [];
  for (const [nx, nz] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) for (let from = l.x0; from < l.x1; from += T) {
    const v = [], idx = [], k = T / l.s, at = t => nx ? [nx < 0 ? l.x0 : l.x1, t] : [t, nz < 0 ? l.z0 : l.z1];
    for (let q = 0; q <= k; q++) { const [x, z] = at(from + q * l.s), n = q * 2; v.push(x, sample(l, x, z), z, x, sample(around, x, z), z); if (q) idx.push(n - 2, n, n - 1, n - 1, n, n + 1); }
    const g = new THREE.BufferGeometry(), [x, z] = at(from + T / 2); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(idx); g.computeVertexNormals(); out.push([new THREE.Mesh(g, m), x + nx * 50, z + nz * 50]);
  }
  return out;
}
// Roads as plain bands, in squares of 3.2 km: streets.js draws the detailed ones near the camera and then hides these
function simple(list, m) {
  const by = new Map(), g = new THREE.Group(); for (const [w, ...c] of list) { let at = null, run = null; for (let i = 2; i < c.length; i += 2) { const k = Math.floor((c[i] + c[i - 2]) / 6400) + '_' + Math.floor((c[i + 1] + c[i - 1]) / 6400); if (k !== at) { run = [w, c[i - 2], c[i - 1]]; at = k; (by.get(k) || by.set(k, []).get(k)).push(run); } run.push(c[i], c[i + 1]); } }
  for (const [k, l] of by) { const o = bands(l, m, .4); plain(k, o); g.add(o); } return g;
}

export function landscape(small) {
  const g = new THREE.Group(), land = L.map((l, k) => { const o = surface(l, [...L.slice(k + 1), ...HOLES]); g.add(o); return o; }), tex = {};
  const blue = std(0x5b93ab, { roughness: .5, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), pair = a => { const o = []; for (let i = 0; i < a.length; i += 2) o.push([a[i], a[i + 1]]); return o; };
  const ponds = new THREE.Group(); WATERS.forEach(([r, ...c]) => { if (!r) ponds.add(sheet(pair(c), blue, .4)); }); g.add(ponds); // the Bode: river.js
  const big = simple(ROADS.filter(r => r[0] >= 6), std(0x9c9b97)), streets = simple(ROADS.filter(r => r[0] >= 5 && r[0] < 6 && !(r[1] === 623 && r[2] === -367) /* friedensbruecke.js */), std(0xaaa79f)), tracks = bands(ROADS.filter(r => r[0] < 5), std(0xb9ab88), .35), rail = bands(RAILS2.map(l => [4, ...l]), std(0x6f675e), .5); g.add(big, streets, tracks, rail); for (const o of [big, streets, tracks, rail]) settle(o);
  const skirts = hem(L[2], L[1]); for (const [o] of skirts) land[2].add(o);
  const { all, young, later, gone, before, rest } = woods(small), homes = settle(outskirts()), tags = names(), field = surface(MINE, [BODE]), rocks = wall(field, ground, cover); field.material.map = paint(MINE, false, false, false, true); let grown; const wooded = new Promise(r => { grown = r; }), last_ = () => grown(); last_.ready = rest.at(-1).ready; rest.push(last_, function* () { field.material.map = yield* painting(MINE, false, false, false); }); g.add(all, homes, ribs(), rocks, tags);
  // sky: paler towards the horizon
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: { a: { value: new THREE.Color() }, b: { value: new THREE.Color() } }, vertexShader: 'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 a,b;varying vec3 v;void main(){gl_FragColor=vec4(mix(a,b,smoothstep(0.,.55,normalize(v).y)),1.);\n#include <colorspace_fragment>\n}' })); dome.renderOrder = -9; dome.frustumCulled = false; dome.scale.setScalar(5000); dome.onBeforeRender = (r, s, cam) => { dome.position.copy(cam.position); dome.updateMatrixWorld(); dome.modelViewMatrix.multiplyMatrices(cam.matrixWorldInverse, dome.matrixWorld); }; g.add(dome);
  let dug = false, last = [], shown = 2026, opened = true; const rough = new Set(), detailed = new Set(), this_ = { g, tags, rest,
    wooded, // resolves once the woods are planted
    lost(on) { gone.visible = on || shown < 2026; stir(); }, // the conifers that are gone today stand again, without changing the year
    // Simple houses of today; areas.js puts the surveyed ones of a square in their place
    simple(part, off) { if (part) off ? detailed.add(part) : detailed.delete(part); homes.children.forEach(h => h.visible = opened && shown >= h.userData.y && !(shown === 2026 && detailed.has(h.userData.part))); },
    // Paints the ground coarsely at first. Returns the steps that make it fine again, one for each level
    quick() { return L.flatMap((l, k) => l.s > 30 ? [] : (rough.add(k), function* () { if (last[0] === 2026) tex[k + ':0'] ||= yield* painting(l, false, false, false); rough.delete(k); this_.year(...last); })); }, rocks, levels: L.map((l, k) => ({ l, mesh: land[k] })),
    year(y, open, labels) { // open: false while a hall is opened up
      last = [y, open, labels]; show(y >= FROM); stir(); g.visible = true; const past = y < 2026, old = y < 1880, open30 = y < 1950, key = +past + 2 * +old + 4 * +open30; land.forEach((o, k) => { o.visible = open || L[k].s <= 30; const id = L[k].s <= 30 ? key : 8 + +(y < 1959) + 2 * +open30, r = rough.has(k), n = k + ':' + id + (r ? 'r' : ''), t = tex[n] ||= paint(L[k], past, L[k].s <= 30 ? old : y < 1959, open30, r); if (o.material.map !== t) { const first = !o.material.map; o.material.map = t; if (first) o.material.needsUpdate = true; } });
      young.visible = gone.visible = past; later.visible = !open30; shown = y; opened = open; this_.simple(); streets.visible = open && y >= 1912; big.visible = open && y >= 1800; tracks.visible = open; rail.visible = y >= 1862; all.visible = rocks.visible = open; before.hexe.visible = y < LIFT_FROM.hexe; before.ross.visible = y < LIFT_FROM.ross; this_.also?.(y, open); tags.visible = open && labels; ponds.visible = y >= 1900; },
    sky(low, high) { dome.material.uniforms.a.value.set(low); dome.material.uniforms.b.value.set(high); },
    ramp: null, // called with the lowered heights of a photo view (river.js does the same to its bed)
    also: null, // called with every change of year, for what moves (motion.js)
    areas(list, drawn = list) { AREAS.splice(0, AREAS.length, ...list); skirts.forEach(([o, x, z]) => { o.visible = !drawn.some(d => x > d.x0 && x < d.x1 && z > d.z0 && z < d.z1); }); land[1].geometry.setIndex(cells(L[1], [L[2], ...HOLES, ...drawn])); join(); rocks.rim(MINE); }, // squares of finer land; the drawn ones take the place of the 80 m grid
    coarse: (x, z) => sample(L[1], x, z),
    solid: [], // further groups to cut open in photo views
    leafy: [], // those of them that are trees
    // Keeps the camera above the land
    keep(cam, low = 4) { if (dug) dig(null); const y = ground(cam.position.x, cam.position.z) + low; if (cam.position.y < y) cam.position.y = y; },
    // Photo views: a fitted camera can lie inside the hillside. Then the slope in front of it is lowered to a ramp, and the trees and houses on it are hidden.
    open(cam) { const p = cam.position, y = p.y - ground(p.x, p.z); if (dug) dig(null); if (y < 1) dig(cam); else if (y < 16) thin(cam); } };
  // A camera just above the ground: only the trees that would block the lens are hidden
  function thin(cam) {
    const p = cam.position, f = cam.getWorldDirection(new THREE.Vector3()), d = new THREE.Vector3(); let far = 1; cam.updateMatrixWorld(); dug = true;
    for (let u = -1; u <= 1; u += .25) for (let v = -.7; v <= .3; v += .1) { d.set(u, v, .5).unproject(cam).sub(p).normalize(); for (let s = 5; s < 430; s += 6) { const y = p.y + d.y * s, g = ground(p.x + d.x * s, p.z + d.z * s); if (g > y) break; if (g + 26 > y) far = Math.max(far, s * d.dot(f) + 6); } }
    changed(); const planes = [new THREE.Plane().setFromNormalAndCoplanarPoint(f, p.clone().addScaledVector(f, far))]; for (const q of [all, ...this_.leafy]) q.traverse(m => { if (m.material) { m.material.clippingPlanes = planes; m.material.clipShadows = true; } });
  }
  function dig(cam) {
    changed(); const D = 430; let planes = null; dug = !!cam; const p = cam && cam.position, f = cam && cam.getWorldDirection(new THREE.Vector3()).setY(0).normalize(), top = cam && p.y - 24;
    const low = cam ? (x, y, z) => { const t = (x - p.x) * f.x + (z - p.z) * f.z; return t < D && t > -500 ? Math.min(y, Math.max(0, top - top / D * t)) : y; } : (x, y) => y; this_.ramp?.(low);
    L.forEach((l, n) => { if (l.s > 20) return; const a = land[n].geometry.attributes.position; for (let i = 0; i < l.H.length; i++) a.array[i * 3 + 1] = low(a.array[i * 3], l.H[i], a.array[i * 3 + 2]); a.needsUpdate = true; });
    if (cam) planes = [new THREE.Plane().setFromNormalAndCoplanarPoint(f, p.clone().addScaledVector(f, D))];
    for (const q of [big, streets, tracks, all, homes, ...this_.solid, ...this_.leafy]) q.traverse(m => { if (m.material) { m.material.clippingPlanes = planes; m.material.clipShadows = true; } });
  }
  return this_;
}
