// Two focus points with one view. "rain" (Nature): a cloudburst in three steps, today, what helps, and the same rain with these measures.
// "flood-1925" (History): the flood of the Bode. Both show calculated water depths over the laser-scanned ground of Thale.
// The files next to this one are made by rain/export.py from the results of rain/simulate.py and rain/flood.py. Frames: at the minutes in TIMES,
// three to an image (red, green, blue), depth in metres = 6 ((v - 1) / 254)². Method and limits: rain/README.md.
import * as THREE from '../vendor/three.js';
import { SRC } from '../data.js';
import { toWorld, ground as landAt } from '../terrain.js';
import { glade } from '../trees.js';
import { $, scene, land, wide, light, W, goto, follow, outside, size, cam, ctl, root, still } from '../world.js';
import { folding, folded, side } from '../phone.js';
import { CORNERS, NX, NZ, SX, SZ, HEIGHTS, HOUSES } from './base.js';
import { STEP, TIMES, RAIN, FLOW, ROADS } from './cases.js';
import { BASINS, GREEN } from './measures.js';
import * as tale from './how.js';
import * as site from './site.js';

Object.assign(SRC, {
  kostra: ['Deutscher Wetterdienst: KOSTRA-DWD-2020, grid cell 123158', 'https://opendata.dwd.de/climate_environment/CDC/help/landing_pages/doi_landingpage_KOSTRA_DWD_2020-en.html'],
  cover: ['ESA WorldCover 2021', 'https://esa-worldcover.org/en'],
  bkg: ['BKG: Hinweiskarte Starkregengefahren', 'https://sgx.geodatenzentrum.de/web_public/gdz/dokumentation/deu/hwk_srg.pdf'],
  mapterhorn: ['Mapterhorn: laser-scan heights of LVermGeo Sachsen-Anhalt', 'https://mapterhorn.com/attribution'],
  saw22: ['radio SAW on the storm of 7 September 2022', 'https://www.radiosaw.de/keine-herbstwanderung-mehr-im-bodetal'],
  vs22: ['Volksstimme: Straßen und Keller in Thale überflutet, 2022', 'https://www.volksstimme.de/lokal/halberstadt/unwetter-video-schlammlawine-im-harz-strassen-und-keller-in-thale-ueberflutet-3440639'],
  uba: ['Umweltbundesamt: the sponge city', 'https://www.umweltbundesamt.de/wie-gelingt-die-transformation-zur-schwammstadt'],
  bmu: ['Bundesumweltministerium: precautions against heavy rain and floods', 'https://bundesumweltministerium.de/faq/welche-vorsorgemassnahmen-kann-ich-gegen-starkregen-und-hochwasser-treffen'],
  roof: ['City of Munich: green roofs, runoff coefficients after FLL and DIN 1986-100 (PDF)', 'https://stadt.muenchen.de/dam/jcr:75853a59-938d-441d-b552-b285a22451fc/Steckbrief_Gruendach_202506.pdf'],
  tr55: ['USDA: TR-55, runoff curve numbers (PDF)', 'https://ehs.umich.edu/wp-content/uploads/2017/01/TR-55_curve_numbers.pdf'],
  jungfern: ['Wikipedia: Jungfernbrücke, flood of 30 December 1925', 'https://de.wikipedia.org/wiki/Jungfernbr%C3%BCcke_(Thale)'],
  bodetal: ['Wikipedia: Bodetal, peak of the flood', 'https://de.wikipedia.org/wiki/Bodetal'],
  iksk: ['Town of Thale: climate concept 2025, short version (PDF)', 'https://stadt.bodetal.de/fileadmin/user_upload/Redakteur-Klimaschutz/Dokumente/iKSK_Thale_2025_-_Kurzversion.pdf']
});

const KM = Object.fromEntries(Object.entries(ROADS).map(([k, v]) => [k, [0, 1].map(l => v >= 10 ? String(Math.round(v)) : l ? v.toFixed(1).replace('.', ',') : v.toFixed(1))]));
const T = {
  h: { rain: ['Heavy rain: how Thale can protect itself', 'Starkregen: So kann Thale sich schützen'], flood: ['The flood of 1925', 'Das Hochwasser von 1925'] },
  warn: ['An illustration, not an official hazard map. It says nothing reliable about a single house.', 'Eine Veranschaulichung, keine amtliche Gefahrenkarte. Über ein einzelnes Haus sagt sie nichts Verlässliches.'],
  steps: [['The rain', 'What helps', 'The effect'], ['Der Regen', 'Was hilft', 'Die Wirkung']], stepsA: ['The three steps', 'Die drei Schritte'],
  play: ['Play', 'Abspielen'], pause: ['Pause', 'Anhalten'], next: [n => `Next: ${n}`, n => `Weiter: ${n}`], again: ['From the start', 'Von vorn'], max: ['Highest level', 'Höchststand'], time: ['Time since the start', 'Zeit seit Beginn'], flow: [q => `the Bode brings ${q} m³ a second`, q => `die Bode bringt ${q} m³ pro Sekunde`],
  at: [m => `${m} min after the start`, m => `${m} min nach Beginn`], rain: [r => `raining, ${r} mm in 5 min`, r => `Regen, ${r} mm in 5 min`], dry: ['the rain has stopped', 'der Regen hat aufgehört'], peak: ['Highest level at each spot in three hours', 'Höchster Stand an jeder Stelle in drei Stunden'],
  depth: ['Water depth', 'Wassertiefe'], load: ['Loading water …', 'Wasser wird geladen …'], fail: ['The water could not be loaded. Check the connection and try again.', 'Das Wasser ließ sich nicht laden. Bitte Verbindung prüfen und noch einmal versuchen.'], retry: ['Try again', 'Noch einmal'],
  look: ['Look at', 'Ansehen'], see: ['Show', 'Zeigen'], both: ['Compare', 'Vergleichen'], now: ['Today', 'Heute'], then: ['With the measures', 'Mit den Maßnahmen'], streets: ['Streets with 10 cm of water or more', 'Straßen mit mindestens 10 cm Wasser'], deep: ['30 cm or more', 'Mindestens 30 cm'],
  tags: [['Upper dam', 'Lower dam', 'Green roofs'], ['Oberer Damm', 'Unterer Damm', 'Grüne Dächer']]
};
const RAINTEXT = ['A cloudburst as it comes about once in 100 years: 45 mm in an hour. The woods, meadows and gardens take in most of it, and 42 of 46 km of streets stay below 10 cm of water. The rest collects mainly along the Silberbach in the lower town.',
  'Ein Wolkenbruch, wie er etwa einmal in 100 Jahren vorkommt: 45 mm in einer Stunde. Wald, Wiesen und Gärten nehmen das meiste auf, und 42 von 46 km Straße bleiben unter 10 cm Wasser. Der Rest sammelt sich vor allem am Silberbach in der unteren Stadt.'];
const FLOODTEXT = ['On 30 December 1925 a sudden thaw and rain sent the Bode through the gorge and tore away the wooden Jungfernbrücke at Königsruhe. You see the same amount of water in the landscape of today: it fills the gorge from wall to wall, stays mostly near the river in the town, and spreads at the Hubertusinsel and in the lower town.',
  'Am 30. Dezember 1925 schickten plötzliches Tauwetter und Regen die Bode durch die Schlucht und rissen an der Königsruhe die hölzerne Jungfernbrücke weg. Sie sehen dieselbe Wassermenge in der Landschaft von heute: Sie füllt die Schlucht von Wand zu Wand, bleibt in der Stadt meist nahe am Fluss und breitet sich an der Hubertusinsel und in der unteren Stadt aus.'];
