// Focus point "Path of myths": the sculptures and carved benches of the Mythenweg through Thale, each at its place.
// Places and cameras are in myths-places.js, the shapes in myths-figures.js. Every sentence needs a source in s.
import * as THREE from './vendor/three.js';
import { SRC } from './data.js';
import { ground } from './terrain.js';
import { $, stage, cam, ctl, edge, land, light, W, follow, outside, ren, root, size, still } from './world.js';
import { today } from './thale.js';
import { folding, folded, side } from './phone.js';
import { PLACES, FIGS } from './myths-places.js';

Object.assign(SRC, {
  mverein: ['Verein „Für Thale“: Mythenweg', 'https://www.verein-fuer-thale.com/index.php/mythenweg'],
  mreisen: ['harzreisen.de: Mythenweg Thale – Wendhusen', 'https://harzreisen.de/wandern/mythenweg-thale/'],
  mbrunnen: ['brunnenturmfigur.de: figures in Thale', 'https://www.brunnenturmfigur.de/index.php?cat=Figur+und+Relief/am+Wege+entdeckt&page=Thale'],
  mfaure: ['Raymond Faure: Mythenweg Thale, photos and names of the artists', 'https://www.raymond-faure.com/Thale/Thale_Mythenweg_B.html'],
  mfaure2: ['Raymond Faure: Mythenweg Thale, further figures', 'https://www.raymond-faure.com/Thale/Thale_Mythenweg_C.html'],
  megeler: ['Matthias Egeler: „Germanische Mythen im Harz?“ Der Mythenweg von Thale (2016)', 'https://www.academia.edu/26447265/_Germanische_Mythen_im_Harz_Der_Mythenweg_von_Thale_in_Michael_Kl%C3%B6cker_Udo_Tworuschka_Hrsg_Handbuch_der_Religionen_Loseblattwerk_M%C3%BCnchen_Olzog_Erg%C3%A4nzungslieferung_48_Juni_2016_I_23_9_S_1_22'],
  mpagan: ['Pagan Places: Fountain of wisdom', 'https://paganplaces.com/?p=8796'],
  mring: ['t-online: Mythenweg in Thale with Wotan’s ring', 'https://braunschweig.t-online.de/region/braunschweig/id_101008696/welt-der-germanen-mythenweg-in-thale-mit-wotans-ring-lockt-braunschweiger.html']
});

