// "Sun, wind and water", tab "Water", part "Wendefurth": how the pumped-storage plant works, then and now, summer and winter, and what it could do
// for Thale (energy/tools/storage.py). A clock runs through the day: the mark in the chart, the water in the pipes and the level of the upper basin.
import * as THREE from './vendor/three.js';
import { ground, SEA } from './terrain.js';
import { W, goto, still } from './world.js';
import { small } from './phone.js';
import D from './energy/storage.js';

const OUT = '#1583c4', IN = '#0b3c5d'; // delivering, pumping
const T = {
  big: ['A store for %n nights', 'Ein Speicher für %n Nächte'],
  p: ['Wendefurth has a second, far bigger water power plant. It works like a battery: when electricity is plentiful and cheap, it pumps water from the lake 126 m up into a basin. When electricity is scarce and dear, the water runs back down through the turbines. One full basin gives 523 MWh. Thale needs about 80 MWh in a night.',
    'In Wendefurth steht ein zweites, viel größeres Wasserkraftwerk. Es arbeitet wie eine Batterie: Ist Strom reichlich und billig, pumpt es Wasser aus dem See 126 m hinauf in ein Becken. Ist Strom knapp und teuer, läuft das Wasser durch die Turbinen zurück. Ein volles Becken liefert 523 MWh. Thale braucht in einer Nacht rund 80 MWh.'],
  h: ['Coal then, solar now', 'Früher Kohle, heute Sonne'],
  y: ['Year', 'Jahr'], s: ['Season', 'Jahreszeit'], seasons: [['Summer', 'Winter'], ['Sommer', 'Winter']], out: ['Delivers', 'Liefert'], in: ['Pumps', 'Pumpt'],
  axis: ['Share of the day’s pumping and delivery by hour, in %', 'Anteil am Pumpen und Liefern des Tages je Stunde, in %'],
  say: {
    '2016summer': ['Even in the summer of 2016, %n% of the pumping was done at night.', 'Noch im Sommer 2016 wurde zu %n % nachts gepumpt.'],
    '2025summer': ['In summer the pumps now run on the midday sun: %m% of the pumping falls between 9 am and 5 pm, only %n% at night. The water comes back down in the evening.', 'Im Sommer laufen die Pumpen heute mit der Mittagssonne: %m % des Pumpens liegen zwischen 9 und 17 Uhr, nur %n % in der Nacht. Abends kommt das Wasser zurück.'],
    '2016winter': ['In the winter months of 2016 it was night almost every time: %n% of the pumping.', 'In den Wintermonaten 2016 war es fast immer die Nacht: %n % des Pumpens.'],
    '2025winter': ['In winter the plant turns the day around: %n% of the pumping is done at night, when little electricity is needed and the wind still blows. It delivers in the morning and in the early evening.', 'Im Winter dreht sich der Tag um: %n % des Pumpens geschehen nachts, wenn wenig Strom gebraucht wird und der Wind trotzdem weht. Geliefert wird morgens und am frühen Abend.']
  },
  group: ['Hours of all pumped-storage plants in the 50Hertz grid area. Wendefurth is one of them; no hours are published for it alone. Summer: May to August, winter: January, February, November, December.', 'Stunden aller Pumpspeicherwerke im Netzgebiet von 50Hertz. Wendefurth ist eines davon, einzeln werden keine Stunden veröffentlicht. Sommer: Mai bis August, Winter: Januar, Februar, November, Dezember.'],
  past: [['The plant was built from 1960 and has run since 1967. Coal power stations are slow to turn down, so there was too much electricity at night. Plants like this one used it to pump, and delivered at the daytime peak.',
    'Vattenfall rebuilt it from 2012 to 2014 for about 40 million euros. Since then solar power has made midday the cheap time, and plants like this often run two rounds a day.'],
  ['Das Werk wurde ab 1960 gebaut und läuft seit 1967. Kohlekraftwerke lassen sich nur langsam drosseln, deshalb gab es nachts zu viel Strom. Werke wie dieses pumpten damit und lieferten zur Spitze am Tag.',
    'Vattenfall erneuerte es 2012 bis 2014 für rund 40 Millionen Euro. Seitdem hat der Solarstrom den Mittag zur billigen Zeit gemacht, und solche Werke fahren oft zwei Runden am Tag.']],
  thale: ['What it could do for Thale', 'Was es für Thale leisten könnte'],
  thaleP: ['If all suitable roofs had solar panels, along with today’s solar parks, and Thale could use the whole store. Share of the need covered:', 'Wenn alle geeigneten Dächer Solarmodule hätten, dazu die heutigen Solarparks, und Thale den ganzen Speicher nutzen könnte. Gedeckter Anteil des Bedarfs:'],
  rows: { summer_night: ['Summer nights', 'Sommernächte'], winter_night: ['Winter nights', 'Winternächte'], winter: ['Whole winter', 'Ganzer Winter'], year: ['Whole year', 'Ganzes Jahr'] },
  without: ['without', 'ohne'], with: ['with the store', 'mit dem Speicher'],
  winterP: ['Summer nights would be covered completely. In winter the roofs leave little to store. Then the store has to be filled from elsewhere, with wind power from the grid at night. That is just how these plants run in winter.', 'Die Sommernächte wären ganz gedeckt. Im Winter lassen die Dächer wenig zum Speichern übrig. Dann muss der Speicher anders gefüllt werden, nachts mit Windstrom aus dem Netz. Genau so laufen diese Werke im Winter.'],
  money: ['Buying cheap, selling dear', 'Billig kaufen, teuer verkaufen'],
  moneyP: ['In 2025 these plants bought at %b euros per MWh on average and sold at %s. A quarter of the electricity is lost on the way up and down, and still about %l euros were left for each MWh sold. With the 91 GWh that Wendefurth has delivered in an average year, that is about %w million euros. In 2019 it would have been %o million.', '2025 kauften diese Werke im Mittel für %b Euro je MWh ein und verkauften für %s. Ein Viertel des Stroms geht beim Pumpen und Zurücklaufen verloren, trotzdem blieben rund %l Euro je verkaufter MWh. Bei den 91 GWh, die Wendefurth in einem mittleren Jahr geliefert hat, sind das rund %w Millionen Euro. 2019 wären es %o Millionen gewesen.'],
  who: ['Our estimate from exchange prices, before the costs of running it and without income from keeping the grid stable. The plant belongs to Vattenfall, and so does the money. Thale would gain through a share in the plant, a supply contract or trade tax. We have no figures on that.', 'Unsere Schätzung aus Börsenpreisen, vor den Betriebskosten und ohne Einnahmen für die Netzstabilität. Das Werk gehört Vattenfall, das Geld also auch. Thale hätte etwas davon über eine Beteiligung, einen Liefervertrag oder die Gewerbesteuer. Dazu haben wir keine Zahlen.'],
  real: ['Place and outline of the basin are measured. The pipes are drawn thicker than they are, and the changing level is only a picture of the day.', 'Lage und Umriss des Beckens sind gemessen. Die Rohre sind dicker gezeichnet, und der wechselnde Wasserstand ist nur ein Bild des Tages.']
};
const L = k => T[k][W.lang], num = (v, d = 0) => v.toLocaleString(W.lang ? 'de' : 'en', { minimumFractionDigits: d, maximumFractionDigits: d });
const YEARS = ['2016', '2025'], SEASONS = ['summer', 'winter']; let y = 1, s = 0, clock = 12, group = null, water, pipes, day;
function pick() { const [g, p] = D.hours[YEARS[y]][SEASONS[s]], a = g.reduce((u, v) => u + v), b = p.reduce((u, v) => u + v), out = g.map(v => v / a * 100), inn = p.map(v => v / b * 100); let l = 0; const level = [0, ...out.map((v, i) => l += inn[i] - v)], lo = Math.min(...level), hi = Math.max(...level); day = { out, inn, level: level.map(v => (v - lo) / (hi - lo)) }; }
pick();

