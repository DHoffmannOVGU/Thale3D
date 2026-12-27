// Buildings modelled one by one. Plans are today's outlines from OpenStreetMap; windows, towers and details are read from the
// works photos of 1930, 1985 and about 1994. Heights of eaves and ridges come from the state survey (3D buildings, surface model of
// 13 August 2024; see tools/heights), those of vanished parts from the photos. Colours of buildings seen only in 1930 are assumed.
import * as THREE from './vendor/three.js';
import { mergeGeometries } from './vendor/BufferGeometryUtils.js';
import { M, frame } from './build.js';

export const mat = (color, o) => new THREE.MeshStandardMaterial({ color, roughness: .9, side: THREE.DoubleSide, ...o });
export const C = { sand: mat(0xe0d3b6), sandDark: mat(0xb9a581), ochre: mat(0xd8c094), ochreDark: mat(0xa98a5c), cream: mat(0xe9dfc6), olive: mat(0xb3a67f), pilaster: mat(0xcfc292), white: mat(0xf1eee4), sky: mat(0x86a3b0), patina: mat(0x6f7d80), slate: mat(0x474e55), slateLight: mat(0x59626a), grey: mat(0x8f8a80), tile: mat(0x8a5140), stone: mat(0xcfc6b2), stoneDark: mat(0xa79c88), brick: mat(0x9c5641), brickDark: mat(0x7f4636), frame: mat(0xf3efe3), dark: mat(0x2e3338), wood: mat(0x6e5138), green: mat(0x6b8577) };

