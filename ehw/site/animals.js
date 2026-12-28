// Focus point "Animals": thirteen kinds around Thale, each in its place in the landscape. The camera goes with the animal; drag to look from
// another side. Where they live in the model and what they do is in animals-wild.js, their shapes are in animals-kinds.js.
// A new kind: an entry in ANIMALS here, a place and its life in animals-wild.js, its shape in animals-kinds.js. Every sentence needs a source.
import * as THREE from './vendor/three.js';
import { SRC } from './data.js';
import { items, notes } from './notes.js';
import { ground } from './terrain.js';
import { riverAt } from './river.js';
import { $, stage, cam, ctl, edge, land, light, moving, W, follow, outside, ren, root, size, still, store } from './world.js';
import { today } from './thale.js';
import { folding, folded, side, small } from './phone.js';
import { WILD, PLACES } from './animals-wild.js';
import * as ranges from './ranges.js';
import * as look from './look.js';
import { mergeVertices } from './vendor/BufferGeometryUtils.js';

Object.assign(SRC, {
  natura5: ['Regionalverband Harz: Natura-Tipp 5, Spaltenmoor near Friedrichsbrunn (PDF)', 'https://harzregion.de/files/rvh/content/download/natur_erleben/natura-tipp/NATURA_Tipp_5_Spaltenmoor_oestlich_Friedrichsbrunn.pdf'],
  wbodede: ['Wikipedia (German): Bodetal', 'https://de.wikipedia.org/wiki/Bodetal'],
  lachs25: ['Volksstimme/dpa, 25 October 2025: 50,000 young salmon for the Bode', 'https://www.volksstimme.de/panorama/50-000-junge-lachse-in-die-bode-gesetzt-4137372'],
  lachs26: ['Volksstimme/dpa, 15 November 2026: young salmon in the Bode', 'https://www.volksstimme.de/panorama/50-000-junglachse-in-der-bode-sollen-weg-flussabwarts-finden-4356780'],
  luchs26: ['Utopia, 8 July 2026: lynx in the Harz', 'https://utopia.de/news/artenschutz-erfolg-im-harz-groesste-katzenart-europas-erfolgreich-angesiedelt-v7_939670/'],
  luchs18: ['Volksstimme, 21 June 2020: the return of the lynx', 'https://www.volksstimme.de/sachsen-anhalt/die-schwierige-ruckkehr-der-harz-tiger-1058590'],
  luchstud: ['TU Dresden: study of the lynx in the eastern Harz (state of 2012)', 'https://tu-dresden.de/bu/umwelt/forst/forstbotanik/zoologie/projekte/abgeschlossene-forschungsprojekte/abgeschlossene-forschungsprojekte/untersuchung-zum-luchs-im-ostharz-sachsen-anhalt'],
  katztud: ['TU Dresden: study of the wildcat in the southern Harz (2004 to 2007)', 'https://tu-dresden.de/bu/umwelt/forst/forstbotanik/zoologie/projekte/abgeschlossene-forschungsprojekte/abgeschlossene-forschungsprojekte/forschungsprojekt-zur-oekologie-der-wildkatze'],
  milan: ['Nicolai and others, 2017: the red kite in Saxony-Anhalt (PDF)', 'https://www.halberstadt.de/datei/anzeigen/id/223270,1032/nicolai_et_al._2017_sachsen_anhalts_wappenvogel_der_rotmilan..pdf'],
  nsgmauer: ['Landesverwaltungsamt: planned reserve “Teufelsmauer und Bode bei Neinstedt”, 2010 (PDF)', 'https://lvwa.sachsen-anhalt.de/fileadmin/Bibliothek/Politik_und_Verwaltung/LVWA/LVwA/Dokumente/4_landwirtschaftumwelt/flyer_schmaler_teufelsmauer_N2_final_dunkel_kl.pdf'],
  wtier: ['Wikipedia (German): Tierpark Hexentanzplatz', 'https://de.wikipedia.org/wiki/Tierpark_Hexentanzplatz'],
  vstier: ['Volksstimme, 1 August 2021: wolf, bear and mouflon on the Hexentanzplatz', 'https://www.volksstimme.de/lokal/wernigerode/bei-wolf-bar-und-mufflon-auf-dem-hexentanzplatz-in-thale-3213898'],
  btier: ['Bodetal Tourismus: news from the Tierpark', 'https://www.bodetal.de/urlaub-im-bodetal/familienurlaub/tierpark-hexentanzplatz/tierpark-aktuell'],
  sawname: ['radio SAW, 17 November 2025: the bear cubs have names', 'https://www.radiosaw.de/artikel/thale-baerengeschwister-haben-namen-bekommen'],
  sawbear: ['radio SAW, 1 May 2025: first bear cubs in the Tierpark Hexentanzplatz', 'https://www.radiosaw.de/artikel/erstmals-baerennachwuchs-im-tierpark-hexentanzplatz'],
  tierpark: ['Harzinfo: Tierpark Hexentanzplatz', 'https://en.harzinfo.de/poi/zoo-hexentanzplatz']
});

