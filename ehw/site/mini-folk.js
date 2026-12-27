// Little people and vehicles for the miniature scenes (mini.js). They are drawn in large numbers: one shape for all figures of a kind,
// and the graphics card moves their arms and legs, so that a full theatre costs hardly more than one person.
import * as THREE from './vendor/three.js';
import { mergeGeometries } from './vendor/BufferGeometryUtils.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), clock = { value: 0 }, dark = { value: 0 };
export const tell = t => { clock.value = t % 3600; }, night = on => { dark.value = on ? 1 : 0; }; // seconds; lamps at night

// One shape from coloured parts. role: 0 keeps its colour, 1 takes the colour of the single figure or vehicle, 2 shines at night,
// 3 blue flashing light, 4 hair. limb: 0 body, 1 and 2 thighs, 3 and 4 arms, 5 and 6 shins, 9 stays on the ground
const tone = new THREE.Color();
export function parts() {
  const list = [], M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(); const k = {
    add(c, g, x = 0, y = 0, z = 0, { role = 0, limb = 0, turn = null, scale = null } = {}) {
      g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); if (scale) g.scale(...scale); g.applyMatrix4(M.compose(V(x, y, z), turn ? Q.setFromEuler(E.set(...turn)) : Q.identity(), V(1, 1, 1)));
      const n = g.attributes.position.count, a = new Float32Array(n * 3), b = new Float32Array(n * 2); tone.set(c); for (let i = 0; i < n; i++) { a.set([tone.r, tone.g, tone.b], i * 3); b.set([role, limb], i * 2); }
      g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.setAttribute('kind', new THREE.BufferAttribute(b, 2)); list.push(g); return k; },
    box: (c, w, h, d, x, y, z, o) => k.add(c, new THREE.BoxGeometry(w, h, d), x, y, z, o),
    rod: (c, r, R, h, x, y, z, o, n = 6) => k.add(c, new THREE.CylinderGeometry(r, R, h, n, 1), x, y, z, o),
    ball: (c, r, x, y, z, o, n = 8) => k.add(c, new THREE.SphereGeometry(r, n, Math.max(4, n * .75 | 0)), x, y, z, o),
    // an outline in the plane of x and y, w wide; a: narrower at the top of the outline by this share
    side: (c, P, w, o, lean = 0) => { const g = new THREE.ExtrudeGeometry(new THREE.Shape(P.map(p => new THREE.Vector2(...p))), { depth: w, bevelEnabled: false }).translate(0, 0, -w / 2), a = g.attributes.position, y0 = Math.min(...P.map(p => p[1])), y1 = Math.max(...P.map(p => p[1])); if (lean) { for (let i = 0; i < a.count; i++) a.setZ(i, a.getZ(i) * (1 - lean * (a.getY(i) - y0) / (y1 - y0))); g.computeVertexNormals(); } return k.add(c, g, 0, 0, 0, o); },
    done: () => mergeGeometries(list) }; return k;
}

