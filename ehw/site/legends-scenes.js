// The six legends as short films at their real places. Each scene is drawn from its time alone (act(t) sets everything), so it can be paused,
// moved to any moment and shown as single pictures. The figures are in legends-cast.js, the texts and the player in legends.js.
// The places are real, everything that happens there is told, not documented.
import * as THREE from './vendor/three.js';
import { ground } from './terrain.js';
import { riverAt } from './river.js';
import { person, cloth, pin, horse, stag, hound, raven, glow, points, crown, broom, spear, cross, herb, basket, rooster, block, castle, V, TAU, soft, clamp } from './legends-cast.js';

const { sin, cos, PI, max, min, abs, hypot, floor, atan2 } = Math, mix = (a, b, k) => a + (b - a) * k, UP = V(0, 1, 0);
const rng = s => () => (s = s * 16807 % 2147483647) / 2147483647, on = (x, z, h = 0) => V(x, ground(x, z) + h, z);
const face = (g, h, pitch = 0, roll = 0) => { g.rotation.order = 'YZX'; g.rotation.set(roll, -h, pitch); }; // h: heading, from x towards z
const set = (a, p, h) => { a.g.position.copy(p); face(a.g, h); return a; };
const bump = (a, b, c, d, t) => soft(a, b, t) * (1 - soft(c, d, t));

/* ---------- light ---------- */
const sky = (low, high, sc, sk, hc, hk, haze, stars = 0) => ({ low: new THREE.Color(low), high: new THREE.Color(high), sun: [new THREE.Color(sc), sk], hemi: [new THREE.Color(hc), hk], haze, stars });
export const SKY = {
  day: sky(0xcfe0e6, 0x86b7d6, 0xfff0d8, 3, 0xffffff, 1.5, 4.2e-5), gold: sky(0xf0cfa0, 0x7f9fc4, 0xffc98a, 3, 0xf2e2d8, 1.15, 9e-5), dusk: sky(0xc98a78, 0x35436e, 0xff9d6b, 1.7, 0xb9a5c8, .95, 9e-5, .25),
  night: sky(0x33456e, 0x0a1026, 0xa9c0ff, 1.15, 0x7d96d8, .8, 8e-5, 1), storm: sky(0x262f45, 0x080b16, 0x9fb4e8, .75, 0x6d82b8, .6, 1.6e-4, .3), dawn: sky(0xf6b98c, 0x4d6ba6, 0xffb87a, 2.3, 0xd8c4cf, 1.05, 9e-5, .1), mist: sky(0xe6e2d6, 0x9db9cc, 0xffe2b0, 2.5, 0xf2ece4, 1.2, 3.2e-4)
};
/* ---------- camera ---------- */
// shots: [from, f(u, t) => [camera, target], seconds of blending from the shot before]; u runs from 0 to 1 within a shot
const film = (D, shots) => t => { let i = shots.length - 1; while (i && shots[i][0] > t) i--; const at = j => { const a = shots[j][0], b = shots[j + 1]?.[0] ?? D; return shots[j][1](clamp((t - a) / (b - a)), t); }; const r = at(i), w = shots[i][2]; if (w && i && t < shots[i][0] + w) { const k = soft(0, 1, (t - shots[i][0]) / w), q = at(i - 1); return [q[0].lerp(r[0], k), q[1].lerp(r[1], k)]; } return r; };
const from = (p, u, n) => (a, b, h) => V(p.x + u.x * a + n.x * b, p.y + h, p.z + u.z * a + n.z * b); // a metres forwards, b to the right, h up