// Collects parts by material and merges them, so a detailed house stays a handful of meshes
export function kit() {
  const by = new Map(), base = new THREE.Matrix4(), t = new THREE.Matrix4();
  const K = {
    at(x = 0, z = 0, deg = 0, y = 0) { base.makeRotationY(deg * Math.PI / 180).setPosition(x, y, z); return K; },
    geo(m, g, x = 0, y = 0, z = 0) { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); g.applyMatrix4(t.makeTranslation(x, y, z)).applyMatrix4(base); (by.get(m) || by.set(m, []).get(m)).push(g); return K; },
    box(m, w, h, d, x = 0, y = 0, z = 0) { return K.geo(m, new THREE.BoxGeometry(w, h, d), x, y + h / 2, z); },
    cyl(m, r, h, x = 0, y = 0, z = 0, r2 = r, seg = 20) { return K.geo(m, new THREE.CylinderGeometry(r2, r, h, seg), x, y + h / 2, z); },
    // prism: profile [z, y] extruded along x
    prism(m, pts, len, x = 0, y = 0, z = 0) { const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(-p[0], p[1]))), { depth: len, bevelEnabled: false }); g.translate(0, 0, -len / 2); g.rotateY(Math.PI / 2); return K.geo(m, g, x, y, z); },
    // solid between two rectangles: used for hipped and mansard roofs
    loft(m, w, d, w2, d2, h, x = 0, y = 0, z = 0) { const a = w / 2, b = d / 2, c = w2 / 2, e = d2 / 2, v = [[-a,0,b],[a,0,b],[a,0,-b],[-a,0,-b],[-c,h,e],[c,h,e],[c,h,-e],[-c,h,-e]], p = []; [[0,1,5],[0,5,4],[1,2,6],[1,6,5],[2,3,7],[2,7,6],[3,0,4],[3,4,7],[4,5,6],[4,6,7]].forEach(f => f.forEach(i => p.push(...v[i]))); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return K.geo(m, g, x, y, z); },
    hip(m, w, d, rise, x = 0, y = 0, z = 0, over = .7) { const W = w + over * 2, D = d + over * 2, s = Math.min(W, D); return K.loft(m, W, D, W - s + .1, D - s + .1, rise, x, y, z); },
    // gable roof with thin slabs and overhang; the ridge runs along x, or along z when turned
    gable(m, w, d, rise, x = 0, y = 0, z = 0, turned = false, wall = null, over = .8) {
      const L = (turned ? d : w), S = (turned ? w : d) / 2, k = rise / S, mk = (pts, len) => { const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1]))), { depth: len, bevelEnabled: false }); g.translate(0, 0, -len / 2); if (!turned) g.rotateY(Math.PI / 2); return g; };
      if (wall) K.geo(wall, mk([[-S, 0], [0, rise], [S, 0]], L - .1), x, y, z);
      return K.geo(m, mk([[-S - over, -k * over], [0, rise], [S + over, -k * over], [S + over, -k * over + .35], [0, rise + .4], [-S - over, -k * over + .35]], L + over * 2), x, y, z);
    },
    // rows of framed windows on chosen sides (n, s, e, w) of a block
    windows(w, h, d, x, z, { floors = 2, bay = 3, ww = 1.1, wh = 1.7, sides = 'nsew', y = 0, trim = C.frame, band = null, skip = null } = {}) {
      const fh = h / floors; for (const s of sides) { const along = s === 'n' || s === 's', L = along ? w : d, n = Math.max(1, Math.floor((L - 1.2) / bay)), st = L / n, off = (along ? d : w) / 2, sg = s === 's' || s === 'e' ? 1 : -1;
        for (let f = 0; f < floors; f++) { const cy = y + fh * f + fh * .56; for (let i = 0; i < n; i++) { if (skip && skip(s, f, i, n)) continue; const u = -L / 2 + st * (i + .5), put = (m, a, b, c, dy) => along ? K.box(m, a, b, c, x + u, cy + dy - b / 2, z + sg * off) : K.box(m, c, b, a, x + sg * off, cy + dy - b / 2, z + u); put(trim, ww + .4, wh + .4, .22, 0); put(M.glass, ww, wh, .3, 0); put(trim, .1, wh, .36, 0); put(trim, ww + .7, .16, .5, -wh / 2 - .22); }
          if (band && f) along ? K.box(band, w + .2, .25, .3, x, y + fh * f - .1, z + sg * off) : K.box(band, .3, .25, d + .2, x + sg * off, y + fh * f - .1, z); } } return K; },
    // gabled dormer; facing: s, n, e, w
    dormer(wall, roof, x, y, z, side, w = 1.9, h = 2.3, deep = 3) { const turned = side === 'n' || side === 's', sg = side === 's' || side === 'e' ? 1 : -1; if (turned) { K.box(wall, w, h, deep, x, y, z - sg * deep / 2); K.gable(roof, w, deep, w * .4, x, y + h, z - sg * deep / 2, true, wall, .2); K.box(M.glass, w * .6, h * .62, .12, x, y + h * .22, z + sg * .05); } else { K.box(wall, deep, h, w, x - sg * deep / 2, y, z); K.gable(roof, deep, w, w * .4, x - sg * deep / 2, y + h, z, false, wall, .2); K.box(M.glass, .12, h * .62, w * .6, x + sg * .05, y + h * .22, z); } return K; },
    stack(x, y, z, h = 2.4, m = C.brickDark) { return K.box(m, .9, h, .9, x, y, z).box(C.grey, 1.1, .2, 1.1, x, y + h, z); },
    done() { const g = new THREE.Group(); by.forEach((l, m) => { const o = new THREE.Mesh(mergeGeometries(l), m); o.castShadow = o.receiveShadow = true; g.add(o); }); return g; }
  };
  return K;
}
const span = (a, b) => [b - a, (a + b) / 2];

