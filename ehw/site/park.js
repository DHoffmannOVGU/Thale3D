// Friedenspark beside the station. Outline, paths, benches and the places of the sculptures come from OpenStreetMap.
// The trees and the height of the water tower are measured (tools/heights); every year shows the trees of 2024. The shape of the tower is simplified.
import * as THREE from './vendor/three.js';
import { mergeGeometries } from './vendor/BufferGeometryUtils.js';
import { petri } from './houses.js';
import { M, box, cyl, rng } from './build.js';
import { PARK } from './geo.js';
import { forest } from './trees.js';
import { ground, sheet, bands } from './terrain.js';
import { PARK_TREES } from './tree-heights.js';
import { measured } from './town-trees.js';
import { PLACES } from './myths-places.js';

const mat = (color, o) => new THREE.MeshStandardMaterial({ color, roughness: .95, ...o });
const lawn = mat(0x86a257), gravel = mat(0xd9cba9), kerb = mat(0xa89f8a), asphalt = mat(0x96989a), oak = mat(0x8d6238), stone = mat(0xa9a59b), rubble = mat(0xa58f74);

const inside = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
const toLine = (l, x, z) => { let best = 1e9, dir = 0; for (let i = 1; i < l.length; i++) { const [ax, az] = l[i - 1], dx = l[i][0] - ax, dz = l[i][1] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))), d = Math.hypot(ax + t * dx - x, az + t * dz - z); if (d < best) { best = d; dir = Math.atan2(az + t * dz - z, ax + t * dx - x); } } return [best, dir]; };
const nearest = (x, z) => PARK.paths.map(p => toLine(p[1], x, z)).sort((a, b) => a[0] - b[0])[0];

// Park trees: mostly wide broadleaf crowns, with a few birches and spruces. The kinds are assumed.
export function trees(list) { const rn = rng(1913); return forest(list.map(([x, z, h]) => { const v = rn(); return [x, z, h, v < .45 ? 'oak' : v < .82 ? 'beech' : v < .94 ? 'birch' : 'spruce']; }), ground); }

function bench(x, z, ry) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry;
  g.add(box(2, .1, .5, oak, 0, .5, 0), box(2, .5, .08, oak, 0, .85, -.26)); for (const s of [-.8, .8]) g.add(box(.1, .5, .45, M.dark, s, .25, 0)); return g;
}
const spire = (r, h, m, y, seg) => { const o = new THREE.Mesh(new THREE.ConeGeometry(r, h, seg), m); o.position.y = y + h / 2; o.castShadow = true; return o; };

// St. Petri (houses.js) and the water tower
export function landmarks() {
  const all = new THREE.Group(), g = new THREE.Group(), tower = new THREE.Group(); g.position.set(38.7, 0, 292); g.rotation.y = 15 * Math.PI / 180; all.add(g);
  g.add(petri());
  const w = new THREE.Group(); w.position.set(128.4, 0, 293.1); tower.add(w);
  // surveyed: 14.2 m to the tip, eaves at 9.7 m, about 8 m across
  w.add(cyl(3.3, 1, stone, 0, .5, 0, 'y', 3.2, 24), cyl(3.1, 6, M.brick2, 0, 4, 0, 'y', 2.9, 24), cyl(2.9, .8, M.trim, 0, 7.2, 0, 'y', 3.7, 24), cyl(3.7, 2.2, M.plaster, 0, 8.7, 0, 'y', 3.7, 24), spire(4.2, 4.4, M.roof, 9.8, 24)); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, o = box(.8, 1, .3, M.glass, Math.cos(a) * 3.7, 8.8, Math.sin(a) * 3.7); o.rotation.y = Math.PI / 2 - a; w.add(o); if (i % 2) { const p = box(.7, 1.4, .5, M.glass, Math.cos(a) * 2.95, 4.4, Math.sin(a) * 2.95); p.rotation.y = Math.PI / 2 - a; w.add(p); } }
  return { church: all, tower };
}