/* ---------- 1: the leap ---------- */
const A = [-925, 1069], B = [-1155, 657], SPAN = hypot(B[0] - A[0], B[1] - A[1]), U = V((B[0] - A[0]) / SPAN, 0, (B[1] - A[1]) / SPAN), N = V(-U.z, 0, U.x), HEAD = atan2(U.z, U.x);
const way = s => [A[0] + U.x * s, A[1] + U.z * s];
let sr = 0; const ford = () => { if (!sr) for (let s = 100, low = 1e9; s < SPAN; s += 2) { const y = ground(...way(s)); if (y < low) { low = y; sr = s; } } return sr; }; // metres along the way of the leap to the river
async function leap(g) {
  const W = (await horse('white'))(1), K = (await horse('black'))(2.3), she = await person('princess'), he = await person('giant'); W.carry(she); K.carry(he);
  const veil = pin(she, 'head', cloth(.42, 1.25, 0xf7f3ea, { see: .82 }), -.09, 1.7, 0), cape = pin(he, 'chest', cloth(.75, 1.25, 0x5e1f1a), -.13, 1.4, 0), worn = pin(she, 'head', crown(), -.012, 1.745, 0), lost = crown(), shine = glow(0xffc23a, 6), club = new THREE.Mesh(new THREE.CylinderGeometry(.09, .035, 1.1, 10), new THREE.MeshStandardMaterial({ color: 0x5a4028, roughness: 1 })); club.castShadow = true; pin(he, 'faR', club, .35, .97, .185 * 1.32 + .4); club.rotation.z = -1.3; lost.scale.setScalar(2.2); lost.add(shine);
  const slab = block(4, 3.4, 1.3, 2.8), print = new THREE.Group(), mark = (geo, color, k) => new THREE.Mesh(geo.rotateX(-PI / 2).scale(1.12, 1, 1), new THREE.MeshStandardMaterial({ color, roughness: 1, polygonOffset: true, polygonOffsetFactor: -k, polygonOffsetUnits: -k })), rim = mark(new THREE.RingGeometry(.15, .27, 40, 1, PI * 1.2, TAU * .8), 0x241f18, 2), bed = mark(new THREE.CircleGeometry(.16, 32), 0x6d5f4a, 1), hot = glow(0xffa040, .9, .8); hot.position.y = .15; print.add(rim, bed, hot);
  const dust = points('burst', 70, { r: .6, size: 1.3, hot: 0xb9a88a, cool: 0x8b7d68, up: 2.2, out: 2.6, fall: 2, life: 1.7, solid: true }), spark = points('burst', 110, { r: .2, size: .16, hot: 0xfff0b0, cool: 0xff7a1a, up: 6, out: 4.5, life: 1.3 }), dust2 = points('burst', 90, { r: 1.5, size: 2.6, hot: 0xb9a88a, cool: 0x8b7d68, up: 3, out: 4, fall: 2, life: 2, solid: true }), splash = points('burst', 260, { r: 5, size: 3.4, hot: 0xeaf4f6, cool: 0xbfd6dc, up: 26, out: 7, life: 3.6, solid: true });
  g.add(W.g, K.g, lost, slab, print, dust, spark, dust2, splash);
  const yA = ground(...A), yB = ground(...B), E = t => clamp((t - 19) / 8), hoof = on(...way(SPAN + 2.1)), SR = ford(), river = on(...way(SR)); // where the way of the leap crosses the river
  const she_s = t => t < 9 ? -215 + 13 * t : t < 15 ? -98 + 95.5 * (1 - (1 - (t - 9) / 6) ** 1.6) : t < 19 ? -2.5 : t < 27 ? mix(-2.5, SPAN, E(t)) : SPAN + 10 * (1 - (1 - clamp((t - 27) / 3)) ** 2), her = t => { const s = she_s(t), [x, z] = way(s), e = E(t); return V(x, e > 0 && e < 1 ? mix(yA, yB, e) + 46 * 4 * e * (1 - e) : ground(x, z), z); };
  const he_s = t => t < 9 ? -285 + 14 * t : t < 19 ? mix(-159, -42, (t - 9) / 10) : t < 27 ? mix(-42, -7, soft(19, 25, t)) : -7, fall = t => clamp((t - 37) / 7), him = t => { const k = fall(t), s = he_s(t) + (SR + 7) * k, [x, z] = way(s); return k ? V(x, k < 1 ? yA + 120 * k + (river.y - 1 - yA - 120) * k * k : -500, z) : on(x, z); };
  const last = her(23.2).add(V(0, 3, 0));
  slab.position.copy(hoof).y -= .38; slab.updateMatrixWorld(true); print.position.copy(hoof); { const h = new THREE.Raycaster(hoof.clone().add(V(0, 9, 0)), V(0, -1, 0)).intersectObject(slab)[0]; if (h) print.position.y = h.point.y + .02; } print.rotation.y = -HEAD;
  return {
    act(t) {
      const p = her(t), e = E(t), v = (her(t + .05).y - her(t - .05).y) / .1 / (SPAN / 8); W.g.position.copy(p); W.g.scale.setScalar(1);
      const run = t < 15 ? 1 - soft(12.5, 15, t) * .85 : t > 27 ? 1 - soft(28, 30, t) : 0, gait = t < 27 ? (she_s(t) + 215) / 6.2 : (she_s(t) - SPAN) / 6;
      if (t >= 19 && t < 27) { W.leap(e); face(W.g, HEAD, atan2(v, 1) * .8); } else if (t >= 16.6 && t < 19) { W.rear(bump(16.6, 17.7, 18.2, 19, t)); face(W.g, HEAD); } else { W.gallop(gait, run); face(W.g, HEAD - .5 * soft(29, 31.5, t)); W.J.neck.rotation.z += .15 * (1 - run); }
      const fast = t < 27 ? max(run, e > 0 ? 1 : 0) : run; she.ride(gait, fast); if (t >= 19 && t < 27) she.lean(.5 - .5 * e).hair(-1.1); if (t > 31) she.look(.6 * soft(31, 33, t), .2).arm('L', mix(.75, 2.1, bump(33, 34, 45, 46, t)), .1, .5); veil.userData.blow(t, .12 + .85 * fast);
      worn.visible = t < 23.2; const c = clamp((t - 23.2) / 4.6); lost.visible = c > 0 && c < 1; if (lost.visible) { lost.position.set(last.x + U.x * 26 * c, mix(last.y, 22, c * c), last.z + U.z * 26 * c); lost.rotation.set(t * 3, t * 2, t); shine.scale.setScalar(2 + 5 * c); }
      const q = him(t), k = fall(t); K.g.position.copy(q); K.g.visible = k < 1; const steps = (he_s(t) + 285) / 14, halt = t < 19 ? 1 : 1 - soft(22, 25.5, t); if (k > 0) { K.leap(min(.6, k * 1.6)); face(K.g, HEAD, .2 - 2.6 * k * k, .5 * k); he.ride(0, 0).arm('R', 2.4, .5, .3).arm('L', 2 + sin(t * 9) * .5, .6, .2); } else { if (t > 34.5) K.rear(bump(34.5, 35.6, 36, 37, t)); else K.gallop(steps, halt); face(K.g, HEAD); he.ride(steps, halt).arm('R', 2.2 + .35 * sin(t * 3), .35, .5); } cape.userData.blow(t, .15 + .7 * max(halt, k > 0 ? 1 : 0));
      dust.position.copy(on(...way(-3))); dust.userData.at(t - 19); dust2.position.copy(on(...way(-8))); dust2.userData.at(t - 37); spark.position.copy(hoof); spark.userData.at(t - 27); splash.position.copy(river); splash.userData.at(t - 43.7);
      print.visible = slab.visible = true; rim.visible = bed.visible = t > 27; hot.visible = t > 27; hot.material.opacity = .9 * (1 - soft(28, 33, t));
    },
    focus: t => t < 27 ? [her(t), 26] : t > 35 && t < 45 ? [him(min(t, 43.4)), 40] : [on(...B), 34],
    film: film(50, [
      [0, (u, t) => { const f = from(her(t), U, N); return [f(10 - 2 * u, 6.5, 2.4), f(-3, 0, 1.5)]; }],
      [5, (u, t) => { const f = from(him(t), U, N); return [f(15 + 4 * u, -9, 2.6), f(1, 0, 3.6)]; }],
      [9, (u, t) => { const f = from(her(t), U, N); return [f(-9.5, 3.5, 3.8), f(12, -1, .6 - 1.6 * u)]; }],
      [15.4, (u, t) => { const f = from(on(...way(-2.5)), U, N); return [f(-3.5 - u, -9.5, 2.1), f(1.5, 0, 1.7)]; }],
      [19, (u, t) => { const f = from(her(t), U, N); return [f(mix(-2, 13, u), mix(-9, -15, u), mix(1.6, -2.4, u) + 3.5 * sin(u * PI)), f(1, 0, 1.2)]; }, .8],
      [26.8, (u, t) => { const f = from(on(...B), U, N); return [f(20, -11, 3.8), her(t).add(V(0, 1.2, 0)).lerp(f(3, 0, .6), .35)]; }],
      [31.5, u => { const f = from(hoof, U, N); return [f(-1.3 + .4 * u, -1.6, 2.1), f(0, 0, 0)]; }],
      [35, (u, t) => { const f = from(on(...way(-7)), U, N); return [f(13 + 3 * u, -11, 2.5), f(0, 0, 3.4)]; }],
      [37, (u, t) => { const q = him(min(t, 43.4)), k = clamp((t - 37) / 6.4), f = from(q, U, N); return [f(12 - 4 * k, -19 - 8 * k, 3 + 20 * k), f(0, 0, 2 * (1 - k))]; }, .8],
      [42.4, (u, t) => { const f = from(river, U, N); return [f(5, -36 - 6 * u, 27 + 3 * u), f(0, 0, 5).lerp(him(min(t, 43.95)), .55 * (1 - soft(43.6, 44.6, t)))]; }, 1.2],
      [45, u => { const f = from(on(...B), U, N); return [f(21 + 22 * u, -8 - 18 * u, 3 + 15 * u), f(9 - 20 * u, 0, 1.2)]; }]
    ]), mood: t => [SKY.gold, SKY.day, .35]
  };
}