// Hotel Zehnpfund until its side wings were rebuilt: three wings behind a west front, with the belvedere tower (1930 photo)
function zehn(K) {
  const h = 13, W = C.sand, block = (x0, x1, z0, z1, o) => { const [w, x] = span(x0, x1), [d, z] = span(z0, z1); K.box(W, w, h, d, x, 0, z); K.box(C.sandDark, w + .3, 1, d + .3, x, 0, z); K.windows(w, h, d, x, z, { floors: 3, bay: 2.95, wh: 2, band: C.cream, ...o }); return [w, x, d, z]; };
  const [nw, nx, nd, nz] = block(-28.9, 27.7, -33, -17.8, { sides: 'nsew' }), [sw, sx, sd, sz] = block(-28.7, 24.4, 18.9, 34.4, { sides: 'nsew' }), [cw, cx, cd, cz] = block(-28.4, -13.6, -17.8, 18.9, { sides: 'ew' });
  K.gable(C.grey, nw, nd, 4.6, nx, h, nz, false, W, 1.1).gable(C.grey, sw, sd, 4.6, sx, h, sz, false, W, 1.1).gable(C.grey, cw, cd + 14, 4.3, cx, h, cz, true, null, .9);
  // middle gable on the west front, slightly forward, and the low veranda below it
  K.box(W, 3, h, 14, -28.6, 0, 0).windows(3, h, 14, -28.6, 0, { floors: 3, bay: 2.95, wh: 2, sides: 'w', band: C.cream }).gable(C.grey, 17, 14, 4.4, -21.8, h, 0, false, W, 1.1);
  K.box(C.cream, 5, 4, 20, -32.4, 0, 0).loft(C.grey, 6, 21, 1, 19, 1.4, -31.9, 4, 0); for (let i = 0; i < 7; i++) K.box(M.glass, .2, 2.4, 1.9, -34.9, .9, -8.4 + i * 2.8);
  // round-headed attic windows in the three west gables
  for (const z of [nz, 0, sz]) { const x = z ? -28.9 : -30.2; for (const dz of [-1.4, 1.4]) K.box(C.frame, .3, 1.7, 1.2, x, h + .5, z + dz).box(M.glass, .4, 1.4, .8, x, h + .6, z + dz); }
  // dining hall in the courtyard
  { const [w, x] = span(-13.6, 2); K.box(W, w, 8, 16, x, 0, -.5).gable(C.grey, w, 16, 4, x, 8, -.5, false, W); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) K.box(C.frame, 1.9, 5, .3, -11.5 + i * 3.8, 1.5, -.5 + s * 8).box(M.glass, 1.5, 4.6, .4, -11.5 + i * 3.8, 1.7, -.5 + s * 8); K.box(M.glass, .3, 4.6, 6, 2, 1.7, -.5); }
  // white dormers standing on the eaves, one about every 5.9 m
  for (let i = 0; i < 9; i++) { const x = -25.4 + i * 5.85; K.dormer(C.cream, C.grey, x, h - .5, sz + sd / 2 + .1, 's'); K.dormer(C.cream, C.grey, x, h - .5, nz + nd / 2 + .1, 's'); K.dormer(C.cream, C.grey, x, h - .5, nz - nd / 2 - .1, 'n'); if (i > 2) K.dormer(C.cream, C.grey, x, h - .5, sz - sd / 2 - .1, 'n'); if (i % 2) { K.stack(x + 2.5, h + 3, sz - 2, 3); K.stack(x + 2.5, h + 3, nz + 2, 3); } }
  // tower
  K.box(W, 6.4, 20, 6.4, -17, 0, -13).box(C.cream, 7, .5, 7, -17, 16.2, -13).box(C.cream, 7.2, .5, 7.2, -17, 20, -13).loft(C.grey, 8.4, 8.4, .4, .4, 2, -17, 20.5, -13); for (const s of [-1, 1]) for (const o of [-1.9, 0, 1.9]) K.box(M.glass, 1.2, 2.7, .3, -17 + o, 16.9, -13 + s * 3.15).box(M.glass, .3, 2.7, 1.2, -17 + s * 3.15, 16.9, -13 + o);
}
// Today: lower wings without the tower, a broad gable with a small square roof light in the middle, flat annexes (surveyed)
function zehnNow(K) {
  const h = 12.2, W = C.sand, wing = (x0, x1, z0, z1, rise, turned, sides) => { const [w, x] = span(x0, x1), [d, z] = span(z0, z1); K.box(W, w, h, d, x, 0, z).box(C.sandDark, w + .3, 1, d + .3, x, 0, z).windows(w, h, d, x, z, { floors: 4, bay: 2.95, wh: 1.7, sides, band: C.cream }).gable(C.slateLight, w, d, rise, x, h, z, turned, W, .5); };
  wing(-28.8, 26.5, -33.6, -20.9, 2.7, false, 'nsew'); wing(-28.2, 25.8, 18.4, 32, 2.6, false, 'nsew'); wing(-28.5, -17, -26, 24.5, 2.6, true, 'ew');
  K.box(W, 12, 14.5, 14.6, -23, 0, -.6).windows(12, 14.5, 14.6, -23, -.6, { floors: 4, bay: 2.95, wh: 1.9, sides: 'w', band: C.cream }).gable(C.slateLight, 12, 14.6, 3, -23, 14.5, -.6, false, W, .5).loft(C.grey, 5.4, 5.4, .3, .3, 1, -23, 17.5, -.6);
  K.box(W, 18.8, 10.3, 14.6, -7.6, 0, 0).gable(C.slateLight, 18.8, 14.6, 3, -7.6, 10.3, 0, false, W, .4).box(C.cream, 6.4, 7, 13.4, 5, 0, -.8).box(C.grey, 6.8, .3, 13.8, 5, 7, -.8).box(C.cream, 14.3, 3, 10, 22.4, 0, -15.9).box(C.grey, 14.7, .3, 10.4, 22.4, 3, -15.9).box(C.cream, 4.8, 6, 13.4, -31.4, 0, -.7).box(C.slateLight, 5.2, .4, 13.8, -31.4, 6, -.7);
  for (const z of [-7.4, 7.4]) for (let i = 0; i < 4; i++) K.box(C.frame, 1.9, 5, .3, -12.5 + i * 3.8, 1.5, z).box(M.glass, 1.5, 4.6, .4, -12.5 + i * 3.8, 1.7, z); for (let i = 0; i < 4; i++) K.box(M.glass, .2, 3, 1.9, -33.9, 1.6, -5.4 + i * 3.1);
}

