// "Solar and wind", tab "Wind": a story in steps. Why wind is worth a thought, which rule leaves how much land, and at the end the
// best places of a search of our own, no plan. Land and places come from energy/tools/turbines.py; rules and limits are in energy/README.md.
import * as THREE from './vendor/three.js';
import { bytes, ground } from './terrain.js';
import { W, cam, ctl, goto, still } from './world.js';
import { small } from './phone.js';
import N from './energy/numbers.js';
import D from './energy/wind-steps.js';

const PLAN = '„Sachlicher Teilplan Erneuerbare Energien - Windenergienutzung“, 2. Entwurf vom 26.02.2026 © Regionale Planungsgemeinschaft Harz / 2026'; // credit asked for by the source
const RULES = 6; // steps 1 to 6 each take land away, the later ones do not

const T = {
  at: ['Step %n of %m', 'Schritt %n von %m'], back: ['Back', 'Zurück'], next: ['Next', 'Weiter'], steps: ['Steps', 'Schritte'],
  left: ['%h ha left', '%h ha übrig'], whole: ['Thale has %h ha', 'Thale hat %h ha'], funnel: ['Land left after each step, in ha', 'Übrige Fläche nach jedem Schritt in ha'], town: ['All of Thale', 'Ganz Thale'],
  key: [['still possible', 'falls away in this step', 'already out', 'official wind area, draft'], ['noch möglich', 'fällt in diesem Schritt weg', 'schon ausgeschieden', 'offizielles Windgebiet, Entwurf']],
  big: ['On paper, %n places near Allrode are left', 'Auf dem Papier bleiben %n Standorte bei Allrode'], tap: ['Tap a turbine to see its figures.', 'Tippen Sie auf ein Windrad, um seine Werte zu sehen.'],
  study: ['A study, no planning proposal.', 'Eine Studie, kein Planungsvorschlag.'],
  fly: ['Fly to', 'Hinfliegen'], all: ['All', 'Alle'], place: ['Place %n', 'Standort %n'], year: ['Yield a year', 'Ertrag im Jahr'], range: ['Within the margin of error', 'Im Fehlerbereich'], home: ['Next home', 'Nächstes Wohnhaus'], to: ['to', 'bis'],
  chart: ['Share of the year’s yield by month, in %', 'Anteil am Jahresertrag je Monat in %'], sun: ['Solar on roofs', 'Solar auf Dächern'], wind: ['Wind', 'Wind']
};
// name in the list of steps, heading, paragraphs; %x are filled in by fill()
const STEPS = [
  { h: ['Why wind at all?', 'Warum überhaupt Wind?'], p: [[
    'Thale’s roofs could yield more electricity in a year than the town uses, but mostly in summer. From November to February they bring only %s of their yield, wind brings %w.',
    'One modern turbine at a good place here yields about 22 GWh a year. All of Thale uses %u GWh.',
    'There is also a duty: Saxony-Anhalt has to set aside 1.8% of its land for wind by the end of 2027 and 2.2% by the end of 2032. The town’s heat plan counts on six turbines and sketches them near Warnstedt and Allrode. The steps show what is left of that: near Allrode wind stays possible in theory, but other places are more obvious.'], [
    'Thales Dächer könnten im Jahr mehr Strom liefern, als die Stadt verbraucht, aber vor allem im Sommer. Von November bis Februar bringen sie nur %s ihres Ertrags, Wind bringt %w.',
    'Ein modernes Windrad liefert an einem guten Standort hier rund 22 GWh im Jahr. Ganz Thale verbraucht %u GWh.',
    'Dazu kommt eine Pflicht: Sachsen-Anhalt muss bis Ende 2027 1,8 % und bis Ende 2032 2,2 % seiner Fläche für Windenergie ausweisen. Die Wärmeplanung der Stadt rechnet mit sechs Anlagen und skizziert sie bei Warnstedt und Allrode. Die Schritte zeigen, was davon bleibt: Bei Allrode bleibt Wind theoretisch möglich, aber es gibt naheliegendere Orte.']] },
  { n: ['Enough wind', 'Genug Wind'], h: ['Does the wind blow enough?', 'Weht genug Wind?'], p: [[
    'Yes, almost everywhere. We ask for at least 16.6 GWh a year from a turbine 285 m high, 60% of what it would yield at the reference site of the Renewable Energy Sources Act.',
    'Two wind maps of the German weather service disagree by about a quarter in places. So we made our own: it corrects both with the real output of wind farms and with weather stations. Near Allrode it shows about 7.4 m/s at a height of 199 m, give or take 8%.',
    'No turbine stands near Allrode. Only measurements on site would settle it there.'], [
    'Ja, fast überall. Wir verlangen mindestens 16,6 GWh im Jahr von einer 285 m hohen Anlage. Das sind 60 % dessen, was sie am Referenzstandort des Erneuerbare-Energien-Gesetzes liefern würde.',
    'Zwei Windkarten des Deutschen Wetterdienstes liegen stellenweise um rund ein Viertel auseinander. Deshalb haben wir eine eigene gemacht: Sie korrigiert beide mit dem echten Ertrag von Windparks und mit Wetterstationen. Bei Allrode zeigt sie rund 7,4 m/s in 199 m Höhe, plus oder minus 8 %.',
    'Bei Allrode steht kein Windrad. Klarheit brächten dort nur Messungen vor Ort.']],
    more: [['How we made the wind map', 'So entstand die Windkarte'], [
      '<b>1. Real wind.</b> From the electricity that 5,183 wind farms in Germany fed in from 2023 to 2025, we worked out how hard the wind blew at each of them.',
      '<b>2. Compare.</b> For each farm we looked at how far off the official maps are, and whether that goes with height, hills, forest or the region. The free Global Wind Atlas helped as a third map.',
      '<b>3. Mountain tops.</b> No wind farm stands on ground like the Brocken. So 233 weather stations joined in, among them the one on the Brocken.',
      '<b>4. Correct.</b> With what we learned we corrected the maps for every square of 200 m.',
      '<b>5. Test.</b> We left wind farms out, together with all others within 20 km, and predicted them. Within 100 km of Thale the map is typically 4% off, the mean of the official maps 6%. In other German uplands it is 4% against 9%.',
      '<b>How reliable?</b> Good for the flat land and the lower plateau, a rough guess on the high ridges and in steep valleys. How much electricity turbines lose to stand-still and a congested grid is assumed. That could shift the whole map by about 4%.'], [
      '<b>1. Echter Wind.</b> Aus dem Strom, den 5.183 Windparks in Deutschland von 2023 bis 2025 eingespeist haben, haben wir berechnet, wie stark der Wind dort wehte.',
      '<b>2. Vergleichen.</b> Für jeden Windpark haben wir geprüft, wie weit die amtlichen Karten danebenliegen und ob das mit Höhe, Hügeln, Wald oder der Region zusammenhängt. Der freie Global Wind Atlas half als dritte Karte.',
      '<b>3. Berggipfel.</b> Auf Gelände wie dem Brocken steht kein Windpark. Deshalb kamen 233 Wetterstationen dazu, darunter die auf dem Brocken.',
      '<b>4. Korrigieren.</b> Damit haben wir die Karten für jedes Feld von 200 m korrigiert.',
      '<b>5. Prüfen.</b> Wir haben Windparks samt allen anderen im Umkreis von 20 km weggelassen und vorhergesagt. Im Umkreis von 100 km um Thale liegt die Karte typischerweise 4 % daneben, der Mittelwert der amtlichen Karten 6 %. In anderen deutschen Mittelgebirgen sind es 4 % statt 9 %.',
      '<b>Wie verlässlich?</b> Gut im Flachland und auf der unteren Hochfläche, nur grob geschätzt auf den hohen Kämmen und in steilen Tälern. Wie viel Strom den Windrädern durch Stillstand und ein volles Netz verloren geht, ist angenommen. Das könnte die ganze Karte um rund 4 % verschieben.']] },
  { n: ['Away from homes', 'Abstand zu Häusern'], h: ['Keep away from homes', 'Abstand zu Wohnhäusern'], p: [[
    'People should not have a turbine next door, because of noise, moving shadows and the sheer size. This rule costs the most land.',
    'We leave 1,000 m to every home, also in the neighbouring towns, 500 m to any other address and 300 m to all other buildings. 1,000 m is our choice: the most a state may prescribe by law. Against a looming effect the law usually finds twice the height enough, here 570 m.'], [
    'Niemand soll ein Windrad direkt vor der Tür haben, wegen Lärm, Schattenwurf und der schieren Größe. Diese Regel kostet die meiste Fläche.',
    'Wir lassen 1.000 m zu jedem Wohnhaus, auch in den Nachbarorten, 500 m zu jeder anderen Adresse und 300 m zu allen übrigen Gebäuden. 1.000 m sind unsere Wahl: das Höchste, was ein Land gesetzlich vorschreiben darf. Gegen eine erdrückende Wirkung genügt dem Gesetz in der Regel die doppelte Höhe, hier 570 m.']] },
  { n: ['Roads, water, slopes', 'Straßen, Wasser, Hänge'], h: ['Roads, power lines, water and slopes', 'Straßen, Leitungen, Wasser und Hänge'], p: [[
    'A turbine needs safe distances and firm, fairly level ground. We leave 200 m to the motorway and to high-voltage lines, 150 m to main roads and railways and 50 m to water.',
    'Slopes over 10 degrees are out, and so is a strip along the boundary, so that no blade reaches over it. The distances are our assumptions.'], [
    'Ein Windrad braucht Sicherheitsabstände und festen, halbwegs ebenen Boden. Wir lassen 200 m zur Autobahn und zu Hochspannungsleitungen, 150 m zu Hauptstraßen und Bahnstrecken und 50 m zu Gewässern.',
    'Hänge über 10 Grad fallen weg, ebenso ein Streifen an der Gemeindegrenze, damit kein Flügel darüber ragt. Die Abstände sind unsere Annahmen.']] },
  { n: ['Nature reserves', 'Naturschutzgebiete'], h: ['Nature comes first', 'Die Natur hat Vorrang'], p: [[
    'Nature reserves and the European Natura 2000 areas stay free, among them the Bode gorge and the Teufelsmauer. We add 86 m around them, so that no blade reaches in.',
    'The map shows only squares of 100 m that are left, not the exact boundaries.'], [
    'Naturschutzgebiete und die europäischen Natura-2000-Gebiete bleiben frei, darunter das Bodetal und die Teufelsmauer. Dazu kommen 86 m rundherum, damit kein Flügel hineinragt.',
    'Die Karte zeigt nur übrige Felder von 100 m, nicht die genauen Grenzen.']] },
  { n: ['No forest', 'Kein Wald'], h: ['Leave the forest alone', 'Den Wald in Ruhe lassen'], p: [[
    'We leave out forest, also where it is dead or felled today, so that it can grow back. Small glades do not count as open land.',
    'This too is our choice. Saxony-Anhalt has allowed turbines in forests again since July 2024.'], [
    'Wald lassen wir aus, auch wo er heute abgestorben oder gefällt ist, damit er nachwachsen kann. Kleine Lichtungen zählen nicht als offenes Land.',
    'Auch das ist unsere Wahl. Sachsen-Anhalt erlaubt Windräder im Wald seit Juli 2024 wieder.']] },
  { n: ['Red kites', 'Rotmilane'], h: ['Room for the red kite', 'Platz für den Rotmilan'], p: [[
    'More than half of all red kites breed in Germany, and the fields north of the Harz are one of their strongholds. The law counts them among the birds that turbines put at risk.',
    'Saxony-Anhalt’s guideline asks to keep areas with very many pairs free of new turbines. In the count of 2021 and 2022 one of them reaches as far as Thale, so all land near Westerhausen and Warnstedt falls away.',
    'We read the area from a small printed map and add 500 m to be safe. The state agency has the exact boundary. We show no nests.'], [
    'Mehr als die Hälfte aller Rotmilane brütet in Deutschland, und die Felder nördlich des Harzes sind eine ihrer Hochburgen. Das Gesetz zählt sie zu den Vögeln, die Windräder gefährden.',
    'Der Leitfaden des Landes Sachsen-Anhalt will Gebiete mit sehr vielen Brutpaaren von neuen Windrädern freihalten. Nach der Zählung von 2021 und 2022 reicht eines davon bis nach Thale. Damit fällt die gesamte Fläche bei Westerhausen und Warnstedt weg.',
    'Wir haben das Gebiet aus einer kleinen gedruckten Karte abgelesen und zur Sicherheit 500 m zugegeben. Die genaue Grenze hat das Landesamt für Umweltschutz. Nester zeigen wir nicht.']] },
  { h: ['Radar: nothing in the way so far', 'Radar: bisher kein Hindernis'], p: [[
    'Turbines can disturb radar. The German weather service keeps 5 km around its weather radars free. The nearest one, at Ummendorf, is about 55 km from the land that is left.',
    'The armed forces check every turbine within 50 km of an air defence radar. The nearest sites we know of are more than 100 km away.',
    'Routes for low-flying military aircraft are not public. Only the armed forces can say whether one crosses this land.'], [
    'Windräder können Radar stören. Der Deutsche Wetterdienst hält 5 km rund um seine Wetterradare frei. Das nächste, in Ummendorf, ist rund 55 km von der übrigen Fläche entfernt.',
    'Die Bundeswehr prüft jedes Windrad im Umkreis von 50 km um ein Radar der Luftverteidigung. Die nächsten uns bekannten Standorte sind mehr als 100 km entfernt.',
    'Strecken für militärische Tiefflüge sind nicht öffentlich. Ob eine über diese Fläche führt, kann nur die Bundeswehr sagen.']] },
  { h: ['The catch: plan and protected landscape', 'Der Haken: Plan und geschützte Landschaft'], p: [[
    'The regional plan decides where turbines may stand in future. Its draft of February 2026 has 15 wind areas, and none of them is in Thale. The nearest, %q, starts %k km from the boundary. Orange on the map: the draft’s areas around Thale.',
    'Once the area targets are met, turbines outside such areas have practically no chance. The town could still set aside an area of its own.',
    'All the land left also lies in landscape protection areas. For now the law allows turbines there, later only in designated wind areas. So the places in the next step show where wind would work, not where it is planned.'], [
    'Wo künftig Windräder stehen dürfen, entscheidet der Regionalplan. Sein Entwurf vom Februar 2026 hat 15 Windgebiete, keines davon liegt in Thale. Das nächste, %q, beginnt %k km hinter der Gemeindegrenze. Orange auf der Karte: die Gebiete des Entwurfs rund um Thale.',
    'Sind die Flächenziele erreicht, haben Windräder außerhalb solcher Gebiete praktisch keine Chance mehr. Die Stadt könnte aber selbst ein Gebiet ausweisen.',
    'Die gesamte übrige Fläche liegt außerdem in Landschaftsschutzgebieten. Noch erlaubt das Gesetz dort Windräder, später nur in ausgewiesenen Windgebieten. Die Standorte im nächsten Schritt zeigen also, wo Wind funktionieren würde, nicht, wo er geplant ist.']] },
  { h: ['What is left', 'Was übrig bleibt'], p: [[
    '<b>Possible in theory, but there are more obvious places for wind.</b> Thale lies right in the Harz, between forest, gorges and nature reserves. All 15 wind areas of the draft regional plan lie outside the town, and all %n places here lie in protected landscape. So Thale will hardly get wind power. That is our assessment, not a decision by the town.',
    'On the land left, a search tried out positions again and again. More than %n turbines do not fit. Turbines take wind from each other, so they stand at least 516 to 860 m apart, in groups of three or more.',
    'Together about %g GWh a year (%l to %t within the wind map’s margin of error). That is on paper about twice what Thale uses.'], [
    '<b>Theoretisch möglich, aber für Wind gibt es naheliegendere Orte.</b> Thale liegt mitten im Harz, zwischen Wald, Schluchten und Naturschutzgebieten. Alle 15 Windgebiete im Entwurf des Regionalplans liegen außerhalb der Stadt, und alle %n Standorte hier liegen in geschützter Landschaft. Thale wird also kaum Windstrom bekommen. Das ist unsere Einschätzung, kein Beschluss der Stadt.',
    'Auf der übrigen Fläche hat eine Suche immer wieder Positionen ausprobiert. Mehr als %n Windräder passen nicht hin. Windräder nehmen sich gegenseitig Wind weg, deshalb stehen sie mindestens 516 bis 860 m auseinander, in Gruppen ab drei.',
    'Zusammen rund %g GWh im Jahr (%l bis %t im Fehlerbereich der Windkarte). Das ist auf dem Papier rund doppelt so viel, wie Thale verbraucht.']],
    warn: [['What stands in the way', 'Was dagegen spricht'], [
      '<b>The plan.</b> Once the area targets are met, turbines outside the official wind areas have practically no chance. The town would have to set aside an area of its own.',
      '<b>Nature.</b> We have not looked for nests of red kites, black storks and other protected birds here, nor for bats. One nest close by can rule a place out.',
      '<b>Not the transport,</b> as far as we can check. The blades are about 85 m long. In 2026 blades of that length reached a wind farm in the Sauerland hills, stood up at an angle on special vehicles. We measured four ways from the motorways to Allrode: a blade lying flat would hit houses on all of them, a raised one gets past the houses on two, by Friedrichsbrunn or Harzgerode. For the bridges on federal roads the official list shows no exclusion, but two small ones near Hasselfelde are in poor condition. For other bridges, trees and the last stretch over field tracks, the operator would need a proper survey.',
      '<b>Also open:</b> low-flying military aircraft, noise, monuments, the power grid and the owners.',
      'With 800 m to homes %c turbines would fit, with 1,200 m %d. Without the rule for the red kite there would be room for %b.'], [
      '<b>Der Plan.</b> Sind die Flächenziele erreicht, haben Windräder außerhalb der offiziellen Windgebiete praktisch keine Chance mehr. Die Stadt müsste selbst ein Gebiet ausweisen.',
      '<b>Die Natur.</b> Nach Nestern von Rotmilan, Schwarzstorch und anderen geschützten Vögeln haben wir hier nicht gesucht, auch nicht nach Fledermäusen. Ein Nest in der Nähe kann einen Standort ausschließen.',
      '<b>Nicht der Transport,</b> soweit wir es prüfen können. Die Flügel sind rund 85 m lang. Flügel dieser Länge kamen 2026 zu einem Windpark im Sauerland, schräg aufgestellt auf Spezialfahrzeugen. Wir haben vier Wege von den Autobahnen nach Allrode vermessen: Ein liegender Flügel würde auf allen an Häuser stoßen, ein aufgerichteter kommt auf zweien an den Häusern vorbei, über Friedrichsbrunn oder Harzgerode. Bei den Brücken der Bundesstraßen zeigt die amtliche Liste kein Ausschlusskriterium, zwei kleine bei Hasselfelde sind aber in schlechtem Zustand. Für andere Brücken, Bäume und das letzte Stück über Feldwege bräuchte es eine genaue Streckenprüfung.',
      '<b>Ebenfalls offen:</b> militärische Tiefflüge, Lärm, Denkmäler, das Stromnetz und die Eigentümer.',
      'Mit 800 m zu Wohnhäusern hätten %c Anlagen Platz, mit 1.200 m %d. Ohne die Regel für den Rotmilan wären es %b.']] }
];
const LAST = STEPS.length - 1, CATCH = LAST - 1; // CATCH: the step that shows the official wind areas
const ALLRODE = -7300, SUN = '#d97b00', BLUE = '#1583c4'; // x of the village; colours as in the tab "Mix"
const AREAS = [[['West of Allrode', 'Westlich von Allrode'], p => p[0] < ALLRODE], [['East of Allrode', 'Östlich von Allrode'], () => true]];
const L = k => T[k][W.lang], num = (v, d = 0) => v.toLocaleString(W.lang ? 'de' : 'en', { maximumFractionDigits: d }), pct = v => num(v) + (W.lang ? ' %' : '%');
const area = p => AREAS.findIndex(a => a[1](p)), HUB = 199, R = 86, ten = v => num(v < 100 ? v : Math.round(v / 10) * 10);
const winter = k => pct([10, 11, 0, 1].reduce((a, m) => a + N.month[k][m], 0) * 100);
const fill = s => s.replace(/%([a-z])/g, (_, k) => ({ s: winter('roof'), w: winter('wind'), u: num(N.need), n: D.places.length, g: ten(D.sum[0]), l: ten(D.sum[1]), t: ten(D.sum[2]), c: D.near, d: D.far, b: D.kites, q: D.official[0][0], k: num(D.official[0][1], 1) })[k]);
let now = 0, chosen = -1, group = null, mills = [], ring = null;
const shown = () => now === LAST ? D.places : [];

