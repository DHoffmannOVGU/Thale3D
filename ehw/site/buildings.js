// The buildings themselves, shared by the ironworks (app.js) and the general view (thale.js), so that both show the same ones.
import * as THREE from './vendor/three.js';
import { flatland } from './terrain.js';
import { park, landmarks } from './park.js';
import { house, detailed } from './houses.js';
import { station } from './station.js';
import { dress, skinned } from './works.js';
import { hammerworks, enamelworks } from './early.js';
import { hall, mural } from './build.js';
import { change, relief, blockAt, today, FROM } from './relief.js';

const gm = (c, o) => new THREE.MeshStandardMaterial({ color: c, roughness: 1, ...o }), footing = gm(0xa79c88);
// Stands a building on the slope, on a footing where the ground falls away. In the works yard it moves between the level ground of
// the past and today's (relief.js); the footing reaches down far enough for both.
export function seat(g, w, d, parts = [[w - .4, d - .4, 0, 0]]) {
  const c = Math.cos(g.rotation.y), s = Math.sin(g.rotation.y), at = [[0,0],[1,1],[1,-1],[-1,1],[-1,-1]].map(([a, b]) => [g.position.x + a * w / 2 * c + b * d / 2 * s, g.position.z - a * w / 2 * s + b * d / 2 * c]), moves = at.some(p => blockAt(...p));
  const place = f => { const H = at.map(p => f(...p)), lo = Math.min(...H), hi = Math.max(...H); return hi < .05 && lo > -.05 ? null : { y: lo + (hi - lo) * .6, h: (hi - lo) * .6 + 1 }; }, was = place(flatland), now = moves ? place((x, z) => today(x, z) ?? flatland(x, z)) : was, h = Math.max(was?.h || 0, now?.h || 0); if (!h) return;
  g.position.y = (relief.real ? now : was)?.y || 0; if (moves) { g.userData.seated = true; change(on => { g.position.y = (on ? now : was)?.y || 0; }); }
  parts.forEach(([a, b, x, z]) => { const f = new THREE.Mesh(new THREE.BoxGeometry(a, h, b), footing); f.position.set(x, .06 - h / 2, z); f.castShadow = f.receiveShadow = true; g.add(f); });
}
// the sheet mill's dark cross hall at its east end, and the white west gables with RST's name of about 1994
function gables(sheet) {
  const front = new THREE.Group(), cut = sheet.userData.cut, dark = gm(0x3c4246), white = gm(0xf0efea), s = new THREE.Shape([[-24.8, 0], [-24.8, 10.2], [-13.6, 14.2], [-2.4, 10.3], [9.8, 14.2], [22, 10.6], [22, 0]].map(p => new THREE.Vector2(...p))), g = new THREE.ExtrudeGeometry(s, { depth: .5, bevelEnabled: false }); g.rotateY(-Math.PI / 2); const f = new THREE.Mesh(g, white); f.position.x = -61; const x = new THREE.Mesh(new THREE.BoxGeometry(36, 13.2, 47), gm(0x5f4a3f)), t = new THREE.Mesh(new THREE.BoxGeometry(36.6, .4, 47.6), dark); x.position.set(42.8, 6.6, -1); t.position.set(42.8, 13.4, 0); for (const u of [28, 37.6, 47.2, 57.2]) { const o = new THREE.Mesh(new THREE.BoxGeometry(5.9, 3.4, 23), dark); o.position.set(u, 15.2, -12); o.castShadow = true; cut.add(o); } for (const o of [x, t, f]) o.castShadow = o.receiveShadow = true;
  const c = document.createElement('canvas'); c.width = 256; c.height = 96; const q = c.getContext('2d'); q.fillStyle = '#f0efea'; q.fillRect(0, 0, 256, 96); q.fillStyle = '#2747a5'; q.font = 'bold 84px sans-serif'; q.textAlign = 'center'; q.fillText('RST', 128, 78); const sign = new THREE.Mesh(new THREE.PlaneGeometry(8, 3), new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(c), roughness: 1 })); sign.material.map.colorSpace = THREE.SRGBColorSpace; sign.rotation.y = -Math.PI / 2; sign.position.set(-61.6, 8.6, -13.5); const gate = new THREE.Mesh(new THREE.BoxGeometry(.6, 5, 5.5), dark); gate.position.set(-61.4, 2.5, -2.5); front.add(f, sign, gate); cut.add(x, t, front); sheet.userData.front = front;
}
// One entry of B in data.js. userData.wall is the mural on the engine house, userData.front the gables of the sheet mill.
export function building(b) {
  const g = b.park ? park(b) : b.id === 'forge' ? hammerworks(b) : b.id === 'enamel0' ? enamelworks(b) : b.id === 'hbf' ? station(b) : detailed(b.id) ? house(b) : skinned(b.id) ? dress(hall(b), b.id) : hall(b); if (!b.park && (!b.f || b.y[1] >= FROM)) seat(g, b.wdh[0], b.wdh[1]);
  if (b.id === 'hbf') change(() => { g.userData.area.position.y = -g.position.y; }); // platforms and tracks follow the ground by themselves
  if (b.id === 'sheet') gables(g); if (b.id === 'engine') { const wall = mural(); wall.rotation.y = Math.PI / 2; wall.scale.set(.8, .8, 1); wall.position.set(11.1, 5, 0); g.userData.shell.add(wall); g.userData.wall = wall; }
  return g;
}
// St. Petri and the water tower
export function marks() { const o = landmarks(); seat(o.church.children[0], 26, 32, [[27, 10.4, 0, 0], [11, 32.4, .6, .8]]); seat(o.tower.children[0], 11, 11); return o; }
// Halls and sheds without a name: x, z, width, depth, height, turn, certainty, first and last year, look
export const SHEDS = [
  // from the 1953 aerial photo; the 1930 photo shows the same halls
  [-8,-60,125,24,16,-101.5,'e',1901,1991,'steelS'], [-53,-30,50,84,9,-8,'e',1950,1991,'patch'], [17,-28,28,18,8,-99,'e',1912,1991], [124,-200,73,43,10,-7,'e',1912,1969,'lights'], [106,-242,46,15,8,-7,'e',1912,1969], [149,-234,36,22,8,-7,'e',1912,1969],
  [263,-95,66,21,10,-98,'e',1912,1969], [343,-95,34,23,8,-97,'e',1912,1969,'lights'], [351,-197,28,33,10,-7,'e',1912,1969,'lights'], [339,-153,44,29,9,-97,'e',1912,1969], [396,-170,86,62,8,-97,'e',1912,1969,'bigsaw'],
  // rows of houses in the north of the works, gone when the central boiler house came
  [139,-398,64,13,7,14,'e',1912,1962,'cottage'], ...[[154.5,-340],[160.5,-319.5],[165.5,-297],[170,-277],[168,-374],[175,-347],[181,-326],[185,-303],[189,-282],[192,-381],[197,-353],[201,-332],[206,-311],[211.5,-289]].map(([x, z], i) => [x,z,i === 4 || i === 9 ? 27 : 17,12,6,-75,'e',1912,1962,'cottage']),
  // from the photos of 1985 and 1994, or on today's map
  [183,-100,64,46,9,-98,'b',1970,2006,'ridges'], [-164,-88,92,18,7,-116,'a',1970,2026,'river'], [104,-222,28,30,9,-100,'b',1970,2006,'darkbox'], [-6,14,60,16,13,-126,'b',1950,1991], [258,-380,80,50,10,-96,'a',1970,2026,'smart'], [-83,-101,27,16,11.6,-105,'b',1950,1991,'cream'], [212,-137,20,18,13,-100,'b',1970,2006,'cube'], [524,-204,78,14,10,-115,'b',1970,2006,'block'],
  [361.5,-284.5,85,30,13.2,-8.8,'a',1970,2026,'strip'], // north end of the large saw-tooth hall
  // assumed
  [132,-292,40,18,7,-20,'c',1970,1992], [60,-300,30,14,7,-50,'c',1970,1992], [300,-300,44,16,7,-10,'c',1970,1992], [250,-300,30,18,7,0,'c',1970,1992], [-100,-104,22,12,7,-102,'c',1912,1949]];
export function shed(s) { const slate = s[2] === 60, g = hall({ id: 'shed', p: [s[0], s[1]], wdh: s.slice(2, 5), rot: s[5], roof: slate ? 'slate' : 'mon', wall: slate ? 'plaster' : 'brick', cert: s[6], floors: slate ? 4 : 1 }); if (s[9]) dress(g, s[9]); if (s[8] >= FROM) seat(g, s[2], s[3]); g.userData.y = s.slice(7, 9); return g; }
