import * as THREE from './vendor/three.js';
import { OrbitControls } from './vendor/OrbitControls.js';
import { SRC, ERAS, B, STEPS, UI, PHOTOS } from './data.js';
import { HOUSES, NEW, RIVER, RAILS, PARKING, PARK, WESTSIDE, CENTRE, west } from './geo.js';
import { landscape, ground, lift } from './terrain.js';
import { park, landmarks, trees } from './park.js';
import { house, detailed, corner1930 } from './houses.js';
import { dress, skinned, pipes } from './works.js';
import { life as makeLife } from './life.js';
import { early as makeEarly, hammerworks, enamelworks } from './early.js';
import { M, F7, hall, mural, loco, track, ribbon, rng, town, area } from './build.js';
import * as machines from './machines.js';
import { setup } from './prod-kit.js';
import { VIEWS } from './prod-views.js';
import { TOUR, TT, stopHTML } from './tour.js';

const $ = id => document.getElementById(id), root = document.documentElement, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };
let view = 0, lang = store.get('ehw-lang') === 'de' ? 1 : 0, era = 5, sel = null, step = -1, stop = -1, inside = null, certain = false, labelsOn = true, shot = null, mix = 50, wipe = false, hadLabels = true;
const T = k => UI[k][lang];

/* ---------- scene ---------- */
const stage = $('stage'), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(38, 1, 1, 90000);
const ren = new THREE.WebGLRenderer({ antialias: true }); ren.setPixelRatio(Math.min(devicePixelRatio, 2)); ren.shadowMap.enabled = true; ren.shadowMap.type = THREE.PCFSoftShadowMap; ren.shadowMap.autoUpdate = false; ren.localClippingEnabled = true; ren.toneMapping = THREE.ACESFilmicToneMapping; ren.toneMappingExposure = 1.12; stage.prepend(ren.domElement);
ren.domElement.setAttribute('aria-hidden', 'true');
const ctl = new OrbitControls(cam, ren.domElement); ctl.enableDamping = !still; ctl.dampingFactor = .08; ctl.maxPolarAngle = 1.5; ctl.minDistance = 8; ctl.maxDistance = 14000; ctl.zoomToCursor = true;
const hemi = new THREE.HemisphereLight(0xffffff, 0x8a8468, 1.5), sun = new THREE.DirectionalLight(0xfff0d8, 3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .5; scene.add(hemi, sun, sun.target);
function light(x, z, r, dx = .55, dz = .75) { sun.position.set(x + r * dx, r * .95, z + r * dz); sun.target.position.set(x, 0, z); const c = sun.shadow.camera; c.left = c.bottom = -r; c.right = c.top = r; c.near = 1; c.far = r * 3; c.updateProjectionMatrix(); ren.shadowMap.needsUpdate = true; }

const gm = (c, o) => new THREE.MeshStandardMaterial({ color: c, roughness: 1, ...o });
const grass = gm(0x9aa86a), yard = gm(0xa5988a), water = gm(0x5b93ab, { roughness: .25 }), meadow = gm(0xa9b174);
const land = landscape(innerWidth < 760); scene.add(land.g); // terrain.js: hills, river, woods, outer town
const YARD = [[-158,58],[-150,-60],[-112,-150],[-60,-235],[15,-330],[110,-440],[230,-470],[400,-432],[490,-345],[480,-240],[405,-130],[400,5],[150,12],[22,56],[-50,95],[-96,90]];
const site = area(YARD, yard, .06); scene.add(site);
// today's car park; the parked cars are only illustrative
const lot = new THREE.Group(); scene.add(lot);
{ lot.add(area(PARKING, gm(0x85888a), .1)); const rn = rng(2026), spots = [], c = new THREE.Color(), m = new THREE.Matrix4(), q = new THREE.Matrix4(), ux = .157, uz = -.988, ry = Math.atan2(-uz, ux);
  const inP = (x, z, r) => [[r,0],[-r,0],[0,r],[0,-r]].every(k => { let o = false; for (let i = 0, j = PARKING.length - 1; i < PARKING.length; j = i++) { const A = PARKING[i], C = PARKING[j]; if ((A[1] > z + k[1]) !== (C[1] > z + k[1]) && x + k[0] < (C[0] - A[0]) * (z + k[1] - A[1]) / (C[1] - A[1]) + A[0]) o = !o; } return o; });
  for (let r = 0; r < 14; r++) for (let i = 0; i < 100; i++) { const u = i * 2.6, w = -88 + Math.floor(r / 2) * 16 + (r % 2) * 5.2, x = u * ux - w * uz, z = u * uz + w * ux; if (inP(x, z, 5) && Math.hypot(x + 64, z + 138) > 17) spots.push([x, z]); }
  const lines = new THREE.InstancedMesh(new THREE.PlaneGeometry(.18, 4.8).rotateX(-Math.PI / 2), gm(0xf2f2ee), spots.length), parked = spots.filter(() => rn() < .42), body = new THREE.InstancedMesh(new THREE.BoxGeometry(1.8, .85, 4.3), gm(0xffffff, { roughness: .45 }), parked.length), cab = new THREE.InstancedMesh(new THREE.BoxGeometry(1.6, .65, 2.2), gm(0x2b3238, { roughness: .3 }), parked.length), col = [0xf1f1ee, 0x2d3338, 0x8c949a, 0x1f4e8c, 0x9b2a24, 0xc9cdd0];
  q.makeRotationY(ry); spots.forEach(([x, z], i) => { m.copy(q).setPosition(x + ux * 1.3, .16, z + uz * 1.3); lines.setMatrixAt(i, m); });
  parked.forEach(([x, z], i) => { m.copy(q).setPosition(x, .75, z); body.setMatrixAt(i, m); body.setColorAt(i, c.setHex(col[Math.floor(rn() * col.length)])); m.setPosition(x, 1.45, z); cab.setMatrixAt(i, m); });
  body.castShadow = true; lot.add(lines, body, cab); }
const ditch = ribbon([[-172,60],[-138,0],[-116,-70],[-92,-140],[-70,-195]], 3.4, water, .14); scene.add(ditch);

// woods and town
const within = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
HOUSES.splice(0, HOUSES.length, ...HOUSES.filter(P => { const x = P.reduce((s, p) => s + p[0], 0) / P.length, z = P.reduce((s, p) => s + p[1], 0) / P.length; return Math.hypot(x - 485, z + 580) > 45; })); // modelled as the powder metallurgy hall
const mid = HOUSES.map(P => [P.reduce((s, p) => s + p[0], 0) / P.length, P.reduce((s, p) => s + p[1], 0) / P.length]);
const PLACES = B.filter(b => !b.park).map(b => [b.p[0], b.p[1], Math.max(b.wdh[0], b.wdh[1]) * .62]);
const grove = (() => { const rn = rng(1930), l = []; for (let x = -75; x < 260; x += 10) for (let z = 88; z < 400; z += 10) { const X = x + rn() * 7, Z = z + rn() * 7, road = Math.abs(Z - (100 - (X + 40) * .06)) < 7; if (road || west(X, Z) || within(RIVER, X, Z) || within(RIVER, X - 9, Z) || Math.hypot((X + 2) / 50, (Z - 215) / 78) < 1 || Math.hypot(X - 41, Z - 298) < 30 || PLACES.some(p => Math.hypot(p[0] - X, p[1] - Z) < p[2]) || mid.some(p => Math.hypot(p[0] - X, p[1] - Z) < 14)) continue; l.push([X, Z, 9 + rn() * 5]); } return lift(trees(l)); })(); scene.add(grove);
let wild; // trees outside the works; those inside the park give way to the mapped ones
{ const rn = rng(77), n = 1700, tr = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), gm(0x5f7842, { flatShading: true }), n), m = new THREE.Matrix4(), c = new THREE.Color(); let i = 0, guard = 0; const late = [];
  while (i < n && guard++ < 40000) {
    const w = rn() < .45, x = w ? -480 + rn() * 420 : -480 + rn() * 1700, z = w ? -500 + rn() * 1000 : -900 + rn() * 1500;
    if (west(x, z) || within(YARD, x, z) || within(RIVER, x, z) || within(RIVER, x + 7, z) || within(RIVER, x - 7, z) || Math.abs(z - 38) < 40 && x > 0 || B.some(b => !b.f && Math.hypot(b.p[0] - x, b.p[1] - z) < Math.max(b.wdh[0], b.wdh[1]) * .62) || mid.some(p => Math.abs(p[0] - x) < 13 && Math.abs(p[1] - z) < 13)) continue;
    const s = 3 + rn() * 4; m.makeScale(s, s * 1.25, s); m.setPosition(x, ground(x, z) + s * .9, z); tr.setMatrixAt(i, m); if (within(PARK.lawn, x, z)) late.push([i, m.clone()]); tr.setColorAt(i, c.setHSL(.22 + rn() * .06, .3, .3 + rn() * .12)); i++;
  } tr.userData.late = late; tr.count = i; tr.castShadow = true; scene.add(tr); wild = tr; }
