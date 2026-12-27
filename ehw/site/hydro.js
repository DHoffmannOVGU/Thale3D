// The show power plant by the Bodetal Therme: a house on the bank of the Bode with a cell wheel and a water screw inside.
// Measured (state survey, laser scan and surface model of 2024, aerial photo of 2026): outline, eaves and ridge of the house, the basin
// behind it, and the water levels, 174.15 m above the weir and 170.0 m below the plant, so 4.1 m of fall. Reported: a wheel 6 m wide
// and 6 m high next to an Archimedean screw. Assumed: where exactly both stand inside, their look, the colours and the speed.
import * as THREE from './vendor/three.js';
import { paint } from './sights-kit.js';
import { waterMaterial } from './river.js';

export const PLANT = [-126, 176.4], WEIR = [-198, 321], BASIN = [[-118.1, 176], [-113, 179.1], [-111.5, 183.3], [-114.3, 195.5], [-117.9, 194.6], [-119.1, 188], [-122.5, 183.6]];
const TURN = -22.8, HIGH = 3.15, LOW = -1, W = 11.6, D = 13.4, EAVE = 5.6, R = 3, HUB = LOW + R + .1; // heights above 171 m; local x points upstream, z along the ridge
const rad = Math.PI / 180, STEEL = 0x8d979c, STONE = 0xa8a59b;
let shell = null, ghost = null, open = false;

// Water as flat pieces: outline [[x, z], …], height, direction and speed of the flow
function pool(P, y, speed, foam = 0) {
  const g = new THREE.BufferGeometry(), t = THREE.ShapeUtils.triangulateShape(P.map(p => new THREE.Vector2(...p)), []);
  g.setAttribute('position', new THREE.Float32BufferAttribute(P.flatMap(p => [p[0], y, p[1]]), 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.flatMap(() => [0, 1, 0]), 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(P.flatMap(p => [p[1], -p[0]]), 2)); g.setAttribute('flow', new THREE.Float32BufferAttribute(P.flatMap(() => [speed, foam, 1.2]), 3)); g.setIndex(t.flat());
  const o = new THREE.Mesh(g, waterMaterial()); o.renderOrder = 1; return o;
}
const box = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

// Cell wheel: two rims, a drum and bent cells, turning about the z axis
function wheel() {
  const K = paint(), n = 30, w = 6, p = (a, r, z) => [Math.cos(a) * r, Math.sin(a) * r, z];
  for (let i = 0; i < n; i++) {
    const a = i / n * 2 * Math.PI, b = (i + 1) / n * 2 * Math.PI;
    for (const z of [-w / 2, 0, w / 2]) K.quad(STEEL, p(a, R - .62, z), p(b, R - .62, z), p(b, R, z), p(a, R, z));
    K.quad(0x6f797e, p(a, R - .6, -w / 2), p(b, R - .6, -w / 2), p(b, R - .6, w / 2), p(a, R - .6, w / 2)); // floor of the cells
    K.quad(0x9aa4a8, p(a, R - .6, -w / 2), p(a + .1, R - .32, -w / 2), p(a + .1, R - .32, w / 2), p(a, R - .6, w / 2)).quad(0x9aa4a8, p(a + .1, R - .32, -w / 2), p(a + .3, R, -w / 2), p(a + .3, R, w / 2), p(a + .1, R - .32, w / 2));
  }
  for (const z of [-w / 2, 0, w / 2]) for (let i = 0; i < 10; i++) { const a = i / 10 * 2 * Math.PI; K.bar(0x7b868b, p(a, .2, z), p(a, R - .6, z), .14, .1); }
  K.geo(0x5d666b, new THREE.CylinderGeometry(.2, .2, w + 1.6, 14), 0, 0, 0, [Math.PI / 2, 0, 0]); return K.done();
}
// Archimedean screw along its own z axis
function screw(len, r) {
  const K = paint(), turns = len / 2.6, n = Math.round(turns * 22), at = (i, q, s) => { const a = i / n * turns * 2 * Math.PI + s; return [Math.cos(a) * q, Math.sin(a) * q, -len / 2 + i / n * len]; };
  for (const s of [0, 2 * Math.PI / 3, 4 * Math.PI / 3]) for (let i = 0; i < n; i++) K.quad(0x9aa4a8, at(i, .5, s), at(i + 1, .5, s), at(i + 1, r, s), at(i, r, s));
  K.geo(0x6f797e, new THREE.CylinderGeometry(.5, .5, len + 1, 16), 0, 0, 0, [Math.PI / 2, 0, 0]); return K.done();
}
function house() { // walls, gables and roof: solid outside, a faint outline while people look inside
  const K = paint(), wall = 0xd9d3c4, P = box(-W / 2, W / 2, -D / 2, D / 2);
  K.walls(P, HIGH + .6, EAVE, { c: wall, rows: [{ y: .5, h: 1.2, w: 1.5, bay: 3.2, trim: 0x59626a }] }, -.6).gable(0x565c58, W, D, 2.2, 0, EAVE, 0, { turned: true, wall, over: .35 }); return K.done();
}
function base() { // the pit that carries the house: concrete side walls down to the river, floor, step between the levels, gear and generators
  const K = paint(), t = .5; for (const z of [-D / 2 + t / 2, .75, D / 2 - t / 2]) K.box(STONE, W, HIGH + .6 - LOW + 1.5, t, 0, LOW - 1.5, z);
  K.box(STONE, W, 1, D, 0, LOW - 2, 0).box(STONE, 1.6, HIGH - LOW + .9, 6.4, W / 2 - .8, LOW - 1.5, -2.7).box(STONE, .8, HIGH - LOW + .9, D / 2 - 1, W / 2 - .4, LOW - 1.5, 3.8);
  for (const z of [-1, 1]) K.box(0xb9b5aa, 9.2, 1.2, 2.2, 1.6, HIGH - .4, z * (D / 2 + 1)); // paving beside the house
  for (let i = 0; i < 7; i++) { const a = (-.05 - i * .2) * 1, b = a - .2, q = R + .14, c = s => [Math.cos(s) * q + .1, HUB + Math.sin(s) * q]; const [x, y] = c(a), [u, v] = c(b); K.quad(STONE, [x, y, -5.8], [u, v, -5.8], [u, v, .4], [x, y, .4]); } // curved breast that keeps the water in the cells
  K.bar(STONE, [4.9, HIGH - 1.7, 3.6], [-5, LOW - 1.5, 3.6], 2.9, .3); // trough of the screw
  K.box(0x2f6f4f, 1.1, 1.1, 1.3, 0, HUB - .55, 1.35).box(0x3b4247, .5, HUB + .9, .5, 0, LOW, 1.2).box(0x2f6f4f, 1.3, 1, 1, 5.1, HIGH + 1.1, 3.6); return K.done();
}
function surroundings() { // retaining walls of the basin, and the rack where the water enters the house
  const K = paint(); BASIN.forEach((p, i) => { const q = BASIN[(i + 1) % BASIN.length]; if (i === BASIN.length - 1) return; K.bar(0xb9b5aa, [p[0], 3.6, p[1]], [q[0], 3.6, q[1]], .7, 2.9); });
  K.at(PLANT[0], 0, PLANT[1], TURN); for (let z = -5.6; z < 6; z += .35) K.bar(0x59626a, [W / 2 + .3, HIGH - 1, z], [W / 2 + .05, HIGH + .7, z], .05); K.at(); return K.done();
}

// Look inside: the house fades to a faint shape
const faint = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .13, depthWrite: false, side: THREE.DoubleSide });
export function inside(on) { open = on; if (shell) { shell.visible = !on; ghost.visible = on; } }