// ---- in the landscape
const BASIN = [[-8553, -2941], [-8541, -3015], [-8439, -3329], [-8026, -3464], [-7942, -3405], [-7909, -3333], [-7975, -3078], [-8138, -3039], [-8356, -2940]], TOP = 464.1 - SEA; // outline and level in the laser scan; drawn a little higher, since the ground of the model is coarser
// Two pipes over the land between a and b (never lower than low), with water moving down when plants deliver and up when they pump
export function tubes(a, b, low) {
  const P = [], g = new THREE.Group(), dots = []; for (let i = 0; i <= 24; i++) { const k = i / 24, x = a[0] + (b[0] - a[0]) * k, z = a[1] + (b[1] - a[1]) * k; P.push(new THREE.Vector3(x, Math.max(ground(x, z), low) + 5, z)); }
  const path = new THREE.CatmullRomCurve3(P), pipe = new THREE.MeshStandardMaterial({ color: 0xe6e9e2, roughness: .6, transparent: true, opacity: .55 }), side = new THREE.Vector3(b[1] - a[1], 0, a[0] - b[0]).setLength(9), ball = new THREE.SphereGeometry(6.5, 10, 8), blue = new THREE.MeshBasicMaterial({ color: OUT });
  for (const o of [-1, 1]) { const m = new THREE.Mesh(new THREE.TubeGeometry(path, 40, 5, 8), pipe); m.position.copy(side).multiplyScalar(o); g.add(m); for (let i = 0; i < 14; i++) { const m = new THREE.Mesh(ball, blue); m.userData = { o, k: i / 14 }; g.add(m); dots.push(m); } }
  const run = (dt, net) => { for (const m of dots) { m.userData.k = (m.userData.k + dt * net * .035 + 1) % 1; path.getPointAt(m.userData.k, m.position); m.position.addScaledVector(side, m.userData.o); m.visible = Math.abs(net) > .6; } }; run(0, 9);
  return { g, run, step(dt) { const [, net] = hour(dt); run(dt, net); } };
}
const hour = dt => { clock = (clock + dt * 1.2) % 24; const h = Math.floor(clock) % 24; return [h, day.out[h] - day.inn[h]]; };
export function open(scene) {
  if (group) return; group = new THREE.Group(); scene.add(group);
  const shape = new THREE.Shape(BASIN.map(([x, z]) => new THREE.Vector2(x, -z))), g = new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2); water = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: OUT, roughness: .25, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -40 })); group.add(water);
  pipes = tubes([-7935, -3410], [-7600, -3500], 351.9 - SEA); group.add(pipes.g);
  set(0); W.dirty = true;
}
export function close() { if (!group) return; group.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); group.removeFromParent(); group = null; W.dirty = true; }
export const moving = () => !!group && !still;
function set(dt) {
  const [h, net] = hour(dt), lv = day.level[h] + (day.level[h + 1] - day.level[h]) * (clock % 1); water.position.y = TOP + 3 + lv * 4.5; pipes.run(dt, net);
  const c = document.querySelector('#energy .cur'); if (c) { c.setAttribute('transform', `translate(${X(clock)})`); const t = document.querySelector('#energy .clock'); if (t) t.textContent = `${h}:00 ${L(net > 0 ? 'out' : 'in')}`; }
}
export function step(dt) { if (!group || still) return; set(Math.min(dt, .1)); W.dirty = true; }
export const fly = ms => goto(-7780, 255, -3380, [.95, .7, -.75], small() ? 1050 : 1150, ms);