// n: name, k: one line in large type, t: text, more: what is assumed, s: sources. shy: its place is kept vague
const ANIMALS = [
  { id: 'dipper', n: ['Dipper', 'Wasseramsel'], k: ['It never left the Bode', 'Sie blieb der Bode treu'],
    t: ['A small round bird with a white bib that hunts insects under water and bobs on the stones. For decades the ironworks turned the Bode into brown sludge, yet one of the last populations of the region held out in the gorge. Today the water is clear, and you can often watch dippers from the path.', 'Ein kleiner runder Vogel mit weißem Latz, der unter Wasser Insekten jagt und auf den Steinen knickst. Jahrzehntelang machte das Hüttenwerk die Bode zu einer braunen Brühe, und doch hielt sich in der Schlucht einer der letzten Bestände der Region. Heute ist das Wasser klar, und vom Weg aus lassen sich Wasseramseln oft beobachten.'], s: ['natura', 'wbodede'] },
  { id: 'trout', n: ['Brown trout', 'Bachforelle'], k: ['And the salmon is coming back', 'Und der Lachs kehrt zurück'],
    t: ['From the bridge in Treseburg you can see trout standing in the current. Bullhead and brook lamprey, both protected in Europe, hide on the river bed. In October 2025 and again in November 2026 about 50,000 young salmon were released into the Bode. They belonged to this river until the 18th century, when mills and weirs blocked their way. The first could return in 2027.', 'Von der Brücke in Treseburg aus sieht man Forellen in der Strömung stehen. Groppe und Bachneunauge, beide europaweit geschützt, verstecken sich am Grund. Im Oktober 2025 und erneut im November 2026 wurden rund 50.000 junge Lachse in die Bode gesetzt. Bis ins 18. Jahrhundert gehörten sie zu diesem Fluss, dann versperrten Mühlen und Wehre den Weg. 2027 könnten die ersten zurückkehren.'],
    more: ['Low water and weirs such as the one at Egeln-Nord still make the way back hard. The reports do not say where in the Bode the salmon were released.', 'Niedrigwasser und Wehre wie das in Egeln-Nord erschweren den Rückweg noch. Wo in der Bode die Lachse ausgesetzt wurden, nennen die Berichte nicht.'], s: ['natura', 'lachs25', 'lachs26'] },
  { id: 'salamander', n: ['Fire salamander', 'Feuersalamander'], k: ['Watch your step in spring', 'Im Frühling bitte aufpassen'],
    t: ['In spring, when they lay their larvae, fire salamanders gather in the Bode gorge. Walkers should look where they tread then.', 'Im Frühjahr, zur Laichzeit, tummeln sich im Bodetal die Feuersalamander. Wer dann wandert, sollte auf den Weg achten.'], s: ['wbodede'] },
  { id: 'bats', n: ['Daubenton’s bat', 'Wasserfledermaus'], k: ['One of 16 kinds of bat here', 'Eine von 16 Fledermausarten hier'],
    t: ['Sixteen kinds of bat live in the Bode gorge, all of them protected in Europe. Daubenton’s bat catches insects just above the water and scoops them up with its large feet and tail skin. In summer the females raise their young together, often in old woodpecker holes.', 'Sechzehn Fledermausarten leben im Bodetal, alle europaweit geschützt. Die Wasserfledermaus fängt Insekten dicht über dem Wasser und keschert sie mit ihren großen Füßen und der Schwanzflughaut. Im Sommer ziehen die Weibchen ihre Jungen gemeinsam auf, oft in alten Spechthöhlen.'],
    more: ['They are out at dusk and at night. The model shows them in daylight too.', 'Unterwegs sind sie in der Dämmerung und nachts. Das Modell zeigt sie auch bei Tageslicht.'], s: ['natura'] },
  { id: 'falcon', n: ['Peregrine falcon', 'Wanderfalke'], k: ['Back on the cliffs', 'Zurück in den Felsen'],
    t: ['Peregrines vanished from the north of Germany because the poison DDT made their eggshells too thin. The last clutch for many years was laid here in the gorge in 1970. After birds bred in captivity were released, the first pair to settle in East Germany chose the Bode gorge again. They still breed on its cliffs.', 'Im Norden Deutschlands verschwand der Wanderfalke, weil das Gift DDT die Eierschalen zu dünn machte. 1970 lag das letzte Gelege für viele Jahre hier in der Schlucht. Nachdem gezüchtete Vögel ausgewildert worden waren, wählte das erste Paar im Osten Deutschlands wieder das Bodetal. Bis heute brüten Wanderfalken in den Felsen.'], s: ['natura'], shy: true },
  { id: 'stork', n: ['Black stork', 'Schwarzstorch'], k: ['The shy cousin', 'Der scheue Vetter'],
    t: ['Unlike the white stork it keeps away from villages and circles above old broadleaf forest. It is one of the rare animals of the Bode gorge and is also at home in the woods around the Spaltenmoor bog near Friedrichsbrunn.', 'Anders als der Weißstorch meidet er die Dörfer und kreist über alten Laubwäldern. Er gehört zu den seltenen Tieren des Bodetals und ist auch in den Wäldern um das Spaltenmoor bei Friedrichsbrunn zu Hause.'], s: ['wbodede', 'natura', 'natura5'], shy: true },
  { id: 'kite', n: ['Red kite', 'Rotmilan'], k: ['Half of all red kites breed in Germany', 'Die Hälfte aller Rotmilane brütet in Deutschland'],
    t: ['You know it by its forked tail. About half of the world’s red kites breed in Germany, and the land north of the Harz is one of their strongholds. The Teufelsmauer is one of the places where the kite is to be protected.', 'Man erkennt ihn am gegabelten Schwanz. Rund die Hälfte aller Rotmilane der Welt brütet in Deutschland, und das nördliche Harzvorland ist eine ihrer Hochburgen. Auch an der Teufelsmauer soll der Rotmilan geschützt werden.'],
    more: ['There are fewer than before: in the foreland the count fell from about 42 pairs per 100 km² in 1991 to about 23 in 2012.', 'Es sind weniger geworden: Im Vorland sank die Zahl von rund 42 Paaren je 100 km² im Jahr 1991 auf rund 23 im Jahr 2012.'], s: ['milan', 'nsgmauer'] },
  { id: 'lynx', n: ['Lynx', 'Luchs'], k: ['At least 90 live in the Harz', 'Mindestens 90 leben im Harz'],
    t: ['In 1818 the last native lynx of the Harz was shot. From 2000 to 2006, 24 lynx from wildlife parks were released, and in 2002 the first young were born in the wild. Today every territory in the Harz is taken. Camera traps have also caught them in the forests of the eastern Harz; the ones around Friedrichsbrunn were among the areas watched most closely.', '1818 wurde der letzte heimische Luchs des Harzes geschossen. Von 2000 bis 2006 wurden 24 Luchse aus Wildparks ausgewildert, 2002 kamen die ersten Jungen in Freiheit zur Welt. Heute sind alle Reviere im Harz besetzt. Fotofallen haben sie auch in den Wäldern des Ostharzes aufgenommen; die Reviere um Friedrichsbrunn gehörten zu den am genauesten beobachteten.'],
    more: ['Many die on roads and railways, and inbreeding is a worry, because the Harz is cut off from other lynx.', 'Viele sterben auf Straßen und Schienen, und Inzucht macht Sorgen, weil der Harz von anderen Luchsvorkommen abgeschnitten ist.'], s: ['luchs26', 'luchs18', 'luchstud'], shy: true },
  { id: 'wildcat', n: ['Wildcat', 'Wildkatze'], k: ['From here it spreads again', 'Von hier breitet sie sich wieder aus'],
    t: ['It looks like a sturdy tabby with a thick, ringed, blunt tail, but it is no runaway pet. The eastern Harz is a core area of the wildcats of northern Germany, and from here they win back the land around. They hunt mice and need forests with dead wood to hide in.', 'Sie sieht aus wie eine kräftige getigerte Hauskatze mit dickem, geringeltem, stumpfem Schwanz, ist aber keine entlaufene. Der Ostharz ist ein Kerngebiet der norddeutschen Wildkatzen, und von hier aus erobern sie das Umland zurück. Sie jagen Mäuse und brauchen Wälder mit Totholz als Versteck.'], s: ['wbodede', 'katztud'], shy: true },
  { id: 'roe', n: ['Roe deer', 'Reh'], k: ['At the edge of the wood', 'Am Waldrand'],
    t: ['Roe deer browse at the edge of the wood and lift their heads again and again. They have reason to: a study in the eastern Harz found that roe deer were among the main prey of the lynx.', 'Rehe äsen am Waldrand und heben dabei immer wieder den Kopf. Sie haben Grund dazu: Eine Untersuchung im Ostharz fand, dass Rehe zur wichtigsten Beute des Luchses gehören.'], more: ['The source covers the eastern Harz as a whole, not this meadow.', 'Die Quelle gilt für den Ostharz insgesamt, nicht für genau diese Wiese.'], s: ['luchstud'] },
  { id: 'sheep', n: ['Sheep', 'Schafe'], k: ['Mowers of the Teufelsmauer', 'Rasenmäher der Teufelsmauer'],
    t: ['The dry grassland below the rocks only stays open if it is grazed. Traditionally shepherds do that with sheep or goats, a few times a year and without fertiliser. Sand lizards, smooth snakes and wheatears are among the animals that are to be protected here.', 'Die trockenen Wiesen unter den Felsen bleiben nur offen, wenn sie beweidet werden. Traditionell geschieht das mit Schafen oder Ziegen, wenige Male im Jahr und ohne Dünger. Zauneidechse, Schlingnatter und Steinschmätzer gehören zu den Tieren, die hier geschützt werden sollen.'], more: ['The flock itself is assumed. We have no source for who grazes here today.', 'Die Herde selbst ist angenommen. Wer hier heute weidet, wissen wir nicht.'], s: ['nsgmauer'] },
  { id: 'zoo', n: ['Wolf', 'Wolf'], k: ['At the Hexentanzplatz zoo', 'Im Tierpark Hexentanzplatz'],
    t: ['This pack lives in the zoo on the Hexentanzplatz, not in the forest. Its enclosure of 3,200 m² opened in 2001, and a wooden bridge leads visitors right into the middle of it. In 2021 the pack had four animals. Of these the zoo now names two, Rama and Akela. Ajal moved to the zoo in Bernburg, and Kajolan became a father in a zoo in Tokyo.', 'Dieses Rudel lebt im Tierpark auf dem Hexentanzplatz, nicht im Wald. Das 3.200 m² große Gehege gibt es seit 2001, und eine Holzbrücke führt Besucher mitten hinein. 2021 gehörten vier Tiere zum Rudel. Heute nennt der Tierpark noch zwei, Rama und Akela. Ajal zog in den Tiergarten Bernburg, und Kajolan wurde in einem Zoo in Tokio Vater.'], more: ['The enclosure is mapped. The look of deck and fence is assumed.', 'Das Gehege ist kartiert. Wie Steg und Zaun aussehen, ist angenommen.'], s: ['wtier', 'vstier', 'btier'] },
  { id: 'bears', n: ['Brown bears', 'Braunbären'], k: ['First cubs in 30 years', 'Erster Nachwuchs seit 30 Jahren'],
    t: ['In January 2025 the bear Idun had two cubs, the first born in this zoo in 30 years. They are called Asta Petra and Felix Kenai. By November 2025 they weighed 50 to 70 kg. They are to stay for at least two years and then move to other zoos. The bear forest has 5,200 m², and people look into it from a raised path across a trench, without a fence.', 'Im Januar 2025 brachte die Bärin Idun zwei Junge zur Welt, die ersten in diesem Tierpark seit 30 Jahren. Sie heißen Asta Petra und Felix Kenai. Im November 2025 wogen sie 50 bis 70 kg. Sie sollen mindestens zwei Jahre bleiben und dann in andere Zoos umziehen. Der Bärenwald ist 5.200 m² groß, und man schaut von einem erhöhten Weg über einen Graben hinein, ohne Zaun.'], more: ['We last read about the young ones in November 2025. Their father Moritz Bernd lives apart from them and is not shown. Trench and pond are measured or traced from the aerial photo.', 'Zuletzt haben wir im November 2025 von den Jungen gelesen. Ihr Vater Moritz Bernd lebt getrennt von ihnen und ist nicht dargestellt. Graben und Teich sind gemessen oder vom Luftbild abgezeichnet.'], s: ['sawname', 'sawbear', 'wtier'] }
];
const T = {
  h: ['Animals around Thale', 'Tiere rund um Thale'], big: ['Many are back', 'Viele sind zurück'],
  p: ['Lynx and peregrine falcon had vanished and returned. The dipper never gave up. Choose an animal and go along with it. Four of the birds also have a map of where they live.', 'Luchs und Wanderfalke waren verschwunden und sind wieder da. Die Wasseramsel hat nie aufgegeben. Wählen Sie ein Tier und begleiten Sie es. Zu vier Vögeln gibt es auch eine Karte ihres Lebensraums.'],
  met: n => [`Met: ${n} of ${ANIMALS.length}`, `Getroffen: ${n} von ${ANIMALS.length}`], seen: ['already met', 'schon getroffen'], prev: ['Previous', 'Voriges'], next: ['Next', 'Nächstes'], all: ['All', 'Alle'],
  shy: ['The place is only approximate, on purpose, so that nobody disturbs these animals.', 'Der Ort ist absichtlich nur ungefähr, damit niemand diese Tiere stört.'],
  note: ['All kinds shown are documented for this area. Their exact places, their numbers in the model and their movements are assumed. Sizes are typical, shapes and colours are modelled by eye.', 'Alle gezeigten Arten sind für diese Gegend belegt. Die genauen Orte, ihre Zahl im Modell und ihre Bewegungen sind angenommen. Die Größen sind typisch, Formen und Farben nach Augenmaß modelliert.'],
  wait: ['On the way …', 'Unterwegs …']
};
const L = k => T[k][W.lang];
const met = new Set((store.get('thale-animals') || '').split(',').filter(k => PLACES[k]));

