// The Sachsenwall on the Hexentanzplatz as it lies there today: a low bank of tumbled granite blocks, cut by a path and a road.
// Its line, height and width are measured by laser scan (rampart-data.js); the single blocks are made up after photos.
// What the wall may have looked like when it stood is a guess of its own, in rampart-past.js.
import * as THREE from './vendor/three.js';
import { ROWS, WIDE } from './rampart-data.js';
import { AXIS_AT, ints } from './sights-plan.js';
import { ground } from './terrain.js';
import { rocky } from './rock.js';

// the measured strip of ground; flat: without the bank, as the land may have lain before the wall fell
export function bank(flat) {
  const H = ints(ROWS), n = AXIS_AT.length, side = (WIDE - 1) / 2, g = new THREE.Group(); let seed = 77; const rn = () => (seed = seed * 16807 % 2147483647) / 2147483647, smooth = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
  const rise = (i, j) => { const a = H[i * WIDE], b = H[i * WIDE + WIDE - 1]; return Math.max(0, H[i * WIDE + j] - a - (b - a) * j / (WIDE - 1)) / 100; }; // height of the bank over the ground on both sides
  const at = (i, j) => { const [x, z, u, v] = AXIS_AT[i], d = j - side, X = x + u * d, Z = z + v * d, y = ground(X, Z), k = smooth((side - Math.abs(d)) / 3) * smooth(Math.min(i, n - 1 - i) / 3); return [X, Math.max(y + (k ? .04 : -.25), y + ((flat ? H[i * WIDE] + (H[i * WIDE + WIDE - 1] - H[i * WIDE]) * j / (WIDE - 1) : H[i * WIDE + j]) / 100 + 200 - y) * k), Z]; };
  const P = [], c = [], I = [], tone = new THREE.Color(), leaf = new THREE.Color(0x6d6243), moss = new THREE.Color(0x5d6b38), stone = new THREE.Color(0x77736a), wood = new THREE.Color(0x626c3a);
  for (let i = 0; i < n; i++) for (let j = 0; j < WIDE; j++) { P.push(...at(i, j)); const h = flat ? 0 : rise(i, j); tone.copy(moss).lerp(leaf, Math.min(1, .35 + rn() * .5 + h * .2)).lerp(stone, Math.min(.55, Math.max(0, h - .4) * .5 * rn())).lerp(wood, smooth((Math.abs(j - side) - 4) / 4)).multiplyScalar(.88 + rn() * .24); c.push(tone.r, tone.g, tone.b); if (i && j) { const p = i * WIDE + j; I.push(p, p - WIDE, p - 1, p - 1, p - WIDE, p - WIDE - 1); } }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); geo.setIndex(I); geo.computeVertexNormals();
  const land = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide })); land.receiveShadow = true; g.add(land); return { g, n, at, rise, rn };
}
export function rampart() {
  const { g, n, at, rise, rn } = bank(), tone = new THREE.Color();
  // blocks: more and larger ones where the bank is high
  const lists = [[], [], []], M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), pos = new THREE.Vector3(), size = new THREE.Vector3();
  for (let k = 0; k < 14000; k++) { const i = 1 + Math.floor(rn() * (n - 3)), j = 1 + Math.floor(rn() * (WIDE - 3)), u = rn(), v = rn(), h = rise(i, j), a = at(i, j), b = at(i + 1, j), d = at(i, j + 1); if (rn() > Math.min(.42, (h - .3) * .36)) continue;
    const s = .22 + rn() ** 3.2 * 1.1, w = [0, 1, 2].map(m => a[m] + (b[m] - a[m]) * u + (d[m] - a[m]) * v), tilt = Math.atan2(d[1] - a[1], 1), [, , nx, nz] = AXIS_AT[i];
    e.set(-tilt * -nz + (rn() - .5) * .7, rn() * 6.3, -tilt * -nx * -1 + (rn() - .5) * .7); M.compose(pos.set(w[0], w[1] + s * .1, w[2]), q.setFromEuler(e), size.set(s * (.9 + rn() * .7), s * (.4 + rn() * .4), s * (.7 + rn() * .4))); lists[k % 3].push([M.clone(), .8 + rn() * .5]); }
  const mat = rocky(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, flatShading: true }), 1.05);
  lists.forEach((l, k) => { const b = new THREE.BoxGeometry(1, 1, 1), p = b.attributes.position; for (let i = 0; i < p.count; i++) { const f = m => (Math.sin((p.getX(i) * 3.1 + p.getY(i) * 7.7 + p.getZ(i) * 5.3 + k * 2.1 + m) * 9) + 1) * .13; p.setXYZ(i, p.getX(i) * (1 - f(1)), p.getY(i) * (1 - f(2)), p.getZ(i) * (1 - f(3))); } b.computeVertexNormals();
    const o = new THREE.InstancedMesh(b, mat, l.length); l.forEach(([m, t], i) => { o.setMatrixAt(i, m); o.setColorAt(i, tone.setHex(0x6f6b62).multiplyScalar(t)); }); o.castShadow = o.receiveShadow = true; g.add(o); });
  return g;
}
