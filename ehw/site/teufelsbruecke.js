// The Teufelsbrücke, the footbridge just below the Bodekessel: green steel, a deck of planks, and the sign with the red devil's head.
// Place from OpenStreetMap, height of the deck from the state's surface model of 2024. Shape, colours and the sign follow photos by eye;
// which end the sign stands at is assumed, and so is what lies below the deck. The lettering and the head are our own drawing.
import * as THREE from './vendor/three.js';
import { ground } from './terrain.js';
import { paint } from './sights-kit.js';

const A = [-1322.6, 45.3, 424.8], B = [-1312.3, 45.1, 419.5], WIDE = 1.7; // from the west bank to the side of the Schurre, where the walls of the gorge reach the deck in the laser scan
const GREEN = 0x1c7362, DARK = 0x175c50, PLANK = [0x9a9188, 0xa59b90, 0x8d847c, 0x958a80], STONE = 0x8a8578, WOOD = 0x4d3a30;

function board() { // the arched board with the name
  const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#8d7463'; x.fillRect(0, 0, 1024, 256); x.globalAlpha = .25; for (let i = 0; i < 90; i++) { x.fillStyle = i % 2 ? '#3a2b22' : '#94806f'; x.fillRect(0, i * 2.9, 1024, 1); } x.globalAlpha = 1;
  x.fillStyle = '#17110e'; x.font = 'bold 128px Georgia, "Times New Roman", serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('Teufels', 235, 132, 390); x.fillText('Brücke', 795, 132, 370); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const n = 24, w = 2.7, h = .46, v = [], uv = [], idx = [], rise = u => .3 * (1 - (2 * u - 1) ** 2);
  for (const side of [1, -1]) { const k = v.length / 3; for (let i = 0; i <= n; i++) { const u = i / n; for (const e of [0, 1]) { v.push((u - .5) * w * side, rise(u) + e * h, side * .045); uv.push(u, e); } if (i < n) idx.push(k + i * 2, k + i * 2 + 2, k + i * 2 + 1, k + i * 2 + 1, k + i * 2 + 2, k + i * 2 + 3); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: t, roughness: .9 }));
}
function devil() { // his head, the same from both sides
  const K = paint(), red = 0xc62a20, black = 0x1d1613, bone = 0xd9cba8;
  K.geo(red, new THREE.SphereGeometry(.2, 16, 12).scale(.85, 1.15, .6)); K.geo(red, new THREE.ConeGeometry(.1, .24, 8).rotateX(Math.PI).scale(1, 1, .6), 0, -.28, 0);
  for (const s of [-1, 1]) { K.geo(bone, new THREE.ConeGeometry(.045, .2, 8), s * .13, .27, 0, [0, 0, -s * .45]); K.geo(red, new THREE.ConeGeometry(.05, .2, 6), s * .22, .06, 0, [0, 0, -s * 1.2]);
    for (const f of [-1, 1]) { K.geo(0xf0e6c8, new THREE.SphereGeometry(.034, 8, 6), s * .07, .05, f * .105); K.geo(black, new THREE.SphereGeometry(.017, 6, 5), s * .068, .048, f * .135); K.geo(black, new THREE.BoxGeometry(.12, .026, .03), s * .075, .108, f * .11, [0, 0, s * .4]); K.geo(black, new THREE.BoxGeometry(.075, .02, .02), s * .04, -.115, f * .115, [0, 0, s * .3]); } }
  for (const f of [-1, 1]) { K.geo(red, new THREE.ConeGeometry(.035, .1, 7).rotateX(f * 1.2), 0, -.02, f * .14); K.geo(black, new THREE.ConeGeometry(.035, .11, 6).rotateX(Math.PI), 0, -.24, f * .07); } return K.done();
}
function net() { // wire mesh between the posts
  const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'); x.strokeStyle = '#1c7362'; x.lineWidth = 5; x.strokeRect(0, 0, 32, 32); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshStandardMaterial({ map: t, transparent: true, side: THREE.DoubleSide, roughness: .8, depthWrite: false });
}
export function teufelsbruecke() {
  const g = new THREE.Group(), dx = B[0] - A[0], dz = B[2] - A[2], L = Math.hypot(dx, dz), H = WIDE / 2, K = paint(), wire = net(); g.position.set((A[0] + B[0]) / 2, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2); g.rotation.set(0, -Math.atan2(dz, dx), Math.atan((B[1] - A[1]) / L), 'YXZ'); // x along the bridge, 0 in the middle, y = 0 on the planks
  for (let i = 0, n = Math.round(L / .16); i < n; i++) K.box(PLANK[i * 7 % 4], L / n - .012, .05, WIDE - .06, -L / 2 + (i + .5) * L / n, -.05, 0);
  for (const s of [-1, 1]) {
    K.box(DARK, L, .3, .12, 0, -.36, s * (H - .2)); K.box(GREEN, L, .14, .07, 0, -.1, s * H); K.box(GREEN, L, .08, .16, 0, 1.14, s * H); K.box(GREEN, L, .045, .045, 0, .95, s * (H - .1)); // beam, lower edge, broad rail on top, handrail inside
    const n = 8; for (let i = 0; i <= n; i++) K.box(GREEN, .07, 1.2, .07, -L / 2 + .04 + (L - .08) * i / n, -.06, s * H);
    const p = new THREE.Mesh(new THREE.PlaneGeometry(L, 1), wire), uv = p.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * L / .07, uv.getY(i) / .07); p.position.set(0, .58, s * H); g.add(p);
  }
  for (let i = 0; i <= 5; i++) K.box(DARK, .1, .14, WIDE - .3, -L / 2 + L * i / 5, -.3, 0);
  for (const [e, p] of [[-1, A], [1, B]]) { let low = 0; for (const s of [-1, 1]) low = Math.min(low, ground(p[0] - dz / L * s, p[2] + dx / L * s) - p[1]); K.box(STONE, 1.1, .4 - low + 1.2, WIDE + .6, e * (L / 2 + .1), low - 1.2 - .06 - .36, 0); K.box(STONE, .9, .3, WIDE + .5, e * (L / 2 + .45), -.34, 0); }
  const end = L / 2 - .3; for (const s of [-1, 1]) { K.box(GREEN, .11, 2.75, .11, end, -.1, s * (H + .06)); K.box(WOOD, .1, .5, .1, end, 2.62, s * (H + .5)); }
  // steps of granite from the deck up to the path on both banks
  for (const [e, p] of [[-1, A], [1, B]]) for (let i = 0; i < 9; i++) { const t = .2 + i * .33, x = p[0] + dx / L * e * t, z = p[2] + dz / L * e * t, y = Math.max(ground(x, z) - p[1] + .18, .1); K.box([0x918b7d, 0x857f73, 0x9a9484][i % 3], .42, 1.2, WIDE + .15 + (i * 7 % 3) * .12, e * (L / 2 + t), y - 1.2, 0); }
  const steel = K.done(); g.add(steel); const sign = board(), head = devil(); sign.position.set(end, 2.6, 0); sign.rotation.y = Math.PI / 2; head.position.set(end, 3.16, 0); head.rotation.y = Math.PI / 2; g.add(sign, head);
  g.traverse(o => { if (o.isMesh && o.material !== wire) o.castShadow = o.receiveShadow = true; }); return g;
}
