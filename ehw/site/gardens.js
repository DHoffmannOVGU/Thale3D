// Garden and yard walls, hedges and garden fences of Thale and the villages, near the camera.
// Courses are mapped (OpenStreetMap). Heights of just over half of the walls and hedges are measured by their shadows on aerial photos, a few
// are mapped, the others and all looks are assumed (tools/garden-walls). Shown for today only: how old each one is, is not known.
import * as THREE from './vendor/three.js';
import { ground, std, bytes } from './terrain.js';
import { small as phone } from './phone.js';

const CELL = 400, T = 3200, REACH = phone() ? 350 : 700, HIGH = phone() ? 500 : 900, KEEP = phone() ? 9 : 24, UP = .2; // metres; squares kept
const STONE = [0x9a8a74, 0x938570, 0x9f907a, 0x968873], PLASTER = [0xcfc6b4, 0xc4baa6], CAP = 0x857660, BRICK = 0xa2604a, LEAF = [0x54713a, 0x516e38, 0x58753c, 0x557239], WOOD = [0x8d7a60, 0x7c6f5e, 0x6f7672]; // assumed
const matte = std(0xffffff, { vertexColors: true, side: THREE.DoubleSide }), hash = (x, z) => { const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return s - Math.floor(s); };

function* build(a, x0, z0) {
  const V = [], C = [], c = new THREE.Color(), quad = (k, p, q, r, s) => { c.setHex(k); for (const v of [p, q, r, p, r, s]) { V.push(...v); C.push(c.r, c.g, c.b); } };
  // a stretch from p to q, each [x, z, bottom, top], w wide: two sides and the top
  const block = (side, top, p, q, n, m) => { const e = (o, s, w, y) => [o[0] + n[0] * s * w, y, o[1] + n[1] * s * w]; for (const s of [-1, 1]) quad(side, e(p, s, p[4], p[2]), e(q, s, q[4], q[2]), e(q, s, q[4] * m, q[3]), e(p, s, p[4] * m, p[3])); quad(top, e(p, -1, p[4] * m, p[3]), e(p, 1, p[4] * m, p[3]), e(q, 1, q[4] * m, q[3]), e(q, -1, q[4] * m, q[3])); };
  const end = (k, p, n, m) => quad(k, [p[0] - n[0] * p[4], p[2], p[1] - n[1] * p[4]], [p[0] + n[0] * p[4], p[2], p[1] + n[1] * p[4]], [p[0] + n[0] * p[4] * m, p[3], p[1] + n[1] * p[4] * m], [p[0] - n[0] * p[4] * m, p[3], p[1] - n[1] * p[4] * m]);
  for (let i = 0, count = 0; i < a.length;) {
    const kind = a[i++], h = a[i++] / 10, P = []; let x = 0, z = 0; for (let n = a[i++]; n--;) { x += a[i++]; z += a[i++]; P.push([x0 + x / 10, z0 + z / 10]); }
    const own = hash(...P[0]), plain = kind === 0 && own > .7, wood = WOOD[Math.floor(own * 3)], cap = own > .4 ? CAP : BRICK;
    for (let j = 1; j < P.length; j++) {
      const [p, q] = [P[j - 1], P[j]], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l < .05) continue;
      const n = [-(q[1] - p[1]) / l, (q[0] - p[0]) / l], m = Math.max(1, Math.round(l / (kind === 2 ? 1.6 : 2.5))), at = [];
      for (let k = 0; k <= m; k++) {
        const x = p[0] + (q[0] - p[0]) * k / m, z = p[1] + (q[1] - p[1]) * k / m, y = ground(x, z) + UP, r = hash(x, z) - .5;
        if (kind === 1) { const u = ground(x + n[0] * 1.5, z + n[1] * 1.5) + UP, d = ground(x - n[0] * 1.5, z - n[1] * 1.5) + UP, lo = Math.min(u, d); at.push([x, z, lo - .6, Math.max(u + .15, d + .15, lo + Math.min(h, 1.2)), .22]); } // holds the higher side
        else if (kind === 2) at.push([x, z, y - .4, y + h * (1 + r * .12), Math.min(.6, .28 + h * .12) * (1 + r * .3)]);
        else at.push([x, z, y - .6, y + h, kind ? .03 : .2]);
      }
      for (let k = 0; k < m; k++) {
        const s = at[k], e = at[k + 1], r = hash(s[0] + 7, s[1]), t = l / m;
        if (kind < 2) { block(plain ? PLASTER[Math.floor(own * 9) % 2] : STONE[Math.floor(r * 4)], cap, s, e, n, 1); block(cap, cap, [s[0], s[1], s[3], s[3] + .1, .27], [e[0], e[1], e[3], e[3] + .1, .27], n, 1); }
        else if (kind === 2) block(LEAF[Math.floor(r * 4)], LEAF[Math.floor(r * 40) % 4], s, e, n, .72);
        else { // posts and two rails, whatever the real fence is made of
          for (const f of [.45, .95]) { const y = o => o[2] + .6 + h * f; block(wood, wood, [s[0], s[1], y(s) - .06, y(s), .025], [e[0], e[1], y(e) - .06, y(e), .025], n, 1); }
          const u = [(e[0] - s[0]) / t * .05, (e[1] - s[1]) / t * .05]; for (const o of k === m - 1 ? [s, e] : [s]) block(wood, wood, [o[0] - u[0], o[1] - u[1], o[2], o[3], .05], [o[0] + u[0], o[1] + u[1], o[2], o[3], .05], n, 1);
        }
      }
      if (kind < 3) { const S = kind === 2 ? LEAF[0] : plain ? PLASTER[0] : STONE[0], w = kind === 2 ? .72 : 1; end(S, at[0], n, w); end(S, at[m], n, w); }
    }
    if (++count % 6 === 0) yield;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals();
  const o = new THREE.Mesh(g, matte); o.castShadow = o.receiveShadow = true; return o;
}

