// The finer ground along the Bode, from Treseburg to below Thale: the river's bed and banks from the 1 m laser scan, as differences
// to the terrain that terrain.js draws (0 along the outer edge). terrain.js adds fine() to its heights; river.js draws the surface.
// Baked by tools/river-bake/bake.py. This file imports nothing from the landscape, so that terrain.js can use it.
import { PATCHES, LINE, ARM } from './bode-data.js';

const bytes = async s => new Response(new Blob([Uint8Array.from(atob(s), c => c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer();
// Patches: whole cells of a terrain level (a, b = first column and row), each cut into steps of 1, 2 or 4 m
export const patches = await Promise.all(PATCHES.map(async p => {
  const d = new Int16Array(await bytes(p.q)), D = new Float32Array(d.length), cells = new Int16Array(await bytes(p.cells)); for (let j = 0; j < p.nz; j++) { let v = 0; for (let i = 0; i < p.nx; i++) D[j * p.nx + i] = (v += d[j * p.nx + i]) / 10; }
  return { level: p.level, step: p.step, a: p.a, b: p.b, nx: p.nx, nz: p.nz, D, cells };
}));
// Courses: x, z, half width, water level and depth every 4 m, downstream. The river has the points 0 to n - 1. The side arm past the
// leisure park at the lifts (it leaves the river there and comes back 400 m further down) follows from arm.from on.
const raw = [new Int16Array(await bytes(LINE)), new Int16Array(await bytes(ARM))], n = raw[0].length / 5, all = n + raw[1].length / 5;
const col = (k, u) => { const o = new Float32Array(all); let at = 0; for (const r of raw) { const m = r.length / 5; let v = 0; for (let i = 0; i < m; i++) o[at++] = (v += r[k * m + i]) * u; } return o; };
export const line = { n, step: 4, x: col(0, .1), z: col(1, .1), w: col(2, .1), y: col(3, .05), d: col(4, .05) }, arm = { from: n, n: all - n };

const maps = {}; // per level: which patch lies in a cell
for (const [k, p] of patches.entries()) for (let i = 0; i < p.cells.length; i += 2) ((maps[p.level] ||= new Map()).set((p.a + p.cells[i]) * 4096 + p.b + p.cells[i + 1], k));
export const patchAt = (l, x, z) => { const m = maps[l.name]; if (!m) return null; const k = m.get(Math.floor((x - l.x0) / l.s) * 4096 + Math.floor((z - l.z0) / l.s)); return k === undefined ? null : patches[k]; };
// Difference to the height of level l at a point
export function fine(l, x, z) {
  const p = patchAt(l, x, z); if (!p) return 0; const u = (x - l.x0 - p.a * l.s) / p.step, v = (z - l.z0 - p.b * l.s) / p.step, i = Math.min(p.nx - 2, Math.floor(u)), j = Math.min(p.nz - 2, Math.floor(v)), a = u - i, b = v - j, D = p.D, q = j * p.nx + i;
  return a + b <= 1 ? D[q] + a * (D[q + 1] - D[q]) + b * (D[q + p.nx] - D[q]) : D[q + p.nx + 1] + (1 - a) * (D[q + p.nx] - D[q + p.nx + 1]) + (1 - b) * (D[q + 1] - D[q + p.nx + 1]);
}
// Course points in squares of 32 m, to find the nearest one quickly
const near = [new Map(), new Map()], close = [new Set(), new Set()]; /* close: squares with a point in them or beside them */ for (let i = 0; i < all; i++) { const m = near[+(i >= n)], k = Math.floor(line.x[i] / 32) * 4096 + Math.floor(line.z[i] / 32); if (m.has(k)) m.get(k).push(i); else { m.set(k, [i]); for (const a of [-4096, 0, 4096]) for (const b of [-1, 0, 1]) close[+(i >= n)].add(k + a + b); } }
function beside(w, x, z, from, to) {
  const a = Math.floor(x / 32), b = Math.floor(z / 32); if (!close[w].has(a * 4096 + b)) return null; const m = near[w]; let best = 1e9, at = -1; for (let i = a - 1; i <= a + 1; i++) for (let j = b - 1; j <= b + 1; j++) for (const k of m.get(i * 4096 + j) || []) { const q = (line.x[k] - x) ** 2 + (line.z[k] - z) ** 2; if (q < best) { best = q; at = k; } }
  if (at < 0) return null; let d = Math.sqrt(best); for (const o of [at - 1, at + 1]) if (o >= from && o < to) { const ux = line.x[o] - line.x[at], uz = line.z[o] - line.z[at], t = Math.max(0, Math.min(1, ((x - line.x[at]) * ux + (z - line.z[at]) * uz) / (ux * ux + uz * uz || 1))); d = Math.min(d, Math.hypot(line.x[at] + ux * t - x, line.z[at] + uz * t - z)); }
  return { i: at, d: d - line.w[at] };
}
// Where a point lies on the river or its side arm: { i: course point, d: metres from the edge of the water, negative inside }, or null if further than about 30 m
export function onRiver(x, z) { const a = beside(0, x, z, 0, n), b = beside(1, x, z, n, all); return a && b ? a.d <= b.d ? a : b : a || b; }
