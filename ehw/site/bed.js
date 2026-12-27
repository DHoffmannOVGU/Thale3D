// The finer ground along the Bode, from Treseburg to below Thale: the river's bed and banks from the 1 m laser scan, as differences
// to the terrain that terrain.js draws (0 along the outer edge). terrain.js adds fine() to its heights; river.js draws the surface.
// Baked by tools/river-bake/bake.py. This file imports nothing from the landscape, so that terrain.js can use it.
import { PATCHES, LINE } from './bode-data.js';

const bytes = async s => new Response(new Blob([Uint8Array.from(atob(s), c => c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer();
// Patches: whole cells of a terrain level (a, b = first column and row), each cut into steps of 1, 2 or 4 m
export const patches = await Promise.all(PATCHES.map(async p => {
  const d = new Int16Array(await bytes(p.q)), D = new Float32Array(d.length), cells = new Int16Array(await bytes(p.cells)); for (let j = 0; j < p.nz; j++) { let v = 0; for (let i = 0; i < p.nx; i++) D[j * p.nx + i] = (v += d[j * p.nx + i]) / 10; }
  return { level: p.level, step: p.step, a: p.a, b: p.b, nx: p.nx, nz: p.nz, D, cells };
}));
// Course: x, z, half width, water level and depth every 4 m, downstream
const raw = new Int16Array(await bytes(LINE)), n = raw.length / 5, col = (k, u) => { const o = new Float32Array(n); let v = 0; for (let i = 0; i < n; i++) o[i] = (v += raw[k * n + i]) * u; return o; };
export const line = { n, step: 4, x: col(0, .1), z: col(1, .1), w: col(2, .1), y: col(3, .05), d: col(4, .05) };

const maps = {}; // per level: which patch lies in a cell
for (const [k, p] of patches.entries()) for (let i = 0; i < p.cells.length; i += 2) ((maps[p.level] ||= new Map()).set((p.a + p.cells[i]) * 4096 + p.b + p.cells[i + 1], k));
export const patchAt = (l, x, z) => { const m = maps[l.name]; if (!m) return null; const k = m.get(Math.floor((x - l.x0) / l.s) * 4096 + Math.floor((z - l.z0) / l.s)); return k === undefined ? null : patches[k]; };
// Difference to the height of level l at a point
export function fine(l, x, z) {
  const p = patchAt(l, x, z); if (!p) return 0; const u = (x - l.x0 - p.a * l.s) / p.step, v = (z - l.z0 - p.b * l.s) / p.step, i = Math.min(p.nx - 2, Math.floor(u)), j = Math.min(p.nz - 2, Math.floor(v)), a = u - i, b = v - j, D = p.D, q = j * p.nx + i;
  return a + b <= 1 ? D[q] + a * (D[q + 1] - D[q]) + b * (D[q + p.nx] - D[q]) : D[q + p.nx + 1] + (1 - a) * (D[q + p.nx] - D[q + p.nx + 1]) + (1 - b) * (D[q + 1] - D[q + p.nx + 1]);
}
// Course points in squares of 32 m, to find the nearest one quickly
const near = new Map(); for (let i = 0; i < n; i++) { const k = Math.floor(line.x[i] / 32) * 4096 + Math.floor(line.z[i] / 32); near.has(k) ? near.get(k).push(i) : near.set(k, [i]); }
// Where a point lies on the river: { i: course point, d: metres from the edge of the water, negative inside }, or null if further than about 30 m
export function onRiver(x, z) {
  let best = 1e9, at = -1; const a = Math.floor(x / 32), b = Math.floor(z / 32); for (let i = a - 1; i <= a + 1; i++) for (let j = b - 1; j <= b + 1; j++) for (const k of near.get(i * 4096 + j) || []) { const q = (line.x[k] - x) ** 2 + (line.z[k] - z) ** 2; if (q < best) { best = q; at = k; } }
  if (at < 0) return null; let d = Math.sqrt(best); for (const o of [at - 1, at + 1]) if (o >= 0 && o < n) { const ux = line.x[o] - line.x[at], uz = line.z[o] - line.z[at], t = Math.max(0, Math.min(1, ((x - line.x[at]) * ux + (z - line.z[at]) * uz) / (ux * ux + uz * uz || 1))); d = Math.min(d, Math.hypot(line.x[at] + ux * t - x, line.z[at] + uz * t - z)); }
  return { i: at, d: d - line.w[at] };
}
