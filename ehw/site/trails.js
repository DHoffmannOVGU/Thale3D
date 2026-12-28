// The marked hiking trails around Thale: a map of all of them, and for each one length, climb, walking time, height profile, places and a walk along it.
// Courses, heights and signs come from trails-data.js (ehw/tools/trail-bake). A trail gets its own text by an entry in STORY; every sentence needs a source in src.
import * as THREE from './vendor/three.js';
import { SRC } from './data.js';
import { links, items, notes } from './notes.js';
import { ground } from './terrain.js';
import { relief } from './relief.js';
import { FOCUS } from './focus.js';
import { TRAILS as MARKED, NET, STATE } from './trails-data.js';
import { OWN } from './trails-own.js';
import { course, ribbon } from './trails-line.js';
import { paintbox, lanes } from './trails-lanes.js';
import { $, stage, scene, cam, ctl, land, wide, light, W, follow, outside, ren, root, size, still } from './world.js';
import { today } from './thale.js';
import { folding, folded, side, small } from './phone.js';

const TRAILS = [...OWN, ...MARKED]; // OWN: walks without a marked route of their own
Object.assign(SRC, {
  bclose: ['Bodetal Tourismus: notice of the winter closure', 'https://www.bodetal.de/'],
  hmeld: ['harz-wanderkarten.de: current closures in the Harz', 'https://www.harz-wanderkarten.de/harz-meldungen.php'],
  hwinter: ['Harzinfo: winter diversion of the Hexen-Stieg', 'https://www.harzinfo.de/erlebnisse/tour/harzer-hexen-stieg-winterumleitung-bodetal-4'],
  hhexe: ['Harzinfo: Harzer-Hexen-Stieg, whole trail', 'https://en.harzinfo.de/tour/harzer-hexen-stieg-full-route'],
  hteufel: ['Harzinfo: Harz Teufelsmauerstieg', 'https://www.harzinfo.de/en/tour/harz-teufelsmauerstieg-1'],
  hkloster: ['Harzinfo: Klosterwanderweg, stage 5', 'https://www.harzinfo.de/en/tour/harz-monastery-hiking-trail-5th-stage-blankenburg-to-thale'],
  schurre: ['Michael Müller Verlag: the Schurre is open again', 'https://www.michael-mueller-verlag.de/de/reisenews/4d45619b-3b53-4cc6-815d-3071cf79c8c4/'],
  tr1: ['Bodetal Tourismus: R1', 'https://pages.et4.de/de/bodetal/wlan/detail/Tour/t_100253821/r1-friedrichsbrunner-rundwanderweg'],
  tr2: ['Bodetal Tourismus: R2', 'https://pages.et4.de/de/bodetal/wlan/detail/Tour/t_100253846/r2-berg-und-talerweg'],
  tr4: ['Bodetal Tourismus: R4', 'https://pages.destination.one/de/bodetal/wlan/detail/Tour/t_100253852/r4-historischer-grenzweg'],
  dav: ['German Alpine Club: walking time calculator', 'https://www.alpenverein.de/Gehzeitrechner/']
});