/* ---------- 2: the crown in the Bodekessel ---------- */
const bode = (s, off = 0, h = 0) => { const p = riverAt(s), a = riverAt(s - 3), b = riverAt(s + 3), l = hypot(b.x - a.x, b.z - a.z) || 1; return V(p.x - (b.z - a.z) / l * off, p.y + h, p.z + (b.x - a.x) / l * off); };
async function kessel(g) {
  const H = await hound('one'), man = await person('knight'), gold = crown(), halo = glow(0xffb52a, 5), deep = glow(0xffa21a, 5, .8), charm = cross(), cape = pin(man, 'chest', cloth(.6, .95, 0x8c2a24), -.13, 1.4, 0);
  const P = bode(3335), left = bode(3330.5, -3.1), right = bode(3339, 2.9), r1 = block(2, 2.8, 2.2, 2.4), r2 = block(7, 2.6, 2.2, 2.6), up = 3.1, foam = points('burst', 200, { r: .8, size: .5, hot: 0xe8f1f4, cool: 0xa9c0cc, up: 8, out: 2.6, life: 1.7, solid: true }), foam2 = points('burst', 260, { r: 1.2, size: .6, hot: 0xe8f1f4, cool: 0xa9c0cc, up: 10, out: 3.2, life: 2.2, solid: true }), rings = Array.from({ length: 4 }, () => { const o = new THREE.Mesh(new THREE.RingGeometry(.9, 1, 48).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: 0xffd890, transparent: true, depthWrite: false })); o.renderOrder = 3; return o; }), boil = points('fire', 90, { r: 1.5, h: .55, size: .4, hot: 0xeef4f5, cool: 0xb8c9d0, speed: 1.6, solid: true });
  r1.position.copy(left); r2.position.copy(right); const topL = left.clone().setY(left.y + 1.02), topR = right.clone().setY(right.y + 1.02); gold.scale.setScalar(1.7); charm.scale.setScalar(2.2);
  const S = [r1, r2, H.g, man.g, gold, halo, deep, charm, foam, foam2, boil, ...rings]; g.add(...S); g.traverse(o => { if (o.isMesh && o.material.transparent) o.renderOrder = max(o.renderOrder, 3); });
  const hL = atan2(P.z - topL.z, P.x - topL.x), hR = atan2(P.z - topR.z, P.x - topR.x), step = bode(3345, 4.4, 1.4);
  return {
    act(t, lamp) {
      // the hound climbs on its rock, howls, watches, leaps
      const climb = soft(8, 10.5, t), jump = clamp((t - 33.4) / .9), howl = bump(11, 12, 15, 16, t) * (.92 + .08 * sin(t * 9)), p = P.clone().setY(P.y - 1.4).lerp(topL, climb); if (climb < 1) p.y += .9 * sin(climb * PI); if (jump) { p.copy(topL).lerp(P.clone().setY(P.y - 1.6), jump); p.y += 1.7 * sin(min(1, jump * 1.1) * PI) * (1 - jump * .4); } H.g.position.copy(p); H.g.scale.setScalar(1.45); face(H.g, hL + (1 - climb) * 1.2, jump ? .5 - 1.4 * jump : (1 - climb) * .5); H.g.visible = t > 8 && jump < 1; H.legs(t * 1.4, climb < 1 || jump ? 1 : 0); H.pose({ down: -.95 * howl + .25 * soft(17, 18, t), tilt: -.35 * howl, turn: t > 17 && t < 33 ? .35 * sin(t * .8) : 0 }); H.tail(.3 * sin(t * 2), .2);
      // the knight comes, prays, jumps
      const come = soft(17, 20, t), dive = clamp((t - 26) / 1.15), q = step.clone().lerp(topR, come); if (dive) { q.copy(topR).lerp(P.clone().setY(P.y - 1.9), dive); q.y += 1.9 * sin(dive * PI) * (1 - dive * .3); } man.g.visible = t > 17 && dive < 1; man.g.position.copy(q); face(man.g, hR, -2.3 * soft(.1, .9, dive)); const kneel = bump(20.6, 21.4, 24, 24.8, t); man.walk(t * 1.5, 1 - soft(19.6, 20.2, t)); man.drop(-.42 * kneel); if (kneel > .01) man.leg('R', 1.45 * kneel, 1.6 * kneel).leg('L', -.1 * kneel, 1.5 * kneel).arm('R', mix(.1, 1.3, kneel), .02, 1.2 * kneel, .4).arm('L', mix(.1, 1.3, kneel), .02, 1.2 * kneel, .4).look(0, .4 * kneel); if (dive) man.arm('R', 2.9, .05, .05).arm('L', 2.9, .05, .05).leg('R', 0, .1).leg('L', -.15, .1); if (t < 20.2) man.look(.2 * sin(t)); cape.userData.blow(t, .15 + .8 * dive);
      // the crown: a gleam below, then held up out of the water, then gone
      const rise = bump(29, 31.2, 33.9, 34.4, t), glim = .55 + .25 * sin(t * 2.2) + .12 * sin(t * 5.1); gold.visible = rise > .02; gold.position.copy(P).setY(P.y - 1 + (up - .7) * rise); gold.rotation.y = t * .5; halo.position.copy(gold.position); halo.material.opacity = .85 * rise; halo.visible = rise > .02; halo.scale.setScalar(3.4 + sin(t * 4) * .3); deep.position.copy(P).setY(P.y + .08); deep.scale.set(4.6 + sin(t * 1.7), 2.2, 1); deep.material.opacity = (t < 34.4 ? glim : .16 * soft(38, 41, t) * (1 + sin(t * 2))) * (1 - .5 * rise); 
      // his arm holds it: the knight stands in the water up to his chest
      if (rise > .02 && t < 34.5) { man.g.visible = true; man.g.position.copy(P).setY(P.y - 2.35 + 1.45 * rise); face(man.g, atan2(topR.z - P.z, topR.x - P.x) - .9); man.drop(0).lean(0).look(0, -.5).arm('R', 2.95, .12, .05).arm('L', .9, .7, .3); const h = V(); man.J.faR.updateWorldMatrix(true, false); h.set(.02, -.19, .24).applyMatrix4(man.J.faR.matrixWorld); gold.position.set(h.x, h.y + .09, h.z); halo.position.copy(gold.position); }
      foam.position.copy(P); foam.userData.at(t - 27.1); foam2.position.copy(P); foam2.userData.at(t - 34.2); boil.position.copy(P); boil.userData.at(t, bump(28, 29.5, 36, 38.5, t) * .9 + .001); rings.forEach((r, i) => { const s = (t * .4 + i / 4) % 1; r.position.copy(P).setY(P.y + .04); r.scale.setScalar(.4 + 2.2 * s); r.material.opacity = .35 * (1 - s) * (t < 34 ? 1 : .3); });
      const f = clamp((t - 37) / 9), c = bode(mix(3337, 3345.5, f), .5 * sin(t * .8), .05 + .03 * sin(t * 3)); charm.visible = t > 37; charm.position.copy(c); charm.rotation.set(.12 * sin(t * 2), t * .12, PI / 2 + .15 * sin(t * 1.3));
      lamp.position.copy(P).setY(P.y + 1 + 1.6 * rise); lamp.color.set(0xffb040); lamp.intensity = (t < 34.4 ? 14 * glim : 2) + 26 * rise + 34 * bump(17, 19.5, 26, 27.5, t); lamp.distance = 34;
    },
    focus: () => [P, 16],
    film: film(46, [
      [0, u => [bode(mix(3352, 3345, u), .4, mix(3, 2.1, u)), bode(3334, 0, .5)]],
      [8, u => [bode(3341.5, 1.5, 1.5 + .3 * u), topL.clone().add(V(0, .75, 0))], 2],
      [16.5, u => [bode(3331.5, -.4, 2.5 - .4 * u), topR.clone().add(V(0, 1, 0))], 1.6],
      [25.4, u => [bode(3347.5 - u, .2, 2.5), bode(3336, .4, 1.1)]],
      [28.8, u => [bode(3342.8 - 1.4 * u, -.6, 1.7), P.clone().add(V(0, 1.35, 0))], 1.6],
      [33.2, u => [bode(3347 + u, .3, 2.7), P.clone().add(V(0, .9, 0))]],
      [36.8, u => [bode(mix(3345, 3349.2, u), .9, 1.5), bode(mix(3338, 3345.2, u), .2, .1)], 2]
    ]), mood: t => [SKY.night, SKY.storm, bump(32.6, 34, 40, 45, t)]
  };
}