// ---- panel
export function press(v) { const [k, i] = v.split(':'); if (k === 'y') y = +i; else s = +i; pick(); if (group) set(0); W.dirty = true; }
const X = h => 26 + h * 12.25, mark = v => v.replace('%n', D.shift[YEARS[y]][SEASONS[s]].night).replace('%m', D.shift[YEARS[y]][SEASONS[s]].midday);
function chart() {
  const Z = 74, k = 3.7, bar = (v, h, up, c) => `<rect x="${X(h) + 1}" y="${up ? Z - v * k : Z}" width="10.2" height="${v * k}" rx="1.5" fill="${c}"/>`;
  return `<div class="legend"><span><i style="background:${OUT}"></i>${L('out')}</span><span><i style="background:${IN}"></i>${L('in')}</span><span class="clock"></span></div><div class="plot"><div class="tip" hidden></div><svg viewBox="0 0 322 158" role="img" aria-label="${L('axis')}">
    ${[-15, 0, 15].map(v => `<path class="grid" d="M24 ${Z - v * k}H320"/><text x="20" y="${Z - v * k + 4}" text-anchor="end">${Math.abs(v)}</text>`).join('')}${day.out.map((v, h) => bar(v, h, true, OUT) + bar(day.inn[h], h, false, IN)).join('')}
    <g class="cur" transform="translate(${X(clock)})"><path d="M0 8V140" stroke="currentColor" stroke-width="2"/></g>${[0, 6, 12, 18].map(h => `<text x="${X(h)}" y="154">${h}:00</text>`).join('')}
    ${day.out.map((v, h) => `<rect class="hit" x="${X(h)}" y="6" width="12.25" height="136" data-tip="<b>${h}:00</b><br>${L('out')}: ${num(v, 1)} %<br>${L('in')}: ${num(day.inn[h], 1)} %"/>`).join('')}</svg></div>`;
}
const choice = (k, names, on, title) => `<div class="set" role="group" aria-label="${title}"><span>${names.map((n, i) => `<button data-wset="${k}:${i}" aria-pressed="${on === i}">${n}</button>`).join('')}</span></div>`;
export function html() {
  const m = D.money[2025], a = D.thale.roofs, row = k => `<li><span>${T.rows[k][W.lang]}</span><u><i style="width:${a.with[k]}%"></i><i style="width:${a.without[k]}%"></i></u><b>${a.without[k]} → ${a.with[k]}${W.lang ? ' ' : ''}%</b></li>`;
  return `<p class="big">${L('big').replace('%n', num(Math.floor(D.nights)))}</p><p>${L('p')}</p><h3>${L('h')}</h3><p>${L('past')[0]}</p><p>${L('past')[1]}</p>
    <div class="wpick">${choice('y', YEARS, y, L('y'))}${choice('s', L('seasons'), s, L('s'))}</div><p class="meta">${L('axis')}</p>${chart()}<p>${mark(T.say[YEARS[y] + SEASONS[s]][W.lang])}</p><p class="meta">${L('group')}</p>
    <h3>${L('thale')}</h3><p>${L('thaleP')}</p><div class="legend"><span><i style="background:${IN}"></i>${L('without')}</span><span><i style="background:${OUT}"></i>${L('with')}</span></div><ul class="wbars">${Object.keys(T.rows).map(row).join('')}</ul><p>${L('winterP')}</p>
    <h3>${L('money')}</h3><p>${L('moneyP').replace('%b', m.buy).replace('%s', m.sell).replace('%l', num(m.left_per_mwh)).replace('%w', num(m.wendefurth_million)).replace('%o', num(D.money[2019].wendefurth_million, 1))}</p><p class="meta">${L('who')}</p><p class="meta">${L('real')}</p>`;
}