const FLOODEND = ['<b>What came of it:</b> the Rappbode dam and its reservoirs above Thale were built later, also to hold back such high water.', '<b>Was daraus wurde:</b> Die Rappbodetalsperre und ihre Stauseen oberhalb von Thale wurden später gebaut, auch um solches Hochwasser zurückzuhalten.'];
// What helps: title, text, where to look (0 and 1: the dams close up, 2: a green roof)
const HELPS = [
  { n: ['Dry basins above the town', 'Trockenbecken oberhalb der Stadt'], look: [0, 1], t: ['Two dams with grass on them across the valley of the Silberbach, 4 and 6 m high. The brook runs through a pipe, and on normal days the valley stays as dry as now. In a cloudburst the water waits there and leaves slowly. Have a look at what would change in each place:', 'Zwei begrünte Dämme quer durch das Tal des Silberbachs, 4 und 6 m hoch. Der Bach fließt durch ein Rohr, und an normalen Tagen bleibt das Tal so trocken wie jetzt. Beim Wolkenbruch wartet das Wasser dort und fließt langsam ab. Sehen Sie sich an, was sich an jedem Ort ändern würde:'] },
  { n: ['Green roofs and rain gardens', 'Grüne Dächer und Regengärten'], look: [2], t: ['Every second large flat roof gets plants. At every second other house the roof water goes to a planted hollow or a cistern.', 'Jedes zweite große Flachdach wird begrünt. Bei jedem zweiten übrigen Haus fließt das Dachwasser in eine bepflanzte Mulde oder eine Zisterne.'] },
  { n: ['Opened ground', 'Entsiegelter Boden'], look: [], t: ['A third of the streets, yards and car parks drain into planted strips or get paving that lets water through. That also cools the town in summer.', 'Ein Drittel der Straßen, Höfe und Parkplätze entwässert in bepflanzte Streifen oder bekommt durchlässiges Pflaster. Das kühlt die Stadt auch im Sommer.'] },
  { n: ['Gentler fields', 'Schonende Felder'], look: [], t: ['Fields are ploughed along the slope, and the stubble stays on. More rain seeps in, and more soil stays in place.', 'Die Felder werden quer zum Hang bestellt, und die Stoppeln bleiben liegen. Mehr Regen versickert, und mehr Boden bleibt, wo er ist.'] }
];
const ABOUT = {
  h: ['How the water was calculated', 'So wurde das Wasser berechnet'],
  p: [
    ['<b>This is an illustration, not an official hazard map.</b> It shows how water could run over the ground. It cannot tell whether a particular house is safe or at risk. For planning, use the federal heavy rain map and ask the town.',
     '<b>Dies ist eine Veranschaulichung, keine amtliche Gefahrenkarte.</b> Sie zeigt, wie Wasser über das Gelände laufen könnte. Ob ein bestimmtes Haus sicher oder gefährdet ist, sagt sie nicht. Für Planungen gelten die Hinweiskarte des Bundes und die Auskunft der Stadt.'],
    ['<b>Measured or official:</b> ground heights from the state’s laser scan (1 m, averaged to 2 m), outlines of houses, streams and culverts from OpenStreetMap, rain amounts from the weather service’s KOSTRA-DWD-2020 statistics for Thale. 45 mm in an hour is reached there about once in 100 years. The service gives an uncertainty of 24 %.',
     '<b>Gemessen oder amtlich:</b> Geländehöhen aus dem Laserscan des Landes (1 m, auf 2 m gemittelt), Umrisse der Häuser, Bäche und Durchlässe aus OpenStreetMap, Regenmengen aus der Statistik KOSTRA-DWD-2020 des Wetterdienstes für Thale. 45 mm in einer Stunde werden dort etwa alle 100 Jahre erreicht. Der Wetterdienst nennt eine Unsicherheit von 24 %.'],
    ['<b>Calculated:</b> the shallow water equations on 9.6 million cells of 2 × 2 m, for 39 km² that drain towards the town, from the first drop until three hours later. Houses block the water, and rain from roofs reaches the ground next to them.',
     '<b>Berechnet:</b> die Flachwassergleichungen auf 9,6 Millionen Zellen von 2 × 2 m, für 39 km², die zur Stadt hin entwässern, vom ersten Tropfen bis drei Stunden danach. Häuser halten das Wasser auf, Regen von Dächern landet neben ihnen auf dem Boden.'],
    ['<b>Assumed:</b> the diameters of the culverts (0.6 to 1.2 m, none blocked), the width of the passages under bridges (2.5 to 8 m), how rough the ground is, and the course of the rain within the hour. The share that seeps into normally moist soil follows a standard method (curve numbers) with typical values, not measurements from Thale.',
     '<b>Angenommen:</b> die Durchmesser der Durchlässe (0,6 bis 1,2 m, keiner verstopft), die Breite der Durchgänge unter Brücken (2,5 bis 8 m), die Rauheit des Bodens und der Verlauf des Regens innerhalb der Stunde. Der Anteil, der in normal feuchten Boden versickert, folgt einem Standardverfahren (Curve Numbers) mit üblichen Werten, nicht Messungen aus Thale.'],
    ['<b>Left out:</b> the sewers, mud and debris, cellars, walls and kerbs too small for the grid, and high water that the Bode brings from further up in the Harz while it rains. The river starts at the level of the day it was scanned.',
     '<b>Nicht enthalten:</b> die Kanalisation, Schlamm und Treibgut, Keller, Mauern und Bordsteine, die für das Raster zu klein sind, und Hochwasser, das die Bode während des Regens von weiter oben aus dem Harz mitbringt. Der Fluss beginnt mit dem Wasserstand am Tag der Vermessung.'],
    ['<b>Compared:</b> the federal heavy rain map, calculated by others, assumes the same rain but no seepage at all, a far rarer case. We calculated that case too. There 83 % of our area with 10 cm or more lies within 6 m of theirs, and 95 % of theirs within 6 m of ours. The largest difference is the north-west: the federal map is calculated in separate blocks, and one ends on the Silberbach west of the town, so its water does not arrive there. Ours follows it through. For water deeper than 30 cm, our area is about twice theirs, mostly for this reason, so ours is the more cautious picture.',
     '<b>Verglichen:</b> Die Hinweiskarte des Bundes, von anderen berechnet, nimmt denselben Regen, aber gar keine Versickerung an, einen viel selteneren Fall. Auch den haben wir berechnet. Dabei liegen 83 % unserer Flächen ab 10 cm höchstens 6 m neben ihren und 95 % ihrer Flächen höchstens 6 m neben unseren. Der größte Unterschied liegt im Nordwesten: Die Karte des Bundes ist in getrennten Blöcken berechnet, und einer endet westlich der Stadt am Silberbach, sodass dessen Wasser dort nicht ankommt. Unsere Rechnung verfolgt es weiter. Tiefer als 30 cm steht das Wasser bei uns auf etwa doppelt so viel Fläche, vor allem aus diesem Grund. Unser Bild ist also das vorsichtigere.'],
    [`<b>The measures</b> are ideas for a calculation, not plans of the town, and nobody has checked the places on site or asked the owners. The dams are 4 and 6 m high, with pipes of 80 cm, and no house stands in the basins. We tried 1,225 places with the same rules (step 5 of “How we know this”). Assumed: half of the 22 ha of flat roofs over 200 m² turn green and shed 30 % of the rain (<a href="$roof">runoff coefficient 0.3</a>); half of the other roofs drain to gardens or cisterns that keep 30 mm; a third of streets, yards and car parks take in water like a lawn; fields as in the <a href="$tr55">curve number tables</a> for ploughing along the slope with stubble left on.`,
     `<b>Die Maßnahmen</b> sind Ideen für eine Rechnung, keine Planung der Stadt. Niemand hat die Orte vor Ort geprüft oder die Eigentümer gefragt. Die Dämme sind 4 und 6 m hoch, mit Rohren von 80 cm, und in den Becken steht kein Haus. Wir haben 1.225 Orte nach denselben Regeln geprüft (Schritt 5 von „Woher wir das wissen“). Angenommen: Die Hälfte der 22 ha Flachdächer über 200 m² wird grün und gibt 30 % des Regens ab (<a href="$roof">Abflussbeiwert 0,3</a>); die Hälfte der übrigen Dächer entwässert in Gärten oder Zisternen, die 30 mm behalten; ein Drittel der Straßen, Höfe und Parkplätze nimmt Wasser auf wie ein Rasen; Felder wie in den <a href="$tr55">Curve-Number-Tabellen</a> für Bestellung quer zum Hang mit liegen gelassenen Stoppeln.`]
  ]
};
const ABOUTFLOOD = [
    ['<b>The flood of December 1925:</b> on 30 December 1925 a sudden thaw and rain on deep snow made the Bode rise 4.5 m above normal in the gorge, and it swept away the wooden Jungfernbrücke. The peak is given as 350 m³ a second. We let that much water enter above Königsruhe, over the ground, the houses and the river bed of today. Around Königsruhe it then stands 2 to 5 m deep, the same order as the reported 4.5 m; a smoother or rougher bed changes that by at most 0.6 m. How fast the river rose is assumed. The Rappbode dam and its reservoirs were built later to hold back such water, so this is a look at history, not a forecast.',
     '<b>Das Hochwasser vom Dezember 1925:</b> Am 30. Dezember 1925 ließen plötzliches Tauwetter und Regen auf hohem Schnee die Bode in der Schlucht 4,5 m über normal steigen, und sie riss die hölzerne Jungfernbrücke weg. Als Spitze werden 350 m³ pro Sekunde genannt. So viel Wasser lassen wir oberhalb der Königsruhe einströmen, über Gelände, Häuser und Flussbett von heute. Rund um die Königsruhe steht es dann 2 bis 5 m tief, in derselben Größenordnung wie die berichteten 4,5 m; ein glatteres oder raueres Bett ändert das um höchstens 0,6 m. Wie schnell der Fluss stieg, ist angenommen. Die Rappbodetalsperre und ihre Stauseen wurden später gebaut, um solches Wasser zurückzuhalten. Dies ist also ein Blick in die Geschichte, keine Vorhersage.']
];
const MORE = {
  h: ['How sure is this, and what can I do at home?', 'Wie sicher ist das, und was kann ich zu Hause tun?'],
  p: [
    [`<b>What each part does:</b> with the basins and the fields alone, ${KM.basins[0]} km of streets get 10 cm or more; with the measures in the town as well, ${KM.measures[0]} km.`, `<b>Was jeder Teil bringt:</b> Nur mit Becken und Feldern stehen ${KM.basins[1]} km Straße mindestens 10 cm unter Wasser, zusammen mit den Maßnahmen in der Stadt ${KM.measures[1]} km.`],
    [`<b>No measure protects against everything.</b> If the same rain fell on fully soaked ground, far rarer than once in 100 years, ${KM.soaked[0]} km of streets would get 10 cm or more today. We have not calculated how much the measures help then. That is why being prepared still counts.`, `<b>Keine Maßnahme schützt vor allem.</b> Fiele derselbe Regen auf völlig durchnässten Boden, was viel seltener ist als einmal in 100 Jahren, stünden heute ${KM.soaked[1]} km Straße mindestens 10 cm unter Wasser. Wie viel die Maßnahmen dann helfen, haben wir nicht berechnet. Vorsorge lohnt sich deshalb trotzdem.`],
    ['<b>At home:</b> a backflow valve, raised light wells and doorsteps, and watertight cellar windows (<a href="$bmu">Environment Ministry</a>).', '<b>Zu Hause:</b> Rückstausicherung, erhöhte Lichtschächte und Schwellen, dichte Kellerfenster (<a href="$bmu">Bundesumweltministerium</a>).'],
    ['<b>The town</b> plans a heavy rain concept and wants to open and plant ground of its own, says its <a href="$iksk">climate concept</a>.', '<b>Die Stadt</b> plant laut <a href="$iksk">Klimakonzept</a> ein Starkregenkonzept und will eigene Flächen entsiegeln und begrünen.']
  ]
};
const ENDTEXT = [`The same rain, with all the measures. The basins let the Silberbach pass through the lower town much more slowly, and ${KM.measures[0]} instead of ${KM.today[0]} km of streets get 10 cm of water or more. Water of 30 cm and more nearly disappears from the streets: ${KM.measuresDeep[0]} instead of ${KM.todayDeep[0]} km.`, `Derselbe Regen, mit allen Maßnahmen. Die Becken lassen den Silberbach viel langsamer durch die untere Stadt fließen, und nur noch ${KM.measures[1]} statt ${KM.today[1]} km Straße stehen mindestens 10 cm unter Wasser. Tiefes Wasser ab 30 cm verschwindet fast ganz von den Straßen: ${KM.measuresDeep[1]} statt ${KM.todayDeep[1]} km.`];
const L = k => T[k][W.lang], esc = s => s.replace(/&/g, '&amp;');
const COL = [[.05, '#a9dcf5'], [.1, '#5fb0ea'], [.3, '#2473cf'], [.5, '#153f9c'], [1, '#5a1590']], BAND = [['5–10 cm', '10–30 cm', '30–50 cm', '50–100 cm', 'over 1 m'], ['5–10 cm', '10–30 cm', '30–50 cm', '50–100 cm', 'über 1 m']];

