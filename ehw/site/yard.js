// The works yard and the station as they are today, on their real ground (relief.js): colours of the ground, trees, streets and the big
// car park. Trees are measured (state surface model of 2024), their kinds assumed. Bay lines and parked cars follow the state's aerial
// photo of 29 May 2026. Baked by tools/yard-bake and tools/street-bake. Works that stood here before 2019 are in app.js and life.js.
import * as THREE from './vendor/three.js';
import { mergeGeometries } from './vendor/BufferGeometryUtils.js';
import DATA, { change, height, blockAt } from './relief.js';
import { bytes, flatland, std } from './terrain.js';
import { onRiver } from './bed.js';
import { west } from './geo.js';
import { forest } from './trees.js';
import { build } from './streets.js';
import { small } from './phone.js';
import { TONES, LINES, CARS } from './yard-parking.js';

const UP = .43, rows = async (s, k) => { const a = new Int16Array(await bytes(s)), n = a.length / k; return Array.from({ length: n }, (_, i) => Array.from({ length: k }, (_, j) => a[j * n + i])); };
// Is a point on the ground that belongs to this file? The slope west of the Bode and the finished parks keep their own look
export const inYard = (x, z) => blockAt(x, z) > 0 && Math.abs(flatland(x, z)) < .01 && !west(x, z);

