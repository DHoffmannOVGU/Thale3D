// Friedenspark beside the station. Outline, paths, trees, benches and the places of the sculptures come from OpenStreetMap.
// The shapes of the sculptures and the water tower are simplified, and the smaller fill-in trees are illustrative.
import * as THREE from './vendor/three.js';
import { mergeGeometries } from './vendor/BufferGeometryUtils.js';
import { petri } from './houses.js';
import { M, box, cyl, area, rng } from './build.js';
import { PARK } from './geo.js';

const mat = (color, o) => new THREE.MeshStandardMaterial({ color, roughness: .95, ...o });
const lawn = mat(0x86a257), gravel = mat(0xd9cba9), kerb = mat(0xa89f8a), asphalt = mat(0x96989a), bark = mat(0x6b5140), oak = mat(0x8d6238), stone = mat(0xa9a59b), rubble = mat(0xa58f74);

const inside = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
const toLine = (l, x, z) => { let best = 1e9, dir = 0; for (let i = 1; i < l.length; i++) { const [ax, az] = l[i - 1], dx = l[i][0] - ax, dz = l[i][1] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))), d = Math.hypot(ax + t * dx - x, az + t * dz - z); if (d < best) { best = d; dir = Math.atan2(az + t * dz - z, ax + t * dx - x); } } return [best, dir]; };
const nearest = (x, z) => PARK.paths.map(p => toLine(p[1], x, z)).sort((a, b) => a[0] - b[0])[0];

// Flat path with round joints, so corners stay closed
function way(pts, w, m, y) {
  const geos = [];
  pts.forEach((p, i) => {
    const c = new THREE.CircleGeometry(w / 2, 14); c.rotateX(-Math.PI / 2); c.translate(p[0], y, p[1]); geos.push(c);
    if (!i) return; const q = pts[i - 1], dx = p[0] - q[0], dz = p[1] - q[1], s = new THREE.PlaneGeometry(Math.hypot(dx, dz), w); s.rotateX(-Math.PI / 2); s.rotateY(-Math.atan2(dz, dx)); s.translate((p[0] + q[0]) / 2, y, (p[1] + q[1]) / 2); geos.push(s);
  });
  const o = new THREE.Mesh(mergeGeometries(geos), m); o.receiveShadow = true; return o;
}

// Broadleaf trees: a trunk and a crown of several leaf masses
export function trees(list) {
  const g = new THREE.Group(), rn = rng(1913), per = 6, crown = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), mat(0xffffff, { flatShading: true }), list.length * per), trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(.6, 1, 1, 8), bark, list.length), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color();
  list.forEach(([x, z, h], i) => {
    const hue = .2 + rn() * .08, light = .11 + rn() * .06, r = h * .3; m.compose(new THREE.Vector3(x, h * .24, z), q.identity(), new THREE.Vector3(h * .035, h * .48, h * .035)); trunk.setMatrixAt(i, m);
    for (let k = 0; k < per; k++) { const a = k * 1.26 + rn(), d = k ? r * .55 : 0, s = r * (k ? .52 + rn() * .2 : .85); e.set(rn() * 3, rn() * 3, 0); m.compose(new THREE.Vector3(x + Math.cos(a) * d, h * (k ? .52 + rn() * .2 : .72), z + Math.sin(a) * d), q.setFromEuler(e), new THREE.Vector3(s, s * .85, s)); crown.setMatrixAt(i * per + k, m); crown.setColorAt(i * per + k, c.setHSL(hue, .46, light + (k ? rn() * .03 : .04))); }
  });
  crown.castShadow = trunk.castShadow = crown.receiveShadow = true; g.add(trunk, crown); return g;
}

