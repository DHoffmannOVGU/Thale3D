// Tierpark Hexentanzplatz, a first model. Fetched after the first picture (sights.js).
// Known: grounds, eight enclosures, paths, benches, wolf deck (OpenStreetMap); what the aerial photo of 29 May 2026 shows between the trees:
// bear forest with its trench and pond, aviaries, cages, playground and pavilion; heights of the huts (surface model and 3D buildings of the state).
// mapped points name who lives where: small owls, Ural, snowy and eagle owl, ravens, storks, marten, raccoon dog, otters, arctic foxes, wild boar, mouflon.
// Assumed: looks, heights and kind of all fences, wood and colours, the glass at the lynx, outlines of the pens of boar, otters, raccoon dog and snowy owls,
// everything else under dense crowns. Not shown, because the place is not known: raccoons, golden eagles, the birds near the entrance. The animals are in animals-wild.js.
import * as THREE from './vendor/three.js';
import { ground, bands, sheet, std } from './terrain.js';
import { paint } from './sights-kit.js';
import { ZOO, PENS, PATHS, BENCH } from './zoo-data.js';

const WOOD = 0x6f5640, POST = 0x5d4a38, PALE = 0x9c7f5d, STEEL = 0x767d80, STONE = 0x9a9284, GREY = 0x6b7075, TILE = 0xa9533c, GLASSY = 0xb8c6c6;
const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]), ring = (x, z, r, n, a0 = 0) => Array.from({ length: n }, (_, i) => [x + r * Math.cos(a0 + i / n * 2 * Math.PI), z + r * Math.sin(a0 + i / n * 2 * Math.PI)]);
const rect = (x, z, w, d, deg) => { const c = Math.cos(deg / 180 * Math.PI), s = Math.sin(deg / 180 * Math.PI); return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [x + a * w / 2 * c + b * d / 2 * s, z - a * w / 2 * s + b * d / 2 * c]); };
const high = P => Math.max(...P.map(p => ground(...p)));

// Wire mesh: one picture of 1 m by 1 m with diagonal wires, see-through; from afar it fades into a light veil
function wire(color, opacity) {
  const n = 128, c = document.createElement('canvas'), q = c.getContext('2d'); c.width = c.height = n; q.strokeStyle = '#fff'; q.lineWidth = 2.6; const s = n / 8; for (let i = -8; i <= 16; i++) { q.beginPath(); q.moveTo(i * s, 0); q.lineTo(i * s + n, n); q.moveTo(i * s, 0); q.lineTo(i * s - n, n); q.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return new THREE.MeshStandardMaterial({ color, map: t, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, roughness: .7 });
}
// Collects faces of mesh: a, b, c, d in space, with the picture running in metres
function nets(m) {
  const P = [], U = []; return { quad(a, b, c, d) { const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), h = Math.hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2]), u = [[0, 0], [l, 0], [l, h], [0, h]]; [a, b, c, a, c, d].forEach(p => P.push(...p)); [0, 1, 2, 0, 2, 3].forEach(i => U.push(...u[i])); return this; },
    done() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.computeVertexNormals(); const o = new THREE.Mesh(g, m); o.renderOrder = 4; return o; } };
}