// t = text, tag = its name on the map while no trail is chosen, closed = part of it is shut in winter, go = [another trail, label of the button], or several of them
const DETOUR = ['32c', ['Winter diversion', 'Winterumleitung']];
const STORY = {
  bodetor: { tag: 1, src: ['osm'], place: ['bodetor', ['See the Bodetor', 'Bodetor ansehen']], t: ['From the lifts’ valley station along the quiet road by the Bode to the youth hostel and the Kleiner Waldkater. Behind it the Brunhildenweg climbs the slope in hairpin bends, and a short path branches off to the lookout between the two rock towers. The way back is the same. The path is narrow and steep in places.', 'Von der Talstation der Seilbahnen auf der ruhigen Straße an der Bode zur Jugendherberge und zum Kleinen Waldkater. Dahinter steigt der Brunhildenweg in Kehren den Hang hinauf, und ein kurzer Pfad zweigt zum Aussichtsplatz zwischen den beiden Felstürmen ab. Zurück geht es auf demselben Weg. Der Pfad ist schmal und stellenweise steil.'] },
  westufer: { src: ['osm'], go: [['bodetal', ['On to Treseburg', 'Weiter nach Treseburg']], ['praesidentenweg', ['Up to the Roßtrappe', 'Hinauf zur Roßtrappe']]], t: ['The Goetheweg leads from the square by the lifts to the Bode, and a footpath follows the west bank into the mouth of the gorge. At the Katersteg you cross to the youth hostel and the Kleiner Waldkater. With the road on the other bank it makes a short round walk. Stay on the west bank at the Katersteg, and the gorge trail takes you on to the Bodekessel and as far as Treseburg.', 'Vom Platz an den Seilbahnen führt der Goetheweg zur Bode, und ein Fußweg folgt dem Westufer bis zum Eingang der Schlucht. Über den Katersteg geht es hinüber zur Jugendherberge und zum Kleinen Waldkater. Mit der Straße am anderen Ufer wird daraus eine kurze Runde. Wer am Katersteg auf dem Westufer bleibt, kommt auf dem Bodetalweg weiter zum Bodekessel und bis nach Treseburg.'] },
  praesidentenweg: { src: ['osm'], go: ['westufer', ['The west bank path', 'Der Weg am Westufer']], t: ['Over the Katersteg and a short way back along the west bank, then up through the woods. The Präsidentenweg makes a wide bend to the north, climbs in hairpin bends with a few flights of steps, passes near the viewpoint Bülowhöhe and reaches the hotel on the Roßtrappe. From there a footpath runs along the edge to the crag.', 'Über den Katersteg und ein kurzes Stück am Westufer zurück, dann durch den Wald hinauf. Der Präsidentenweg holt weit nach Norden aus, steigt in Kehren mit einigen Treppen, führt nahe am Aussichtspunkt Bülowhöhe vorbei und erreicht das Berghotel Roßtrappe. Von dort läuft ein Fußweg an der Kante entlang zum Felsen.'] },
  bodetal: { tag: 1, closed: 1, go: DETOUR, src: ['hhexe', 'bclose', 'osm'], t: ['Through the gorge itself, along the Bode between the crags of the Hexentanzplatz and the Roßtrappe. It is the last stretch of the Harzer-Hexen-Stieg, walked upstream.', 'Durch die Schlucht selbst, an der Bode entlang zwischen den Felsen von Hexentanzplatz und Roßtrappe. Es ist das letzte Stück des Harzer-Hexen-Stiegs, flussaufwärts gegangen.'] },
  hexenstieg: { tag: 1, closed: 1, go: DETOUR, src: ['hhexe', 'hwinter'], t: ['The best-known long trail of the Harz runs about 97 km from Osterode to Thale. Its last part follows the Bode past Altenbrak and Treseburg and through the gorge. A branch runs further south, by way of Hasselfelde.', 'Der bekannteste Weitwanderweg des Harzes führt rund 97 km von Osterode bis Thale. Sein letztes Stück folgt der Bode über Altenbrak und Treseburg durch die Schlucht. Ein Zweig verläuft weiter südlich über Hasselfelde.'] },
  het: { closed: 1, go: DETOUR, src: ['osm'], t: ['It comes from Hörschel in Thuringia by way of the Eichsfeld and Schierke, and ends in Thale. Near Thale it shares its path with the Hexen-Stieg.', 'Er kommt aus Hörschel in Thüringen über das Eichsfeld und Schierke und endet in Thale. Bei Thale teilt er sich den Weg mit dem Hexen-Stieg.'] },
  teufelsmauerstieg: { tag: 1, src: ['hteufel'], t: ['From Blankenburg to Ballenstedt along the ridge of sandstone rocks at the edge of the Harz, about 25 km in all. It passes the Hamburger Wappen near Timmenrode, the Papensteine near Warnstedt, and the Mittelsteine and Königstein near Weddersleben.', 'Von Blankenburg nach Ballenstedt, immer an den Sandsteinfelsen am Harzrand entlang, insgesamt rund 25 km. Er führt vorbei am Hamburger Wappen bei Timmenrode, an den Papensteinen bei Warnstedt und an Mittelsteinen und Königstein bei Weddersleben.'] },
  klosterwanderweg: { src: ['hkloster', 'osm'], t: ['It links the abbeys along the northern edge of the Harz, from Goslar to Quedlinburg. In Thale it leads to Wendhusen Abbey, which goes back to the 9th century.', 'Er verbindet die Klöster am Nordrand des Harzes, von Goslar bis Quedlinburg. In Thale führt er zum Kloster Wendhusen, dessen Anfänge im 9. Jahrhundert liegen.'] },
  e11: { src: ['osm'], t: ['It crosses Europe from the Dutch coast at Scheveningen to the border of Poland and Lithuania. Here it climbs to the Roßtrappe, drops to the Bode and goes up again to the Hexentanzplatz.', 'Er quert Europa von Scheveningen an der niederländischen Küste bis zur Grenze zwischen Polen und Litauen. Hier steigt er zur Roßtrappe auf, fällt zur Bode ab und führt wieder hinauf zum Hexentanzplatz.'] },
  brunhildenstieg: { tag: 1, src: ['osm', 'schurre'], t: ['From the Hexentanzplatz past the viewpoint La Viershöhe down to the Bode, over the Hexenbrücke, and up the Schurre to the Roßtrappe. The Schurre is a steep slope of broken rock with 18 hairpin bends. A rockfall closed it for about eleven years; it has been open again since summer 2021.', 'Vom Hexentanzplatz über die La Viershöhe hinunter zur Bode, über die Hexenbrücke und die Schurre hinauf zur Roßtrappe. Die Schurre ist ein steiler Hang aus Felsschutt mit 18 Kehren. Ein Felssturz sperrte sie rund elf Jahre lang, seit Sommer 2021 ist sie wieder offen.'] },
  '46g': { src: ['osm', 'schurre'], t: ['Across the gorge from one crag to the other: down to the Bode, over the Hexenbrücke and up the 18 hairpin bends of the Schurre.', 'Quer durch die Schlucht von einem Felsen zum anderen: hinunter zur Bode, über die Hexenbrücke und die 18 Kehren der Schurre hinauf.'] },
  '32c': { src: ['hwinter', 'bclose'], t: ['Over the heights south of the gorge, past the Weißer Hirsch viewpoint high above Treseburg. In winter, when the gorge is closed, the diversion of the Hexen-Stieg uses this trail in the other direction and goes on from the Hexentanzplatz down to Thale.', 'Über die Höhen südlich der Schlucht, vorbei am Weißen Hirsch hoch über Treseburg. Im Winter, wenn die Schlucht gesperrt ist, nutzt die Umleitung des Hexen-Stiegs diesen Weg in Gegenrichtung und führt vom Hexentanzplatz weiter hinunter nach Thale.'] },
  r1: { tag: 1, src: ['tr1'], t: ['Around Friedrichsbrunn, past the Friedrichsbrunnen with a relief of Frederick the Great, the Ramberg and the Gondelteich, a pond with benches and a shelter.', 'Rund um Friedrichsbrunn, vorbei am Friedrichsbrunnen mit einem Relief Friedrichs des Großen, am Ramberg und am Gondelteich mit Bänken und Schutzhütte.'] },
  r2: { src: ['tr2'], t: ['Views of the Brocken, a charcoal burner’s hut at the Friedrichsbrunner Blick, and the Adlereiche, a protected oak thought to be 500 to 600 years old. A boundary stone of 1844 marks the old border between Prussia and Brunswick.', 'Mit Blick zum Brocken, einer Köhlerhütte am Friedrichsbrunner Blick und der Adlereiche, einer geschützten Eiche, die auf 500 bis 600 Jahre geschätzt wird. Ein Grenzstein von 1844 zeigt die alte Grenze zwischen Preußen und Braunschweig.'] },
  r4: { src: ['tr4'], t: ['Along old borders: granite stones of 1603 bear the coats of arms of Anhalt and Brunswick, and later ones a P for Prussia and an A for Anhalt. A sandstone waymarker is dated 1754.', 'An alten Grenzen entlang: Granitsteine von 1603 tragen die Wappen von Anhalt und Braunschweig, spätere ein P für Preußen und ein A für Anhalt. Ein Wegstein aus Sandstein trägt die Jahreszahl 1754.'] },
  koehlerhuetten: { src: ['osm'], t: ['The map notes that this trail is signed only in parts, so its course is not certain everywhere.', 'In der Karte steht, dass dieser Weg nur stückweise ausgeschildert ist. Sein Verlauf ist also nicht überall sicher.'] },
  kaiserweg: { src: ['osm'], t: ['One stretch of a network of trails that links places of the medieval German rulers in the Harz. It has several branches near Thale; the figures are for the longest one.', 'Ein Stück aus einem Wegenetz, das Orte der mittelalterlichen Könige und Kaiser im Harz verbindet. Bei Thale hat es mehrere Zweige; die Zahlen gelten für den längsten.'] }
};
// Which trails to show, one at a time: name, what stands beside their number, test. The page opens with the first.
const AREAS = {
  home: [['Around Thale', 'Rund um Thale'], ['trails around Thale', 'Wege rund um Thale'], t => t.home],
  out: [['Villages', 'Ortsteile'], ['trails around the villages', 'Wege rund um die Ortsteile'], t => !t.home && t.g !== 'l'],
  loop: [['Round trails', 'Rundwege'], ['round trails', 'Rundwege'], t => t.g === 'r'],
  long: [['Long distance', 'Weitwanderwege'], ['long-distance trails', 'Weitwanderwege'], t => t.g === 'l'],
  all: [['All', 'Alle'], ['trails in and near the town', 'Wege in der Stadt und nahebei'], () => true]
};
const LENGTHS = { any: [['Any', 'Alle'], 0, 1e9], short: [['up to 4 km', 'bis 4 km'], 0, 4000], mid: [['4 to 7 km', '4 bis 7 km'], 4000, 7000], far: [['over 7 km', 'über 7 km'], 7000, 1e9] };
const T = {
  h: ['Hiking trails', 'Wanderwege'], which: ['Trails', 'Wege'], long: ['Length', 'Länge'], none: ['No trail of this length here. Try another length or “All”.', 'Hier gibt es keinen Weg dieser Länge. Versuchen Sie eine andere Länge oder „Alle“.'],
  p: ['Through the gorge, up to the crags, along the Teufelsmauer and from village to village. Choose a trail here or tap its line on the map.', 'Durch die Schlucht, hinauf zu den Felsen, an der Teufelsmauer entlang und von Dorf zu Dorf. Wählen Sie einen Weg hier oder tippen Sie auf seine Linie in der Karte.'],
  here: ['here', 'hier'], all: ['All trails', 'Alle Wege'], fly: ['Walk along', 'Mitwandern'], stop: ['Stop', 'Anhalten'], turn: ['Other way', 'Gegenrichtung'], sign: ['Sign on the way', 'Zeichen am Weg'], up: ['up', 'hinauf'], down: ['down', 'hinab'], about: ['about', 'etwa'], loop: ['Round trail', 'Rundweg'], branch: ['plus branches', 'dazu Zweige'],
  prof: ['Heights along the way', 'Höhen entlang des Wegs'], way: ['Along the way', 'Unterwegs'], cut: ['Drawn is the part in and near the town of Thale; the trail goes on beyond it. The figures are for the part drawn.', 'Gezeichnet ist das Stück in und nahe der Stadt Thale, der Weg führt weiter. Die Zahlen gelten für das gezeichnete Stück.'],
  shut: ['Closed now, in winter', 'Jetzt gesperrt, im Winter'], shutT: ['Between the Teufelsbrücke and Treseburg the gorge is closed (red dashes). It usually opens again at the beginning of April.', 'Zwischen Teufelsbrücke und Treseburg ist die Schlucht gesperrt (rote Striche). In der Regel öffnet sie wieder Anfang April.'],
  open: ['Closed every winter', 'Jeden Winter gesperrt'], openT: ['From about November to the end of March the gorge is closed between the Teufelsbrücke and Treseburg.', 'Etwa von November bis Ende März ist die Schlucht zwischen Teufelsbrücke und Treseburg gesperrt.'],
  check: ['Before you go, check for closures', 'Vor dem Start Sperrungen prüfen'],
  note: [`The town has ${NET} km of marked paths in all. Courses and signs come from OpenStreetMap, heights from the state’s laser scan. Climb and walking time are calculated: 4 km an hour, 300 m up or 500 m down an hour, without breaks. This map does not replace the signs on site.`, `Insgesamt hat die Stadt ${NET} km markierte Wege. Verläufe und Zeichen stammen aus OpenStreetMap, Höhen aus dem Laserscan des Landes. Anstieg und Gehzeit sind berechnet: 4 km pro Stunde, 300 m hinauf oder 500 m hinab pro Stunde, ohne Pausen. Diese Karte ersetzt nicht die Schilder vor Ort.`],
  state: ['State of the map', 'Stand der Karte'], osm: ['This trail in OpenStreetMap', 'Dieser Weg in OpenStreetMap']
};
const L = k => T[k][W.lang], dec = v => W.lang ? v.toFixed(1).replace('.', ',') : v.toFixed(1);
const winter = () => { const m = new Date().getMonth(); return m > 9 || m < 3; };
// Walking time as on signposts: the longer of the two times for distance and for climb counts in full, the other one by half
const time = t => { const a = t.len / 4000, b = t.up / 300 + t.down / 500, h = Math.max(a, b) + Math.min(a, b) / 2, q = Math.max(1, Math.round(h * 4)); return `${Math.floor(q / 4)}:${String(q % 4 * 15).padStart(2, '0')} h`; };
const COLOR = { red: '#c4281c', yellow: '#f0b800', green: '#2c8a3a', blue: '#1d62b8' }, SHAPE = { dot: '<circle cx="12" cy="12" r="6"/>', triangle: '<path d="M12 5l7.5 13h-15z"/>', rectangle: '<path d="M6 6h12v12H6z"/>', bar: '<path d="M3 8.5h18v7H3z"/>', x: '<path d="M6 6l12 12M18 6L6 18" fill="none" stroke-width="4"/>' }, WORD = { red: ['red', 'rot'], yellow: ['yellow', 'gelb'], green: ['green', 'grün'], blue: ['blue', 'blau'], dot: ['dot', 'Punkt'], triangle: ['triangle', 'Dreieck'], rectangle: ['square', 'Quadrat'], bar: ['bar', 'Balken'], x: ['cross', 'Kreuz'] };
const blaze = t => t.sign ? `<svg class="blaze" viewBox="0 0 24 24" aria-hidden="true"><rect x=".5" y=".5" width="23" height="23" rx="3" fill="#fff" stroke="#8a917f"/><g fill="${COLOR[t.sign[0]]}" stroke="${t.sign[1] === 'x' ? COLOR[t.sign[0]] : 'none'}">${SHAPE[t.sign[1]]}</g></svg>` : '', bar = t => `<i class="line" style="background:${t.color}"></i>`;
const saying = t => W.lang ? `${WORD[t.sign[1]][1]}, ${WORD[t.sign[0]][1]}` : `${WORD[t.sign[0]][0]} ${WORD[t.sign[1]][0]}`;

