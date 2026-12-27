// The fire brigade's day out, a story that runs in a loop: out of the station, one small rescue after the other, and back home. It always ends well.
// The camera can go along (thale.js follows eye()), and say() is the line that belongs to the moment. The station is real, everything that happens is invented.
import * as THREE from './vendor/three.js';
import { ground } from './terrain.js';
import { paint } from './sights-kit.js';
import { engine as body } from './feuerwehr.js';
import { FOLK, VEHICLES, CLOTHES, parts, crowd } from './mini-folk.js';
import { thing, flakes, heart, soft, mix } from './mini-scenes.js';

const { sin, cos, PI, max, min, abs, floor, hypot, atan2, sqrt } = Math, TAU = 2 * PI, V = (x, y, z) => new THREE.Vector3(x, y, z), rng = s => () => (s = s * 16807 % 2147483647) / 2147483647, pick = (l, r) => l[floor(r() * l.length)];
const LOOK = { speed: 1.2, stride: .03, wave: .06 }, CHEER = { arms: 2.4, wave: .45, speed: 7, bounce: .12 }, WALK = { stride: .5, speed: 7.5 }, WORK = { arms: 1.25, wave: .12, speed: 5 }, WAVE = { arms: 2.2, wave: .4, speed: 5, right: 1 };

// Where things are, in metres. Ways of the engine: over the measured streets, in the right lane
const DUCKS = [943, -236.5], ACROSS = [.34, -.94], CAR = [850.5, -214], TREE = [812, -163], GRILL = [1026, -280], FIR = [1009, -280];
const WAYS = {
  ducks: [[980.1, -289.1], [984.6, -283.6], [988, -279.5], [991.4, -274.4], [992.3, -267], [990, -259.5], [984, -252.9], [975, -248.8], [966, -245.5], [955.5, -241.7]],
  car: [[955.5, -241.7], [940, -236.4], [914, -227], [890, -219.2], [877.8, -215.4], [870, -213.8], [862.5, -213.6]],
  cat: [[862.5, -213.6], [855.5, -211], [849.5, -204.5], [845, -196], [838.5, -184], [831.5, -172], [825, -161]],
  back: [[825, -161], [831.5, -172], [838.5, -184], [843, -195.5], [841.5, -205], [833, -210.5]],
  grill: [[833, -210.5], [846, -210.2], [857, -205.3], [868, -206.6], [878.6, -212.9], [914.9, -224.6], [972.5, -245.1], [984, -249.4], [1001, -255.8], [1010, -260.5], [1014, -267.5], [1016.5, -274.5]],
  leave: [[1016.5, -274.5], [1014.5, -267.5], [1016.5, -262.5], [1026, -266.2]],
  home: [[1026, -266.2], [1012, -262.6], [1000, -258.2], [994, -259.5], [992.6, -267], [991.2, -274.8], [988, -279.5], [984.6, -283.6], [980.1, -289.1]]
};
// The story: way of the engine or length of a rescue in seconds, then the line at its start and from "well" seconds on
const STORY = [
  { id: 'alarm', d: 4, say: ['The bell rings. Off they go!', 'Es klingelt. Und los!'] },
  { id: 'ducks', go: 1, say: ['A duck family cannot get across the road', 'Eine Entenfamilie kommt nicht über die Straße'] },
  { id: 'ducks', d: 21, well: 15, say: ['Stop, please! Ducks go first', 'Bitte anhalten! Enten haben Vorfahrt'], good: ['All nine are safely across', 'Alle neun sind gut drüben'] },
  { id: 'car', go: 1, say: ['A wedding car will not start', 'Ein Hochzeitsauto springt nicht an'] },
  { id: 'car', d: 23, well: 12, say: ['One, two, three, push!', 'Eins, zwei, drei, schieben!'], good: ['Just in time for the wedding', 'Gerade noch rechtzeitig zur Trauung'] },
  { id: 'cat', go: 1, say: ['A cat is stuck in the tree', 'Eine Katze sitzt im Baum fest'] },
  { id: 'cat', d: 32, well: 21, say: ['Up the ladder', 'Die Leiter hinauf'], good: ['Safe and sound again', 'Wieder wohlbehalten unten'] },
  { id: 'back', go: -1, say: ['There is smoke by the station!', 'Rauch bei der Wache!'] },
  { id: 'grill', go: 1, say: ['There is smoke by the station!', 'Rauch bei der Wache!'] },
  { id: 'grill', d: 24, well: 12, say: ['Only the barbecue. Water on!', 'Nur der Grill. Wasser marsch!'], good: ['Sausages for everyone', 'Wurst für alle'] },
  { id: 'star', d: 28, well: 17, say: ['The tree has no star yet', 'Dem Baum fehlt noch der Stern'], good: ['A light for everyone', 'Ein Licht für alle'] },
  { id: 'leave', go: -1, say: ['Homeward', 'Nach Hause'] }, { id: 'home', go: 1, say: ['Homeward', 'Nach Hause'] },
  { id: 'end', d: 8, say: ['All is well. Until the next call', 'Alles gut. Bis zum nächsten Einsatz'] }
];
// An open way through points: at(metres) gives [x, z, heading]
function road(P) { const c = new THREE.CatmullRomCurve3(P.map(p => V(p[0], 0, p[1])), false, 'centripetal'), L = c.getLength(), N = 160, Q = c.getSpacedPoints(N); return { L, at(s) { const u = max(0, min(1, s / L)) * N, i = min(N - 1, floor(u)), a = Q[i], b = Q[i + 1]; return [mix(a.x, b.x, u - i), mix(a.z, b.z, u - i), atan2(b.z - a.z, b.x - a.x)]; } }; }
const FAST = 9.5, EASE = 2.2; // metres a second, seconds to get there
for (const s of STORY) if (s.go) { s.way = road(WAYS[s.id]); s.v = s.go > 0 ? FAST : 4; s.d = s.way.L / s.v + EASE; }
let ALL = 0; for (const s of STORY) { s.from = ALL; ALL += s.d; }
const gone = (s, u) => { const T = s.d, v = s.v; return u < EASE ? v * u * u / EASE / 2 : u > T - EASE ? s.way.L - v * (T - u) ** 2 / EASE / 2 : v * (u - EASE / 2); };