// the wooded slope west of the Bode, in every year; the houses there belong to today only
const recent = town([...WESTSIDE, ...CENTRE], gm(0xe8dfcc), gm(0x9b5a45), ground); scene.add(recent);
// today's houses, split into shares that appear one after another
const share = [.04, .09, .3, .7, .9, 1], mw = gm(0xe8dfcc), mr = gm(0x9b5a45), bucket = share.map(() => []);
const estate = []; // the 1930 photo shows open fields north of the Bode, so houses there appear after the war
{ const rn = rng(1862); HOUSES.forEach((P, i) => { const v = rn(); if (mid[i][0] < 600 && mid[i][1] < -430) return estate.push(P); bucket[share.findIndex(s => v <= s)].push(P); }); }
const homes = bucket.map(l => { const g = town(l, mw, mr, ground); scene.add(g); return g; }), fresh = town(NEW, mw, gm(0x7c858a), ground), north = town(estate, mw, mr, ground); scene.add(fresh, north); land.solid.push(...homes, fresh, north); land.leafy.push(grove, wild);

// railways
const main = RAILS.map(l => l.filter(p => p[0] < 1700)).filter(l => l.length > 1);
const rails = [...main.map(l => [1862, 2026, track(l)]), [1908, 1992, track([[-112,-60],[-92,-130],[-66,-198],[3,-279],[69,-395],[188,-540],[310,-675],[378,-785]])], [1874, 1992, track([[120,14],[20,22],[-28,8]])]];
rails.forEach(r => scene.add(r[2]));