/* ---------- 3: Walpurgis night ---------- */
const F = [-887, 1133];
async function walpurgis(g) {
  const O = on(...F), names = ['witch0', 'witch1', 'witch2', 'witch3'], flyers = await Promise.all([0, 1, 2, 3, 4, 5, 6, 7].map(async i => { const p = await person(names[i % 4] + '+'), b = broom(), c = pin(p, 'chest', cloth(.55, 1, [0x241a2c, 0x1c2a20, 0x3a1510, 0x33240f][i % 4]), -.13, 1.4, 0), o = new THREE.Group(); b.position.set(.1, .8, 0); o.add(p.g, b); g.add(o); return { p, b, c, o, i }; })), ring = [], guards = []; for (let i = 0; i < 7; i++) { const p = await person(names[(i * 3 + 1) % 4]); g.add(p.g); ring.push(p); } for (let i = 0; i < 4; i++) { const p = await person('frank'), s = spear(); pin(p, 'faR', s, 0, 1.0, .185 * 1.08 + .4); s.rotation.order = 'ZXY'; g.add(p.g); guards.push({ p, s }); }
  const wood = new THREE.Group(); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, o = new THREE.Mesh(new THREE.CylinderGeometry(.075, .1, 2, 7), new THREE.MeshStandardMaterial({ color: 0x3a2a1c, roughness: 1 })); o.position.set(cos(a) * .42, .72, sin(a) * .42); o.rotation.set(sin(a) * -.5, 0, cos(a) * .5); o.castShadow = true; wood.add(o); } wood.position.copy(O);
  const flame = points('fire', 260, { r: .75, h: 3.6, size: 1.15, speed: .75 }), ember = points('fire', 90, { r: .7, h: 11, size: .13, speed: .24, hot: 0xffc060, cool: 0xff5a10 }), gl = glow(0xff7a22, 11, .5), puffs = points('burst', 240, { r: 3.4, size: .8, hot: 0xe6c0ff, cool: 0x7a4a9a, up: 3.4, out: .4, fall: 1.5, life: 1.8 }); [flame, ember].forEach(o => o.position.copy(O)); gl.position.copy(O).y += 1.6; puffs.position.copy(O); g.add(wood, flame, ember, gl, puffs);
  const f = from(O, U, N), turn = t => .42 * (t - 27), place = (i, t, r = 3.5) => { const a = i / 7 * TAU + turn(t); return on(O.x + cos(a) * r, O.z + sin(a) * r); };
  const orbit = (i, t) => { const a = i * .785 + t * (.62 + .05 * (i % 3)), r = 13 + 2.4 * (i % 4); return V(O.x + cos(a) * r, O.y + 6.2 + (i % 3) * 1.7 + 1.1 * sin(t * 1.1 + i * 2), O.z + sin(a) * r); };
  const path = (i, t) => { const t0 = 9.3 + i * .42, a = f(150 + 12 * (i % 3), i * 15 - 52, -46), k = soft(t0, t0 + 5.4, t), o = a.lerp(orbit(i, t), k); o.y += 16 * sin(k * PI); if (i < 6) { const e = soft(24.2 + i * .25, 27 + i * .12, t); o.lerp(place(i, t).add(V(0, .3, 0)), e); } return o; };
  return {
    act(t, lamp) {
      flyers.forEach(({ p, c, o, i }) => { const a = path(i, t), b = path(i, t + .08), d = path(i, t + .3), h = atan2(b.z - a.z, b.x - a.x), h2 = atan2(d.z - b.z, d.x - b.x), l = hypot(b.x - a.x, b.z - a.z); o.visible = t > 9.2 && (i > 5 || t < 27.2); o.position.copy(a); face(o, h, atan2(b.y - a.y, l) * .8, clamp(atan2(sin(h2 - h), cos(h2 - h)) * 1.6, -.8, .8)); p.g.position.set(0, -.1, 0); p.ride(t * .6 + i, .5); p.leg('R', .75, 1.5, .28).leg('L', .75, 1.5, .28).arm('R', .85, -.12, .3).arm('L', i % 3 ? .85 : 2.3 + .3 * sin(t * 4 + i), i % 3 ? -.12 : .4, .3).look(.4 * sin(t + i * 2), 0); c.userData.blow(t + i, .85); });
      ring.forEach((p, i) => { const q = place(i, t), a = atan2(O.z - q.z, O.x - q.x), hop = abs(sin(t * 3.4 + i * .1)); p.g.visible = t > 26.9; const k = soft(26.9, 27.6, t); p.g.scale.setScalar(max(.01, k)); q.y += .2 * hop; set(p, q, a + .25 * sin(t * 1.7)); p.walk(t * 1.1 + i * .5, .8); p.arm('R', .35 + .3 * hop, 1.25, .1).arm('L', .35 + .3 * hop, 1.25, .1).lean(.1 * sin(t * 3.4), .1 * sin(t * 1.7 + i)).look(.3 * sin(t * 2 + i), -.15).hair(-.2 - .4 * hop); });
      guards.forEach(({ p, s }, i) => { const a = i / 4 * TAU + .5, q0 = on(O.x + cos(a) * 2.5, O.z + sin(a) * 2.5), run = max(0, t - 17.4 - i * .25), gone = 5.6 * run, h0 = a + PI, h1 = atan2(-U.z, -U.x) + (i - 1.5) * .22, k = soft(0, .7, run), q = on(q0.x + cos(h1) * gone, q0.z + sin(h1) * gone); p.g.visible = t < 27; const scare = bump(13, 14, 17, 17.6, t); set(p, q, k ? h0 + atan2(sin(h1 - h0), cos(h1 - h0)) * k : h0); if (run > 0) p.walk(run * 2.1, 1.35).lean(.25).look(.9 * sin(t * 2 + i), 0).arm('L', 1.8 + .5 * sin(t * 9), .5, .6); else p.walk(0, 0).lean(.05 * sin(t + i), 0).look(.5 * sin(t * .5 + i * 2) * (1 - scare) + scare * .5 * sin(t * 6 + i), -.55 * scare).arm('L', .2 + 1.3 * scare, .15 + .4 * scare, .5 + .4 * scare); p.arm('R', run > 0 ? .4 + .4 * sin(t * 12) : .55, .25, .75); s.rotation.set(-PI / 4, 0, run > 0 ? -.9 : -1.3); });
      const big = mix(.3, 1, soft(17.5, 20, t)) * (.93 + .07 * sin(t * 13) * sin(t * 7.7)); flame.userData.at(t, big); ember.userData.at(t, soft(17.5, 20, t)); gl.material.opacity = .55 * big; gl.scale.setScalar(4 + 9 * big); puffs.userData.at(t - 26.9); lamp.position.copy(O).y += 2.2 + .2 * sin(t * 11); lamp.color.set(0xff8a3a); lamp.intensity = 215 * big * big + 45; lamp.distance = 60;
    },
    focus: () => [O, 26],
    film: film(50, [
      [0, u => [f(-13 + 3 * u, 5.5 - 2 * u, 2.5), f(3, 0, 1.7)]],
      [9, (u, t) => [f(-11, 3, 2.6 + u), path(3, t).lerp(f(14, 0, 4), .55)], 2],
      [15.6, u => [f(-17 - 3 * u, -7, 3.2), f(0, 0, 3 + .8 * u)], 1.6],
      [21.5, u => [f(-17 + 2 * u, 10 - 6 * u, 3.6 - .8 * u), f(0, 0, 4.6 - 1.6 * u)], 1.6],
      [27, u => { const a = -2.5 + 1.7 * u, r = 10.5 - 1.6 * u; return [V(O.x + cos(a + HEAD) * -r * -1, O.y + 2.5 + .8 * u, O.z + sin(a + HEAD) * r), f(0, 0, 1.6)]; }, 1.8],
      [38, u => [f(-20 - 18 * u, 12 + 6 * u, 7 + 13 * u), f(4 + 20 * u, 0, 3)], 2.5]
    ]), mood: t => t < 14 ? [SKY.dusk, SKY.night, soft(5, 14, t)] : [SKY.night, SKY.night, 0]
  };
}

