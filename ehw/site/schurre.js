// The Schurre, the slope of broken rock behind the Roßtrappe, with the zigzag path of 1864 down to the Bode. The ground every 2 m
// (schurre-data.js) is one more level of terrain.js; the slope itself (schurre-detail.js, 2 MB) loads when the camera comes near and
// takes the place of that level. Baked by tools/schurre/bake.py: shape, path and where broken rock lies are measured from above;
// single stones, joints in the faces and the dry walls along the path are made up after photos.
import * as THREE from './vendor/three.js';
import { prepare } from './ready.js';
import { scree, cliff, coarse, ground, bytes } from './terrain.js';
import { FINE, WEST, SOUTH } from './schurre-data.js';
import { stone, mesh, without } from './crag.js';
import { rocky } from './rock.js';
import { small } from './phone.js';

const [X0, X1, Z0, Z1] = FINE, BUILT = 1864, MID = new THREE.Vector3(-1180, 130, 400), NEAR = small() ? 1000 : 1500; // NEAR: metres at which the slope loads
const inside = (x, z) => x > X0 && x < X1 && z > Z0 && z < (x < WEST ? SOUTH : Z1);
const base = (x, z) => coarse(z > scree.z1 && x > cliff.x0 ? cliff : scree, x, z);

// The rim runs into the land over 6 m; the banks of the Bode are left out
const out = (x, z) => z > scree.z1 ? cliff.out(x, z) : scree.out(x, z);
function rim(P, n, I) {
  const bank = [...scree.bank, ...cliff.bank.filter(b => b[1] < Z1 + 8)];
  for (let j = 0; j < n; j++) {
    const x = P[j * 3], z = P[j * 3 + 2]; let e = Math.min(x - X0, X1 - x, z - Z0, Z1 - z, Math.hypot(Math.max(0, x - WEST), Math.max(0, SOUTH - z)), z > SOUTH ? x - WEST : 99); for (const b of bank) if (Math.abs(b[0] - x) < 10 && Math.abs(b[1] - z) < 10) e = Math.min(e, Math.max(0, Math.abs(b[0] - x) - 4, Math.abs(b[1] - z) - 4));
    if (e < 6) { const w = Math.max(0, e) / 6; P[j * 3 + 1] = P[j * 3 + 1] * w + base(x, z) * (1 - w); }
  }
  const idx = []; for (let i = 0; i < I.length; i += 3) { const [a, b, c] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3]; if (!out((P[a] + P[b] + P[c]) / 3, (P[a + 2] + P[b + 2] + P[c + 2]) / 3)) idx.push(I[i], I[i + 1], I[i + 2]); } return idx;
}
rim.dent = true; // the fifth value of each point is its share of broken rock

// Broken rock as a picture that repeats: red: height of the stone, dark in the gaps; green and blue: its slope; alpha: a shade for each stone
function rubble() {
  const n = 512, c = 24, s = n / c, d = new Uint8Array(n * n * 4), h = new Float32Array(n * n), shade = new Float32Array(n * n); let r = 77; const rn = () => (r = r * 16807 % 2147483647) / 2147483647;
  const S = Array.from({ length: c * c }, () => { const a = rn() * 3.14, t = rn(); return [rn() * .8 + .1, rn() * .8 + .1, Math.cos(a), Math.sin(a), .75 + rn() * .5, rn(), .5 + rn() * .6, (rn() - .5) * 1.9, (rn() - .5) * 1.9, t]; });
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const u = i / s, v = j / s, a = Math.floor(u), b = Math.floor(v); let d1 = 9, d2 = 9, q = null, ex = 0, ey = 0;
    for (let y = b - 1; y <= b + 1; y++) for (let x = a - 1; x <= a + 1; x++) { const o = S[(y + c) % c * c + (x + c) % c], dx = u - x - o[0], dy = v - y - o[1], p = (dx * o[2] + dy * o[3]) * o[4], w = (dy * o[2] - dx * o[3]) / o[4], e = Math.max(Math.abs(p), Math.abs(w), (Math.abs(p) + Math.abs(w)) * .74); if (e < d1) { d2 = d1; d1 = e; q = o; ex = dx; ey = dy; } else if (e < d2) d2 = e; }
    const gap = Math.min(1, (d2 - d1) / .15); h[j * n + i] = gap * (q[6] + ex * q[7] + ey * q[8]); shade[j * n + i] = q[5];
  }
  const at = (i, j) => h[(j + n) % n * n + (i + n) % n], k = v => Math.max(0, Math.min(255, v)); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const p = j * n + i; d[p * 4] = k(h[p] * 210); d[p * 4 + 1] = k(128 + (at(i + 1, j) - at(i - 1, j)) * 130); d[p * 4 + 2] = k(128 + (at(i, j + 1) - at(i, j - 1)) * 130); d[p * 4 + 3] = k(shade[p] * 255); }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