// ---- place of the patch in the landscape
const Q = CORNERS.map(c => toWorld(...c)), at = (u, v) => [0, 1].map(k => (Q[0][k] * (1 - u) + Q[1][k] * u) * (1 - v) + (Q[2][k] * (1 - u) + Q[3][k] * u) * v);
const bytes = async s => new Response(new Blob([Uint8Array.from(atob(s), c => c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer();
const D = new Int16Array(await bytes(HEIGHTS)), H = new Float32Array(NX * NZ), houses = new Int16Array(await bytes(HOUSES));
{ let row = 0; for (let j = 0; j < NZ; j++) { let v = row += D[j * NX]; H[j * NX] = v / 20; for (let i = 1; i < NX; i++) { v += D[j * NX + i]; H[j * NX + i] = v / 20; } } }
const height = (u, v) => H[Math.round(v * (NZ - 1)) * NX + Math.round(u * (NX - 1))];

const END = TIMES.at(-1), CALM = 30; // CALM: minute the rain view opens with
let made = false, building = null, group = null, works, water, drops, mat, wmat, open = false, mode = 'rain', step = 0, plan = false, blend = 0, t = CALM, playing = false, top = false, box, cut = [], patch = [], tick = 0, seen = 0, used = [], queue = [], failed = false; // plan: with the measures; blend: 0 today to 1 with them, at the highest level; queue: what the story does next, [seconds, action]
const sets = new Map(), basins = [], tags = [];
const loader = new THREE.TextureLoader(), here = new URL('.', import.meta.url).href;
const tex = (name, col) => new Promise((ok, no) => loader.load(here + name, x => { x.flipY = false; x.generateMipmaps = !!col; x.minFilter = col ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; x.magFilter = THREE.LinearFilter; if (col) { x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 8; } ok(x); }, undefined, no));
const blank = new THREE.DataTexture(new Uint8Array(4), 1, 1); blank.needsUpdate = true;

const FOG = `uniform vec3 fogCol;uniform float fogDen;varying float dist;vec3 haze(vec3 c){float f=1.-exp(-fogDen*fogDen*dist*dist);return mix(c,fogCol,f);}`;
const DEPTH = `uniform sampler2D ta,tb;uniform vec3 ca,cb;uniform float mixf;float dec(float v){v=max(0.,v*255.-1.)/254.;return 6.*v*v;}float depth(vec2 p){return mix(dec(dot(texture2D(ta,p).rgb,ca)),dec(dot(texture2D(tb,p).rgb,cb)),mixf);}`;

async function build() {
  group = new THREE.Group(); group.name = 'rain'; const P = new Float32Array(NX * NZ * 3), U = new Float32Array(NX * NZ * 2), I = [];
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const p = j * NX + i, u = i / (NX - 1), v = j / (NZ - 1), [x, z] = at(u, v); P.set([x, H[p], z], p * 3); U.set([u, v], p * 2); if (i < NX - 1 && j < NZ - 1) I.push(p, p + NX, p + 1, p + 1, p + NX, p + NX + 1); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(U, 2)); geo.setIndex(I);
  const ground = await tex('ground.webp', true); mat = new THREE.MeshBasicMaterial({ map: ground });
  const surface = new THREE.Mesh(geo, mat); surface.frustumCulled = false; group.add(surface);
  // edge of the patch, down to below the coarser landscape around it
  const e = [], ei = [], edge = [...Array(NX).keys()].map(i => i).concat([...Array(NZ).keys()].map(j => j * NX + NX - 1), [...Array(NX).keys()].reverse().map(i => (NZ - 1) * NX + i), [...Array(NZ).keys()].reverse().map(j => j * NX));
  edge.forEach((p, k) => { e.push(P[p * 3], P[p * 3 + 1], P[p * 3 + 2], P[p * 3], P[p * 3 + 1] - 25, P[p * 3 + 2]); if (k) ei.push(2 * k - 2, 2 * k - 1, 2 * k, 2 * k, 2 * k - 1, 2 * k + 1); });
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(e, 3)); sg.setIndex(ei); group.add(new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ color: 0x8b9468, side: THREE.DoubleSide })));
  // houses: mapped outlines, flat tops; heights are mostly assumed
  const gp = [], gi = [], lawn = new Set(GREEN), hp = [], hc = [], hi = [], wall = new THREE.Color(0xd9cfbd), roof = [0xa86450, 0x9b5a48, 0xb0705a, 0x8f5a4c].map(c => new THREE.Color(c)), flat = new THREE.Color(0xb4aea6), c = new THREE.Color();
  for (let k = 0, q = 0; k < houses.length; q++) { const n = houses[k], y = houses[k + 1] / 10, top = y + houses[k + 2] / 10, R = []; k += 3; for (let i = 0; i < n; i++, k += 2) R.push(new THREE.Vector2(houses[k] / 4, houses[k + 1] / 4)); const area = THREE.ShapeUtils.area(R); if (area < 0) R.reverse(); const w = R.map(r => at(r.x / SX, r.y / SZ));
    w.forEach((a, i) => { const b = w[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, s = .74 + .26 * ((b[1] - a[1]) * .55 - (b[0] - a[0]) * .75) / l, m = hp.length / 3; hp.push(a[0], y - 3, a[1], b[0], y - 3, b[1], b[0], top, b[1], a[0], top, a[1]); c.copy(wall).multiplyScalar(s); for (let r = 0; r < 4; r++) hc.push(c.r, c.g, c.b); hi.push(m, m + 2, m + 1, m, m + 3, m + 2); });
    const m = hp.length / 3, rc = Math.abs(area) > 500 ? flat : roof[q % 4]; for (const a of w) { hp.push(a[0], top, a[1]); hc.push(rc.r, rc.g, rc.b); } for (const f of THREE.ShapeUtils.triangulateShape(R, [])) hi.push(m + f[0], m + f[1], m + f[2]);
    if (lawn.has(q)) { const g = gp.length / 3; for (const a of w) gp.push(a[0], top + .4, a[1]); for (const f of THREE.ShapeUtils.triangulateShape(R, [])) gi.push(g + f[0], g + f[1], g + f[2]); } }
  const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.Float32BufferAttribute(hp, 3)); hg.setAttribute('color', new THREE.Float32BufferAttribute(hc, 3)); hg.setIndex(hi); const town = new THREE.Mesh(hg, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })); town.name = 'houses'; group.add(town);
  works = new THREE.Group(); works.visible = false; group.add(works);
  const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(gp, 3)); rg.setIndex(gi); works.add(new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ color: 0x5fa03a, side: THREE.DoubleSide })));
  for (const b of BASINS) works.add(await basin(b));
  // water: the same grid, raised by the calculated depth
  const hex = COL.map(x => new THREE.Color(x[1]));
  wmat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2,
    uniforms: { ta: { value: blank }, tb: { value: blank }, ca: { value: new THREE.Vector3(1, 0, 0) }, cb: { value: new THREE.Vector3(1, 0, 0) }, mixf: { value: 0 }, flow: { value: blank }, clock: { value: 0 }, dim: wmat0.dim, C: { value: hex }, span: { value: new THREE.Vector2(SX, SZ) }, fogCol: wmat0.fogCol, fogDen: wmat0.fogDen },
    vertexShader: DEPTH + 'varying vec2 q;varying float dist;void main(){q=uv;vec4 m=modelViewMatrix*vec4(position+vec3(0.,depth(uv)+.12,0.),1.);dist=-m.z;gl_Position=projectionMatrix*m;}',
    fragmentShader: DEPTH + FOG + `uniform sampler2D flow;uniform float clock,dim;uniform vec3 C[5];uniform vec2 span;varying vec2 q;
float h2(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
void main(){float d=depth(q);if(d<.03)discard;vec3 c=C[0];c=mix(c,C[1],smoothstep(.09,.11,d));c=mix(c,C[2],smoothstep(.28,.32,d));c=mix(c,C[3],smoothstep(.48,.52,d));c=mix(c,C[4],smoothstep(.95,1.05,d));
vec2 v=texture2D(flow,q).rg*2.-1.;float s=length(v);vec2 p=q*span/7.;float a=fract(clock*.5),b=fract(a+.5);float n=mix(n2(p-v*a*3.),n2(p-v*b*3.+17.),abs(2.*a-1.));
c*=dim;c+=smoothstep(.62,.9,n)*min(1.,s*2.2)*.33*dim;gl_FragColor=vec4(haze(c),smoothstep(.03,.06,d)*.88);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
  water = new THREE.Mesh(geo, wmat); water.frustumCulled = false; water.renderOrder = 3; group.add(water);
  // falling rain around the viewer, only while it rains in the calculation
  const n = 1400, dp = new Float32Array(n * 6), de = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const a = [Math.random(), Math.random(), Math.random()]; dp.set([...a, ...a], i * 6); de[i * 2 + 1] = 1; } const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(dp, 3)); dg.setAttribute('end', new THREE.BufferAttribute(de, 1));
  drops = new THREE.LineSegments(dg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, uniforms: { clock: { value: 0 }, o: { value: 0 }, asp: { value: 1 }, col: { value: new THREE.Color(0x51708c) } }, vertexShader: 'attribute float end;uniform float clock,asp;varying float a;void main(){float k=.5+position.z;float y=1.1-2.3*fract(position.y+clock*1.7*k);gl_Position=vec4(position.x*2.3-1.15+(y-end*.05*k)*.06/asp,y-end*.05*k,0.,1.);a=(1.-end)*k;}', fragmentShader: 'uniform vec3 col;uniform float o;varying float a;void main(){gl_FragColor=vec4(col,a*o);\n#include <colorspace_fragment>\n}' })); drops.frustumCulled = false; drops.renderOrder = 9; group.add(drops);
  // the landscape is cut open where the patch lies
  const mid = at(.5, .5); cut = patch = [[0, 1], [1, 3], [3, 2], [2, 0]].map(([a, b]) => { const n = new THREE.Vector3(Q[b][1] - Q[a][1], 0, Q[a][0] - Q[b][0]).normalize(), p = new THREE.Vector3(Q[a][0], 0, Q[a][1]); if (n.x * (mid[0] - p.x) + n.z * (mid[1] - p.z) > 0) n.negate(); return new THREE.Plane().setFromNormalAndCoplanarPoint(n, p); });
  group.visible = false; scene.add(group); made = true;
}
// a basin: an earth dam with grass on it, and the water behind it, at the calculated level
async function basin(b) {
  const g = new THREE.Group(), [a, e] = b.dam.map(p => toWorld(...p)), C = b.corners.map(p => toWorld(...p)), bed = new Int16Array(await bytes(b.beds)), near = b.inside; // inside the patch, or in the landscape around it
  const P = [], B = [], U = [], I = []; for (let j = 0; j < b.nz; j++) for (let i = 0; i < b.nx; i++) { const p = j * b.nx + i, u = i / (b.nx - 1), v = j / (b.nz - 1), [x, z] = [0, 1].map(k => C[0][k] + (C[1][k] - C[0][k]) * u + (C[2][k] - C[0][k]) * v); P.push(x, near ? bed[p] / 20 : landAt(x, z), z); B.push(bed[p] / 20); if (i < b.nx - 1 && j < b.nz - 1) I.push(p, p + b.nx, p + 1, p + 1, p + b.nx, p + b.nx + 1); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('bed', new THREE.Float32BufferAttribute(B, 1)); geo.setIndex(I);
  const m = new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, uniforms: { level: { value: b.peak }, dim: wmat0.dim, fogCol: wmat0.fogCol, fogDen: wmat0.fogDen }, vertexShader: 'attribute float bed;uniform float level;varying float d,dist;void main(){d=level-bed;vec4 m=modelViewMatrix*vec4(position.x,max(level,position.y+.6),position.z,1.);dist=-m.z;gl_Position=projectionMatrix*m;}',
    fragmentShader: FOG + 'uniform float dim;varying float d;void main(){if(d<.05)discard;vec3 c=mix(vec3(.24,.55,.78),vec3(.08,.32,.6),smoothstep(0.,4.,d))*dim;gl_FragColor=vec4(haze(c),.93);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
  const lake = new THREE.Mesh(geo, m); lake.frustumCulled = false; lake.renderOrder = 4; g.add(lake);
  const l = Math.hypot(e[0] - a[0], e[1] - a[1]), n = [(e[1] - a[1]) / l, (a[0] - e[0]) / l], h = b.top - b.bed + 3, at = (p, o, y) => [p[0] + n[0] * o, y, p[1] + n[1] * o], ring = p => [at(p, -2 - h * 2.5, b.top - h), at(p, -2, b.top), at(p, 2, b.top), at(p, 2 + h * 2.5, b.top - h)], r = [ring(a), ring(e)], V = [], K = [], shade = [0x86a052, 0xb7c288, 0x74904a].map(c => new THREE.Color(c));
  for (let i = 0; i < 3; i++) { const q = [r[0][i], r[0][i + 1], r[1][i + 1], r[1][i]]; for (const k of [0, 1, 2, 0, 2, 3]) { V.push(...q[k]); K.push(shade[i].r, shade[i].g, shade[i].b); } }
  const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); dg.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.add(new THREE.Mesh(dg, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })));
  basins.push({ m, b, at: [(a[0] + e[0]) / 2, b.top, (a[1] + e[1]) / 2] }); return g;
}
const wmat0 = { dim: { value: 1 }, fogCol: { value: new THREE.Color() }, fogDen: { value: 0 } }; // shared by all water
// free: close to a dam its own trees use the same material, and glade() clears the others
const hole = on => [land.g, wide.g, ...land.solid.filter(o => o.isGroup)].forEach(g => g.traverse(m => { if (!m.isMesh && !m.isLine) return; const free = now && m.geometry.attributes.aP; for (const q of [m.material].flat()) if (!q.isShaderMaterial) { q.clippingPlanes = on && !free ? cut : null; q.clipIntersection = on; } }));

// ---- water frames. Only a few stay on the graphics card at a time, to suit phones
const name = () => mode === 'flood' ? 'f' : plan || step === 1 ? 'm' : 'c', ready = (n = name()) => made && !!sets.get(n)?.f;
function fetchSet(n) {
  if (sets.has(n)) return sets.get(n).done; const s = {}; sets.set(n, s); failed = false;
  s.done = Promise.all([tex(n + 'flow.webp'), tex(n + 'max.webp'), ...Array.from({ length: Math.ceil(TIMES.length / 3) }, (_, i) => tex(n + i + '.webp'))]).then(([flow, peak, ...f]) => { if (sets.get(n) !== s) { [flow, peak, ...f].forEach(x => x.dispose()); return; } Object.assign(s, { flow, peak, f }); if (open) { set(t); state(); } })
    .catch(e => { console.error(e); if (sets.get(n) === s) sets.delete(n); if (open) { failed = true; playing = false; queue = []; state(); } }); return s.done;
}
const fetchAll = () => { if (mode === 'flood') fetchSet('f'); else { fetchSet('c'); if (step) fetchSet('m'); } };
function drop() { for (const s of sets.values()) if (s.f) [s.flow, s.peak, ...s.f].forEach(x => x.dispose()); sets.clear(); used = []; }
function set(m) {
  t = Math.max(0, Math.min(END, m)); W.dirty = true; if (!made) return;
  const helped = mode === 'rain' && step > 0, both = helped && top; works.visible = helped && (step === 1 || (both ? blend > .5 : plan));
  const k = Math.max(0, TIMES.findIndex(m => m >= t) - 1), f = (t - TIMES[k]) / (TIMES[k + 1] - TIMES[k]);
  for (const { m, b } of basins) { const [p, q] = [b.levels[k], b.levels[k + 1]].map(v => Math.max(v, b.bed)); m.uniforms.level.value = step === 1 || top ? b.peak : p + (q - p) * f; }
  const now = sets.get(both ? 'c' : name()), then = sets.get('m'); water.visible = !!now?.f && (!both || !!then?.f); if (!water.visible) return;
  const u = wmat.uniforms, pick = (n, c, x, i) => { u[n].value = x; u[c].value.set(+(i === 0), +(i === 1), +(i === 2)); }; u.flow.value = (both && blend > .5 ? then : now).flow;
  if (both) { pick('ta', 'ca', now.peak, 0); pick('tb', 'cb', then.peak, 0); u.mixf.value = blend; } else if (top || step === 1) { pick('ta', 'ca', now.peak, 0); pick('tb', 'cb', now.peak, 0); u.mixf.value = 0; } else { pick('ta', 'ca', now.f[Math.floor(k / 3)], k % 3); pick('tb', 'cb', now.f[Math.floor((k + 1) / 3)], (k + 1) % 3); u.mixf.value = f; }
  for (const x of [u.ta.value, u.tb.value]) used = [x, ...used.filter(y => y !== x)]; while (used.length > 4) used.pop().dispose();
}
const river = () => { const k = t / STEP, i = Math.min(FLOW.length - 2, Math.floor(k)); return FLOW[i] + (FLOW[i + 1] - FLOW[i]) * (k - i); }; // of the flood, m³ a second
const rate = () => mode === 'rain' ? RAIN[Math.floor(t / STEP)] || 0 : 0, num = v => W.lang ? v.toFixed(1).replace('.', ',') : v.toFixed(1);
function clockText() { const s = $('rnow'); if (!s) return; const r = rate(); s.innerHTML = top ? L('peak') : `<b>${L('at')(Math.round(t))}</b><br>${mode === 'flood' ? L('flow')(Math.round(river() / 5) * 5) : r ? L('rain')(num(r)) : L('dry')}`; $('rt').value = t; $('rt').setAttribute('aria-valuetext', L('at')(Math.round(t))); }
function state() {
  if (!box) return; const ok = ready() && (step < 2 || mode === 'flood' || ready('m') && ready('c')), b = $('rplay'); for (const x of box.querySelectorAll('[data-p]')) { x.setAttribute('aria-pressed', !!+x.dataset.p === plan); x.disabled = !ok; } if (!b) return;
  b.textContent = failed ? L('retry') : playing ? L('pause') : L('play'); b.disabled = !ok && !failed; $('rmax')?.setAttribute('aria-pressed', top); if ($('rmax')) $('rmax').disabled = !ok; $('rt').disabled = !ok; if (ok) clockText(); else $('rnow').textContent = failed ? L('fail') : L('load');
}

// ---- where to look: the town and the gorge by their place in the patch, the basins and a green roof by theirs in the landscape
const VIEWS = { town: [.54, .424, [-.25, .75, .85], 2900], lower: [.55, .235, [-.1, .7, .9], 1700], inn: [.155, .895, [-.75, .8, .3], 700], roofs: [.72, .4, [-.2, .62, .85], 900] };
function look(i, ms = 1500) { const [u, v, d, r] = VIEWS[i], [x, z] = at(u, v), a = at(u, v + .1), n = Math.hypot(a[0] - x, a[1] - z), s = [(a[0] - x) / n, (a[1] - z) / n]; goto(x, height(u, v), z, [s[0] * d[2] - s[1] * d[0], d[1], s[1] * d[2] + s[0] * d[0]], r, ms); }
const ROOFS = BASINS.length; // the last name on the map
const show = (i, ms) => { if (i === ROOFS) return look('roofs', ms); const [p, q] = basins.map(b => b.at); if (q) goto(p[0] * .4 + q[0] * .6, q[1], p[2] * .4 + q[2] * .6, [.55, .62, .55], 1500, ms); }; // both dams in their valley

// ---- a dam close up, site.js. The finer ground takes the place of the landscape there
let dam = -1, phase = 0, card = false, now = null, grow = 0, fill = 0, wait = 0; // card: with its own text in the box, not only as a picture
async function visit(k, f, { ms = 1600, text = true, turn = true } = {}) {
  const m = await site.model(k); if (!open || !made) return; const same = now === m; if (now && !same) now.g.visible = false;
  dam = k; phase = f; card = text; now = m; m.g.visible = true; group.visible = false; if (!m.g.parent) scene.add(m.g); site.night(W.night ? .42 : 1);
  if (!same) { cut = m.planes; hole(true); glade(m.glade); light(...[m.at[0], m.at[2]], 420); grow = +(f > 0); fill = +(f > 1); wait = 0; if (ms && !still && f) { grow = fill = 0; wait = ms / 1000; } } if (still || !ms) { grow = +(f > 0); fill = +(f > 1); } m.pose(grow, fill); W.dirty = true;
  if (turn && !same) { const [x, z] = m.away, s = m.pool, q = [(m.at[0] * 2 + s[0]) / 3, m.at[1] - 3, (m.at[2] * 2 + s[1]) / 3]; goto(...q, [x * .7 - z * .45, .95, z * .7 + x * .45], 250, ms); }
  if (text) { try { history.replaceState(null, '', '#rain-dam-' + (k + 1)); } catch {} draw(); }
}
function leave() { if (!now) return; now.g.visible = false; now = null; dam = -1; card = false; glade([]); cut = patch; group.visible = open; hole(open); const [x, z] = at(.5, .5); light(x, z, 2000); W.dirty = true; }
function flowIn(dt) { // the dam grows first, then the water rises; backwards the other way round
  if (!now) return; if ((wait -= dt) > 0) return; const g = +(phase > 0), f = +(phase > 1); if (grow === g && fill === f) return; const to = (v, w, s) => v < w ? Math.min(w, v + dt / s) : Math.max(w, v - dt / s);
  if (f) { if (grow < 1) grow = to(grow, 1, 1.6); else fill = to(fill, 1, 5); } else if (fill > 0) fill = to(fill, 0, 1.5); else grow = to(grow, g, 1.6); now.pose(grow, fill); W.dirty = true;
}

// ---- the three steps. Played from the start they run as one short story that ends with the protected town
function go(n, story) {
  leave(); try { if (!story && how < 0 && location.hash.startsWith('#rain-dam')) history.replaceState(null, '', '#rain'); } catch {}
  queue = []; playing = false; step = n; plan = n === 2; top = n === 2; blend = 0; fetchAll(); draw(); set(n ? END : t);
  if (n === 1) { show(0, 1800); if (story) queue = [[4, () => visit(1, 2, { ms: 2200, text: false })], [13, () => { leave(); look('roofs', 2200); }], [5, () => go(2, true)]]; }
  else { look(n === 2 ? 'lower' : 'town', 1800); if (n === 2) queue = still ? [] : [[2.2, () => { fade = 1; }]]; if (n === 2 && still) { blend = 1; set(t); } }
}
// "How we know this", how.js: the same landscape, one picture for each step. how: its step, -1: the three steps are shown
let how = -1;
function tell(i, ms = 1800, quiet) {
  const was = how; how = i < 0 ? -1 : Math.min(i, tale.LAST); try { history.replaceState(null, '', '#rain' + (how < 0 ? '' : '-how' + (how ? '-' + (how + 1) : ''))); } catch {}
  if (made) { const e = tale.edge(); if (!e.parent) scene.add(e); e.visible = how === 0; const d = site.places(); if (!d.parent) scene.add(d); d.visible = tale.what(how) === 'places'; }
  leave();
  queue = []; playing = false; fade = 0;
  if (how < 0) { go(2); box.querySelector('[data-h]')?.focus({ preventScroll: true }); return; }
  const k = tale.what(how); step = k === 'measures' || k === 'places' ? 1 : k === 'count' ? 2 : 0; top = k === 'count' || k === 'sure'; plan = k === 'count'; blend = 0; fetchAll(); draw(); box.scrollTop = 0;
  set({ ground: 0, rain: 18, soak: 25, flow: 5 }[k] ?? END);
  if (k === 'ground') { const [x, z] = toWorld(11.004, 51.733); goto(x, 60, z, [-.1, .9, .4], 15000, ms); } else if (k === 'places') { const [x, z] = toWorld(11.0, 51.7515); goto(x, 60, z, [-.1, 1, .4], 7000, ms); } else if (k === 'measures') visit(0, 2, { ms, text: false }); else look(top || k === 'flow' ? 'lower' : 'town', ms);
  if (k === 'flow') playing = !still; if (k === 'flow' && still) set(60); if (k === 'count') { if (still) { blend = 1; set(t); } else queue = [[2.5, () => { fade = 1; }]]; }
  state(); if (!quiet) (box.querySelector(`.hnav [data-go=${how >= was ? 'next' : 'back'}]:not(:disabled)`) || box.querySelector('.hnav button:not(:disabled)')).focus({ preventScroll: true });
}
let fade = 0; // direction in which the highest level changes: 1 towards the measures, -1 back
function draw() {
  if (!box) { box = document.createElement('section'); box.id = 'rainbox'; box.tabIndex = -1; $('stage').append(box); folding(['rainbox'], size); const css = document.createElement('style'); css.textContent = CSS + tale.CSS + site.CSS; document.head.append(css);
    for (let i = 0; i <= ROOFS; i++) { const e = document.createElement('div'); e.className = 'rtag'; $('stage').append(e); tags.push(e); }
    box.onclick = e => { const b = e.target.closest('button'); if (!b || b.className === 'folder') return; queue = [];
      if (b.dataset.h) tell(+b.dataset.h); else if (b.dataset.d) { const d = +b.dataset.d; if (d < 0) go(1); else visit(d, Math.max(1, now ? phase : 2)); box.scrollTop = 0; } else if (b.dataset.f) { const f = +b.dataset.f; visit(dam, f).then(() => box.querySelector(`[data-f="${f}"]`)?.focus({ preventScroll: true })); } else if (b.dataset.w !== undefined) tell(tale.PLACES); else if (b.dataset.n) { if (+b.dataset.n === 0) t = 0; go(+b.dataset.n); if (+b.dataset.n === 0 && b.id === 'ragain') { playing = true; state(); } } else if (b.dataset.v) look(b.dataset.v); else if (b.dataset.s) show(+b.dataset.s);
      else if (b.dataset.p) { plan = !!+b.dataset.p; playing = false; if (top) { if (still) blend = +plan; else fade = plan ? 1 : -1; } set(t); state(); }
      else if (b.id === 'rplay') { if (failed) { fetchAll(); state(); return; } playing = !playing; if (playing) { if (t >= END || top) t = 0; top = false; } set(t); state(); }
      else if (b.id === 'rmax') { top = !top; playing = false; blend = +plan; set(t); state(); } };
    box.oninput = e => { if (e.target.id === 'rt') { queue = []; playing = false; top = false; set(+e.target.value); state(); } }; }
  const l = W.lang, helpOpen = box.querySelector('.rhelp')?.open, flood = mode === 'flood', bars = flood ? FLOW : RAIN, big = Math.max(...bars), links = p => p.replace(/\$(\w+)"/g, (_, k) => `${SRC[k][1]}" target="_blank" rel="noopener"`);
  const time = `<div class="rtime"><div class="rbars" aria-hidden="true">${Array.from({ length: END / STEP }, (_, i) => `<i style="height:${Math.round((bars[i] || 0) / big * 100)}%"></i>`).join('')}</div><input id="rt" type="range" min="0" max="${END}" step="1" aria-label="${L('time')}"></div><div class="rrow"><button id="rplay"></button>${step ? '' : `<button id="rmax" class="ralt">${L('max')}</button>`}<p id="rnow"></p></div>`;
  const key = `<div class="rkey" role="img" aria-label="${L('depth')}: ${BAND[l].join(', ')}">${COL.map((x, i) => `<span><i style="background:${x[1]}"></i>${BAND[l][i]}</span>`).join('')}</div>`;
  const looks = q => `<div class="rrow rlook"><span>${L('look')}</span>${q.map(([k, v, n]) => `<button class="ralt" data-${k}="${v}">${n}</button>`).join('')}</div>`, how1 = `<button class="ralt rhow" data-h="0">${tale.link()}</button>`, next = `<button id="rnext" data-n="${step + 1}">${L('next')(L('steps')[step + 1])}</button>`;
  const steps = `<div class="rsteps" role="group" aria-label="${L('stepsA')}">${L('steps').map((n, i) => `<button data-n="${i}" aria-pressed="${i === step}"><small>${i + 1}</small>${n}</button>`).join('')}</div>`, bar = (k, c, of = 'today') => `<div class="rbar"><span>${L(c === 'a' ? 'now' : 'then')}</span><i class="${c}" style="width:${Math.max(2, ROADS[k] / ROADS[of] * 36)}%"></i><b>${KM[k][l]} km</b></div>`;
  box.dataset.step = flood ? 'f' : step; box.classList.toggle('tale', how >= 0); if (how >= 0) { box.innerHTML = tale.html(how); tags.forEach((e, i) => { e.textContent = L('tags')[i]; }); size(); return; }
  if (card) { box.innerHTML = site.html(dam, phase); size(); return; }
  box.innerHTML = `<h2>${T.h[mode][l]}</h2><p class="rwarn">${L('warn')}</p>` + (flood ? time + key + `<p class="rtext">${FLOODTEXT[l]}</p><p class="rtext">${FLOODEND[l]}</p>` + looks([['v', 'inn', 'Königsruhe'], ['v', 'town', ['The town', 'Die Stadt'][l]]])
    : steps + [() => time + key + `<p class="rtext">${RAINTEXT[l]}</p>` + next + how1,
      () => `<ul class="rlist">${HELPS.map(h => `<li><b>${h.n[l]}</b><p>${h.t[l]}</p>${h.look.length ? `<div class="rrow">${h.look.map(i => `<button class="ralt" data-${i === ROOFS ? 's' : 'd'}="${i}">${i === ROOFS ? L('see') : site.NAMES[i][l]}</button>`).join('')}</div>` : ''}</li>`).join('')}</ul>` + next + how1,
      () => `<div class="rrow rboth" role="group" aria-label="${L('both')}"><button class="ralt" data-p="0">${L('now')}</button><button class="ralt" data-p="1">${L('then')}</button></div><div class="rbarbox"><p>${L('streets')}</p>${bar('today', 'a')}${bar('measures', 'b')}<p>${L('deep')}</p>${bar('todayDeep', 'a', 'todayDeep')}${bar('measuresDeep', 'b', 'todayDeep')}</div><p class="rtext">${ENDTEXT[l]}</p>` + time + key + `<details class="rhelp"${helpOpen ? ' open' : ''}><summary>${MORE.h[l]}</summary>${MORE.p.map(p => `<p>${links(p[l])}</p>`).join('')}</details>${how1}<button id="ragain" class="ralt" data-n="0">${L('again')}</button>`][step]());
  tags.forEach((e, i) => { e.textContent = L('tags')[i]; }); state(); size();
}
const CSS = `.rain :is(#home,#pins,#panel,#labels,#eras,#key,#cert,#lab,#harz,#tWorks,#tTour,#tProd,#tPhoto){display:none!important}:root:not(.rain) #rainbox{display:none}
#rainbox{position:absolute;left:16px;top:16px;width:340px;max-height:calc(100% - 32px);overflow:auto;background:var(--card);color:var(--ink);border-radius:12px;padding:16px 18px;font-size:15px;line-height:1.4}
#rainbox h2{font:600 30px/1.05 "Barlow Condensed",Barlow,sans-serif;margin:0 0 6px}#rainbox p{margin:0 0 10px}#rainbox .rwarn{font-size:14px;font-weight:600;border-left:4px solid var(--brand);padding-left:10px}
.rsteps{display:grid;grid-template-columns:repeat(3,auto);gap:4px;margin-bottom:12px}#rainbox .rsteps button{display:flex;gap:6px;align-items:center;justify-content:center;padding:6px 8px;font-size:16px}.rsteps small{font-size:14px;font-weight:600}
.rlist{list-style:none;margin:0;padding:0}.rlist li{border-top:1px solid var(--line);padding:8px 0 2px}.rlist b{font-size:16px}#rainbox .rlist p{margin:2px 0 8px}.rlist .rrow button{padding:0 12px}#rnext,#ragain,.rhow{width:100%;margin-top:6px}
.rboth button{flex:1}.rbarbox{margin-bottom:12px}#rainbox .rbarbox p{margin:0 0 6px;font-weight:600}.rbar{display:flex;align-items:center;gap:8px;margin:4px 0}.rbar span{flex:0 0 112px;font-size:14px;line-height:1.15}.rbar b{white-space:nowrap}.rbar i{height:18px;border-radius:3px;background:#2473cf}.rbar i.b{background:#5fa03a}
.rtag{position:absolute;left:0;top:0;padding:4px 10px;border-radius:8px;background:var(--brand);color:var(--on-brand);text-shadow:var(--edge);font-weight:700;font-size:16px;white-space:nowrap;pointer-events:none;border:2px solid var(--strong);visibility:hidden}
#rainbox :is(.rsteps button,.ralt){background:var(--card);color:var(--ink);text-shadow:none;box-shadow:inset 0 0 0 1px var(--line)}#rainbox .ralt{font-weight:600;font-size:16px}#rainbox :is(.rsteps button,.ralt)[aria-pressed=true]{background:var(--brand);color:var(--on-brand);font-weight:700;text-shadow:var(--edge);box-shadow:none}
.rbars{display:flex;align-items:flex-end;height:34px;gap:1px;margin:0 8px}.rbars i{all:unset;flex:1;background:#3d86d8;border-radius:1px 1px 0 0}#rt{width:100%;height:32px;margin:0;accent-color:var(--brand);cursor:pointer}#rainbox #rnow{flex:1 1 100%;min-height:42px;margin:0}
.rhelp{border-top:1px solid var(--line);margin-top:12px;padding-top:4px}.rhelp summary{cursor:pointer;font-weight:600;min-height:40px;display:flex;align-items:center;text-decoration:underline;text-decoration-color:var(--mark);text-decoration-thickness:2px;text-underline-offset:3px}.rhelp a{color:inherit;text-decoration-color:var(--mark)}
.rrow{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:12px}#rplay{min-width:112px}.rkey{display:flex;flex-wrap:wrap;gap:4px 12px;margin-bottom:12px;font-size:13px}.rkey span{display:flex;gap:5px;align-items:center}.rkey i{width:14px;height:14px;border-radius:3px;border:1px solid #0005}.rlook{margin:0}.rlook span{font-size:14px;color:var(--soft)}.rlook button{padding:0 10px}
/* Phones: the same conditions as in phone.css. Folded, the warning, the time and the depths stay */
@media (max-width:760px),(max-height:500px) and (orientation:landscape){
#rainbox{padding:10px 14px}#rainbox h2{font-size:23px;margin-bottom:4px}#rainbox p{margin-bottom:8px}#rainbox .rwarn{font-size:13px;line-height:1.3}.rbars{height:22px}#rainbox #rnow{flex:1 1 120px;font-size:14px;line-height:1.3;min-height:36px}.rrow{margin-bottom:8px}#rainbox .rrow button{min-height:40px;padding:0 10px;font-size:16px}#rplay{min-width:0}.rkey{gap:2px 8px;font-size:12px;margin-bottom:8px}.rkey span{gap:3px}.rkey i{width:11px;height:11px}.rsteps{margin-bottom:8px}.rtag{font-size:14px;padding:2px 8px}
#rainbox .folder{display:grid;place-items:center;float:right;width:44px;height:40px;min-height:0;margin:-8px -12px -14px 4px;padding:0;background:none;color:var(--ink);text-shadow:none}.fold #rainbox>:is(h2,.rtext,.rlook,.rhelp,.rlist,#ragain,.rhow,.rbarbox){display:none}.fold #rainbox .rkey{margin:0}}
@media (max-width:760px) and (orientation:portrait),(max-width:760px) and (min-height:501px){#rainbox{left:8px;right:8px;top:auto;bottom:8px;width:auto;max-height:50%}}
@media (max-height:500px) and (orientation:landscape){#rainbox .rsteps button{font-size:14px;padding:4px;gap:4px}#rainbox{left:8px;top:8px;width:min(310px,42%);max-height:calc(100% - 16px)}}`;