/* ---------- 4: the devil's wall ---------- */
const G0 = V(3932, 0, 672), G1 = V(3943, 0, 697), GL = G0.distanceTo(G1), GU = G1.clone().sub(G0).normalize(), GM = V(GU.z, 0, -GU.x); // along the gap in the real rocks, and out of it towards the north-east
async function wall(g) {
  const D = await person('devil'), she = await person('farmer'), cock = rooster(), box = basket(cock), rn = rng(41), at = (a, m, h = 0) => on(G0.x + GU.x * a + GM.x * m, G0.z + GU.z * a + GM.z * m, h), base = ground(...[0, 2].map(k => mix(G0.getComponent(k), G1.getComponent(k), .5))) - 1.2, COLS = 5, ROWS = 6, cw = GL / COLS, rh = 3.3, list = [];
  const start = at(GL / 2, 15), SIZE = 3.1, hand = V(0, SIZE * 2.15, 0).add(start).addScaledVector(GM, -1);
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { const i = list.length, b = block(i + 11, cw * (.98 + rn() * .14), rh * 1.1, 4 + rn(), 0x82796a), a = clamp((c + .5 + (r % 2 ? .3 : -.12)) / COLS, .08, .92) * GL, p = V(G0.x + GU.x * a, base + r * rh * .97, G0.z + GU.z * a), far = 7 + r * 3.4 + rn() * 7, side = (rn() - .5) * 13, rest = at(clamp(a + side, -9, GL + 9), far), turn = [(rn() - .5) * 3.5, (rn() - .5) * 3, (rn() - .5) * 3.5]; rest.y += .5; g.add(b); list.push({ b, p, rest, turn, go: 8.4 + i * .66, off: 36.6 + (ROWS - r) * .13 + rn() * .25, last: 1 + r * .16, y0: -atan2(GU.z, GU.x) + (rn() - .5) * .12 }); }
  const smoke = points('burst', 220, { r: 1.6, size: 3.2, hot: 0x5a3a34, cool: 0x2a2422, up: 6, out: 2.4, fall: .4, life: 3.2, solid: true }), dust = points('burst', 260, { r: 9, size: 4.4, hot: 0xb7a88e, cool: 0x8f836f, up: 5, out: 1.8, fall: 1.4, life: 4.5, solid: true }), lantern = glow(0xffc060, .8, .9), eyes = glow(0xff5a20, 1.1, .9); pin(D, 'head', eyes, .14, 1.63, 0); smoke.position.copy(start).y += 1; dust.position.copy(at(GL / 2, 9)); g.add(D.g, she.g, smoke, dust); pin(she, 'faR', box, .12, .84, .185 + .42); pin(she, 'faL', lantern, .1, .9, -.6);
  const toWall = atan2(-GM.z, -GM.x), walk = t => { const k = clamp((t - 18) / 10.5); return at(mix(48, 14, k), mix(66, 39, k)); };
  return {
    act(t, lamp) {
      for (const o of list) { const { b, p, rest, turn } = o, k = clamp((t - o.go) / 1.25); b.visible = k > 0; if (t < 36) { b.position.copy(hand).lerp(p, k); b.position.y += 9 * sin(k * PI); b.rotation.set(turn[0] * (1 - k), o.y0 + turn[1] * (1 - k), turn[2] * (1 - k)); b.scale.setScalar(mix(.35, 1, soft(0, .6, k))); } else { const e = clamp((t - o.off) / o.last), s = e * e * .35 + e * .65; b.scale.setScalar(1); b.position.lerpVectors(p, rest, s); b.position.y = mix(p.y, rest.y, e * e) + 1.6 * sin(e * PI); const z = t - o.off - o.last; if (z > 0 && z < .55) b.position.y += .7 * sin(z / .55 * PI); b.rotation.set(turn[0] * s, o.y0 + turn[1] * s, turn[2] * s); } }
      const cyc = ((t - 8.4) / .66 % 1 + 1) % 1, work = t > 8.2 && t < 28.3, kick = bump(35.6, 36.2, 36.7, 37.3, t), rage = bump(31.5, 32.5, 35, 35.6, t), scare = bump(29.4, 30, 31.5, 32.5, t), gone = soft(40.4, 41.3, t); D.g.visible = gone < 1; const step = soft(34.8, 35.6, t), q = at(GL / 2, mix(15, 6.5, step)); set(D, q, toWall + (t < 8 ? 2.4 * (1 - soft(6.4, 8, t)) : 0) + 2.2 * bump(29.6, 30.4, 33.4, 34.6, t)); D.g.scale.setScalar(SIZE * (1 - gone * .8)); D.walk(t * 1.6, step > 0 && step < 1 ? 1 : 0);
      if (t < 8) D.arm('R', 1.4 + .9 * sin(t * 1.3), .5, .5).arm('L', 1.1 + .7 * sin(t * 1.1 + 2), .6, .6).look(.3 * sin(t), -.15).lean(-.05 + .08 * sin(t * 1.3)); else if (work) { const s = cyc < .45 ? cyc / .45 : 1 - (cyc - .45) / .55; D.arm('R', mix(.6, 3, s), .25, mix(1.1, .1, s)).arm('L', mix(.6, 3, s), .25, mix(1.1, .1, s)).lean(mix(.55, -.2, s)).leg('R', .35, .3).leg('L', -.3, .1).look(0, -.2); } else D.arm('R', .4 + 2.4 * rage + scare, .4 + .4 * rage, .8 * rage + .3 * sin(t * 14) * rage).arm('L', .4 + 2.4 * rage + scare, .4 + .4 * rage, .8 * rage - .3 * sin(t * 14) * rage).look(0, .1).lean(-.15 * rage);
      if (kick > 0) D.leg('R', 1.7 * kick, .1).leg('L', -.2 * kick, 0).lean(-.35 * kick).arm('R', -.6, .8, .3).arm('L', .9, .9, .3);
      const w = walk(t), w2 = walk(t + .2), sh = t > 28.3 && t < 30 ? bump(28.3, 28.8, 29.2, 30, t) : 0; she.g.visible = t > 17.5; if (t < 28.5) set(she, w, atan2(w2.z - w.z, w2.x - w.x)); else set(she, w, atan2(-GM.z - .25 * GU.z, -GM.x - .25 * GU.x)); she.walk(t * 1.35, t < 28.5 ? 1 : 0); she.lean(.75 * sh + .05).drop(-.16 * sh).arm('R', .55 + .8 * sh, .22, .9).arm('L', t > 30 ? 1.3 : .9 + .5 * sh, 1, .7).look(0, -.15 * soft(28, 29, t)); box.rotation.order = 'ZXY'; box.rotation.set(-PI / 4, 0, -1.5 - .8 * sh); const crow = max(bump(29.9, 30.3, 31.4, 31.8, t), bump(32.2, 32.5, 33.4, 33.8, t)); cock.userData.crow(crow * (.9 + .1 * sin(t * 30))); lantern.material.opacity = .9 * (1 - soft(33, 38, t));
      smoke.userData.at(t - 40.4); dust.userData.at(t - 37.1, .75); eyes.material.opacity = .8 * (1 - soft(34, 38, t)); lamp.position.copy(t < 17.5 ? q : w).add(t < 17.5 ? V(GM.x * 3.5, 5, GM.z * 3.5) : V(-GM.x * 1.5, 2, -GM.z * 1.5)); lamp.color.set(t < 17.5 ? 0xff5a20 : 0xffc060); lamp.intensity = t < 17.5 ? 190 : 9 * (1 - soft(33, 38, t)); lamp.distance = 45;
    },
    focus: () => [at(GL / 2, 14), 48],
    film: film(50, [
      [0, u => [at(GL / 2 + 13 - 6 * u, 32 - 5 * u, 3.2), at(GL / 2, 9, 5.6)]],
      [8, u => [at(-13 - 5 * u, 34 + 5 * u, 7 + 3 * u), at(GL / 2, 4, 8)], 2.5],
      [18, (u, t) => { const w = walk(t), h = walk(t + .3).sub(w).normalize(), s = V(-h.z, 0, h.x); return [w.clone().addScaledVector(h, -6.5).addScaledVector(s, 3).add(V(0, 2.6, 0)), w.clone().addScaledVector(h, 6).lerp(at(GL / 2, 6, 6), .35)]; }],
      [28.2, u => { const w = walk(30); return [w.clone().addScaledVector(GM, -4).addScaledVector(GU, 2.6 - .6 * u).add(V(0, 1.7, 0)), w.clone().add(V(0, 1.15, 0))]; }],
      [32, u => [at(GL / 2 - 14, 30, 4.4), at(GL / 2, 10, 6)]],
      [36.2, u => [at(GL / 2 - 10, 44 + 6 * u, 8), at(GL / 2, 6, 6)], 1.4],
      [41.5, u => [at(GL / 2 - 16 - 30 * u, 60 + 45 * u, 11 + 14 * u), at(GL / 2 + 8 * u, 4, 6)], 3]
    ]), mood: t => t < 39 ? [SKY.night, SKY.dawn, .5 * soft(27, 35, t) + .5 * soft(36, 39, t)] : [SKY.dawn, SKY.gold, soft(39, 47, t)]
  };
}

