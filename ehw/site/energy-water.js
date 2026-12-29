// "Sun, wind and water", tab "Water": what the water power plants of Thale really fed in, from the accounts of the grid operator
// (energy/tools/hydro.py), and a look inside the show plant by the Therme (hydro.js). Two small private plants appear as one sum. Two more parts have their own files: the pumped-storage plant
// (energy-store.js) and places for more water power (energy-more.js).
import * as THREE from './vendor/three.js';
import { ground } from './terrain.js';
import { W, cam, goto } from './world.js';
import { small } from './phone.js';
import { inside, PLANT, WEIR, BASIN } from './hydro.js';
import { pin } from './energy-wind.js';
import * as store from './energy-store.js';
import * as more from './energy-more.js';
import N from './energy/numbers.js';
import D from './energy/water.js';

const sum = y => Object.values(D.kwh[y]).reduce((a, b) => a + (b || 0), 0) / 1e6, WET = sum(2024), DRY = sum(2025), BLUE = '#1583c4';
const T = {
  big: ['%a GWh in 2024, %b GWh in 2025', '%a GWh in 2024, %b GWh in 2025'],
  p: ['of electricity were fed in from the water in Thale, %c and %d of what the town uses. In 2024 that was more than all roofs with solar panels yield today, about %r GWh.', 'Strom wurden in Thale aus Wasser eingespeist, %c und %d des Verbrauchs der Stadt. 2024 war das mehr, als alle heutigen Solardächer liefern, rund %r GWh.'],
  why: ['How much there is depends on the rain, and on how much water the dams let through.', 'Wie viel es ist, hängt vom Regen ab und davon, wie viel Wasser die Talsperren abgeben.'],
  list: ['The plants by power, fed in 2024 and 2025', 'Die Anlagen nach Leistung, Einspeisung 2024 und 2025'], none: ['not listed', 'nicht aufgeführt'], tap: ['Tap a plant to fly there.', 'Tippen Sie auf eine Anlage, um hinzufliegen.'],
  chart: ['Large turbine at the Rappbode dam by month, in GWh', 'Große Turbine der Rappbodetalsperre je Monat, in GWh'],
  chartP: ['Most came in winter, just when solar panels bring little. It is the only plant with figures for each month.', 'Das meiste kam im Winter, gerade dann, wenn Solarmodule wenig bringen. Nur für diese Anlage gibt es Zahlen je Monat.'],
  parts: [['Our plants', 'Wendefurth store', 'More places'], ['Anlagen', 'Speicher Wendefurth', 'Weitere Orte']],
  not: ['Not in this list: the big plant in Wendefurth', 'Nicht in dieser Liste: das große Werk in Wendefurth'],
  notP: ['The pumped-storage plant has 80 MW, more than ten times all the others together. It makes no new electricity but moves it to the hours when it is needed.', 'Das Pumpspeicherwerk hat 80 MW, mehr als zehnmal so viel wie alle anderen zusammen. Es erzeugt keinen neuen Strom, sondern verschiebt ihn in die Stunden, in denen er gebraucht wird.'], go: ['See how it works', 'So arbeitet es'],
  note: ['Fed in under the Renewable Energy Sources Act. Electricity that an owner uses on site can be missing. The mix and the simulation do not include water power yet.', 'Einspeisung nach dem Erneuerbare-Energien-Gesetz. Strom, den ein Betreiber selbst verbraucht, kann fehlen. Im Mix und in der Simulation ist Wasserkraft noch nicht enthalten.']
};
// name, power, text; at and view for the camera
const PLANTS = [
  { k: 'therme', at: [PLANT[0] + 1, 1.6, PLANT[1]], view: [[-.8, .55, -.42], 40], n: ['Show plant by the Therme', 'Schaukraftwerk an der Therme'],
    t: [['Since 2005 the Bode turns a cell wheel 6 m wide and 6 m high here, next to a water screw. The weir above the Therme holds the river back. Water that takes the way through the plant falls 4.1 m, as the laser scan shows. A fish ladder lets fish pass.',
      'The power is meant for the lifts and the leisure park, the rest goes to the grid. About 60 kW on average are reported, which would be about 530 MWh a year. The grid accounts list only 59 MWh for 2024 and nothing for 2025. That does not prove it stood still: many running plants are missing in the 2025 list. Probably the lifts use the power themselves, as people in Thale assume. The operator has not confirmed it yet.',
      'It is registered as “Hammergraben”. In 1686 a channel of that name drove the bellows and hammers of the ironworks with water from the Bode.'],
     ['Seit 2005 dreht die Bode hier ein Zellenrad, 6 m breit und 6 m hoch, neben einer Wasserschnecke. Das Wehr oberhalb der Therme staut den Fluss. Wasser, das den Weg durch das Kraftwerk nimmt, fällt 4,1 m, wie der Laserscan zeigt. Über eine Treppe können Fische aufsteigen.',
      'Der Strom ist für die Seilbahnen und den Erlebnispark gedacht, der Rest geht ins Netz. Genannt werden im Mittel rund 60 kW, das wären rund 530 MWh im Jahr. Die Abrechnung des Netzbetreibers führt für 2024 nur 59 MWh auf und für 2025 nichts. Das beweist keinen Stillstand: In der Liste für 2025 fehlen viele laufende Anlagen. Wahrscheinlich nutzen die Seilbahnen den Strom selbst, so nimmt man es in Thale an. Der Betreiber hat es noch nicht bestätigt.',
      'Im Register heißt sie „Hammergraben“. 1686 trieb ein Graben dieses Namens mit Wasser aus der Bode Bälge und Hämmer des Hüttenwerks an.']],
    real: ['House, basin and water levels are measured. Where wheel and screw stand inside, their look, and the straight dashed way from the weir are assumed.', 'Haus, Becken und Wasserstände sind gemessen. Wo Rad und Schnecke innen stehen, ihr Aussehen und der gerade gestrichelte Weg vom Wehr sind angenommen.'] },
  { k: 'rappbode', at: [-8138, null, -4014], view: [[.75, .5, .45], 1500], n: ['Rappbode dam, large turbine', 'Rappbodetalsperre, große Turbine'],
    t: [['It runs when the dam lets water out into the reservoir below. In 2024 it gave more than twice as much as in 2025.'], ['Sie läuft, wenn die Talsperre Wasser in das Becken darunter abgibt. 2024 lieferte sie mehr als doppelt so viel wie 2025.']] },
  { k: 'drinking', at: [-8218, null, -4285], view: [[.75, .5, .45], 1500], n: ['Rappbode dam, drinking water', 'Rappbodetalsperre, Trinkwasser'],
    t: [['The drinking water for a large part of the region flows through this turbine on its way. That is why it runs so evenly. For 2025 only January to March are listed. In June 2026 it started again with a second turbine, which is expected to bring 9.6 instead of 6 GWh a year; the power shown is the one before.'], ['Das Trinkwasser für einen großen Teil der Region fließt auf seinem Weg durch diese Turbine. Deshalb läuft sie so gleichmäßig. Für 2025 sind nur Januar bis März aufgeführt. Im Juni 2026 ging sie mit einer zweiten Turbine wieder in Betrieb, die den Ertrag von 6 auf 9,6 GWh im Jahr heben soll; die Leistung hier ist die von vorher.']] },
  { k: 'wendefurth', at: [-6687, null, -3460], view: [[.8, .52, .3], 780], n: ['Wendefurth dam', 'Talsperre Wendefurth'],
    t: [['A Kaplan turbine in the dam, added from 2007 to 2009. It uses the water that the dam lets out into the Bode.'], ['Eine Kaplan-Turbine in der Staumauer, eingebaut 2007 bis 2009. Sie nutzt das Wasser, das die Talsperre in die Bode abgibt.']] },
  { k: 'private', n: ['Two small private plants', 'Zwei kleine private Anlagen'] }
].sort((a, b) => D.kw[b.k] - D.kw[a.k]); // the most powerful first
const HOME = PLANTS.findIndex(p => p.k === 'therme'); // open at the start
const L = k => T[k][W.lang], num = (v, d = 0) => v.toLocaleString(W.lang ? 'de' : 'en', { minimumFractionDigits: d, maximumFractionDigits: d }), pct = v => num(v) + (W.lang ? ' %' : '%');
const gwh = v => v === null ? L('none') : v < 1e6 ? num(v / 1000) + ' MWh' : num(v / 1e6, 1) + ' GWh', high = p => p.at[1] ?? ground(p.at[0], p.at[2]);
let now = HOME, group = null, flags = [], part = 0; const PARTS = [null, store, more]; // the part of the tab that is open