// ---- the land that is left: squares of 100 m laid over the hills, coloured by step; energy-sites.js uses them too
export function layer({ w, h, corners: [a, b, c, d], squares: s }) {
  const mesh = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, toneMapped: false, fog: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 })), squares = []; mesh.renderOrder = 3; mesh.frustumCulled = false;
  const ready = bytes(s).then(raw => {
    const all = new Uint8Array(raw), P = [], I = [], known = new Map();
    const at = (i, j) => { const k = j * (w + 1) + i; if (!known.has(k)) { const u = i / w, v = j / h, q = n => (a[n] * (1 - u) + b[n] * u) * (1 - v) + (c[n] * (1 - u) + d[n] * u) * v, x = q(0), z = q(1); known.set(k, [x, ground(x, z) + 14, z]); } return known.get(k); };
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const v = all[j * w + i]; if (!v) continue; const n = squares.length * 4; P.push(...at(i, j), ...at(i + 1, j), ...at(i + 1, j + 1), ...at(i, j + 1)); I.push(n, n + 2, n + 1, n, n + 3, n + 2); squares.push(v); }
    mesh.geometry.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); mesh.geometry.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(squares.length * 16), 4)); mesh.geometry.setIndex(I);
  });
  function tint(step, rules, last) { // squares left are green, those that fall away in this step light, earlier ones dark
    if (!squares.length) return; const C = mesh.geometry.attributes.color, css = getComputedStyle(document.documentElement), color = k => new THREE.Color(css.getPropertyValue(k).trim()), left = color('--thale-green'), gone = color('--card'), out = color('--thale-forest'), rule = Math.min(step, rules);
    squares.forEach((v, i) => { const [c, a] = v > rule ? [left, step === last ? .7 : .9] : v === rule && step <= rules ? [gone, .72] : [out, .42]; for (let k = 0; k < 4; k++) C.setXYZW(i * 4 + k, c.r, c.g, c.b, a); });
    C.needsUpdate = true; W.dirty = true;
  }
  return { mesh, ready, tint };
}
let sheet = null, laid = false;
async function lay() { sheet ??= layer(D.grid); await sheet.ready; laid = true; }
const tint = () => sheet?.tint(now, RULES, LAST);

