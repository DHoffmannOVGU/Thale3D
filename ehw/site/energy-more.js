// "Sun, wind and water", tab "Water", part "More places": where more water power could be worthwhile in Thale, best first (energy/tools/falls.py)
import * as THREE from './vendor/three.js';
import { ground } from './terrain.js';
import { W, cam, goto, still } from './world.js';
import { small } from './phone.js';
import { build, PLANTS } from './energy-plants.js';
import { PLANT } from './hydro.js';
import { pin } from './energy-wind.js';
import F from './energy/falls.js';

const T = {
  big: ['Five places worth a look', 'Fünf Orte, die sich lohnen könnten'],
  basin: ["A sketch of ours, not a plan. The rim follows the measured height lines, with a dam of about 10 m. We drew the pipes above ground so that they can be seen; they would more likely run underground.", "Eine Skizze von uns, kein Plan. Der Rand folgt den gemessenen Höhenlinien, mit einem Damm von rund 10 m. Die Rohre liegen sichtbar über dem Boden, wahrscheinlicher wäre ein Stollen."],
  weir: ["A sketch of ours, not a plan: an open water screw, which lets fish through, and a small house for the generator. Levels and fall are measured. The dots mark the way of the water underground. Trees are left out for the view.", "Eine Skizze von uns, kein Plan: eine offene Wasserschnecke, durch die auch Fische hindurchkommen, und ein kleines Haus für den Generator. Wasserstände und Fall sind gemessen. Die Punkte zeigen den Weg des Wassers unter der Erde. Bäume sind für den Blick weggelassen."],
  p: ['We followed the Bode for 29 km through the laser scan and measured where it falls, and looked at the side streams and at the heights around the Wendefurth lake. Small plants earn little. The big step would be a second store.', 'Wir sind der Bode im Laserscan über 29 km gefolgt und haben gemessen, wo sie fällt. Dazu kamen die Nebenbäche und die Höhen um den See in Wendefurth. Kleine Anlagen bringen wenig Geld. Der große Schritt wäre ein zweiter Speicher.'],
  tap: ['Tap a place to fly there.', 'Tippen Sie auf einen Ort, um hinzufliegen.'], year: ['about %m MWh a year · %p% of the need', 'rund %m MWh im Jahr · %p % des Bedarfs'],
  not: ['Looked at, but not advised', 'Geprüft, aber nicht zu empfehlen'],
  notP: [['<b>The Bode gorge.</b> Between Treseburg and Thale the river falls about 100 m. Half of its water in a tunnel could bring roughly 16 GWh a year, a fifth of the need. But the gorge is a nature reserve and lives from its wild river.',
    '<b>Side streams.</b> The Luppbode is the strongest, with roughly 0.7 GWh a year if half its water were taken over its last 2 km. It lies in a protected area of European importance, as do most of the steep brooks at the edge of the Harz.',
    `<b>The weir below Thale</b> with a fall of ${F.reserve.fall_m} m stands in the nature reserve “Teufelsmauer und Bode nordöstlich Thale”.`],
  ['<b>Das Bodetal.</b> Zwischen Treseburg und Thale fällt der Fluss rund 100 m. Die Hälfte des Wassers in einem Stollen könnte grob 16 GWh im Jahr bringen, ein Fünftel des Bedarfs. Aber die Schlucht ist Naturschutzgebiet und lebt von ihrem wilden Fluss.',
    '<b>Nebenbäche.</b> Die Luppbode ist der stärkste, mit grob 0,7 GWh im Jahr, wenn man ihr auf den letzten 2 km die Hälfte des Wassers nähme. Sie liegt in einem europäischen Schutzgebiet, wie die meisten steilen Bäche am Harzrand.',
    `<b>Das Wehr unterhalb von Thale</b> mit ${String(F.reserve.fall_m).replace('.', ',')} m Fall steht im Naturschutzgebiet „Teufelsmauer und Bode nordöstlich Thale“.`]],
  how: ['A first look, no planning. The yields follow from the plant by the Therme, reported with 60 kW on average at a fall of 4.1 m. Falls are from water above the weir to the river 100 m below. Weirs whose water is already used are left out. Who owns the weirs is not checked. The Bode below the gorge is a European protected area too, so fish must be able to pass, as at the Therme.', 'Ein erster Blick, keine Planung. Die Erträge folgen aus dem Kraftwerk an der Therme, für das im Mittel 60 kW bei 4,1 m Fall genannt werden. Der Fall gilt vom Wasser über dem Wehr bis zum Fluss 100 m darunter. Wehre, deren Wasser schon genutzt wird, fehlen. Wem die Wehre gehören, ist nicht geprüft. Auch unterhalb der Schlucht ist die Bode europäisches Schutzgebiet, Fische müssen also vorbeikommen, wie an der Therme.']
};
const weir = (k, n, t, view) => ({ k, at: PLANTS[k].at, view, n, mwh: F[k].mwh, need: F[k].need_percent, t });
const PLACES = [
  { k: 'basin', pin: [-6390, -4640], at: [-6560, -4300], view: [[-.5, .62, .8], 1900], n: ['A second basin at Wendefurth', 'Ein zweites Becken in Wendefurth'], s: ['about 450 MWh of storage', 'rund 450 MWh Speicher'],
    t: [['On the height north of the lake, inside Thale, there is even ground for a twin of the basin, about 110 m above the water and 700 m away. Our search over all heights around the lake also found the existing basin by itself, which speaks for the method.',
      'At the prices of 2025 a twin could earn roughly 5 million euros a year before costs. Building is dear: a comparable plant, Riedl on the Danube, has 300 MW, costs over 400 million euros and took 13 years to its permit. By that measure 80 MW would be over 100 million. It needs a large investor, above all Vattenfall.',
      'Open: the lake must also hold back floods in winter, and the land is a landscape protection area.'],
    ['Auf der Höhe nördlich des Sees, auf Thaler Gebiet, gibt es ebenes Land für einen Zwilling des Beckens, rund 110 m über dem Wasser und 700 m entfernt. Unsere Suche über alle Höhen am See fand von selbst auch das bestehende Becken, das spricht für das Verfahren.',
      'Bei Preisen wie 2025 könnte ein Zwilling grob 5 Millionen Euro im Jahr einbringen, vor Kosten. Der Bau ist teuer: Das vergleichbare Werk Riedl an der Donau hat 300 MW, kostet über 400 Millionen Euro und brauchte 13 Jahre bis zur Genehmigung. Danach lägen 80 MW bei über 100 Millionen. Das braucht einen großen Geldgeber, allen voran Vattenfall.',
      'Offen: Der See muss im Winter auch Hochwasser aufnehmen, und das Land ist Landschaftsschutzgebiet.']] },
  { at: PLANT, view: [[-.8, .55, -.42], 70], n: ['The plant by the Therme at full strength', 'Das Kraftwerk an der Therme voll nutzen'], mwh: 470, need: .6,
    t: [['The quickest gain, because all is built. It is reported with 60 kW on average, about 530 MWh a year. Only 59 MWh were fed in in 2024, and nothing is listed for 2025. If it stood still, the difference of about 470 MWh is more than any new small plant would bring. If the lifts use the power themselves, the gain is already there.'],
    ['Der schnellste Gewinn, denn alles ist gebaut. Genannt werden im Mittel 60 kW, rund 530 MWh im Jahr. Eingespeist wurden 2024 nur 59 MWh, für 2025 ist nichts aufgeführt. Stand es still, ist der Unterschied von rund 470 MWh mehr, als jede neue kleine Anlage brächte. Nutzen die Seilbahnen den Strom selbst, ist der Gewinn schon da.']] },
  weir('village', ['Weir at the holiday village', 'Wehr am Feriendorf'], [['The best of the unused weirs: 3.1 m of fall, a fish pass is there already, and the large car park beside it gives room and a short way to the grid.', 'New plants at existing weirs got about 12 cents per kWh in 2026, here about 47,000 euros a year. A study of 2015 puts the running costs of a 100 kW plant at 26,000 euros a year. What is left has to pay for the building. The law changes in 2027.'],
    ['Das beste der ungenutzten Wehre: 3,1 m Fall, eine Fischtreppe gibt es schon, und der große Parkplatz daneben bietet Platz und kurze Wege zum Netz.', 'Neue Anlagen an bestehenden Wehren bekamen 2026 rund 12 Cent je kWh, hier etwa 47.000 Euro im Jahr. Eine Studie von 2015 nennt für 100 kW Betriebskosten von 26.000 Euro im Jahr. Der Rest muss den Bau bezahlen. 2027 ändert sich das Gesetz.']], [[.93, .6, -.1], 95]),
  weir('town', ['Weir in the old town', 'Wehr in der Altstadt'], [['2.0 m of fall right in the town, below the road bridge. It would earn little more than it costs to run, but it could be a second show plant that people walk past.'], ['2,0 m Fall mitten in der Stadt, unterhalb der Straßenbrücke. Es brächte kaum mehr ein, als der Betrieb kostet, könnte aber ein zweites Schaukraftwerk sein, an dem Menschen vorbeikommen.']], [[.75, .6, .55], 95]),
  weir('camp', ['Weir by the campsite', 'Wehr am Campingplatz'], [['1.8 m of fall. A side channel leaves the river here, which could carry the water to a small plant. The money would hardly pay for a new building.'], ['1,8 m Fall. Hier zweigt ein Graben ab, der das Wasser zu einer kleinen Anlage führen könnte. Einen Neubau würde das Geld kaum bezahlen.']], [[.75, .6, .55], 95])
];
const L = k => T[k][W.lang], num = v => v.toLocaleString(W.lang ? 'de' : 'en'); let now = 0, group = null, flags = [], sites = null;
export function open(scene) { if (group) return; group = new THREE.Group(); scene.add(group); sites = build(scene); flags = PLACES.map((p, i) => { const f = pin(i + 1); const [x, z] = p.pin || p.at; f.position.set(x, ground(x, z) + (i ? 12 : 30), z); group.add(f); return f; }); step(); W.dirty = true; }
export function close() { if (!group) return; sites.close(); group.removeFromParent(); group = null; flags = []; W.dirty = true; }
export const moving = () => !!group && !still && now !== 1; // the plant by the Therme stands as it is
export function step(dt = 0) { if (moving() && dt) { sites.step(PLACES[now].k, Math.min(dt, .1)); W.dirty = true; } const k = 34 / (innerHeight - 60) * 2 * Math.tan(cam.fov * Math.PI / 360); for (const f of flags) f.scale.set(k * .76, k, 1); }
export function fly(ms) { const p = PLACES[now]; goto(p.at[0], ground(...p.at) + 1, p.at[1], p.view[0], p.view[1] * (small() ? .85 : 1), ms); }
export function press(v, draw, box) { now = +v; fly(); draw(); box.querySelector('.wcard').scrollIntoView({ block: 'nearest' }); box.querySelector(`[data-wmore="${now}"]`).focus({ preventScroll: true }); }
export function html() {
  const p = PLACES[now], sub = q => q.s ? q.s[W.lang] : L('year').replace('%m', num(q.mwh)).replace('%p', num(q.need));
  return `<p class="big">${L('big')}</p><p>${L('p')}</p><p class="meta">${L('tap')}</p><ol class="wlist">${PLACES.map((q, i) => `<li><button data-wmore="${i}" aria-pressed="${i === now}"><b>${i + 1}. ${q.n[W.lang]}</b><small>${sub(q)}</small></button></li>`).join('')}</ol>
    <div class="house wcard"><h3>${p.n[W.lang]}</h3>${p.t[W.lang].map(t => `<p>${t}</p>`).join('')}${now === 1 ? '' : `<p class="meta">${L(now ? 'weir' : 'basin')}</p>`}</div><h3>${L('not')}</h3>${L('notP').map(t => `<p>${t}</p>`).join('')}<p class="meta">${L('how')}</p>`;
}