const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'trails.css'; const styled = new Promise(r => { css.onload = css.onerror = r; }); document.head.append(css); await styled;

let box = null, pins = null, pic = null, tags = [], open = null, area = 'home', span = 'any', walk = null, here = 0, back = false, g = null, laid = '', shut = null, scroll = 0, laned = ''; const v = new THREE.Vector3(), aim = new THREE.Vector3(), eye = new THREE.Vector3();
const fits = (t, a = area, s = span) => AREAS[a][2](t) && t.len > LENGTHS[s][1] && t.len <= LENGTHS[s][2], shown = () => TRAILS.filter(t => fits(t));

/* ---------- lines ---------- */
function build() {
  g = new THREE.Group(); scene.add(g); for (const t of TRAILS) t.c = t.p.map(course); paintbox(TRAILS);
  const b = TRAILS.find(t => t.id === 'bodetal'), from = b.at.find(a => a[0] === 'Teufelsbrücke')[1], c = b.c[0].filter(p => p[2] >= from); shut = [ribbon([c], { color: '#ffffff', order: 3 }), ribbon([c], { color: '#e0120a', dash: 90, order: 4 })]; // under the trails, so that their colours stay in sight
  g.add(...shut);
}
function lines(t) { // the lines of a trail, made when it is shown for the first time
  if (t.line) return; t.edge = ribbon(t.c, { color: '#ffffff', order: 5 }); t.line = ribbon(t.c, { color: t.color, order: 6 }); g.add(t.edge, t.line);
}
function lay() { const now = relief.real + wide.squares.join(); if (now === laid) return; laid = now; for (const o of g.children) o.lay(); W.dirty = true; } // finer land has come or gone, or the works yard has changed its ground
function paint() {
  const list = shown(), on = new Set(list), k = small() ? .8 : 1, key = area + span; if (key !== laned) { laned = key; lanes(list).forEach((l, i) => { list[i].lanes = l; }); }
  for (const t of TRAILS) {
    if (!t.line) continue; const me = t === open, go = !me && on.has(t); if (me) { t.edge.set(9 * k, 1); t.line.set(5.5 * k, 1); } else { t.edge.set(5 * k, open || !go ? 0 : .9); t.line.set((open ? 2 : 3) * k, go ? open ? .5 : 1 : 0); }
    if (go) for (const o of [t.edge, t.line]) o.lanes(t.lanes, GAP * k); else for (const o of [t.edge, t.line]) o.lanes([], 0); t.line.renderOrder = me ? 8 : 6; t.edge.renderOrder = me ? 7 : 5;
  }
  const n = open ? 2 : list.filter(t => STORY[t.id]?.closed).length; shut[0].set((n * GAP + 11) * k, 1); shut[1].set((n * GAP + 8) * k, 1);
  for (const o of shut) o.visible = winter() && (open ? !!STORY[open.id]?.closed : shown().some(t => STORY[t.id]?.closed)); W.dirty = true;
}
const GAP = 3.8; // pixels from one lane to the next
const at = (t, s) => { const c = t.c[0], n = c.length; let a = 0, b = n - 1; s = Math.max(0, Math.min(c[b][2], s)); while (b - a > 1) { const m = a + b >> 1; if (c[m][2] <= s) a = m; else b = m; } const k = (s - c[a][2]) / (c[b][2] - c[a][2] || 1); return [c[a][0] + (c[b][0] - c[a][0]) * k, c[a][1] + (c[b][1] - c[a][1]) * k]; };
const end = t => t.c[0].at(-1)[2];