const HOLE = 'c=mix(c,mix(vec3(.24,.15,.09),vec3(.33,.22,.14),b.r)*(.8+grit*.5),vDent*.8);'; // in crag.js: the inside of the hoofprint, which this slope does not have
const LOOSE = `{ float lie=smoothstep(.2,.55,vDent+(a.a-.5)*.35); // broken rock, and the path set with stones between it
    vec4 r=texture2D(uRubble,C/5.3),q=texture2D(uRubble,mat2(.8,.6,-.6,.8)*C/3.1); float big=smoothstep(.35,.7,w.a*.5+b.a*.5),one=mix(q.a,r.a,big),up=mix(q.r,r.r,big);
    vec3 heap=mix(vec3(.13,.12,.105),vec3(.42,.38,.31),one*one*.8+tone*.3)*(.22+1.2*up)*(.75+.6*b.r); heap=mix(heap,vec3(.26,.19,.13),smoothstep(.62,.9,w.r)*.35); heap=mix(heap,vec3(.3,.275,.235),smoothstep(260.,700.,far)*.4);
    vec3 set=mix(vec3(.36,.29,.2),vec3(.5,.43,.32),q.a*.6+b.r*.4)*(.7+.4*q.r);
    c=mix(c,heap,lie*(1.-trod)); c=mix(c,set,trod*.92);
    vec2 g2=mix(q.gb,r.gb,big)-.5; bend=mix(bend,vec3(-g2.x,0.,-g2.y)*1.9*(1.-smoothstep(90.,330.,far)),max(lie*(1.-trod),trod*.4)); }`;
function material() {
  const m = stone(), before = m.onBeforeCompile, picture = rubble(); m.onBeforeCompile = s => { before(s); s.uniforms.uRubble = { value: picture }; if (!s.fragmentShader.includes(HOLE)) throw new Error('schurre.js: shader part missing'); s.fragmentShader = s.fragmentShader.replace(HOLE, LOOSE).replace('uniform sampler2D uRock;', 'uniform sampler2D uRock;uniform sampler2D uRubble;'); };
  m.customProgramCacheKey = () => 'schurre'; return m;
}

// Angular stones, drawn many times. lists: one list for each square of ground, so that hidden ones are skipped
function stones(lists, m) {
  const g = new THREE.Group(), box = new THREE.BoxGeometry(1, 1, 1), p = box.attributes.position, seen = {}; let r = 5; const rn = () => (r = r * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)], o = seen[k] ||= k.map(v => v * (.72 + rn() * .42)); p.setXYZ(i, ...o); } const geo = box.toNonIndexed(); geo.computeVertexNormals(); geo.deleteAttribute('uv');
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), A = new THREE.Vector3(), B = new THREE.Vector3(), c = new THREE.Color();
  for (const l of lists) { const o = new THREE.InstancedMesh(geo, m, l.length); l.forEach(([x, y, z, w, h, d, a, b, e, v], i) => { o.setMatrixAt(i, M.compose(A.set(x, y, z), Q.setFromEuler(E.set(b, a, e, 'YXZ')), B.set(w, h, d))); o.setColorAt(i, c.setRGB(v * 1.4, v * 1.29, v * 1.09)); }); o.castShadow = o.receiveShadow = true; o.computeBoundingSphere(); g.add(o); } return g;
}
const squares = () => { const m = new Map(); return { add(x, z, s) { const k = Math.floor(x / 60) + ',' + Math.floor(z / 60); (m.get(k) || m.set(k, []).get(k)).push(s); }, all: () => m.values() }; };