const duck = (c, beak) => { const k = parts(); k.ball(c, .2, 0, .24, 0, { scale: [1.45, .85, 1] }, 10).ball(c, .12, .22, .5, 0, {}, 9).rod(c, .07, .1, .22, .17, .38, 0, { turn: [0, 0, -.3] }, 7).add(c, new THREE.ConeGeometry(.1, .2, 5), -.3, .3, 0, { turn: [0, 0, 1.1] }).box(beak, .13, .035, .09, .36, .48, 0); for (const s of [-1, 1]) k.ball(0x17181a, .02, .29, .54, s * .07, {}, 5).rod(beak, .02, .02, .14, 0, .07, s * .08).box(beak, .1, .02, .08, .03, .01, s * .08); return k.done(); };
const cat = () => { const k = parts(), c = 0xd97a2b; k.ball(c, .17, 0, .2, 0, { scale: [1.5, 1, .85] }).ball(c, .13, .26, .36, 0).rod(c, .02, .035, .5, -.3, .42, 0, { turn: [0, 0, .35] }); for (const s of [-1, 1]) k.add(c, new THREE.ConeGeometry(.045, .1, 4), .27, .5, s * .07).rod(0xf5e6d0, .03, .03, .2, .14, .06, s * .07).rod(c, .035, .03, .2, -.16, .06, s * .07); return thing(k.ball(0xf5e6d0, .055, .37, .33, 0, {}, 6)); };
const star = R => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * PI / 5 + PI / 2, d = i % 2 ? R * .45 : R; s[i ? 'lineTo' : 'moveTo'](cos(a) * d, sin(a) * d); } return new THREE.ExtrudeGeometry(s, { depth: R * .3, bevelSize: R * .06, bevelThickness: R * .06, bevelSegments: 1 }).translate(0, 0, -R * .15); };
const soften = () => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,.8)'); g.addColorStop(.35, 'rgba(255,255,255,.25)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); };
// A ladder in three parts that slide out of each other, from a to b. out: 0 to 1
function ladder() {
  const g = new THREE.Group(), k = parts(); for (const s of [-.3, .3]) k.rod(0xdfe4e6, .045, .045, 1, 0, .5, s); const rail = thing(k), all = [0, 1, 2].map(i => { const o = new THREE.Group(), r = rail.clone(), q = parts(); for (let j = 0; j < 10; j++) q.box(0xdfe4e6, .045, .045, .6, 0, j * .42 + .2, 0); const s = thing(q); s.castShadow = false; o.add(r, s); o.r = r; o.scale.set(1 - i * .12, 1, 1 - i * .16); g.add(o); return o; });
  return { g, set(a, b, out) { g.visible = out > .02; if (!g.visible) return; const d = b.clone().sub(a), l = d.length(); d.normalize(); const side = V(-d.z, 0, d.x).normalize(), m = new THREE.Matrix4().makeBasis(side.clone().cross(d).negate(), d, side); g.quaternion.setFromRotationMatrix(m); g.position.copy(a); all.forEach((o, i) => { o.r.scale.y = l / 3 + .3; o.position.y = i * l / 3 * out; }); } };
}