let box = null, pins = null, tags = [], cur = null, map = false, w = null, was = null; const v = new THREE.Vector3(), step = new THREE.Vector3(), AIR = ['falcon', 'stork', 'kite', 'bats'];
const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'animals.css'; const styled = new Promise(r => { css.onload = css.onerror = r; }); document.head.append(css); await styled;

function draw() {
  const l = W.lang, n = ANIMALS.length, i = ANIMALS.indexOf(cur), at = k => ANIMALS[(i + k + n) % n].id;
  const to = d => ranges.next(ANIMALS.map(o => o.id), cur.id, d);
  box.innerHTML = map ? ranges.panel('animal', cur.id, cur.n[l]) + `<div class="row"><button class="alt" data-animal="${to(-1)}-map">‹ ${L('prev')}</button><button data-animal="${to(1)}-map">${L('next')} ›</button><button class="alt" data-animal="">${L('all')}</button></div>` : cur ? `<h2>${cur.n[l]}</h2><p class="big">${cur.k[l]}</p><p>${cur.t[l]}</p>${ranges.button('animal', cur.id)}${cur.more ? `<p class="meta">${cur.more[l]}</p>` : ''}${notes(cur.shy && L('shy'), cur.s)}<div class="row"><button class="alt" data-animal="${at(-1)}">‹ ${L('prev')}</button><button data-animal="${at(1)}">${L('next')} ›</button><button class="alt" data-animal="">${L('all')}</button></div>`
    : `<h2>${L('h')}</h2><p class="big">${L('big')}</p><p class="lead2">${L('p')}</p><div class="stops">${ANIMALS.map(o => `<button data-animal="${o.id}">${o.n[l]}${met.has(o.id) ? ` <span role="img" aria-label="${L('seen')}">✓</span>` : ''}</button>`).join('')}</div><p class="met">${T.met(met.size)[l]}</p><p class="meta">${L('note')}</p>`;
  box.scrollTop = 0; pins.innerHTML = cur ? '' : ANIMALS.map(o => `<button class="tag" data-animal="${o.id}">${o.n[l]}</button>`).join(''); tags = [...pins.children].map((el, i) => ({ el, o: ANIMALS[i], w: el.offsetWidth, h: el.offsetHeight })); size();
}
function make() {
  box = document.createElement('section'); box.id = 'fauna'; box.tabIndex = -1; pins = document.createElement('div'); pins.id = 'faunaPins'; stage.append(pins, box); folding(['fauna'], size);
  const tap = e => { const b = e.target.closest('[data-animal]'); if (b) open(b.dataset.animal); }; box.addEventListener('click', tap); pins.addEventListener('click', e => { tap(e); if (folded()) box.querySelector('.folder')?.click(); });
}
function open(id) { const h = id ? 'animals-' + id : 'animals'; try { history.pushState(null, '', '#' + h); } catch {} view.show(h, 2600); box.focus({ preventScroll: true }); }
function travel(a, b, ms) { if (still || !ms) { cam.position.copy(a); ctl.target.copy(b); W.fly = null; } else W.fly = { a: cam.position.clone(), b: a, c: ctl.target.clone(), d: b, s: performance.now(), ms }; W.dirty = true; }
const spot = () => w.life.first.position.clone().setY(w.life.first.position.y + w.p.aim);
const wait = on => { $('wait').hidden = !on; $('wait').textContent = on ? L('wait') : ''; };

