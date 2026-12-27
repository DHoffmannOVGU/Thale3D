// Two grounds for the works yard and the station: level, as the works of the past stand on it, and the real one of today, up to 5 m
// higher at the station and 12 m lower at the Bode. No heights of earlier years are known, so the real ground is shown from the year of
// the laser scan on. Baked by tools/yard-bake. This file imports nothing from the landscape, so that terrain.js can use it.
import DATA from './yard-data.js';
import { bytes } from './unpack.js';

export const FROM = 2019; // the ground was scanned in April 2019
const { nx: NX, nz: NZ } = DATA, B = 20, n = NX * 10 + 1, m = NZ * 10 + 1, use = new Uint8Array(await bytes(DATA.use)), H = new Float32Array(n * m); // heights every 2 m
{
  const h = new Int16Array(await bytes(DATA.h)), r = new Int16Array(await bytes(DATA.r)), w = NX * 5 + 1; let row = 0, at = 0;
  for (let j = 0; j < m; j += 2) { let v = row += h[j / 2 * w]; H[j * n] = v / 20; for (let i = 1; i < w; i++) H[j * n + i * 2] = (v += h[j / 2 * w + i]) / 20; }
  for (let j = 0; j < m; j++) for (let i = j % 2 ? 0 : 1; i < n; i += j % 2 ? 1 : 2) { // points in between lie on the edges of the triangles of 4 m
    const a = j % 2 ? (j - 1) * n : j * n, b = j % 2 ? (j + 1) * n : a; H[j * n + i] = !(i % 2) ? (H[a + i] + H[b + i]) / 2 : j % 2 ? (H[a + i + 1] + H[b + i - 1]) / 2 : (H[a + i - 1] + H[a + i + 1]) / 2; }
  // the differences are stored for the points of all fine blocks that touch no coarse one
  const kind = (i, j) => { let some = false, rough = false; for (const a of [i - 1, i]) for (const b of [j - 1, j]) { const u = a < 0 || b < 0 || a >= n - 1 || b >= m - 1 ? 0 : use[Math.floor(b / 10) * NX + Math.floor(a / 10)]; if (u) some = true; if (u === 1) rough = true; } return some && !rough; };
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) if (kind(i, j)) H[j * n + i] += r[at++] / 20;
}
export const blocks = []; for (let b = 0; b < NZ; b++) for (let a = 0; a < NX; a++) if (use[b * NX + a]) blocks.push({ x: DATA.x0 + a * B, z: DATA.z0 + b * B, step: use[b * NX + a] === 2 ? 2 : 4 }); // squares of 20 m that change
export const blockAt = (x, z) => { const a = Math.floor((x - DATA.x0) / B), b = Math.floor((z - DATA.z0) / B); return a >= 0 && b >= 0 && a < NX && b < NZ ? use[b * NX + a] : 0; };
// Height of today's ground at a point of the area, its edge included
export const height = (x, z) => { const u = (x - DATA.x0) / 2, v = (z - DATA.z0) / 2, i = Math.min(n - 2, Math.floor(u)), j = Math.min(m - 2, Math.floor(v)), a = u - i, b = v - j, p = j * n + i;
  return a + b <= 1 ? H[p] + a * (H[p + 1] - H[p]) + b * (H[p + n] - H[p]) : H[p + n + 1] + (1 - a) * (H[p + n] - H[p + n + 1]) + (1 - b) * (H[p + 1] - H[p + n + 1]); };
export const today = (x, z) => blockAt(x, z) ? height(x, z) : null; // null outside the area

// Which ground is shown. What stands on it moves along with change()
const list = []; export const relief = { real: true };
export const change = f => { list.push(f); f(relief.real); return f; }; // f(real) is called now and with every change
export const show = real => { if (real === relief.real) return; relief.real = real; for (const f of list) f(real); };
const as = (real, f) => { const was = relief.real; relief.real = real; try { return f(); } finally { relief.real = was; } };
export const level = f => as(false, f), actual = f => as(true, f); // builds something on the level ground, or on today's
export const leave = o => { const i = list.indexOf(o.userData.settled); if (i >= 0) list.splice(i, 1); }; // for what is taken away again
export default DATA;

// Moves what was built on one ground along with every change to the other: single points of large meshes, whole instances, trees and small
// parts. relief.then: height of the level ground, set by terrain.js. Halls have their own rule (seat in buildings.js, userData.seated)
// deep: how much lower the object lies on the level ground
export function settle(root, real = relief.real, deep = 0) {
  let moves = null, now = real; const seen = new Set(), step = (x, z) => { if (!blockAt(x, z)) return 0; const y = relief.then(x, z); return today(x, z) - y + (Math.abs(y) < .01 ? deep : 0); };
  const collect = () => { moves = []; root.updateWorldMatrix(true, true); const visit = o => {
    if (o.userData.seated) return; for (const c of o.children) visit(c); const g = o.geometry; if (!g?.attributes) return; const e = o.matrixWorld.elements, at = [], d = [], put = (i, v) => { if (Math.abs(v) > .004) { at.push(i); d.push(v); } };
    if (g.attributes.aP) { const a = g.attributes.aP; for (let i = 0; i < a.count; i++) put(i * 4 + 1, step(a.array[i * 4], a.array[i * 4 + 2])); if (at.length) moves.push([a, at, d]); }
    else if (o.isInstancedMesh) { const a = o.instanceMatrix, m = a.array; for (let i = 0; i < o.count; i++) { const x = m[i * 16 + 12], z = m[i * 16 + 14]; put(i * 16 + 13, step(e[0] * x + e[8] * z + e[12], e[2] * x + e[10] * z + e[14])); } if (at.length) moves.push([a, at, d, o]); }
    else { const a = g.attributes.position; if (!a) return; if (!g.boundingSphere) g.computeBoundingSphere(); const s = g.boundingSphere, X = e[0] * s.center.x + e[8] * s.center.z + e[12], Z = e[2] * s.center.x + e[10] * s.center.z + e[14];
      if (s.radius < 3 || seen.has(g)) { const v = step(X, Z); if (v) moves.push([o.position, v / (o.parent?.matrixWorld.elements[5] || 1)]); return; }
      seen.add(g); const p = a.array; for (let i = 0; i < a.count; i++) { const x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2]; put(i * 3 + 1, step(e[0] * x + e[4] * y + e[8] * z + e[12], e[2] * x + e[6] * y + e[10] * z + e[14]) / e[5]); } if (at.length) moves.push([a, at, d, g]); }
  }; visit(root); };
  root.userData.settled = change(on => { if (on === now) return; if (!moves) collect(); now = on; const k = on ? 1 : -1; for (const [a, at, d, o] of moves) { if (!d) { a.y += at * k; continue; } for (let i = 0; i < at.length; i++) a.array[at[i]] += d[i] * k; a.needsUpdate = true; if (o) { o.boundingSphere = null; if (o.isBufferGeometry) o.computeBoundingSphere(); } } });
  return root;
}