// halls
const halls = {}, pick = [], footing = gm(0xa79c88);
function seat(g, w, d, parts = [[w - .4, d - .4, 0, 0]]) { const c = Math.cos(g.rotation.y), s = Math.sin(g.rotation.y), H = [[0,0],[1,1],[1,-1],[-1,1],[-1,-1]].map(([a, b]) => ground(g.position.x + a * w / 2 * c + b * d / 2 * s, g.position.z - a * w / 2 * s + b * d / 2 * c)), lo = Math.min(...H), hi = Math.max(...H); if (hi < .05) return; const y = lo + (hi - lo) * .6, h = y - lo + 1; g.position.y = y; parts.forEach(([a, b, x, z]) => { const f = new THREE.Mesh(new THREE.BoxGeometry(a, h, b), footing); f.position.set(x, .06 - h / 2, z); f.castShadow = f.receiveShadow = true; g.add(f); }); }
B.forEach(b => { const g = b.park ? park(b) : b.id === 'forge' ? hammerworks(b) : b.id === 'enamel0' ? enamelworks(b) : detailed(b.id) ? house(b) : skinned(b.id) ? dress(hall(b), b.id) : hall(b); halls[b.id] = g; if (!b.park && !b.f) seat(g, b.wdh[0], b.wdh[1]); g.traverse(o => { if (o.isMesh) { o.userData.id = b.id; pick.push(o); } }); scene.add(g, g.userData.stacks); });
land.solid.push(halls.zehn, halls.church, halls.chapel, halls.bodetal); land.leafy.push(halls.park.userData.trees);
const { church: marks, tower: waterTower } = landmarks(); scene.add(marks, waterTower); seat(marks.children[0], 26, 32, [[27, 10.4, 0, 0], [11, 32.4, .6, .8]]); seat(waterTower.children[0], 11, 11);
const corner = corner1930(); scene.add(corner);
// the sheet mill's dark cross hall at its east end, and the white west gables with RST's name of about 1994
const front = new THREE.Group(); { const cut = halls.sheet.userData.cut, dark = gm(0x3c4246), white = gm(0xf0efea), s = new THREE.Shape([[-22, 0], [-22, 11], [-11, 16.4], [0, 11], [11, 16.4], [22, 11], [22, 0]].map(p => new THREE.Vector2(...p))), g = new THREE.ExtrudeGeometry(s, { depth: .5, bevelEnabled: false }); g.rotateY(-Math.PI / 2); const f = new THREE.Mesh(g, white); f.position.x = -61; const x = new THREE.Mesh(new THREE.BoxGeometry(36, 14.5, 45), gm(0x5f4a3f)), t = new THREE.Mesh(new THREE.BoxGeometry(37, .8, 46), dark); x.position.set(43.6, 7.25, 0); t.position.set(43.6, 14.8, 0); for (const o of [x, t, f]) o.castShadow = o.receiveShadow = true;
  const c = document.createElement('canvas'); c.width = 256; c.height = 96; const q = c.getContext('2d'); q.fillStyle = '#f0efea'; q.fillRect(0, 0, 256, 96); q.fillStyle = '#2747a5'; q.font = 'bold 84px sans-serif'; q.textAlign = 'center'; q.fillText('RST', 128, 78); const sign = new THREE.Mesh(new THREE.PlaneGeometry(8, 3), new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(c), roughness: 1 })); sign.material.map.colorSpace = THREE.SRGBColorSpace; sign.rotation.y = -Math.PI / 2; sign.position.set(-61.6, 9.5, -10.5); const gate = new THREE.Mesh(new THREE.BoxGeometry(.6, 5, 5.5), dark); gate.position.set(-61.4, 2.5, -2.5); front.add(f, sign, gate); cut.add(x, t, front); }
const wall = mural(); wall.rotation.y = Math.PI / 2; wall.scale.set(.8, .8, 1); wall.position.set(11.1, 4.2, 0); halls.engine.userData.shell.add(wall);
const kuh = loco(); kuh.position.set(9.5, 0, 9); halls.museum.add(kuh);
// filler sheds between the documented halls
const SKIN = { '-38': 'patch', 104: 'darkbox', 258: 'smart', '-164': 'river', '-9': 'steelS', '-83': 'cream', 212: 'cube', 524: 'block' }, bridge = pipes(); scene.add(bridge);
const sheds = [[-38,-42,68,80,9,3,'b',1950,1991],[-164,-88,92,18,7,-116,'a',1970,2026],[104,-222,28,30,9,-100,'b',1912,2006],[-6,14,60,16,13,-126,'b',1950,1991],[258,-380,80,50,10,-96,'a',1970,2026],[132,-292,40,18,7,-20,'c',1912,1992],[60,-300,30,14,7,-50,'c',1912,1992],[84,-262,26,16,6,-20,'c',1912,1992],[272,-160,26,18,7,-100,'c',1912,1992],[210,-128,22,16,6,-100,'c',1912,1969],[300,-300,44,16,7,-10,'c',1912,1992],[250,-300,30,18,7,0,'c',1950,1992],[-100,-104,22,12,7,-102,'c',1912,1949],[-9,-55,70,36,16,-104,'b',1901,1949],[-83,-101,27,16,11.6,-105,'b',1950,1991],[212,-137,20,18,13,-100,'b',1970,2006],[524,-204,78,14,10,-115,'b',1970,2006]].map(s => { const g = hall({ id: 'shed', p: [s[0], s[1]], wdh: s.slice(2, 5), rot: s[5], roof: s[1] < -370 ? 'saw' : s[2] === 68 ? 'gable3' : s[2] === 60 ? 'slate' : 'mon', wall: s[1] < -370 ? 'concrete' : s[2] === 60 ? 'plaster' : 'brick', cert: s[6], floors: s[2] === 60 && s[1] > 0 ? 4 : 1 }); if (SKIN[s[0]]) dress(g, SKIN[s[0]]); g.userData.y = s.slice(7); scene.add(g); return g; });
// roads, vehicles, stock and people; the early works
const life = makeLife([...B.filter(b => !b.park).map(b => [halls[b.id], b.y]), ...sheds.map(g => [g, g.userData.y])]), dawn = makeEarly(); scene.add(life.root, dawn.root);

