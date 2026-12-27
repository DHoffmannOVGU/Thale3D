import * as THREE from './vendor/three.js';
import { SRC, ERAS, B, STEPS, UI, PHOTOS } from './data.js';
import { HOUSES, NEW, RIVER, RAILS, PARKING, PARK, WESTSIDE, CENTRE, west } from './geo.js';
import { ground, onStreet } from './terrain.js';
import { $, root, still, stage, cam, ren, ctl, land, light, moving, W, goto, arrive, follow, outside, size, frame, scene as space } from './world.js';
import { small, side, folded } from './phone.js';
import { trees } from './park.js';
import { forest } from './trees.js';
import { corner1930 } from './houses.js';
import { pipes } from './works.js';
import { replaced, STILL } from './station.js';
import { building, marks as landmarks, SHEDS, shed } from './buildings.js';
import { life as makeLife } from './life.js';
import { early as makeEarly } from './early.js';
import { M, F7, loco, track, ribbon, rng, town, area } from './build.js';
import * as machines from './machines.js';
import { setup } from './prod-kit.js';
import { VIEWS } from './prod-views.js';
import { TOUR, TT, stopHTML } from './tour.js';
import { RAILWAY } from './railway.js';
import { LIFTS, prop } from './lift-tour.js';
import { THEATRE } from './theatre-tour.js';
import { WENDHUSEN } from './wendhusen-tour.js';

const TRAILS = { tour: TOUR, railway: RAILWAY, seilbahn: LIFTS, bergtheater: THEATRE, wendhusen: WENDHUSEN };
let trail = TOUR; // the tour that is running: the works, the railway or the lifts
let view = 0, lang = W.lang, era = 5, sel = null, step = -1, stop = -1, inside = null, certain = false, labelsOn = true, shot = null, mix = 50, wipe = false, hadLabels = true;
const T = k => UI[k][lang];

/* ---------- scene ---------- */
const scene = new THREE.Group(); space.add(scene); // everything of the works; world.js holds the renderer, camera, light and landscape

const gm = (c, o) => new THREE.MeshStandardMaterial({ color: c, roughness: 1, ...o });
const grass = gm(0x9aa86a), yard = gm(0xa5988a), water = gm(0x5b93ab, { roughness: .25 }), meadow = gm(0xa9b174);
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
const grove = (() => { const rn = rng(1930), l = []; for (let x = -75; x < 260; x += 10) for (let z = 88; z < 400; z += 10) { const X = x + rn() * 7, Z = z + rn() * 7, road = Math.abs(Z - (100 - (X + 40) * .06)) < 7; if (road || west(X, Z) || within(RIVER, X, Z) || within(RIVER, X - 9, Z) || Math.hypot((X + 2) / 50, (Z - 215) / 78) < 1 || Math.hypot(X - 41, Z - 298) < 30 || PLACES.some(p => Math.hypot(p[0] - X, p[1] - Z) < p[2]) || mid.some(p => Math.hypot(p[0] - X, p[1] - Z) < 14)) continue; l.push([X, Z, 9 + rn() * 5]); } return trees(l); })(); scene.add(grove);
const large = HOUSES.filter(P => Math.max(...P.map(p => p[0])) - Math.min(...P.map(p => p[0])) > 22 || Math.max(...P.map(p => p[1])) - Math.min(...P.map(p => p[1])) > 22);
let wild; // trees outside the works; those inside the park give way to the mapped ones
{ const rn = rng(77), n = 1700, keep = [], late = []; let i = 0, guard = 0;
  while (i < n && guard++ < 40000) {
    const w = rn() < .45, x = w ? -480 + rn() * 420 : -480 + rn() * 1700, z = w ? -500 + rn() * 1000 : -900 + rn() * 1500;
    if (west(x, z) || within(YARD, x, z) || within(RIVER, x, z) || within(RIVER, x + 7, z) || within(RIVER, x - 7, z) || Math.abs(z - 38) < 40 && x > 0 || B.some(b => !b.f && Math.hypot(b.p[0] - x, b.p[1] - z) < Math.max(b.wdh[0], b.wdh[1]) * .62) || mid.some(p => Math.abs(p[0] - x) < 13 && Math.abs(p[1] - z) < 13)) continue;
    const v = rn(); if (!onStreet(x, z) && !large.some(P => within(P, x, z))) (within(PARK.lawn, x, z) ? late : keep).push([x, z, 7 + rn() * 9, v < .4 ? 'oak' : v < .7 ? 'beech' : v < .93 ? 'birch' : 'spruce']); i++;
  } wild = new THREE.Group(); wild.add(forest(keep, ground), forest(late, ground)); scene.add(wild); }