/* ---------- 5: the white stag ---------- */
const HIRSCH = [-4568, 1030];
async function hirsch(g) {
  const S = await stag('one'), old = await person('herbs'), son = await person('noble'), R = await raven('one'), birds = [R(), R(), R()], P = on(...HIRSCH), bag = herb(), gold = glow(0xffe9a8, 5), burst = points('burst', 130, { r: .8, size: .24, hot: 0xfffbe0, cool: 0xffc850, up: 5, out: 2.4, fall: 2.4, life: 2.4 }), burst2 = points('burst', 130, { r: .8, size: .24, hot: 0xfffbe0, cool: 0xffc850, up: 5, out: 2.4, fall: 2.4, life: 2.4 }), cape = pin(son, 'chest', cloth(.6, 1, 0x274f7a), -.13, 1.4, 0), motes = points('fire', 70, { r: 1.6, h: 3, size: .16, speed: .3, hot: 0xfff6cc, cool: 0xffd060 });
  pin(old, 'faR', bag, .05, .97, .185 + .41); bag.rotation.x = -PI / 4; gold.material.depthTest = false; g.add(S.g, old.g, son.g, gold, burst, burst2, motes, ...birds.map(b => b.g)); gold.position.copy(P).y += 1; [burst, burst2, motes].forEach(o => { o.position.copy(P); o.position.y += .3; });
  const h0 = PI * .82, h1 = .42, stop = on(P.x + cos(h1) * 2.32, P.z + sin(h1) * 2.32), far = on(P.x + 24, P.z + 17);
  return {
    act(t) {
      const back = t > 43, form = t < 30.4 || back; S.g.visible = form; const turn = soft(9.5, 12.5, t), h = back ? h0 : mix(h0, h1, turn); set(S, P, h); S.g.scale.setScalar(t < 30.4 ? 1 - .5 * soft(29.6, 30.4, t) : mix(.5, 1, soft(43, 44, t))); S.legs(turn * 1.6, bump(9.5, 10.2, 11.8, 12.5, t) * .5);
      const eat = bump(14.6, 15.8, 17.6, 18.6, t) + bump(26.6, 27.6, 29.4, 30, t), alert = t < 9 || back; S.pose({ down: alert ? -.12 + .05 * sin(t * .7) : .1 + .62 * eat, tilt: alert ? .05 : .25 * eat, turn: alert ? .5 * sin(t * .55) : .12 * sin(t * .9) * (1 - eat), nod: eat * .05 * sin(t * 8) }); S.tail(.4 * sin(t * 2.3) * soft(.6, .9, sin(t * .7)));
      const come = clamp((t - 6.5) / 7.5), w = far.clone().lerp(stop, 1 - (1 - come) ** 1.25); old.g.visible = t > 6.4; set(old, on(w.x, w.z), h1 + PI); old.walk(t * 1.25, come < 1 ? 1 : 0); const give = max(bump(13, 14.4, 18, 19, t), bump(24.6, 26, 29.6, 30.4, t)), bow = bump(37.6, 38.8, 40.2, 41.4, t); old.arm('R', mix(.35 + (come < 1 ? .2 * sin(t * 7) : 0), 1.32, give), .02, mix(.4, .12, give)); if (come >= 1) old.arm('L', .15 + 1.3 * bump(30.6, 31.2, 34, 35, t), .15, .5).look(t > 18.5 && t < 25 ? .25 * sin(t) : 0, t > 18.5 && t < 25 ? -.6 : -.05).lean(.12 * give - .22 * bump(30.4, 31, 33, 34, t)); bag.visible = t > 24 && t < 30 || t < 19;
      birds.forEach((b, i) => { const a = t * (.85 - i * .1) + i * 2.1, r = 5.5 + i * 1.8, k = bump(16.5, 19.5, 25, 29, t), x = P.x + cos(a) * r, z = P.z + sin(a) * r; b.g.visible = k > .01; b.g.position.set(mix(P.x - 70, x, k), P.y + mix(34, 4.2 + i * .9 + .4 * sin(t * 1.3 + i), k), mix(P.z + 20 * i, z, k)); face(b.g, a + PI / 2, .05, .35); b.g.scale.setScalar(1.35); b.fly(.1 + .5 * sin(t * 13 + i) * soft(-.2, .3, sin(t * .9 + i * 2)), -.05); });
      const flash = bump(29.4, 30.3, 30.6, 32.6, t) + bump(42, 42.9, 43.2, 45, t); gold.material.opacity = min(1, flash) * .8; gold.scale.setScalar(1.5 + 4.5 * flash); burst.userData.at(t - 30.3); burst2.userData.at(t - 42.9); motes.userData.at(t, bump(26, 28, 44, 46, t)); motes.visible = t > 26 && t < 46;
      son.g.visible = t >= 30.4 && t < 43; set(son, P, h1); son.g.scale.setScalar(mix(.6, 1, soft(30.4, 31.2, t))); son.walk(0, 0).look(.5 * sin((t - 30) * 1.1) * (1 - soft(34, 36, t)), -.1 + .4 * bow).lean(.75 * bow).arm('R', .3 + 1.2 * bump(32, 33, 34.6, 36, t) + .5 * bow, .25 - .3 * bow, .4 + .9 * bow).arm('L', .3 + 1.1 * bump(32.3, 33.3, 34.8, 36, t), .3, .5); cape.userData.blow(t, .25);
    },
    focus: () => [P, 18],
    film: film(51, [
      [0, u => [P.clone().add(V(8.5 - 1.5 * u, 1.9, 5.5 - 2 * u)), P.clone().add(V(0, 1.4, 0))]],
      [8.5, u => [P.clone().add(V(-1.2 + .4 * u, 2, -6.8 + .8 * u)), P.clone().add(V(1.5, 1.15, .5))], 2.4],
      [18.4, u => [P.clone().add(V(8.6, 1.5, -6.4 + 1.4 * u)), P.clone().add(V(.4, 2.3 - .9 * soft(.6, 1, u), 0))], 2.2],
      [25.4, u => [P.clone().add(V(.4, 1.8, -5 - .6 * u)), P.clone().add(V(1, 1.1, .3))], 1.8],
      [34.6, u => [P.clone().add(V(4.8 + u, 1.8, -4.6)), P.clone().add(V(.6, 1.1, .2))], 2],
      [42.6, u => [P.clone().add(V(5 + 3 * u, 2.4 + 1.6 * u, 8 + 4 * u)), P.clone().add(V(0, 1.4 - .4 * u, 0))], 2.4]
    ]), mood: t => [SKY.mist, SKY.gold, .8 * bump(26, 30, 45, 50, t)]
  };
}

