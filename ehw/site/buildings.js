// The buildings themselves, shared by the ironworks (app.js) and the general view (thale.js), so that both show the same ones.
import * as THREE from './vendor/three.js';
import { ground } from './terrain.js';
import { park, landmarks } from './park.js';
import { house, detailed } from './houses.js';
import { station } from './station.js';
import { dress, skinned } from './works.js';
import { hammerworks, enamelworks } from './early.js';
import { hall, mural } from './build.js';

const gm = (c, o) => new THREE.MeshStandardMaterial({ color: c, roughness: 1, ...o }), footing = gm(0xa79c88);
// Stands a building on the slope, on a footing where the ground falls away
export function seat(g, w, d, parts = [[w - .4, d - .4, 0, 0]]) { const c = Math.cos(g.rotation.y), s = Math.sin(g.rotation.y), H = [[0,0],[1,1],[1,-1],[-1,1],[-1,-1]].map(([a, b]) => ground(g.position.x + a * w / 2 * c + b * d / 2 * s, g.position.z - a * w / 2 * s + b * d / 2 * c)), lo = Math.min(...H), hi = Math.max(...H); if (hi < .05) return; const y = lo + (hi - lo) * .6, h = y - lo + 1; g.position.y = y; parts.forEach(([a, b, x, z]) => { const f = new THREE.Mesh(new THREE.BoxGeometry(a, h, b), footing); f.position.set(x, .06 - h / 2, z); f.castShadow = f.receiveShadow = true; g.add(f); }); }
// the sheet mill's dark cross hall at its east end, and the white west gables with RST's name of about 1994
function gables(sheet) {
  const front = new THREE.Group(), cut = sheet.userData.cut, dark = gm(0x3c4246), white = gm(0xf0efea), s = new THREE.Shape([[-22, 0], [-22, 11], [-11, 16.4], [0, 11], [11, 16.4], [22, 11], [22, 0]].map(p => new THREE.Vector2(...p))), g = new THREE.ExtrudeGeometry(s, { depth: .5, bevelEnabled: false }); g.rotateY(-Math.PI / 2); const f = new THREE.Mesh(g, white); f.position.x = -61; const x = new THREE.Mesh(new THREE.BoxGeometry(36, 14.5, 45), gm(0x5f4a3f)), t = new THREE.Mesh(new THREE.BoxGeometry(37, .8, 46), dark); x.position.set(43.6, 7.25, 0); t.position.set(43.6, 14.8, 0); for (const o of [x, t, f]) o.castShadow = o.receiveShadow = true;
  const c = document.createElement('canvas'); c.width = 256; c.height = 96; const q = c.getContext('2d'); q.fillStyle = '#f0efea'; q.fillRect(0, 0, 256, 96); q.fillStyle = '#2747a5'; q.font = 'bold 84px sans-serif'; q.textAlign = 'center'; q.fillText('RST', 128, 78); const sign = new THREE.Mesh(new THREE.PlaneGeometry(8, 3), new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(c), roughness: 1 })); sign.material.map.colorSpace = THREE.SRGBColorSpace; sign.rotation.y = -Math.PI / 2; sign.position.set(-61.6, 9.5, -10.5); const gate = new THREE.Mesh(new THREE.BoxGeometry(.6, 5, 5.5), dark); gate.position.set(-61.4, 2.5, -2.5); front.add(f, sign, gate); cut.add(x, t, front); sheet.userData.front = front;
}
// One entry of B in data.js. userData.wall is the mural on the engine house, userData.front the gables of the sheet mill.
export function building(b) {
  const g = b.park ? park(b) : b.id === 'forge' ? hammerworks(b) : b.id === 'enamel0' ? enamelworks(b) : b.id === 'hbf' ? station(b) : detailed(b.id) ? house(b) : skinned(b.id) ? dress(hall(b), b.id) : hall(b); if (!b.park && !b.f) seat(g, b.wdh[0], b.wdh[1]);
  if (b.id === 'sheet') gables(g); if (b.id === 'engine') { const wall = mural(); wall.rotation.y = Math.PI / 2; wall.scale.set(.8, .8, 1); wall.position.set(11.1, 4.2, 0); g.userData.shell.add(wall); g.userData.wall = wall; }
  return g;
}
// St. Petri and the water tower
export function marks() { const o = landmarks(); seat(o.church.children[0], 26, 32, [[27, 10.4, 0, 0], [11, 32.4, .6, .8]]); seat(o.tower.children[0], 11, 11); return o; }
// filler sheds between the documented halls: x, z, width, depth, height, turn, certainty, first and last year
const SKIN = { '-38': 'patch', 104: 'darkbox', 258: 'smart', '-164': 'river', '-9': 'steelS', '-83': 'cream', 212: 'cube', 524: 'block' };
export const SHEDS = [[-38,-42,68,80,9,3,'b',1950,1991],[-164,-88,92,18,7,-116,'a',1970,2026],[104,-222,28,30,9,-100,'b',1912,2006],[-6,14,60,16,13,-126,'b',1950,1991],[258,-380,80,50,10,-96,'a',1970,2026],[132,-292,40,18,7,-20,'c',1912,1992],[60,-300,30,14,7,-50,'c',1912,1992],[84,-262,26,16,6,-20,'c',1912,1992],[272,-160,26,18,7,-100,'c',1912,1992],[210,-128,22,16,6,-100,'c',1912,1969],[300,-300,44,16,7,-10,'c',1912,1992],[250,-300,30,18,7,0,'c',1950,1992],[-100,-104,22,12,7,-102,'c',1912,1949],[-9,-55,70,36,16,-104,'b',1901,1949],[-83,-101,27,16,11.6,-105,'b',1950,1991],[212,-137,20,18,13,-100,'b',1970,2006],[524,-204,78,14,10,-115,'b',1970,2006]];
export function shed(s) { const g = hall({ id: 'shed', p: [s[0], s[1]], wdh: s.slice(2, 5), rot: s[5], roof: s[1] < -370 ? 'saw' : s[2] === 68 ? 'gable3' : s[2] === 60 ? 'slate' : 'mon', wall: s[1] < -370 ? 'concrete' : s[2] === 60 ? 'plaster' : 'brick', cert: s[6], floors: s[2] === 60 && s[1] > 0 ? 4 : 1 }); if (SKIN[s[0]]) dress(g, SKIN[s[0]]); g.userData.y = s.slice(7); return g; }