// the wooded slope west of the Bode, in every year; the houses there belong to today only
const recent = town([...WESTSIDE, ...CENTRE], gm(0xe8dfcc), gm(0x9b5a45), ground); scene.add(recent);
// today's houses, split into shares that appear one after another
const share = [.04, .09, .3, .7, .9, 1], mw = gm(0xe8dfcc), mr = gm(0x9b5a45), bucket = share.map(() => []);
const estate = []; // the 1930 photo shows open fields north of the Bode, so houses there appear after the war
{ const rn = rng(1862); HOUSES.forEach((P, i) => { const v = rn(); if (replaced(P)) return; if (mid[i][0] < 600 && mid[i][1] < -430) return estate.push(P); bucket[share.findIndex(s => v <= s)].push(P); }); }
const homes = bucket.map(l => { const g = town(l, mw, mr, ground); scene.add(g); return g; }), fresh = town(NEW, mw, gm(0x7c858a), ground), north = town(estate, mw, mr, ground); scene.add(fresh, north); land.solid.push(...homes, fresh, north); land.leafy.push(grove, wild);

// railways
const main = RAILS.map((l, i) => [l.filter(p => p[0] < 1700), STILL.includes(i) ? 2026 : 2010]).filter(l => l[0].length > 1);
const rails = [...main.map(([l, y]) => [1862, y, track(l, ground)]), [1908, 1992, track([[-112,-60],[-92,-130],[-66,-198],[3,-279],[69,-395],[188,-540],[310,-675],[378,-785]])], [1874, 1992, track([[120,14],[20,22],[-28,8]])]];
rails[main.length][2].traverse(o => { // north of the Bode the siding follows the lower ground
  const a = o.isInstancedMesh ? o.instanceMatrix.array : o.geometry?.attributes.position.array, n = o.isInstancedMesh ? 16 : 3, k = n > 3 ? 12 : 0; if (a) for (let i = k; i < a.length; i += n) if (a[i] > 188) a[i + 1] += ground(a[i], a[i + 2]); });
rails.forEach(r => scene.add(r[2]));

// halls
const halls = {}, pick = [];
B.forEach(b => { const g = halls[b.id] = building(b); g.traverse(o => { if (o.isMesh) { o.userData.id = b.id; pick.push(o); } }); scene.add(g, g.userData.stacks); g.userData.stacks.children.forEach(c => { c.position.y = ground(c.position.x, c.position.z); }); });
land.solid.push(halls.zehn, halls.church, halls.chapel, halls.bodetal); land.leafy.push(halls.park.userData.trees);
const { church: marks, tower: waterTower } = landmarks(); scene.add(marks, waterTower);
const corner = corner1930(); scene.add(corner);
const front = halls.sheet.userData.front, wall = halls.engine.userData.wall;
const kuh = loco(); kuh.position.set(9.5, 0, 9); halls.museum.add(kuh);
// filler sheds between the documented halls
const bridge = pipes(); scene.add(bridge);
const sheds = SHEDS.map(s => { const g = shed(s); scene.add(g); return g; });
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
function mood() { if (!inside) return outside(); ctl.minDistance = 1.2; cam.layers.set(1); space.background = roomBack; space.fog = roomFog; }