// The four birds with a map, alone in the small picture beside it: gliding with some wing beats, the dipper bobbing on its stone
const GLIDE = { falcon: [4.2, .06, -.05, .16], stork: [1.7, .07, .04, 0], kite: [1.9, .1, -.04, .08] }; // beats a second, how high and how bent the wings are held, how far they fold
async function portrait(id) {
  const { KINDS } = await import('./animals-kinds.js'), b = (await KINDS[id]())(), g = new THREE.Group(), fly = GLIDE[id], [e, d] = PLACES[id].eye, soft = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }; let stone = null; g.add(b.g);
  if (!fly) { const q = mergeVertices(new THREE.IcosahedronGeometry(1, 12).deleteAttribute('uv').deleteAttribute('normal')), a = q.attributes.position; for (let i = 0; i < a.count; i++) { const [x, y, z] = [a.getX(i), a.getY(i), a.getZ(i)], k = .94 + .05 * Math.sin(x * 3 + 1) * Math.cos(z * 4) + .015 * Math.sin(x * 14) * Math.cos(z * 12 + y * 9); a.setXYZ(i, x * k * .3, Math.min(y * k, .8) * .16 - .128, z * k * .24); } q.computeVertexNormals(); stone = new THREE.Mesh(q, new THREE.MeshStandardMaterial({ color: 0x6b6860, roughness: .8 })); g.add(stone); }
  g.traverse(m => { if (m.isMesh) m.castShadow = m.receiveShadow = true; });
  return { g, spot: new THREE.Vector3(0, fly ? 0 : .07, 0), eye: new THREE.Vector3(...e), d: fly ? d * .6 : .5, r: fly ? 1.4 : .4, low: fly ? -.9 : .05, live: true, drop() { b.g.traverse(m => m.skeleton?.dispose()); stone?.geometry.dispose(); stone?.material.dispose(); },
    move(t) { if (!fly) return b.bob(Math.max(0, Math.sin(t * 4.7)) ** 3 * (Math.sin(t * .8) > -.4 ? 1 : 0), Math.sin(t * 1.7) * .5 * soft(-.2, .3, Math.sin(t * .7)), Math.sin(t) * .08);
      const [beat, up, bend, fold] = fly, f = soft(.55, .7, .5 + .5 * Math.sin(t * .55)), w = t * beat * 2 * Math.PI; b.g.rotation.x = .12 * Math.sin(t * .4); b.g.position.y = f * .06 * Math.sin(w); b.fly(up + f * .5 * Math.sin(w), bend - f * .35 * Math.cos(w + .3), fold * (1 - f), .06 * Math.sin(t * 1.7), .35 * Math.sin(t * .43)); } };
}
let onMap = false; // the camera stays where it is from one map to the next
async function visit(ms) {
  const me = w = WILD[cur.id], [x, z] = me.p.at; was = null; wait(true); await me.build(); if (w !== me || W.view !== view) return; wait(false); if (!me.life) return;
  if (!met.has(me.id)) { met.add(me.id); store.set('thale-animals', [...met].join(',')); }
  me.o.visible = true; me.o.userData.move(moving.time); const air = AIR.includes(me.id), y = ground(x, z), r = air ? 500 : Math.max(9, me.p.ring * 1.7); me.cast(!air); light(x, z, r, .55, .75, y);
  const p = spot(), d = me.p.eye[1] * (side() ? 1 : 1.3); edge.set({ near: d * .6, tilt: 80, low: 4 }); was = p.clone(); travel(p.clone().add(v.set(...me.p.eye[0]).normalize().multiplyScalar(d)), p, ms);
}
let turn = 0;
function go() { // the camera moves by as much as the animal has moved
  if (!was || !w?.life) return follow(0); const p = spot(); step.subVectors(p, was); was.copy(p); const f = W.fly;
  if (f) { f.b.add(step); f.d.add(step); return follow(0); }
  cam.position.add(step); ctl.target.add(step); const d = cam.position.distanceTo(ctl.target), near = Math.max(.03, Math.min(1, d * .07)); follow(near);
  const low = Math.max(ground(cam.position.x, cam.position.z), w.p.s === undefined ? -1e9 : riverAt(w.p.s).y) + Math.min(1.2, d * .12); if (cam.position.y < low) cam.position.y = low;
  if (!AIR.includes(w.id) && !(turn++ % (small() ? 3 : 1))) ren.shadowMap.needsUpdate = true;
}

