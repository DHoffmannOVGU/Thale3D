// Thale main station: the timber building, platforms with their roofs, signal box 2, signals and the turntable.
// Measured: outline and roof heights of the building and the signal box (state 3D building model LoD2), platforms and roofs
// (state aerial photos of 2014 and 2026; the roof of the island platform is in the same place on that of 1953), tracks (OpenStreetMap).
// Windows, timber frame and colours follow photos of 1990 and 2009 to 2025 by eye. Assumed: the look before 1990, the back of the
// building on the platform side, the exact place of the turntable (23 m, at the end of the tracks) and of lamps and signals.
import * as THREE from './vendor/three.js';
import { mergeGeometries } from './vendor/BufferGeometryUtils.js';
import { M, frame, rng } from './build.js';
import { forest } from './trees.js';
import { ground, sheet } from './terrain.js';
import { settle, level } from './relief.js';
import { kit, paint } from './lifts.js';
import { RAILS } from './geo.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), shape = p => new THREE.Shape(p.map(q => new THREE.Vector2(...q))), T = (x, y, z, turn = 0) => new THREE.Matrix4().makeTranslation(x, y, z).multiply(new THREE.Matrix4().makeRotationY(turn));
const rect = (w, h) => [[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]], peak = (w, h) => [[-w / 2, 0], [w / 2, 0], [w / 2, h - w * .3], [0, h], [-w / 2, h - w * .3]], grow = (p, d) => { const h = Math.max(...p.map(q => q[1])); return p.map(([x, y]) => [x + Math.sign(x) * d, y < .01 ? -d : y + (y === h ? d * 1.1 : d * .9)]); };

// A drawing board on one wall: x to the right as seen from outside, y up, z outwards. glass collects the panes, which glow at night.
function board(k, glass, m) {
  const base = m.clone(), plate = (c, p, z, t = .06) => { k.base.copy(base); k.add(new THREE.ExtrudeGeometry(shape(p), { depth: t, bevelEnabled: false }), c, T(0, 0, z)); return F; };
  const F = {
    plate, box: (c, x, y, w, h, z = 0, t = .1) => { k.base.copy(base); k.box(c, w, h, t, x, y + h / 2, z + t / 2); return F; },
    beam: (c, a, b, w = .16, z = 0, t = .1) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); k.base.copy(base); k.add(new THREE.BoxGeometry(l, w, t), c, T((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z + t / 2).multiply(new THREE.Matrix4().makeRotationZ(Math.atan2(dy, dx)))); return F; },
    // window with frame and bars; pointed ones as at the station
    window: (x, y, w, h, { frame, sash, pointed = true, cols = 2, rows = 3, edge = .13 } = {}) => {
      const p = pointed ? peak(w, h) : rect(w, h), mv = q => q.map(([a, b]) => [a + x, b + y]); if (frame !== undefined) plate(frame, mv(grow(p, edge)), .02, .07); plate(sash, mv(grow(p, .02)), .05, .06);
      const g = new THREE.ExtrudeGeometry(shape(mv(p.map(([a, b]) => [a * .88, .06 + b * .93]))), { depth: .02, bevelEnabled: false }); g.deleteAttribute('uv'); g.applyMatrix4(T(0, 0, .1)).applyMatrix4(base); glass.push(g);
      for (let i = 1; i < cols; i++) F.box(sash, x - w / 2 + w * i / cols, y, .07, pointed ? h - w * .3 * Math.abs(2 * i / cols - 1) : h, .1, .05); for (let i = 1; i < rows; i++) F.box(sash, x, y + (pointed ? h - w * .3 : h) * i / rows, w, .06, .1, .05); return F; },
    // horizontal weatherboards and vertical boards, drawn as shadow gaps
    clap: (c, w, y0, y1) => { for (let y = y0 + .42; y < y1; y += .42) F.box(c, 0, y, w, .03, 0, .025); return F; },
    slats: (c, w, y0, top) => { const n = Math.round(w / .42); for (let i = 0; i <= n; i++) { const x = -w / 2 + w * i / n, h = top(x) - y0; if (h > .1) F.box(c, x, y0, .05, h, 0, .045); } return F; },
    // saw-tooth edge below a boarded gable
    teeth: (c, w, y) => { const n = Math.round(w / .3); for (let i = 0; i < n; i++) { const x = -w / 2 + w * (i + .5) / n; plate(c, [[x - .13, y + .05], [x, y - .16], [x + .13, y + .05]], .03, .04); } return F; }
  }; return F;
}
const side = (o, dir, u, w) => o.clone().multiply(T(u, 0, w, { s: 0, e: Math.PI / 2, n: Math.PI, w: -Math.PI / 2 }[dir]));
// Gable roof with overhang on a rectangle; axis = direction of the ridge
function gable(k, c, edge, u0, u1, w0, w1, eave, ridge, axis, over = .8) {
  const along = axis === 'u', L = along ? u1 - u0 : w1 - w0, S = (along ? w1 - w0 : u1 - u0) / 2, s = (ridge - eave) / S, m = T((u0 + u1) / 2, 0, (w0 + w1) / 2, along ? Math.PI / 2 : 0), ex = (p, len, col) => { const g = new THREE.ExtrudeGeometry(shape(p), { depth: len, bevelEnabled: false }); g.translate(0, 0, -len / 2); k.add(g, col, m); };
  const e = S + over; ex([[-e, eave - over * s], [0, ridge], [e, eave - over * s], [e, eave - over * s + .22], [0, ridge + .24], [-e, eave - over * s + .22]], L + over * 2, c);
  for (const d of [-1, 1]) for (const q of [-1, 1]) { const g = new THREE.ExtrudeGeometry(shape([[0, ridge - .12], [q * e, eave - over * s - .12], [q * e, eave - over * s + .26], [0, ridge + .28]]), { depth: .1, bevelEnabled: false }); g.translate(0, 0, d * (L / 2 + over) - .05); k.add(g, edge, m); }
}