/* ---------- panel ---------- */
const PW = 320, PH = 96;
function profile(t) {
  const h = back ? [...t.h].reverse() : t.h, lo = Math.min(...h), hi = Math.max(...h), span = Math.max(80, hi - lo), X = i => 4 + i / 80 * (PW - 8), Y = y => PH - 22 - (y - lo) / span * (PH - 44); t.px = X; t.py = i => { const a = Math.min(79, Math.floor(i)); return Y(h[a] + (h[a + 1] - h[a]) * (i - a)); };
  const d = h.map((y, i) => X(i).toFixed(1) + ' ' + Y(y).toFixed(1)).join('L'), top = h.indexOf(hi), low = h.indexOf(lo), edge = i => i < 12 ? 'start' : i > 68 ? 'end' : 'middle', x = i => i < 12 ? 4 : i > 68 ? PW - 4 : X(i);
  return `<svg class="prof" viewBox="0 0 ${PW} ${PH}" role="img" aria-label="${L('prof')}"><path class="below" d="M${d}L${PW - 4} ${PH}L4 ${PH}Z"/><path class="run" style="stroke:${t.color}" d="M${d}"/><text x="${x(top)}" y="${Y(hi) - 8}" text-anchor="${edge(top)}">${hi} m</text><text x="${x(low)}" y="${PH - 5}" text-anchor="${edge(low)}">${lo} m</text><circle id="trailHere" r="5.5" ${mark(t)}/></svg>`;
}
const mark = t => { const i = here / end(t) * 80; return `cx="${t.px(i).toFixed(1)}" cy="${t.py(i).toFixed(1)}"`; };
const name = t => { if (!back || !t.n[W.lang].includes(' – ')) return t.n[W.lang]; return t.n[W.lang].split(' – ').reverse().join(' – '); };
function draw() {
  const l = W.lang, y = box.scrollTop, t = open, st = t && STORY[t.id];
  const count = (a, k) => TRAILS.filter(t => fits(t, a, k)).length, pick = (key, now, all) => `<label>${L(key)}<select id="trails-${key}">${Object.entries(all).map(([k, a]) => `<option value="${k}"${k === now ? ' selected' : ''}>${a[0][l]} (${key === 'which' ? count(k, span) : count(area, k)})</option>`).join('')}</select></label>`, list = shown(); for (const o of list) lines(o); if (t) lines(t);
  if (!t) box.innerHTML = `<h2>${L('h')}</h2><p class="big">${list.length} <small>${area === 'loop' && list.length === 1 ? L('loop') : AREAS[area][1][l]}</small></p><p class="lead2">${L('p')}</p><div class="picks">${pick('which', area, AREAS)}${pick('long', span, LENGTHS)}</div>${list.length ? '' : `<p>${L('none')}</p>`}<div class="list">${list.map(t => `<button data-trail="${t.id}">${bar(t)}<b>${t.n[l]}</b><small>${dec(t.len / 1000)} km${t.cut ? ' ' + L('here') : ''}</small></button>`).join('')}</div>${notes(`${L('note')} ${L('state')}: ${new Date(STATE).toLocaleDateString(l ? 'de-DE' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}.`, ['osm', 'dav'])}${links(['hmeld'])}`;
  else {
    const up = back ? t.down : t.up, down = back ? t.up : t.down, places = t.at.map(a => [a[0], back ? end(t) - a[1] : a[1]]).sort((a, b) => a[1] - b[1]);
    box.innerHTML = `<h2>${name(t)}</h2><p class="big">${dec(t.len / 1000)} km <small>${t.cut ? L('here') + ', ' : ''}${L('about')} ${time({ len: t.len, up, down })}</small></p><p class="facts"><span>↑ ${up} m ${L('up')}</span><span>↓ ${down} m ${L('down')}</span>${t.loop ? `<span>${L('loop')}</span>` : ''}${t.p.length > 1 ? `<span>${L('branch')}</span>` : ''}</p>${profile(t)}`
      + (st?.closed ? `<p class="shut${winter() ? ' now' : ''}"><b>${L(winter() ? 'shut' : 'open')}</b> ${L(winter() ? 'shutT' : 'openT')} <a href="${SRC.bclose[1]}" target="_blank" rel="noopener">bodetal.de</a></p>` : '') + (st ? `<p>${st.t[l]}</p>` : '')
      + (t.sign ? `<p class="mark">${blaze(t)}<span>${L('sign')}: ${saying(t)}${t.ref ? `, ${t.ref}` : ''}</span></p>` : '') + (places.length ? `<h3>${L('way')}</h3><ul class="places">${places.map(p => `<li><span>km ${dec(p[1] / 1000)}</span>${p[0]}</li>`).join('')}</ul>` : '') + (t.cut ? `<p class="meta">${L('cut')}</p>` : '')
      + links(['hmeld']) + notes('', [...new Set(st?.src || [])].filter(k => k !== 'hmeld' && (k !== 'osm' || !t.osm)), t.osm ? `<p class="src"><a href="https://www.openstreetmap.org/relation/${t.osm}" target="_blank" rel="noopener">${L('osm')}</a></p>` : '')
      + `<div class="row">${still ? '' : `<button data-walk>${L(walk ? 'stop' : 'fly')}</button>`}${st?.place ? `<button class="alt" data-place="${st.place[0]}">${st.place[1][l]}</button>` : ''}${st?.go ? (Array.isArray(st.go[0]) ? st.go : [st.go]).map(g => `<button class="alt" data-trail="${g[0]}">${g[1][l]}</button>`).join('') : ''}<button class="alt" data-turn>${L('turn')}</button><button class="alt" data-trail="">${L('all')}</button></div>`;
  }
  box.scrollTop = walk ? y : t ? 0 : scroll;
  const names = t ? t.at.map(a => ({ n: a[0], p: at(t, a[1]) })) : list.filter(t => STORY[t.id]?.tag).map(t => ({ n: t.n[l], p: at(t, end(t) * (t.id === 'hexenstieg' ? .78 : .45)), id: t.id, t }));
  if (!t) for (const f of FOCUS) if (f.village) names.push({ n: f.n[l], p: f.at, far: true }); if (t) for (const id of ['treseburg', 'altenbrak', 'friedrichsbrunn', 'allrode', 'stecklenberg', 'neinstedt', 'weddersleben']) { const f = FOCUS.find(f => f.id === id); if (t.c[0].some(q => Math.hypot(q[0] - f.at[0], q[1] - f.at[1]) < 500)) names.push({ n: f.n[l], p: f.at, far: true }); }
  pins.innerHTML = names.map(o => o.id ? `<button class="tag main" data-trail="${o.id}">${bar(o.t)}${o.n}</button>` : `<span class="tag">${o.n}</span>`).join(''); tags = [...pins.children].map((el, i) => ({ el, o: names[i], w: el.offsetWidth, h: el.offsetHeight })); size(); W.dirty = true;
}
function make() {
  build(); box = document.createElement('section'); box.id = 'trails'; box.tabIndex = -1; pins = document.createElement('div'); pins.id = 'trailPins'; pic = document.createElement('div'); pic.id = 'walker'; pic.hidden = true; pic.setAttribute('aria-hidden', 'true');
  pic.innerHTML = '<svg viewBox="0 0 40 40"><circle class="disc" cx="20" cy="20" r="18"/><g class="man" fill="none" stroke-linecap="round" stroke-linejoin="round"><path class="leg" d="M20 23V31"/><path class="leg two" d="M20 23V31"/><path d="M20 14V23M20 16L25 20"/><path class="stick" d="M26 18L28 31"/><path class="pack" d="M16.5 15v5.5"/><circle class="head" cx="21" cy="9.6" r="2.6"/></g></svg>';
  stage.append(pins, pic, box); folding(['trails'], size);
  const tap = e => { const b = e.target.closest('button'); if (!b || b.classList.contains('folder')) return; const d = b.dataset; if ('walk' in d) walk ? halt() : start(); else if ('turn' in d) { walk = null; back = !back; here = 0; draw(); } else if ('trail' in d) to(d.trail); else if ('place' in d) location.hash = d.place; };
  box.addEventListener('change', e => { const id = e.target.id; if (id === 'trails-which') area = e.target.value; else if (id === 'trails-long') span = e.target.value; else return; scroll = 0; draw(); paint(); overview(1400); $(id).focus({ preventScroll: true }); });
  box.addEventListener('click', tap); pins.addEventListener('click', tap);
  const c = ren.domElement; let down = null; c.addEventListener('pointerdown', e => { if (W.view !== view) return; if (walk) halt(); down = [e.clientX, e.clientY, e.isPrimary]; }); c.addEventListener('wheel', () => { if (W.view === view && walk) halt(); }, { passive: true });
  c.addEventListener('pointerup', e => { if (W.view !== view || !down?.[2] || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return; const r = c.getBoundingClientRect(), t = hit(e.clientX - r.left, e.clientY - r.top, e.pointerType === 'mouse' ? 9 : 20); if (t && t !== open) to(t.id); });
}
function to(id) { if (!open) scroll = box.scrollTop; const h = id ? 'trails-' + id : 'trails'; try { history.pushState(null, '', '#' + h); } catch {} view.show(h, 1800); box.focus({ preventScroll: true }); }
// The trail under a finger: of several side by side the nearest one, and with each further tap the next
function hit(x, y, reach) {
  const w = ren.domElement.clientWidth, h = ren.domElement.clientHeight, found = [];
  const px = q => { v.set(q[0], ground(q[0], q[1]) + 1.5, q[1]).project(cam); return v.z < 1 ? [(v.x + 1) / 2 * w, (1 - v.y) / 2 * h] : null; }, gap = GAP * (small() ? .8 : 1);
  for (const t of shown()) {
    let best = 1e9; t.c.forEach((c, j) => { let last = null; c.forEach((q, i) => { const p = px(q); if (p && last) { const dx = p[0] - last[0], dy = p[1] - last[1], l = Math.hypot(dx, dy) || 1, o = t === open ? 0 : t.lanes[j][i] * gap; best = Math.min(best, Math.hypot(p[0] + dy / l * o - x, p[1] - dx / l * o - y)); } last = p; }); }); // on screen y runs down
    if (best < reach) found.push([best, t]);
  }
  if (!found.length) return null; found.sort((a, b) => a[0] - b[0]); const same = found.filter(f => f[0] < found[0][0] + 4).map(f => f[1]).sort((a, b) => a.len - b.len), i = same.indexOf(open); return i < 0 ? found[0][1] : same[(i + 1) % same.length];
}

/* ---------- camera ---------- */
function travel(a, b, ms) { a.y = Math.max(a.y, ground(a.x, a.z) + 30); if (still || !ms) { cam.position.copy(a); ctl.target.copy(b); W.fly = null; } else W.fly = { a: cam.position.clone(), b: a, c: ctl.target.clone(), d: b, s: performance.now(), ms }; W.dirty = true; }
// Shows these points as close as the free part of the picture allows, seen from the south; turned if a long trail fits better that way
function frame(P, ms) {
  const w = stage.clientWidth, h = stage.clientHeight, q = box.getBoundingClientRect(), s = stage.getBoundingClientRect(), fw = side() ? Math.max(200, w - (q.right - s.left)) : w, fh = side() ? h : Math.max(150, q.top - s.top), k = Math.tan(cam.fov * Math.PI / 360) * 2 / h, M = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), pts = P.map(([x, z]) => new THREE.Vector3(x, ground(x, z), z)); let best = null;
  for (const p of pts) M.addScaledVector(p, 1 / pts.length);
  for (let turn = -90; turn <= 90; turn += 15) {
    const az = Math.PI / 6 * -.5 + turn * Math.PI / 180, dir = new THREE.Vector3(Math.sin(az) * .62, .8, Math.cos(az) * .62).normalize(), r = up.clone().cross(dir).normalize(), u = dir.clone().cross(r); let a = 1e9, b = -1e9, c = 1e9, d = -1e9;
    for (const p of pts) { v.copy(p).sub(M); const x = v.dot(r), y = v.dot(u); a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, y); d = Math.max(d, y); }
    const D = Math.max(700, (b - a + 200) / (fw * k) * 1.12, (d - c + 200) / (fh * k) * 1.25), cost = D * (1 + Math.abs(turn) / 200); if (!best || cost < best.cost) best = { cost, D: Math.min(16500, D), dir, at: M.clone().addScaledVector(r, (a + b) / 2).addScaledVector(u, (c + d) / 2) };
  }
  const { D, dir, at } = best; light(at.x, at.z, Math.min(1500, Math.max(500, D * .5))); travel(at.clone().addScaledVector(dir, D), at, ms);
}
const overview = ms => frame((area === 'home' || area === 'loop' || span !== 'any') && area !== 'long' && shown().length ? shown().flatMap(t => t.c[0]) : [[-7600, -3600], [-7600, 5200], [-1800, 6000], [5200, 3600], [5200, -2600], [0, -3600]], ms);
function start() { if (here > end(open) - 50) here = 0; walk = { ease: 0, lit: -1e9, v: Math.max(22, Math.min(170, end(open) / 95)) }; W.fly = null; pic.hidden = false; draw(); }
function halt() { walk = null; draw(); }
function glide(dt) { // behind the walker and above the trees; looks at the walker
  const t = open, n = end(t), f = walk, way = s => at(t, back ? n - s : s); here += f.v * dt * Math.min(1, .2 + f.ease); if (here >= n) { here = n; halt(); return; } f.ease = Math.min(1, f.ease + dt / 2.5);
  const mean = (s, r) => { let x = 0, z = 0; for (let i = -3; i <= 3; i++) { const p = way(s + i * r / 3); x += p[0] / 7; z += p[1] / 7; } return [x, z]; }, p = way(here), m = mean(here + 60, 120), b = mean(here - 260, 260); let dx = m[0] - b[0], dz = m[1] - b[1]; const l = Math.hypot(dx, dz); if (l < 40) { dx = ctl.target.x - cam.position.x; dz = ctl.target.z - cam.position.z; } const q = Math.hypot(dx, dz) || 1, far = 250; f.dx = (f.dx ?? dx / q) + (dx / q - (f.dx ?? dx / q)) * Math.min(1, dt * 1.2); f.dz = (f.dz ?? dz / q) + (dz / q - (f.dz ?? dz / q)) * Math.min(1, dt * 1.2);
  aim.set(p[0], ground(p[0], p[1]) + 12, p[1]); eye.set(p[0] - f.dx * far, 0, p[1] - f.dz * far); eye.y = Math.max(aim.y + 170, ground(eye.x, eye.z) + 70); const e = f.ease < 1 ? .03 + .1 * f.ease : 1 - Math.exp(-dt * 3); cam.position.lerp(eye, e); ctl.target.lerp(aim, Math.min(1, e * 1.6));
  if (Math.abs(here - f.lit) > 260) { f.lit = here; light(p[0], p[1], 620); } const c = $('trailHere'), i = here / n * 80; if (c) { c.setAttribute('cx', t.px(i)); c.setAttribute('cy', t.py(i)); } W.dirty = true;
}