const HEAD = `attribute vec2 kind; attribute vec3 tint; varying vec2 vGlow; uniform float uClock;
#ifdef FOLK
attribute vec4 poseA; attribute vec4 poseB; // offset, speed, stride, sitting; arms raised, arms waving, bounce, only the right arm
vec3 lean(vec3 p, float a) { float c = cos(a), s = sin(a); return vec3(p.x * c - p.y * s, p.x * s + p.y * c, p.z); }
vec3 posed(vec3 p, float on) { // on: 1 for points, 0 for directions
  float limb = kind.y, ph = uClock * poseA.y + poseA.x, sw = poseA.z * sin(ph), sit = poseA.w; if (limb > 8.5) return p; float side = mod(limb, 2.) < .5 ? -1. : 1.;
  if (limb > 2.5 && limb < 4.5) { float a = -sw * side * .8 + (poseB.x + poseB.y * sin(ph + side * .5)) * (side > 0. ? 1. : 1. - poseB.w); vec3 o = vec3(0., 1.4, 0.) * on; p = lean(p - o, a) + o; }
  else if (limb > .5) { float a = sit * 1.5 + sw * side; vec3 o = vec3(0., .86, 0.) * on, knee = vec3(0., -.42, 0.) * on; vec3 r = p - o; if (limb > 4.5) r = lean(knee, a) + lean(r - knee, a * (1. - sit) - .8 * poseA.z * max(0., cos(ph) * side)); else r = lean(r, a); p = r + o; }
  p.y += on * (poseB.z * abs(sin(ph)) - sit * .38); return p;
}
#endif
`;
// Material for all of them. folk: figures with limbs, otherwise vehicles and things
export function skin(folk, o = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: folk ? .85 : .45, ...o }); m.defines = { ...m.defines, ...(folk && { FOLK: '' }) }; m.customProgramCacheKey = () => 'mini' + +folk;
  m.onBeforeCompile = s => { s.uniforms.uClock = clock; s.uniforms.uDark = dark; s.vertexShader = HEAD + s.vertexShader
    .replace('#include <color_vertex>', '#include <color_vertex>\nif (kind.x > .5 && kind.x < 1.5) vColor.rgb = tint; if (kind.x > 3.5) vColor.rgb = mix(vec3(.02, .015, .01), vec3(.42, .24, .09), pow(fract(tint.r * 37. + tint.b * 91.), 2.)); vGlow = vec2(kind.x, tint.r * 9. + tint.g * 5.);')
    .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n#ifdef FOLK\nobjectNormal = posed(objectNormal, 0.);\n#endif').replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef FOLK\ntransformed = posed(transformed, 1.);\n#endif');
    s.fragmentShader = 'varying vec2 vGlow; uniform float uClock; uniform float uDark;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif (vGlow.x > 1.5 && vGlow.x < 2.5) totalEmissiveRadiance += vColor.rgb * (.12 + 2.2 * uDark); if (vGlow.x > 2.5 && vGlow.x < 3.5) totalEmissiveRadiance += vec3(.05, .25, 1.) * 4. * step(.55, fract(uClock * 2.1 + vGlow.y));'); };
  return m;
}
const SKINS = {}; const skinOf = folk => SKINS[+folk] ||= skin(folk);
// The figures and things of a scene are a touch warmer and brighter than the ordinary traffic; this is the only thing that marks a scene
const WARM = {}; export const warm = m => { for (const k in SKINS) if (m.material === SKINS[k]) m.material = WARM[k] ||= skin(k === '1', { emissive: 0x2a1c08 }); };

/* ---------- a crowd: many figures or vehicles of one shape ---------- */
const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e4 = new THREE.Euler(), p4 = V(), s4 = V();
export function crowd(shape, n, folk = true, mat = skinOf(folk)) {
  const g = new THREE.BufferGeometry(); for (const k in shape.attributes) g.setAttribute(k, shape.attributes[k]); const own = (k, s) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * s), s); g.setAttribute(k, a); return a; };
  const tint = own('tint', 3), A = folk && own('poseA', 4), B = folk && own('poseB', 4), o = new THREE.InstancedMesh(g, mat, n); o.count = 0; o.frustumCulled = false; o.receiveShadow = true;
  // y: height of the feet; turn: heading, 0 = along x; pitch: uphill
  o.place = (i, x, y, z, turn = 0, scale = 1, pitch = 0, roll = 0) => { o.setMatrixAt(i, m4.compose(p4.set(x, y, z), q4.setFromEuler(e4.set(roll, -turn, pitch, 'YZX')), s4.setScalar(scale))); o.instanceMatrix.needsUpdate = true; if (i >= o.count) o.count = i + 1; return o; };
  o.paint = (i, c) => { tone.set(c); tint.setXYZ(i, tone.r, tone.g, tone.b); tint.needsUpdate = true; return o; };
  o.pose = (i, { at = i * 1.7, speed = 1, stride = 0, sit = 0, arms = 0, wave = 0, bounce = 0, right = 0 } = {}) => { A.setXYZW(i, at, speed, stride, sit); B.setXYZW(i, arms, wave, bounce, right); A.needsUpdate = B.needsUpdate = true; return o; };
  o.hide = i => { o.setMatrixAt(i, m4.makeScale(0, 0, 0)); o.instanceMatrix.needsUpdate = true; }; return o;
}
// The same from a list of [x, y, z, heading, colour, pose, scale]
export const group = (shape, list, folk = true) => { const o = crowd(shape, list.length, folk); list.forEach(([x, y, z, t, c, pose, s], i) => { o.place(i, x, y, z, t, s).paint(i, c); if (folk) o.pose(i, pose); }); return o; };