/* ---------- 6: the fisherman of Treseburg ---------- */
const BURG = [-4955, 787], BU = V(-.447, 0, .894), BN = V(-.894, 0, -.447), FURT = [-4811, 792];
async function fischer(g) {
  const man = await person('fisher'), elf = await person('grey'), hero = await person('knight'), foes = await Promise.all([0, 1, 2, 3, 4, 5].map(async i => { const p = await person('frank'), s = spear(), t = points('fire', 26, { r: .06, h: .5, size: .34 }), l = glow(0xff8a30, 2.6, .7); pin(p, 'faR', s, 0, 1, .6); s.rotation.set(-PI / 4, 0, -1.3); g.add(p.g, t, l); return { p, t, l }; }));
  const local = (x, z) => ground(BURG[0] + BU.x * x + BN.x * z, BURG[1] + BU.z * x + BN.z * z), C = castle(local), Z = castle(local, true); for (const o of [C, Z]) { o.position.set(BURG[0], 0, BURG[1]); o.rotation.y = -atan2(BU.z, BU.x); g.add(o); }
  const top = V(BURG[0], local(0, 0), BURG[1]), W = ground(-4820, 792) + .5, moonlit = glow(0xbfd0ff, 60, .0), stars = points('burst', 300, { r: 30, size: 1.6, hot: 0xe8f0ff, cool: 0x9ab8ff, up: 16, out: .1, fall: 2, life: 4 }), stars2 = points('burst', 300, { r: 30, size: 1.6, hot: 0xe8f0ff, cool: 0x9ab8ff, up: 16, out: .1, fall: 2, life: 4 }), fires = [[-20, 8], [14, 4], [30, -4]].map(([x, z], i) => { const f = points('fire', 120, { r: 2, h: 9, size: 3, speed: .5 }), p = V(BURG[0] + BU.x * x + BN.x * z, local(x, z) + 4, BURG[1] + BU.z * x + BN.z * z), l = glow(0xff7a22, 26, .5); f.position.copy(p); l.position.copy(p).y += 4; g.add(f, l); return { f, l }; });
  const net = new THREE.Group(), mesh = new THREE.Mesh(new THREE.SphereGeometry(.75, 40, 16, 0, TAU, PI * .42, PI * .5), new THREE.MeshStandardMaterial({ color: 0x8d8264, wireframe: true, roughness: 1, transparent: true, opacity: .55 })), fish = Array.from({ length: 16 }, (_, i) => { const o = new THREE.Mesh(new THREE.SphereGeometry(.13, 10, 7).scale(1.7, .55, .32), new THREE.MeshStandardMaterial({ color: i % 3 ? 0xbfcbd0 : 0xd8b48c, roughness: .25, metalness: .3 })); o.position.set(cos(i * 2.4) * .38 * Math.sqrt(i / 16), -.38 + (i % 4) * .1, sin(i * 2.4) * .38 * Math.sqrt(i / 16)); net.add(o); return o; }); net.add(mesh);
  moonlit.position.copy(top).y += 14; for (const s of [stars, stars2]) s.position.copy(top); g.add(man.g, elf.g, hero.g, moonlit, stars, stars2, net);
  const R = V(...[FURT[0], W, FURT[1]]), dir = V(-.98, 0, .2), hW = atan2(dir.z, dir.x), bank = on(FURT[0] - 19, FURT[1] + 4), hC = atan2(top.z - bank.z, top.x - bank.x), post = V(BURG[0] + BU.x * 40 - BN.x * 0, 0, BURG[1] + BU.z * 40), gate = on(BURG[0] + BU.x * 49, BURG[1] + BU.z * 49), hG = atan2(BU.z, BU.x);
  const wake = [0, 1, 2].map(() => { const o = new THREE.Mesh(new THREE.RingGeometry(.92, 1, 40).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: 0xdfe9ee, transparent: true, depthWrite: false })); g.add(o); return o; });
  return {
    act(t, lamp) {
      const k = clamp(t / 9), day = t > 35, p = R.clone().addScaledVector(dir, 17 * k); p.y = max(ground(p.x, p.z), W - .55); // he wades through the ford
      wake.forEach((o, i) => { const s = (t * .7 + i / 3) % 1; o.visible = t < 9 && ground(p.x, p.z) < W; o.position.set(p.x, W + .03, p.z); o.scale.setScalar(.3 + 1.6 * s); o.material.opacity = .5 * (1 - s); }); if (t < 9.6) { set(man, p, hW); man.walk(t * .95, .8).lean(.18).arm('R', 1.9, .12, 1.7).arm('L', 1.9, .12, 1.7); elf.g.visible = true; elf.g.scale.setScalar(.62); elf.g.position.copy(p).add(V(-.1 * cos(hW), 1.36 - .52, -.1 * sin(hW))); face(elf.g, hW); elf.walk(0, 0).leg('R', 1.35, 1.35, .3).leg('L', 1.35, 1.35, .3).arm('R', .8, .1, .8).arm('L', 2.5 + .3 * sin(t * 2), .2, .3).look(.4 * sin(t), 0); }
      else { const wake = soft(35.5, 38, t); set(man, bank, day ? hC + PI * .8 : hC); man.walk(0, 0).drop(0).lean(0).look(.1 * sin(t), t < 18 ? -.35 : 0).arm('R', t < 18 ? 1.5 * bump(12, 13.4, 16, 17.6, t) + .2 : .3, .15, .3).arm('L', t < 18 ? 1.7 * bump(12.4, 13.8, 16, 17.6, t) + .2 : .3, .2, .4); if (day) { man.drop(-.08 * (1 - wake)).lean(.5 - .3 * soft(38, 41, t)).arm('R', 1.05, .05, .35 + .1 * sin(t * 2)).arm('L', 1.05, .05, .35 + .1 * sin(t * 2)).look(0, .35 - .5 * bump(42, 43.4, 47, 48, t)); } elf.g.visible = t < 18; elf.g.scale.setScalar(.62); const e = on(bank.x + 1.2, bank.z + 1.5); set(elf, e, hC); elf.walk(0, 0).look(0, -.2).arm('R', 2.3 + .25 * sin(t * 3), .3, .1).arm('L', .3, .2, 1.1); }
      man.g.visible = t < 18 || day; net.visible = day; const q = V(bank.x + cos(hC + PI * .8) * .95, bank.y + .72, bank.z + sin(hC + PI * .8) * .95); net.position.copy(q); net.rotation.y = .2 * sin(t); fish.forEach((o, i) => { o.rotation.set(0, i * 1.7, .5 * sin(t * (9 + i % 5) + i)); });
      const c = bump(11, 15.5, 30, 34, t); C.userData.show(c, .8 + .2 * sin(t * 5)); C.scale.y = 1; C.position.y = -26 * (1 - soft(11, 15.5, t)); Z.visible = c < .9; moonlit.material.opacity = .5 * bump(11, 13, 15, 18, t) + .5 * bump(30, 31, 33, 35, t); stars.userData.at(t - 11.6); stars2.userData.at(t - 30.4);
      const war = bump(18.5, 20.5, 29.5, 32, t); fires.forEach(({ f, l }, i) => { f.userData.at(t + i * 3, war); f.visible = war > .01; l.material.opacity = .5 * war * (.85 + .15 * sin(t * 11 + i * 2)); });
      foes.forEach(({ p: f, t: fl, l }, i) => { const s = clamp((t - 17.6) / 8), side = (i % 3 - 1) * 2.1, a = mix(24, 5.4, s) + floor(i / 3) * 2.6, x = on(gate.x + BU.x * a + BN.x * side, gate.z + BU.z * a + BN.z * side); f.g.visible = t > 17.6 && t < 32; set(f, x, hG + PI + side * -.06); f.walk(t * 1.3 + i * .4, s < 1 ? 1 : 0).arm('R', .8 + .4 * sin(t * 5 + i), .2, .7).arm('L', 2.35 + .15 * sin(t * 3 + i), .3, .2).look(0, -.15); f.J.faL.updateWorldMatrix(true, false); const h = V(.05, -.2, -.24).applyMatrix4(f.J.faL.matrixWorld); fl.position.copy(h); fl.userData.at(t + i, f.g.visible ? 1 : 0); l.position.copy(h).y += .15; l.visible = f.g.visible; });
      hero.g.visible = t > 17.6 && t < 32; set(hero, gate, hG); hero.walk(0, 0).lean(.12 + .08 * sin(t * 2.2)).drop(-.05 - .3 * bump(26, 27.6, 32, 33, t)).leg('R', .5, .6).leg('L', -.3, .4).arm('R', 1.5 + .7 * sin(t * 4.2), .2, .5).arm('L', 1.1, .15, 1.4).look(.4 * sin(t * 1.7), 0);
      lamp.position.copy(war > .01 ? gate : top).add(V(BU.x * 3, 3.4, BU.z * 3)); lamp.color.set(0xff8a3a); lamp.intensity = 130 * war * (.9 + .1 * sin(t * 13)); lamp.distance = 60;
    },
    focus: t => t > 17.8 && t < 35 ? [gate, 40] : [bank, 24],
    film: film(50, [
      [0, (u, t) => { const p = R.clone().addScaledVector(dir, 17 * clamp(t / 9)); p.y = max(ground(p.x, p.z), W - .55); return [p.clone().addScaledVector(dir, 4.5).add(V(0, 1.9, 5.6 - 1.5 * u)), p.clone().add(V(0, .95, 0))]; }],
      [9.6, u => [bank.clone().add(V(13 + 2 * u, 1.3, 2.4)), bank.clone().add(V(0, 1.6 + 3.2 * soft(0, .3, u), 0))], 1.6],
      [18, u => [gate.clone().addScaledVector(BU, 13.5 - 2 * u).addScaledVector(BN, 6.5 - 2 * u).add(V(0, 3, 0)), gate.clone().addScaledVector(BU, .8).add(V(0, 1.7, 0))]],
      [29, u => { const a = gate.clone().addScaledVector(BU, 26).addScaledVector(BN, -38); a.y = top.y + 17 + 6 * u; return [a, top.clone().add(V(0, 7, 0))]; }],
      [35, u => [bank.clone().add(V(-2.4, 2, -3.9 + u)), bank.clone().add(V(.7, .9, .1))]],
      [42.5, u => [bank.clone().add(V(12 + 4 * u, 1.4 + .6 * u, 2.4)), bank.clone().add(V(0, 1.3 + 3.4 * soft(0, .7, u), 0))], 2.4]
    ]), mood: t => t < 18 ? [SKY.gold, SKY.night, soft(8, 14, t)] : t < 34 ? [SKY.night, SKY.storm, .7 * bump(18, 20, 30, 33, t)] : [SKY.night, SKY.dawn, soft(34, 38, t)]
  };
}