// ---- the wind areas of the regional plan around Thale, in squares of 60 m on the hills
let plan = null;
function areas() {
  if (plan) return plan; const P = [], I = [], S = 60;
  for (const [, , q] of D.official) {
    const n = q.length / 2, X = q.filter((_, i) => i % 2 === 0), Z = q.filter((_, i) => i % 2), in_ = (x, z) => { let c = false; for (let i = 0, j = n - 1; i < n; j = i++) if (Z[i] > z !== Z[j] > z && x < (X[j] - X[i]) * (z - Z[i]) / (Z[j] - Z[i]) + X[i]) c = !c; return c; };
    for (let x = Math.min(...X); x < Math.max(...X); x += S) for (let z = Math.min(...Z); z < Math.max(...Z); z += S) if (in_(x + S / 2, z + S / 2)) { const k = P.length / 3; for (const [a, b] of [[x, z], [x + S, z], [x + S, z + S], [x, z + S]]) P.push(a, ground(a, b) + 14, b); I.push(k, k + 2, k + 1, k, k + 3, k + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I);
  plan = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: SUN, transparent: true, opacity: .85, depthWrite: false, toneMapped: false, fog: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 })); plan.renderOrder = 3; return plan;
}

// ---- turbines in the landscape
let parts = null;
function model() {
  if (parts) return parts; const white = new THREE.MeshStandardMaterial({ color: 0xf4f6f4, roughness: .6 }), blade = new THREE.Shape(); blade.moveTo(-1.4, 2); blade.lineTo(1.6, 2); blade.lineTo(3.1, 16); blade.lineTo(.5, R); blade.lineTo(-.3, R); blade.lineTo(-1.3, 16);
  const tower = new THREE.CylinderGeometry(2.1, 5.2, HUB, 14); tower.translate(0, HUB / 2, 0); const house = new THREE.BoxGeometry(6, 6, 17); house.translate(0, HUB + 1, 3);
  const wing = new THREE.ExtrudeGeometry(blade, { depth: 1.1, bevelEnabled: false }), hub = new THREE.SphereGeometry(3.4, 12, 8); return parts = { white, tower, house, wing, hub };
}
const pins = new Map(); // a numbered pin above each turbine, the same size at every distance, since the turbines are thin from afar
export function pin(n) {
  if (pins.has(n)) return pins.get(n).clone(); const c = document.createElement('canvas'), g = c.getContext('2d'), css = getComputedStyle(document.documentElement), v = k => css.getPropertyValue(k).trim(); c.width = 64; c.height = 84;
  g.fillStyle = v('--thale-forest'); g.beginPath(); g.arc(32, 32, 30, 0, 7); g.fill(); g.beginPath(); g.moveTo(16, 56); g.lineTo(32, 83); g.lineTo(48, 56); g.fill(); g.fillStyle = v('--thale-green'); g.beginPath(); g.arc(32, 32, 25, 0, 7); g.fill();
  g.fillStyle = v('--thale-forest'); g.font = '700 30px Barlow, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, 32, 34); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, sizeAttenuation: false, depthTest: false, fog: false, toneMapped: false })); s.center.set(.5, 0); s.renderOrder = 8; pins.set(n, s); return s.clone();
}
function sizes() { const h = innerHeight - 60, k = 34 / h * 2 * Math.tan(cam.fov * Math.PI / 360); for (const m of mills) m.pin.scale.set(k * .76, k, 1); }
function build() {
  if (!group) return; group.clear(); if (laid) group.add(sheet.mesh); if (now === CATCH) group.add(areas()); mills = []; const m = model();
  shown().forEach(([x, z], i) => {
    const g = new THREE.Group(), rotor = new THREE.Group(); g.position.set(x, ground(x, z) - 2, z); g.rotation.y = FACE;
    for (const q of [m.tower, m.house]) g.add(new THREE.Mesh(q, m.white)); rotor.position.set(0, HUB + 1, -7.5); rotor.add(new THREE.Mesh(m.hub, m.white));
    for (let k = 0; k < 3; k++) { const b = new THREE.Mesh(m.wing, m.white); b.rotation.z = k * 2 * Math.PI / 3; rotor.add(b); } rotor.rotation.z = (x * 7 + z) % 6; g.add(rotor); group.add(g);
    const flag = pin(i + 1); flag.position.set(x, ground(x, z) + HUB + R + 12, z); group.add(flag); mills.push({ rotor, pin: flag });
  });
  sizes(); mark();
}
const FACE = (() => { const t = (240 - 30) * Math.PI / 180; return Math.atan2(-Math.sin(t), Math.cos(t)); })(); // rotors look into the main wind, 240 degrees; the page is turned by 30
function mark() {
  ring?.removeFromParent(); ring = null; const p = shown()[chosen]; if (!p || !group) return;
  const pts = []; for (let k = 0; k <= 72; k++) { const a = k / 36 * Math.PI, x = p[0] + Math.sin(a) * 120, z = p[1] + Math.cos(a) * 120; pts.push(new THREE.Vector3(x, ground(x, z) + 5, z)); }
  ring = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0x163104, depthTest: false })); ring.renderOrder = 9; group.add(ring);
}
let reach = 0;
export function open(scene) {
  if (group) return; reach = ctl.maxDistance; ctl.maxDistance = 60000; group = new THREE.Group(); scene.add(group); scene.fog = null; build(); // no haze, since the whole municipality is seen from far above
  lay().then(() => { tint(); if (group) { group.add(sheet.mesh); W.dirty = true; } }, e => console.error(e)); W.dirty = true;
}
export function close() { if (!group) return; ctl.maxDistance = reach; group.parent.fog = W.fog; group.removeFromParent(); group = null; mills = []; ring = null; chosen = -1; W.dirty = true; }
export const turning = () => !!group && !still && mills.length > 0;
export function step(dt) { if (turning()) for (const m of mills) m.rotor.rotation.z += dt * .75; } // 7 turns a minute
export function fly(k = -1) {
  const [a, b, c, d] = D.grid.corners;
  if (now !== LAST) { const x = (a[0] + b[0] + c[0] + d[0]) / 4, z = (a[1] + b[1] + c[1] + d[1]) / 4; return goto(x, ground(x, z), z, [-.4, 1.05, .69], (small() ? 27000 : 28000) * (now === CATCH ? 1.35 : 1)); } // the whole municipality, north at the top; wider for the areas around it
  const P = k < 0 ? D.places : D.places.filter(p => area(p) === k), [x0, x1, z0, z1] = [Math.min(...P.map(p => p[0])), Math.max(...P.map(p => p[0])), Math.min(...P.map(p => p[1])), Math.max(...P.map(p => p[1]))], x = (x0 + x1) / 2, z = (z0 + z1) / 2;
  goto(x, ground(x, z) + 90, z, k < 0 ? [-.4, .72, .31] : [.3, .42, .9], Math.max(2400, Math.hypot(x1 - x0, z1 - z0) * (k < 0 ? small() ? 2.1 : 1.55 : 1.5)));
}
export function tap(cx, cy, el, draw) { // the turbine nearest to the finger
  const s = el.getBoundingClientRect(), v = new THREE.Vector3(); let best = 34, hit = -1;
  shown().forEach((p, i) => { const g = ground(p[0], p[1]); for (const h of [10, 70, 135, HUB, HUB + R + 12]) { v.set(p[0], g + h, p[1]).project(cam); if (v.z > 1) continue; const d = Math.hypot((v.x + 1) / 2 * s.width + s.left - cx, (1 - v.y) / 2 * s.height + s.top - cy); if (d < best) { best = d; hit = i; } } });
  chosen = hit; mark(); draw(); W.dirty = true; if (hit >= 0) document.querySelector('#energy .house')?.scrollIntoView({ block: 'nearest' });
}

