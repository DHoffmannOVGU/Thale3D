// The hall of the Central-Theater from inside, for the stops of cinema-tour.js with the field hall: 'now' or 'first'. Fetched only then.
// Today's hall is read by eye from three photos of Bodetal Tourismus: 8 rows of three blocks with four seats, 96 in all, red and dark blue
// walls, the red curtain, the piano under the screen, the glass wall of the café. Sizes are fitted to the surveyed outline of the hall.
// Of the hall in 1911 nothing is known but the opening: chairs, piano player and audience are assumed. Both films are our own.
import * as THREE from './vendor/three.js';
import { paint } from './sights-kit.js';
import { group, FOLK } from './mini-folk.js';
import { AT, TURN, spot } from './cinema-tour.js';
import { stand, level, HEADING, W, D, END } from './cinema.js';

const FLOOR = 1.1, X0 = .32, X1 = W + .13, MID = (X0 + X1) / 2, STAGE = END + 1.5, BACK = -D - .15, TOP = 7.55, RED = 0x6f2222, BLUE = 0x1f2242, GOLD = 0xb98a4e, SEATS = [0xb93a2b, 0x1f5d78, 0x55315c];
const row = i => -14.6 - i * 1.02, step = i => FLOOR + (7 - i) * .07, seat = (b, s) => MID + (b - 1) * 3.2 + (s - 1.5) * .58; // i counts from the back
const frame = (g, past) => { g.position.set(AT[0], level(past), AT[1]); g.rotation.y = TURN / 180 * Math.PI; return g; };

// Walls and ceiling have one side only: seen from outside they vanish, from inside they close the room. They still keep the sun out
function room(old) {
  const pos = [], col = [], tone = new THREE.Color(), face = (c, want, ...p) => { const [a, b, d] = p.map(q => new THREE.Vector3(...q)), n = b.clone().sub(a).cross(d.clone().sub(a)); if (n.dot(new THREE.Vector3(...want)) < 0) p.reverse(); tone.setHex(c); for (const q of [p[0], p[1], p[2], p[0], p[2], p[3]]) { pos.push(...q); col.push(tone.r, tone.g, tone.b); } };
  const up = old ? 0xb9a27c : RED, foot = old ? 0x5b4030 : BLUE, high = old ? 0xcdbb98 : BLUE, lid = old ? 0xcbbd9f : 0x1d1a1c;
  for (const [x, n] of [[X0, 1], [X1, -1]]) for (const [c, a, b] of [[foot, -.5, 2.3], [up, 2.3, 5.9], [high, 5.9, TOP - .5]]) face(c, [n, 0, 0], [x, a, BACK], [x, a, END + .1], [x, b, END + .1], [x, b, BACK]);
  for (const [x, n] of [[X0, 1], [X1, -1]]) face(high, [n, -1, 0], [x, TOP - .5, BACK], [x, TOP - .5, END + .1], [x + n * 1.9, TOP + .1, END + .1], [x + n * 1.9, TOP + .1, BACK]); face(lid, [0, -1, 0], [X0 + 1.9, TOP + .1, BACK], [X1 - 1.9, TOP + .1, BACK], [X1 - 1.9, TOP + .1, END + .1], [X0 + 1.9, TOP + .1, END + .1]);
  face(old ? up : 0x141214, [0, 0, 1], [X0, -.5, END + .1], [X1, -.5, END + .1], [X1, TOP + .1, END + .1], [X0, TOP + .1, END + .1]); const wall = (c, x0, x1, y0, y1) => face(c, [0, 0, -1], [x0, y0, BACK], [x1, y0, BACK], [x1, y1, BACK], [x0, y1, BACK]);
  if (old) wall(up, X0, X1, -.5, TOP + .1); else { wall(BLUE, X0, X1, -.5, 2); wall(RED, X0, X1, 4.45, 6); wall(BLUE, X0, X1, 6, TOP + .1); wall(BLUE, X0, X0 + 2.1, 2, 4.45); }
  for (const x of [MID - 1.1, MID + .5]) for (const [c, e, z] of [[0xd8d8d4, .4, .03], [0x101014, .36, .05]]) face(c, [0, 0, -1], [x - e, 6.76 - e * .5, BACK - z], [x + e, 6.76 - e * .5, BACK - z], [x + e, 6.76 + e * .5, BACK - z], [x - e, 6.76 + e * .5, BACK - z]); // windows of the projection room
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95, shadowSide: THREE.DoubleSide })); m.castShadow = m.receiveShadow = true; return m;
}