// machines
// Interiors are built when first opened. They sit on camera layer 1, so the town and its light stay out of the halls.
const inner = {}, HOME = { mill: 'bloom', steel: 'steel', sheet: 'sheet', enamel: 'enamel', vessel: 'vessel', powder: 'powder' };
function interior(k) {
  if (inner[k]) return inner[k]; if (!Object.keys(inner).length) setup(ren);
  const m = machines[k](ren), h = halls[HOME[k]];
  if (k === 'mill') { m.g.position.set(F7.x, 0, F7.z); m.g.rotation.y = F7.r; m.g.scale.x = -1; } else { m.g.position.copy(h.position); m.g.rotation.copy(h.rotation); }
  m.g.traverse(o => o.layers.set(1)); m.g.visible = false; scene.add(m.g); m.g.updateMatrixWorld(true); return inner[k] = m;
}
const roomSky = new THREE.HemisphereLight(0xdfe8f2, 0x6a5a4c, 1.35), roomSun = new THREE.DirectionalLight(0xfff1dc, 1.9); roomSun.castShadow = true; roomSun.shadow.mapSize.set(2048, 2048); roomSun.shadow.bias = -.0004; roomSun.shadow.normalBias = .03;
for (const o of [roomSky, roomSun, roomSun.target]) { o.layers.set(1); scene.add(o); }
const roomFog = new THREE.Fog(0x24282c, 60, 260), roomBack = new THREE.Color(0x1b1e21);
function mood() { ctl.minDistance = inside ? 1.2 : 8; cam.layers.set(inside ? 1 : 0); if (inside) { scene.background = roomBack; scene.fog = roomFog; } else { scene.background = outBack; scene.fog = outFog; } }
let outBack = null, outFog = null;

// smoke, drifting towards the hills as in Fontane's "Cécile"
const puffTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 31); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
const smokeMat = Array.from({ length: 7 }, (_, i) => new THREE.SpriteMaterial({ map: puffTex, color: 0x8c8782, transparent: true, depthWrite: false, opacity: .75 * (1 - i / 7) })), smoke = new THREE.Group(); scene.add(smoke);
B.forEach(b => (b.st || []).forEach((c, j) => { const [x, z, h] = c; for (let i = 0; i < 7; i++) { const s = new THREE.Sprite(smokeMat[i]); s.userData = { b, c, x, y: h, z, i, o: j * .31 + x * .01 }; smoke.add(s); } }));

/* ---------- state ---------- */
const year = () => shot ? shot.y : ERAS[era].y, alive = b => year() >= b.y[0] && year() <= b.y[1];
const shown = b => alive(b);
function apply() {
  land.year(year(), !inside, labelsOn && !shot); const y = year(), cutIds = inside === 'mill' ? ['engine', 'bloom'] : inside ? [inside] : [];
  B.forEach(b => { const g = halls[b.id], u = g.userData, on = cutIds.includes(b.id); g.visible = shown(b) && (!inside || on); u.cut.visible = !on; if (u.inner) u.inner.visible = on; u.stacks.children.forEach(c => { const s = c.userData.s; c.visible = !inside && y >= s[3] && y <= s[4]; }); if (b.id === 'engine') u.back.visible = !on; });
  sheds.forEach(g => { g.visible = y >= g.userData.y[0] && y <= g.userData.y[1] && !inside; });
  kuh.visible = y >= 1993; wall.visible = y >= 2005; ditch.visible = y < 1890; lot.visible = y === 2026 && !inside; north.visible = y >= 1950; recent.visible = y === 2026 && !inside; marks.visible = y >= 1930 && !inside; waterTower.visible = y >= 1985 && !inside; life.show(y, !inside); dawn.show(y, !inside); halls.forge.userData.furnace.visible = y < 1711; bridge.visible = y >= 1963 && y < 1992 && !inside; corner.visible = y >= 1930 && y < 1950 && !inside; grove.visible = y >= 1880 && y < 2026 && !inside; front.visible = y >= 1991; wild.userData.late.forEach(([i, m]) => wild.setMatrixAt(i, y === 2026 ? new THREE.Matrix4().makeScale(0, 0, 0) : m)); wild.instanceMatrix.needsUpdate = true; site.visible = y > 1850; site.material = y > 1994 ? meadow : yard;
  homes.forEach((g, i) => { g.visible = i <= era; }); fresh.visible = y > 2000 && !inside; rails.forEach(r => r[2].visible = y >= r[0] && y <= r[1] && !inside);
  if (inside) interior(inside); for (const k in inner) inner[k].g.visible = inside === k; mood();
  smoke.visible = !inside && !certain; smoke.children.forEach(s => { const { b, c } = s.userData; s.visible = alive(b) && y >= c[3] && y <= Math.min(1991, c[4]); });
  const paint = (g, c) => g.traverse(o => { if (!o.isMesh || o.userData.keep || o.material === M.glass && !o.userData.m) return; o.userData.m ||= o.material; o.material = certain ? M['cert' + c.toUpperCase()] : o.userData.m; });
  B.forEach(b => { paint(halls[b.id], b.cert); halls[b.id].userData.stacks.children.forEach(c => paint(c, only30(c.userData.s) ? 'd' : 'b')); }); sheds.forEach(g => paint(g, g.userData.b.cert)); life.parts.forEach(g => paint(g, g.userData.c)); paint(dawn.root, 'c'); ren.shadowMap.needsUpdate = true; dirty = true;
}
// matched on 1985 or 1994 as well: the chimneys at the patched halls, of the arc furnaces, the central boiler house and the powder hall
function only30([x, z]) { return ![[-37, -76], [69, -224], [195, -359], [328, -629]].some(p => p[0] === x && p[1] === z); }
let dirty = true, fly = null;
function goto(tx, ty, tz, dir, dist, ms = 1400) { const t = new THREE.Vector3(tx, ty, tz), k = cam.aspect < 1 ? Math.min(1.75, 1.15 / cam.aspect) : 1, p = t.clone().add(new THREE.Vector3(...dir).normalize().multiplyScalar(dist * k)); if (still || !ms) { cam.position.copy(p); ctl.target.copy(t); fly = null; dirty = true; } else fly = { a: cam.position.clone(), b: p, c: ctl.target.clone(), d: t, s: performance.now(), ms }; }
const overview = ms => { era > 3 ? light(190, -270, 620) : light(150, -150, 470); era < 1 ? goto(-92, 2, -66, [.85, .42, .62], 104, ms) : era < 2 ? goto(-62, 0, -44, [.5, .5, 1], 190, ms) : era < 4 ? goto(150, 0, -150, [-.55, .5, .9], 760, ms) : era < 6 ? goto(170, 0, -220, [-.5, .56, .9], 880, ms) : innerWidth > 760 ? goto(150, 0, -75, [-.5, .8, .9], 1080, ms) : goto(130, 0, -85, [-.5, 1, .9], 880, ms); };
// Photo view: the camera takes the fitted position, turn, tilt and focal length, and the photo lies exactly over the frame.
const img = $('pic');
function aim() {
  const [x, y, z, yaw, pit, rol, f] = shot.c, w = stage.clientWidth, h = stage.clientHeight, free = h - $('panel').offsetHeight - 24, k = Math.min(w / shot.w, free / shot.h), pw = shot.w * k, ph = shot.h * k, l = (w - pw) / 2, t = Math.max(0, (free - ph) / 2);
  const d = new THREE.Vector3(Math.cos(yaw) * Math.cos(pit), Math.sin(pit), Math.sin(yaw) * Math.cos(pit)), r = new THREE.Vector3().crossVectors(d, new THREE.Vector3(0, 1, 0)).normalize(), u = new THREE.Vector3().crossVectors(r, d), c = Math.cos(rol), s = Math.sin(rol);
  const R = r.clone().multiplyScalar(c).addScaledVector(u, s), U = u.clone().multiplyScalar(c).addScaledVector(r, -s);
  cam.position.set(x, y, z); cam.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(R, U, d.negate()));
  cam.fov = 2 * Math.atan(h / 2 / (f * 1000 * k)) * 180 / Math.PI; cam.setViewOffset(w, h, w / 2 - (l + pw / 2), h / 2 - (t + ph / 2), w, h); cam.near = 1; cam.updateProjectionMatrix(); land.open(cam);
  Object.assign(img.style, { left: l + 'px', top: t + 'px', width: pw + 'px', height: ph + 'px' }); $('bar').style.cssText = `top:${t}px;height:${ph}px;left:${l + pw * mix / 100}px`; dirty = true;
}
function blend() { img.style.opacity = wipe ? 1 : mix / 100; img.style.clipPath = wipe ? `inset(0 ${100 - mix}% 0 0)` : 'none'; $('bar').hidden = !shot || !wipe; if (shot) aim(); }
function setShot(p) { if (!shot) { hadLabels = labelsOn; labelsOn = false; } shot = p; fly = null; era = p.era; step = stop = -1; inside = null; sel = null; certain = false; ctl.enabled = false; img.src = `photos/${p.y}.jpg`; img.alt = SRC[p.s][0]; img.hidden = false; light(150, -150, 470); apply(); ui(); blend(); hash('photo-' + p.y); }
function endShot() { if (!shot) return false; shot = null; labelsOn = hadLabels; img.hidden = true; $('bar').hidden = true; ctl.enabled = true; cam.fov = 38; size(); return true; }

