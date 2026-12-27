// The Sachsenwall as it may have looked when it stood. Fetched by sights-plan.js only when a year before our era is shown.
// Measured: its line, and the ground on both sides of the bank. Guessed: everything above the ground. The form follows an excavated wall of
// its kind, the post-slot wall of the 9th century BC on the Ehrenbürg in Franconia: dry stone, 3 m wide and 3 m high, upright posts in both
// faces, a wooden parapet. The bank of today holds about 11 m² of stone and soil in cross-section, and such a wall 9 m², so the size fits.
import * as THREE from './vendor/three.js';
import { AXIS_AT } from './sights-plan.js';
import { WIDE } from './rampart-data.js';
import { bank } from './rampart.js';
import { rocky } from './rock.js';

const HALF = 1.5, TALL = 3, POST = 2.2, side = (WIDE - 1) / 2;
export function wall() {
  const { g, n, at, rn } = bank(true), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), size = new THREE.Vector3(), tone = new THREE.Color();
  // a point t metres along the line, d metres to its side (outside is positive) and h above the ground there
  const run = [0]; for (let i = 1; i < n; i++) run.push(run[i - 1] + Math.hypot(AXIS_AT[i][0] - AXIS_AT[i - 1][0], AXIS_AT[i][1] - AXIS_AT[i - 1][1])); const long = run[n - 1];
  const spot = t => { let i = run.findIndex(r => r > t) - 1; if (i < 0) i = n - 2; const k = (t - run[i]) / (run[i + 1] - run[i]), m = c => AXIS_AT[i][c] + (AXIS_AT[i + 1][c] - AXIS_AT[i][c]) * k, y = j => at(i, j)[1] + (at(i + 1, j)[1] - at(i, j)[1]) * k; return { x: m(0), z: m(1), u: m(2), v: m(3), y: [y(side - 2), y(side + 2)] }; };
  const S = []; for (let t = 0; t <= long + .01; t += .5) S.push(spot(Math.min(t, long - .01))); S.forEach((s, i) => { let a = 0, m = 0; for (let k = -8; k <= 8; k++) if (S[i + k]) { a += (S[i + k].y[0] + S[i + k].y[1]) / 2; m++; } s.top = a / m + TALL; });
  const on = t => S[Math.max(0, Math.min(S.length - 1, Math.round(t * 2)))], turn = s => Math.atan2(s.u, s.v); // the long side of a box (x) lies along the wall
  // core and walkway
  const P = [], I = [], d = HALF - .16; S.forEach((s, i) => { const f = (o, y) => P.push(s.x + s.u * o, y, s.z + s.v * o); f(-d, s.y[0] - .5); f(-d, s.top); f(d, s.top); f(d, s.y[1] - .5); if (i) { const b = i * 4, a = b - 4; for (let k = 0; k < 3; k++) I.push(a + k, a + k + 1, b + k, b + k, a + k + 1, b + k + 1); } }); const l = P.length / 3 - 4; I.push(0, 1, 2, 0, 2, 3, l, l + 2, l + 1, l, l + 3, l + 2);
  const c = new THREE.BufferGeometry(); c.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); c.setIndex(I); const core = new THREE.Mesh(c.toNonIndexed(), new THREE.MeshStandardMaterial({ color: 0x6b6455, roughness: 1, side: THREE.DoubleSide })); core.geometry.computeVertexNormals(); core.castShadow = core.receiveShadow = true; g.add(core);
  // both faces and both ends, laid in rough courses
  const stones = [[], [], []], put = (x, y, z, a, w, h, deep) => { e.set((rn() - .5) * .08, a + (rn() - .5) * .1, (rn() - .5) * .07); M.compose(p.set(x, y, z), q.setFromEuler(e), size.set(w, h, deep)); stones[Math.floor(rn() * 3)].push([M.clone(), .72 + rn() * .55]); };
  for (const f of [-1, 1]) for (let row = 0, y = -.25; y < TALL; row++) { const h = .24 + rn() * .16; for (let t = rn() * .5; t < long;) { const w = .45 + rn() * rn() * 1.1, s = on(t + w / 2), low = s.y[f > 0 ? 1 : 0], Y = low + (s.top - low) * (y + h / 2) / TALL, o = f * (HALF - .2 - .02 * y); put(s.x + s.u * o + (rn() - .5) * .06, Y, s.z + s.v * o + (rn() - .5) * .06, turn(s), w * 1.04, h * 1.12, .5 + rn() * .16); t += w; } y += h; }
  for (const s of [S[0], S.at(-1)]) for (let y = -.2; y < TALL; y += .32) for (let o = -1.2; o <= 1.2; o += .6) put(s.x + s.u * o, s.top - TALL + y + .16, s.z + s.v * o, turn(s) + Math.PI / 2, .64, .34, .5);
  const mat = rocky(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, flatShading: true }), .12);
  const many = (geo, m, list, colour) => { const o = new THREE.InstancedMesh(geo, m, list.length); list.forEach(([a, t], i) => { o.setMatrixAt(i, a); o.setColorAt(i, tone.setHex(colour).multiplyScalar(t)); }); o.castShadow = o.receiveShadow = true; g.add(o); };
  stones.forEach((l, k) => { const b = new THREE.BoxGeometry(1, 1, 1), v = b.attributes.position; for (let i = 0; i < v.count; i++) { const f = m => (Math.sin((v.getX(i) * 3.1 + v.getY(i) * 7.7 + v.getZ(i) * 5.3 + k * 2.1 + m) * 9) + 1) * .05; v.setXYZ(i, v.getX(i) * (1 - f(1)), v.getY(i) * (1 - f(2)), v.getZ(i) * (1 - f(3))); } b.computeVertexNormals(); many(b, mat, l, 0x77726a); });
  // posts in both faces, and the parapet of split logs on the outer edge
  const posts = [], logs = [], a = new THREE.Vector3(), b = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  for (let t = .4; t < long; t += POST) { const s = on(t); for (const f of [-1, 1]) { const low = s.y[f > 0 ? 1 : 0] - .3, tall = s.top - low + (f > 0 ? 1.5 : .12), o = f * (HALF + .02); posts.push([M.compose(p.set(s.x + s.u * o, low + tall / 2, s.z + s.v * o), q.identity(), size.set(1, tall, 1)).clone(), .85 + rn() * .3]); }
    const w = on(t + POST); if (t + POST < long) for (let k = 0; k < 6; k++) { const o = HALF - .13; a.set(s.x + s.u * o, s.top + .1 + k * .215, s.z + s.v * o); b.set(w.x + w.u * o, w.top + .1 + k * .215, w.z + w.v * o); const m = a.clone().add(b).multiplyScalar(.5), dir = b.clone().sub(a), len = dir.length() + .25; logs.push([M.compose(m, q.setFromUnitVectors(up, dir.normalize()), size.set(.85 + rn() * .2, len, .85 + rn() * .2)).clone(), .8 + rn() * .45]); } }
  const wood = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 }); many(new THREE.CylinderGeometry(.13, .15, 1, 8), wood, posts, 0x5f4d3c); many(new THREE.CylinderGeometry(.11, .11, 1, 7), wood, logs, 0x74604b);
  g.name = 'rampart then'; g.userData = { y: -1e4, to: -1 }; return g;
}
let made = false;
export function past(root) { if (made) return false; made = true; root.add(wall()); return true; }