export function park(b) {
  const g = new THREE.Group(), at = new THREE.Group(), add = (o, x, z, ry = 0, s = 1) => { o.position.set(x, ground(x, z) + .3, z); o.rotation.y = ry; o.scale.setScalar(s); at.add(o); }; g.position.set(b.p[0], 0, b.p[1]); at.position.set(-b.p[0], 0, -b.p[1]); g.add(at);
  const strips = (list, m, up) => at.add(bands(list.map(([w, l]) => [w, ...l.flat()]), m, up)), wide = k => k === 1 ? 4.2 : 3;
  at.add(sheet(PARK.lawn, lawn, .3)); strips(PARK.paths.map(([k, l]) => [wide(k) + .7, l]), kerb, .36); strips(PARK.paths.filter(p => p[0] === 1).map(([k, l]) => [wide(k), l]), asphalt, .42); strips(PARK.paths.filter(p => p[0] !== 1).map(([k, l]) => [wide(k), l]), gravel, .42);
  // small round place where the main paths cross
  const ring = r => Array.from({ length: 28 }, (_, i) => [45.5 + Math.cos(i * Math.PI / 14) * r, 193 + Math.sin(i * Math.PI / 14) * r]); at.add(sheet(ring(8.2), kerb, .39), sheet(ring(7.8), gravel, .45));
  // open-air stage in the "Kaffeeloch": gravel floor, retaining wall, rising rows of seats
  at.add(sheet(PARK.stage, gravel, .4)); { const up = ground(133, 224); const a = [120.5, 228.4], c = [144.1, 234.1], L = Math.hypot(c[0] - a[0], c[1] - a[1]), ry = -Math.atan2(c[1] - a[1], c[0] - a[0]); const w = box(L, 1.6, .6, stone, (a[0] + c[0]) / 2, up + .8, (a[1] + c[1]) / 2); w.rotation.y = ry; at.add(w); for (let i = 0; i < 4; i++) { const s = box(L - 5 - i * 3, .45 + i * .4, 1, i % 2 ? stone : rubble, 136 + i * .8 + .5, up + (.45 + i * .4) / 2, 217 - i * 2.4); s.rotation.y = ry; at.add(s); } }
  const things = [[86.4, 176.4], [21.4, 189.4], [36.3, 198.7]], busy = (x, z) => nearest(x, z)[0] < 4 || things.some(t => Math.hypot(t[0] - x, t[1] - z) < 9) || inside(PARK.stage, x, z) || Math.hypot(x - 39, z - 292) < 24 || Math.hypot(x - 128, z - 293) < 11 || Math.hypot(x - 50, z - 304) < 13 || Math.hypot(x - 45, z - 193) < 11;
  const leaves = forest(measured(PARK_TREES), ground); at.add(leaves); b.lift = ground(...b.p);
  // the carved benches and the sculptures of the Mythenweg are in myths-places.js
  PARK.benches.filter(([x, z]) => !Object.values(PLACES).some(p => Math.hypot(p.at[0] - x, p.at[1] - z) < 1)).forEach(([x, z]) => add(bench(0, 0, 0), x, z, Math.PI / 2 - nearest(x, z)[1], 1.25));
  { const s = new THREE.Group(); s.add(box(4, .4, 3, stone, 0, .2, 0), box(1.7, 3.2, .7, stone, 0, 2, 0)); add(s, 36.3, 201, 0); }
  // bus shelters on the station side
  for (const [x, z] of [[50.9, 117.1], [33.2, 119.3], [69.5, 114.4]]) { const s = new THREE.Group(); s.add(box(7.6, .25, 2.6, M.roof, 0, 2.8, 0), box(7.4, 2, .08, M.glass, 0, 1.4, 1.1)); for (const k of [-3.5, 0, 3.5]) s.add(box(.12, 2.7, .12, M.dark, k, 1.35, 1)); add(s, x, z, .1); }
  at.children.slice(1).forEach(o => o.traverse(c => { c.userData.keep = true; })); // the certainty colours mark only the lawn
  const none = () => new THREE.Group(); g.userData = { b, trees: leaves, shell: at, cut: none(), back: none(), stacks: none() }; return g;
}
