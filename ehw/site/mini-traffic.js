// Cars, buses and people on foot on the streets near the camera, and parked cars in the mapped car parks.
// The network comes from the map (tools/traffic-bake). The traffic is invented: its amount, the kinds of vehicles and where they go.
// Cars keep to the right, keep their distance and wait at a junction while a car that crosses their way is on it.
import * as THREE from './vendor/three.js';
import { ground, bytes } from './terrain.js';
import { onRiver, line } from './bed.js';
import { small } from './phone.js';
import { VEHICLES, FOLK, CLOTHES, crowd } from './mini-folk.js';

const { min, max, hypot, abs, floor, random, atan2, sqrt } = Math, UP = .45, WIDTH = [6.5, 6, 5, 5, 4.6], SPEED = [13, 12, 11, 8.3, 4], BUSY = [6, 5, 3.2, 1, .3]; // by class: main, through, country, residential, calm streets
const MOST = small() ? 90 : 340, WALKERS = small() ? 40 : 150, PARKED = small() ? 220 : 900, FAR = small() ? 700 : 1050;
const PAINT = [0xe9e9e6, 0xe9e9e6, 0x2b3036, 0x2b3036, 0x8f979c, 0x8f979c, 0xc4c9cc, 0x1f4b86, 0x9e2822, 0x3e6b8f, 0x5b6a4a, 0xd9b13a, 0x7a4a2e];
// kind: length, how many of 100, colours, top speed as a share, big ones stay on the larger streets
const KINDS = [['hatch', 4.1, 34, PAINT], ['estate', 4.6, 26, PAINT], ['van', 5.4, 9, [0xf1f1ee, 0xf1f1ee, 0xe0b52c, 0x2f6b4d]], ['camper', 6.2, 5, [0x3f7fa8, 0xc9742e, 0x7c8a4a], .85], ['bus', 11.8, 5, [0x2f8f4e, 0xd8402f, 0xf0c22f], .85, true], ['lorry', 8.4, 6, [0x2f5f9e, 0xb3382f, 0x3f7f52], .85, true], ['moto', 1.9, 6, [0xb3382f, 0x22262b, 0x2f5f9e], 1.15], ['tractor', 3.8, 4, [0x3f8a3a, 0xb3382f, 0x2f5f9e], .6], ['police', 4.6, 2, [0xf1f1ee], 1.1], ['ambulance', 5.8, 2, [0xffffff], 1.15], ['fire', 8.6, 2, [0xffffff], 1.2, true], ['wedding', 4.8, 1, [0xffffff], .7]];

/* ---------- the network ---------- */
const nodes = [], lanes = [], walks = []; let parked = null; // parked: places of cars, without those under the shelter in front of the Therme
const measure = P => { const L = [0]; for (let i = 1; i < P.length; i++) L[i] = L[i - 1] + hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); return L; };
function at(w, s, o) { const { P, L } = w; s = max(0, min(w.len, s)); let i = 1, j = P.length - 1; while (i < j) { const m = (i + j) >> 1; L[m] < s ? i = m + 1 : j = m; } const k = (s - L[i - 1]) / (L[i] - L[i - 1] || 1); o[0] = P[i - 1][0] + (P[i][0] - P[i - 1][0]) * k; o[1] = P[i - 1][1] + (P[i][1] - P[i - 1][1]) * k; return o; }
function cut(P, a, b) { const w = { P, L: measure(P) }; w.len = w.L.at(-1); const o = [at(w, a, [])]; P.forEach((p, i) => { if (w.L[i] > a + .3 && w.L[i] < w.len - b - .3) o.push(p); }); o.push(at(w, w.len - b, [])); return o; }
const aside = (P, d) => P.map((p, i) => { const a = P[max(0, i - 1)], b = P[min(P.length - 1, i + 1)], u = p[0] - a[0], v = p[1] - a[1], s = b[0] - p[0], t = b[1] - p[1], l = hypot(u, v) || 1, m = hypot(s, t) || 1; let x = (i ? u / l : 0) + (i < P.length - 1 ? s / m : 0), z = (i ? v / l : 0) + (i < P.length - 1 ? t / m : 0); const n = hypot(x, z) || 1; return [p[0] - z / n * d, p[1] + x / n * d]; }); // to the right
// Over the river a street runs straight from bank to bank
function spans(P) { const w = { P, L: measure(P) }, o = []; w.len = w.L.at(-1); let from = -1; for (let s = 0; s <= w.len; s += 2) { const p = at(w, s, []), r = onRiver(p[0], p[1]), wet = r && r.d < 5; if (wet && from < 0) from = max(0, s - 2); if ((!wet || s + 2 > w.len) && from >= 0) { let deck = -1e9; const a = at(w, from, []), b = at(w, min(w.len, s + 1), []); for (let q = from; q < s; q += 2) { const c = at(w, q, []), e = onRiver(c[0], c[1]); if (e && e.d < 1) deck = max(deck, line.y[e.i] + 2.3); } o.push([a, b, deck]); from = -1; } } return o.length ? o : null; }
function height(x, z, S) { if (S) for (const [a, b, deck] of S) { const u = b[0] - a[0], v = b[1] - a[1], t = ((x - a[0]) * u + (z - a[1]) * v) / (u * u + v * v || 1), off = abs((x - a[0]) * v - (z - a[1]) * u) / (hypot(u, v) || 1); if (t >= 0 && t <= 1 && off < 9) return max(deck, ground(...a) + (ground(...b) - ground(...a)) * t); } return ground(x, z); }

