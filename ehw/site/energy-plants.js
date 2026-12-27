// What more water power in Thale could look like (energy-more.js): small plants with an open water screw at three weirs, and a second upper basin at
// Wendefurth. Measured: water levels, falls and the ground. Everything built is a sketch of our own, not a plan by anyone.
import * as THREE from './vendor/three.js';
import { ground, SEA } from './terrain.js';
import { glade } from './trees.js';
import { paint } from './sights-kit.js';
import { tubes } from './energy-store.js';

const STONE = 0xb1aea4, STEEL = 0x8d979c, WATER = 0x3f7f86, BLUE = 0x1583c4;
// at: middle of the plant; flow: direction downstream; up and low: water above the weir and 100 m below it; from, to: where the water leaves the river and comes back
export const PLANTS = {
  village: { at: [5, -282], flow: [.77, -.64], up: -4.6, low: -7.7, from: [-83, -191], to: [11, -313], eye: [.93, -.1] },
  town: { at: [664, -322], flow: [.87, .5], up: -14.1, low: -16, from: [646, -335], to: [774, -348] },
  camp: { at: [1734, -116], flow: [.7, .7], up: -21.95, low: -23.6, from: [1689, -127], to: [1799, -79] }
};
const early = (o, n) => { o.traverse(m => { if (m.isMesh) { m.renderOrder = n; m.receiveShadow = false; } }); return o; }; // not for groups, whose order would put them before the sky
const sheet = (x0, x1, w, y0, y1, c) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([x0, y0, -w, x1, y1, -w, x1, y1, w, x0, y0, w], 3)); g.setIndex([0, 2, 1, 0, 3, 2]); g.computeVertexNormals(); return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: c, roughness: .25, side: THREE.DoubleSide })); };

function screw(len, r) { // three blades around a steel tube, along the local x axis
  const K = paint(), turns = len / 2.4, n = Math.round(turns * 20), at = (i, q, s) => { const a = i / n * turns * 2 * Math.PI + s; return [-len / 2 + i / n * len, Math.cos(a) * q, Math.sin(a) * q]; };
  for (const s of [0, 2.094, 4.189]) for (let i = 0; i < n; i++) K.quad(0xd5dadb, at(i, r * .45, s), at(i + 1, r * .45, s), at(i + 1, r, s), at(i, r, s));
  K.geo(0x6f797e, new THREE.CylinderGeometry(r * .45, r * .45, len + 1.6, 16), 0, 0, 0, [0, 0, Math.PI / 2]); return K.done();
}
function plant(p) {
  const g = new THREE.Group(), h = new THREE.Group(), turn = -Math.atan2(p.flow[1], p.flow[0]), W = 2.2, A = -16, B = 17, fall = p.up - p.low, len = Math.max(5, fall / Math.tan(.42)), a = -len / 2, b = len / 2;
  const spot = (x, z) => [p.at[0] + x * Math.cos(turn) + z * Math.sin(turn), p.at[1] - x * Math.sin(turn) + z * Math.cos(turn)], R = W + .5; let top = -1e9; for (let x = A; x <= B; x += 1.5) for (const z of [-R, 0, R]) top = Math.max(top, ground(...spot(x, z)));
  const up = Math.max(p.up, top - 2.2), low = up - fall; top = Math.max(top, up + .3); // the head race may lie a little higher than the river, but never deeper than two metres under the bank
  h.position.set(p.at[0], 0, p.at[1]); h.rotation.y = turn; g.add(h);
  // The pit lies below the ground of the model. It is drawn first, then an invisible lid over it, so that the ground behind the lid stays away
  const K = paint(); for (const z of [-R + .15, R - .15]) K.box(STONE, B - A, top - low + 2, .3, (A + B) / 2, low - 1.8, z); for (const x of [A, B]) K.box(STONE, .3, top - low + 2, 2 * R, x, low - 1.8, 0);
  K.box(STONE, a - A, .3, 2 * R, (A + a) / 2, up - 1.6, 0).box(STONE, B - b, .3, 2 * R, (B + b) / 2, low - 1.4, 0).bar(0x9a978d, [a, up - 1.55, 0], [b, low - 1.35, 0], 2 * W, .2); h.add(early(K.done(), -4));
  h.add(early(sheet(A, a, W, up, up, WATER), -4), early(sheet(b, B, W, low, low, WATER), -4), early(sheet(a, b, W * .8, up - .55, low - .3, 0x5f9aa0), -4));
  const hold = new THREE.Group(), s = screw(Math.hypot(len, fall), 1.5); hold.position.set(0, (up + low) / 2 + .1, 0); hold.rotation.z = -Math.atan2(fall, len); hold.add(early(s, -4)); h.add(hold);
  const lid = new THREE.Mesh(new THREE.PlaneGeometry(B - A, 2 * R).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide })); lid.position.set((A + B) / 2, top + .12, 0); lid.renderOrder = -3; h.add(lid);
  // Above the ground: kerb with railing, rack at the inlet, and the house with gear and generator across the upper end
  const Q = paint(), y = top - .5; for (const z of [-R - .15, R + .15]) { Q.box(STONE, B - A + .8, .85, .5, (A + B) / 2, y, z); for (let x = a + 1; x <= B; x += 2) Q.box(STEEL, .07, 1.1, .07, x, y + .8, z); for (const e of [1.1, 1.85]) Q.bar(STEEL, [a + 1, y + e, z], [B, y + e, z], .06); }
  for (const x of [A - .15, B + .15]) Q.box(STONE, .5, .85, 2 * R + .8, x, y, 0);
  for (let z = -W; z <= W; z += .3) Q.bar(0x59626a, [A + 3.4, up - .6, z], [A + 2.4, top + 1, z], .06); Q.box(0x2f6f4f, .3, .25, 2 * W + 1, A + 2.4, top + .9, 0);
  const HX = a - 2.4, P = [[HX - 2.6, -R - 1], [HX + 2.6, -R - 1], [HX + 2.6, R + 1], [HX - 2.6, R + 1]]; Q.walls(P, top + .3, top + 3.6, { c: 0xe4ded0, foot: [0x8f8b80, .5], rows: [{ y: 1.1, h: 1.2, w: 1.1, bay: 2.6, trim: 0x59626a }] }, -.6).gable(0x9c4a35, 5.2, 2 * R + 2, 1.9, HX, top + 3.6, 0, { turned: true, wall: 0xe4ded0, over: .4 }); h.add(Q.done());
  // the way of the water underground, as at the Therme: straight and dotted, since nobody has laid it out
  for (const [u, v] of [[p.from, spot(A, 0)], [spot(B, 0), p.to]]) { const n = Math.max(2, Math.round(Math.hypot(v[0] - u[0], v[1] - u[1]) / 4)), l = new THREE.InstancedMesh(new THREE.SphereGeometry(.55, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: false }), n), m = new THREE.Matrix4(); l.renderOrder = 7; l.frustumCulled = false; g.add(l);
    for (let i = 0; i < n; i++) { const k = (i + .5) / n, x = u[0] + (v[0] - u[0]) * k, z = u[1] + (v[1] - u[1]) * k; l.setMatrixAt(i, m.makeTranslation(x, Math.max(ground(x, z), p.low) + .6, z)); } }
  g.userData.step = dt => { s.rotation.x = (s.rotation.x + dt * 2.4) % (2 * Math.PI); }; return g; // about 23 turns a minute
}