function roomLight(c, d, dist) { const r = Math.min(44, Math.max(9, dist * .8)), v = new THREE.Vector3(d.x * .5 + d.z * .55, 0, d.z * .5 - d.x * .55).normalize(); roomSun.target.position.copy(c); roomSun.position.set(c.x + v.x * 40, c.y + 58, c.z + v.z * 40); const k = roomSun.shadow.camera; k.left = k.bottom = -r; k.right = k.top = r; k.near = 1; k.far = 140; k.updateProjectionMatrix(); }
function enter(id, at = 0) { // id: a step id. The view is given in the frame of the hall.
  const s = STEPS.find(s => s.id === id), b = B.find(b => b.id === s.b); inside = b.inside;
  const g = interior(inside).g, w = VIEWS[id][at], c = new THREE.Vector3(...w[1]), d = new THREE.Vector3(...w[2]); g.updateMatrixWorld(); g.localToWorld(c); d.transformDirection(g.matrixWorld);
  roomLight(c, d, w[3]); goto(c.x, c.y, c.z, d.toArray(), w[3] * (cam.aspect < 1 ? .72 : 1));
}

/* ---------- interface ---------- */
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const links = s => '<p class="src">' + s.map(k => `<a href="${SRC[k][1]}" target="_blank" rel="noopener">${esc(SRC[k][0])}</a>`).join('') + '</p>';
const today = b => year() === 2026 && b.now, nm = b => (today(b) ? b.now.n : b.n)[lang];
const span = b => b.yt ? b.yt[lang] : b.y[1] >= 2026 ? `${T('since')} ${b.y[0]}` : `${b.y[0]} – ${b.y[1]}`;
function ui() {
  root.lang = lang ? 'de' : 'en'; $('tWorks').textContent = T('works'); $('tProd').textContent = T('prod'); $('tAbout').textContent = T('about'); $('tPhoto').textContent = T('photos'); $('tPhoto').setAttribute('aria-pressed', !!shot); root.classList.toggle('shot', !!shot); $('lang').textContent = lang ? 'English' : 'Deutsch';
  $('cert').textContent = T('cert'); $('cert').setAttribute('aria-pressed', certain); $('lab').textContent = T('labels'); far.textContent = T('harz'); far.hidden = step >= 0 || stop >= 0 || !!shot; $('lab').setAttribute('aria-pressed', labelsOn);
  const guided = step >= 0 || stop >= 0; $('tTour').textContent = TT.tour[lang]; $('tTour').setAttribute('aria-pressed', stop >= 0);
  root.classList.toggle('tour', guided); $('tWorks').setAttribute('aria-pressed', !guided && !shot); $('tProd').setAttribute('aria-pressed', step >= 0);
  $('eras').hidden = guided || !!shot; $('lab').hidden = guided; $('cert').hidden = guided || !!shot; $('eras').innerHTML = ERAS.map((e, i) => `<button id="era${i}" data-i="${i}" aria-pressed="${i === era}">${e.y}</button>`).join('');
  $('key').hidden = !certain; $('key').innerHTML = ['a', 'b', 'd', 'c'].map(k => `<span><i class="k${k}"></i>${T(k)}</span>`).join('');
  const p = $('panel'); let h;
  if (shot) h = `<div class="row">${PHOTOS.map(q => `<button class="alt" data-y="${q.y}" aria-pressed="${q === shot}">${q.y}</button>`).join('')}<span class="gap"></span><button class="alt" id="mFade" aria-pressed="${!wipe}">${T('fade')}</button><button class="alt" id="mWipe" aria-pressed="${wipe}">${T('wipe')}</button></div><label class="mix"><span>${T('model')}</span><input id="mix" type="range" min="0" max="100" value="${mix}" aria-label="${T('model')} / ${T('pic')}"><span>${T('pic')}</span></label><p>${shot.t[lang]}</p><p class="src"><a href="${SRC[shot.s][1]}" target="_blank" rel="noopener">${T('credit')}</a></p>`;
  else if (stop >= 0) h = stopHTML(stop, lang, year(), B.find(b => b.id === TOUR[stop].b)?.cert === 'c', links);
  else if (step >= 0) { const s = STEPS[step]; h = `<p class="meta">${T('step')} ${step + 1} ${T('of')} ${STEPS.length} · ${T('year')}</p><h2>${s.n[lang]}</h2><p class="big">${s.k[lang]}</p><div class="row" style="position:static;padding:0;margin:0 0 12px${innerWidth > 760 ? '' : ';flex-wrap:nowrap;overflow-x:auto'}" role="group" aria-label="${lang ? 'Standort' : 'Viewpoint'}">${VIEWS[s.id].map((v, i) => `<button class="alt" style="flex:none" id="spot${i}" data-v="${i}" aria-pressed="${i === view}">${v[0][lang]}</button>`).join('')}</div><p>${s.t[lang]}</p>${links(s.s)}<div class="row"><button id="prev" ${step ? '' : 'disabled'}>${T('prev')}</button><button id="next">${step < STEPS.length - 1 ? T('next') : T('back')}</button></div>`; }
  else if (sel) { const b = B.find(b => b.id === sel), can = b.inside && year() === 1985 || b.inside === 'mill' && b.id === 'engine' && year() >= 1912; h = `<p class="meta">${span(b)}</p><h2>${nm(b)}</h2>${today(b) ? `<p>${b.now.t[lang]}</p>${b.now.same ? '' : `<p class="lead">${T('before')}: ${b.n[lang]}</p>`}` : ''}<p>${b.t[lang]}</p><p class="cert"><i class="k${b.cert}"></i>${T(b.cert)}</p>${links(today(b) ? [...new Set([...b.now.s, ...b.s])] : b.s)}<div class="row">${can ? `<button id="look">${T('inside')}</button>` : ''}<button id="shut">${T('close')}</button></div>`; }
  else { const e = ERAS[era]; h = `<h2 class="big">${e.fig[lang]}</h2><p class="lead">${e.figl[lang]}</p><p>${e.t[lang]}</p>${links(e.s)}<div class="row"><button id="tStart">${TT.start[lang]}</button>${PHOTOS.some(p => p.era === era) ? `<button id="photo">${T('photo')}</button>` : ''}</div><p class="meta hint">${T('hint')}</p>`; }
  p.innerHTML = h; p.scrollTop = 0;
  $('labels').hidden = false; // widths can only be measured while shown
  $('labels').innerHTML = B.filter(b => shown(b) && (stop < 0 || b.id === TOUR[stop].b)).map(b => `<button class="tag" data-id="${b.id}" ${b.id === sel ? 'aria-pressed="true"' : ''}>${nm(b).split(',')[0]}</button>`).join('');
  tags = [...$('labels').children].map(el => ({ el, b: B.find(b => b.id === el.dataset.id), w: 0 })); tags.forEach(t => t.w = t.el.offsetWidth); size();
}
let tags = [];
const hash = h => { try { history.replaceState(null, '', '#' + h); } catch {} };
function setEra(i, ms) { if (endShot()) ms = 0; if (stop >= 0) sel = null; era = i; step = stop = -1; inside = null; if (sel && !alive(B.find(b => b.id === sel))) sel = null; apply(); ui(); hash('y' + year()); if (ms !== undefined) overview(ms); }
function setStep(i, ms) { if (endShot()) ms = 0; sel = null; stop = -1; if (i < 0 || i >= STEPS.length) { setEra(5, 1200); return; } era = 5; step = i; view = 0; enter(STEPS[i].id); apply(); ui(); hash('step-' + (i + 1)); if (ms === 0 && fly) { cam.position.copy(fly.b); ctl.target.copy(fly.d); fly = null; } }
// Guided tour (tour.js): a stop shows a year and either a view of the site or the inside of a hall.
function setStop(i, ms = 1800) {
  if (endShot()) ms = 0; if (i >= TOUR.length) { setEra(TOUR[TOUR.length - 1].era, 1200); return; }
  const s = TOUR[i]; stop = i; era = s.era; step = -1; sel = s.b || null; certain = false; inside = null;
  if (s.step) enter(s.step, s.step === 'vessel' ? 3 : 0); else { const [x, y, z, dir, dist] = s.view; era > 3 ? light(190, -270, 620) : light(150, -150, 470); goto(x, y, z, dir, dist, ms); }
  apply(); ui(); hash('tour-' + (i + 1)); if (!ms && fly) { cam.position.copy(fly.b); ctl.target.copy(fly.d); fly = null; }
}
function select(id) { sel = id; ui(); if (id) { const b = B.find(b => b.id === id); const c = halls[id].position; goto(c.x, c.y + (b.lift || 0) + b.wdh[2] / 2, c.z, [-.5, .6, .9], Math.max(110, b.wdh[0] * 1.9)); } }
function route(ms) { if (location.hash === '#harz') { setEra(6, 0); harz(ms); return; } const h = location.hash.slice(1), e = ERAS.findIndex(e => 'y' + e.y === h), s = /^step-([1-9])$/.exec(h), p = PHOTOS.find(p => 'photo-' + p.y === h), g = /^tour-(\d+)$/.exec(h); if (g && TOUR[g[1] - 1]) setStop(g[1] - 1, ms); else if (p) setShot(p); else if (s && STEPS[s[1] - 1]) setStep(s[1] - 1, ms); else setEra(e < 0 ? 5 : e, ms); }