const TODAY = { wall: 0xcfc5aa, gap: 0xb3a98f, gableC: 0xc2b89c, slat: 0xa89e86, timber: 0x776b6c, lace: 0xd9cfb4, sash: 0xd9cd94, low: 0x8f8389, roof: 0x838d90, edge: 0x6f6466, foot: 0x8a857f, door: 0x6a5d60, porch: 0x6e3133, stack: 0x9c5641 };
const PAST = { wall: 0xefece3, gap: 0xcfcbc0, gableC: 0x33211f, slat: 0x241615, timber: 0x3a2522, lace: 0x6d2f2a, sash: 0xf5f2ea, low: 0xe9e6dd, roof: 0x47464a, edge: 0x2b1b1a, foot: 0x9b948a, door: 0x4a2c26, porch: 0x5a2c2a, stack: 0xa9603f };

// The building. u runs along the tracks away from the end of the line, w towards the street; y = 0 is the street.
function house(now, y) {
  const c = now ? TODAY : PAST, k = kit(), glass = [], o = new THREE.Matrix4(), W = -3.3, wait = y >= 1897, on = (dir, u, w) => board(k, glass, side(o, dir, u, w)), std = { frame: c.timber, sash: c.sash };
  const body = (u0, u1, w0, w1, h, col = c.wall) => { k.base.identity(); k.box(col, u1 - u0, h, w1 - w0, (u0 + u1) / 2, h / 2, (w0 + w1) / 2).box(c.foot, u1 - u0 + .16, .7, w1 - w0 + .16, (u0 + u1) / 2, .35, (w0 + w1) / 2); };
  const tri = (dir, u, w, L, eave, ridge, col = c.gableC) => { const F = on(dir, u, w); F.plate(col, [[-L / 2, eave - .9], [L / 2, eave - .9], [L / 2, eave], [0, ridge], [-L / 2, eave]], 0, .05).slats(c.slat, L, eave - .9, x => eave + (ridge - eave) * (1 - Math.abs(x) * 2 / L) - .05).teeth(col, L, eave - .95); return F; };

  // --- west part: rooms behind the loggia, with the glazed corner pavilion ---
  const a0 = -32, a1 = -16.8, B = 9.95, P = 10.35, EA = 8.4;
  body(a0, a1, W, 7.9, EA); body(a0, a1, 7.9, B, 4.35); gable(k, c.roof, c.edge, a0, a1, W, B, EA, 10, 'u', .9);
  tri('w', a0, 3.3, 13.2, EA, 10); const west = on('w', a0, 3.3); for (const x of [-1.6, -.1, 1.6]) west.window(x, 5.2, .8, 2.5, { ...std, pointed: false }); west.clap(c.gap, 13, .7, 7.4);
  { // loggia: eight bays, the outer two at each end glazed, open between with the timber wall behind
    const L = 10.7, u = a1 - L / 2, F = on('s', u, B), n = 8, s = L / n; k.base.identity(); k.box(c.timber, L, .22, 2.1, u, 4.4, 8.9);
    F.plate(now ? 0x8b7f7d : c.gableC, [[-L / 2, 7.45], [L / 2, 7.45], [L / 2, 8.3], [-L / 2, 8.3]], -.06, .1).slats(now ? 0x746869 : c.slat, L, 7.5, () => 8.3); F.box(c.lace, 0, 4.55, L, .75, -.08, .1).box(c.timber, 0, 5.28, L, .13, -.1, .2).box(c.timber, 0, 4.36, L, .2, -.05, .2);
    for (let i = 0; i <= n; i++) { const x = -L / 2 + s * i; F.box(c.timber, x, 4.4, .17, 3.9, -.1, .2); for (let j = 1; j < 6 && i < n; j++) F.box(now ? 0x9d9382 : 0x4a1f1c, x + s * j / 6, 4.62, .05, .6, .01, .04); if (i < n) { F.plate(c.timber, [[x, 7.5], [x, 7], [x + s / 2, 7.36], [x + s, 7], [x + s, 7.5]], -.05, .1); if (i < 2 && now || i > 5) F.window(x + s / 2, 5.38, s - .2, 1.95, { sash: c.sash, cols: now ? 1 : 3, rows: now ? 1 : 4 }); } }
    const back = on('s', u, 7.9); back.plate(now ? 0xc9bfa3 : 0xe6e2d8, rect(L, 8), .0, .03); for (let i = 0; i <= 8; i++) back.box(c.timber, -L / 2 + s * i, 4.5, .13, 3.4, .02, .05); for (const i of [2, 4]) back.beam(c.timber, [-L / 2 + s * i, 4.6], [-L / 2 + s * (i + 1), 7.4], .12, .02).beam(c.timber, [-L / 2 + s * (i + 1), 4.6], [-L / 2 + s * i, 7.4], .12, .02); for (const i of [3.5, 5.5]) back.window(-L / 2 + s * i, 4.9, .9, 2.1, { ...std, pointed: false });
    if (now) { for (const y of [4.1, 3.55, 1.15]) F.box(c.timber, 0, y, L, .16, .02, .05); for (let i = 0; i <= 8; i++) F.box(c.timber, -L / 2 + s * i, .7, .15, 3.5, .02, .05); for (let i = 0; i < 8; i++) F.beam(c.timber, [-L / 2 + s * i, 3.55], [-L / 2 + s * (i + .5), 4.15], .1, .02).beam(c.timber, [-L / 2 + s * (i + 1), 3.55], [-L / 2 + s * (i + .5), 4.15], .1, .02); } else F.clap(c.gap, L, .7, 4.3);
    for (const q of [[1.05], [2.6, 3.4], [4.9, 5.7], [7, 7.75]]) for (const i of q) F.window(-L / 2 + s * i, 1.25, .85, 2.2, std); }
  { // corner pavilion with big star-barred windows and carved friezes
    const L = 4.5, u = a0 + L / 2, D = 4.4; k.base.identity(); k.box(c.wall, L, 7.7, D, u, 3.85 + .3, P - D / 2).box(c.foot, L + .1, .7, D + .1, u, .35, P - D / 2); gable(k, c.roof, c.edge, a0, a0 + L, 5, P, 8.35, 9.75, 'w', .95);
    for (const [F, l] of [[on('s', u, P), L], [on('w', a0 - .02, P - D / 2), D]]) {
      F.plate(c.timber, [[-l / 2, 4.3], [l / 2, 4.3], [l / 2, 8.4], [-l / 2, 8.4]], 0, .05); for (const s of [-1, 1]) { const x = s * l / 4, w = l / 2 - .32; F.box(c.lace, x, 4.5, w, .62, .04, .05); for (let i = 1; i < 8; i++) F.box(now ? 0x9d9382 : 0x4a1f1c, x - w / 2 + w * i / 8, 4.56, .05, .5, .08, .03); F.window(x, 5.3, w - .1, 2, { sash: c.sash, cols: 4, rows: 4 });
        for (const e of [-1, 1]) F.plate(now ? c.lace : 0x6d2f2a, [[x + e * (w / 2), 7.62], [x + e * .1, 7.62], [x + e * (w / 2), 7]].slice(0, e < 0 ? 3 : 3), .045, .03); for (const e of [-1, 1]) F.box(now ? c.lace : 0xb98a34, x + e * w / 4, 7.78, w / 2 - .1, .4, .045, .04); }
      F.box(c.timber, 0, 4.25, l + .1, .2, .04, .08).box(c.timber, 0, 7.62, l, .1, .05, .06); if (now) { for (const x of [-l / 2 + .1, 0, l / 2 - .1]) F.box(c.timber, x, .7, .18, 3.6, .02, .06); for (const s of [0, 1]) F.beam(c.timber, [-l / 2 + s * l / 2, .8], [s * l / 2, 4.2], .14, .02).beam(c.timber, [s * l / 2, .8], [-l / 2 + s * l / 2, 4.2], .14, .02); } else F.clap(c.gap, l, .7, 4.2);
    } on('s', u, P).plate(c.timber, [[-L / 2, 8.35], [L / 2, 8.35], [0, 9.7]], 0, .06);
    const F = on('s', a0 + L + .8, B); F.box(c.door, 0, .15, 1.3, 2.9, .3, .1).box(c.sash, 0, 1.7, .9, .8, .38, .06); k.base.identity(); k.box(c.timber, 1.7, 3.2, .4, a0 + L + .8, 1.6, B + .12).box(c.roof, 2, .12, 1.2, a0 + L + .8, 3.35, B + .5); }

  // --- tall entrance hall, gables to the street and to the tracks ---
  const h0 = -16.8, h1 = -7.2, hu = (h0 + h1) / 2, H = 10.6, EH = 10.7; body(h0, h1, W - .12, H, EH); gable(k, c.roof, c.edge, h0, h1, W - .12, H, EH, 13.1, 'w', 1.05);
  for (const [dir, w] of [['s', H], ['n', W - .12]]) {
    const F = tri(dir, hu, w, 9.6, EH, 13); F.clap(c.gap, 9.5, 5, 9.7); F.box(c.timber, 0, 9.62, 9.6, .1, .02, .04); for (const x of [-2.3, -.8, .8, 2.3].map(x => dir === 's' ? x + .3 : x)) F.window(x, 6.2, 1.05, 2.9, std); if (!now && dir === 's') F.box(c.timber, .3, 6, 6.3, .16, .02, .1);
    k.base.copy(side(o, dir, hu, w)); for (const s of [-1, 1]) k.bar(c.edge, V(0, 12.35, .9), V(s * 4, 11.35, .9), .1); k.bar(c.edge, V(0, 13, .9), V(0, 11.5, .9), .1).bar(c.edge, V(-3, 11.62, .9), V(3, 11.62, .9), .08);
    if (dir === 's') { // clock, name, entrance
      k.add(new THREE.CylinderGeometry(.62, .62, .1, 20).rotateX(Math.PI / 2), c.timber, T(0, 11, .06)).add(new THREE.CylinderGeometry(.53, .53, .1, 20).rotateX(Math.PI / 2), now ? 0xdfeaea : 0x8b9490, T(0, 11, .09)); F.beam(0x222222, [0, 11], [.05, 11.42], .05, .15).beam(0x222222, [0, 11], [-.3, 10.85], .06, .15);
      F.plate(c.low, [[-4.82, 0], [4.82, 0], [4.82, 4.9], [-4.82, 4.9]], .03, .06);
      if (now) { for (const x of [-1.35, 2.05]) { F.box(0x4a4447, x, 0, 2.9, 3.2, .06, .05); for (const d of [-.72, .72]) F.box(0xe08a2e, x + d, .05, 1.35, 2.7, .1, .05).box(0x33414a, x + d, .3, .95, 2.2, .14, .03); } F.box(c.low, .35, 0, .5, 3.3, .1, .3).box(0x4a4447, 4, 1, .8, 2.4, .08, .04).box(0xb3232c, -4.6, 2.6, .12, 1.5, .1, .9); }
      else { F.box(0x7b2a24, .4, 3.35, 6.6, 1.05, .1, .12).box(0xd2a03a, .4, 3.9, 3, .16, .22, .02).box(0x7b2a24, .6, 1.2, 1, 1.9, .1, .06); for (const x of [-3, -1.2, 2.2, 3.8]) F.box(0x32414c, x, 1.1, .75, 2, .1, .06); } }
  }
  if (!now) { k.base.identity(); k.box(0x5a4a45, 3.2, 3.4, .2, h0 - 1.8, 1.7, B + .08).box(0x26313a, 2.7, 3, .1, h0 - 1.8, 1.6, B + .2).box(c.wall, 4, .16, 1.6, h0 - 1.4, 3.75, B + .8); }

  // --- middle part, half-timbered, with a lower room towards the street ---
  const m1 = 8, E = 7.6, EM = 7.7; body(h1, m1, W, E, EM); gable(k, c.roof, c.edge, h1, m1, W, E, EM, 10.2, 'u', .8); tri('e', m1, 2.15, 10.9, EM, 10.1);
  { const L = m1 - h1, F = on('s', (h1 + m1) / 2, E); for (const y of [4.2, 5.4, 7.2]) F.box(c.timber, 0, y, L, .16, .01, .05); for (let i = 0; i <= 10; i++) F.box(c.timber, -L / 2 + L * i / 10, .7, .15, 7, .01, .05); for (const i of [0, 4, 9]) F.beam(c.timber, [-L / 2 + L * i / 10, 4.3], [-L / 2 + L * (i + 1) / 10, 7.2], .13, .01); for (const x of [-6.1, -.8, 1.4, 6]) F.window(x, 5.3, .95, 1.8, { ...std, pointed: false }); for (const x of [2.6, 4, 5.4, 6.7]) F.window(x, 1.2, .8, 2.1, std);
    k.base.identity(); k.box(c.wall, 9.4, 3.8, 3, h1 + 4.9, 1.9, 9.1).box(c.roof, 9.8, .16, 3.5, h1 + 4.9, 3.95, 9.2); const G = on('s', h1 + 4.9, H); G.clap(c.gap, 9.4, .5, 3.7); for (const x of [-3.4, -1.2, 1.4, 3.6]) G.window(x, 1.2, .8, 2, std); }

  // --- waiting hall, one storey, added in 1897 ---
  if (wait) { const e1 = 32.7, EE = 4.8, w1 = 7.35; body(m1, e1, W, w1, EE); gable(k, c.roof, c.edge, m1, e1, W, w1, EE, 6.6, 'u', 1); tri('e', e1, 2, 10.6, EE, 6.55);
    const L = e1 - m1, F = on('s', (m1 + e1) / 2, w1), n = 14; F.box(c.timber, 0, 3.75, L, .14, .01, .05).box(c.timber, 0, 1.05, L, .14, .01, .05); for (let i = 0; i <= n; i++) F.box(c.timber, -L / 2 + L * i / n, .7, .15, 4, .01, .05); for (const i of [1.5, 4.5, 7.5, 10.5, 12.6]) { const x = -L / 2 + L * i / n; for (const s of [-.55, .55]) F.window(x + s, 1.2, .8, 2.3, std); for (const s of [-1, 1]) F.beam(c.timber, [x + s * .9, 3.8], [x + s * .1, 4.6], .11, .01); }
    const G = on('e', e1, 2); for (const x of [-3.2, 0, 3.2]) G.window(x, 1.1, 1.3, 2.4, std); for (const x of [-5.2, -1.6, 1.6, 5.2]) G.box(c.timber, x, .7, .16, 3.2, .01, .05); }

  // --- low part at the west end: a timber porch once, toilets today ---
  if (now) { k.base.identity(); body(-39.7, a0, W + .3, 10.3, 4.2); k.box(c.roof, 8.4, .2, 14.6, -35.8, 4.6, 3.6).box(c.wall, 7.6, .5, 13.5, -35.8, 4.3, 3.6); const F = on('w', -39.7, 3.6); F.clap(c.gap, 13.4, .7, 4.3); const G = on('s', -35.8, 10.3); G.clap(c.gap, 7.6, .7, 4.3); for (const x of [-1.6, 1.6]) for (const s of [-.6, .6]) G.window(x + s, 1.2, .85, 2.2, std); for (const z of [2.2, 4.4, 6.6]) F.box(c.door, z, .15, 1.2, 2.3, .02, .06).box(0x32414c, z, 3, 1.2, .5, .02, .05); }
  else { body(-37, a0, 3, 9.6, 3.6); k.base.identity(); k.box(c.roof, 5.6, .2, 7.4, -34.6, 3.75, 6.4); for (const [F, l] of [[on('s', -34.5, 9.6), 5], [on('w', -37, 6.3), 6.6]]) { for (const x of [-l / 2 + .08, 0, l / 2 - .08]) F.box(c.timber, x, .6, .16, 3, .01, .06); F.box(c.timber, 0, 3, l, .14, .01, .06); for (const s of [-1, 1]) F.window(s * l / 4, 1.1, 1.1, 1.9, std).beam(c.timber, [s * l / 4 - .8, 3], [s * l / 4 + .8, 3.6], .11, .01).beam(c.timber, [s * l / 4 + .8, 3], [s * l / 4 - .8, 3.6], .11, .01); } }

  // --- platform side: windows and the timber roof along platform 1 ---
  { const A = on('n', (a0 + a1) / 2, W); A.clap(c.gap, 15, 4.5, 8.2); for (const x of [-5.6, -3.4, -1.2, 1.2, 3.4, 5.6]) A.window(x, 5.4, .95, 2.1, { ...std, pointed: false }); for (const x of [-5, -4, -1, 0, 3.6, 4.6]) A.window(x, 1.5, .85, 2.2, std);
    const N = on('n', (h1 + m1) / 2, W); N.box(c.timber, 0, 5.2, 15, .16, .01, .05); for (const x of [-6, -3.6, -1.2, 1.2, 3.6, 6]) N.window(x, 5.5, .9, 1.8, { ...std, pointed: false }); for (const x of [-5.5, -2.5, .5, 3.5, 6]) N.window(x, 1.4, 1, 2.4, std);
    if (wait) { const E = on('n', 20.3, W); for (let i = 0; i < 8; i++) E.window(-10.5 + i * 3, 1.4, 1.1, 2.4, std); }
    const u0 = wait ? -27 : -27, u1 = wait ? 33.6 : 8, F = -11.3, yf = 4.1, yb = 5; k.base.identity(); const slab = (p, q, a, b, ya, yb) => { const g = new THREE.ExtrudeGeometry(shape([[a, ya], [b, yb], [b, yb + .16], [a, ya + .16]]), { depth: q - p, bevelEnabled: false }); g.rotateY(-Math.PI / 2); k.add(g, c.roof, T(q, 0, 0)); };
    const n = Math.round((u1 - u0) / 4.6), s = (u1 - u0 - 1) / n; { const g = new THREE.BoxGeometry(u1 - u0, .16, W - F), t = Math.atan2(yb - yf, W - F); g.rotateX(-t); k.add(g, c.roof, T((u0 + u1) / 2, (yf + yb) / 2 + .1, (F + W) / 2)); }
    k.box(c.edge, u1 - u0, .28, .12, (u0 + u1) / 2, yf + .05, F); for (const w of [-10.4, -6.4]) k.box(c.porch, u1 - u0, .22, .2, (u0 + u1) / 2, w < -9 ? 4.02 : 4.47, w);
    for (let i = 0; i <= n; i++) { const u = u0 + .5 + s * i; k.bar(c.porch, V(u, 4, F + .1), V(u, 4.85, W), .09); for (const w of [-10.4, -6.4]) { const t = w < -9 ? 4 : 4.4; k.box(c.porch, .24, t, .24, u, t / 2, w).box(c.porch, .42, .5, .42, u, 1.1, w); for (const e of [-1, 1]) k.bar(c.porch, V(u, t - 1, w), V(u + e * 1, t, w), .075, .075, 4); } } }
  k.base.identity(); for (const [u, w, h] of [[-22, 2.6, 11.4], [-19, 2.6, 11.4], [2.5, .5, 11.4]].slice(now ? 2 : 0)) k.box(c.stack, .95, 2.4, .95, u, h - 1.2, w).box(0x4b4442, 1.1, .15, 1.1, u, h, w);

  const g = new THREE.Group(), walls = new THREE.Mesh(k.done(), paint({ roughness: .85, side: THREE.DoubleSide })), panes = new THREE.Mesh(mergeGeometries(glass.map(q => q.index ? q.toNonIndexed() : q)), M.glass); walls.castShadow = walls.receiveShadow = true; g.add(walls, panes); return g.add(...names(now, hu, H, 'BAHNHOF THALE'));
}
function names(now, u, w) { // the name on the street front
  const c = document.createElement('canvas'); c.width = 512; c.height = 80; const x = c.getContext('2d'); x.fillStyle = now ? '#ffffff' : '#3a2522'; x.font = now ? 'bold 56px sans-serif' : '56px "UnifrakturMaguntia", "Old English Text MT", serif'; x.textAlign = 'center'; x.fillText(now ? 'BAHNHOF THALE' : 'Bahnhof', 256, 60);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(7.4, 1.16), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2 })); m.position.set(u, now ? 4.2 : 5.35, w + .12); m.userData.keep = true; return [m];
}

