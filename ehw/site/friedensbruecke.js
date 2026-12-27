// The Friedensbrücke over the Bode at Brückenstraße, with the junction north of it and the roundabout to the south.
// Measured: outline, kerbs, lamps, junction and roundabout (state aerial photos of 2014 to 2026) and the height of the deck (surface
// model 2024, about 4 m above the water). A bridge of the same course and width is on the aerial photo of 1953. Assumed: everything
// below the deck (a concrete beam on two piers), the railing, the look before 1953 and that the roundabout came after 1990.
import * as THREE from './vendor/three.js';
import { kit, paint } from './lifts.js';
import { ground, sheet } from './terrain.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), DECK = -9.68, WALK = DECK + .15, WATER = -14.05;
const ROAD = 0x8d8c89, STONE = 0xc4beb1, CONCRETE = 0xb3ada0, PIER = 0x9b9587, STEEL = 0x5d6a63, LAMP = 0x6f7672, WHITE = 0xf2f0ea;
// Outer edges of the deck and the kerbs, from south to north; the west side swings out into the street along the Bode
const WEST = [[599.3, -324.9], [604.9, -340.5], [611.1, -355.4], [612, -360.4], [610.1, -365.2], [604.2, -369.1]], KERB_W = [[601.7, -324.9], [612.6, -350.4], [614.3, -359], [612.4, -366.2], [605.4, -371.2]], EAST = [[610.5, -321.3], [617.2, -337.2], [625.4, -358.7]], KERB_E = [[608.4, -321.3], [623.3, -358.7]];
const LAMPS = [[601.4, -327.2, 1], [609.1, -351.2, 1], [609.4, -363.4, 1], [614.4, -333.4, -1], [621, -349.2, -1], [625.2, -359.1, -1]];
const RING = [592.3, -291.3], NORTH = [[614.3, -359], [612.4, -366.2], [605.4, -371.2], [598, -373.5], [597.5, -380], [617, -374.6], [627, -377], [632.5, -375.5], [636, -368.2], [634, -362.6], [627, -361.6], [623.3, -358.7]], SOUTH = [[601.7, -324.9], [597.7, -315.1], [593.6, -307.5], [590.5, -304], [597, -303], [604.6, -297], [604.4, -302], [604.6, -307.5], [606, -312], [608.4, -321.3]];
const circle = r => Array.from({ length: 36 }, (_, i) => [RING[0] + Math.cos(i / 18 * Math.PI) * r, RING[1] + Math.sin(i / 18 * Math.PI) * r]);
// Points every step metres along a line
const along = (P, step) => { const o = []; let left = 0; for (let i = 1; i < P.length; i++) { const [a, b] = P[i - 1], [c, d] = P[i], l = Math.hypot(c - a, d - b); for (; left < l; left += step) o.push([a + (c - a) * left / l, b + (d - b) * left / l]); left -= l; } o.push(P.at(-1)); return o; };