export const SCENES = {
  'mini-cat'(o, place, traffic) {
    const r = rng(112), Y = (x, z) => ground(x, z) + .08, UP = .38, still = new THREE.Group(); o.add(still);
    // the engine, with its blue lights
    const car = new THREE.Group(), hull = new THREE.Group(), K = paint(); K.at(0, 0, 0); body(K); const shell = K.done(); shell.rotation.y = PI / 2; const q = parts(); q.box(0x3a70ff, .34, .26, 1.9, 3.7, 3.14, 0, { role: 3 }).box(0x3a70ff, .22, .22, .3, -4.05, 3.2, 1, { role: 3 }).box(0x3a70ff, .22, .22, .3, -4.05, 3.2, -1, { role: 3 }).box(0xffe6a8, .06, .2, .36, 4.24, .92, .9, { role: 2 }).box(0xffe6a8, .06, .2, .36, 4.24, .92, -.9, { role: 2 }); const blue = thing(q); blue.castShadow = false; hull.add(shell, blue); car.add(hull); o.add(car);
    const crew = crowd(FOLK.fireman(), 6); for (let i = 0; i < 6; i++) crew.paint(i, 0xffffff); crew.castShadow = true; o.add(crew);
    const poses = Array(6).fill(null), man = (i, x, z, h, p = LOOK, y = null) => { if (poses[i] !== p) crew.pose(i, poses[i] = p); crew.place(i, x, y ?? Y(x, z), z, h); };
    // walks along points [second, x, z], then stands with heading h and pose p
    const walk = (i, P, u, h, p = LOOK) => { if (u < P[0][0]) return crew.hide(i); const j = P.findIndex(q => q[0] > u); if (j < 0) { const e = P.at(-1); return man(i, e[1], e[2], h, p); } const a = P[j - 1], b = P[j], k = (u - a[0]) / (b[0] - a[0]), d = hypot(b[1] - a[1], b[2] - a[2]); man(i, mix(a[1], b[1], k), mix(a[2], b[2], k), d < .1 ? h : atan2(b[2] - a[2], b[1] - a[1]), d < .1 ? p : WALK); };
    // onlookers: calm while there is something to rescue, then happy
    const folk = list => { const by = ['man', 'woman'].map((k, j) => { const l = list.filter((_, i) => i % 2 === j), c = crowd(FOLK[k](), l.length); l.forEach((_, i) => c.paint(i, pick(CLOTHES, r))); c.castShadow = true; o.add(c); c.l = l; return c; }); let was = null; return { seat() { by.forEach(c => c.l.forEach((e, i) => c.place(i, e[0], Y(e[0], e[1]), e[1], e[2], e[3] || 1))); }, mood(happy) { if (happy === was) return; was = happy; by.forEach(c => c.l.forEach((e, i) => c.pose(i, { at: i * 1.7, ...(happy ? i % 4 === 3 ? WAVE : CHEER : i % 5 === 2 ? { arms: 1.7, right: 1, wave: .1, speed: 2 } : LOOK) }))); } }; };
    const ring = (n, [x, z], a, b, d0, d1) => Array.from({ length: n }, (_, i) => { const w = a + (b - a) * (i + r() * .6) / n, d = d0 + r() * (d1 - d0); return [x + cos(w) * d, z + sin(w) * d, w + PI, i % 5 === 1 ? .66 : 1]; });
    const town = folk(ring(32, TREE, 1.1, 5.7, 8.5, 13)), party = folk([...ring(15, GRILL, -.6, 2.3, 4.6, 7), ...ring(6, FIR, 2.2, 4.6, 6, 7.5)]), kids = folk([0, 1, 2, 3, 4].map(i => [976.4 + i * 1.3, -262.6 - i * .5 - i % 2 * .7, -.9, i % 3 ? .66 : 1]));
    const hearts = flakes(26, heart(), [0xd8402f, 0xf28aa8, 0xffc9d6]), rise = (x, y, z, u) => i => { const q = (u * .32 + i * .137) % 1; return u < q ? null : [x + sin(i * 2.4 + u) * (1 + q * 2), y + 1.5 + q * 6, z + cos(i * 2.4) * (1 + q * 2), .5 * (1 - q)]; }; o.add(hearts);
    // ducks, wedding car, cat
    const mother = crowd(duck(0x8a6238, 0xf0a02f), 1, false).paint(0, 0xffffff), young = crowd(duck(0xf6c81f, 0xf08a2f), 8, false); for (let i = 0; i < 8; i++) young.paint(i, 0xffffff); mother.castShadow = young.castShadow = true; o.add(mother, young);
    const wedding = crowd(VEHICLES.wedding(), 1, false).paint(0, 0xffffff), bride = crowd(FOLK.bride(), 1).paint(0, 0xffffff), groom = crowd(FOLK.groom(), 1).paint(0, 0x23262c); wedding.castShadow = true; for (const c of [bride, groom]) { c.castShadow = true; o.add(c); } o.add(wedding); const off = road([CAR, [840, -212.2], [830, -215], [812, -221], [779, -230]]);
    const puss = cat(); puss.scale.setScalar(1.7); const child = crowd(FOLK.woman(), 1).paint(0, 0xe8c33c); child.castShadow = true; o.add(puss, child); const CHILD = [TREE[0] + 6.4, TREE[1] + 4.6], ladders = ladder(); o.add(ladders.g);
    // smoke and water, the tree of lights
    const puffs = flakes(30, new THREE.SphereGeometry(1, 9, 7), [0x6d7275, 0x8b9093, 0xa5aaad], new THREE.MeshLambertMaterial({ transparent: true, opacity: .55, depthWrite: false })), water = flakes(70, new THREE.SphereGeometry(1, 6, 5), [0xbfe3f5, 0xe6f5fc, 0x9fd0ea], new THREE.MeshBasicMaterial({ transparent: true, opacity: .85 })), fire = flakes(9, new THREE.ConeGeometry(.5, 1, 6), [0xffb52e, 0xff7a1a, 0xffe08a], new THREE.MeshBasicMaterial({})); o.add(puffs, water, fire);
    const N = 90, bulbs = flakes(N, new THREE.SphereGeometry(1, 7, 6), [0xffd25a, 0xff6a4a, 0x7fe07a, 0x6ab8ff, 0xff9ad0, 0xfff3c9], new THREE.MeshBasicMaterial({})), shine = flakes(40, star(1), [0xffd25a, 0xfff0b0, 0xffffff], new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })), top = new THREE.Mesh(star(.75), new THREE.MeshBasicMaterial({ color: 0xffd042 })), halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: soften(), color: 0xffd070, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); o.add(bulbs, shine, top, halo);
    const HIGH = 10, spot = (i, y) => { const h = 1.3 + (i / N) * (HIGH - 2), a = i * 2.4 + i * .02, w = 2.75 * (1 - (h - 1) / (HIGH - .6)) + .12; return [FIR[0] + cos(a) * w, y + h, FIR[1] + sin(a) * w]; };
    let y0 = 0, yf = 0, yg = 0, zero = null, off3 = 0, last = 0, now = STORY[0], into = 0; const eye = V(0, 0, 0), stop = [], seat = () => {
      y0 = Y(...TREE); yf = Y(...FIR); yg = Y(...GRILL); town.seat(); party.seat(); kids.seat(); still.clear(); const k = parts(), rn = rng(9);
      k.rod(0x6b4a33, .22, .5, 6.4, TREE[0], y0 + 3.2, TREE[1], {}, 9); for (let i = 0; i < 5; i++) { const a = i * 1.26; k.rod(0x6b4a33, .07, .16, 3.6, TREE[0] + cos(a) * 1.1, y0 + 6.6, TREE[1] + sin(a) * 1.1, { turn: [sin(a) * .8, 0, -cos(a) * .8] }); } for (let i = 0; i < 26; i++) { const a = i * 2.4, d = 2.7 * sqrt(rn()), h = 6.6 + rn() * 3.6; k.add([0x5f8f3a, 0x6f9f43, 0x517f34][i % 3], new THREE.IcosahedronGeometry(1 + rn() * .55, 1), TREE[0] + cos(a) * d * (1.15 - (h - 6.6) * .16), y0 + h, TREE[1] + sin(a) * d * (1.15 - (h - 6.6) * .16)); }
      k.rod(0x5a3f2b, .22, .28, 1.6, FIR[0], yf + .7, FIR[1], {}, 8); for (let i = 0; i < 6; i++) k.rod([0x2f6b3a, 0x377844][i % 2], .12, 2.9 - i * .42, 2.5 - i * .1, FIR[0], yf + 2.2 + i * 1.32, FIR[1], {}, 14);
      const [gx, gz] = GRILL; k.rod(0x2a2d30, .75, .5, .4, gx, yg + .95, gz, {}, 14).rod(0x8d9397, .74, .74, .03, gx, yg + 1.16, gz, {}, 14); for (let i = 0; i < 3; i++) k.rod(0x2a2d30, .03, .03, .85, gx + cos(i * 2.1) * .42, yg + .42, gz + sin(i * 2.1) * .42); for (let i = 0; i < 6; i++) k.rod(0xa8522f, .05, .05, .4, gx - .3 + i * .12, yg + 1.22, gz, { turn: [PI / 2, 0, 0] }, 6);
      for (const [x, z, a] of [[1031, -276.4, .5], [1021, -286, -.3]]) { const y = Y(x, z); k.box(0x9a7244, 2.6, .08, .9, x, y + .78, z, { turn: [0, a, 0] }); for (const s of [-1, 1]) k.box(0x7a5636, .1, .76, .7, x + cos(a) * s, y + .38, z - sin(a) * s, { turn: [0, a, 0] }); for (let i = 0; i < 5; i++) { const e = (i - 2) * .45; k.rod([0xffffff, 0xd8402f, 0xf0c22f][i % 3], .1, .08, .16, x + cos(a) * e, y + .9, z - sin(a) * e, {}, 8); } }
      still.add(thing(k));
    };
    // everything follows from the second of the story alone; the ways of the engine also dodge the cars of the day
    function move(t) {
      const dt = min(.1, max(0, t - last)); last = t; zero ??= t; const T = ((t - zero) % ALL + ALL) % ALL, n = STORY.findIndex(s => T < s.from + s.d), s = STORY[n], u = T - s.from, act = s.go ? '' : s.id, reached = id => STORY.findIndex(q => q.id === id && !q.go), after = id => n > reached(id), before = id => n < reached(id); now = s; into = u;
      // engine
      let way = s, g = u; if (!s.go) { const e = STORY[n - 1]; way = e?.go ? e : STORY.slice(0, n).reverse().find(q => q.go) || STORY[1]; g = way === STORY[1] && n < 1 ? 0 : 1e9; } const m = n ? min(way.way.L, g > way.d ? way.way.L : gone(way, g)) : 0, back = way.go < 0, [x, z, h] = way.way.at(m), f = back ? h + PI : h;
      let pass = 0; if (s.go > 0) for (const c of traffic.cars) if (c.x !== undefined) { const a = c.x - x, b = c.z - z, along = a * cos(f) + b * sin(f), side = b * cos(f) - a * sin(f); if (along > -9 && along < 17 && abs(side) < 2.6 && cos((c.h || 0) - f) > .3) pass = -3.1; } off3 += (pass - off3) * min(1, dt * 2.4); const X = x - sin(f) * off3, Z = z + cos(f) * off3;
      const l = 2.6, yf0 = ground(X + cos(f) * l, Z + sin(f) * l), yb = ground(X - cos(f) * l, Z - sin(f) * l), y = (yf0 + yb) / 2 + UP; car.position.set(X, y, Z); car.rotation.set(0, -f, atan2(yf0 - yb, 2 * l), 'YZX'); hull.position.y = s.go ? .02 * abs(sin(t * 11)) : 0; blue.visible = act !== 'end';
      stop.length = 0; if (n && act !== 'end') stop.push([X, Z, 6.5]); if (act === 'ducks') stop.push([DUCKS[0] - 2, DUCKS[1] + 1, 4]); traffic.stops.rescue = { list: stop, t };
      const L = act ? 1 : 0, door = [X + cos(f) * 1.5 - sin(f) * -1.9, Z + sin(f) * 1.5 + cos(f) * -1.9]; if (!L || act === 'alarm') for (let i = 0; i < 6; i++) crew.hide(i);
      eye.set(X, y + 1.5, Z); hearts.visible = false; puffs.visible = water.visible = fire.visible = false; ladders.set(eye, eye, 0);

      // ducks: over the road in single file while two hold up their hands
      const line = (i, e) => { const d = mix(-13, 13, e) - i * 1.15, w = .35 * sin(d * 1.3 + i), a = DUCKS[0] + ACROSS[0] * d - ACROSS[1] * w, b = DUCKS[1] + ACROSS[1] * d + ACROSS[0] * w; return [a, b, atan2(ACROSS[1], ACROSS[0])]; }, e = act === 'ducks' ? min(1.42, max(0, (u - 3.2) / 11.5) * 1.42) : after('ducks') && before('cat') ? 1.42 : 0;
      const step = act === 'ducks' && u > 3.2 && u < 14.7; for (let i = 0; i < 9; i++) { const [a, b, c] = line(i, e), k = step ? 1 : 0, on = abs((a - DUCKS[0]) * ACROSS[0] + (b - DUCKS[1]) * ACROSS[1]) < 3.6 ? .32 : 0; (i ? young : mother).place(i ? i - 1 : 0, a, Y(a, b) + on + k * .05 * abs(sin(t * 9 + i)), b, c + .12 * sin(t * 2 + i), i ? 1.15 : 1.9, 0, k * .16 * sin(t * 9 + i)); }
      if (act === 'ducks') { walk(0, [[.6, ...door], [2.6, 947.8, -234.6]], u, .36 + PI, WAVE); walk(1, [[1, ...door], [3.2, 937.6, -238.6]], u, .36, WAVE); walk(2, [[1.4, ...door], [3.4, 948.4, -243.4]], u, 2.6, u > 15 ? CHEER : LOOK); eye.lerp(V(DUCKS[0], y + .5, DUCKS[1]), soft(0, 2.5, u)); if (u > 15) { hearts.visible = true; const [a, b] = line(3, e); hearts.each(rise(a, y - .6, b, u - 15)); } }

      // wedding car: a push, and off it goes
      const ride = act === 'car' ? u < 7 ? 0 : u < 12 ? 3.6 * soft(7, 12, u) : 3.6 + (u - 12) ** 2 * .75 : after('car') && before('grill') ? 1e4 : 0, [cx, cz, ch] = off.at(ride); if (ride > off.L) wedding.hide(0); else wedding.place(0, cx, ground(cx, cz) + UP, cz, ch, 1, 0, act === 'car' && u > 7 && u < 12 ? .02 * sin(t * 14) : 0);
      if (ride < .1 || u < 13 && act === 'car') { const i = act === 'car' && u > 6.4; if (i) { bride.hide(0); groom.hide(0); } else { bride.pose(0, LOOK).place(0, CAR[0] - 1, Y(CAR[0] - 1, CAR[1] - 2.6), CAR[1] - 2.6, .4); groom.pose(0, WAVE).place(0, CAR[0] + .4, Y(CAR[0] + .4, CAR[1] - 3), CAR[1] - 3, .3); } } else { bride.hide(0); groom.hide(0); }
      if (act === 'car') { const bx = cx - cos(ch) * 3, bz = cz - sin(ch) * 3; for (let i = 0; i < 3; i++) { const w = (i - 1) * .75, a = bx - sin(ch) * w, b = bz + cos(ch) * w; if (u > 5 && u < 12) man(i, a, b, ch, u > 7 ? PUSH : WORK); else if (u <= 5) walk(i, [[.6 + i * .4, ...door], [4.6, off.at(0)[0] - cos(ch) * 3 - sin(ch) * w, off.at(0)[1] - sin(ch) * 3 + cos(ch) * w]], u, ch, WORK); else { const [p, q, c] = off.at(3.6), d = 3; man(i, p - cos(c) * d - sin(c) * w, q - sin(c) * d + cos(c) * w, c, CHEER); } } eye.lerp(V(CAR[0] + 2, y + .8, CAR[1]), soft(0, 2.5, u)); hearts.visible = u > 12; if (u > 12) hearts.each(rise(cx, ground(cx, cz), cz, u - 12)); if (u < 7) { puffs.visible = true; puffs.each(i => { if (i > 7) return null; const q = (t * .4 + i * .125) % 1; return [CAR[0] + cos(ch) * 1.7 + q * .4, ground(...CAR) + 1.3 + q * 2, CAR[1] + sin(ch) * 1.7, .12 + q * .35]; }); } }

      // cat: up the ladder, into the child's arms
      const high = V(TREE[0] + .9, y0 + 10.6, TREE[1] + .5), foot = V(825 + .5, Y(825, -161) + 3.4, -161 - .6), up = act === 'cat' ? soft(5, 11.5, u) - soft(13, 19, u) : 0, held = act === 'cat' && u > 12.2 || after('cat'), given = act === 'cat' && u > 21 || after('cat') || n < 2;
      if (act === 'cat') { ladders.set(foot, high, soft(1.5, 5, u) - soft(24, 27.5, u)); const p = foot.clone().lerp(high, up * .93); if (u > 4.4 && u < 19.4) man(0, p.x, p.z, atan2(high.z - foot.z, high.x - foot.x), CLIMB, p.y - .15); else if (u >= 19.4) walk(0, [[19.4, 822, -162.5], [21, CHILD[0] + 1.1, CHILD[1] + .5]], u, atan2(-.5, -1.1), u > 22 ? CHEER : LOOK); else crew.hide(0); walk(1, [[.6, ...door], [2.4, 821.4, -158]], u, PI, WORK); walk(2, [[.9, ...door], [2.9, 819.6, -160.6]], u, PI, u > 21 ? CHEER : LOOK); walk(3, [[1.2, ...door], [3.4, 820.4, -164.6]], u, PI, u > 21 ? CHEER : LOOK);
        eye.lerp(V(TREE[0] + 4, y0 + (u > 20 ? mix(6, 2.5, soft(20, 23, u)) : 6), TREE[1] + 1.5), soft(0, 3, u)); if (u > 21) { hearts.visible = true; hearts.each(rise(CHILD[0], y0, CHILD[1], u - 21)); } if (held && !given) { puss.position.set(p.x - .2, p.y + 1.05, p.z); if (u > 19.4) { const k = soft(19.4, 21, u); puss.position.set(mix(822, CHILD[0] + .6, k), y0 + 1.1, mix(-162.5, CHILD[1] + .3, k)); } puss.rotation.y = t; } }
      if (given) { puss.position.set(CHILD[0] + .3, y0 + .78, CHILD[1] - .25); puss.rotation.y = -.6; } else if (!held) { puss.position.set(TREE[0] - .1, y0 + 11.25 + .05 * abs(sin(t * 3)), TREE[1]); puss.rotation.y = .5 + .7 * sin(t * .6); }
      child.pose(0, given ? { arms: 1.15, speed: 3, wave: .1, bounce: act === 'cat' ? .1 : 0 } : WAVE).place(0, ...[CHILD[0], y0, CHILD[1]], given ? -.6 : 3.7, .72); town.mood(given);

      // barbecue: much smoke, a little water, then supper
      const smoke = n >= reached('cat') + 1 && before('grill') ? 1 : act === 'grill' ? 1 - soft(7, 11.5, u) : 0, out = act === 'grill' && u > 12 || after('grill') || n < reached('cat'); party.mood(out && !(act === 'star' && u < 17));
      if (smoke > .02) { puffs.visible = fire.visible = true; puffs.each(i => { const q = (t * .16 + i / 30) % 1; return [GRILL[0] + q * q * 5 + sin(i * 2 + t) * .3 * q, yg + 1.3 + q * 9, GRILL[1] + cos(i * 3) * .5 * q, (.3 + q * 1.5) * smoke]; }); fire.each(i => { const q = (t * 1.6 + i * .37) % 1; return [GRILL[0] + cos(i * 2.4) * .4, yg + 1.3 + q * .5, GRILL[1] + sin(i * 2.4) * .4, (1 - q) * .9 * smoke]; }); }
      if (act === 'grill') { const A = [1020.6, -275.6], hd = atan2(GRILL[1] - A[1], GRILL[0] - A[0]); walk(0, [[.6, ...door], [2.8, ...A]], u, hd, u > 12 ? EAT : WORK); walk(1, [[.9, ...door], [3.4, A[0] - 1.2, A[1] + .4]], u, hd, u > 12 ? CHEER : WORK); walk(2, [[1.3, ...door], [3.8, 1022.4, -283.4]], u, .7, u > 12 ? EAT : LOOK); walk(3, [[1.6, ...door], [5, 1027.6, -276.4]], u, 4.4, u > 12 ? CHEER : LOOK);
        eye.lerp(V(GRILL[0] - 3, yg + 1.8, GRILL[1] + 1), soft(0, 3, u)); if (u > 4 && u < 11) { water.visible = true; water.each(i => { const q = (t * 1.5 + i / 70) % 1, e = sin(i * 7) * .16 * q; return [mix(A[0] + .6, GRILL[0], q) + e, Y(...A) + 1.2 + q * 0 + 4.4 * q * (1 - q) + e, mix(A[1] - .3, GRILL[1], q) - e, .09 + .1 * q]; }); } hearts.visible = u > 13; if (u > 13) hearts.each(rise(GRILL[0], yg, GRILL[1], u - 13)); }

      // the tree: a star on top, then all its lights
      const lit = act === 'star' ? soft(15, 20, u) : after('star') || n < reached('cat') ? 1 : 0, tip = V(FIR[0], yf + HIGH + .3, FIR[1]), F = V(1016.2, Y(1016, -273.5) + 3.4, -273.6), rise1 = act === 'star' ? soft(6, 12.5, u) - soft(15, 20, u) : 0, reach = tip.clone().add(V(.75, -1.1, .65));
      if (act === 'star') { ladders.set(F, reach, soft(1.5, 5.5, u) - soft(21, 25, u)); const p = F.clone().lerp(reach, rise1 * .92); if (u > 5 && u < 20.2) man(0, p.x, p.z, atan2(FIR[1] - F.z, FIR[0] - F.x), CLIMB, p.y - .15); else if (u >= 20.2) man(0, 1013.6, -276, PI + .7, CHEER); else walk(0, [[0, 1020.6, -275.6], [4, 1018.4, -274.4]], u, PI); for (const [i, a, b] of [[1, 1013.4, -281.6], [2, 1012.2, -275.2], [3, 1015.2, -278.8]]) walk(i, [[0, ...[[1019.4, -275.2], [1022.4, -283.4], [1027.6, -276.4]][i - 1]], [5, a, b]], u, atan2(FIR[1] - b, FIR[0] - a), u > 16 ? CHEER : LOOK);
        eye.lerp(V(FIR[0] + 4, yf + 4.6, FIR[1] + 2), soft(0, 3.5, u)); if (u < 14) top.position.set(p.x - .3, p.y + 1.3, p.z - .2); shine.visible = u > 16; if (shine.visible) shine.each(i => { const q = (u - 16) * .22 - (i % 8) * .06; if (q < 0 || q > 1) return null; const a = i * 2.4, d = 1 + q * 7; return [tip.x + cos(a) * d, tip.y + 1.2 * sin(q * PI) - q * q * 5, tip.z + sin(a) * d, .2 * (1 - q)]; }, t); } else shine.visible = false;
      top.visible = !(act === 'star' && u < 5) && !(n >= reached('cat') && before('star')); if (!(act === 'star' && u < 14)) top.position.copy(tip).setY(tip.y + .2); top.rotation.y = t * .5; halo.position.copy(tip).setY(tip.y + .2); halo.scale.setScalar((5 + .5 * sin(t * 2)) * max(.001, lit)); bulbs.each(i => { const [a, b, c] = spot(i, yf); return lit * N > i ? [a, b, c, .13 + .045 * sin(t * 3 + i * 1.7)] : [a, b, c, .05]; });
      if (act === 'end') { for (let i = 0; i < 4; i++) man(i, 988 + i, -283.9 - i * .8, .9, WAVE); eye.lerp(V(985, y + 1, -279), soft(0, 2, u)); } kids.mood(act === 'end' || n < 2);
    }
    return { seat, move, eye: () => eye, begin() { zero = null; }, say: () => into >= (now.well ?? 1e9) ? now.good : now.say, jump(n, u = 0) { zero = last - STORY[n].from - u; }, STORY };
  }
};
const PUSH = { arms: 1.35, stride: .4, speed: 6 }, CLIMB = { arms: 1.9, wave: .3, stride: .35, speed: 4 }, EAT = { arms: 1.5, right: 1, wave: .4, speed: 4 };
