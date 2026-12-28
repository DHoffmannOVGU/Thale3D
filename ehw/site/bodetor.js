// The Bodetor above the Kleiner Waldkater: two towers of granite with a gap between them, and a levelled lookout behind.
// The ground there is measured every metre (bodetor-data.js, drawn by terrain.js), which gives the towers their place, outline and height.
// The blocks laid over it are made up after photos: upright and level joints, as granite breaks. Railings, bench and path are mapped,
// their look follows a photo of the lookout; the years before railings and path are assumed.
import * as THREE from './vendor/three.js';
import { RAIL, BENCH, PATH } from './bodetor-data.js';
import { ground, trails, std } from './terrain.js';
import { rocky } from './rock.js';
import { paint, within } from './sights-kit.js';

const FLOOR = [[-738.5, 750.4], [-731, 750], [-724, 751.8], [-722, 757], [-722.5, 764], [-729.6, 760], [-736.4, 757.4]], TURN = -.5; // the level lookout; the way the joints run
export function towers() {
  let seed = 4211; const rn = () => (seed = seed * 16807 % 2147483647) / 2147483647, c = Math.cos(TURN), s = Math.sin(TURN), at = (u, v) => [-726 + u * c + v * s, 754 - u * s + v * c], g = new THREE.Group(), lists = [[], [], []];
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), pos = new THREE.Vector3(), size = new THREE.Vector3(), D = 1.9;
  const steep = (x, z) => Math.max(...[[2, 0], [-2, 0], [0, 2], [0, -2]].map(d => ground(x, z) - ground(x + d[0], z + d[1]))) > 2.1;
  // every column of rock has its own level joints, so the blocks do not line up like masonry
  for (let i = -13; i < 13; i++) for (let j = -9; j < 9; j++) { const [x, z] = at((i + rn() * .5) * D, (j + rn() * .5) * D), top = ground(x, z); if (!steep(x, z)) continue;
    const low = Math.min(...[[D, 0], [-D, 0], [0, D], [0, -D]].map(d => { const p = at(i * D + d[0], j * D + d[1]); return ground(...p); })), w = D * (1.1 + rn() * .55), d = D * (1.1 + rn() * .55), turn = TURN + (rn() - .5) * .3;
    for (let y = Math.max(46, low - 2); y < top - .3;) { const h = Math.min(1 + rn() * rn() * 4.2, top + .5 - y), k = 1 - Math.max(0, y + h - top + 2) * .09; if (within(FLOOR, x, z) && y + h > 69.8 && top < 72.5) break;
      E.set((rn() - .5) * .16, turn + (rn() - .5) * .12, (rn() - .5) * .16); M.compose(pos.set(x + (rn() - .5) * .5, y + h / 2, z + (rn() - .5) * .5), Q.setFromEuler(E), size.set(w * k * (.88 + rn() * .2), h * 1.05, d * k * (.88 + rn() * .2))); lists[Math.floor(rn() * 3)].push([M.clone(), .8 + rn() * .36]); y += h; } }
  const mat = rocky(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, flatShading: true }), .35), tone = new THREE.Color();
  lists.forEach((l, k) => { const b = new THREE.BoxGeometry(1, 1, 1, 2, 2, 2), p = b.attributes.position; for (let i = 0; i < p.count; i++) { const v = [p.getX(i), p.getY(i), p.getZ(i)], edge = v.filter(a => Math.abs(a) > .4).length, f = m => 1 - (edge > 1 ? .05 : 0) - (Math.sin((v[0] * 3.1 + v[1] * 7.7 + v[2] * 5.3 + k * 2.1 + m) * 9) + 1) * .045; p.setXYZ(i, v[0] * f(1), v[1] * f(2), v[2] * f(3)); } // worn edges
    const o = new THREE.InstancedMesh(b, mat, l.length); l.forEach(([m, t], i) => { o.setMatrixAt(i, m); o.setColorAt(i, tone.setHex(0x8b877d).multiplyScalar(t)); }); o.castShadow = o.receiveShadow = true; o.computeBoundingSphere(); g.add(o); });
  return g;
}
export function lookout() {
  const K = paint(), pipe = 0x7d94a3, wood = 0x7b5b3e;
  for (const P of RAIL) { const Q = []; P.forEach((p, i) => { const q = P[i + 1]; if (!q) return Q.push(p); const n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 2)); for (let k = 0; k < n; k++) Q.push([p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n]); });
    const Y = Q.map(p => Math.max(ground(...p), within(FLOOR, ...p) ? 70 : -99)); Q.forEach((p, i) => { K.cyl(pipe, .035, 1.6, p[0], Y[i] - .5, p[1], .035, 6); const q = Q[i + 1]; if (q) for (const h of [.55, 1.08]) K.bar(pipe, [p[0], Y[i] + h, p[1]], [q[0], Y[i + 1] + h, q[1]], .06); }); }
  K.at(BENCH[0], ground(...BENCH), BENCH[1], 200); for (const x of [-.65, .65]) K.box(0x55565a, .08, .42, .4, x, 0, 0); for (const z of [-.13, .05, .23]) K.box(wood, 1.7, .05, .14, 0, .42, z); for (const y of [.62, .82]) K.box(wood, 1.7, .13, .05, 0, y, -.25); K.at();
  // the footpath from the end of the road
  const g = K.done(); g.add(trails([[1.5, ...PATH]], std(0x9a8666), .1)); return g;
}