// Ground in the tones of the aerial photo, softly broken up, fading out towards the rest of the land and the river
function paint(px) {
  const w = DATA.nx * 10, h = DATA.nz * 10, a = new Uint8Array(w * h * 4), on = new Float32Array(w * h), c = DATA.tones.map(t => [t >> 16, t >> 8 & 255, t & 255]);
  for (let j = 0; j < h; j += 2) for (let i = 0; i < w; i += 2) { const x = DATA.x0 + i * 2 + 2, z = DATA.z0 + j * 2 + 2, d = inYard(x, z) ? Math.min(1, Math.max(0, ((onRiver(x, z)?.d ?? 99) - 5) / 6)) : 0; on[j * w + i] = on[j * w + i + 1] = on[(j + 1) * w + i] = on[(j + 1) * w + i + 1] = d; }
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { let s = 0; for (const [p, q] of [[0, 0], [-4, 0], [4, 0], [0, -4], [0, 4], [-2, -2], [2, 2], [-2, 2], [2, -2]]) s += on[Math.min(h - 1, Math.max(0, j + q)) * w + Math.min(w - 1, Math.max(0, i + p))]; s = Math.max(0, s / 9 * 2 - 1); const k = j * w + i, v = .9 + .12 * Math.abs(Math.sin(i * 12.9898 + j * 78.233) * 43758.5453 % 1); for (let m = 0; m < 3; m++) a[k * 4 + m] = c[px[k]][m] * v; a[k * 4 + 3] = 255 * s; }
  const T = new THREE.DataTexture(a, w, h); T.colorSpace = THREE.SRGBColorSpace; T.magFilter = THREE.LinearFilter; T.minFilter = THREE.LinearMipmapLinearFilter; T.generateMipmaps = true; T.anisotropy = 8; T.channel = 1; T.needsUpdate = true; return T;
}
// White lines on the asphalt, 12 cm wide, in pieces that follow the ground
function lines(list) {
  const v = []; for (const [x0, z0, x1, z1] of list) { const l = Math.hypot(x1 - x0, z1 - z0) || 1, n = Math.ceil(l / 3), a = -(z1 - z0) / l * .06, b = (x1 - x0) / l * .06; for (let i = 0; i < n; i++) { const p = [i, i + 1].map(k => [x0 + (x1 - x0) * k / n, z0 + (z1 - z0) * k / n]), y = p.map(q => height(...q) + UP + .02), q = [[p[0][0] - a, y[0], p[0][1] - b], [p[0][0] + a, y[0], p[0][1] + b], [p[1][0] - a, y[1], p[1][1] - b], [p[1][0] + a, y[1], p[1][1] + b]]; for (const k of [0, 1, 2, 2, 1, 3]) v.push(...q[k]); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(v.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); const o = new THREE.Mesh(g, std(0xf0f0ec, { side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -7, polygonOffsetUnits: -7 })); o.receiveShadow = true; return o;
}
// One plain car for all, 4.3 m long, x forwards
function cars(list) {
  const side = (p, w) => new THREE.ExtrudeGeometry(new THREE.Shape(p.map(q => new THREE.Vector2(...q))), { depth: w - .16, bevelEnabled: true, bevelThickness: .08, bevelSize: .06, bevelSegments: 1 }).translate(0, 0, -(w - .16) / 2), wheel = (x, z) => new THREE.CylinderGeometry(.32, .32, .2, 10).rotateX(Math.PI / 2).translate(x, .32, z);
  const parts = [[side([[-2.1, .3], [2.1, .3], [2.12, .72], [1.15, .92], [-2.05, .98]], 1.78), std(0xffffff, { roughness: .4 })], [mergeGeometries([side([[-1.85, .95], [1.1, .9], [.35, 1.4], [-1.45, 1.42]], 1.5), ...[-1.35, 1.35].flatMap(x => [-.82, .82].map(z => wheel(x, z).toNonIndexed()))]), std(0x23282c, { roughness: .35 })], [side([[-1.4, 1.42], [.32, 1.4], [.2, 1.47], [-1.3, 1.49]], 1.42), std(0xffffff, { roughness: .4 })]];
  const g = new THREE.Group(), M = new THREE.Matrix4(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), c = new THREE.Color(); for (const [i, [G, m]] of parts.entries()) { const o = new THREE.InstancedMesh(G, m, list.length); list.forEach(([x, z, t, tone], k) => { x /= 100; z /= 100; t = t / 1000 + (k * 7 % 5 ? 0 : Math.PI); const u = Math.cos(t), w = Math.sin(t), a = height(x + u * 1.3, z + w * 1.3), b = height(x - u * 1.3, z - w * 1.3); X.set(u, (a - b) / 2.6, w).normalize(); Z.crossVectors(X, Y.set(0, 1, 0)).normalize(); Y.crossVectors(Z, X); M.makeBasis(X, Y, Z).setPosition(x, (a + b) / 2 + UP, z); o.setMatrixAt(k, M); if (i !== 1) o.setColorAt(k, c.setHex(TONES[tone])); }); o.castShadow = i < 2 && !small(); o.receiveShadow = true; g.add(o); }
  return g;
}

// land: the landscape of terrain.js, with the pieces of today's ground from river.js. Returns the steps that build it, for the list in world.js
export async function yard(land, done) {
  const g = new THREE.Group(), [px, trees, marks, parked, way] = await Promise.all([bytes(DATA.paint).then(b => new Uint8Array(b)), rows(DATA.trees, 3), rows(LINES, 4), rows(CARS, 4), import('./streets/yard.js').then(async m => { const d = { ...m.default }; for (const q of 'asgpfkm') d[q] = await bytes(d[q]); return d; })]); while (!land.yard) await new Promise(r => setTimeout(r, 60)); land.g.add(g); change(on => { g.visible = on; });
  const pause = () => new Promise(r => setTimeout(r, 15)), W = DATA.nx * 20, D = DATA.nz * 20;
  const skin = std(0xffffff, { map: paint(px), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }); for (const geo of land.yard) { const p = geo.attributes.position, uv = new Float32Array(p.count * 2), q = new THREE.BufferGeometry(); for (let i = 0; i < p.count; i++) { uv[i * 2] = (p.getX(i) - DATA.x0) / W; uv[i * 2 + 1] = (p.getZ(i) - DATA.z0) / D; } q.setAttribute('position', p); q.setAttribute('normal', geo.attributes.normal); q.setAttribute('uv', geo.attributes.uv); q.setAttribute('uv1', new THREE.BufferAttribute(uv, 2)); q.setIndex(geo.index); const o = new THREE.Mesh(q, skin); o.receiveShadow = true; g.add(o); } done(); await pause();
  let x = 0, z = 0, h = 0; const list = trees.map(([a, b, c]) => [(x += a) / 10, (z += b) / 10, (h += c) / 10]).filter(([x, z]) => !west(x, z) || (onRiver(x, z)?.d ?? 99) < 12).map(([x, z, h], i) => [x, z, h, i * 13 % 10 < 4 ? 'birch' : i * 7 % 10 < 6 ? 'oak' : 'beech']); g.add(forest(list, height)); done(); await pause();
  const job = build(way, 0, -1); let r, t = performance.now(); while (!(r = job.next()).done) if (performance.now() - t > 8) { await pause(); t = performance.now(); } r.value.traverse(o => { if (o.userData.lot) { o.material = o.material.clone(); o.material.color.setHex(0x7b7879); } }); g.add(r.value, lines(marks.map(l => l.map(v => v / 100))), cars(parked)); done();
}
