// "How we know this": how the rain results come about, in eight steps. view.js shows in the landscape what each step asks for.
// The full method and all figures are in rain/README.md.
import * as THREE from '../vendor/three.js';
import { ground, toWorld } from '../terrain.js';
import { W } from '../world.js';
import { ROADS, RAIN } from './cases.js';

// outline of the land that drains to the town and was calculated (rain/catch.py), longitude and latitude, simplified to 25 m
const EDGE = [10.9353,51.7445,10.9359,51.7450,10.9354,51.7474,10.9365,51.7727,10.9396,51.7726,10.9442,51.7749,10.9702,51.7745,10.9774,51.7702,10.9914,51.7663,10.9935,51.7673,10.9957,51.7669,10.9966,51.7674,10.9965,51.7680,10.9977,51.7686,11.0074,51.7659,11.0236,51.7624,11.0286,51.7633,11.0309,51.7619,11.0526,51.7616,11.0532,51.7621,11.0520,51.7628,11.0510,51.7629,11.0491,51.7642,11.0489,51.7648,11.0511,51.7653,11.0522,51.7667,11.0540,51.7674,11.0576,51.7668,11.0639,51.7650,11.0666,51.7649,11.0693,51.7634,11.0719,51.7633,11.0734,51.7616,11.0709,51.7600,11.0704,51.7494,11.0718,51.7476,11.0703,51.7467,11.0699,51.7381,11.0709,51.7373,11.0709,51.7354,11.0697,51.7343,11.0696,51.7322,11.0684,51.7316,11.0668,51.7314,11.0659,51.7301,11.0645,51.7293,11.0640,51.7265,11.0613,51.7264,11.0596,51.7273,11.0539,51.7245,11.0511,51.7240,11.0492,51.7228,11.0452,51.7225,11.0411,51.7213,11.0368,51.7178,11.0364,51.7158,11.0374,51.7150,11.0353,51.7136,11.0352,51.7117,11.0364,51.7113,11.0382,51.7089,11.0418,51.7061,11.0427,51.7045,11.0443,51.7038,11.0437,51.7025,11.0473,51.6995,11.0467,51.6986,11.0448,51.6977,11.0417,51.6992,11.0345,51.7000,11.0325,51.6994,11.0311,51.7003,11.0280,51.7007,11.0260,51.7032,11.0228,51.7049,11.0185,51.7085,11.0163,51.7114,11.0161,51.7123,11.0146,51.7128,11.0141,51.7145,11.0148,51.7199,11.0160,51.7213,11.0181,51.7225,11.0175,51.7241,11.0160,51.7253,11.0208,51.7285,11.0225,51.7290,11.0252,51.7318,11.0234,51.7340,11.0220,51.7348,11.0183,51.7349,11.0170,51.7343,11.0160,51.7349,11.0140,51.7350,11.0122,51.7342,11.0114,51.7351,11.0117,51.7422,11.0112,51.7426,11.0076,51.7433,11.0048,51.7448,11.0040,51.7448,10.9962,51.7424,10.9889,51.7414,10.9882,51.7410,10.9877,51.7395,10.9908,51.7371,10.9882,51.7358,10.9867,51.7340,10.9848,51.7335,10.9820,51.7343,10.9800,51.7343,10.9782,51.7335,10.9752,51.7328,10.9741,51.7330,10.9731,51.7325,10.9723,51.7338,10.9690,51.7339,10.9676,51.7331,10.9652,51.7330,10.9556,51.7345,10.9530,51.7338,10.9521,51.7341,10.9526,51.7350,10.9521,51.7365,10.9557,51.7389,10.9593,51.7419,10.9587,51.7434,10.9605,51.7441,10.9578,51.7456,10.9550,51.7450,10.9539,51.7443,10.9515,51.7437,10.9503,51.7436,10.9492,51.7441,10.9470,51.7435,10.9448,51.7434,10.9409,51.7419,10.9386,51.7420,10.9371,51.7416,10.9354,51.7424,10.9353,51.7445];
const T = {
  link: ['How we know this, step by step', 'Woher wir das wissen, Schritt für Schritt'], h: ['How we know this', 'Woher wir das wissen'], map: ['‹ Back to the rain', '‹ Zurück zum Regen'],
  at: [(i, n) => `Step ${i} of ${n}`, (i, n) => `Schritt ${i} von ${n}`], back: ['Back', 'Zurück'], next: ['Next', 'Weiter'],
  kind: [{ m: 'Measured', o: 'Official figures', c: 'Calculated', a: 'Assumed' }, { m: 'Gemessen', o: 'Amtliche Zahlen', c: 'Berechnet', a: 'Angenommen' }],
  spot: [['Holds much water for little earth', 'A basin fits, but needs more earth', 'No basin fits'], ['Hält viel Wasser mit wenig Erde zurück', 'Ein Becken passt, braucht aber mehr Erde', 'Kein Becken passt']],
  rain: ['Rain in mm for each 5 minutes of the hour', 'Regen in mm je 5 Minuten der Stunde'], soak: ['How much of the 45 mm seeps in', 'So viel der 45 mm versickert'],
  soil: [['Wood', 'Meadow and garden', 'Field', 'Street and yard'], ['Wald', 'Wiese und Garten', 'Acker', 'Straße und Hof']],
  head: [['Streets with', '10 cm or more', '30 cm or more'], ['Straßen mit', 'mindestens 10 cm', 'mindestens 30 cm']], rows: [['Today', 'Basins and fields', 'All measures'], ['Heute', 'Becken und Felder', 'Alle Maßnahmen']]
};
const L = k => T[k][W.lang], km = v => W.lang ? v.toFixed(1).replace('.', ',') : v.toFixed(1);
// share of the 45.2 mm that seeps in, from the curve numbers in rain/rainfall.py
const SOAK = [91, 86, 74, 13];
const rainBars = () => `<h3>${L('rain')}</h3><svg class="hsvg" viewBox="0 0 300 92" role="img" aria-label="${L('rain')}: ${RAIN.map(km).join(', ')}">${RAIN.map((v, i) => { const h = v * 3.6; return `<rect x="${i * 25 + 2}" y="${90 - h}" width="21" height="${h}" rx="2"/><text x="${i * 25 + 12.5}" y="${86 - h}">${v >= 4 ? Math.round(v) : ''}</text>`; }).join('')}</svg>`;
const soakBars = () => `<h3>${L('soak')}</h3><ul class="hsoak">${SOAK.map((v, i) => `<li><span>${L('soil')[i]}</span><b>${v}${W.lang ? ' ' : ''}%</b><i><u style="width:${v}%"></u></i></li>`).join('')}</ul>`;
const table = () => `<table class="htab"><tr>${L('head').map(h => `<th scope="col">${h}</th>`).join('')}</tr>${[['today', 'todayDeep'], ['basins', 'basinsDeep'], ['measures', 'measuresDeep']].map((r, i) => `<tr><th scope="row">${L('rows')[i]}</th>${r.map(k => `<td>${km(ROADS[k])} km</td>`).join('')}</tr>`).join('')}</table>`;
const spotKey = () => `<ul class="hspot">${T.spot[W.lang].map((n, i) => `<li><i style="background:${['#2f9e1e', '#f4e3a1', '#8b8f8c'][i]}"></i>${n}</li>`).join('')}</ul>`;
// do: what view.js shows. kind: where the content of the step comes from
const STEPS = [
  { do: 'ground', kind: 'm', h: ['The ground, from a laser scan', 'Das Gelände, aus dem Laserscan'], p: [[
    'Water follows the ground, so we start there. The state has scanned it from the air with a laser and gives the heights away, one for every metre.',
    'The white line shows the 39 km² we calculated: the town and the land that drains to it. We divided it into 9.6 million squares of 2 × 2 m. Houses stand in the way of the water. Streams, culverts and bridges come from OpenStreetMap.'], [
    'Wasser folgt dem Gelände, also fangen wir dort an. Das Land hat es aus der Luft mit einem Laser vermessen und gibt die Höhen kostenlos heraus, eine für jeden Meter.',
    'Die weiße Linie zeigt die 39 km², die wir berechnet haben: die Stadt und das Land, das zu ihr entwässert. Wir haben es in 9,6 Millionen Quadrate von 2 × 2 m geteilt. Häuser stehen dem Wasser im Weg. Bäche, Durchlässe und Brücken stammen aus OpenStreetMap.']] },
  { do: 'rain', kind: 'o', draw: rainBars, h: ['The rain, from the weather service', 'Der Regen, vom Wetterdienst'], p: [[
    'The Deutscher Wetterdienst publishes how much rain to expect at each place. For Thale it gives 45 mm in one hour, about once in 100 years. That is 45 litres on every square metre. It could be 24% more or less.',
    'How the rain is spread over the hour is a common pattern from engineering, with the heaviest five minutes early on.'], [
    'Der Deutsche Wetterdienst veröffentlicht, mit wie viel Regen an jedem Ort zu rechnen ist. Für Thale nennt er 45 mm in einer Stunde, etwa einmal in 100 Jahren. Das sind 45 Liter auf jeden Quadratmeter. Es könnten 24 % mehr oder weniger sein.',
    'Wie sich der Regen auf die Stunde verteilt, folgt einem üblichen Muster aus der Technik, mit den stärksten fünf Minuten recht früh.']] },
  { do: 'soak', kind: 'a', draw: soakBars, h: ['What seeps in', 'Was versickert'], p: [[
    'Only the water that does not seep in can run off. A satellite map shows where there is wood, meadow, field or sealed ground. For each we used typical values from a standard method, for normally moist soil. Nobody measured this in Thale.'], [
    'Nur was nicht versickert, kann abfließen. Eine Satellitenkarte zeigt, wo Wald, Wiese, Acker oder versiegelter Boden liegt. Dafür haben wir übliche Werte aus einem Standardverfahren genommen, für normal feuchten Boden. In Thale hat das niemand gemessen.']] },
  { do: 'flow', kind: 'c', h: ['The water finds its way', 'Das Wasser sucht seinen Weg'], p: [[
    'Now the computer lets it rain. Each square passes water on to its lower neighbours, faster where it is steep or deep and slower in a wood than on a street. This repeats tens of thousands of times until three hours have passed. That takes our computer about 40 minutes.',
    'First we tested the program on cases with a known answer, such as a lake that must stay still. No water got lost.'], [
    'Jetzt lässt der Computer es regnen. Jedes Quadrat gibt Wasser an tiefere Nachbarn weiter, schneller, wo es steil oder tief ist, und im Wald langsamer als auf der Straße. Das wiederholt sich Zehntausende Male, bis drei Stunden vergangen sind. Dafür braucht unser Computer etwa 40 Minuten.',
    'Vorher haben wir das Programm an Fällen mit bekannter Antwort geprüft, etwa an einem See, der still bleiben muss. Dabei ging kein Wasser verloren.']] },
  { do: 'places', kind: 'c', draw: () => spotKey(), h: ['Look for the best places', 'Die besten Orte suchen'], p: [[
    'Every dot is a place where we tried a dam, 1,225 in all: every 40 m along the streams, wherever enough water arrives. At each one the computer turned the dam in 18 directions and tried heights from 2 to 6 m.',
    'In half of the places no basin fits, mostly because the valley does not close or a house stands in the way. For the others we compared how much water a dam holds back with how much earth it needs.',
    'Then we asked where deep water in the streets comes from. Nearly all that a basin can hold back comes down the Silberbach. Our first version had five dams. The two in other valleys spared no street from deep water, so we dropped them. On the Silberbach, two smaller dams in better places now do nearly as much as the three we had, with about a sixth of the earth in all.',
    'It is not the only answer. One bigger dam at the edge of the town would do about the same, with more earth and right next to homes.'], [
    'Jeder Punkt ist ein Ort, an dem wir einen Damm ausprobiert haben, 1.225 insgesamt: alle 40 m entlang der Bäche, überall, wo genug Wasser ankommt. An jedem hat der Computer den Damm in 18 Richtungen gedreht und Höhen von 2 bis 6 m probiert.',
    'An der Hälfte der Orte passt kein Becken, meist weil sich das Tal nicht schließen lässt oder ein Haus im Weg steht. Bei den anderen haben wir verglichen, wie viel Wasser ein Damm zurückhält und wie viel Erde er braucht.',
    'Dann haben wir gefragt, woher das tiefe Wasser in den Straßen kommt. Fast alles, was ein Becken davon zurückhalten kann, kommt den Silberbach herunter. Unsere erste Fassung hatte fünf Dämme. Die zwei in anderen Tälern ersparten keiner Straße tiefes Wasser und sind weggefallen. Am Silberbach leisten jetzt zwei kleinere Dämme an besseren Stellen fast so viel wie vorher drei, mit insgesamt etwa einem Sechstel der Erde.',
    'Es ist nicht die einzige Lösung. Ein größerer Damm am Stadtrand würde etwa dasselbe leisten, mit mehr Erde und direkt neben Wohnhäusern.']] },
  { do: 'measures', kind: 'a', h: ['Build in the measures', 'Die Maßnahmen einbauen'], p: [[
    'Then we changed the model and let the same rain fall again. For each basin we raised the ground to a dam and put a pipe of 80 cm through it.',
    'The pipes are sized so that the basins do not run over in this rain. We checked that for six hours: they are fullest after about four, with about a metre to spare. More than half of the brook’s highest flow stays behind the dams for a while.',
    'Green roofs, gardens and opened ground let less water run off. How many there are is our assumption: about half of the roofs and a third of the streets and yards.'], [
    'Dann haben wir das Modell verändert und denselben Regen noch einmal fallen lassen. Für jedes Becken haben wir das Gelände zu einem Damm erhöht und ein Rohr von 80 cm hindurchgelegt.',
    'Die Rohre sind so bemessen, dass die Becken bei diesem Regen nicht überlaufen. Das haben wir über sechs Stunden geprüft: Am vollsten sind sie nach etwa vier, und bis zur Krone bleibt rund ein Meter. Mehr als die Hälfte des höchsten Abflusses im Bach bleibt eine Weile hinter den Dämmen.',
    'Bei grünen Dächern, Gärten und entsiegeltem Boden fließt weniger Wasser ab. Wie viele es sind, ist unsere Annahme: etwa die Hälfte der Dächer und ein Drittel der Straßen und Höfe.']] },
  { do: 'count', kind: 'c', draw: table, h: ['Count the streets', 'Die Straßen zählen'], p: [[
    'To compare, we need one number. So we placed a point every 2 m along the 46 km of streets in the town and noted the highest water at each point in the three hours. The points with 10 cm or more add up to the kilometres in the table.',
    'Most of what is left is shallow and falls on the town itself, so no dam in the hills can stop it. The one deep spot left lies by the railway at Joachimstraße. It fills from its own surroundings and would need a drain or a pump.'], [
    'Zum Vergleichen braucht es eine Zahl. Also haben wir auf den 46 km Straße in der Stadt alle 2 m einen Punkt gesetzt und für jeden den höchsten Wasserstand der drei Stunden notiert. Die Punkte mit mindestens 10 cm ergeben zusammen die Kilometer in der Tabelle.',
    'Was übrig bleibt, ist meist flach und fällt auf die Stadt selbst, dagegen hilft kein Damm in den Hügeln. Die eine tiefe Stelle, die bleibt, liegt an der Bahn bei der Joachimstraße. Sie füllt sich aus der nächsten Umgebung und bräuchte einen Ablauf oder eine Pumpe.']] },
  { do: 'sure', h: ['What we cannot say', 'Was wir nicht sagen können'], p: [[
    'We compared our water with the federal heavy rain map, for the case it shows, where nothing seeps in. Of its area with 10 cm or more, 95% lies within 6 m of ours. The other way round it is 83%, mainly because we also follow the Silberbach into the town.',
    'The sewers are missing, and so are mud and blocked pipes. The size of the culverts is assumed. Real sizes from the town would help most.',
    'The measures are ideas, not plans of the town. Nobody has checked the places on site or asked the owners.',
    'So trust the direction more than the decimals, and do not read off a single house. <a href="https://github.com/DHoffmannOVGU/thale3d/tree/main/rain" target="_blank" rel="noopener">The program and all assumptions</a> are open for anyone to check.'], [
    'Wir haben unser Wasser mit der Starkregenkarte des Bundes verglichen, für den Fall, den sie zeigt: Nichts versickert. Von ihrer Fläche mit mindestens 10 cm liegen 95 % höchstens 6 m neben unserer. Umgekehrt sind es 83 %, vor allem, weil wir auch den Silberbach bis in die Stadt verfolgen.',
    'Die Kanalisation fehlt, ebenso Schlamm und verstopfte Rohre. Die Größe der Durchlässe ist angenommen. Echte Maße von der Stadt würden am meisten helfen.',
    'Die Maßnahmen sind Ideen, keine Pläne der Stadt. Niemand hat die Orte vor Ort geprüft oder die Eigentümer gefragt.',
    'Verlassen Sie sich also eher auf die Richtung als auf die Nachkommastellen, und lesen Sie nichts über ein einzelnes Haus ab. <a href="https://github.com/DHoffmannOVGU/thale3d/tree/main/rain" target="_blank" rel="noopener">Das Programm und alle Annahmen</a> sind offen, jeder kann sie prüfen.']] }
];
export const LAST = STEPS.length - 1, PLACES = STEPS.findIndex(s => s.do === 'places'), what = i => STEPS[i].do, link = () => L('link');
export function html(i) {
  const s = STEPS[i], b = (to, k, off) => `<button data-h="${to}" data-go="${k}"${off ? ' disabled' : ''}>${L(k)}</button>`;
  return `<button class="hback" data-h="-1">${L('map')}</button><h2>${L('h')}</h2><div class="hnav">${b(i - 1, 'back', !i)}<span>${L('at')(i + 1, STEPS.length)}</span>${b(i + 1, 'next', i === LAST)}</div><div class="htext"><h3 class="hh">${s.h[W.lang]}</h3>${s.kind ? `<p class="hkind">${T.kind[W.lang][s.kind]}</p>` : ''}${s.p[W.lang].map(p => `<p>${p}</p>`).join('')}${s.draw?.() || ''}</div>`;
}
let line; // the outline as a band of 40 m laid over the hills
export function edge() {
  if (line) return line; const Q = Array.from({ length: EDGE.length / 2 }, (_, i) => toWorld(EDGE[i * 2], EDGE[i * 2 + 1])), P = [], I = [];
  for (let i = 1; i < Q.length; i++) {
    const [a, b] = [Q[i - 1], Q[i]], d = Math.hypot(b[0] - a[0], b[1] - a[1]); if (!d) continue; const n = Math.ceil(d / 40), u = (b[1] - a[1]) / d * 20, v = -(b[0] - a[0]) / d * 20;
    for (let k = 0; k <= n; k++) { const x = a[0] + (b[0] - a[0]) * k / n, z = a[1] + (b[1] - a[1]) * k / n, y = ground(x, z) + 25, j = P.length / 3; P.push(x + u, y, z + v, x - u, y, z - v); if (k) I.push(j - 2, j - 1, j, j - 1, j + 1, j); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I);
  line = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.DoubleSide, toneMapped: false, fog: false, transparent: true, depthTest: false })); line.renderOrder = 9; line.frustumCulled = false; line.visible = false; return line;
}
export const CSS = `#rainbox .hback{padding:0;min-height:32px;margin:-6px 0 4px;background:none;color:var(--ink);text-shadow:none;font-weight:600;font-size:15px;text-decoration:underline;text-decoration-color:var(--mark);text-underline-offset:4px}
.hnav{position:sticky;top:-16px;z-index:2;display:flex;align-items:center;gap:8px;background:var(--card);padding:8px 0}.hnav span{flex:1;text-align:center;font-size:14px;font-weight:600}
#rainbox .hnav button{min-height:44px;min-width:74px;padding:0 10px;font-size:15px;background:none;color:var(--ink);text-shadow:none;box-shadow:inset 0 0 0 1px var(--line)}#rainbox .hnav [data-go=next]:not(:disabled){font-weight:700;box-shadow:inset 0 0 0 3px var(--brand)}#rainbox .hnav button:disabled{opacity:.45}
#rainbox .htext a{color:inherit;text-decoration-color:var(--mark)}#rainbox h3{font-size:15px;margin:4px 0 6px}#rainbox .hh{font:600 25px/1.1 "Barlow Condensed",Barlow,sans-serif;margin:6px 0 4px}#rainbox .hkind{display:inline-block;font-size:13px;font-weight:600;border:1px solid var(--soft);border-radius:6px;padding:1px 7px;margin:0 0 8px}
.hsvg{display:block;width:100%;margin-bottom:8px}.hsvg rect{fill:#2473cf}.hsvg text{font-size:13px;font-weight:600;text-anchor:middle;fill:var(--ink)}
.hsoak{list-style:none;margin:0 0 8px;padding:0;display:grid;gap:8px}.hsoak li{display:flex;flex-wrap:wrap;justify-content:space-between}.hsoak i{flex:0 0 100%;height:12px;border-radius:3px;background:var(--line)}.hsoak u{display:block;height:100%;border-radius:3px;background:#5fa03a}
#rainbox .hspot{list-style:none;margin:0 0 8px;padding:0;font-size:14px}.hspot li{display:flex;align-items:center;gap:8px;padding:2px 0}.hspot i{flex:0 0 14px;height:14px;border-radius:50%;border:2px solid #0d170d}
.htab{width:100%;border-collapse:collapse;font-size:14px;margin-bottom:8px}.htab :is(th,td){text-align:left;padding:5px 6px 5px 0;border-bottom:1px solid var(--line);vertical-align:bottom;font-weight:600}.htab td{font-weight:400;white-space:nowrap}
@media (max-width:760px),(max-height:500px) and (orientation:landscape){.hnav{top:-10px}#rainbox .hh{font-size:21px}#rainbox.tale h2{display:none}.fold #rainbox>:is(.htext,.hback){display:none}}`;