// smoke, drifting towards the hills as in Fontane's "Cécile"
const puffTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 31); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
const smokeMat = Array.from({ length: 7 }, (_, i) => new THREE.SpriteMaterial({ map: puffTex, color: 0x8c8782, transparent: true, depthWrite: false, opacity: .75 * (1 - i / 7) })), smoke = new THREE.Group(); scene.add(smoke);
B.forEach(b => (b.st || []).forEach((c, j) => { const [x, z, h] = c; for (let i = 0; i < 7; i++) { const s = new THREE.Sprite(smokeMat[i]); s.userData = { b, c, x, y: h + ground(x, z), z, i, o: j * .31 + x * .01 }; smoke.add(s); } }));

/* ---------- state ---------- */
const year = () => shot ? shot.y : stop >= 0 && trail[stop].y || ERAS[era].y, alive = b => year() >= b.y[0] && year() <= b.y[1];
const shown = b => alive(b);
function apply() {
  land.year(year(), !inside, labelsOn && !shot); prop(stop >= 0 && trail[stop].prop, space); const y = year(), cutIds = inside === 'mill' ? ['engine', 'bloom'] : inside ? [inside] : [];
  B.forEach(b => { const g = halls[b.id], u = g.userData, on = cutIds.includes(b.id); g.visible = shown(b) && (!inside || on); u.cut.visible = !on; if (u.inner) u.inner.visible = on; u.stacks.children.forEach(c => { const s = c.userData.s; c.visible = !inside && y >= s[3] && y <= s[4]; }); if (b.id === 'engine') u.back.visible = !on; });
  sheds.forEach(g => { g.visible = y >= g.userData.y[0] && y <= g.userData.y[1] && !inside; });
  kuh.visible = y >= 1993; wall.visible = y >= 2005; ditch.visible = y < 1890; lot.visible = y === 2026 && !inside; north.visible = y >= 1950; recent.visible = y === 2026 && !inside; marks.visible = y >= 1930 && !inside; waterTower.visible = y >= 1985 && !inside; life.show(y, !inside); B.forEach(b => halls[b.id].userData.year?.(y)); dawn.show(y, !inside); halls.forge.userData.furnace.visible = y < 1711; bridge.visible = y >= 1963 && y < 1992 && !inside; corner.visible = y >= 1930 && y < 1950 && !inside; grove.visible = y >= 1880 && y < 2026 && !inside; front.visible = y >= 1991; wild.children[1].visible = y < 2026; site.visible = y > 1850; site.material = y > 1994 ? meadow : yard;
  homes.forEach((g, i) => { g.visible = i <= era && y >= ERAS[0].y; }); fresh.visible = y > 2000 && !inside; rails.forEach(r => r[2].visible = y >= r[0] && y <= r[1] && !inside);
  if (inside) interior(inside); for (const k in inner) inner[k].g.visible = inside === k; mood();
  smoke.visible = !inside && !certain; smoke.children.forEach(s => { const { b, c } = s.userData; s.visible = alive(b) && y >= c[3] && y <= Math.min(1991, c[4]); });
  const paint = (g, c) => g.traverse(o => { if (!o.isMesh || o.userData.keep || o.material === M.glass && !o.userData.m) return; o.userData.m ||= o.material; o.material = certain ? M['cert' + c.toUpperCase()] : o.userData.m; });
  B.forEach(b => { paint(halls[b.id], b.cert); halls[b.id].userData.stacks.children.forEach(c => paint(c, stackCert(c.userData.s))); }); sheds.forEach(g => paint(g, g.userData.b.cert)); life.parts.forEach(g => paint(g, g.userData.c)); paint(dawn.root, 'c'); ren.shadowMap.needsUpdate = true; W.dirty = true;
}
// chimneys: only on the 1930 photo; before 1900 assumed; later than 1953, or north of the Bode, from the photos of 1985 and 1994; the others on the 1953 aerial photo
const only30 = [[-31, -92], [165, -249], [281, -100]], stackCert = ([x, z, , from, to]) => only30.some(p => p[0] === x && p[1] === z) ? 'd' : to <= 1900 ? 'c' : from > 1953 || z < -430 ? 'b' : 'e';
const overview = ms => { era > 3 ? light(190, -270, 620) : light(150, -150, 470); era < 1 ? goto(-92, 2, -66, [.85, .42, .62], 104, ms) : era < 2 ? goto(-62, 0, -44, [.5, .5, 1], 190, ms) : era < 4 ? goto(150, 0, -150, [-.55, .5, .9], 760, ms) : era < 6 ? goto(170, 0, -220, [-.5, .56, .9], 880, ms) : side() ? goto(150, 0, -75, [-.5, .8, .9], 1080, ms) : goto(130, 0, -85, [-.5, 1, .9], 880, ms); };
// Photo view: the camera takes the fitted position, turn, tilt and focal length, and the photo lies exactly over the frame.
const img = $('pic');
function aim() {
  const [x, y, z, yaw, pit, rol, f] = shot.c, w = stage.clientWidth, h = stage.clientHeight, q = $('panel'), left = small() && side() ? q.offsetLeft + q.offsetWidth + 8 : 0, free = left ? h : h - q.offsetHeight - 24, k = Math.min((w - left) / shot.w, free / shot.h), pw = shot.w * k, ph = shot.h * k, l = left + (w - left - pw) / 2, t = Math.max(0, (free - ph) / 2);
  const d = new THREE.Vector3(Math.cos(yaw) * Math.cos(pit), Math.sin(pit), Math.sin(yaw) * Math.cos(pit)), r = new THREE.Vector3().crossVectors(d, new THREE.Vector3(0, 1, 0)).normalize(), u = new THREE.Vector3().crossVectors(r, d), c = Math.cos(rol), s = Math.sin(rol);
  const R = r.clone().multiplyScalar(c).addScaledVector(u, s), U = u.clone().multiplyScalar(c).addScaledVector(r, -s);
  cam.position.set(x, y, z); cam.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(R, U, d.negate()));
  cam.fov = 2 * Math.atan(h / 2 / (f * 1000 * k)) * 180 / Math.PI; cam.setViewOffset(w, h, w / 2 - (l + pw / 2), h / 2 - (t + ph / 2), w, h); cam.near = 1; cam.updateProjectionMatrix(); land.open(cam);
  Object.assign(img.style, { left: l + 'px', top: t + 'px', width: pw + 'px', height: ph + 'px' }); $('bar').style.cssText = `top:${t}px;height:${ph}px;left:${l + pw * mix / 100}px`; W.dirty = true;
}
function blend() { img.style.opacity = wipe ? 1 : mix / 100; img.style.clipPath = wipe ? `inset(0 ${100 - mix}% 0 0)` : 'none'; $('bar').hidden = !shot || !wipe; if (shot) aim(); }
function setShot(p) { if (!shot) { hadLabels = labelsOn; labelsOn = false; } shot = p; W.fly = null; era = p.era; step = stop = -1; inside = null; sel = null; certain = false; ctl.enabled = false; img.src = `photos/${p.y}.jpg`; img.alt = SRC[p.s][0]; img.hidden = false; light(150, -150, 470); apply(); ui(); blend(); hash('photo-' + p.y); }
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
  $('tWorks').textContent = T('works'); $('tProd').textContent = T('prod'); $('tPhoto').textContent = T('photos'); $('tPhoto').setAttribute('aria-pressed', !!shot); root.classList.toggle('shot', !!shot); 
  $('cert').textContent = T('cert'); $('cert').setAttribute('aria-pressed', certain); $('lab').textContent = T('labels'); far.textContent = T('harz'); far.hidden = step >= 0 || stop >= 0 || !!shot; $('lab').setAttribute('aria-pressed', labelsOn);
  const guided = step >= 0 || stop >= 0; $('tTour').textContent = TT.tour[lang]; $('tTour').setAttribute('aria-pressed', stop >= 0 && trail === TOUR);
  root.classList.toggle('tour', guided); $('tWorks').setAttribute('aria-pressed', !guided && !shot); $('tProd').setAttribute('aria-pressed', step >= 0);
  $('eras').hidden = guided || !!shot; $('lab').hidden = guided; $('cert').hidden = guided || !!shot; $('eras').innerHTML = ERAS.map((e, i) => `<button id="era${i}" data-i="${i}" aria-pressed="${i === era}">${e.y}</button>`).join('');
  $('key').hidden = !certain; $('key').innerHTML = ['a', 'e', 'b', 'd', 'c'].map(k => `<span><i class="k${k}"></i>${T(k)}</span>`).join('');
  const p = $('panel'); let h;
  if (shot) h = `<div class="row">${PHOTOS.map(q => `<button class="alt" data-y="${q.y}" aria-pressed="${q === shot}">${q.y}</button>`).join('')}<span class="gap"></span><button class="alt" id="mFade" aria-pressed="${!wipe}">${T('fade')}</button><button class="alt" id="mWipe" aria-pressed="${wipe}">${T('wipe')}</button></div><label class="mix"><span>${T('model')}</span><input id="mix" type="range" min="0" max="100" value="${mix}" aria-label="${T('model')} / ${T('pic')}"><span>${T('pic')}</span></label><p>${shot.t[lang]}</p><p class="src"><a href="${SRC[shot.s][1]}" target="_blank" rel="noopener">${T('credit')}</a></p>`;
  else if (stop >= 0) h = stopHTML(trail, stop, lang, year(), B.find(b => b.id === trail[stop].b)?.cert === 'c', links);
  else if (step >= 0) { const s = STEPS[step]; h = `<p class="meta">${T('step')} ${step + 1} ${T('of')} ${STEPS.length} · ${T('year')}</p><h2>${s.n[lang]}</h2><p class="big">${s.k[lang]}</p><div class="row" style="position:static;padding:0;margin:0 0 12px${small() ? ';flex-wrap:nowrap;overflow-x:auto' : ''}" role="group" aria-label="${lang ? 'Standort' : 'Viewpoint'}">${VIEWS[s.id].map((v, i) => `<button class="alt" style="flex:none" id="spot${i}" data-v="${i}" aria-pressed="${i === view}">${v[0][lang]}</button>`).join('')}</div><p>${s.t[lang]}</p>${links(s.s)}<div class="row"><button id="prev" ${step ? '' : 'disabled'}>${T('prev')}</button><button id="next">${step < STEPS.length - 1 ? T('next') : T('back')}</button></div>`; }
  else if (sel) { const b = B.find(b => b.id === sel), can = b.inside && year() === 1985 || b.inside === 'mill' && b.id === 'engine' && year() >= 1912; h = `<p class="meta">${span(b)}</p><h2>${nm(b)}</h2>${today(b) ? `<p>${b.now.t[lang]}</p>${b.now.same ? '' : `<p class="lead">${T('before')}: ${b.n[lang]}</p>`}` : ''}<p>${b.t[lang]}</p><p class="cert"><i class="k${b.cert}"></i>${T(b.cert)}</p>${links(today(b) ? [...new Set([...b.now.s, ...b.s])] : b.s)}<div class="row">${can ? `<button id="look">${T('inside')}</button>` : ''}<button id="shut">${T('close')}</button></div>`; }
  else { const e = ERAS[era]; h = `<h2 class="big">${e.fig[lang]}</h2><p class="lead">${e.figl[lang]}</p><p>${e.t[lang]}</p>${links(e.s)}<div class="row"><button id="tStart">${TT.start[lang]}</button>${PHOTOS.some(p => p.era === era) ? `<button id="photo">${T('photo')}</button>` : ''}</div><p class="meta hint">${T('hint')}</p>`; }
  p.innerHTML = h; p.scrollTop = 0;
  $('labels').hidden = false; // widths can only be measured while shown
  $('labels').innerHTML = B.filter(b => shown(b) && (stop < 0 || b.id === trail[stop].b)).map(b => `<button class="tag" data-id="${b.id}" ${b.id === sel ? 'aria-pressed="true"' : ''}>${(trail[stop]?.name?.[lang] || nm(b)).split(',')[0]}</button>`).join('');
  tags = [...$('labels').children].map(el => ({ el, b: B.find(b => b.id === el.dataset.id), w: 0 })); tags.forEach(t => { t.w = t.el.offsetWidth; t.h = t.el.offsetHeight; }); size();
}
let tags = [];
const hash = h => { try { history.replaceState(null, '', '#' + h); } catch {} dispatchEvent(new Event('subject')); };
function setEra(i, ms) { if (endShot()) ms = 0; if (stop >= 0) sel = null; era = i; step = stop = -1; inside = null; if (sel && !alive(B.find(b => b.id === sel))) sel = null; apply(); ui(); hash('y' + year()); if (ms !== undefined) overview(ms); }
function setStep(i, ms) { if (endShot()) ms = 0; sel = null; stop = -1; if (i < 0 || i >= STEPS.length) { setEra(5, 1200); return; } era = 5; step = i; view = 0; enter(STEPS[i].id); apply(); ui(); hash('step-' + (i + 1)); if (ms === 0) arrive(); }
// Guided tours (tour.js, railway.js, lift-tour.js, theatre-tour.js, wendhusen-tour.js): a stop shows a year and either a view of the site or the inside of a hall.
const leave = () => { if (trail === LIFTS) location.hash = 'seilbahn'; else if (trail === THEATRE) location.hash = 'bergtheater'; else if (trail === WENDHUSEN) location.hash = 'wendhusen'; else setEra(trail[Math.min(stop, trail.length - 1)].era, 1200); }; // the lifts, the theatre and the convent lead back to their place today
function setStop(i, ms = 1800) {
  if (endShot()) ms = 0; if (i >= trail.length) { leave(); return; }
  const s = trail[i]; stop = i; era = s.era; step = -1; sel = s.b || null; certain = false; inside = null;
  if (s.step) enter(s.step, s.step === 'vessel' ? 3 : 0); else { const [x, y, z, dir, dist] = cam.aspect < 1 && s.tall || s.view; s.wide ? light(x, z, s.wide) : era > 3 ? light(190, -270, 620) : light(150, -150, 470); goto(x, y, z, dir, dist, ms); }
  apply(); ui(); if (s.cue) moving.cue(s.cue); hash(Object.keys(TRAILS).find(k => TRAILS[k] === trail) + '-' + (i + 1)); if (!ms) arrive();
}
function select(id) { sel = id; ui(); if (id) { const b = B.find(b => b.id === id); const c = halls[id].position; goto(c.x, c.y + (b.lift || 0) + b.wdh[2] / 2, c.z, [-.5, .6, .9], Math.max(110, b.wdh[0] * 1.9)); } }
function route(ms) { if (location.hash === '#harz') { setEra(6, 0); harz(ms); return; } const h = location.hash.slice(1), e = ERAS.findIndex(e => 'y' + e.y === h), s = /^step-([1-9])$/.exec(h), p = PHOTOS.find(p => 'photo-' + p.y === h), g = /^(tour|railway|seilbahn|bergtheater|wendhusen)-?(\d*)$/.exec(h), n = g ? (g[2] || 1) - 1 : 0; trail = TRAILS[g?.[1]] || TOUR; if (g && trail[n]) setStop(n, ms); else if (p) setShot(p); else if (s && STEPS[s[1] - 1]) setStep(s[1] - 1, ms); else setEra(e < 0 ? 5 : e, ms); }

