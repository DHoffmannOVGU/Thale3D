// "Sun, wind and water", tab "Roofs": the cable car as a good example, with the panels on its two stations.
// Panels: energy/lift.js, written by energy/tools/lift.py from the aerial photo of 29 May 2026.
import * as THREE from './vendor/three.js';
import { SRC } from './data.js';
import { ground } from './terrain.js';
import { goto, W } from './world.js';
import { small } from './phone.js';
import { route, TOP } from './lifts.js';

Object.assign(SRC, { twoplants: ['Volksstimme (advertisement): the lift company and its two water power plants', 'https://www.volksstimme.de/varia/anzeige-unvergessliche-erlebnisse-bei-der-seilbahnen-thale-erlebniswelt-4108559'] });
const T = {
  h: ['A good example: the cable car', 'Ein gutes Beispiel: die Seilbahn'],
  p: ['Both stations of the cable car to the Hexentanzplatz have solar panels on the roof: together about 850 m², as the aerial photo of May 2026 shows. By our estimate they yield 110 to 170 MWh a year. The motor of the cable car has 198 kW. At full power that would last it for 550 to 850 hours.',
    'Beide Stationen der Kabinenbahn zum Hexentanzplatz tragen Solarmodule auf dem Dach: zusammen rund 850 m², wie das Luftbild vom Mai 2026 zeigt. Nach unserer Schätzung liefern sie 110 bis 170 MWh im Jahr. Der Motor der Seilbahn hat 198 kW. Bei voller Leistung würde das für 550 bis 850 Stunden reichen.'],
  go: [['Valley station', 'Top station'], ['Talstation', 'Bergstation']],
  note: ['How much of its power the cable car really takes from these roofs, we do not know. The company also runs the show plant by the Therme, see “Water”. Measured: the area. Estimated: 145 to 190 kWp and 750 to 900 kWh for each kWp. The single modules in the picture are assumed.',
    'Wie viel ihres Stroms die Seilbahn wirklich von diesen Dächern bezieht, wissen wir nicht. Das Unternehmen betreibt auch das Schaukraftwerk an der Therme, siehe „Wasser“. Gemessen: die Fläche. Geschätzt: 145 bis 190 kWp und 750 bis 900 kWh je kWp. Die einzelnen Module im Bild sind angenommen.']
};
const L = k => T[k][W.lang];
export const html = () => `<div class="house lift"><h3>${L('h')}</h3><p>${L('p')}</p><div class="set"><span>${L('go').map((t, i) => `<button data-lift="${i}">${t}</button>`).join("")}</span></div><p class="meta">${L('note')}</p></div>`;

// heights of the roofs in lifts.js above the ground at the end of the rope line; the valley hall is a little shorter there than in the photo, so its panels move up by 2.6 m
const ROOF = [(x, z) => x < 7.2 ? 12.17 - Math.abs(z) * .2356 : 11.56 - Math.abs(z) * .1806, (x, z) => TOP.low + .37 + (18.7 - z) * TOP.rise], MOVE = [[2.6, -.5], [0, 0]];
let made = null;
export async function show(group) {
  if (made) { group.add(made); W.dirty = true; return; }
  const D = (await import('./energy/lift.js')).default, c = route(0), P = []; if (made) return;
  [[D.valley, c.pts[0]], [D.top, c.pts.at(-1)]].forEach(([cells, o], i) => {
    const y = ground(o.x, o.z), [mx, mz] = MOVE[i];
    for (const q of cells) {
      const x = [0, 2, 4, 6].map(k => q[k] / 100 + mx), z = [1, 3, 5, 7].map(k => q[k] / 100 + mz), X = x.reduce((a, b) => a + b) / 4, Z = z.reduce((a, b) => a + b) / 4;
      const v = x.map((_, k) => { const a = X + (x[k] - X) * .94, b = Z + (z[k] - Z) * .96; return [o.x + a * c.dir.x - b * c.dir.z, y + ROOF[i](X, b) + .06, o.z + a * c.dir.z + b * c.dir.x]; });
      const up = (v[1][2] - v[0][2]) * (v[2][0] - v[0][0]) - (v[1][0] - v[0][0]) * (v[2][2] - v[0][2]) > 0; for (const t of up ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) P.push(...v[t]);
    }
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals();
  made = new THREE.Group(); made.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x1b2d52, roughness: .35, metalness: .3, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }))); group.add(made); W.dirty = true;
}
export function fly(i) { const c = route(0), p = i ? c.pts.at(-1) : c.pts[0], d = c.dir, s = i ? -1 : 1; goto(p.x + d.x * 8 * s, ground(p.x, p.z) + 7, p.z + d.z * 8 * s, i ? [d.z * .55 + d.x * .5, .85, -d.x * .55 + d.z * .5] : [-d.z * .7 - d.x * .3, .85, d.x * .7 - d.z * .3], small() ? 66 : 88); }