// Head office: four storeys, mansard roof with a row of dormers (all three photos)
function admin(K) { // four wings around a yard under a glass roof
  const h = 15.7, wing = (x0, x1, z0, z1, sides, skip) => { const [w, x] = span(x0, x1), [d, z] = span(z0, z1); K.box(C.olive, w, h, d, x, 0, z).box(C.stoneDark, w + .3, 1.6, d + .3, x, 0, z).box(C.pilaster, w + .7, .6, d + .7, x, h - .5, z).windows(w, h - 1, d, x, z, { floors: 4, bay: 2.55, ww: 1.15, wh: 2, sides, y: .8, skip });
    K.loft(C.slate, w + 1, d + 1, w - 1.4, d - 1.4, 3.7, x, h, z); const s = Math.min(w, d) - 1.6; K.loft(C.slateLight, w - 1.2, d - 1.2, Math.max(.2, w - 1.4 - s), Math.max(.2, d - 1.4 - s), 4.7, x, h + 3.7, z); };
  wing(-14, 7.6, -18.3, -8.8, 'n'); wing(-14, 7.6, 5.8, 15.3, 's'); wing(-14, -6.6, -18.3, 15.3, 'w'); wing(2.4, 13.4, -23, 19.7, 'nsew', (s, f, i, n) => s === 'w' && i > 1 && i < n - 2); K.box(M.glass, 9.4, .4, 15, -2.1, 13.6, -1.5).box(C.grey, 9.6, .2, 15.2, -2.1, 13.4, -1.5);
  for (let z = -16.7; z < 15.3; z += 5.1) K.box(C.pilaster, .8, h - 1.6, .8, -14, 1.2, z); for (const x of [-13.6, -8.2, -3.1, 2]) for (const z of [-18.4, 15.4]) K.box(C.pilaster, .8, h - 1.6, .5, x, 1.2, z); for (let z = -22.7; z < 19.7; z += 7) K.box(C.pilaster, .5, h - 1.6, .8, 13.5, 1.2, z);
  for (let i = 0; i < 11; i++) K.dormer(C.white, C.slate, -14.4, h + .8, -15.8 + i * 2.85, 'w', 1.3, 1.6, 2.2); for (let i = 0; i < 14; i++) K.dormer(C.white, C.slate, 13.9, h + .8, -20.8 + i * 2.95, 'e', 1.3, 1.6, 2.2); for (let i = 0; i < 5; i++) { K.dormer(C.white, C.slate, -11.6 + i * 3.1, h + .8, 15.8, 's', 1.3, 1.6, 2.2); K.dormer(C.white, C.slate, -11.6 + i * 3.1, h + .8, -18.8, 'n', 1.3, 1.6, 2.2); } for (const x of [6, 9.8]) { K.dormer(C.white, C.slate, x, h + .8, 20.2, 's', 1.3, 1.6, 2.2); K.dormer(C.white, C.slate, x, h + .8, -23.5, 'n', 1.3, 1.6, 2.2); }
  K.box(C.stone, 4.4, 4.2, 1.4, -4.6, 0, 15.7).box(C.dark, 2.2, 3.2, .3, -4.6, 0, 16.4);
}