// ---- in the landscape: a pin above each plant, and the way of the water from the weir to the plant by the Therme
export function open(scene) { PARTS.forEach((p, i) => { if (i !== part) p?.close(); }); if (part) { shut(); PARTS[part].open(scene); } else plants(scene); }
export function close() { shut(); store.close(); more.close(); }
export const moving = () => store.moving() || more.moving();
function plants(scene) {
  if (group) return; group = new THREE.Group(); scene.add(group); inside(true); flags = [];
  PLANTS.forEach((p, i) => { if (!p.at) return; const f = pin(i + 1); f.position.set(p.at[0], high(p) + (i === HOME ? 8 : 45), p.at[2]); group.add(f); flags.push(f); });
  const a = new THREE.Vector3(WEIR[0] + 10, 0, WEIR[1] + 2), b = new THREE.Vector3(BASIN[3][0], 0, BASIN[3][1]), n = 40, v = []; for (let i = 0; i <= n; i++) { const p = a.clone().lerp(b, i / n); v.push(p.setY(Math.max(ground(p.x, p.z), 3.2) + .8)); }
  const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(v), new THREE.LineDashedMaterial({ color: 0xffffff, dashSize: 4, gapSize: 2.5, depthTest: false })); line.computeLineDistances(); line.renderOrder = 7; group.add(line); step(); W.dirty = true;
}
function shut() { if (!group) return; inside(false); group.removeFromParent(); group = null; flags = []; W.dirty = true; }
export function step(dt = 0) { if (part) return PARTS[part].step(dt); const k = 34 / (innerHeight - 60) * 2 * Math.tan(cam.fov * Math.PI / 360); for (const f of flags) f.scale.set(k * .76, k, 1); }
export function fly(ms) { if (part) return PARTS[part].fly(ms); const p = PLANTS[now]; if (p.at) goto(p.at[0], high(p), p.at[2], p.view[0], p.view[1] * (small() && now === HOME ? .85 : 1), ms); }