// Larger blocks on the broken rock; places and sizes are made up, how much lies where is measured
function blocks(S, top) {
  const n = (X1 - X0) / 2, set = squares(), many = small() ? .35 : 1; let r = 1864; const rn = () => (r = r * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < S.length; i++) { let k = S[i] / 255 * 1.1 * many; if (k < .15 * many) continue; for (; k > 0; k--) { if (rn() > k) continue; const x = X0 + (i % n + rn()) * 2, z = Z0 + (Math.floor(i / n) + rn()) * 2; if (!inside(x, z) || out(x, z)) continue; const s = .3 + 1.15 * rn() ** 3.2, v = .2 + rn() * .17; set.add(x, z, [x, top(x, z) + s * .12, z, s * (1 + rn() * .7), s * (.5 + rn() * .4), s * (.8 + rn() * .4), rn() * 6.3, (rn() - .5) * .9, (rn() - .5) * .9, v]); } }
  return set.all();
}
// Dry walls of loose stones, in courses, above the path and below it
function walls(W) {
  const set = squares(), high = small() ? .34 : .21, long = small() ? .75 : .46; let r = 18, t = 0; const rn = () => (r = r * 16807 % 2147483647) / 2147483647;
  const line = (k, low, sides) => { for (let i = 0; i + 13 < W.length; i += 7) { const [x, z, y, nx, nz] = [W[i] / 10, W[i + 1] / 10, W[i + 2] / 50, W[i + 3] / 100, W[i + 4] / 100], h = W[i + k] / 100, l = Math.hypot(W[i + 7] / 10 - x, W[i + 8] / 10 - z); if (h < .25) { t = 0; continue; }
    for (t += l; t > 0; t -= long) { const u = 1 - Math.min(1, t / l), px = x + (W[i + 7] / 10 - x) * u, pz = z + (W[i + 8] / 10 - z) * u; for (let c = 0; c * high < h; c++) { const a = sides * (1.02 + (low ? .16 : .2) * c * high + rn() * .1), q = low ? y - .06 - (c + .5) * high : y + (c + .4) * high, s = .19 + rn() * .16; set.add(px, pz, [px + nx * a + (rn() - .5) * .2, q, pz + nz * a + (rn() - .5) * .2, long * (.9 + rn() * .45), high * (.95 + rn() * .4), .4 + rn() * .2, Math.atan2(nx, nz) + (rn() - .5) * .35, (rn() - .5) * .16, (rn() - .5) * .16, s]); } } } };
  line(5, false, 1); line(6, true, -1); return set.all();
}

// The path itself: a strip on the ledge that the slope has for it, 1.8 m wide
function strip(W) {
  const v = [], idx = [], n = W.length / 7; for (let i = 0; i < n; i++) { const [x, z, y, nx, nz] = [W[i * 7] / 10, W[i * 7 + 1] / 10, W[i * 7 + 2] / 50, W[i * 7 + 3] / 100, W[i * 7 + 4] / 100], a = Math.max(0, i - 1) * 7, b = Math.min(n - 1, i + 1) * 7, l = Math.hypot(W[b] - W[a], W[b + 1] - W[a + 1]) || 1, ux = (W[b + 1] - W[a + 1]) / l, uz = -(W[b] - W[a]) / l; // to the same side all along, while nx, nz always points uphill
    for (const s of [-1, 0, 1]) { const w = .86 + .12 * Math.sin(i * 1.7 + s * 2) + .07 * Math.sin(i * .61), px = x + ux * s * w, pz = z + uz * s * w; v.push(px, y + (s ? .05 : .09), pz); } if (i) for (const k of [0, 1]) { const q = i * 3 + k; idx.push(q - 3, q, q - 2, q - 2, q, q + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(idx); g.setAttribute('normal', new THREE.Float32BufferAttribute(v.map((_, i) => i % 3 === 1 ? 1 : 0), 3));
  const m = rocky(new THREE.MeshStandardMaterial({ color: 0xb9a888, roughness: 1, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), .12), o = new THREE.Mesh(g, m); o.receiveShadow = true; return o;
}

// land: from landscape(). step(cam) loads the slope once the camera is near and returns true when it has appeared.
export function schurre(land) {
  const g = new THREE.Group(), fields = [scree, cliff].map(l => land.levels.find(o => o.l === l).mesh); g.name = 'schurre'; let ready = null, state = 0, fresh = false, now = 2026, open = true, made = null;
  const show = () => { if (made) made.visible = open && now >= BUILT; };
  async function load() {
    const { SLOPE, SCREE, WALLS } = await import('./schurre-detail.js'), slope = await mesh(SLOPE, material(), rim), loose = rocky(new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true }), .25);
    const W = new Int16Array(await bytes(WALLS)); made = stones(walls(W), loose); made.add(strip(W)); const all = new THREE.Group().add(slope, stones(blocks(new Uint8Array(await bytes(SCREE)), ground), loose), made); show(); await prepare(all); g.add(...all.children);
    for (const f of fields) without(f, inside); state = 2; fresh = true;
  }
  const start = () => ready ||= load().catch(e => { ready = null; console.error(e); });
  return { g, load: start, get ready() { return state === 2; }, year(y, o) { now = y; open = o; show(); }, step(cam) { if (!ready && cam.position.distanceTo(MID) < NEAR) start(); if (fresh) { fresh = false; return true; } return false; } };
}