async function network() {
  const d = (await import('./mini-roads.js')).default, [n, e, p] = await Promise.all([d.n, d.e, d.p].map(async s => new Int16Array(await bytes(s)))); parked = p.filter((_, i) => { const k = i - i % 3, x = p[k] / 2, z = p[k + 1] / 2; return x < -84 || x > -69 || z < 204 || z > 218; });
  for (let i = 0; i < n.length; i += 4) nodes.push({ x: n[i] * 10 + n[i + 1] / 10, z: n[i + 2] * 10 + n[i + 3] / 10, ways: 0, out: [], hold: new Map() });
  const edges = []; for (let i = 0; i < e.length;) { const c = e[i] & 7, one = e[i] >> 3 & 1, side = (e[i] >> 4) - 128, a = nodes[e[i + 1]], b = nodes[e[i + 2]], P = [[a.x, a.z]]; let m = e[i + 3], x = a.x, z = a.z; for (i += 4; m--; i += 2) { x += e[i] / 10; z += e[i + 1] / 10; P.push([x, z]); } a.ways++; b.ways++; edges.push({ c, one, side, a, b, P }); }
  for (const { c, one, side, a, b, P } of edges) {
    const S = spans(P), whole = measure(P).at(-1), off = one ? 0 : WIDTH[c] / 4, trim = k => min(whole * .35, k.ways > 2 ? 6 : 1.5), make = (Q, from, to) => { const R = cut(aside(Q, off), trim(from), trim(to)), L = measure(R), l = { P: R, L, len: max(.5, L.at(-1)), c, a: from, b: to, S, cars: [], v: SPEED[c], mid: R[R.length >> 1] }; lanes.push(l); from.out.push(l); return l; };
    const f = make(P, a, b); if (!one) { const r = make(P.toReversed(), b, a); f.back = r; r.back = f; }
    if (c === 1 || c > 2) { const Q = aside(P, side ? side / 10 : WIDTH[c] / 2 + .9), L = measure(Q); walks.push({ P: Q, up: side ? .1 : 0, L, len: L.at(-1), S, mid: Q[Q.length >> 1] }); }
  }
}
// The curve across a junction from one lane into the next
const turns = new Map(); let count = 0;
function turn(a, b) {
  const k = (a.id ||= ++count) + '_' + (b.id ||= ++count); let t = turns.get(k); if (t) return t; const [p, q, r, s] = [a.P.at(-2), a.P.at(-1), b.P[0], b.P[1]], u = [q[0] - p[0], q[1] - p[1]], v = [s[0] - r[0], s[1] - r[1]], lu = hypot(...u) || 1, lv = hypot(...v) || 1, gap = hypot(r[0] - q[0], r[1] - q[1]), bend = (u[0] * v[0] + u[1] * v[1]) / lu / lv, h = bend < -.7 ? max(5, gap) : gap * .42, P = [];
  const c1 = [q[0] + u[0] / lu * h, q[1] + u[1] / lu * h], c2 = [r[0] - v[0] / lv * h, r[1] - v[1] / lv * h]; for (let i = 0; i <= 10; i++) { const t = i / 10, m = 1 - t; P.push([0, 1].map(j => m * m * m * q[j] + 3 * m * m * t * c1[j] + 3 * m * t * t * c2[j] + t * t * t * r[j])); }
  const L = measure(P); t = { P, L, len: max(.4, L.at(-1)), cars: [], v: bend > .9 ? 12 : bend > .4 ? 6.5 : 4.2, S: a.S || b.S ? [...a.S || [], ...b.S || []] : null, junction: a.b, from: a, no: turns.size }; turns.set(k, t); return t;
}
// Do two ways over one junction come too close to each other? Cars that do not meet may cross at the same time
const clash = new Map();
function meet(t, u) { if (t === u) return false; const k = t.no < u.no ? t.no + '_' + u.no : u.no + '_' + t.no; let v = clash.get(k); if (v === undefined) { v = t.from !== u.from && t.P.some(p => u.P.some(q => hypot(p[0] - q[0], p[1] - q[1]) < 2.4)); clash.set(k, v); } return v; }
const chance = (l, big, heading) => { const k = BUSY[l.c] * (big && l.c > 2 ? .04 : 1), d = heading ? .35 + max(0, heading[0] * (l.P[1][0] - l.P[0][0]) + heading[1] * (l.P[1][1] - l.P[0][1])) / (hypot(l.P[1][0] - l.P[0][0], l.P[1][1] - l.P[0][1]) || 1) : 1; return k * d; };
const draw = (l, w) => { let s = 0; const a = l.map(q => s += w(q)); const r = random() * s; return l[a.findIndex(v => v >= r)] || l[0]; };