export function friedensbruecke() {
  const g = new THREE.Group(), k = kit(), plate = (c, P, y0, y1) => k.add(new THREE.ExtrudeGeometry(new THREE.Shape(P.map(p => new THREE.Vector2(p[0], -p[1]))), { depth: y1 - y0, bevelEnabled: false }).rotateX(-Math.PI / 2), c, new THREE.Matrix4().makeTranslation(0, y0, 0));
  // deck: carriageway, raised footways, edge beams
  plate(CONCRETE, [...WEST.slice(0, 4), [614.3, -359.6], [625.4, -359.6], ...EAST.toReversed()], DECK - .75, DECK - .1); plate(ROAD, [...KERB_W.slice(0, 3), ...KERB_E.toReversed()], DECK - .03, DECK);
  plate(STONE, [...WEST, ...KERB_W.toReversed()], DECK - .6, WALK); plate(STONE, [...EAST, ...KERB_E.toReversed()], DECK - .6, WALK);
  const rim = P => { for (let i = 1; i < P.length; i++) { const a = V(P[i - 1][0], WALK - .12, P[i - 1][1]), b = V(P[i][0], WALK - .12, P[i][1]), d = b.clone().sub(a); k.box(CONCRETE, d.length() + .1, .5, .32, (a.x + b.x) / 2, WALK - .17, (a.z + b.z) / 2, -Math.atan2(d.z, d.x)); } }; rim(WEST); rim(EAST);
  // beams, two piers, abutments with their wing walls
  const turn = -Math.atan2(-37.4, 14.9), mid = t => [604.9 + 14.6 * t, -323.1 - 36.6 * t], u = [Math.cos(turn), -Math.sin(turn)], n = [-u[1], u[0]], at = (t, s) => { const m = mid(t); return [m[0] + n[0] * s, m[1] + n[1] * s]; };
  for (const s of [-4.4, -1.5, 1.5, 4.4]) { const p = at(.5, s); k.box(CONCRETE, 39.4, .7, .8, p[0], DECK - 1.05, p[1], turn); }
  for (const t of [.32, .68]) { const p = at(t, 0); k.box(PIER, 1, 5, 10, p[0], DECK - 3.85, p[1], turn).box(CONCRETE, 1.5, .4, 10.8, p[0], DECK - 1.5, p[1], turn); for (const s of [-5, 5]) { const q = at(t, s); k.add(new THREE.CylinderGeometry(.5, .5, 5, 10), PIER, new THREE.Matrix4().makeTranslation(q[0], DECK - 3.85, q[1])); } }
  for (const [t, d] of [[0, -.9], [1, .9]]) { const p = mid(t); k.box(PIER, 2.2, 5.2, 10.6, p[0] + u[0] * d, DECK - 3.2, p[1] + u[1] * d, turn); }
  const wall = P => { for (let i = 1; i < P.length; i++) { const [a, b] = P[i - 1], [c, d] = P[i], l = Math.hypot(c - a, d - b); k.box(PIER, l + .3, 4.6, .5, (a + c) / 2, WALK - 2.35, (b + d) / 2, -Math.atan2(d - b, c - a)); } }; wall(WEST.slice(3)); wall([[625.4, -358.9], [634, -358.7]]); wall([[610.5, -321.3], [619.1, -316.3]]); wall([[599.3, -324.9], [594.6, -326.4]]);
  // railing with upright bars, and lamps
  for (const P of [WEST, [...EAST, [634, -358.7]]]) {
    for (const y of [.12, 1.02]) for (let i = 1; i < P.length; i++) k.bar(STEEL, V(P[i - 1][0], WALK + y, P[i - 1][1]), V(P[i][0], WALK + y, P[i][1]), y > 1 ? .045 : .03, undefined, 5);
    for (const [x, z] of along(P, 2)) k.box(STEEL, .08, 1.04, .08, x, WALK + .52, z); for (const [x, z] of along(P, .25)) k.box(STEEL, .025, .9, .025, x, WALK + .57, z);
  }
  for (const [x, z, s] of LAMPS) { const a = x + n[0] * -s * -1.5, b = z + n[1] * -s * -1.5; k.bar(LAMP, V(x, WALK, z), V(x, WALK + 7.4, z), .09, .055, 7).bar(LAMP, V(x, WALK + 7.4, z), V(a, WALK + 7.7, b), .045, .04, 5).box(0xd9dcd8, .75, .12, .3, a, WALK + 7.7, b, turn + Math.PI / 2); }
  const bridge = new THREE.Mesh(k.done(), paint({ roughness: .9 })); bridge.castShadow = bridge.receiveShadow = true; g.add(bridge);
  // the streets at both ends lie on the land and meet the deck
  const flat = (P, c, up) => { const o = sheet(P, new THREE.MeshStandardMaterial({ color: c, roughness: 1, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), up, 3), p = o.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), t = ((x - 604.9) * u[0] + (z + 323.1) * u[1]), d = Math.max(0, t < 20 ? -t : t - 39.4), w = Math.max(0, 1 - d / 9); if (Math.abs((x - 604.9) * n[0] + (z + 323.1) * n[1]) < 16) p.setY(i, (w ? Math.max(p.getY(i), DECK - .5 + up) : p.getY(i)) * (1 - w) + (DECK + up - .42) * w); } return o; };
  g.add(flat(NORTH, ROAD, .42), flat(SOUTH, ROAD, .42)); const walks = [[[604.6, -307.5], [606, -312], [608.4, -321.3], [610.5, -321.3], [608, -311.5], [606.3, -306.5]], [[601.7, -324.9], [597.7, -315.1], [593.6, -307.5], [592.2, -309.4], [595.6, -315.8], [599.3, -324.9]]]; for (const P of walks) g.add(flat(P, STONE, .5));
  const ring = new THREE.Group(); ring.add(flat(circle(13.6), ROAD, .43), flat(circle(7.8), STONE, .5), flat(circle(4.7), 0x6f8a45, .62)); const b = kit(), bush = [[0, 0, 1.5], [1.9, 1.2, 1], [-1.8, 1, 1.1], [.4, -2.1, 1], [-1.5, -1.6, .8]]; for (const [x, z, r] of bush) b.add(new THREE.IcosahedronGeometry(r, 1).scale(1, .85, 1), 0x587a35, new THREE.Matrix4().makeTranslation(RING[0] + x, ground(...RING) + .5 + r * .5, RING[1] + z)); const bushes = new THREE.Mesh(b.done(), paint({ roughness: 1 })); bushes.castShadow = true; ring.add(bushes); g.add(ring);
  // give-way line and centre line of the junction
  const w = kit(); for (const [a, c] of [[[619.4, -368.5], [614.9, -359.6]], [[631, -376], [625.9, -363.5]]]) for (const [x, z] of along([a, c], 1.6)) w.box(WHITE, .9, .03, .16, x, 0, z, -Math.atan2(c[1] - a[1], c[0] - a[0])); const lines = new THREE.Mesh(w.done(), paint({ roughness: 1 })), q = lines.geometry.attributes.position; for (let i = 0; i < q.count; i++) q.setY(i, q.getY(i) + Math.max(DECK + .05, ground(q.getX(i), q.getZ(i)) + .47)); g.add(lines);
  return { g, year: y => { ring.visible = y > 1990; g.visible = y >= 1912; } };
}