// ---- second upper basin on the height north of the lake, laid out by us along the measured contours
const RIM = [[-6560, -4880], [-6340, -4850], [-6170, -4710], [-6130, -4520], [-6230, -4410], [-6430, -4410], [-6580, -4440], [-6630, -4600], [-6620, -4770]], CREST = 473 - SEA, LEVEL = 470 - SEA;
function basin() {
  const g = new THREE.Group(), n = 160, C = new THREE.CatmullRomCurve3(RIM.map(p => new THREE.Vector3(p[0], 0, p[1])), true, 'centripetal'), P = [], out = (p, k, y) => [p.x + p.nx * k, y, p.z + p.nz * k];
  for (let i = 0; i < n; i++) { const p = C.getPointAt(i / n), t = C.getTangentAt(i / n); P.push({ x: p.x, z: p.z, nx: t.z, nz: -t.x }); } if (Math.hypot(P[0].x + P[0].nx * 50 + 6390, P[0].z + P[0].nz * 50 + 4640) < Math.hypot(P[0].x + 6390, P[0].z + 4640)) for (const p of P) { p.nx *= -1; p.nz *= -1; }
  const K = paint(), toe = P.map(p => { let k = 0; while (k < 60 && CREST - k / 2 > ground(p.x + p.nx * k, p.z + p.nz * k) - 1) k += 1; return out(p, k, CREST - k / 2); });
  P.forEach((p, i) => { const j = (i + 1) % n, q = P[j]; K.top(0x8aa24f, out(p, 0, CREST), out(q, 0, CREST), toe[j], toe[i]).top(0xd8d2c0, out(p, -6, CREST), out(q, -6, CREST), out(q, 0, CREST), out(p, 0, CREST)).top(0x6a7074, out(p, -14, LEVEL - 1), out(q, -14, LEVEL - 1), out(q, -6, CREST), out(p, -6, CREST)); });
  const shape = new THREE.Shape(P.map(p => new THREE.Vector2(p.x - p.nx * 11, -(p.z - p.nz * 11)))), w = new THREE.Mesh(new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: BLUE, roughness: .25 })); w.position.y = LEVEL; g.add(K.done(), w);
  const t = tubes([-6570, -4440], [-6655, -3640], ground(-6570, -4440)); g.add(t.g);
  const H = paint(), y = ground(-6650, -3612); H.at(-6650, y - 2, -3612, 10).walls([[-24, -12], [24, -12], [24, 12], [-24, 12]], 0, 14, { c: 0xe4ded0, foot: [0x8f8b80, 3], rows: [{ y: 5, h: 5, w: 3, bay: 6, trim: 0x59626a }] }, -8).box(0x565c58, 50, .8, 26, 0, 14, 0); g.add(H.done());
  g.userData.step = t.step; return g;
}
export function build(scene) { // one group for each place; frees everything in close()
  const parts = { basin: basin(), village: plant(PLANTS.village), town: plant(PLANTS.town), camp: plant(PLANTS.camp) }; for (const k in parts) scene.add(parts[k]);
  glade(Object.values(PLANTS).flatMap(({ at: [x, z], flow: [a, b], eye: [u, v] = [.75, .55] }) => [[x - a * 9, z - b * 9, 9], [x + a * 9, z + b * 9, 10], ...[18, 36, 54].map(d => [x + u * d, z + v * d, 13])])); // no tree in the plants, nor between them and the camera
  return { step(k, dt) { parts[k]?.userData.step(dt); }, close() { glade([]); for (const k in parts) { parts[k].traverse(o => { o.geometry?.dispose(); }); parts[k].removeFromParent(); } } };
}