/* ---------- platforms, signal box, signals, turntable: in metres of the whole model ---------- */
// height of a mapped track across its length: z at a given x
const z = i => x => { const p = RAILS[i]; let j = 1; while (j < p.length - 1 && p[j][0] < x) j++; const [a, b] = [p[j - 1], p[j]]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); }, t1 = z(3), t2 = z(0), t3 = z(4), CLEAR = 1.66, isle = x => (t2(x) + t3(x)) / 2;
export const TABLE = [13, 66.5]; // middle of the turntable; the three tracks run together at its edge

function platforms(now, old) { // old: before the island platform got its roof (assumed around 1897)
  const k = kit(), top = now ? .95 : .72, pave = now ? 0x9a9a97 : 0x9d9180, slab = (p, y, c) => k.add(new THREE.ExtrudeGeometry(shape(p.map(q => [q[0], -q[1]])), { depth: y, bevelEnabled: false }).rotateX(-Math.PI / 2), c), line = (f, a, b, d) => Array.from({ length: 9 }, (_, i) => { const x = a + (b - a) * i / 8; return [x, f(x) + d]; });
  slab([...line(t1, 150, 268, CLEAR), [268, 47.5], [230, 51.6], [230, 60], [162, 67.6], [150, 65]], top, pave); slab([...line(t2, 131, 286, -CLEAR), ...line(t3, 131, 286, CLEAR).reverse()], top, pave);
  const strip = (f, a, b, d, w, c) => { for (let x = a; x < b; x += 12) { const e = Math.min(b, x + 12), za = f(x) + d, zb = f(e) + d; k.box(c, Math.hypot(e - x, zb - za) + .02, .04, w, (x + e) / 2, top + .01, (za + zb) / 2, -Math.atan2(zb - za, e - x)); } };
  for (const [f, a, b, d] of [[t1, 150, 268, 1], [t2, 131, 286, -1], [t3, 131, 286, 1]]) { strip(f, a, b, d * (CLEAR + .2), .4, 0xc9c7c0); if (now && f === t1) strip(f, a, b, d * (CLEAR + 1.1), .3, 0xf3f3ee); }
  const a = -Math.atan2(isle(269) - isle(165), 104), mid = V(217, 0, isle(217)); // roof on one row of posts, both halves rising outwards
  if (!old) { k.base.copy(T(mid.x, 0, mid.z, a)); const steel = now ? 0x6d7a80 : 0x5b4a43, L = 104.6; for (const s of [-1, 1]) { const g = new THREE.BoxGeometry(L, .14, 2.95); g.rotateX(-s * .1); k.add(g, now ? 0xa3adb0 : 0x6c6a68, T(0, 4.75, s * 1.45)); k.box(steel, L, .22, .1, 0, 4.92, s * 2.9); } k.box(steel, L, .26, .24, 0, 4.5, 0); for (let i = 0; i <= 13; i++) { const x = -50 + i * 100 / 13; k.box(steel, .26, 4.4, .26, x, 2.3, 0); for (const s of [-1, 1]) k.bar(steel, V(x, 3.5, 0), V(x, 4.72, s * 2.2), .08, .08, 4); } for (const x of [-38, -14, 10, 34]) k.box(0x7a5a3c, 2.4, .1, .5, x, 1.42, .7).box(0x4a4a4a, .1, .5, .4, x - .9, 1.18, .7).box(0x4a4a4a, .1, .5, .4, x + .9, 1.18, .7); if (now) for (const x of [-46, 0, 46]) k.box(0x1d3f8f, 3, .55, .08, x, 3.5, 1.2); k.base.identity(); }
  // lamps, benches, signs along platform 1
  for (let x = 156; x < 268; x += 14) { const q = t1(x) + CLEAR + 2.4; if (now) k.bar(0x6d7a80, V(x, top, q), V(x, 6.2, q), .08).box(0x6d7a80, 1.5, .1, .28, x, 6.25, q); else k.bar(0x4b4b48, V(x, top, q), V(x, 5.2, q), .07).bar(0x4b4b48, V(x, 5.2, q), V(x, 5.45, q), .4, .1, 10); }
  if (now) { for (const x of [175, 245]) k.box(0x1d3f8f, 3, .6, .08, x, 3.3, t1(x) + CLEAR + 2.6).bar(0x6d7a80, V(x - 1.2, top, t1(x) + CLEAR + 2.6), V(x - 1.2, 3.6, t1(x) + CLEAR + 2.6), .05).bar(0x6d7a80, V(x + 1.2, top, t1(x) + CLEAR + 2.6), V(x + 1.2, 3.6, t1(x) + CLEAR + 2.6), .05); for (const x of [240, 252]) k.box(0x7f8a8e, 1.8, .08, .5, x, top + .45, t1(x) + CLEAR + 3.4).box(0x55585a, .1, .42, .4, x, top + .2, t1(x) + CLEAR + 3.4); }
  else for (const x of [134, 148, 292]) k.bar(0x8d6b47, V(x, .7, isle(Math.min(x, 280))), V(x, 9, isle(Math.min(x, 280))), .12, .09).bar(0x4b4b48, V(x, 8.9, isle(Math.min(x, 280))), V(x, 9.1, isle(Math.min(x, 280))), .45, .1, 10);
  for (const f of [t1, t2]) k.box(0x8b8175, 2.4, .1, 3, 136, .42, f(136)); return k; // the way across the tracks
}
// Signal box 2 of 1897: stone below, timber frame and glass above, a small spire over the street side
function box2(k, glass) {
  const at = T(352.3, 0, 35.5, .1), ST = 0x6a5f5b, TI = 0x5f2d25, PL = 0xece9e4, SL = 0x63686d, L = 10.3, D = 4.5, y0 = 3.7, y1 = 7.4, rg = 10; k.base.copy(at);
  k.box(ST, L - .7, y0, D - .7, 0, y0 / 2, 0).box(0x574d4a, L - .3, .7, D - .3, 0, .35, 0); for (let y = .9; y < y0; y += .5) k.box(0x534a47, L - .66, .05, D - .66, 0, y, 0); k.box(PL, L, y1 - y0, D, 0, (y0 + y1) / 2, 0).box(TI, L + .1, .24, D + .1, 0, y0 + .1, 0).box(TI, L + .08, .18, D + .08, 0, y1 - .1, 0);
  for (let x = -L / 2 + .3; x < L / 2; x += .62) for (const s of [-1, 1]) k.box(TI, .16, .3, .5, x, y0 - .18, s * (D / 2 - .15)); for (let w = -D / 2 + .3; w < D / 2; w += .62) for (const s of [-1, 1]) k.box(TI, .5, .3, .16, s * (L / 2 - .15), y0 - .18, w);
  gable(k, SL, TI, -L / 2, L / 2, -D / 2, D / 2, y1, rg, 'u', .95); const W = { frame: TI, sash: 0xf4f2ec, pointed: false };
  for (const dir of ['e', 'w']) { const F = board(k, glass, side(at, dir, dir === 'e' ? L / 2 : -L / 2, 0)); F.plate(PL, [[-D / 2, y1], [D / 2, y1], [0, rg - .1]], -.02, .06).box(TI, 0, 3.95, 3, .85, .02, .06); for (const x of [-2.15, -1.5, 1.5, 2.15]) F.box(TI, x, y0, .17, y1 - y0, .02, .07); F.window(0, 4.95, 1.4, 2.1, { ...W, rows: 2 }); for (const s of [-1, 1]) { F.window(s * 1.08, 5, .4, 1.6, { ...W, cols: 1, rows: 1, edge: .08 }).beam(TI, [s * 1.6, y1 - .75], [s * 2.1, y1 - .1], .1, .03).beam(TI, [s * 2.1, y1 - .75], [s * 1.6, y1 - .1], .1, .03).beam(TI, [0, y1 + .1], [s * .9, y1 + 1.4], .12, .04).beam(TI, [s * 1.9, y1], [s * 1.15, y1 + 1.1], .12, .04); } F.box(TI, 0, y1, .14, rg - y1 - .3, .03, .06).box(TI, 0, y1 + 1.15, 2.4, .13, .03, .06);
    k.base.copy(side(at, dir, dir === 'e' ? L / 2 : -L / 2, 0)); for (const s of [-1, 1]) k.bar(TI, V(s * 2, 6.2, .1), V(s * 2, 7.6, .9), .08); k.bar(TI, V(-1.6, 8.35, .9), V(1.6, 8.35, .9), .08).bar(TI, V(0, 8.35, .9), V(0, rg, .9), .08); }
  for (const dir of ['n', 's']) { const F = board(k, glass, side(at, dir, 0, dir === 's' ? D / 2 : -D / 2)); for (let i = 0; i <= 7; i++) F.box(TI, -L / 2 + .1 + (L - .2) * i / 7, y0, .17, y1 - y0, .02, .07); F.box(TI, 0, 4, L - 1.4, .75, .02, .05); for (let i = 1; i < 6; i++) if (dir === 'n' || i !== 3) F.window(-L / 2 + L * (i + .5) / 7, 4.95, 1.05, 1.95, { ...W, rows: 2 }); for (const s of [-1, 1]) F.beam(TI, [s * (L / 2 - .15), 4], [s * (L / 2 - 1.5), 7.2], .13, .02); }
  k.base.copy(at); k.add(new THREE.CylinderGeometry(1.1, 1.1, 4.6, 8), PL, T(0, 5.9, D / 2 + .2)).add(new THREE.CylinderGeometry(1.45, 1.55, .25, 8), TI, T(0, 8.3, D / 2 + .2)).add(new THREE.CylinderGeometry(1.35, 1.5, .5, 8), SL, T(0, 8.65, D / 2 + .2)).add(new THREE.CylinderGeometry(.62, 1.35, 1.1, 8), SL, T(0, 9.45, D / 2 + .2)).add(new THREE.CylinderGeometry(.05, .62, 3, 8), SL, T(0, 11.5, D / 2 + .2)).add(new THREE.SphereGeometry(.13, 8, 6), 0x8d9498, T(0, 13.1, D / 2 + .2)).add(new THREE.CylinderGeometry(1.1, .3, .9, 8), TI, T(0, 3.2, D / 2 + .2)); k.base.identity();
}
function signal(k, x, q, turn, on) { // semaphore: disc and arm, seen by trains leaving
  k.base.copy(T(x, 0, q, turn)); k.box(0x55565a, .7, .5, .7, 0, .25, 0).box(0x7c8488, .18, 8, .22, 0, 4.2, 0); k.base.multiply(T(0, 7.9, 0)).multiply(new THREE.Matrix4().makeRotationX(on ? -.78 : 0)); k.box(0xf2f2ee, .06, .22, 1.7, -.14, 0, 1).box(0xc42a22, .07, .1, 1.5, -.14, 0, 1).add(new THREE.CylinderGeometry(.27, .27, .06, 14).rotateZ(Math.PI / 2), 0xc42a22, T(-.14, 0, 1.95)); k.base.copy(T(x, 0, q, turn)); k.box(0x33373a, .3, .5, .3, .1, 7.4, .3); k.base.identity();
}
// Turntable: pit with a ring wall and circular rail; next to it the small brick shed of the 1990 photo
function turntable() {
  const k = kit(), [x, q] = TABLE, R = 11.9; k.base.copy(T(x, 0, q, .15)); k.add(new THREE.CylinderGeometry(R, R, .06, 48), 0x8f897f, T(0, .16, 0)).add(new THREE.TorusGeometry(R, .28, 6, 56).rotateX(Math.PI / 2), 0x6e675f, T(0, .3, 0)).add(new THREE.TorusGeometry(R - 1, .08, 4, 56).rotateX(Math.PI / 2), 0x5a3d30, T(0, .24, 0));
  k.base.copy(T(34, 0, 45, .1)); k.box(0x8f4f3b, 6, 3.4, 5, 0, 1.7, 0).box(0x8f4f3b, 2.6, 2.6, 4, -4.2, 1.3, 0).box(0x8b9296, .06, 2, .9, -5.5, 1, .9).box(0x8b9296, .06, 2, .9, -5.5, 1, -.9).box(0xa35d44, .7, 1.4, .7, 1, 5.4, 0); gable(k, 0x3f4247, 0x33363a, -3, 3, -2.5, 2.5, 3.4, 4.9, 'u', .5); gable(k, 0x3f4247, 0x33363a, -5.5, -3, -2, 2, 2.6, 3.6, 'u', .4); k.base.identity(); return k;
}
// The bridge is moved by train.js. one, two: its turn when it points at track 1 or 2
export function bridge() {
  const k = kit();
  k.box(0x54504c, 22.9, .22, 4.3, 0, .33, 0).box(0x463f3a, 23, .1, 1.9, 0, .46, 0); for (const s of [-1, 1]) { k.box(0x7a5445, 23, .14, .1, 0, .54, s * .72).box(0x2f3335, 23, .06, .06, 0, 1.5, s * 2.1).box(0x2f3335, 23, .05, .05, 0, 1, s * 2.1); for (let i = 0; i <= 8; i++) k.box(0x2f3335, .07, 1.1, .07, -11.4 + i * 2.85, 1, s * 2.1); } k.box(0x3a3d3f, 2, 2.5, 1.7, 9.4, 1.7, 3).box(0x9fb0b8, 2.04, .9, 1.74, 9.4, 2.2, 3).box(0x6a6d6e, 2.6, .12, 2.2, 9.4, 3, 3);
  const m = new THREE.Mesh(k.done(), paint({ roughness: .85, side: THREE.DoubleSide })), to = i => Math.atan2(TABLE[1] - RAILS[i][0][1], RAILS[i][0][0] - TABLE[0]); m.castShadow = m.receiveShadow = true; m.position.set(TABLE[0], 0, TABLE[1]); m.userData = { one: to(3), two: to(0) }; m.rotation.y = m.userData.one; return m;
}
function ballast() { return sheet([[24, 62], [70, 46.5], [150, 36.5], [240, 26], [327, 16], [383, 14], [383, 22], [330, 35.5], [262, 45], [150, 57], [60, 67.5], [24, 70]], new THREE.MeshStandardMaterial({ color: 0x8b847b, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), .13, 4); }

// Mapped outlines that this file replaces: the roof on platform 1 and signal box 2
export const replaced = P => [[197, 55], [352.3, 35.5]].some(([x, q]) => Math.hypot(P.reduce((s, p) => s + p[0], 0) / P.length - x, P.reduce((s, p) => s + p[1], 0) / P.length - q) < 4);
// Tracks in RAILS that are still there: the rest are sidings that no longer show on the aerial photos of 2014 and 2026
export const STILL = [0, 3, 4, 7, 12, 14];

// Today's young wood on the old sidings between the station and the works, and trees along the street, as on the aerial photo of 2026; single trees are placed by chance
function wood() {
  const l = [], n = rng(1862), add = (count, x0, x1, z0, z1, h, free = () => true) => { for (let i = 0; i < count; i++) { const x = x0 + n() * (x1 - x0), a = [z0, z1].map(f => f(x)), z = a[0] + n() * (a[1] - a[0]), v = n(); if (free(x, z)) l.push([x, z, h + n() * h * .7, v < .5 ? 'birch' : v < .75 ? 'oak' : 'beech']); } };
  add(55, 24, 140, x => 10 - (x - 24) * .02, x => 47 - (x - 24) * .16, 6); add(60, 150, 310, x => 14 - (x - 150) * .09, x => 28 - (x - 150) * .1, 5); add(24, 20, 128, x => 78, x => 88, 7);
  l.push([232, 72, 13, 'oak'], [244, 71, 12, 'oak']); return forest(l, ground);
}

// The whole station as the building "hbf" of data.js. userData.year(y) shows it as in that year; parts are built when first needed.
export function station(b) {
  const g = new THREE.Group(), shell = new THREE.Group(), none = () => new THREE.Group(), made = {}; frame(g, b); g.updateMatrix(); g.add(shell);
  const area = new THREE.Group(); area.applyMatrix4(g.matrix.clone().invert()); shell.add(area); const bed = level(ballast); area.add(bed); settle(bed, false); // the area keeps the coordinates of the model
  const part = (key, on, make) => { if (on && !made[key]) { made[key] = level(make); (key[0] === 'h' ? shell : area).add(made[key]); if (key[0] !== 'h') settle(made[key], false); made[key].traverse(o => { o.userData.id = b.id; }); } if (made[key]) made[key].visible = on; }, solid = (k, glass) => { const o = new THREE.Group(), m = new THREE.Mesh(k.done(), paint({ roughness: .85, side: THREE.DoubleSide })); m.castShadow = m.receiveShadow = true; o.add(m); if (glass) o.add(new THREE.Mesh(mergeGeometries(glass.map(q => q.index ? q.toNonIndexed() : q)), M.glass)); return o; };
  const year = y => { const now = y >= 2013;
    part('hNow', now, () => house(true, 2026)); part('hOld', !now && y >= 1897, () => house(false, 1990)); part('hFirst', y < 1897, () => house(false, 1862));
    part('now', now, () => solid(platforms(true))); part('old', !now && y >= 1897, () => solid(platforms(false))); part('first', y < 1897, () => solid(platforms(false, true)));
    part('box', y >= 1897, () => { const k = kit(), glass = []; box2(k, glass); signal(k, 341, 28.6, -.1, true); signal(k, 341, 24.2, -.1); signal(k, 341, 20.4, -.1); return solid(k, glass); }); part('wood', now, wood); part('table', y < 2003, () => solid(turntable())); };
  g.userData = { b, area, shell, cut: none(), back: none(), stacks: none(), year }; year(2026); return g;
}