export function zoo() {
  const K = paint(), N = nets(wire(0xa9b0ae, .8)), G = nets(wire(0x4f7a6c, .95)), rn = (s => () => (s = s * 16807 % 2147483647) / 2147483647)(77), flat = [], pane = nets(new THREE.MeshStandardMaterial({ color: 0xcfe2e4, transparent: true, opacity: .22, depthWrite: false, side: THREE.DoubleSide, roughness: .1 }));
  // a fence on posts along a line; skip: [x, z, r] leaves a gap there; lean: overhang inwards against climbing
  const fence = (P, h, { closed = true, step = 3, post = POST, rail = false, skip = null, thick = .14, net = N } = {}) => {
    (closed ? P : P.slice(1)).forEach((q, i) => { const a = P[i], b = closed ? P[(i + 1) % P.length] : q, n = Math.max(1, Math.round(dist(a, b) / step)); let p = null;
      for (let k = 0; k <= n; k++) { const x = a[0] + (b[0] - a[0]) * k / n, z = a[1] + (b[1] - a[1]) * k / n, y = ground(x, z), o = [x, y, z]; if (skip && Math.hypot(x - skip[0], z - skip[1]) < skip[2]) { p = null; continue; } if (k < n || !closed) K.bar(post, [x, y - .4, z], [x, y + h + .1, z], thick);
        if (p) { net.quad(p, o, [x, y + h, z], [p[0], p[1] + h, p[2]]); K.bar(rail ? post : STEEL, [p[0], p[1] + h, p[2]], [x, y + h, z], rail ? .1 : .035); if (rail) K.bar(post, [p[0], p[1] + h * .5, p[2]], [x, y + h * .5, z], .08); } p = o; } });
  };
  // an aviary: frame and mesh on every side and on top; peak: height of a pointed roof above the sides
  const cage = (P, h, { peak = 0, frame = STEEL, net = N, foot = STONE, w = .1, base = .3 } = {}) => {
    const y = high(P), m = [0, 1].map(k => P.reduce((s, p) => s + p[k], 0) / P.length), top = [m[0], y + h + peak, m[1]]; K.walls(P, y, y + base, { c: foot }, -1.2);
    P.forEach((p, i) => { const q = P[(i + 1) % P.length], a = [p[0], y + base, p[1]], b = [q[0], y + base, q[1]], c = [q[0], y + h, q[1]], d = [p[0], y + h, p[1]]; K.bar(frame, a, d, w).bar(frame, d, c, w); net.quad(a, b, c, d); if (peak) K.bar(frame, d, top, w); net.quad(d, c, top, top); if (dist(p, q) > 4) { const e = [(a[0] + b[0]) / 2, y + base, (a[2] + b[2]) / 2]; K.bar(frame, e, [e[0], y + h, e[2]], w * .8); } }); return y; };
  const hut = (x, z, w, d, h, deg, c = WOOD, roof = GREY, rise = 0, rows = []) => { const P = rect(x, z, w, d, deg), y = high(P); K.at().walls(P, y, y + h, { c, rows }, -1.5); if (rise) K.at(x, y + h, z, deg).gable(roof, w, d, rise, 0, 0, 0, { wall: c, over: .4 }).at(); else K.slab(roof, rect(x, z, w + .6, d + .6, deg), y + h, y + h + .16); return y; };
  const log = (a, b, r = .16, up = r) => K.bar(PALE, [a[0], ground(...a) + up, a[1]], [b[0], ground(...b) + up, b[1]], r * 2);
  const rock = (x, z, r, c = STONE) => { const g = new THREE.IcosahedronGeometry(r, 1), a = g.attributes.position, s = rn() * 9; for (let i = 0; i < a.count; i++) { const k = .8 + .3 * Math.sin(a.getX(i) / r * 3 + s) * Math.cos(a.getZ(i) / r * 4 + s); a.setXYZ(i, a.getX(i) * k, a.getY(i) * k * .7, a.getZ(i) * k); } return K.geo(c, g, x, ground(x, z) + r * .2, z, [0, s, 0]); };
  const area = (P, c, up = .1) => flat.push(sheet(P, std(c, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), up, 3));

  /* ---------- grounds, enclosures, benches ---------- */
  fence(ZOO, 1.9, { step: 4, post: STEEL, thick: .07, skip: [-1118, 1318, 17] });
  for (const k of ['fallow', 'red']) fence(PENS[k], 2, { step: 4 }); fence(PENS.roe, 1.7, { step: 4 }); fence(PENS.fox, 2.2, { rail: true }); cage(PENS.owl, 3.2, { frame: POST, foot: WOOD, w: .13 });
  for (const [x, z] of BENCH) { const y = ground(x, z), a = Math.atan2(1290 - z, -1330 - x) * 180 / Math.PI; K.at(x, y, z, 90 - a).box(PALE, 1.6, .07, .42, 0, .42).box(PALE, 1.6, .34, .06, 0, .56, -.24).box(POST, .1, .42, .36, -.6).box(POST, .1, .42, .36, .6).at(); }

  /* ---------- wolves: fence and the deck in the middle, reached over a bridge of 15 m ---------- */
  fence(PENS.wolf, 2.8, { skip: [-1536.4, 1249, 1.6] });
  { const A = [-1536.4, 1249], B = [-1534.6, 1234.5], P = [[-1530.6, 1235.2], [-1538, 1233.2], [-1537, 1228.8], [-1529.6, 1230.6]], y = high([...P, A, B]) + 1.9, side = (p, s) => [p[0] + s * .95, p[1] + s * .12]; K.slab(PALE, P, y - .22, y);
    K.quad(PALE, ...[side(A, -1), side(A, 1), side(B, 1), side(B, -1)].map(p => [p[0], y, p[1]])); for (const s of [-1, 1]) { K.bar(WOOD, [side(A, s)[0], y - .15, side(A, s)[1]], [side(B, s)[0], y - .15, side(B, s)[1]], .14, .28); K.bar(WOOD, [side(A, s)[0], y + 1.1, side(A, s)[1]], [side(B, s)[0], y + 1.1, side(B, s)[1]], .1); }
    for (let i = 0; i <= 6; i++) { const t = i / 6, p = [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t]; for (const s of [-1, 1]) { const q = side(p, s); K.bar(WOOD, [q[0], i % 2 ? y - .2 : ground(...q) - .4, q[1]], [q[0], y + 1.1, q[1]], .12); } }
    P.forEach((p, i) => { const q = P[(i + 1) % 4]; K.bar(WOOD, [p[0], ground(...p) - .4, p[1]], [p[0], y + 2.4, p[1]], .18); if (i) { K.bar(WOOD, [p[0], y + 1.1, p[1]], [q[0], y + 1.1, q[1]], .1).bar(WOOD, [p[0], y + .55, p[1]], [q[0], y + .55, q[1]], .07); } });
    K.at(-1533.8, y + 2.4, 1232, -14).gable(GREY, 7.6, 4.8, 1, 0, 0, 0, { wall: WOOD, over: .4 }).at(); // the survey has a roof 4.3 m above the ground
    for (let i = 0; i < 6; i++) { const z = 1249.4 + i * .75; K.box(PALE, 1.9, .12, .5, -1536.5, y - .3 - i * .32, z); } }
  hut(-1487.3, 1198.6, 5, 5, 2.6, 7, WOOD, 0xd9dcda);
  for (const [x, z, r] of [[-1528, 1222, .9], [-1507, 1240, 1.1], [-1509, 1242, .7], [-1498, 1225, .8], [-1541, 1243, .9]]) rock(x, z, r); log([-1524, 1245], [-1517, 1241], .22); log([-1501, 1214], [-1495, 1219], .18);

  /* ---------- bear forest: trench under the visitors' path, pond, trunks, bear house ---------- */
  { const W = [[-1282, 1433.5], [-1277, 1431.8], [-1273, 1434.5], [-1250, 1448.8], [-1249.6, 1457]], B = PENS.bear, up = p => { const m = [0, 1].map(k => B.reduce((s, q) => s + q[k], 0) / B.length), l = dist(p, m); return ground(p[0] + (p[0] - m[0]) / l * 1.6, p[1] + (p[1] - m[1]) / l * 1.6); }; // height of the path beside the wall
    for (let i = 1; i < W.length; i++) { const a = W[i - 1], b = W[i], n = Math.ceil(dist(a, b) / 2); for (let k = 0; k < n; k++) { const at = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], p = at(k / n), q = at((k + 1) / n), y = up(p) + .1, v = up(q) + .1; K.quad(k % 2 ? 0x7d6a55 : 0x86725c, [p[0], y - 4, p[1]], [q[0], v - 4, q[1]], [q[0], v, q[1]], [p[0], y, p[1]]);
        K.bar(WOOD, [p[0], y - .2, p[1]], [p[0], y + 1.15, p[1]], .13).bar(WOOD, [p[0], y + 1.15, p[1]], [q[0], v + 1.15, q[1]], .14, .1).bar(WOOD, [p[0], y + .6, p[1]], [q[0], v + .6, q[1]], .07); } }
    fence([[-1249.6, 1457], ...B.slice(5), [-1282, 1433.5]], 2.7, { closed: false, step: 2.8, post: STEEL });
    // pond with its ring of boulders; the water lies level on the measured ground
    const C = [-1271.5, 1453.6], y = ground(...C) + .22; K.cyl(0x2f4a48, 4.3, .5, C[0], y - .45, C[1], 4.3, 26); ring(...C, 4.9, 19).forEach(([x, z], i) => rock(x, z, .55 + (i * 7 % 5) * .11, i % 3 ? STONE : 0xb1a996)); for (let i = 0; i < 9; i++) rock(-1279 - rn() * 3, 1452 + rn() * 9, .5 + rn() * .6);
    log([-1264.5, 1490], [-1278, 1495.6], .3); log([-1277.5, 1496.5], [-1273.6, 1503], .22); log([-1279, 1493], [-1283, 1486], .2); for (let i = 0; i < 26; i++) rock(-1283 + rn() * 6, 1493 + rn() * 12, .25 + rn() * .45, 0xb5ab98); // fallen trunks and the heap of stones around them
    area([[-1270, 1461], [-1263, 1459], [-1260.5, 1464], [-1265, 1471], [-1270, 1476], [-1272, 1470]], 0xa99a72); area([[-1331, 1495.5], [-1326.5, 1493.8], [-1305.8, 1501.8], [-1309.6, 1512], [-1322.8, 1508]], 0xc3ab86);
    // bear house (ridge measured) with two sandy yards, and the hut on the eastern side with its barred yard
    hut(-1328, 1503.7, 9.6, 5, 3.7, -25, 0xb3a68f, 0x6a7178, .75, [{ y: .3, h: 2, w: 1.3, bay: 3, trim: STEEL, door: 0x4b4f52 }]); fence([[-1329.5, 1493], [-1305.5, 1501.5], [-1309.5, 1512.5], [-1322.5, 1508]], 2.7, { closed: false, step: 2.4, post: STEEL }); fence([[-1320.3, 1496.3], [-1322.8, 1501.4]], 2.7, { closed: false, step: 2, post: STEEL });
    hut(-1249.2, 1471.6, 8, 9, 3, -25, 0x8d8576, 0x55595d, 0, [{ y: .2, h: 2, w: 1.2, bay: 3.4, trim: STEEL, door: 0x4b4f52 }]); cage(rect(-1248.4, 1464.4, 6, 4.4, -25), 3, { frame: 0x555b5e }); cage([[-1254.6, 1474.6], [-1248, 1478.6], [-1251, 1484.4], [-1258.4, 1483.6]], 3.5, { frame: 0x555b5e }); }

  /* ---------- lynx hill, wildcats ---------- */
  { const L = PENS.lynx; fence(L, 3.2, { skip: [-1326, 1389.8, 3.4] }); const a = [-1330.6, 1388.6], b = [-1322.8, 1392]; for (let i = 0; i < 4; i++) { const at = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], p = at(i / 4), q = at((i + 1) / 4), y = ground(...p), v = ground(...q); pane.quad([p[0], y, p[1]], [q[0], v, q[1]], [q[0], v + 2.6, q[1]], [p[0], y + 2.6, p[1]]); for (const [e, h] of [[p, y], [q, v]]) K.bar(WOOD, [e[0], h - .4, e[1]], [e[0], h + 3.1, e[1]], .18); K.bar(WOOD, [p[0], y + 2.7, p[1]], [q[0], v + 2.7, q[1]], .2); }
    hut(-1331.8, 1428.7, 8.3, 5.6, 2.6, 34, WOOD, 0x7b828a); for (let i = 0; i < 16; i++) rock(-1323 + (rn() - .5) * 11, 1404 + (rn() - .5) * 9, .6 + rn() * 1.1, i % 2 ? STONE : 0x877f70); log([-1322, 1413], [-1315, 1409], .25); log([-1330, 1411], [-1326, 1417], .2); log([-1318, 1400], [-1323, 1408], .22, 1);
    // half-round pergola beside it, with sand
    area([[-1323.5, 1382.5], [-1317.5, 1381], [-1312, 1388], [-1313, 1391], [-1317, 1392], [-1322.5, 1390.5]], 0xc9b593); const R = ring(-1319.6, 1389, 3.3, 24), y = ground(-1319.6, 1389); for (let i = 0; i < 12; i++) { const p = R[i], q = R[i + 1], m = [-1319.6, 1389]; K.bar(WOOD, [p[0], y - .3, p[1]], [p[0], y + 2.5, p[1]], .1).bar(WOOD, [p[0], y + 2.5, p[1]], [q[0], y + 2.5, q[1]], .1).bar(WOOD, [p[0], y + 2.5, p[1]], [p[0] + (m[0] - p[0]) * .45, y + 2.7, p[1] + (m[1] - p[1]) * .45], .07); } }
  { const F = [[-1413.7, 1369.2], [-1408.9, 1361.8], [-1392.3, 1368.8], [-1396.3, 1381.3]]; cage(PENS.wildcat, 2.4, { frame: 0x5f6668, w: .08 }); cage(F, 2.6, { frame: 0x596063, w: .13 }); const mid = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; for (const t of [.22, .4, .78]) { const p = mid(F[0], F[3], t), q = mid(F[1], F[2], t), y = high(F); N.quad([p[0], y, p[1]], [q[0], y, q[1]], [q[0], y + 2.6, q[1]], [p[0], y + 2.6, p[1]]); K.bar(0x596063, [p[0], y + 2.6, p[1]], [q[0], y + 2.6, q[1]], .12); } hut(-1397, 1377.6, 1.6, 1.4, 1.1, 20, PALE, 0xd9dcda); log([-1404, 1366], [-1400, 1372], .14, .8); }

  /* ---------- wild boar, otters, raccoon dog, owls: places mapped, outlines assumed ---------- */
  fence([[-1339, 1328.5], [-1350, 1356.5], [-1330, 1370], [-1311, 1374], [-1296, 1372], [-1288, 1362]], 1.5, { closed: false, step: 3, rail: true }); area([[-1308, 1350], [-1299, 1351], [-1289.5, 1358], [-1292, 1366], [-1301, 1369], [-1311, 1366], [-1320, 1370], [-1330, 1364], [-1322, 1359]], 0x7a6248); K.cyl(0x4a3d2e, 1.9, .3, -1301, ground(-1301, 1355) - .2, 1355, 1.9, 16); log([-1322, 1352], [-1317, 1349.5], .24);
  { const O = [[-1294, 1407.5], [-1283.5, 1406.5], [-1280.5, 1415], [-1284, 1426.5], [-1297.5, 1433], [-1302.5, 1426], [-1293.5, 1419]]; fence(O, 1.4, { step: 2.2, rail: true }); fence([[-1293.5, 1419], [-1284, 1426.5]], 1.4, { closed: false, step: 2.2, rail: true }); // two pens, joined by a tunnel nobody sees
    for (const [x, z, r] of [[-1289.5, 1415.2, 1.5], [-1297.6, 1428.8, 1.3]]) { const y = ground(x, z); K.cyl(0x34504c, r, .3, x, y - .16, z, r, 20); ring(x, z, r + .35, 11).forEach(([a, b], i) => rock(a, b, .3 + (i % 3) * .07)); } log([-1286.5, 1421.5], [-1284, 1418.5], .15); }
  cage(rect(-1383.5, 1374.7, 10, 5, -46), 2.3, { frame: 0x5f6668, w: .08 }); cage(rect(-1371.6, 1381.9, 5.2, 4, -30), 2.6, { frame: POST, foot: WOOD, w: .11 }); rock(-1371.6, 1382, .75);
  hut(-1352.3, 1254.8, 9.6, 4.2, 2.6, -54, WOOD, 0xb5a08c); { const P = rect(-1354.9, 1256.7, 9.6, 2.2, -54); const y = cage(P, 2.5, { frame: POST, foot: WOOD, w: .1 }); for (let i = 1; i < 5; i++) { const at = (a, b) => [a[0] + (b[0] - a[0]) * i / 5, a[1] + (b[1] - a[1]) * i / 5], p = at(P[0], P[1]), q = at(P[3], P[2]); K.quad(PALE, [p[0], y, p[1]], [q[0], y, q[1]], [q[0], y + 2.5, q[1]], [p[0], y + 2.5, p[1]]); } } // five small owls, one compartment each
  for (const [x, y, z, a] of [[-1357.2, 1.5, 1253.4, 1], [-1356.1, 1.5, 1255, 1], [-1354.9, 1.5, 1256.7, 1], [-1350.6, 1.6, 1394.6, -.5], [-1277.4, 2, 1385.9, -.4], [-1248.6, 1.4, 1464.3, .6]]) { const g = ground(x, z) + y - .05, c = Math.cos(a) * .7, s = Math.sin(a) * .7; K.bar(PALE, [x - c, g, z - s], [x + c, g, z + s], .09).bar(PALE, [x + c * .8, g - y - .2, z + s * .8], [x + c * .8, g, z + s * .8], .08); } // perches

  /* ---------- aviaries traced from the photo ---------- */
  cage([[-1277.3, 1378.8], [-1271.2, 1382.3], [-1271.5, 1389.8], [-1276.2, 1392.5], [-1283.5, 1388.2], [-1283.5, 1382.1]], 3.9, { net: G, frame: 0x3f5a50, peak: .5 }); cage([[-1275.7, 1375.8], [-1271.7, 1371], [-1267.5, 1376.7], [-1271, 1382.1]], 3.6, { frame: 0x4d5558 }); log([-1280, 1385], [-1274, 1387], .1, 1.9); log([-1273, 1375], [-1269.6, 1377.5], .09, 1.8);
  area([[-1473, 1312], [-1460, 1304.5], [-1444.5, 1315.5], [-1440, 1326], [-1448, 1336], [-1456, 1338], [-1466, 1330]], 0xb39a7c); for (const [x, z, r] of [[-1461.9, 1317.5, 3.9], [-1450.2, 1326.5, 4.2], [-1460, 1327.9, 3.3]]) { const y = cage(ring(x, z, r, 10, .3), 2.6, { peak: 1.8, frame: 0xdfe3e1, foot: 0xb5b2a9, base: .5 }); K.cyl(0xdfe3e1, .3, .35, x, y + 4.35, z, .1, 8).bar(PALE, [x - r * .5, y + 1.7, z], [x + r * .5, y + 2, z + .6], .12); } // three round ones, new since August 2024: probably the aviaries of October 2025 for chipmunks and pheasants
  { const P = [[-1442.9, 1344.2], [-1438.3, 1340.8], [-1435.8, 1349.2], [-1439.2, 1353.3], [-1444.2, 1349.6]]; cage(P, 2.9, { frame: 0xc9d0ce, w: .13 }); const y = high(P); K.slab(GLASSY, [[-1441.4, 1343.2], [-1438.3, 1340.8], [-1436.4, 1343.6], [-1439.8, 1346.4]], y + 2.9, y + 3); hut(-1431, 1349.8, 7.6, 4, 2.6, -31, PALE, 0xa3917a); }
  hut(-1422, 1362.4, 1.6, 2, 1.7, -20, PALE, 0xe3e6e4); hut(-1287.2, 1410.3, 4, 3.8, 2.6, 28, WOOD, 0x71777c);

  /* ---------- entrance, petting yards with barn, kiosk ---------- */
  const rows = [{ y: .9, h: 1.2, w: 1.3, bay: 2.6, trim: 0xe9e2d0 }]; hut(-1133, 1308, 12.6, 3.8, 2.6, -30, WOOD, 0x7a5f50, 0, rows); hut(-1123.4, 1311.6, 6, 11, 2.9, -32, WOOD, 0x73675f, 0, rows);
  { const x = -1120.3, z = 1319.6, y = ground(x, z), Q = rect(x, z, 4.6, 4.6, -30); Q.forEach((p, i) => { const q = Q[(i + 1) % 4]; K.bar(0xe9e2d0, [p[0], y - .3, p[1]], [p[0], y + 2.4, p[1]], .1); K.tri(0xe39a94, [p[0], y + 2.4, p[1]], [q[0], y + 2.4, q[1]], [x, y + 3.5, z]); }); }
  // petting yards: three, with fences as on the photo, around the eight-sided barn of 2016
  fence([[-1191.7, 1427.5], [-1191.7, 1421.1], [-1183.6, 1415.6], [-1178.3, 1416.1], [-1163.6, 1428.3], [-1166.4, 1432.2]], 1.1, { closed: false, step: 2.2, rail: true, thick: .1 }); fence([[-1183.6, 1415.6], [-1176.6, 1427.4]], 1.1, { closed: false, step: 2.2, rail: true, thick: .1 }); fence([[-1191.7, 1427.5], [-1180, 1431.4]], 1.1, { closed: false, step: 2.2, rail: true, thick: .1 });
  area([[-1191.7, 1421.1], [-1183.6, 1415.6], [-1178.3, 1416.1], [-1163.6, 1428.3], [-1165, 1431.7], [-1180.2, 1431.7], [-1192.8, 1427.2]], 0xd8c49a); area([[-1203.3, 1437], [-1195, 1430.5], [-1184, 1433], [-1181, 1440], [-1186, 1447.5], [-1193.3, 1449], [-1209.4, 1450.6]], 0xcdb795);
  { const P = [[-1174.4, 1427.4], [-1169.4, 1428], [-1166.6, 1432.4], [-1167.2, 1438.4], [-1171.4, 1442.4], [-1176.7, 1441.7], [-1180.3, 1437.4], [-1179.6, 1431.2]], m = [-1173.2, 1434.9], y = high(P); P.forEach((p, i) => { const q = P[(i + 1) % 8], o = (e, h) => [m[0] + (e[0] - m[0]) * 1.08, y + h, m[1] + (e[1] - m[1]) * 1.08]; K.bar(WOOD, [p[0], y - .5, p[1]], [p[0], y + 2.9, p[1]], .24).tri(TILE, o(p, 2.8), o(q, 2.8), [m[0], y + 5, m[1]]).bar(WOOD, [p[0], y + 1.1, p[1]], [q[0], y + 1.1, q[1]], .14); if (i !== 7 && i !== 3) K.quad(0xe6dcc6, [p[0], y - .4, p[1]], [q[0], y - .4, q[1]], [q[0], y + 2.8, q[1]], [p[0], y + 2.8, p[1]]).bar(WOOD, [p[0], y, p[1]], [q[0], y + 1.1, q[1]], .1); }); K.box(0xdfe6e6, 1.6, .5, 1.6, m[0], y + 4.5, m[1]); } // the barn, half-timbered; ridge measured
  hut(-1190, 1440.3, 8.8, 7.2, 2.8, -38, 0x8a6a4c, 0x4f5357, 2.1, rows); hut(-1172.5, 1412.6, 5, 4.6, 2.5, -42, 0xcdbb9a, TILE, 1.3, rows); hut(-1168.8, 1418, 6.2, 4, 2.5, 38, 0xcdbb9a, TILE, 1.2, rows);
  for (const [x, z] of [[-1202, 1441], [-1199, 1446], [-1204.5, 1446.5], [-1197, 1436]]) { const y = ground(x, z); K.box(PALE, 1.7, .08, .8, x, y + .72, z).box(PALE, 1.7, .07, .3, x, y + .42, z - .75).box(PALE, 1.7, .07, .3, x, y + .42, z + .75).box(POST, .1, .72, 1.4, x - .6, y, z).box(POST, .1, .72, 1.4, x + .6, y, z); }
  log([-1189, 1422], [-1184, 1425], .16); { const x = -1179, z = 1423.6, y = ground(x, z); K.gable(TILE, 2, 2, .5, x, y + 1.7, z, { wall: WOOD, over: .2 }).box(PALE, 1.4, .5, .7, x, y + .5, z); for (const [a, b] of [[-.8, -.8], [.8, -.8], [.8, .8], [-.8, .8]]) K.bar(WOOD, [x + a, y - .2, z + b], [x + a, y + 1.7, z + b], .1); } // hay rack

  // paths: mapped ones, the visitors' path above the bears, the way south and the loop of the minigolf seen on the photo
  const g = K.done(), lane = (w, P) => [w, ...P.flat()], own = [lane(2.4, [[-1113.5, 1302], [-1106, 1305], [-1085, 1305.5], [-1060, 1299.5]]), lane(2.6, [[-1276, 1428], [-1272, 1431.4], [-1249, 1446], [-1244, 1450]]), lane(3.2, [[-1223, 1427], [-1228, 1441], [-1236, 1455], [-1244, 1467.5]]), lane(1.4, [[-1189, 1470], [-1187.6, 1456], [-1182, 1452.4], [-1177, 1453], [-1176, 1461.5], [-1188, 1466]])];
  g.add(N.done(), G.done(), pane.done(), ...flat, bands([...PATHS.map(P => lane(2.4, P)), ...own], std(0xb5a184), .12)); return g;
}