// by: artist and material as given in the sources
const FIGS_TEXT = [
  { id: 'midgard', n: ['Midgard Serpent', 'Midgardschlange'], by: ['Oak, artist not named in our sources', 'Eiche, Künstler in unseren Quellen nicht genannt'], s: ['mverein', 'mreisen', 'megeler'],
    t: ['A sea monster that keeps watch around Midgard, the world of people. At Ragnarök, the end of the world, Donar kills it with his hammer. Carved in oak, it opens the path at the valley station of the cable car.', 'Ein Meeresungeheuer, das Midgard bewacht, die Welt der Menschen. Bei Ragnarök, dem Weltuntergang, erschlägt Donar es mit seinem Hammer. In Eiche geschnitzt eröffnet es den Weg an der Talstation der Seilbahn.'] },
  { id: 'nidhoegg', n: ['Nidhögg', 'Nidhögg'], by: ['Steel, artist not named in our sources', 'Stahl, Künstler in unseren Quellen nicht genannt'], s: ['mverein', 'mreisen', 'megeler'],
    t: ['The dragon lives in the underworld with the goddess Hel and gnaws at a root of Yggdrasil, the ash tree that holds the world together. It stands where the Goetheweg meets the road to the Rathenau bridge.', 'Der Drache haust in der Unterwelt bei der Göttin Hel und nagt an einer Wurzel von Yggdrasil, der Weltesche, die alles zusammenhält. Er steht dort, wo der Goetheweg auf die Straße zur Rathenaubrücke trifft.'] },
  { id: 'bergmoench', n: ['Mountain Monk', 'Bergmönch'], by: ['Jochen Müller, bronze and stone', 'Jochen Müller, Bronze und Stein'], s: ['mverein', 'mfaure2', 'megeler'],
    t: ['The exception on the path: not a Norse figure but one from the legends of the Harz. The ghostly monk wears a cowl and carries the miner’s tools, hammer and iron. He stands near the former entrance to the ironworks.', 'Die Ausnahme am Weg: keine nordische Gestalt, sondern eine aus den Harzer Sagen. Der Bergmönch trägt Kutte, Schlägel und Eisen. Er steht nahe dem früheren Werkseingang des Hüttenwerks.'] },
  { id: 'nornen', n: ['The three Norns', 'Die drei Nornen'], by: ['Michael Weihe, pale sandstone', 'Michael Weihe, heller Sandstein'], s: ['mverein', 'mbrunnen', 'mfaure'],
    t: ['Urd, Verdandi and Skuld live at a well in Asgard and decide the fate of gods and people. Urd is old, Verdandi young, and Skuld is veiled, with the scroll of the future in her hand.', 'Urd, Verdandi und Skuld leben an einem Brunnen in Asgard und bestimmen das Schicksal von Göttern und Menschen. Urd ist alt, Verdandi jung, und Skuld ist verschleiert und hält die Schriftrolle der Zukunft.'] },
  { id: 'sleipnir', n: ['Sleipnir', 'Sleipnir'], by: ['Wolfgang Holzbauer, metal', 'Wolfgang Holzbauer, Metall'], s: ['mverein', 'mbrunnen', 'osm'],
    t: ['Wotan’s magic horse gallops on eight legs, over land, across the sea and through the clouds. In the park by the station it rears up on a heap of rocks, made of nothing but bent metal rods.', 'Wotans Zauberpferd galoppiert auf acht Beinen, über Land, übers Meer und durch die Wolken. Im Park am Bahnhof bäumt es sich auf einem Felshaufen auf, ganz aus gebogenen Metallstäben.'] },
  { id: 'aegir', n: ['Ägir', 'Ägir'], by: ['Raik Tappe, ash wood', 'Raik Tappe, Eschenholz'], s: ['mverein', 'mfaure2', 'megeler'],
    t: ['The water giant stands for the forces of nature that Donar fights with his hammer. His wife Ran pulls sailors down with her net. Fittingly, he rises in front of the inn “Zum Wasserriesen”.', 'Der Wasserriese steht für die Naturgewalten, gegen die Donar mit dem Hammer kämpft. Seine Frau Ran zieht mit ihrem Netz Seeleute in die Tiefe. Passend dazu taucht er vor dem Gasthaus „Zum Wasserriesen“ auf.'] },
  { id: 'weltesche', n: ['Yggdrasil, the world ash', 'Yggdrasil, die Weltesche'], by: ['Mike Richter, wood', 'Mike Richter, Holz'], s: ['mverein', 'mfaure'],
    t: ['The world tree joins the three realms. The dragon Nidhögg sits at its root, an eagle in its crown, and the squirrel Rattenzahn in between.', 'Der Weltenbaum hält die drei Reiche zusammen. An der Wurzel sitzt der Drache Nidhögg, in der Krone ein Adler, dazwischen das Eichhörnchen Rattenzahn.'] },
  { id: 'heimdall', n: ['Heimdall', 'Heimdall'], by: ['Wolfgang Roßdeutscher, pale stone', 'Wolfgang Roßdeutscher, heller Stein'], s: ['mverein', 'mbrunnen', 'megeler'],
    t: ['The god of light guards the rainbow bridge between the gods and the world of people. He has sword and shield, and blows the Gjallarhorn when danger comes.', 'Der Lichtgott bewacht die Regenbogenbrücke zwischen den Göttern und der Welt der Menschen. Er trägt Schwert und Schild und bläst bei Gefahr das Gjallarhorn.'] },
  { id: 'draupnir', n: ['Draupnir', 'Draupnir'], by: ['Stainless steel and bronze, artist not named in our sources', 'Edelstahl und Bronze, Künstler in unseren Quellen nicht genannt'], s: ['mverein', 'mring', 'mreisen'],
    t: ['Wotan’s magic ring multiplies every ninth night and is the source of his wealth. Citizens and companies of Thale paid for the sculpture with donations. Some of its gemstones were stolen and have been replaced.', 'Wotans Zauberring vermehrt sich in jeder neunten Nacht und begründet seinen Reichtum. Bürger und Firmen aus Thale haben die Skulptur mit Spenden bezahlt. Einige ihrer Schmucksteine wurden gestohlen und ersetzt.'] },
  { id: 'wotan', n: ['Wotan at the well of wisdom', 'Wotan am Brunnen der Weisheit'], by: ['Jochen Müller, 2004, bronze and stone', 'Jochen Müller, 2004, Bronze und Stein'], s: ['mverein', 'mpagan', 'mreisen', 'osm'],
    t: ['A drink from this well shows the future, and Wotan paid for it with one eye. His ravens Hugin and Munin fly out every day and bring him the news. Four dwarfs, Nordi, Sudri, Austri and Westri, point to north, south, east and west. The group in front of the town hall was the first of the path, in July 2004.', 'Ein Schluck aus diesem Brunnen zeigt die Zukunft, und Wotan gab dafür ein Auge. Seine Raben Hugin und Munin fliegen täglich aus und bringen ihm Nachrichten. Vier Zwerge, Nordi, Sudri, Austri und Westri, weisen in die vier Himmelsrichtungen. Die Gruppe vor dem Rathaus war im Juli 2004 die erste am Weg.'],
    more: ['Where exactly ravens and dwarfs sit is assumed. In the model the dwarfs look to the true points of the compass.', 'Wo Raben und Zwerge genau sitzen, ist angenommen. Im Modell blicken die Zwerge in die echten Himmelsrichtungen.'] },
  { id: 'iduna', n: ['Iduna', 'Iduna'], by: ['Wood, artist not named in our sources', 'Holz, Künstler in unseren Quellen nicht genannt'], s: ['mverein'],
    t: ['The goddess of youth keeps the apples that stop the gods from growing old. She stands in the street called Freiheit.', 'Die Göttin der Jugend hütet die Äpfel, die die Götter jung halten. Sie steht in der Straße Freiheit.'] },
  { id: 'welteber', n: ['World Boar', 'Welteber'], by: ['Oak, artist not named in our sources', 'Eiche, Künstler in unseren Quellen nicht genannt'], s: ['mverein', 'megeler'],
    t: ['It fed the many thousand warriors in Wotan’s army of the dead, and always grew back after the meal. Fittingly, the giant pig sits in front of a butcher’s shop on the market square.', 'Er machte die vielen Tausend Krieger in Wotans Totenheer satt und wuchs nach dem Essen immer wieder nach. Passend dazu sitzt das riesige Schwein vor einer Fleischerei am Markt.'] },
  { id: 'donar', n: ['Donar', 'Donar'], by: ['Wood, artist not named in our sources', 'Holz, Künstler in unseren Quellen nicht genannt'], s: ['mverein'],
    t: ['Wotan’s son makes the weather; in Scandinavia he is called Thor. When his cart, drawn by two goats, rolls across the sky, it thunders. He fights giants and monsters with his hammer, whose name means “crusher”.', 'Wotans Sohn macht das Wetter, in Skandinavien heißt er Thor. Rollt sein Karren mit den zwei Ziegenböcken über den Himmel, donnert es. Mit seinem Hammer, dem Zermalmer, bekämpft er Riesen und Ungeheuer.'] },
  { id: 'hessi', n: ['Count Hessi', 'Graf Hessi'], by: ['Juliane Jüttner, 2010, bronze', 'Juliane Jüttner, 2010, Bronze'], s: ['mverein', 'mbrunnen'],
    t: ['A real person at the end of the path. Hessi led the Eastphalian Saxons and worshipped the old gods. In 775 he submitted to Charlemagne and was baptised, and in 804 he died as a monk in Fulda. His daughter Gisla founded Wendhusen Abbey, where he sits. The dragon Nidhögg lies below him.', 'Ein echter Mensch am Ende des Weges. Hessi führte die ostfälischen Sachsen und verehrte die alten Götter. 775 unterwarf er sich Karl dem Großen und ließ sich taufen, 804 starb er als Mönch in Fulda. Seine Tochter Gisla gründete das Kloster Wendhusen, an dem er sitzt. Unter ihm liegt der Drache Nidhögg.'] },
  { id: 'schlangen', n: ['Serpent and dragon', 'Schlange und Drache'], by: ['Wilhelm Feuerhake and Bernd Winter, wood', 'Wilhelm Feuerhake und Bernd Winter, Holz'], s: ['mfaure', 'megeler', 'osm'],
    t: ['The Midgard Serpent and the dragon Nidhögg share a bench in the park.', 'Die Midgardschlange und der Drache Nidhögg teilen sich eine Bank im Park.'] },
  { id: 'rossbank', n: ['Sleipnir’s bench', 'Sleipnir-Bank'], by: ['Martin Breunig, wood', 'Martin Breunig, Holz'], s: ['mfaure', 'osm'],
    t: ['Wotan’s horse once more, this time as a bench, a few steps from the big sculpture.', 'Noch einmal Wotans Pferd, diesmal als Bank, wenige Schritte von der großen Skulptur.'] },
  { id: 'brokk', n: ['Brokk the smith', 'Brokk, der Schmied'], by: ['Bernd Winter, wood', 'Bernd Winter, Holz'], s: ['osm', 'mfaure'],
    t: ['A forging dwarf and brother of Sindri. The map describes a carved old woman and a lamp at the other end; here that end is only a plain shape.', 'Ein schmiedender Zwerg, Bruder von Sindri. Am anderen Ende beschreibt die Karte eine geschnitzte alte Frau und eine Lampe; hier ist dieses Ende nur eine schlichte Form.'] },
  { id: 'raben', n: ['Hugin and Munin', 'Hugin und Munin'], by: ['Engelbert Weimann, wood', 'Engelbert Weimann, Holz'], s: ['mverein', 'mfaure', 'osm'],
    t: ['Wotan’s two ravens fly around the world every day and tell him what they have seen.', 'Wotans zwei Raben fliegen jeden Tag aus und berichten ihm, was sie gesehen haben.'] },
  { id: 'fenrir', n: ['Fenrir the wolf', 'Fenriswolf'], by: ['Wilfried Breunig, wood', 'Wilfried Breunig, Holz'], s: ['mverein', 'mfaure', 'osm'],
    t: ['A monstrous wolf, son of Loki, whose jaws reach from the earth to the sky. On this bench he looks rather friendly, with an owl for company.', 'Ein ungeheurer Wolf, Sohn des Loki, dessen Rachen von der Erde bis zum Himmel reicht. Auf dieser Bank schaut er eher freundlich, und eine Eule leistet ihm Gesellschaft.'] },
  { id: 'sindri', n: ['Sindri and the eagle', 'Sindri mit Adler'], by: ['Lorenz Tacke, wood', 'Lorenz Tacke, Holz'], s: ['mfaure', 'osm'],
    t: ['Brokk’s brother, also a dwarf, sits opposite an eagle.', 'Brokks Bruder, ebenfalls ein Zwerg, sitzt einem Adler gegenüber.'] },
  { id: 'ringbank', n: ['The ring’s bench', 'Draupnir-Bank'], by: ['Dieter Krüger, wood', 'Dieter Krüger, Holz'], s: ['mfaure', 'osm'],
    t: ['A forging dwarf and the ring Draupnir, which stands as a large sculpture near the station.', 'Ein schmiedender Zwerg und der Ring Draupnir, der als große Skulptur nahe dem Bahnhof steht.'] },
  { id: 'ziegen', n: ['Donar’s goats', 'Donars Ziegenböcke'], by: ['Wood, artist not named in our sources', 'Holz, Künstler in unseren Quellen nicht genannt'], s: ['mverein'],
    t: ['The two goats that pull Donar’s cart are called Zähneknisterer and Zähneknirscher, roughly “tooth crackler” and “tooth gnasher”. The bench stands opposite the savings bank.', 'Die zwei Böcke vor Donars Karren heißen Zähneknisterer und Zähneknirscher. Die Bank steht gegenüber der Harzsparkasse.'] },
  { id: 'freyja', n: ['Freyja', 'Freyja'], by: ['Wood, artist not named in our sources', 'Holz, Künstler in unseren Quellen nicht genannt'], s: ['mverein'],
    t: ['The most beautiful of the goddesses stands for love and fertility. Her tears turn to gold, or to amber when they fall into the Baltic Sea. Two cats pull her carriage.', 'Die schönste der Göttinnen steht für Liebe und Fruchtbarkeit. Ihre Tränen werden zu Gold, und zu Bernstein, wenn sie in die Ostsee fallen. Ihre Kutsche ziehen zwei Katzen.'] }
];
const ALL = FIGS_TEXT.map(o => ({ ...o, bench: !!PLACES[o.id].bench })), count = k => ALL.filter(o => o.bench === k).length;
const T = {
  h: ['Path of myths', 'Mythenweg'], big: [`${count(false)} sculptures, ${count(true)} benches`, `${count(false)} Skulpturen, ${count(true)} Bänke`],
  p: ['Wotan, his eight-legged horse, dragons and dwarfs: since 2004 figures from Norse and Germanic myth have been gathering all over Thale. The path runs from the cable car to Wendhusen Abbey, about 3.6 km, with horseshoes in the ground to show the way.', 'Wotan, sein achtbeiniges Pferd, Drachen und Zwerge: Seit 2004 versammeln sich in ganz Thale Gestalten der nordischen und germanischen Mythen. Der Weg führt rund 3,6 km von der Seilbahn zum Kloster Wendhusen, Hufeisen im Boden zeigen die Richtung.'],
  sculptures: ['Sculptures, along the path', 'Skulpturen, dem Weg entlang'], benches: ['Carved benches', 'Geschnitzte Bänke'], all: ['All', 'Alle'], prev: ['Back', 'Zurück'], next: ['Next', 'Weiter'], wait: ['Loading …', 'Wird geladen …'],
  own: ['These are shapes of our own after the same myths, not copies of the artists’ works. Subject, material and posture follow the originals; faces, details and sizes are made up. The originals stand in Thale.', 'Das sind eigene Formen nach denselben Mythen, keine Kopien der Kunstwerke. Motiv, Material und Haltung folgen den Originalen, Gesichter, Details und Größen sind ausgedacht. Die Originale stehen in Thale.'],
  a: ['Its place is mapped.', 'Der Platz ist kartiert.'], b: ['Its place is inferred: the map shows an artwork without a name here, and street and kind fit.', 'Der Platz ist erschlossen: Die Karte zeigt hier ein Kunstwerk ohne Namen, Straße und Art passen.'], c: ['Its place is approximate: the sources only give the street or the building beside it.', 'Der Platz ist ungefähr: Die Quellen nennen nur die Straße oder das Gebäude daneben.'], turn: ['Which way it faces is assumed.', 'Die Blickrichtung ist angenommen.'],
  left: ['Not in the model, because we lack an exact place or a picture: Loki at the fire station, Wotan the wanderer, the storm giant and the forest giant in Rudolf-Breitscheid-Straße, Ask and Embla at the town hall, Balder’s foal, the carved Mythentor gate, and the two murals in Poststraße.', 'Nicht im Modell, weil uns der genaue Platz oder ein Bild fehlt: Loki an der Feuerwehr, Wotan als Wanderer, Sturmriese und Waldriese in der Rudolf-Breitscheid-Straße, Ask und Embla am Rathaus, Balders Fohlen, das geschnitzte Mythentor und die zwei Wandbilder in der Poststraße.']
};
const L = k => T[k][W.lang], esc = s => s.replace(/&/g, '&amp;'), links = s => '<p class="src">' + s.map(k => `<a href="${SRC[k][1]}" target="_blank" rel="noopener">${esc(SRC[k][0])}</a>`).join('') + '</p>';