/* ---------- part of mini.js ---------- */
export function traffic() {
  const T = { stops: {}, gates: [] }; let last = 0; // stops: by name { list: [[x, z, radius]], t }, places where cars wait
  const g = new THREE.Group(), cars = [], people = [], c = new THREE.Vector3(1e9, 0, 0), eye = new THREE.Vector3(), look = new THREE.Vector3(), a = [], b = []; let ready = false, near = [], paths = [], R = 0, want = 0, walking = 0, high = 0, clock = 0, seated = -1e9, spot = [1e9, 1e9], view = null, fill = true;
  const M = KINDS.map(([k, , n]) => crowd(VEHICLES[k](), Math.max(3, Math.ceil(MOST * n / 85)), false)), walkers = ['man', 'woman'].map(k => crowd(FOLK[k](), Math.ceil(WALKERS / 2) + 1)), still = ['hatch', 'estate'].map(k => crowd(VEHICLES[k](), Math.ceil(PARKED / 2) + 1, false)); M.forEach(o => { o.free = Array.from({ length: o.instanceMatrix.count }, (_, i) => i); }); g.add(...M, ...walkers, ...still);
  let asked = false; const load = () => { if (asked) return; asked = true; network().then(() => { ready = true; view = null; }).catch(e => console.error('traffic', e)); }; // the streets are fetched when the camera first comes near
  const out = o => o.lane && (o.lane.cars.splice(o.lane.cars.indexOf(o), 1), o.lane = null), leave = o => { out(o); for (const n of o.held) n.hold.delete(o); o.held.length = 0; M[o.k].hide(o.i); M[o.k].free.push(o.i); };
  const free = () => { let n = 0; do { n++; var k = KINDS.indexOf(draw(KINDS, q => q[2])); } while (!M[k].free.length && n < 20); return k; };
  function join() { // one more car, out of sight if there are others already
    const k = free(), big = KINDS[k][5]; if (!M[k].free.length || !near.length) return false;
    for (let n = 0; n < 6; n++) { const l = draw(near, l => l.len * chance(l, big)); if (!l || l.len < 14) continue; const s = 6 + random() * (l.len - 12); at(l, s, a); const d = hypot(a[0] - eye.x, a[1] - eye.z); if (!fill && d < 450 && ((a[0] - eye.x) * look.x + (a[1] - eye.z) * look.z) > 0 || l.cars.some(o => abs(o.s - s) < 16) || l.cars.length > l.len / 34) continue;
      const i = M[k].free.pop(), o = { k, i, long: KINDS[k][1], big, lane: l, s, v: l.v * .7, top: (KINDS[k][4] || 1) * (.88 + random() * .2), held: [], stuck: 0, next: null }; M[k].paint(i, KINDS[k][3][floor(random() * KINDS[k][3].length)]); l.cars.push(o); cars.push(o); pick(o); return true; } return false;
  }
  function pick(o) { const l = o.lane, n = l.b, i = l.P.length - 1, h = [l.P[i][0] - l.P[i - 1][0], l.P[i][1] - l.P[i - 1][1]], m = hypot(...h) || 1, ways = n.out.filter(q => q !== l.back); o.next = ways.length ? draw(ways, q => chance(q, o.big, [h[0] / m, h[1] / m]) * (q.cars.length > q.len / 18 ? .03 : 1)) : l.back || null; o.turn = o.next && turn(l, o.next); }
  const ahead = (l, o, s) => { let d = 1e9, v = 0; for (const q of l.cars) if (q !== o && q.s > s || q !== o && q.s === s && q.i > o.i) { const e = q.s - s - q.long / 2; if (e < d) { d = e; v = q.v; } } return [d, v]; };
  function drive(o, dt) {
    const l = o.lane, cross = !!l.junction; let goal = l.v * o.top, gap = 1e9, lead = 0; [gap, lead] = ahead(l, o, o.s); const rest = l.len - o.s;
    if (!cross) {
      if (!o.next) { leave(o); return false; }
      const T = o.turn, n = l.b; goal = min(goal, sqrt(T.v * T.v + 5 * max(0, rest - 1)));
      if (n.ways > 2 && rest < 9 + o.long + o.v * 2 && !n.hold.has(o)) { // goes when no crossing car is on the junction and there is room behind it; a car that has stood there for long no longer counts
        const [room] = ahead(o.next, o, -.01); let clear = gap > rest && (room > o.long + 2 || o.stuck > 5); if (clear) for (const [q, t] of n.hold) if (meet(T, t) && !(o.stuck > 5 && q.stuck > 3)) { clear = false; break; } if (clear) { n.hold.set(o, T); o.held.push(n); } }
      if (o.stuck > 6 && !n.hold.has(o) && n.ways > 2 && rest < 5 + o.long && o.asked !== (o.stuck >> 2)) { o.asked = o.stuck >> 2; pick(o); } // no way through: tries another street
      if (n.ways > 2 && !n.hold.has(o) && rest - 1 < gap) { gap = rest - 1 - o.long / 2; lead = 0; }
      for (const [q, t] of n.hold) if (q !== o && t !== T && t.from === l && q.lane === t) { const e = rest + q.s - q.long / 2; if (e < gap) { gap = max(0, e); lead = q.v; } } // the car in front that turns off another way
      if (gap > rest) { const [e, v] = ahead(T, o, -.01); if (e < 1e8) { gap = rest + e; lead = v; } else { const [e, v] = ahead(o.next, o, -.01); if (e < 1e8) { gap = rest + T.len + e; lead = v; } } }
    } else { goal = min(goal, l.v); if (gap > 1e8) { const [e, v] = ahead(o.next, o, -.01); if (e < 1e8) { gap = rest + e; lead = v; } } }
    if (o.x !== undefined) for (const k in T.stops) if (last - T.stops[k].t < .5) for (const [x, z, r] of T.stops[k].list) { const u = x - o.x, v = z - o.z, c = Math.cos(o.h), s = Math.sin(o.h), e = u * c + v * s - r; if (e > -2 && e < 50 && abs(v * c - u * s) < 2.6 && e + o.long / 2 < gap) { gap = max(0, e + o.long / 2 - 1); lead = 0; } } // the fire brigade or a crossing
    if (o.x !== undefined) for (const q of T.gates) { const u = q.x - o.x, v = q.z - o.z; if (abs(u) + abs(v) > 45) continue; const c = Math.cos(o.h), s = Math.sin(o.h), e = u * c + v * s - q.half - 3; if (e > 0 && abs(v * c - u * s) < 2.6 && lead < 2 && gap > e && gap - o.long / 2 < e + 2 * q.half + 8 + o.long) { gap = e + o.long / 2; lead = 0; } } // nobody stops on the tracks
    gap -= o.long / 2; const safe = 2 + o.v * 1.1 + max(0, o.v * (o.v - lead) / 6), acc = 2.4 * (1 - (o.v / max(.5, goal)) ** 4 - (gap < 1e8 ? (safe / max(.4, gap)) ** 2 : 0)); o.v = max(0, o.v + max(-9, acc) * dt); if (gap < .3) o.v = 0;
    o.stuck = o.v < .3 ? o.stuck + dt : 0; if (o.stuck > 40) { leave(o); return false; }
    o.s += o.v * dt; if (o.held.length && !cross && o.held[0] !== l.b && o.s > o.long * .6) o.held.shift().hold.delete(o);
    while (o.s >= o.lane.len) { const s = o.s - o.lane.len, was = o.lane; out(o); if (!was.junction) { o.lane = o.turn; o.come = was; } else { o.lane = o.next; } o.lane.cars.push(o); o.s = s; if (!o.lane.junction) { pick(o); if (!o.next) break; } }
    return true;
  }
  function set(o) { // stands on both axles, also over the joint between two pieces
    const l = o.lane, h = o.long * .3; let y0, y1; if (o.s + h > l.len && !l.junction && o.turn) at(o.turn, o.s + h - l.len, a); else if (o.s + h > l.len && l.junction) at(o.next, o.s + h - l.len, a); else at(l, o.s + h, a); if (o.s - h < 0 && l.junction) at(o.come, o.come.len + o.s - h, b); else if (o.s - h < 0 && o.come?.b === l.a) { const t = turn(o.come, l); at(t, t.len + o.s - h, b); } else at(l, o.s - h, b);
    const x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2, dx = a[0] - b[0], dz = a[1] - b[1], d = hypot(dx, dz) || 1; y0 = height(b[0], b[1], l.S); y1 = height(a[0], a[1], l.S); M[o.k].place(o.i, x, (y0 + y1) / 2 + UP, z, atan2(dz, dx), 1, max(-.35, min(.35, atan2(y1 - y0, d)))); o.x = x; o.z = z; o.h = atan2(dz, dx);
  }
  function stand() { // parked cars and the lists of streets around the place looked at
    near = lanes.filter(l => hypot(l.mid[0] - c.x, l.mid[1] - c.z) < R + min(300, l.len / 2)); paths = walks.filter(l => l.len > 20 && hypot(l.mid[0] - c.x, l.mid[1] - c.z) < 330); const long = near.reduce((s, l) => s + l.len * min(1.6, BUSY[l.c]), 0); want = high > 1900 ? 0 : min(MOST, long / 62 | 0); walking = high > 420 ? 0 : min(WALKERS, paths.reduce((s, l) => s + l.len, 0) / 45 | 0);
    const l = []; if (high < 1500) for (let i = 0; i < parked.length; i += 3) { const x = parked[i] / 2, z = parked[i + 1] / 2, d = hypot(x - c.x, z - c.z); if (d < 900) l.push([d, x, z, parked[i + 2] / 1000, i]); } l.sort((p, q) => p[0] - q[0]); const n = [0, 0];
    for (const [, x, z, t, i] of l.slice(0, PARKED)) { const k = i / 3 % 5 < 3 ? 0 : 1; if (n[k] >= still[k].instanceMatrix.count) continue; const e = 1.4, y0 = ground(x - Math.cos(t) * e, z - Math.sin(t) * e), y1 = ground(x + Math.cos(t) * e, z + Math.sin(t) * e); still[k].place(n[k], x, (y0 + y1) / 2 + UP - .02, z, t, 1, atan2(y1 - y0, 2 * e)).paint(n[k]++, PAINT[i * 7 % PAINT.length]); } still.forEach((o, k) => { o.count = n[k]; });
  }
  const stroll = first => { const w = draw(paths, w => w.len); return w && { w, s: random() * w.len, d: random() < .5 ? 1 : -1, v: 1.1 + random() * .5 }; };
  function walk(dt) {
    while (people.length < walking) { const i = people.length, k = i % 2, j = i >> 1, p = stroll(); if (!p) break; Object.assign(p, { k, j }); people.push(p); walkers[k].paint(j, CLOTHES[floor(random() * CLOTHES.length)]).pose(j, { at: random() * 6, speed: p.v * 4.3, stride: .48 }); } while (people.length > walking) { const p = people.pop(); walkers[p.k].hide(p.j); }
    for (const p of people) {
      if (T.gates.some(q => { if (!q.shut || !p.x || hypot(p.x - q.x, p.z - q.z) > 14) return false; const e = (p.x - q.x) * q.nx + (p.z - q.z) * q.nz, d = abs(e) - q.half; return d > .8 && d < 2.6 && e * (p.nx || 0) < 0; })) { if (!p.wait) { p.wait = true; walkers[p.k].pose(p.j, { at: p.j, speed: 1 }); } continue; } // waits at the barrier
      if (p.wait) { p.wait = false; walkers[p.k].pose(p.j, { at: p.j, speed: p.v * 4.3, stride: .48 }); }
      p.s += p.v * p.d * dt; if (p.s > p.w.len || p.s < 0) { p.d *= -1; p.s = max(0, min(p.w.len, p.s)); } at(p.w, p.s, a); if (hypot(a[0] - c.x, a[1] - c.z) > 420) { const q = stroll(); if (q) { p.w = q.w; p.s = q.s; } continue; } at(p.w, p.s + .5, b); const q = T.gates.find(q => hypot(a[0] - q.x, a[1] - q.z) < 14); p.x = q ? a[0] : 0; p.z = a[1]; if (q) p.nx = ((b[0] - a[0]) * q.nx + (b[1] - a[1]) * q.nz) * p.d; walkers[p.k].place(p.j, a[0], height(a[0], a[1], p.w.S) + UP + p.w.up, a[1], atan2(b[1] - a[1], b[0] - a[0]) + (p.d < 0 ? Math.PI : 0)); }
  }
  const o = new THREE.Group(); o.userData = { reach: 1e5, ball: new THREE.Sphere(c, 900), move(t) {
    const dt = min(.1, max(0, t - last)); last = t; if (!ready) return; if (clock++ % 60 === 0 && t - seated > 2) { seated = t; stand(); }
    for (let i = cars.length; i--;) { const q = cars[i]; if (cars.length > want + 4 && hypot((q.x ?? c.x) - eye.x, (q.z ?? c.z) - eye.z) > 500 || hypot((q.x ?? c.x) - c.x, (q.z ?? c.z) - c.z) > R * 1.25 + 60) { leave(q); cars.splice(i, 1); } } if (cars.length < want * .3) fill = true; for (let n = fill ? 400 : 3; n-- && cars.length < want;) join(); if (cars.length >= want * .9 || want < 5) fill = false;
    for (let i = cars.length; i--;) if (drive(cars[i], dt)) set(cars[i]); else cars.splice(i, 1); walk(dt);
  } }; g.add(o);
  return Object.assign(T, { g, o, cars, lanes, nodes, get ready() { return ready; }, // looks at where the camera looks
    approach(cam) {
      eye.copy(cam.position); cam.getWorldDirection(look); high = eye.y - ground(eye.x, eye.z); const down = max(.05, -look.y), t = min(high / down, 250 + high * 2.2, 1500), x = eye.x + look.x * t, z = eye.z + look.z * t; R = max(260, min(FAR, 220 + high * 1.3)); o.visible = g.visible = high < 1900; if (o.visible) load();
      if (hypot(x - spot[0], z - spot[1]) > R * .16 || view === null || abs(R - view) > R * .3) { spot = [x, z]; view = R; c.set(x, ground(x, z), z); o.userData.ball.radius = R; if (ready) { stand(); seated = last; } } } });
}