/* ---------- figures, 1.75 m tall, looking along x ---------- */
const SKIN = 0xd9a888, TROUSERS = 0x39424d;
export function body(k, { top = 1, legs = TROUSERS, skirt = 0, shirt = 0xffffff, shoe = 0x2a2523, hair = 4, long = false, arms = 1 } = {}) {
  const cloth = { role: top }; k.rod(shirt, .15, .2, .56, 0, 1.17, 0, { ...cloth, scale: [.78, 1, 1.12] }, 8).ball(shirt, .165, 0, 1.42, 0, { ...cloth, scale: [.75, .55, 1.25] });
  for (const s of [1, -1]) { const L = s > 0 ? 1 : 2, z = s * .1; if (!skirt || skirt < .7) k.rod(legs, .09, .075, .46, 0, .64, z, { limb: L }).rod(legs, .07, .055, .42, 0, .24, z, { limb: L + 4 }); k.box(shoe, .27, .08, .1, .05, .04, z, { limb: L + 4 }); k.rod(shirt, .06, .05, .32, 0, 1.24, s * .24, { role: arms, limb: L + 2 }, 5).rod(SKIN, .045, .038, .28, 0, .95, s * .245, { limb: L + 2 }, 5); }
  if (skirt) k.rod(shirt, .16, .17 + skirt * .28, skirt, 0, .98 - skirt / 2, 0, cloth, 10); else k.ball(legs, .17, 0, .9, 0, { scale: [.8, .6, 1.05] });
  k.rod(SKIN, .05, .055, .1, 0, 1.5, 0).ball(SKIN, .125, .01, 1.63, 0, { scale: [1, 1.12, .92] }, 10).ball(0x3b2a1e, .137, -.022, 1.665, 0, { role: hair, scale: [1, .95, 1] }, 10); if (long) k.rod(0x3b2a1e, .1, .13, .28, -.07, 1.5, 0, { role: hair }, 8);
  k.rod(0x6e6a5e, .26, .26, .012, 0, .008, 0, { limb: 9 }, 10); return k; // the last one is a soft dark spot on the ground
}
const hat = (k, c, r, h, y = 1.72) => k.rod(c, r * 1.75, r * 1.75, .02, 0, y, 0, {}, 12).rod(c, r * .92, r, h, 0, y + h / 2, 0, {}, 12);
const MADE = {}, once = (k, f) => MADE[k] ||= f();
export const FOLK = {
  man: () => once('man', () => body(parts()).done()), woman: () => once('woman', () => body(parts(), { skirt: .5, legs: SKIN, long: true }).done()), lady: () => once('lady', () => body(parts(), { skirt: .92, long: true }).done()),
  suit: () => once('suit', () => { const k = body(parts(), { top: 0, arms: 0, shirt: 0x23262e, legs: 0x23262e }); return k.box(0xf4f2ec, .03, .3, .1, .135, 1.3, 0).box(0x8f2e38, .035, .22, .035, .142, 1.3, 0).done(); }),
  bride: () => once('bride', () => { const k = body(parts(), { top: 0, arms: 0, shirt: 0xffffff, skirt: .95, long: true }); k.rod(0xffffff, .3, .62, .5, 0, .27, 0, {}, 14).add(0xfdfdfd, new THREE.ConeGeometry(.42, 1.75, 12, 1, true), -.24, .9, 0, { turn: [0, 0, -.2], scale: [.55, 1, 1] }); for (let i = 0; i < 7; i++) k.ball(i % 2 ? 0xd9607c : 0xfff1f3, .055, .3 + .05 * Math.cos(i * 2.4), 1.08 + .05 * Math.sin(i * 1.7), .06 * Math.sin(i * 2.4), {}, 6); return k.done(); }),
  groom: () => once('groom', () => { const k = body(parts(), { top: 0, arms: 0, shirt: 0x1b1d24, legs: 0x1b1d24, hair: 0 }); hat(k, 0x15161a, .115, .2); return k.box(0xffffff, .03, .32, .11, .135, 1.3, 0).ball(0xd9607c, .03, .15, 1.38, .08, {}, 6).done(); }),
  witch: () => once('witch', () => { const k = body(parts(), { top: 1, skirt: .85, long: true, hair: 0 }); k.rod(0x18151c, .27, .27, .02, 0, 1.73, 0, {}, 12).rod(0x18151c, .015, .14, .42, -.03, 1.93, 0, { turn: [0, 0, .18] }, 10).rod(0xe07a2a, .143, .146, .05, 0, 1.76, 0, {}, 10); return k.done(); }),
  devil: () => once('devil', () => { const k = body(parts(), { top: 0, arms: 0, shirt: 0xa31d1d, legs: 0x4a1010, hair: 0 }); for (const s of [-1, 1]) k.rod(0x201010, .006, .03, .17, .02, 1.83, s * .08, { turn: [s * .35, 0, 0] }); k.add(0x3a0c0c, new THREE.ConeGeometry(.42, 1.3, 10, 1, true), -.14, .88, 0, { scale: [.6, 1, 1] }); return k.done(); }),
  dancer: () => once('dancer', () => { const k = body(parts(), { skirt: .12, legs: 0xf1d9cf, long: false }); k.rod(0xffffff, .2, .52, .07, 0, .92, 0, { role: 1 }, 16).ball(0x3b2a1e, .06, -.13, 1.74, 0, { role: 4 }); return k.done(); }),
  fireman: () => once('fireman', () => { const k = body(parts(), { top: 0, arms: 0, shirt: 0x23304a, legs: 0x23304a, hair: 0 }); k.rod(0xf2d21f, .172, .18, .06, 0, 1.12, 0, { scale: [.82, 1, 1.15] }, 8).ball(0xe9e7dc, .16, -.01, 1.69, 0, { scale: [1.1, .8, 1] }, 10); return k.done(); }),
  player: () => once('player', () => { const k = body(parts(), { legs: SKIN, shoe: 0x17181a }); for (const s of [1, -1]) k.rod(0xf4f4f4, .1, .1, .26, 0, .74, s * .1, { limb: s > 0 ? 1 : 2 }).rod(0xffffff, .073, .062, .24, 0, .2, s * .1, { role: 1, limb: s > 0 ? 5 : 6 }); return k.done(); }),
  guitar: () => once('guitar', () => { const k = body(parts(), { legs: 0x17181c, long: true }); k.add(0xb5382c, new THREE.CylinderGeometry(.17, .17, .06, 10), .22, 1.02, -.05, { turn: [0, 0, Math.PI / 2] }).box(0x2a1c12, .05, .07, .75, .22, 1.18, .42, { turn: [-.35, 0, 0] }); return k.done(); })
};
export const CLOTHES = [0xb3382f, 0x2f5f9e, 0xe8c33c, 0x3f7f52, 0xefeae0, 0x7b4a86, 0xd9763a, 0x4aa0a8, 0x5a626b, 0xd987a5, 0x223a5e, 0x9aa858];