// Bennighaus house, the museum: low and white, with steep grey roofs in an L (1985 and 1994 photos)
function museum(K) { // a tall front house, two lower wings behind it and a small pavilion in the yard
  const house = (x0, x1, z0, z1, h, rise, turned, sides) => { const [w, x] = span(x0, x1), [d, z] = span(z0, z1); K.box(C.white, w, h, d, x, 0, z).box(C.stoneDark, w + .3, .7, d + .3, x, 0, z).windows(w, h, d, x, z, { floors: h > 6 ? 2 : 1, bay: 2.9, ww: 1.1, wh: 1.7, sides }).gable(C.grey, w, d, rise, x, h, z, turned, C.white, .4); };
  house(-.4, 10.8, -15.9, -5.2, 6.8, 4.8, true, 'nse'); house(-16.4, -.4, -16, -5.8, 4.3, 4.6, false, 'ns'); house(-16.4, -10, -16, 10.6, 4.8, 2.6, true, 'wse'); K.box(C.white, 9.6, 3.7, 2.6, -5.2, 0, -4.6).box(C.grey, 9.8, .3, 2.8, -5.2, 3.7, -4.6);
  K.box(C.white, 8.2, 4.8, 8.6, -4.2, 0, 1.2).windows(8.2, 4.8, 8.6, -4.2, 1.2, { floors: 1, bay: 2.6, ww: 1.1, wh: 1.7, sides: 'swe' }).loft(C.grey, 9, 9.4, .2, .2, 3.1, -4.2, 4.8, 1.2); K.stack(5.2, 10.6, -13, 2).stack(-9, 7.6, -11, 2.4).box(C.wood, 1.5, 2.5, .3, 5.2, 0, -5);
}

const pointed = (K, m, w, h, d, x, y, z, turned) => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h * .68); s.quadraticCurveTo(w * .42, h * .9, 0, h); s.quadraticCurveTo(-w * .42, h * .9, -w / 2, h * .68); const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 6 }); g.translate(0, 0, -d / 2); if (turned) g.rotateY(Math.PI / 2); K.geo(m, g, x, y, z); };