$('eras').onclick = e => { const i = e.target.dataset.i; if (i !== undefined) { const small = +i < 2 || era < 2; setEra(+i, small || inside ? 1200 : undefined); $('era' + i).focus(); } };
$('tWorks').onclick = () => { sel = null; setEra(era, 1000); }; $('tProd').onclick = () => setStep(0); $('tTour').onclick = () => setStop(0);
$('cert').onclick = () => { certain = !certain; if (certain && inside) setEra(era, 1000); else { apply(); ui(); } };
$('lab').onclick = () => { labelsOn = !labelsOn; land.year(year(), !inside, labelsOn && !shot); ui(); };
$('lang').onclick = () => { lang = 1 - lang; store.set('ehw-lang', lang ? 'de' : 'en'); ui(); about(); };
$('panel').onclick = e => { const id = e.target.id; if (id === 'tStart') { setStop(0); $('panel').focus(); } else if (id === 'tNext' || id === 'tPrev') { setStop(stop + (id === 'tNext' ? 1 : -1)); ($(id)?.disabled ? $('panel') : $(id) || $('panel')).focus(); } else if (e.target.dataset.v) { view = +e.target.dataset.v; enter(STEPS[step].id, view); ui(); $(id).focus(); } else if (id === 'next') setStep(step + 1); else if (id === 'prev') setStep(step - 1); else if (id === 'shut') { sel = null; ui(); overview(900); } else if (id === 'photo') setShot(PHOTOS.find(p => p.era === era)); else if (e.target.dataset.y) setShot(PHOTOS.find(p => p.y === +e.target.dataset.y)); else if (id === 'mFade' || id === 'mWipe') { wipe = id === 'mWipe'; ui(); blend(); } else if (id === 'look') { const k = STEPS.findIndex(s => s.b === sel); setStep(k); } if (id === 'next' || id === 'prev') ($(id) || $('panel')).focus?.(); };
$('panel').oninput = e => { if (e.target.id === 'mix') { mix = +e.target.value; blend(); } };
$('tPhoto').onclick = () => setShot(PHOTOS.find(p => p.era === era) || PHOTOS[1]);
$('labels').onclick = e => { if (e.target.dataset.id && !shot && stop < 0) select(e.target.dataset.id); };
const dlg = $('about'); function about() { $('aboutBody').innerHTML = `<h2>${T('aboutH')}</h2>${UI.aboutP[lang].map(p => `<p>${p}</p>`).join('')}<ul>${Object.values(SRC).map(s => `<li><a href="${s[1]}" target="_blank" rel="noopener">${esc(s[0])}</a></li>`).join('')}</ul>`; $('aboutX').textContent = T('close'); }
$('tAbout').onclick = () => { about(); dlg.showModal(); dlg.scrollTop = 0; }; $('aboutX').onclick = () => dlg.close(); dlg.onclick = e => { if (e.target === dlg) dlg.close(); };
addEventListener('keydown', e => { if (dlg.open) return; if (stop >= 0) { if (e.key === 'ArrowRight') setStop(stop + 1); if (e.key === 'ArrowLeft' && stop) setStop(stop - 1); if (e.key === 'Escape') setEra(era, 1000); return; } if (step < 0) return; if (e.key === 'ArrowRight') setStep(step + 1); if (e.key === 'ArrowLeft' && step) setStep(step - 1); if (e.key === 'Escape') setEra(5, 1000); });
// a look from the foreland over the works into the Harz
const far = document.createElement('button'); far.id = 'harz'; $('tools').prepend(far); const harz = ms => { if (shot || inside || step >= 0 || stop >= 0) setEra(era, 0); sel = null; ui(); light(190, -270, 620); goto(-420, 120, 420, [.86, .34, -.62], 3300, ms); hash('harz'); }; far.onclick = () => harz(1800);
addEventListener('hashchange', () => route(1000));
let down = null; const ray = new THREE.Raycaster();
ren.domElement.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; fly = null; });
ren.domElement.addEventListener('wheel', () => { fly = null; }, { passive: true });
ren.domElement.addEventListener('pointerup', e => { if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6 || inside || shot || stop >= 0) return; const r = ren.domElement.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1), cam); const h = ray.intersectObjects(pick.filter(o => halls[o.userData.id].visible), false)[0]; if (h) select(h.object.userData.id); });