// ---- panel
export function press(d, draw, box) {
  if (d.wpart) { part = +d.wpart; draw(); fly(); box.querySelector('.eb').scrollTop = 0; box.querySelector(`[data-wpart="${part}"]`).focus({ preventScroll: true }); return; }
  if (d.wset) { store.press(d.wset); draw(); box.querySelector(`[data-wset="${d.wset}"]`).focus({ preventScroll: true }); return; }
  if (d.wmore) return more.press(d.wmore, draw, box);
  now = +d.water; fly(); draw(); box.querySelector('.wcard').scrollIntoView({ block: 'nearest' }); box.querySelector(`[data-water="${now}"]`).focus({ preventScroll: true });
}
function chart() {
  const top = 2.5, Y = v => 112 - v / top * 98, w = 24.4, name = (m, month) => new Date(2001, m, 1).toLocaleString(W.lang ? 'de' : 'en', { month }), A = D.months[2024].map(v => v / 1e6), B = D.months[2025].map(v => v / 1e6);
  const bar = (m, v, i, c) => v < .005 ? '' : `<rect x="${27 + m * w + 2 + i * 10}" y="${Y(v)}" width="9" height="${112 - Y(v)}" rx="${Math.min(2, (112 - Y(v)) / 2)}" fill="${c}"/>`, tip = m => `<b>${name(m, 'long')}</b><br>2024: ${num(A[m], 2)} GWh<br>2025: ${num(B[m], 2)} GWh`;
  return `<h3>${L('chart')}</h3><div class="legend"><span><i style="background:${BLUE}"></i>2024</span><span><i style="background:${PALE}"></i>2025</span></div><div class="plot"><div class="tip" hidden></div><svg viewBox="0 0 322 130" role="img" aria-label="${L('chart')}: ${A.map((_, m) => tip(m).replace(/<[^>]*>/g, ' ')).join('; ')}">
    ${[0, 1, 2].map(v => `<path class="grid" d="M24 ${Y(v)}H320"/><text x="19" y="${Y(v) + 4}" text-anchor="end">${v}</text>`).join('')}${A.map((v, m) => `${bar(m, v, 0, BLUE)}${bar(m, B[m], 1, PALE)}<text x="${27 + m * w + 11.5}" y="126" text-anchor="middle">${name(m, 'short')[0]}</text><rect class="hit" x="${27 + m * w}" y="10" width="${w}" height="118" data-tip="${tip(m)}"/>`).join('')}</svg></div><p>${L('chartP')}</p>`;
}
const PALE = '#0b3c5d'; // the year with little water, darker so that both stay apart without colour vision
export const html = () => `<div class="set wparts" role="group"><span>${L('parts').map((n, i) => `<button data-wpart="${i}" aria-pressed="${i === part}">${n}</button>`).join('')}</span></div>${part ? PARTS[part].html() : list()}`;
function list() {
  const p = PLANTS[now], put = s => s.replace('%a', num(WET)).replace('%b', num(DRY)).replace('%c', pct(WET / N.need * 100)).replace('%d', pct(DRY / N.need * 100)).replace('%r', num(N.choice.roof[0]));
  const row = (q, i) => { const text = `<b>${i + 1}. ${q.n[W.lang]}</b><small>${num(D.kw[q.k])} kW · ${gwh(D.kwh[2024][q.k])} · ${gwh(D.kwh[2025][q.k])}</small>`; return `<li>${q.at ? `<button data-water="${i}" aria-pressed="${i === now}">${text}</button>` : `<div>${text}</div>`}</li>`; };
  return `<p class="big">${put(L('big'))}</p><p>${put(L('p'))} ${L('why')}</p><h3>${L('list')}</h3><p class="meta">${L('tap')}</p><ol class="wlist">${PLANTS.map(row).join('')}</ol>
    <div class="house wcard"><h3>${p.n[W.lang]}</h3>${p.t[W.lang].map(t => `<p>${t}</p>`).join('')}${p.real ? `<p class="meta">${p.real[W.lang]}</p>` : ''}</div>${chart()}
    <h3>${L('not')}</h3><p>${L('notP')}</p><p><button data-wpart="1">${L('go')}</button></p><p class="meta">${L('note')}</p>`;
}