const view = {
  get live() { return !!walk; },
  show(h, ms) {
    if (!box) make(); walk = null; here = 0; back = false; open = TRAILS.find(t => 'trails-' + t.id === h) || null; if (open && !fits(open)) { span = 'any'; if (!fits(open)) area = open.g === 'l' ? 'long' : open.home ? 'home' : 'out'; } g.visible = true; root.classList.add('trails'); outside(); today(true); land.year(2026, true, true); land.tags.children.forEach(s => { s.visible = false; }); draw(); lay(); paint(); if (open) frame(open.c[0], ms); else overview(ms);
  },
  hide() { root.classList.remove('trails'); walk = null; if (g) g.visible = false; today(false); land.tags.children.forEach(s => { s.visible = true; }); },
  text: () => draw(), frame(_, dt) { if (walk) glide(dt); follow(0); lay(); },
  size(w, h) { if (!box) return; const p = box.getBoundingClientRect(), s = stage.getBoundingClientRect(); if (side()) cam.setViewOffset(w, h, folded() ? 0 : -(p.right - s.left) / 2, 0, w, h); else cam.setViewOffset(w, h, 0, (s.bottom - p.top) / 2, w, h); },
  place() { // the walker, then the names: none on top of another, none behind a mountain
    const w = ren.domElement.clientWidth, h = ren.domElement.clientHeight, s = stage.getBoundingClientRect(), rect = e => { const q = e.getBoundingClientRect(); return [q.left - s.left, q.top - s.top, q.right - s.left, q.bottom - s.top]; }, used = [rect(box), rect($('tools'))];
    const on = open && (walk || here > 0); pic.hidden = !on; pic.classList.toggle('go', !!walk); if (on) { const p = at(open, back ? end(open) - here : here); v.set(p[0], ground(p[0], p[1]) + 1.5, p[1]).project(cam); pic.style.visibility = v.z < 1 ? '' : 'hidden'; const x = (v.x + 1) / 2 * w, y = (1 - v.y) / 2 * h; pic.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; used.push([x - 24, y - 56, x + 24, y]); }
    for (const t of tags) { const [x, z] = t.o.p; v.set(x, ground(x, z) + 14, z); t.d = v.distanceTo(cam.position); t.ok = t.d > 30; for (let i = 1; i < 12 && t.ok; i++) { aim.lerpVectors(cam.position, v, i / 12); if (ground(aim.x, aim.z) > aim.y + 4) t.ok = false; } v.project(cam); t.x = (v.x + 1) / 2 * w; t.y = (1 - v.y) / 2 * h; t.ok &&= v.z < 1; }
    for (const t of [...tags].sort((a, b) => !!b.o.id - !!a.o.id || a.d - b.d)) { let ok = false; for (const up of [18, 18 + t.h + 6, 30 + 2 * t.h]) { const r = [t.x - t.w / 2 - 4, t.y - t.h - up, t.x + t.w / 2 + 4, t.y - up]; ok = t.ok && r[0] > 0 && r[2] < w && r[1] > 0 && t.y < h && !used.some(u => r[0] < u[2] && r[2] > u[0] && r[1] < u[3] + 4 && r[3] > u[1] - 4); if (ok) { used.push(r); t.el.style.setProperty('--stem', up + 'px'); t.el.style.setProperty('--sx', '50%'); t.el.style.transform = `translate(${Math.round(t.x - t.w / 2)}px,${Math.round(t.y - t.h - up)}px)`; break; } } t.el.style.visibility = ok ? '' : 'hidden'; }
  },
  about: () => `<h2>${L('h')}</h2><p>${L('note')}</p><ul>${items([...new Set(['osm', 'lvgeo', ...Object.values(STORY).flatMap(s => s.src), 'bclose', 'hmeld', 'dav'])])}</ul>`
};
export default view;