let box = null, pins = null, tags = [], cur = null; const v = new THREE.Vector3();
const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'myths.css'; const styled = new Promise(r => { css.onload = css.onerror = r; }); document.head.append(css); await styled;

const buttons = k => `<div class="stops">${ALL.filter(o => o.bench === k).map(o => `<button data-myth="${o.id}">${o.n[W.lang]}</button>`).join('')}</div>`;
function draw() {
  const l = W.lang, n = ALL.length, i = ALL.indexOf(cur), at = k => ALL[(i + k + n) % n].id;
  box.innerHTML = cur ? `<h2>${cur.n[l]}</h2><p class="by">${cur.by[l]}</p><p>${cur.t[l]}</p><p class="meta">${L(PLACES[cur.id].sure)} ${L('turn')} ${cur.more ? cur.more[l] + ' ' : ''}${L('own')}</p>${links(cur.s)}<div class="row"><button class="alt" data-myth="${at(-1)}">‹ ${L('prev')}</button><button data-myth="${at(1)}">${L('next')} ›</button><button class="alt" data-myth="">${L('all')}</button></div>`
    : `<h2>${L('h')}</h2><p class="big">${L('big')}</p><p class="lead2">${L('p')}</p><h3>${L('sculptures')}</h3>${buttons(false)}<h3>${L('benches')}</h3>${buttons(true)}<p class="meta">${L('own')}</p><p class="meta">${L('left')}</p>${links(['mverein', 'mreisen', 'osm'])}`;
  box.scrollTop = 0; pins.innerHTML = cur ? '' : ALL.map(o => `<button class="tag" data-myth="${o.id}">${o.n[l]}</button>`).join(''); tags = [...pins.children].map((el, i) => ({ el, o: ALL[i], w: el.offsetWidth, h: el.offsetHeight })); size();
}
function make() {
  box = document.createElement('section'); box.id = 'myths'; box.tabIndex = -1; pins = document.createElement('div'); pins.id = 'mythPins'; stage.append(pins, box); folding(['myths'], size);
  const tap = e => { const b = e.target.closest('[data-myth]'); if (b) open(b.dataset.myth); }; box.addEventListener('click', tap); pins.addEventListener('click', e => { tap(e); if (folded()) box.querySelector('.folder')?.click(); });
}
function open(id) { const h = id ? 'myths-' + id : 'myths'; try { history.pushState(null, '', '#' + h); } catch {} view.show(h, 2200); box.focus({ preventScroll: true }); }
function travel(a, b, ms) { if (still || !ms) { cam.position.copy(a); ctl.target.copy(b); W.fly = null; } else W.fly = { a: cam.position.clone(), b: a, c: ctl.target.clone(), d: b, s: performance.now(), ms }; W.dirty = true; }
const wait = on => { $('wait').hidden = !on; $('wait').textContent = on ? L('wait') : ''; };