$('eras').onclick = e => { const i = e.target.dataset.i; if (i !== undefined) { const small = +i < 2 || era < 2; setEra(+i, small || inside ? 1200 : undefined); $('era' + i).focus(); } };
$('tWorks').onclick = () => { sel = null; setEra(era, 1000); }; $('tProd').onclick = () => setStep(0); $('tTour').onclick = () => { trail = TOUR; setStop(0); };
$('cert').onclick = () => { certain = !certain; if (certain && inside) setEra(era, 1000); else { apply(); ui(); } };
$('lab').onclick = () => { labelsOn = !labelsOn; land.year(year(), !inside, labelsOn && !shot); ui(); };
$('panel').onclick = e => { const id = e.target.id; if (id === 'tStart') { trail = TOUR; setStop(0); $('panel').focus(); } else if (id === 'tNext' || id === 'tPrev') { setStop(stop + (id === 'tNext' ? 1 : -1)); ($(id)?.disabled ? $('panel') : $(id) || $('panel')).focus(); } else if (e.target.dataset.v) { view = +e.target.dataset.v; enter(STEPS[step].id, view); ui(); $(id).focus(); } else if (id === 'next') setStep(step + 1); else if (id === 'prev') setStep(step - 1); else if (id === 'shut') { sel = null; ui(); overview(900); } else if (id === 'photo') setShot(PHOTOS.find(p => p.era === era)); else if (e.target.dataset.y) setShot(PHOTOS.find(p => p.y === +e.target.dataset.y)); else if (id === 'mFade' || id === 'mWipe') { wipe = id === 'mWipe'; ui(); blend(); } else if (id === 'look') { const k = STEPS.findIndex(s => s.b === sel); setStep(k); } if (id === 'next' || id === 'prev') ($(id) || $('panel')).focus?.(); };
$('panel').oninput = e => { if (e.target.id === 'mix') { mix = +e.target.value; blend(); } };
$('tPhoto').onclick = () => setShot(PHOTOS.find(p => p.era === era) || PHOTOS[1]);
$('labels').onclick = e => { if (e.target.dataset.id && !shot && stop < 0) select(e.target.dataset.id); };
const dlg = $('about'); const about = () => `<h2>${T('aboutH')}</h2>${UI.aboutP[lang].map(p => `<p>${p}</p>`).join('')}<ul>${Object.values(SRC).map(s => `<li><a href="${s[1]}" target="_blank" rel="noopener">${esc(s[0])}</a></li>`).join('')}</ul>`;
addEventListener('keydown', e => { if (dlg.open || !scene.visible) return; if (stop >= 0) { if (e.key === 'ArrowRight') setStop(stop + 1); if (e.key === 'ArrowLeft' && stop) setStop(stop - 1); if (e.key === 'Escape') leave(); return; } if (step < 0) return; if (e.key === 'ArrowRight') setStep(step + 1); if (e.key === 'ArrowLeft' && step) setStep(step - 1); if (e.key === 'Escape') setEra(5, 1000); });
// a look from the foreland over the works into the Harz
const far = document.createElement('button'); far.id = 'harz'; $('tools').prepend(far); const harz = ms => { if (shot || inside || step >= 0 || stop >= 0) setEra(era, 0); sel = null; ui(); light(190, -270, 620); goto(-420, 120, 420, [.86, .34, -.62], 3300, ms); hash('harz'); }; far.onclick = () => harz(1800);
let down = null; const ray = new THREE.Raycaster();
ren.domElement.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
ren.domElement.addEventListener('pointerup', e => { if (!scene.visible || !down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6 || inside || shot || stop >= 0) return; const r = ren.domElement.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1), cam); const h = ray.intersectObjects(pick.filter(o => halls[o.userData.id].visible), false)[0]; if (h) select(h.object.userData.id); });