// Herz-Jesu church: tower to the north with a slate spire and four corner turrets, wide polygonal choir to the south
function church(K) {
  K.box(C.stone, 6.6, 23, 6.6, 0, 0, -13.6).box(C.stoneDark, 7.1, .5, 7.1, 0, 14.6, -13.6).box(C.stoneDark, 7.4, .6, 7.4, 0, 22.7, -13.6);
  for (const a of [-1, 1]) { for (const o of [-1.6, 1.6]) { pointed(K, M.glass, 1.2, 4.2, .3, o, 16.6, -13.6 + a * 3.3); pointed(K, M.glass, 1.2, 4.2, .3, a * 3.3, 16.6, -13.6 + o, true); } for (const b of [-1, 1]) K.cyl(C.stone, .8, 3.4, a * 3.2, 22, -13.6 + b * 3.2, .8, 8).cyl(C.slate, 1, 6.4, a * 3.2, 25.4, -13.6 + b * 3.2, .04, 8); K.cyl(C.stone, 2.3, 10, a * 5.6, 0, -14.2, 2.3, 14).cyl(C.slate, 2.7, 4.2, a * 5.6, 10, -14.2, .05, 14); }
  K.cyl(C.patina, 3.5, 17, 0, 23.3, -13.6, .06, 8).box(C.dark, .14, 2.4, .14, 0, 40, -13.6).box(C.dark, 1.1, .14, .14, 0, 41.4, -13.6);
  K.box(C.stone, 12.4, 11.4, 19, 0, 0, -1).gable(C.slate, 12.4, 19, 7.5, 0, 11.4, -1, true, C.stone, .5).cyl(C.slate, .7, 4.4, 0, 18.7, 10.2, .05, 8); for (const a of [-1, 1]) for (let i = 0; i < 4; i++) { pointed(K, M.glass, 1.6, 6.6, .3, a * 6.2, 2.8, -7 + i * 4.2, true); K.box(C.stoneDark, 1.3, 9, .8, a * 6.6, 0, -9.1 + i * 4.2); }
  const oct = (r, h, rise, z, seg) => { K.cyl(C.stone, r, h, 0, 0, z, r, seg).cyl(C.patina, r + .8, rise, 0, h, z, .1, seg); for (let i = 0; i < seg; i++) { const a = (i + .5) / seg * Math.PI * 2, x = Math.sin(a) * r * Math.cos(Math.PI / seg), zz = z + Math.cos(a) * r * Math.cos(Math.PI / seg); if (zz < z - r * .6) continue; const g = new THREE.BoxGeometry(1.3, h * .5, .3); g.rotateY(a); K.geo(M.glass, g, x, h * .52, zz); const b = i / seg * Math.PI * 2, p = new THREE.BoxGeometry(.8, h * .8, 1.5); p.rotateY(b); K.geo(C.stoneDark, p, Math.sin(b) * r, h * .4, z + Math.cos(b) * r); } };
  oct(10.4, 11.2, 7.6, 11.6, 10); oct(4.6, 11.4, 6, 18.6, 8);
}

// St. Petri: cross plan, octagonal belfry over the crossing and a tall slate spire of about 55 m (1930 photo)
export function petri() {
  const K = kit(), h = 11.2; K.box(C.stone, 26, h, 9.6).gable(C.slateLight, 26, 9.6, 7.5, 0, h, 0, false, C.stone, .6).box(C.stone, 10.4, h, 24.5, .6, 0, 2).gable(C.slateLight, 10.4, 24.5, 7.5, .6, h, 2, true, C.stone, .6);
  for (const [x, z, t] of [[-13, 0, 1], [13, 0, 1], [.6, 14.25, 0]]) { const s = t ? Math.sign(x) : Math.sign(z); for (const o of [-1.5, 0, 1.5]) t ? pointed(K, M.glass, 1, o ? 6 : 7.6, .3, x, 4.8, o, true) : pointed(K, M.glass, 1, o ? 6 : 7.6, .3, x + o, 4.8, z); K.box(C.dark, .12, 1.8, .12, x, 18.8, z).box(C.dark, t ? .12 : .9, .12, t ? .9 : .12, x, 19.9, z); for (const o of [-4.9, 4.9]) t ? K.box(C.stoneDark, 1.2, 9.4, 1, x + s * .4, 0, o) : K.box(C.stoneDark, 1, 9.4, 1.2, x + o, 0, z + s * .4); }
  for (const s of [-1, 1]) for (const x of [-9.5, 9.5]) pointed(K, M.glass, 1.4, 6.6, .3, x, 2.8, s * 4.8);
  K.box(C.stone, 4.6, 4, 3.4, .6, 0, 15.6).gable(C.slateLight, 4.6, 3.4, 3.2, .6, 4, 15.6, true, C.stone, .4); pointed(K, C.wood, 1.8, 3.2, .3, .6, 0, 17.3); K.cyl(C.stone, 4.6, 10.8, .6, 0, -10.6, 4.6, 8).cyl(C.slateLight, 5.2, 7, .6, 10.8, -10.6, .1, 8);
  // crossing tower: square, then octagon with eight small gables, then the spire
  K.box(C.stone, 6.8, 19.4, 6.8).cyl(C.stone, 3.75, 8, 0, 17, 0, 3.75, 8); for (const a of [-1, 1]) for (const b of [-1, 1]) K.cyl(C.stone, .5, 7.5, a * 3.1, 17, b * 3.1, .5, 6).cyl(C.slate, .65, 3, a * 3.1, 24.5, b * 3.1, .03, 6);
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + Math.PI / 8, r = 3.5, tri = new THREE.ExtrudeGeometry(new THREE.Shape([[-1.45, 0], [1.45, 0], [0, 3.4]].map(p => new THREE.Vector2(...p))), { depth: 1.2, bevelEnabled: false }); tri.translate(0, 0, -.8); tri.rotateY(a); K.geo(C.cream, tri, Math.sin(a) * r, 25, Math.cos(a) * r); for (const o of [-.65, .65]) { const w = new THREE.BoxGeometry(.75, 2.6, .3); w.translate(o, 0, 0); w.rotateY(a); K.geo(M.glass, w, Math.sin(a) * r, 21.8, Math.cos(a) * r); } }
  K.cyl(C.slate, 3.8, 29, 0, 25.2, 0, .08, 8).box(C.dark, .14, 2.6, .14, 0, 54, 0).box(C.dark, 1.2, .14, .14, 0, 55.4, 0); return K.done();
}