function bench(x, z, ry) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry;
  g.add(box(2, .1, .5, oak, 0, .5, 0), box(2, .5, .08, oak, 0, .85, -.26)); for (const s of [-.8, .8]) g.add(box(.1, .5, .45, M.dark, s, .25, 0)); return g;
}
// Bench carved as two serpents, at the place given by Waymarking
function serpents() {
  const g = new THREE.Group(); g.add(box(2.6, .22, .6, oak, 0, .55, 0));
  for (const s of [-1, 1]) { const c = new THREE.CatmullRomCurve3([[.2, .25], [.8, .5], [1.35, .3], [1.75, .8], [1.45, 1.5], [1, 1.35]].map(p => new THREE.Vector3(p[0] * s, p[1], -.25))); const t = new THREE.Mesh(new THREE.TubeGeometry(c, 30, .16, 8), oak); t.castShadow = true; g.add(t, box(.42, .24, .3, oak, .9 * s, 1.33, -.25)); }
  return g;
}
// Sleipnir, Odin's horse with eight legs
function sleipnir() {
  const g = new THREE.Group(), limb = (a, b, r1, r2) => { const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), o = cyl(r1, d.length(), oak, 0, 0, 0, 'y', r2, 10); o.position.copy(A).addScaledVector(d, .5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); g.add(o); };
  const body = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), oak); body.scale.set(1.35, .58, .5); body.position.y = 1.95; body.castShadow = true; g.add(body, box(3.4, .35, 1.4, stone, 0, .17, 0));
  limb([1, 2.1, 0], [1.75, 3.15, 0], .36, .2); limb([1.65, 3.15, 0], [2.35, 2.75, 0], .23, .13); limb([1.62, 3.2, .1], [1.6, 3.5, .12], .07, .02); limb([1.62, 3.2, -.1], [1.6, 3.5, -.12], .07, .02);
  limb([-1.25, 2.15, 0], [-1.95, 1.2, 0], .14, .05);
  [1.05, .65, -.6, -1].forEach((x, i) => { for (const z of [-.28, .28]) { const k = (i % 2 ? -.25 : .25) + (z > 0 ? .12 : -.12); limb([x, 1.75, z], [x + k, 1.05, z], .17, .11); limb([x + k, 1.05, z], [x + k * .4, .34, z], .11, .09); } });
  return g;
}
function norns() {
  const g = new THREE.Group(); g.add(cyl(2.3, .3, stone, 0, .15, 0));
  for (let i = 0; i < 3; i++) { const a = i * 2.094 + .5, x = Math.cos(a) * 1.05, z = Math.sin(a) * 1.05, h = 2.1 + i * .18; g.add(cyl(.46, h, oak, x, .3 + h / 2, z, 'y', .24, 12)); const s = new THREE.Mesh(new THREE.SphereGeometry(.25, 14, 10), oak); s.position.set(x, .52 + h, z); s.scale.y = 1.25; s.castShadow = true; const v = new THREE.Mesh(new THREE.ConeGeometry(.4, .75, 12, 1, true), oak); v.position.set(x, .55 + h, z); g.add(s, v); }
  return g;
}
const spire = (r, h, m, y, seg) => { const o = new THREE.Mesh(new THREE.ConeGeometry(r, h, seg), m); o.position.y = y + h / 2; o.castShadow = true; return o; };

// St. Petri (houses.js) and the water tower
export function landmarks() {
  const all = new THREE.Group(), g = new THREE.Group(), tower = new THREE.Group(); g.position.set(38.7, 0, 292); g.rotation.y = 15 * Math.PI / 180; all.add(g);
  g.add(petri());
  const w = new THREE.Group(); w.position.set(128.4, 0, 293.1); tower.add(w);
  w.add(cyl(4.9, 2, stone, 0, 1, 0, 'y', 4.7, 24), cyl(4.3, 17, M.brick2, 0, 10, 0, 'y', 3.7, 24), cyl(3.7, 2, M.trim, 0, 19, 0, 'y', 5, 24), cyl(5, 6, M.plaster, 0, 23, 0, 'y', 5, 24), spire(5.6, 4.2, M.tile, 26, 24)); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, o = box(1, 1.8, .3, M.glass, Math.cos(a) * 5, 23.2, Math.sin(a) * 5); o.rotation.y = Math.PI / 2 - a; w.add(o); if (i % 2) { const p = box(.8, 1.6, .5, M.glass, Math.cos(a) * 4, 9, Math.sin(a) * 4); p.rotation.y = Math.PI / 2 - a; w.add(p); } }
  return { church: all, tower };
}