/* ---------- the list ---------- */
const row = (a, b, n, r) => Array.from({ length: n }, (_, i) => [mix(a[0], b[0], i / (n - 1)), mix(a[1], b[1], i / (n - 1)), r]);
// beats: when each part of the text begins; year: the landscape of that year (before our era: no town); glade: clearings in the wood; near: how close the camera has to come before the fine land is there
export const SCENES = {
  rosstrappe: { make: leap, D: 50, beats: [0, 9, 18, 27, 36], year: -600, at: [-1040, 860], get glade() { return [[...way(ford()), 24], ...row(way(-320), way(-30), 22, 15), [A[0], A[1], 34], [B[0], B[1], 38], ...row(way(SPAN), way(SPAN + 60), 4, 24)]; }, sun: [.75, -.35] },
  krone: { make: kessel, D: 46, beats: [0, 8, 17, 26, 34], year: -600, at: [-1395, 378], glade: row([-1410, 372], [-1370, 392], 4, 9), sun: [.2, .3] },
  walpurgis: { make: walpurgis, D: 50, beats: [0, 9, 18, 27, 38], year: -600, at: F, moon: [-.2, .3, -.93], glade: [[F[0], F[1], 42], [A[0], A[1], 34], ...row(way(-90), way(-30), 4, 22)], sun: [-.3, .8] },
  teufelsmauer: { make: wall, D: 50, beats: [0, 8, 18, 29, 36], year: -600, at: [3950, 684], moon: [-.62, .33, .7], glade: [[3955, 676, 30], [3985, 668, 34]], sun: [.8, -.3] },
  hirsch: { make: hirsch, D: 51, beats: [0, 9, 18, 26, 36], year: 2026, at: HIRSCH, square: '-2_0', glade: [[HIRSCH[0], HIRSCH[1], 25], [HIRSCH[0] - 34, HIRSCH[1] - 6, 30], [HIRSCH[0] - 75, HIRSCH[1] - 18, 34]], sun: [.7, .45] },
  fischer: { make: fischer, D: 50, beats: [0, 9.6, 18, 29, 35], year: 2026, at: FURT, moon: [-.93, .5, .2], square: '-2_0', glade: [[BURG[0], BURG[1], 52], [-4928, 838, 34], [-4906, 790, 30], [-4875, 795, 26], [-4840, 796, 26], [-4815, 792, 24], [BURG[0] + BU.x * 60, BURG[1] + BU.z * 60, 30], [BURG[0] + BU.x * 60 - BN.x * 30, BURG[1] + BU.z * 60 - BN.z * 30, 22]], sun: [.6, -.55] }
};