export function hydro() {
  const g = new THREE.Group(), h = new THREE.Group(), ball = new THREE.Sphere(new THREE.Vector3(PLANT[0], 2, PLANT[1]), 12); g.name = 'hydro'; h.position.set(PLANT[0], 0, PLANT[1]); h.rotation.y = TURN * rad; g.add(h, surroundings(), pool(BASIN, HIGH + .02, .25));
  shell = house(); ghost = house(); ghost.traverse(o => { if (o.isMesh) { o.material = faint; o.castShadow = o.receiveShadow = false; } }); h.add(shell, ghost, base()); inside(open);
  h.add(pool(box(3.05, W / 2 + .6, -5.8, .5), HIGH + .02, .9), pool(box(4.6, W / 2 + .6, 1, 6.2), HIGH + .02, .9), pool(box(-W / 2 - 1.5, 2.2, -5.8, .5), LOW + .06, 1.1, .5), pool(box(-W / 2 - 1.5, -4.2, 1, 6.2), LOW + .06, 1.1, .5));
  const w = wheel(); w.position.set(0, HUB, -2.7); h.add(w);
  const len = 10, tilt = Math.atan2(HIGH - LOW, 9), hold = new THREE.Group(), s = screw(len, 1.25); hold.position.set(-.1, (HIGH + LOW) / 2 + .1, 3.6); hold.rotation.set(0, Math.PI / 2, 0); s.rotation.order = 'YXZ'; const lean = new THREE.Group(); lean.rotation.x = -tilt; lean.add(s); hold.add(lean); h.add(hold);
  w.userData = { ball, reach: 260, move(t) { if (open) w.rotation.z = -t * .75 % (2 * Math.PI); } }; // 7 turns a minute, the rim about as fast as the water; the side towards the basin goes down; nothing moves behind closed walls
  s.userData = { ball, reach: 260, move(t) { if (open) s.rotation.z = -t * 2.6 % (2 * Math.PI); } };
  return { g, year(y) { g.visible = y >= 2005; }, movers: () => g.visible && open ? [w, s] : [] };
}