function theme() { const t = root.dataset.theme, night = t === 'dark' || !t && matchMedia('(prefers-color-scheme: dark)').matches, sky = night ? 0x15233f : 0xb9d9e6; const haze = night ? 0x1c2c4c : 0xcfe0e6; outBack = new THREE.Color(haze); outFog = new THREE.FogExp2(haze, 4.2e-5); mood(); land.sky(haze, night ? 0x0b142b : 0x86b7d6); hemi.intensity = night ? .75 : 1.5; hemi.color.set(night ? 0x8fa8dd : 0xffffff); sun.intensity = night ? 1.1 : 3; sun.color.set(night ? 0xa9c0ff : 0xfff0d8); M.glass.emissiveIntensity = night ? 1.3 : 0; smokeMat.forEach(m => m.color.set(night ? 0x5d6480 : 0x8c8782)); dirty = true; }
new MutationObserver(theme).observe(root, { attributes: true, attributeFilter: ['data-theme'] }); matchMedia('(prefers-color-scheme: dark)').addEventListener('change', theme);
function size() { const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return; ren.setSize(w, h); cam.aspect = w / h; if (shot) { aim(); return; } const p = $('panel').getBoundingClientRect(), s = stage.getBoundingClientRect(); cam.clearViewOffset(); if (innerWidth > 760) cam.setViewOffset(w, h, -(p.right - s.left) / 2, step < 0 && stop < 0 ? 20 : -30, w, h); else cam.setViewOffset(w, h, 0, (s.bottom - p.top) / 2 - 30, w, h); cam.updateProjectionMatrix(); dirty = true; }
const ro = new ResizeObserver(size); ro.observe(stage);