export function park(b) {
  const g = new THREE.Group(), at = new THREE.Group(), add = (o, x, z, ry = 0, s = 1) => { o.position.set(x, 0, z); o.rotation.y = ry; o.scale.setScalar(s); at.add(o); }; g.position.set(b.p[0], 0, b.p[1]); at.position.set(-b.p[0], 0, -b.p[1]); g.add(at);
  at.add(area(PARK.lawn, lawn, .07)); PARK.paths.forEach(([k, l]) => { const w = k === 1 ? 4.2 : 3; at.add(way(l, w + .7, kerb, .1), way(l, w, k === 1 ? asphalt : gravel, .13)); });
  // small round place where the main paths cross
  for (const [r, m, y] of [[8.2, kerb, .115], [7.8, gravel, .14]]) at.add(way([[45.5, 193]], r * 2, m, y));
  // open-air stage in the "Kaffeeloch": gravel floor, retaining wall, rising rows of seats
  at.add(area(PARK.stage, gravel, .12)); { const a = [120.5, 228.4], c = [144.1, 234.1], L = Math.hypot(c[0] - a[0], c[1] - a[1]), ry = -Math.atan2(c[1] - a[1], c[0] - a[0]); const w = box(L, 1.6, .6, stone, (a[0] + c[0]) / 2, .8, (a[1] + c[1]) / 2); w.rotation.y = ry; at.add(w); for (let i = 0; i < 4; i++) { const s = box(L - 5 - i * 3, .45 + i * .4, 1, i % 2 ? stone : rubble, 136 + i * .8 + .5, (.45 + i * .4) / 2, 217 - i * 2.4); s.rotation.y = ry; at.add(s); } }
  const things = [[86.4, 176.4], [21.4, 189.4], [36.3, 198.7], [65.7, 175.7]], busy = (x, z) => nearest(x, z)[0] < 4 || things.some(t => Math.hypot(t[0] - x, t[1] - z) < 9) || inside(PARK.stage, x, z) || Math.hypot(x - 39, z - 292) < 24 || Math.hypot(x - 128, z - 293) < 11 || Math.hypot(x - 50, z - 304) < 13 || Math.hypot(x - 45, z - 193) < 11;
  const rn = rng(1945), list = PARK.trees.map(([x, z]) => [x, z, 13 + rn() * 7]); let guard = 0; while (list.length < PARK.trees.length + 55 && guard++ < 6000) { const x = -60 + rn() * 230, z = 125 + rn() * 215; if (inside(PARK.lawn, x, z) && !busy(x, z) && [[4, 0], [-4, 0], [0, 4], [0, -4]].every(k => inside(PARK.lawn, x + k[0], z + k[1])) && list.every(t => Math.hypot(t[0] - x, t[1] - z) > 8)) list.push([x, z, 7 + rn() * 6]); }
  at.add(trees(list));
  PARK.benches.forEach(([x, z]) => add(bench(0, 0, 0), x, z, Math.PI / 2 - nearest(x, z)[1], 1.25));
  add(sleipnir(), 86.4, 176.4, .35, 1.5); add(norns(), 21.4, 189.4, 0, 1.4); add(serpents(), b.bench[0], b.bench[1], Math.PI / 2 - nearest(...b.bench)[1], 1.5);
  { const s = new THREE.Group(); s.add(box(4, .4, 3, stone, 0, .2, 0), box(1.7, 3.2, .7, stone, 0, 2, 0)); add(s, 36.3, 201, 0); }
  // bus shelters on the station side
  for (const [x, z] of [[50.9, 117.1], [33.2, 119.3], [69.5, 114.4]]) { const s = new THREE.Group(); s.add(box(7.6, .25, 2.6, M.roof, 0, 2.8, 0), box(7.4, 2, .08, M.glass, 0, 1.4, 1.1)); for (const k of [-3.5, 0, 3.5]) s.add(box(.12, 2.7, .12, M.dark, k, 1.35, 1)); add(s, x, z, .1); }
  at.children.slice(1).forEach(o => o.traverse(c => { c.userData.keep = true; })); // the certainty colours mark only the lawn
  const none = () => new THREE.Group(); g.userData = { b, shell: at, cut: none(), back: none(), stacks: none() }; return g;
}