// Film pictures, drawn for every moment t in seconds. Hills as in the valley behind the station: Hexentanzplatz to the left, Roßtrappe to the right
const hills = (g, c, y, f) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, 144); g.lineTo(0, y); for (const [x, h] of [[30, .9], [78, 1], [104, .95], [116, .45], [126, 0], [138, .1], [150, .7], [164, 1.05], [186, .85], [256, .5]]) g.lineTo(x, y + 26 - h * f); g.lineTo(256, 144); g.fill(); };
function arrival(g, t) { // an invented silent film: a train comes in
  const s = t % 14, r = k => Math.abs(Math.sin(k * 127.1 + Math.floor(t * 12) * 311.7) * 43758.5) % 1; g.fillStyle = '#cfc8b6'; g.fillRect(0, 0, 256, 144);
  if (s < 3) { g.fillStyle = '#17150f'; g.fillRect(0, 0, 256, 144); g.strokeStyle = g.fillStyle = '#d9d2bf'; g.lineWidth = 2; g.strokeRect(14, 12, 228, 120); g.lineWidth = 1; g.strokeRect(19, 17, 218, 110); g.textAlign = 'center'; g.font = 'bold 22px Georgia, serif'; g.fillText('Ein Zug kommt an', 128, 72); g.font = 'italic 13px Georgia, serif'; g.fillText('Thale am Harz', 128, 96); }
  else {
    hills(g, '#8f897b', 44, 34); hills(g, '#6b665a', 78, 20); g.fillStyle = '#a39c8a'; g.fillRect(0, 108, 256, 36); g.fillStyle = '#3b382f'; g.fillRect(0, 117, 256, 2); g.fillStyle = '#7b7566'; g.fillRect(0, 124, 256, 20);
    const q = Math.min(1, (s - 3) / 8), x = 270 - 212 * (1 - (1 - q) ** 2), spin = x * .35; g.fillStyle = '#16140f'; g.fillRect(x, 92, 44, 13); g.fillRect(x + 34, 80, 18, 26); g.fillRect(x + 5, 80, 6, 13); g.fillRect(x + 19, 87, 7, 6); g.fillRect(x + 32, 78, 22, 3);
    for (const [d, k] of [[8, 5], [21, 7], [36, 7]]) { g.beginPath(); g.arc(x + d, 117 - k, k, 0, 7); g.fill(); g.strokeStyle = '#a39c8a'; g.beginPath(); g.moveTo(x + d - k * Math.cos(spin), 117 - k - k * Math.sin(spin)); g.lineTo(x + d + k * Math.cos(spin), 117 - k + k * Math.sin(spin)); g.stroke(); }
    for (let i = 0; i < 4; i++) { const w = x + 58 + i * 50; g.fillStyle = '#2b2820'; g.fillRect(w, 84, 46, 25); g.fillRect(w - 2, 81, 50, 4); g.fillStyle = '#cfc8b6'; for (let k = 0; k < 5; k++) g.fillRect(w + 4 + k * 8.4, 89, 5, 8); g.fillStyle = '#16140f'; for (const k of [9, 37]) { g.beginPath(); g.arc(w + k, 112, 5, 0, 7); g.fill(); } }
    for (let i = 0; i < 9; i++) { const a = (t * .5 + i / 9) % 1; g.fillStyle = `rgba(240,236,224,${.75 * (1 - a)})`; g.beginPath(); g.arc(x + 8 + a * 74, 76 - a * 46, 4 + a * 15, 0, 7); g.fill(); }
    g.fillStyle = '#16140f'; for (const [i, w] of [28, 44, 212, 232].entries()) { const y = 134 - Math.abs(Math.sin(t * 2 + i)) * 1.2; g.fillRect(w - 3, y - 17, 7, 17); g.beginPath(); g.arc(w, y - 20, 3.2, 0, 7); g.fill(); g.fillRect(w - 5, y - 24, 10, 2); g.fillRect(w - 3, y - 28, 6, 5); if (q > .5) g.fillRect(w + 4, y - 22 - 5 * Math.abs(Math.sin(t * 6 + i)), 2, 9); }
  }
  g.fillStyle = `rgba(0,0,0,${.05 + r(1) * .13})`; g.fillRect(0, 0, 256, 144); g.fillStyle = 'rgba(245,240,225,.6)'; if (r(2) > .4) g.fillRect(r(3) * 256, 0, 1, 144); g.fillStyle = 'rgba(20,18,12,.7)'; for (let i = 0; i < 4; i++) g.fillRect(r(5 + i) * 256, r(9 + i) * 144, 2, 2);
}
function witches(g, t) { // an invented film in colour: Walpurgis Night over the gorge
  const k = g.createLinearGradient(0, 0, 0, 144); k.addColorStop(0, '#0d1140'); k.addColorStop(.6, '#5a2f78'); k.addColorStop(1, '#d9693a'); g.fillStyle = k; g.fillRect(0, 0, 256, 144);
  g.fillStyle = '#fff'; for (let i = 0; i < 46; i++) { g.globalAlpha = .35 + .6 * Math.abs(Math.sin(t * 1.3 + i * 2.1)); g.fillRect(i * 83.7 % 256, i * 37.3 % 78, 1.4, 1.4); } g.globalAlpha = 1; g.fillStyle = '#f7edc4'; g.beginPath(); g.arc(152, 42, 24, 0, 7); g.fill(); g.fillStyle = '#e6d8a4'; for (const [x, y, r] of [[145, 36, 5], [160, 50, 4], [158, 33, 3]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  hills(g, '#43265c', 64, 36); hills(g, '#1b1230', 94, 24); const f = .6 + .4 * Math.sin(t * 9) * Math.sin(t * 5.3), h = g.createRadialGradient(80, 98, 1, 80, 98, 26); h.addColorStop(0, `rgba(255,190,80,${f})`); h.addColorStop(1, 'rgba(255,120,30,0)'); g.fillStyle = h; g.fillRect(50, 70, 60, 56);
  for (let i = 0; i < 4; i++) { const a = ((t + i * 1.1) % 9) / 9, z = i ? .55 : 1; g.save(); g.translate(-30 + a * 316, 44 + i * 9 + 13 * Math.sin(a * 7 + i)); g.rotate(-.1 + .14 * Math.cos(a * 7 + i)); g.scale(z, z); g.fillStyle = '#0a0714'; g.fillRect(-20, 0, 42, 2); g.beginPath(); g.moveTo(-18, 1); g.lineTo(-33, -5); g.lineTo(-33, 7); g.fill(); g.beginPath(); g.moveTo(-9, 1); g.lineTo(7, 1); g.lineTo(3, -14); g.lineTo(-13, -4 + 2 * Math.sin(t * 11)); g.fill(); g.beginPath(); g.arc(4, -17, 4, 0, 7); g.fill(); g.beginPath(); g.moveTo(-5, -19); g.lineTo(11, -19); g.lineTo(-2, -33); g.fill(); g.restore(); }
}

const ROOMS = {}, bright = c => new THREE.MeshBasicMaterial({ color: c, toneMapped: false });
function build(kind) {
  const old = kind === 'first', all = new THREE.Group(), g = frame(new THREE.Group(), old), K = stand(paint(), old); all.add(g); g.add(room(old));
  // floor in low steps, stage, frame of the screen and curtain
  K.box(old ? 0x6d4c33 : 0x2c2c36, X1 - X0, .5, BACK - END, MID, FLOOR - .5, (BACK + END) / 2); for (let i = 0; i < 7; i++) K.box(old ? 0x6d4c33 : 0x2c2c36, X1 - X0, (7 - i) * .07, 1.02 + (i ? 0 : 2), MID, FLOOR, row(i) + (i ? 0 : 1));
  K.box(old ? 0x7a5638 : RED, X1 - X0, 2.05, .2, MID, FLOOR, STAGE); if (!old) for (const s of [-1, 1]) for (const [w, h, x, y] of [[.03, 1.7, -.33, 0], [.03, 1.7, .33, 0], [.69, .03, 0, 1.7]]) K.box(0xd8cfd0, w, h, .02, MID + s * 4.3 + x, FLOOR + .03 + y, STAGE + .11);
  const cloth = old ? 0x7c2b26 : 0xa8351f, folds = (x0, x1, y0, y1, z) => { const n = Math.round((x1 - x0) / .17); for (let i = 0; i < n; i++) { const a = x0 + (x1 - x0) * i / n, b = x0 + (x1 - x0) * (i + 1) / n, m = (a + b) / 2; K.quad(cloth, [a, y0, z], [m, y0, z + .11], [m, y1, z + .11], [a, y1, z]).quad(cloth, [m, y0, z + .11], [b, y0, z], [b, y1, z], [m, y1, z + .11]); } };
  for (const s of [-1, 1]) folds(...(s < 0 ? [X0 + .25, X0 + 1.55] : [X1 - 1.55, X1 - .25]), FLOOR + 2.05, 6.9, STAGE - .15); folds(X0 + .1, X1 - .1, 6.55, TOP, STAGE - .02);
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(8.9, 4.6), bright(old ? 0x2a1a14 : 0x08080a)); m.position.set(MID, 5.05, STAGE - .52); g.add(m); }
  // upright piano under the screen
  K.box(0x4a2c1c, 1.5, 1.25, .42, MID, FLOOR, STAGE + .33).box(0x3d2416, 1.5, .1, .3, MID, FLOOR + .68, STAGE + .66).box(0xf2ede0, 1.3, .03, .16, MID, FLOOR + .78, STAGE + .7).box(0x5a3a26, .7, .5, .36, MID, FLOOR, STAGE + 1.35);
  // seats: today a folding seat with a wooden back and a ledge behind each block; in 1911 plain chairs
  for (let i = 0; i < 8; i++) for (let b = 0; b < 3; b++) { const z = row(i), y = step(i), c = SEATS[(i + b) % 3];
    for (let s = 0; s < 4; s++) { const x = seat(b, s); if (old) { K.box(0x7a5230, .42, .05, .42, x, y + .43, z).box(0x7a5230, .42, .32, .04, x, y + .58, z + .2); for (const u of [-.19, .19]) K.box(0x6a4526, .04, .9, .04, x + u, y, z + .2).box(0x6a4526, .04, .43, .04, x + u, y, z - .19); } else K.box(c, .48, .12, .46, x, y + .36, z).box(c, .5, .52, .1, x, y + .46, z + .24).box(GOLD, .5, .56, .03, x, y + .45, z + .305).box(0x2a2a30, .1, .36, .3, x, y, z + .1); }
    if (!old) { K.box(GOLD, 2.36, .04, .26, seat(b, 1.5), y + .74, z + .47); for (const u of [-1.2, 1.2]) K.box(c, .08, .14, .42, seat(b, 1.5) + u, y + .52, z).bar(0x9a9da2, [seat(b, 1.5) + u, y, z + .15], [seat(b, 1.5) + u, y + .74, z + .5], .04); } }
  if (!old) { // the café behind glass, and the openings of the projection room above it
    const c0 = X0 + 2.1, z1 = BACK + 3.4; for (const x of [c0, c0 + 3, c0 + 6, X1 - .06]) K.box(BLUE, .12, 2.45, .12, x, 2, BACK); for (const y of [2, 4.4]) K.box(BLUE, X1 - c0, .08, .12, (c0 + X1) / 2, y, BACK); K.box(0x4a3a30, X1 - c0, .05, 3.4, (c0 + X1) / 2, FLOOR + .5, BACK + 1.7).quad(0x2b2d55, [c0, 1.5, BACK], [c0, 1.5, z1], [c0, 4.45, z1], [c0, 4.45, BACK]).quad(0x2b2d55, [X1, 1.5, BACK], [X1, 1.5, z1], [X1, 4.45, z1], [X1, 4.45, BACK]).quad(0x23201f, [c0, 4.45, BACK], [X1, 4.45, BACK], [X1, 4.45, z1], [c0, 4.45, z1]).quad(0x2b2d55, [c0, 1.5, z1], [X1, 1.5, z1], [X1, 4.45, z1], [c0, 4.45, z1]);
    for (const x of [c0 + 1.3, c0 + 4.2, c0 + 7.2]) { K.box(0x9c2c26, 1.1, .05, .8, x, FLOOR + 1.25, BACK + .9).box(0x3a2c22, .1, .75, .1, x, FLOOR + .5, BACK + .9); for (const s of [-.8, .8]) K.box(0x5a3a26, .4, .45, .4, x + s, FLOOR + .5, BACK + .9).box(0x5a3a26, .05, .5, .4, x + s * 1.22, FLOOR + .95, BACK + .9); } K.box(0xe8dcb8, 2.2, 1.3, .06, c0 + 5, 2.5, z1 - .08).box(0x3a2418, 2, 1.1, .06, c0 + 5, 2.6, z1 - .12); for (let i = 0; i < 9; i++) K.box([0xc9b48c, 0x8fa9b0, 0xb5624a][i % 3], .1, .28, .1, c0 + 4.2 + i * .2, 3, z1 - .2);
    K.box(0xe9e2d0, .95, 2.05, .05, X0 + 1.1, FLOOR + .5, BACK - .02);
  }
  all.add(K.done());
  // lamps on the walls, dim while the film runs
  const lamps = new THREE.Group(), lamp = new THREE.BoxGeometry(.1, .62, .16), glow = bright(old ? 0xffc873 : 0xffd9b0); for (const x of [X0 + .08, X1 - .08]) for (const z of [-15, -18.6, -22.2]) { const m = new THREE.Mesh(lamp, glow); m.position.set(x, 4.3, z); lamps.add(m); } g.add(lamps); for (const z of [-15.5, -21]) { const l = new THREE.PointLight(old ? 0xffb866 : 0xffc9a8, 15, 11, 1.6); l.position.set(MID, 5.6, z); g.add(l); }
  // screen and the beam of the projector
  const o = document.createElement('canvas'); o.width = 256; o.height = 144; const pen = o.getContext('2d'), tex = new THREE.CanvasTexture(o); tex.colorSpace = THREE.SRGBColorSpace; tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter;
  const sw = old ? 4.6 : 6, sh = old ? 3 : 3.3, sy = 5.05, screen = new THREE.Mesh(new THREE.PlaneGeometry(sw, sh), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); screen.position.set(MID, sy, STAGE - .45); g.add(screen);
  const eye = [MID + .5, 6.78, BACK - .1], q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [MID + a * sw / 2, sy + b * sh / 2, STAGE - .4]), beam = new THREE.BufferGeometry(); beam.setAttribute('position', new THREE.Float32BufferAttribute(q.flatMap((p, i) => [...eye, ...p, ...q[(i + 1) % 4]]), 3));
  const ray = new THREE.Mesh(beam, new THREE.MeshBasicMaterial({ color: 0xdfe6ff, transparent: true, opacity: .035, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); ray.renderOrder = 5; g.add(ray);
  const shine = new THREE.PointLight(0xdcdcff, 9, 12, 1.4); shine.position.set(MID, 4.2, STAGE + 2.4); g.add(shine);
  // people. Heads and hats against the bright screen; the film of today plays to a few of the 96 seats
  const at = (x, y, z, ...r) => { const [a, b] = spot(x, z); return [a, level(old) + y, b, HEADING, ...r]; }, sit = { sit: 1, speed: .4 }, coat = old ? [0x3a3436, 0x4b3f36, 0x59463a, 0x6b5a48, 0x2f3540, 0x7a6a58] : [0x3f7f52, 0xe8c33c, 0x2f5f9e, 0xd9763a, 0x7b4a86, 0x9aa858], sets = [[], [], []];
  for (let i = 0; i < 8; i++) for (let b = 0; b < 3; b++) for (let s = 0; s < 4; s++) { const n = i * 12 + b * 4 + s; if ((n * 37 + i * 11) % 10 < (old ? 3 : 7)) continue; sets[old ? [0, 1, 1, 2][(n * 7 + i) % 4] : n % 2].push(at(seat(b, s), step(i) - .02, row(i) + .06, coat[(n * 5) % 6], sit)); }
  [old ? FOLK.groom : FOLK.man, old ? FOLK.lady : FOLK.woman, FOLK.man].forEach((f, i) => { if (sets[i].length) all.add(group(f(), sets[i])); });
  if (old) all.add(group(FOLK.suit(), [at(MID, FLOOR + .06, STAGE + 1.38, 0, { sit: 1, arms: 1.15, wave: .16, speed: 7 })]));
  let last = -1; const draw = old ? arrival : witches; draw(pen, old ? 7 : 4); return Object.assign(all, { tick(t) { const n = Math.floor(t * (old ? 14 : 20)); if (n === last) return; last = n; draw(pen, t + (old ? 5 : 3)); tex.needsUpdate = true; const f = old ? .8 + .2 * Math.sin(n * 2.7) * Math.sin(n * 1.3) : 1; ray.material.opacity = .035 * f; shine.intensity = 9 * f; } });
}
export function show(kind, parent) { if (kind && !ROOMS[kind]) parent.add(ROOMS[kind] = build(kind)); for (const k in ROOMS) ROOMS[k].visible = k === kind; }
export const tick = t => { for (const k in ROOMS) if (ROOMS[k].visible) ROOMS[k].tick(t); };