// Long hall: high nave to the north, broad lower roof to the south, brick west gable with a big gate (1985 and 1994 photos)
function long(K) {
  const L = 105.6, N = -16.2, sec = [[N, 0], [N, 11], [-13.7, 13.9], [-9.4, 16.1], [-6.9, 16.1], [-2.6, 13.8], [.5, 11.5], [9.2, 9.4], [9.2, 0]]; K.prism(C.brick, sec, L); const r = (a, b) => K.prism(C.slate, [a, b, [b[0], b[1] + .3], [a[0], a[1] + .3]], L + 1.2); r([N - .7, 10.4], [-13.7, 13.9]); r([-13.7, 13.9], [-9.4, 16.1]); r([-6.9, 16.1], [-2.6, 13.8]); r([-2.6, 13.8], [.5, 11.5]); r([.5, 11.5], [9.4, 9.35]);
  K.box(M.glass, L - 2, .8, 2.4, 0, 16.1, -8.15).prism(C.slate, [[-10, 16.8], [-8.15, 17.5], [-6.3, 16.8]], L - 1); K.box(C.white, 31, 2.6, 3.2, -30, 10.7, -.6).box(C.sky, 31.4, .3, 3.6, -30, 13.3, -.6);
  // lower parts along the south side
  K.box(C.white, 7.6, 12.2, 15.6, -51.3, 0, 7.8).box(C.sky, 8, .3, 16, -51.3, 12.2, 7.8);
  for (const [x, w, y, z, m] of [[-40.3, 14.4, 5.7, 14.4, C.brick], [-18.2, 29.8, 5.8, 15.2, C.green], [4.8, 16.2, 6, 15, C.brick], [33.1, 40.2, 8.1, 14.5, C.brick]]) { const q = z - 9; K.box(m, w, y, q, x, 0, 9 + q / 2).box(C.slate, w + .4, .35, q + .5, x, y, 9 + q / 2).windows(w, y, q, x, 9 + q / 2, { floors: y > 7 ? 2 : 1, bay: 2.8, ww: 1.4, wh: 1.5, sides: 's' }); }
  for (let i = 0; i < 7; i++) K.box(M.glass, 2.6, .4, 5, 13.6 + i * 6, 10.35, 5);
  K.box(C.dark, .5, 7.4, 6.4, -L / 2, 0, -8).box(C.brickDark, .7, 1, 7.4, -L / 2, 7.4, -8);
  for (let i = 0; i < 17; i++) { const x = -49.6 + i * 6.2; K.box(C.brickDark, .8, 10.8, .5, x - 3.1, 0, N - .2).box(C.frame, 3, 3.4, .3, x, 5, N).box(M.glass, 2.6, 3, .4, x, 5.2, N); }
}