/* ---------- vehicles, along x, wheels on y = 0 ---------- */
const GLASS = 0x1d2a33, TYRE = 0x1b1c1e, LAMP = 0xfff2cf, TAIL = 0xb8130e;
const wheels = (k, xs, r, z, w = .2) => { for (const x of xs) for (const s of [-1, 1]) k.rod(TYRE, r, r, w, x, r, s * z, { turn: [Math.PI / 2, 0, 0] }, 12).rod(0xb9bec2, r * .55, r * .55, .02, x, r, s * (z + w / 2 + .005), { turn: [Math.PI / 2, 0, 0] }, 8); };
const lights = (k, f, b, y, z) => { for (const s of [-1, 1]) k.box(LAMP, .06, .13, .3, f, y, s * z, { role: 2 }).box(TAIL, .05, .14, .24, b, y + .05, s * z, { role: 2 }); };
const shade = (k, l, w) => k.box(0x4a4946, l, .02, w, 0, .02, 0);
function car(k, low, glass, roof, L, w = 1.76) { // outlines of body and cabin
  shade(k, L * .98, w); k.side(0xffffff, low, w, { role: 1 }, .06).side(GLASS, glass, w * .93, {}, .2).box(0xffffff, roof[1] - roof[0], .05, w * .755, (roof[0] + roof[1]) / 2, roof[2], 0, { role: 1 }); return k;
}
export const VEHICLES = {
  hatch: () => { const k = parts(); car(k, [[-1.95, .28], [2, .28], [2.05, .62], [1.9, .8], [.95, .95], [-1.9, .97], [-2, .7]], [[1.05, .93], [.3, 1.42], [-1.35, 1.44], [-1.92, .95]], [-1.4, .32, 1.45], 4.1); wheels(k, [1.25, -1.25], .31, .78); lights(k, 2.01, -1.98, .66, .6); return k.box(0x2a2d30, .1, .16, 1.5, 2.0, .4, 0).done(); },
  estate: () => { const k = parts(); car(k, [[-2.25, .28], [2.2, .28], [2.26, .62], [2.1, .82], [1, .96], [-2.2, .98], [-2.3, .7]], [[1.1, .94], [.4, 1.42], [-1.85, 1.46], [-2.22, .96]], [-1.95, .4, 1.46], 4.6, 1.82); wheels(k, [1.42, -1.35], .33, .8); lights(k, 2.2, -2.27, .68, .62); return k.box(0x2a2d30, .1, .16, 1.55, 2.21, .4, 0).done(); },
  van: () => { const k = parts(); shade(k, 5.4, 2); k.side(0xffffff, [[-2.7, .35], [2.7, .35], [2.72, .95], [2.05, 1.25], [1.45, 2.2], [1.2, 2.3], [-2.7, 2.3]], 2, { role: 1 }, .06).side(GLASS, [[2.09, 1.27], [1.52, 2.14], [1.4, 2.14], [1.4, 1.27]], 1.86).box(GLASS, .85, .6, 1.99, .85, 1.62, 0); wheels(k, [1.75, -1.65], .35, .88); lights(k, 2.7, -2.7, .82, .75); return k.done(); },
  camper: () => { const k = parts(); shade(k, 6.2, 2.1); k.side(0xf5f3ec, [[-3.1, .4], [3, .4], [3.05, .95], [2.4, 1.2], [1.95, 1.95], [2.35, 2.2], [2.2, 2.85], [-3.1, 2.85]], 2.15).side(GLASS, [[2.42, 1.22], [2, 1.92], [1.85, 1.92], [1.85, 1.22]], 1.9).box(0xffffff, 5, .16, 2.17, -.55, 1.15, 0, { role: 1 }).box(GLASS, 1.1, .55, 2.18, -1.2, 1.95, 0); wheels(k, [1.95, -1.8], .35, .92); lights(k, 3.02, -3.1, .8, .8); return k.done(); },
  ambulance: () => { const k = parts(); shade(k, 5.8, 2.1); k.side(0xf6f6f2, [[-2.9, .35], [2.9, .35], [2.92, .95], [2.25, 1.25], [1.7, 2.1], [1.45, 2.6], [-2.9, 2.6]], 2.1, {}, .04).side(GLASS, [[2.29, 1.27], [1.77, 2.05], [1.6, 2.05], [1.6, 1.27]], 1.96).box(GLASS, .85, .6, 2.08, 1.05, 1.62, 0).box(0xd8402f, 5.6, .3, 2.13, -.02, 1.05, 0).box(0xd8402f, .5, .16, 2.14, -1.2, 1.85, 0).box(0xd8402f, .16, .5, 2.14, -1.2, 1.85, 0).box(0x3a70ff, .3, .2, 1.6, 1.3, 2.7, 0, { role: 3 }).box(0x3a70ff, .2, .18, 1.5, -2.7, 2.68, 0, { role: 3 }); wheels(k, [1.9, -1.8], .36, .92); lights(k, 2.9, -2.9, .82, .8); return k.done(); },
  bus: () => { const k = parts(); shade(k, 11.8, 2.5); k.box(0xffffff, 11.8, 1.05, 2.5, 0, .85, 0, { role: 1 }).box(GLASS, 11.7, 1.05, 2.44, 0, 1.9, 0).box(0xffffff, 11.8, .5, 2.5, 0, 2.66, 0, { role: 1 }).box(0xe9ebea, 7, .25, 1.6, -1, 3, 0).box(0xffb52e, .06, .3, 1.5, 5.9, 2.66, 0, { role: 2 }); for (const x of [-4.4, -2.6, -.8, 1, 2.8, 4.6]) k.box(0xffffff, .12, 1.05, 2.48, x, 1.9, 0, { role: 1 }); wheels(k, [3.6, -3.1], .48, 1.1, .28); lights(k, 5.9, -5.9, .62, .95); return k.done(); },
  lorry: () => { const k = parts(); shade(k, 8.4, 2.4); k.side(0xffffff, [[2.1, .6], [4.15, .6], [4.2, 1.4], [3.95, 2.75], [2.1, 2.85]], 2.3, { role: 1 }, .04).side(GLASS, [[4.19, 1.5], [4, 2.5], [3.9, 2.5], [3.9, 1.5]], 2.05).box(GLASS, .8, .7, 2.31, 3.1, 1.95, 0).box(0xf0efe9, 6, 2.5, 2.45, -1.1, 2.15, 0).box(0xffffff, 6.02, .35, 2.47, -1.1, 1.5, 0, { role: 1 }).box(0x2c2f32, 8, .25, 1.1, 0, .72, 0); wheels(k, [3.1, -1.6, -2.75], .48, 1, .3); lights(k, 4.18, -4.1, .8, .9); return k.done(); },
  moto: () => { const k = parts(); shade(k, 1.9, .4); for (const x of [-.7, .7]) k.rod(TYRE, .32, .32, .12, x, .32, 0, { turn: [Math.PI / 2, 0, 0] }, 14); k.box(0xffffff, .8, .3, .3, .15, .75, 0, { role: 1 }).box(0x1c1d1f, .75, .12, .28, -.45, .85, 0).box(0x3b3e42, .5, .35, .28, 0, .45, 0).rod(0x9aa0a5, .03, .03, .7, .62, .7, 0, { turn: [0, 0, .45] }).box(LAMP, .06, .14, .14, .8, .95, 0, { role: 2 }).box(TAIL, .05, .08, .14, -.85, .88, 0, { role: 2 }); k.box(0x23262c, .3, .62, .42, -.3, 1.2, 0, { turn: [0, 0, -.3] }).ball(0xffffff, .16, -.1, 1.64, 0, { role: 1 }).box(0x23262c, .5, .14, .5, .1, 1.3, 0, { turn: [0, 0, -.5] }).box(0x2c3440, .5, .16, .46, -.12, .9, 0, { turn: [0, 0, -.2] }); return k.done(); },
  tractor: () => { const k = parts(); shade(k, 3.8, 2); k.box(0xffffff, 1.7, .75, .85, .95, 1.2, 0, { role: 1 }).box(GLASS, 1.25, 1.15, 1.35, -.55, 1.95, 0).box(0xffffff, 1.45, .1, 1.5, -.55, 2.58, 0, { role: 1 }).box(0x2c2f32, 2.6, .35, .7, .3, .75, 0).rod(0x2c2f32, .05, .05, .9, 1, 2, .3); wheels(k, [-.75], .82, .85, .42); wheels(k, [1.35], .5, .75, .3); lights(k, 1.82, -1.3, 1.3, .3); return k.done(); },
  fire: () => { const k = parts(); shade(k, 8.6, 2.5); k.box(0xc41f1a, 8.4, 1.5, 2.45, 0, 1.4, 0).box(0xc41f1a, 2.3, 1.05, 2.4, 3.05, 2.55, 0).box(GLASS, .1, .8, 2.1, 4.2, 2.5, 0).box(GLASS, 1.6, .7, 2.43, 3.05, 2.55, 0).box(0xf3f3ef, 8.42, .22, 2.47, 0, 1.15, 0).box(0xaeb4b8, 3.6, 1.1, 2.47, -1.2, 1.75, 0).box(0x3a70ff, .35, .22, 1.7, 3.2, 3.2, 0, { role: 3 }).box(0x3a70ff, .25, .2, .3, -4, 2.3, .9, { role: 3 }); for (const s of [-.35, .35]) k.box(0xcfd4d7, 7.4, .12, .1, -.6, 3.2, s); for (let x = -4; x < 3; x += .6) k.box(0xcfd4d7, .08, .08, .7, x, 3.2, 0); k.rod(0x8d9397, .5, .6, .9, -3, 2.6, 0, {}, 10); wheels(k, [3, -2.4], .52, 1.02, .32); lights(k, 4.21, -4.21, .85, .95); return k.done(); },
  police: () => { const k = parts(); car(k, [[-2.25, .28], [2.2, .28], [2.26, .62], [2.1, .82], [1, .96], [-2.2, .98], [-2.3, .7]], [[1.1, .94], [.4, 1.42], [-1.85, 1.46], [-2.22, .96]], [-1.95, .4, 1.46], 4.6, 1.82); k.box(0x1d4fa3, 3.9, .24, 1.84, -.1, .74, 0).box(0x3a70ff, .22, .14, 1.2, -.5, 1.55, 0, { role: 3 }); wheels(k, [1.42, -1.35], .33, .8); lights(k, 2.2, -2.27, .66, .62); return k.done(); },
  wedding: () => { const k = parts(); car(k, [[-2.35, .3], [2.3, .3], [2.36, .66], [2.15, .85], [1, .97], [-2.2, .97], [-2.4, .72]], [[1.05, .94], [.35, 1.4], [-1.05, 1.42], [-1.75, .95]], [-1.05, .38, 1.43], 4.8, 1.84); wheels(k, [1.5, -1.4], .33, .8); lights(k, 2.3, -2.38, .68, .62); for (let i = 0; i < 9; i++) k.ball(i % 3 ? 0xe8718e : 0xffffff, .1, 1.65 + .18 * Math.cos(i * 2.4), .98 + .04 * (i % 2), .22 * Math.sin(i * 2.4), {}, 6); for (const s of [-1, 1]) k.box(0xe8718e, 1.35, .02, .05, 1.65, .93, s * .4, { turn: [0, s * .45, 0] }); for (let i = 0; i < 5; i++) k.rod(0xc9ced2, .06, .06, .13, -2.75 - i * .28, .08, (i % 3 - 1) * .3, { turn: [0, 0, 1.4] }).box(0x8c8c88, .3, .015, .015, -2.6 - i * .28, .1, (i % 3 - 1) * .3); return k.done(); }
};