export function gardens(wide) {
  const g = new THREE.Group(), live = new Map(); let data = null, asked = false, open = true, now = 2026, job = null, look = 0;
  const on = () => open && now >= 2014; // the years of the photos they were checked on
  const land = k => { const [i, j] = k.split('_').map(v => Math.floor((+v + .5) * CELL / T)); return i >= -1 && i < 1 && j >= -1 && j < 1 || wide.squares.includes(i + '_' + j); }; // the finer land has to be there first
  const drop = k => { const o = live.get(k); live.delete(k); if (o) { o.removeFromParent(); o.geometry.dispose(); } };
  return { g, year(y, o) { now = y; open = o; g.visible = on(); }, get idle() { return !job && !!data; }, get squares() { return [...live.keys()]; },
    // Called with every frame; true if there is something new to draw
    step(cam, target) {
      const t0 = performance.now(); if (!on()) return false;
      if (job) { let r; try { do r = job.it.next(); while (!r.done && performance.now() - t0 < 4); } catch (e) { console.error(e); live.set(job.k, null); job = null; return false; } if (!r.done) return false; live.set(job.k, r.value); g.add(r.value); job = null; return true; }
      if (t0 < look) return false; look = t0 + 250; let gone = false; for (const k of [...live.keys()]) if (!land(k)) { drop(k); gone = true; }
      const p = cam.position, high = p.y - ground(p.x, p.z); if (high > HIGH && p.distanceTo(target) > HIGH * 2) { if (g.visible) { g.visible = false; gone = true; } return gone; } if (!g.visible) g.visible = gone = true;
      if (!data) { if (!asked) { asked = true; import('./gardens-data.js').then(async m => { const d = {}; for (const [k, s] of Object.entries(m.default)) d[k] = new Int16Array(await bytes(s)); data = d; }).catch(() => { setTimeout(() => { asked = false; }, 30000); }); } return gone; }
      const far = p.distanceTo(target) < 1500 ? target : p, gap = (q, k) => { const [i, j] = k.split('_').map(Number); return Math.hypot(Math.max(0, Math.abs(q.x - (i + .5) * CELL) - CELL / 2), Math.max(0, Math.abs(q.z - (j + .5) * CELL) - CELL / 2)); };
      const want = Object.keys(data).map(k => [Math.min(gap(p, k), gap(far, k)), k]).filter(([d, k]) => d < REACH && land(k)).sort((a, b) => a[0] - b[0]).slice(0, KEEP).map(q => q[1]), next = want.find(k => !live.has(k));
      if (next) { if (live.size >= KEEP) { const old = [...live.keys()].find(k => !want.includes(k)); if (old) drop(old); } const [i, j] = next.split('_').map(Number); job = { k: next, it: build(data[next], i * CELL, j * CELL) }; } return gone;
    } };
}