// North-west corner of the works as on the 1930 photo: villa with arcades, timber-framed cottage, hall with striped skylights, works wall
export function corner1930() {
  const K = kit(), arch = (x, y, z, w, hh) => { pointed(K, C.frame, w + .4, hh + .3, .25, x, y - .1, z); pointed(K, M.glass, w, hh, .4, x, y, z); };
  K.at(-97, -59.5, -15); K.box(C.cream, 8, 11.5, 15, 0, 0, 0).gable(C.slateLight, 8, 15, 3.6, 0, 11.5, 0, true, C.cream).box(C.cream, 6.4, 8.6, 13, -7, 0, .6).gable(C.slateLight, 6.4, 13, 2.6, -7, 8.6, .6, true, C.cream).box(C.cream, 6.4, 8.2, 13, 7, 0, .6).gable(C.grey, 6.4, 13, 2.6, 7, 8.2, .6, true, C.cream);
  for (const y of [.8, 4.4, 8]) for (const x of [-2.6, 0, 2.6]) arch(x, y, 7.5, 1.5, 2.6); for (const y of [.8, 4.6]) for (const s of [-1, 1]) for (const x of [-2, 0, 2]) arch(s * 7 + x, y, 7.1, 1.3, 2.5); K.windows(20.4, 8.2, 13, 0, .6, { floors: 2, bay: 3, sides: 'nwe' });
  K.at(-76.5, -46.5, -10); K.box(C.white, 7.4, 4.6, 11).gable(C.slate, 7.4, 11, 4, 0, 4.6, 0, true, C.white, 1.1).windows(7.4, 4.6, 11, 0, 0, { floors: 1, bay: 2.3, wh: 1.8 }); for (const x of [-3.6, -1.2, 1.2, 3.6]) K.box(C.wood, .2, 4.6, .2, x, 0, 5.55); for (const y of [.1, 2.4, 4.5]) K.box(C.wood, 7.4, .2, .2, 0, y, 5.55); arch(0, 5.4, 5.5, .9, 1.6);
  K.at(-54.3, -58.5, -7.6); K.box(C.white, 18, 7, 64).gable(C.slate, 18, 64, 5, 0, 7, 0, true, C.white, .8);
  for (let i = 0; i < 13; i++) for (const s of [-1, 1]) { const q = new THREE.BoxGeometry(8.4, .3, 2); q.rotateZ(-s * Math.atan2(5, 9)); K.geo(C.frame, q, s * 4.7, 9.95, -28.5 + i * 4.75); }
  for (let i = 0; i <= 6; i++) K.box(C.wood, .25, 7 + 5 * (1 - Math.abs(i - 3) / 3), .25, -9 + i * 3, 0, 32.1); for (const y of [0, 3.4, 6.8]) K.box(C.wood, 18, .25, .25, 0, y, 32.1); for (let i = 0; i <= 16; i++) for (const s of [-9.05, 9.05]) K.box(C.wood, .25, 7, .25, s, 0, -32 + i * 4); K.box(C.dark, 4, 4.4, .4, -3, 0, 32.1);
  K.at(-82, -33, -18); K.box(C.cream, 97, 2.4, .5).box(C.grey, 97.4, .25, .9, 0, 2.4, 0); return K.done();
}

const make = { zehn, admin, museum, church, long }, NOW = { zehn: [zehnNow, 2019], museum: [() => {}, 2019] }; // buildings that look different today, and from when on
export const detailed = id => id in make;
export function house(b) {
  const g = new THREE.Group(), draw = f => { const K = kit(); f(K); return K.done(); }, none = () => new THREE.Group(), shell = new THREE.Group(), old = draw(make[b.id]); frame(g, b); shell.add(old); g.add(shell); g.userData = { b, shell, cut: none(), back: none(), stacks: none() };
  if (NOW[b.id]) { const [f, from] = NOW[b.id], now = draw(f); shell.add(now); (g.userData.year = y => { now.visible = y >= from; old.visible = y < from; })(2026); } return g;
}