const V3 = new THREE.Vector3(), roofAt = () => { const [u, v] = VIEWS.roofs, [x, z] = at(u, v); return [x, height(u, v) + 18, z]; };
export default {
  live: true,
  show(h, ms) {
    const m = h === 'flood-1925' ? 'flood' : 'rain'; if (m !== mode || !open) { if (m !== mode) drop(); mode = m; step = 0; plan = top = playing = false; blend = fade = 0; queue = []; how = -1; t = m === 'flood' ? 60 : CALM; } open = true;
    leave(); const close = /^rain-dam-([12])$/.exec(h), told = /^rain-how(?:-(\d))?$/.exec(h), n = told ? (+told[1] || 1) - 1 : -1; if (!told && how >= 0) { step = 0; top = plan = false; blend = fade = 0; queue = []; t = CALM; } how = n;
    const spot = m === 'flood' ? 'inn' : 'town', first = !made; root.classList.add('rain'); outside(); land.year(2026, true, true); draw();
    (building ||= build()).then(() => { if (!open) return; group.visible = true; hole(true); this.theme(W.night); look(mode === 'flood' ? 'inn' : 'town', first ? 0 : ms); fetchAll(); set(t); state(); if (told) tell(n, first ? 0 : ms, true); else { tale.edge().visible = site.places().visible = false; if (close) { step = 1; set(END); visit(close[1] - 1, 1, { ms: first ? 0 : ms }); } } }).catch(e => { console.error(e); failed = true; state(); });
    const [x, z] = at(.5, .5); light(x, z, 2000); look(spot, ms);
  },
  hide() { open = false; leave(); playing = false; queue = []; root.classList.remove('rain'); if (made) tale.edge().visible = site.places().visible = false; tags.forEach(e => { e.style.visibility = 'hidden'; }); if (made) { group.visible = false; hole(false); } drop(); },
  text: draw,
  theme(night) {
    if (!made) return; const d = night ? .42 : 1; mat.color.setScalar(d); mat.toneMapped = false;
    group.traverse(m => { const q = m.material; if (!q || q === mat) return; q.toneMapped = false; if (q.isMeshBasicMaterial) q.color.set(m.userData.colour ??= q.color.getHex()).multiplyScalar(d); });
    wmat0.dim.value = night ? .72 : 1; wmat0.fogCol.value.copy(W.fog.color); wmat0.fogDen.value = W.fog.density; site.night(d); drops.material.uniforms.col.value.set(night ? 0xb9cde6 : 0x51708c);
  },
  frame(clock, dt) {
    follow(0); if (!made) return; if (++seen % 90 === 0) hole(true); // also what has been loaded meanwhile
    wmat.uniforms.clock.value = drops.material.uniforms.clock.value = clock; drops.material.uniforms.asp.value = cam.aspect;
    if (playing && ready()) { set(t + dt * (mode === 'flood' ? 8 : 12)); if (t >= END) { playing = false; if (how >= 0) set(END); else if (mode === 'rain') { top = true; if (step) blend = +plan; else queue = [[2.5, () => go(1, true)]]; set(t); } state(); } if (++tick % 4 === 0) clockText(); }
    flowIn(dt); if (fade && top) { blend = Math.max(0, Math.min(1, blend + fade * dt / 2.5)); if (blend === 0 || blend === 1) fade = 0; set(t); }
    if (queue.length && (step !== 2 || ready('m') && ready('c')) && (queue[0][0] -= dt) <= 0) queue.shift()[1]();
    drops.material.uniforms.o.value = top || step === 1 || !ready() ? 0 : Math.min(.75, rate() ? .18 + rate() * .035 : 0);
  },
  place() { // names of the measures
    if (!made) return; const w = $('stage').clientWidth, h = $('stage').clientHeight; const near = now?.marks(phase), dots = how >= 0 && tale.what(how) === 'places'; tags.forEach((e, i) => { const n = near?.[i], p = n ? n[0] : i < ROOFS ? basins[i].at : roofAt(), s = n ? n[1] : L('tags')[i]; if (e.textContent !== s) e.textContent = s; V3.set(p[0], p[1] + (near ? 0 : 12), p[2]).project(cam); const on = (near ? !!n : step === 1 && !(dots && i === ROOFS)) && Math.abs(V3.x) < .95 && Math.abs(V3.y) < .9 && V3.z < 1; e.style.visibility = on ? 'visible' : 'hidden'; if (on) e.style.transform = `translate(${(V3.x + 1) / 2 * w}px,${(1 - V3.y) / 2 * h}px) translate(-50%,-130%)`; });
  },
  size(w, h) { if (!box) return; const p = box.getBoundingClientRect(), s = $('stage').getBoundingClientRect(); if (side()) cam.setViewOffset(w, h, folded() ? 0 : -(p.right - s.left) / 2, 0, w, h); else cam.setViewOffset(w, h, 0, (s.bottom - p.top) / 2, w, h); },
  about: () => { const l = W.lang, flood = mode === 'flood', p = flood ? [ABOUT.p[0], ...ABOUTFLOOD, ABOUT.p[1]] : ABOUT.p; return `<h2>${ABOUT.h[l]}</h2>${p.map(p => `<p>${p[l].replace(/\$(\w+)"/g, (_, k) => `${SRC[k][1]}" target="_blank" rel="noopener"`)}</p>`).join('')}<ul>${(flood ? ['mapterhorn', 'osm', 'cover', 'jungfern', 'bodetal'] : ['bkg', 'mapterhorn', 'osm', 'kostra', 'cover', 'roof', 'tr55', 'iksk', 'uba', 'bmu', 'saw22', 'vs22']).map(k => `<li><a href="${SRC[k][1]}" target="_blank" rel="noopener">${esc(SRC[k][0])}</a></li>`).join('')}</ul>`; },
  test: { set, visit, leave, get dam() { return { dam, phase, grow, fill }; }, tell, go, look, show, ready, get ok() { return ready() || !!now; }, blend(v) { blend = v; top = true; plan = v > .5; fade = 0; queue = []; set(t); state(); }, play() { playing = true; t = 0; top = false; state(); }, get at() { return { step, t, top, blend, playing, q: queue.length }; } } // for the browser check
};
if (still) setInterval(() => { if (open && playing && ready()) { set(t + STEP); if (t >= END) { playing = false; if (mode === 'rain' && !step && how < 0) go(1); } state(); } }, 500); // reduced motion: step from picture to picture