const view = {
  get live() { return !!was; },
  show(h, ms) {
    if (!box) make(); w?.cast(false); w = was = null; wait(false); map = h.endsWith('-map'); cur = ANIMALS.find(o => 'animals-' + o.id === h.replace(/-map$/, '')) || null; map &&= !!cur && ranges.has(cur.id); root.classList.add('fauna'); outside(); today(true); land.year(2026, true, true); land.tags.children.forEach(s => { s.visible = map; }); /* names of places help on the maps */
    if (map) { const id = cur.id; look.show(id, cur.n[W.lang], () => portrait(id)); draw(); ranges.show(id, () => { if (map) draw(); }); if (!onMap) travel(...ranges.home(), ms); } else { look.hide(); ranges.hide(); } onMap = map;
    if (map) return; if (cur) { draw(); visit(ms); } else { draw(); light(-400, 1200, 2600); const c = new THREE.Vector3(side() ? 250 : 100, 100, 2100); travel(c.clone().add(v.set(.12, .75, 1).normalize().multiplyScalar(side() ? 11500 : 14000)), c, ms); }
  },
  hide() { onMap = false; look.hide(); ranges.hide(); root.classList.remove('fauna'); w?.cast(false); w = was = null; wait(false); ren.shadowMap.needsUpdate = true; today(false); land.tags.children.forEach(s => { s.visible = true; }); },
  text: () => draw(), theme: () => look.theme(), frame: () => go(),
  size(a, b) { look.frame(box, a, b); },
  place() { // names on the overview: nearest first, moved up where two would overlap
    if (cur) return; const W2 = ren.domElement.clientWidth, H = ren.domElement.clientHeight, s = stage.getBoundingClientRect(), box2 = id => { const q = $(id).getBoundingClientRect(); return [q.left - s.left, q.top - s.top, q.right - s.left, q.bottom - s.top]; }, used = [box2('fauna'), box2('tools')];
    for (const t of tags) { const [x, z] = PLACES[t.o.id].at; v.set(x, ground(x, z) + (PLACES[t.o.id].high || 0), z); t.d = v.distanceTo(cam.position); v.project(cam); t.x = (v.x + 1) / 2 * W2; t.y = (1 - v.y) / 2 * H; t.ok = v.z < 1; }
    for (const t of [...tags].sort((a, b) => a.d - b.d)) { let r, up, dx, ok = false; for (let i = 0; i < 60 && !ok; i++) { up = 8 + Math.floor(i / 3) * 10; dx = [0, -.4, .4][i % 3] * t.w; r = [t.x + dx - t.w / 2 - 3, t.y - t.h - up, t.x + dx + t.w / 2 + 3, t.y - up]; ok = t.ok && r[0] > 0 && r[2] < W2 && r[1] > 0 && t.y < H && !used.some(u => r[0] < u[2] && r[2] > u[0] && r[1] < u[3] + 5 && r[3] > u[1] - 5); }
      t.el.style.visibility = ok ? '' : 'hidden'; if (ok) { used.push(r); t.el.style.setProperty('--stem', up + 'px'); t.el.style.setProperty('--sx', `calc(50% - ${Math.round(dx)}px)`); t.el.style.transform = `translate(${Math.round(t.x + dx - t.w / 2)}px,${Math.round(t.y - t.h - up)}px)`; } }
  },
  about: () => `<h2>${L('h')}</h2><p>${L('note')}</p><p>${L('shy')}</p>${ANIMALS.filter(o => o.more).map(o => `<p><b>${o.n[W.lang]}:</b> ${o.more[W.lang]}</p>`).join('')}<ul>${items([...new Set(['osm', ...ANIMALS.flatMap(o => o.s), ...ranges.sources(ANIMALS)])])}</ul>`
};
export default view;