async function visit(ms) {
  const me = cur, w = FIGS[me.id], p = w.p, [x, z] = p.at; if (!w.ready) wait(true); aim(ms); await w.build(); if (cur !== me || W.view !== view) return; wait(false); w.o.visible = true; ren.shadowMap.needsUpdate = W.dirty = true;
}
function aim(ms) {
  const w = FIGS[cur.id], p = w.p, [x, z] = p.at, [off, up, d0] = p.eye, a = (p.face + off) * Math.PI / 180, d = d0 * (side() ? 1 : 1.5); w.seat(); const y = w.o.position.y; light(x, z, 16, .55, .75, y); edge.set({ near: d * .45, tilt: 86, low: .7 });
  const t = new THREE.Vector3(x, y + p.aim, z), c = t.clone().add(v.set(Math.cos(a), up, Math.sin(a)).normalize().multiplyScalar(d)); c.y = Math.max(c.y, ground(c.x, c.z) + 1.2); travel(c, t, ms);
}

const view = {
  show(h, ms) {
    if (!box) make(); wait(false); cur = ALL.find(o => 'myths-' + o.id === h) || null; root.classList.add('myths'); outside(); today(true); land.year(2026, true, true); land.tags.children.forEach(s => { s.visible = false; }); draw();
    if (cur) visit(ms); else { light(700, 0, 1300); const c = new THREE.Vector3(side() ? 700 : 640, 0, side() ? -20 : 60); travel(c.clone().add(v.set(-.3, .85, .72).normalize().multiplyScalar(side() ? 2500 : 3900)), c, ms); }
  },
  hide() { root.classList.remove('myths'); cur = null; wait(false); today(false); land.tags.children.forEach(s => { s.visible = true; }); },
  text: () => draw(), frame() { const near = cur ? Math.max(.08, Math.min(1, cam.position.distanceTo(ctl.target) * .05)) : 0; follow(near); if (cur) { const low = ground(cam.position.x, cam.position.z) + .6; if (cam.position.y < low) cam.position.y = low; } },
  size(a, b) { const p = box.getBoundingClientRect(), s = stage.getBoundingClientRect(); if (side()) cam.setViewOffset(a, b, folded() ? 0 : -(p.right - s.left) / 2, 0, a, b); else cam.setViewOffset(a, b, 0, (s.bottom - p.top) / 2, a, b); },
  place() { // names on the overview: sculptures before benches, nearest first, moved up where two would overlap
    if (cur) return; const W2 = ren.domElement.clientWidth, H = ren.domElement.clientHeight, s = stage.getBoundingClientRect(), box2 = id => { const q = $(id).getBoundingClientRect(); return [q.left - s.left, q.top - s.top, q.right - s.left, q.bottom - s.top]; }, used = [box2('myths'), box2('tools')];
    for (const t of tags) { const [x, z] = PLACES[t.o.id].at; v.set(x, ground(x, z) + 3, z); t.d = v.distanceTo(cam.position); v.project(cam); t.x = (v.x + 1) / 2 * W2; t.y = (1 - v.y) / 2 * H; t.ok = v.z < 1 && (!t.o.bench || t.d < 900); }
    for (const t of [...tags].sort((a, b) => a.o.bench - b.o.bench || a.d - b.d)) { let r, up, dx, ok = false; for (let i = 0; i < 60 && !ok; i++) { up = 8 + Math.floor(i / 3) * 10; dx = [0, -.4, .4][i % 3] * t.w; r = [t.x + dx - t.w / 2 - 3, t.y - t.h - up, t.x + dx + t.w / 2 + 3, t.y - up]; ok = t.ok && r[0] > 0 && r[2] < W2 && r[1] > 0 && t.y < H && !used.some(u => r[0] < u[2] && r[2] > u[0] && r[1] < u[3] + 5 && r[3] > u[1] - 5); }
      t.el.style.visibility = ok ? '' : 'hidden'; if (ok) { used.push(r); t.el.style.setProperty('--stem', up + 'px'); t.el.style.setProperty('--sx', `calc(50% - ${Math.round(dx)}px)`); t.el.style.transform = `translate(${Math.round(t.x + dx - t.w / 2)}px,${Math.round(t.y - t.h - up)}px)`; } }
  },
  about: () => `<h2>${L('h')}</h2><p>${L('own')}</p><p>${L('left')}</p><ul>${[...new Set(['osm', ...ALL.flatMap(o => o.s)])].map(k => `<li><a href="${SRC[k][1]}" target="_blank" rel="noopener">${esc(SRC[k][0])}</a></li>`).join('')}</ul>`
};
export default view;
