// The four level crossings between the station and the edge of Thale. The barriers go down before a train comes, and cars and people on foot wait
// (mini-traffic.js reads T.stops and T.gates). Where streets and tracks cross is mapped; at Siebenspringe the line runs over a bridge, so there is
// none. Barriers are documented for the Musestieg (Mitteldeutsche Zeitung); at the other three they are assumed, as are their look and timing everywhere.
import * as THREE from './vendor/three.js';
import { kit, paint } from './lifts.js';
import { ground } from './terrain.js';

const { hypot, atan2, max, min } = Math, WARN = 17, LIGHT = 3, SWING = 5; // seconds: from red light to train, red light before the bars move, the bars themselves
// middle of the crossing, direction of the street, direction of the track, width of the street, half width of the tracks. left: on this side the post stands on the left and its bar
// closes the whole street, because another street joins on the right
const LIST = [
  { id: 'bahnhof', at: [392, 20.9], u: [.42, -.907], r: [.99, -.14], w: 5.2, half: 4.6, left: 1 }, { id: 'margareten', at: [623.4, -7.8], u: [.22, .975], r: [.994, -.113], w: 5.2, half: 2.5 },
  { id: 'steiger', at: [1025.5, -16.4], u: [-.757, .653], r: [.997, .083], w: 6.8, half: 2.5 }, { id: 'musestieg', at: [1351.8, 40.8], u: [-.62, .784], r: [.957, .29], w: 5.2, half: 2.5 }
];
const RED = 0xc8261c, WHITE = 0xf2f1ec, POST = 0x8f979b;

function post() { // x points at the drivers who wait, z along the bar
  const k = kit(), M = (x, y, z, a) => new THREE.Matrix4().makeRotationX(a).setPosition(x, y, z);
  k.box(0x9a9d9b, .8, .3, .8, 0, .1, 0).box(0xd9dbd6, .5, 1, .5, 0, .7, 0).bar(POST, new THREE.Vector3(.1, 0, -.75), new THREE.Vector3(.1, 3.5, -.75), .05).box(0x17191a, .1, .95, .55, .16, 2.05, -.75);
  for (const s of [-1, 1]) { const a = s * .62; k.add(new THREE.BoxGeometry(.04, 1.35, .17), WHITE, M(.18 + s * .02, 3.05, -.75, a)); for (const e of [-1, 1]) k.add(new THREE.BoxGeometry(.05, .3, .175), RED, M(.18 + s * .02, 3.05 + e * .53 * Math.cos(a), -.75 + e * .53 * Math.sin(a), a)); } // the St Andrew's cross
  return k.done();
}
function bar(long) { const k = kit(), n = Math.round(long / .6); for (let i = 0; i < n; i++) k.box(i % 2 ? RED : WHITE, .09, .13, long / n, 0, 0, (i + .5) * long / n); k.box(0x6f7679, .16, .3, .7, 0, 0, -.35); return k.done(); }

export function gates(train, traffic) {
  const g = new THREE.Group(), m = paint({ roughness: .55 }), shape = post(), on = new THREE.MeshBasicMaterial({ color: 0xff2d1c }), off = new THREE.MeshStandardMaterial({ color: 0x2c0d0a, roughness: .4 }), lamp = new THREE.SphereGeometry(.13, 10, 8); let last = 0, show = false;
  const all = LIST.map(c => {
    const [x, z] = c.at, [rx, rz] = c.r, o = new THREE.Group(), side = c.w / 2 + .9, arms = [], lights = []; let reach = 0; g.add(o);
    for (const s of [1, -1]) { const ux = c.u[0] * s, uz = c.u[1] * s, full = s === c.left, w = full ? -side : side, off_ = (a, b) => Math.abs((a - x) * rz - (b - z) * rx); let d = 3; while (min(off_(x - ux * d - uz * w, z - uz * d + ux * w), off_(x - ux * d, z - uz * d)) < c.half + .4) d += .1; reach = max(reach, d); // as near to the track as it may stand
      const q = new THREE.Group(), p = new THREE.Mesh(shape, m), a = new THREE.Mesh(bar(full ? side * 2 - .5 : side + .35), m), l = new THREE.Mesh(lamp, off); a.position.set(0, 1.05, .1); l.position.set(.24, 1.85, -.75); q.position.set(x - ux * d - uz * w, 0, z - uz * d + ux * w); if (full) q.scale.z = -1; q.rotation.y = -atan2(-uz, -ux); q.add(p, a, l); p.castShadow = a.castShadow = true; o.add(q); arms.push(a); lights.push(l); }
    const G = { id: c.id, x, z, nx: -rz, nz: rx, half: c.half, shut: false }, S = { G, o, arms, k: 0, since: 0, check: -9, reach };
    o.userData = { reach: 900, always: true, ball: new THREE.Sphere(new THREE.Vector3(x, 0, z), 14), move(t) {
      const dt = min(.2, max(0, t - last)); if (t - S.check > .25 || t < S.check) { S.check = t; const y = train.due(x, t, G.shut ? 9 : WARN); if (y !== G.shut) { G.shut = y; S.since = t; lights.forEach(l => { l.material = y ? on : off; }); } }
      const y = ground(x, z); if (y !== S.y) { S.y = y; o.userData.ball.center.y = y; o.children.forEach(q => { q.position.y = ground(q.position.x, q.position.z) + .3; }); }
      if (G.shut ? t - S.since > LIGHT : true) S.k = max(0, min(1, S.k + (G.shut ? dt : -dt) / SWING)); const e = 1 - S.k * S.k * (3 - 2 * S.k); arms.forEach(a => { a.rotation.x = -1.48 * e; });
      if (show) traffic.stops[c.id] = { list: G.shut ? [[x, z, reach + 2.4]] : [], t };
    } }; return S;
  });
  traffic.gates = all.map(s => s.G); g.visible = false;
  const clock = { userData: { always: true, reach: 0, ball: new THREE.Sphere(new THREE.Vector3(0, -1e6, 0), 1), move(t) { last = t; } } }, movers = [...all.map(s => s.o), clock]; // the clock comes last
  return { g, all, movers: () => show ? movers : [], year(y, open) { show = g.visible = open && y >= 2026; if (!show) for (const s of all) delete traffic.stops[s.G.id]; } }; // when the older barriers were built is not known
}
