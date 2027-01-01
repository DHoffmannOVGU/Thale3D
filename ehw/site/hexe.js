// The cliffs below the Hexentanzplatz, drawn like the Roßtrappe (crag.js). The ground every 4 m (hexe-data.js) is one more level of
// terrain.js; the rock itself (hexe-detail.js, 3 MB) loads when the camera comes near and takes the place of its steep cells.
// Baked by tools/hexentanzplatz/cliffs.py: shape and heights are measured, joints and overhangs in the faces are made up after photos.
import * as THREE from './vendor/three.js';
import { prepare } from './ready.js';
import { steep, onSteep, coarse, bytes } from './terrain.js';
import { FINE } from './hexe-data.js';
import { stone, mesh, without } from './crag.js';
import { forest } from './trees.js';
import { small } from './phone.js';

const MID = new THREE.Vector3(-920, 170, 960), NEAR = small() ? 1000 : 1700, soft = (a, b, v) => { v = Math.max(0, Math.min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); }; // NEAR: metres at which the rock loads

// The rim runs into the ground around it over 10 m and a little below it further out, so that the rock comes out of the grass; the land stays in the outermost cells
const inner = (x, z) => [-4, 0, 4].every(a => [-4, 0, 4].every(b => onSteep(x + a, z + b)));
function rim(P, n, I, extra) {
  for (let j = 0; j < n; j++) {
    const x = P[j * 3], z = P[j * 3 + 2]; let e = extra(j) / 255 * 16 - 4; for (const b of steep.bank) e = Math.min(e, Math.max(0, Math.abs(b[0] - x) - 4, Math.abs(b[1] - z) - 4));
    if (e < 10) { const w = soft(2, 10, e); P[j * 3 + 1] = P[j * 3 + 1] * w + coarse(steep, x, z) * (1 - w) - .4 * (1 - soft(1, 3.6, e)); }
  }
  const idx = []; for (let i = 0; i < I.length; i += 3) { const [a, b, c] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3]; if (!steep.out((P[a] + P[b] + P[c]) / 3, (P[a + 2] + P[b + 2] + P[c + 2]) / 3)) idx.push(I[i], I[i + 1], I[i + 2]); } return idx;
}

// land: from landscape(). step(cam) loads the rock once the camera is near and returns true when it has appeared.
export function hexe(land) {
  const g = new THREE.Group(), field = land.levels.find(o => o.l === steep).mesh; g.name = 'hexe'; let ready = null, state = 0, fresh = false;
  async function load() {
    const { ROCK, SHRUBS } = await import('./hexe-detail.js'), rock = await mesh(ROCK, stone(1.55), rim), a = new Int16Array(await bytes(SHRUBS)), list = [], foot = new Map();
    for (let i = 0; i < a.length; i += 5) { const x = steep.x0 + a[i] / 5, z = FINE[2] + a[i + 1] / 5, h = a[i + 2] / 10; if (!onSteep(x, z)) continue; foot.set(x + ',' + z, a[i + 4] / 10); list.push([x, z, h * 1.2, ['oak', 'birch', 'oak'][i / 5 % 3], a[i + 3] / 10]); } // kinds assumed
    const all = new THREE.Group().add(rock, forest(list, (x, z) => foot.get(x + ',' + z), { size: 400 })); await prepare(all); g.add(...all.children); without(field, inner); state = 2; fresh = true;
  }
  const start = () => ready ||= load().catch(e => { ready = null; console.error(e); });
  return { g, load: start, get ready() { return state === 2; }, step(cam) { if (!ready && cam.position.distanceTo(MID) < NEAR) start(); if (fresh) { fresh = false; return true; } return false; } };
}