// ---- panel
export function press(d, draw, box) {
  if (d.wfly) { fly(+d.wfly); return; }
  const was = now; now = Math.max(0, Math.min(LAST, +d.wstep)); if (now === was) return; chosen = -1; build(); tint(); draw(); box.querySelector('.eb').scrollTop = 0; if ([was, now].some(k => k === LAST || k === CATCH)) fly();
  (box.querySelector(`.wnav [data-go="${now > was ? 'next' : 'back'}"]:not(:disabled)`) || box.querySelector('.wnav button:not(:disabled)')).focus({ preventScroll: true });
}
function chart() { // when sun and wind bring their yield
  const top = .15, Y = v => 112 - v / top * 98, w = 24.4, name = (m, month) => new Date(2001, m, 1).toLocaleString(W.lang ? 'de' : 'en', { month }), bar = (m, k, i, c) => `<rect x="${27 + m * w + 2 + i * 10}" y="${Y(N.month[k][m])}" width="9" height="${112 - Y(N.month[k][m])}" rx="2" fill="${c}"/>`;
  const tip = m => `<b>${name(m, 'long')}</b><br>${L('sun')} ${pct(N.month.roof[m] * 100)}<br>${L('wind')} ${pct(N.month.wind[m] * 100)}`;
  return `<h3>${L('chart')}</h3><div class="legend"><span><i style="background:${SUN}"></i>${L('sun')}</span><span><i style="background:${BLUE}"></i>${L('wind')}</span></div><div class="plot"><div class="tip" hidden></div><svg viewBox="0 0 322 130" role="img" aria-label="${L('chart')}: ${[...Array(12).keys()].map(m => tip(m).replace(/<[^>]*>/g, ' ')).join('; ')}">
    ${[0, .05, .1, .15].map(v => `<path class="grid" d="M24 ${Y(v)}H320"/><text x="19" y="${Y(v) + 4}" text-anchor="end">${v * 100}</text>`).join('')}${[...Array(12).keys()].map(m => `${bar(m, 'roof', 0, SUN)}${bar(m, 'wind', 1, BLUE)}<text x="${27 + m * w + 11.5}" y="126" text-anchor="middle">${name(m, 'short')[0]}</text><rect class="hit" x="${27 + m * w}" y="10" width="${w}" height="118" data-tip="${tip(m)}"/>`).join('')}</svg></div>`;
}
const funnel = () => `<h3>${L('funnel')}</h3><ul class="land wleft">${D.ha.slice(0, Math.min(now, RULES) + 1).map((v, i) => `<li${i === now ? ' aria-current="step"' : ''}><b>${i ? STEPS[i].n[W.lang] : L('town')}</b><span class="bar" aria-hidden="true"><i class="more" style="width:${v / D.ha[0] * 100}%"></i></span><small>${ten(v)}</small></li>`).join('')}</ul>`;
const key = () => { const k = L('key'); return `<div class="legend wkey"><span><i class="more"></i>${k[0]}</span>${now && now <= RULES ? `<span><i class="gone"></i>${k[1]}</span>` : ''}${now > 1 ? `<span><i class="free"></i>${k[2]}</span>` : ''}${now === CATCH ? `<span><i style="background:${SUN}"></i>${k[3]}</span>` : ''}</div>`; };
function result() {
  const p = shown()[chosen], warn = STEPS[LAST].warn, here = AREAS.map((a, k) => [a[0], k, D.places.filter(q => area(q) === k).length]).filter(a => a[2]);
  return `${p ? `<div class="house"><h3>${L('place').replace('%n', chosen + 1)}, ${AREAS[area(p)][0][W.lang]}</h3><dl><dt>${L('year')}</dt><dd>${num(p[2])} GWh</dd><dt>${L('range')}</dt><dd>${num(p[3])} ${L('to')} ${num(p[4])} GWh</dd><dt>${L('home')}</dt><dd>${num(p[5])} m</dd></dl></div>` : `<p class="hint">${L('tap')}</p>`}
    <div class="set"><b>${L('fly')}</b><span><button data-wfly="-1">${L('all')}</button>${here.map(a => `<button data-wfly="${a[1]}">${a[0][W.lang]} (${a[2]})</button>`).join('')}</span></div><h3>${warn[0][W.lang]}</h3>${warn[1 + W.lang].map(t => `<p>${fill(t)}</p>`).join('')}<p class="hint">${L('study')}</p>`;
}
export function html() {
  const s = STEPS[now], go = (k, to, off) => `<button data-wstep="${to}" data-go="${k}"${off ? ' disabled' : ''}>${L(k)}</button>`, ha = D.ha[Math.min(now, RULES)];
  return `<div class="wnav">${go('back', now - 1, !now)}<span><b role="status">${L('at').replace('%n', now + 1).replace('%m', LAST + 1)}</b><span class="dots" role="group" aria-label="${L('steps')}">${STEPS.map((q, i) => `<button data-wstep="${i}" aria-label="${i + 1}. ${q.h[W.lang]}"${i === now ? ' aria-current="step"' : ''}><i></i></button>`).join('')}</span></span>${go('next', now + 1, now === LAST)}</div>
    <h3 class="wh">${now === LAST ? L('big').replace('%n', D.places.length) : s.h[W.lang]}</h3>${now && now < LAST ? `<p class="big">${L('left').replace('%h', ten(ha))}</p>` : ''}${now ? key() : ''}${s.p[W.lang].map(t => `<p>${fill(t)}</p>`).join('')}${s.more ? `<details><summary>${s.more[0][W.lang]}</summary>${s.more[1 + W.lang].map(t => `<p>${t}</p>`).join('')}</details>` : ''}${now === LAST ? result() : now ? funnel() + (now === CATCH ? `<p class="hint">${PLAN}</p>` : '') : chart()}`;
}