function theme(night) { M.glass.emissiveIntensity = night ? 1.3 : 0; smokeMat.forEach(m => m.color.set(night ? 0x5d6480 : 0x8c8782)); mood(); }
function fit(w, h) { if (shot) { aim(); return; } const p = $('panel').getBoundingClientRect(), s = stage.getBoundingClientRect(); cam.clearViewOffset(); if (side()) cam.setViewOffset(w, h, folded() ? 0 : -(p.right - s.left) / 2, step < 0 && stop < 0 ? 20 : -30, w, h); else cam.setViewOffset(w, h, 0, (s.bottom - p.top) / 2 - 30, w, h); }

/* ---------- loop ---------- */
const v = new THREE.Vector3();
function place() {
  // on phones labels keep a distance, and only a few show until the visitor zooms in
  const gap = small() ? 9 : 0, most = small() && stop < 0 && cam.position.distanceTo(ctl.target) > 700 ? 5 : 99; let count = 0;
  const w = stage.clientWidth, h = stage.clientHeight, sr = stage.getBoundingClientRect(), used = ['panel', 'eras', 'tools', 'key'].map(k => $(k).getBoundingClientRect()).filter(q => q.width).map(q => [q.left - sr.left, q.top - sr.top, q.right - sr.left, q.bottom - sr.top]), hide = !labelsOn || inside; $('labels').hidden = !!hide; if (!hide) {
    tags.forEach(t => { v.copy(halls[t.b.id].position); v.y += t.b.wdh[2] + 9 + (t.b.lift || 0); t.d = v.distanceTo(cam.position) - (t.b.id === sel ? 1e4 : 0) - (year() === 2026 && t.b.pri ? 5e3 : 0) - t.b.wdh[0]; v.project(cam); t.x = (v.x + 1) / 2 * w; t.y = (1 - v.y) / 2 * h; t.ok = v.z < 1; });
    [...tags].sort((a, b) => a.d - b.d).forEach(t => { let ok = false, r, up = 0, dx = 0;
      for (const [sx, sy] of year() === 2026 && t.b.pri ? [[0,0],[0,30],[0,60],[.4,0],[-.4,0],[.4,30],[-.4,30],[.4,60],[-.4,60],[0,90],[.4,90],[-.4,90],[0,-44],[-.4,-44],[0,-74]] : [[0,0]]) { up = sy; dx = sx * t.w; r = [t.x + dx - t.w / 2 - 3, t.y - t.h - 4 - up, t.x + dx + t.w / 2 + 3, t.y - up]; ok = t.ok && count < most && r[0] > 0 && r[2] < w && r[1] > 0 && r[3] < h && (stop >= 0 && side() || t.y < used[side() ? 1 : 0][1]) && !used.some(u => r[0] < u[2] + gap && r[2] > u[0] - gap && r[1] < u[3] + gap && r[3] > u[1] - gap); if (ok) break; }
      t.el.style.visibility = ok ? '' : 'hidden'; if (ok) { count++; used.push(r); t.el.style.setProperty('--stem', Math.max(0, up + 8) + 'px'); t.el.style.zIndex = Math.max(1, Math.round(t.y - up)); t.el.style.setProperty('--sx', `calc(50% - ${Math.round(dx)}px)`); t.el.style.transform = `translate(${Math.round(t.x + dx - t.w / 2)}px,${Math.round(t.y - t.h - 2 - up)}px)`; } }); }
}
function animate(clock) {
  if (!shot) follow(inside ? .25 : 0); if (inside) { inner[inside].update(clock); ren.shadowMap.needsUpdate = true; }
  if (halls.forge.visible) halls.forge.userData.spin(clock); if (life.root.visible) life.update(clock);
  if (smoke.visible) smoke.children.forEach(s => { if (!s.visible) return; const u = s.userData, a = (u.i + (clock * .22 + u.o) % 1) / 7, k = 5 + a * 26; s.position.set(u.x - a * a * 95 - a * 12, u.y + 3 + a * 34, u.z + a * 14 * Math.sin(u.o * 9)); s.scale.set(k, k, 1); });
}
// The ironworks as a focus point of the general view (main.js). Its addresses: #ehw, #y1912, #tour-1, #step-1, #photo-1930, #harz. The railway tour (#railway, #railway-2) and the history of the lifts (#seilbahn-1) use it too.
export default {
  live: true, frame: animate, place, size: fit, theme,
  show(h, ms) { scene.visible = true; theme(W.night); route(ms); if (era < 2 && !ms && stop < 0) overview(0); },
  hide() { endShot(); inside = null; sel = null; step = stop = -1; certain = false; apply(); root.classList.remove('shot', 'tour'); if (dlg.open) dlg.close(); scene.visible = false; },
  text() { lang = W.lang; ui(); }, about
};
window.ehw = { setStop, setShot, PHOTOS, frame, scene: space, halls, sheds, inner, setEra, setStep, select, cam, ctl, M, THREE };