/* ---------- loop ---------- */
const v = new THREE.Vector3(), compass = $('needle');
function place() {
  const w = stage.clientWidth, h = stage.clientHeight, sr = stage.getBoundingClientRect(), used = ['panel', 'eras', 'tools', 'key'].map(k => $(k).getBoundingClientRect()).filter(q => q.width).map(q => [q.left - sr.left, q.top - sr.top, q.right - sr.left, q.bottom - sr.top]), hide = !labelsOn || inside; $('labels').hidden = !!hide; if (!hide) {
    tags.forEach(t => { v.copy(halls[t.b.id].position); v.y += t.b.wdh[2] + 9 + (t.b.lift || 0); t.d = v.distanceTo(cam.position) - (t.b.id === sel ? 1e4 : 0) - (year() === 2026 && t.b.pri ? 5e3 : 0) - t.b.wdh[0]; v.project(cam); t.x = (v.x + 1) / 2 * w; t.y = (1 - v.y) / 2 * h; t.ok = v.z < 1; });
    [...tags].sort((a, b) => a.d - b.d).forEach(t => { let ok = false, r, up = 0, dx = 0;
      for (const [sx, sy] of year() === 2026 && t.b.pri ? [[0,0],[0,30],[0,60],[.4,0],[-.4,0],[.4,30],[-.4,30],[.4,60],[-.4,60],[0,90],[.4,90],[-.4,90],[0,-44],[-.4,-44],[0,-74]] : [[0,0]]) { up = sy; dx = sx * t.w; r = [t.x + dx - t.w / 2 - 3, t.y - 32 - up, t.x + dx + t.w / 2 + 3, t.y - up]; ok = t.ok && r[0] > 0 && r[2] < w && r[1] > 0 && r[3] < h && (stop >= 0 && innerWidth > 760 || t.y < used[innerWidth > 760 ? 1 : 0][1]) && !used.some(u => r[0] < u[2] && r[2] > u[0] && r[1] < u[3] && r[3] > u[1]); if (ok) break; }
      t.el.style.visibility = ok ? '' : 'hidden'; if (ok) { used.push(r); t.el.style.setProperty('--stem', Math.max(0, up + 8) + 'px'); t.el.style.zIndex = Math.max(1, Math.round(t.y - up)); t.el.style.setProperty('--sx', `calc(50% - ${Math.round(dx)}px)`); t.el.style.transform = `translate(${Math.round(t.x + dx - t.w / 2)}px,${Math.round(t.y - 30 - up)}px)`; } }); }
  const d = cam.getWorldDirection(v), head = Math.atan2(d.x, -d.z); compass.style.transform = `rotate(${(Math.PI / 6 - head)}rad)`; // true north lies 30° clockwise of -z
}
let clock = 0, last = 0;
function frame(dt) {
  clock += dt; if (fly) { const k = Math.min(1, (performance.now() - fly.s) / fly.ms), e = k * k * (3 - 2 * k); cam.position.lerpVectors(fly.a, fly.b, e); ctl.target.lerpVectors(fly.c, fly.d, e); if (k === 1) fly = null; dirty = true; }
  if (!shot) { ctl.update(); if (!inside) land.keep(cam); const n = inside ? .25 : Math.max(1, Math.min(40, cam.position.distanceTo(ctl.target) * .02)); if (Math.abs(cam.near / n - 1) > .1) { cam.near = n; cam.updateProjectionMatrix(); } } if (inside) { inner[inside].update(clock); ren.shadowMap.needsUpdate = true; }
  if (halls.forge.visible) halls.forge.userData.spin(clock); if (life.root.visible) life.update(clock);
  if (smoke.visible) smoke.children.forEach(s => { if (!s.visible) return; const u = s.userData, a = (u.i + (clock * .22 + u.o) % 1) / 7, k = 5 + a * 26; s.position.set(u.x - a * a * 95 - a * 12, u.y + 3 + a * 34, u.z + a * 14 * Math.sin(u.o * 9)); s.scale.set(k, k, 1); });
  ren.render(scene, cam); place();
}
ctl.addEventListener('change', () => { dirty = true; });
theme(); size(); route(0); if (era < 2) overview(0); frame(0); $('wait').remove();
const manual = new URLSearchParams(location.search).has('manual'); window.ehw = { setStop, setShot, PHOTOS, frame, scene, halls, sheds, inner, setEra, setStep, select, cam, ctl, M, THREE };
if (!manual) { const loop = now => { requestAnimationFrame(loop); const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; if (still ? dirty : true) { dirty = false; frame(still ? 0 : dt); } }; requestAnimationFrame(loop); }
