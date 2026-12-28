// Focus point "Bode gorge": down the river from Treseburg to below Thale, with its places, a height profile and a flight along the water.
// The river itself is in river.js. A new place is one entry in STOPS: s = metres down the river, view = [camera s, height above the water, metres to
// the side, target s, height of the target]. Every sentence needs a source in src.
import { taleLinks } from './tales.js';
import * as THREE from './vendor/three.js';
import { SRC } from './data.js';
import { items, notes } from './notes.js';
import { ground, SEA } from './terrain.js';
import { riverAt, FROM, TO } from './river.js';
import { $, stage, cam, ctl, land, light, W, follow, outside, ren, root, size, still } from './world.js';
import { today } from './thale.js';
import { folding, folded, side } from './phone.js';

Object.assign(SRC, {
  kessel: ['Regionalverband Harz: information board 16, Bodekessel (PDF, 2021)', 'https://harzregion.de/de/downloads.html?file=files%2Frvh%2Fcontent%2Fdownload%2Fnaturpark%2Finfotafeln%2FBodetal%2FThale_Bodetal_16_Bodekessel_2021.pdf&cid=134815'],
  oakessel: ['Outdooractive: Bodekessel', 'https://www.outdooractive.com/de/poi/harz/bodekessel/1348487/'],
  hlkessel: ['harzlife.de: Bodekessel', 'https://www.harzlife.de/special/bodekessel.html'],
  mddevil: ['museum-digital: the Teufelsbrücke, 1854, in German', 'https://nat.museum-digital.de/object/1217088?navlang=de'],
  hldevil: ['Harzlife: the Teufelsbrücke, in German', 'https://www.harzlife.de/bilder/bodetal-teufelsbruecke.html'],
  outdoor: ['Planet Outdoor: Bodetal and Roßtrappe', 'https://planetoutdoor.de/touren/wandern/bodetal-und-rosstrappe'],
  scan: ['LVermGeo Sachsen-Anhalt: laser scan (DGM1), dl-de/by-2-0, own reading', 'https://www.lvermgeo.sachsen-anhalt.de/']
});

const asl = s => Math.round(riverAt(s).y + SEA), dec = (v, l) => l ? String(v).replace('.', ',') : String(v);
const STOPS = [
  { id: 'oben', s: 532, view: [442, 26, 14, 582, 2], n: ['Upper gorge', 'Obere Schlucht'],
    t: ['Up here the Bode runs over dark hornfels and slate. The pale Ramberg granite, about 300 million years old, only begins further down. Brown trout, bullhead and brook lamprey live in the water, and dippers hunt along it.', 'Hier oben fließt die Bode durch dunklen Hornfels und Schiefer. Der helle Ramberg-Granit, rund 300 Millionen Jahre alt, beginnt erst weiter unten. Im Wasser leben Bachforelle, Groppe und Bachneunauge, am Ufer jagt die Wasseramsel.'], src: ['wbode', 'natura'] },
  { id: 'hals', s: 2072, view: [2472, 250, 60, 2122, 0], n: ['Langer Hals', 'Langer Hals'],
    t: ['A thick layer of hard diabase, an old volcanic rock, lies in the river’s way. It forced the Bode into a wide loop to the north. Soon after, the river meets the granite and the valley closes in.', 'Ein mächtiges Lager aus hartem Diabas, einem alten vulkanischen Gestein, liegt dem Fluss im Weg. Es zwang die Bode in eine weite Schleife nach Norden. Kurz darauf trifft der Fluss auf den Granit, und das Tal wird eng.'], more: ['The place is read from the description of the loop; it is not marked on the map we use.', 'Die Lage ist aus der Beschreibung der Schleife abgeleitet; in der verwendeten Karte ist sie nicht eingetragen.'], src: ['natura', 'wbode'] },
  { id: 'kessel', s: 3324, view: [3361, 5.5, 0, 3317, .6], n: ['Bodekessel', 'Bodekessel'],
    t: ['Between granite walls the river is squeezed to a width of 5 to 7 m. Gravel and sand carried by the water ground out hollows, called potholes. Some sit high on the walls, from the time when the river ran higher. The fall was once about 2 to 2.5 m high. At the end of the 18th century it was blasted to about 1 m, so that timber could be floated down to the ironworks.', 'Zwischen Granitwänden ist der Fluss auf 5 bis 7 m Breite zusammengedrängt. Kies und Sand im Wasser schliffen Hohlformen aus, sogenannte Kolke. Manche liegen hoch in den Wänden, aus der Zeit, als der Fluss höher floss. Der Wasserfall war einst etwa 2 bis 2,5 m hoch. Ende des 18. Jahrhunderts wurde er auf etwa 1 m gesprengt, damit Holz zur Eisenhütte geflößt werden konnte.'],
    more: ['Sources give 1784, 1785 or 1798 for the blasting. The walls follow a 1 m laser scan, which is too coarse for single potholes. Stones and foam are assumed.', 'Für die Sprengung nennen die Quellen 1784, 1785 oder 1798. Die Wände folgen einem Laserscan mit 1 m Raster, der für einzelne Kolke zu grob ist. Steine und Schaum sind angenommen.'], src: ['kessel', 'natura', 'oakessel', 'hlkessel', 'scan'] },
  { id: 'teufelsbruecke', s: 3420, view: [3484, 5, 3, 3424, 3], n: ['Teufelsbrücke', 'Teufelsbrücke'],
    t: ['The “Devil’s Bridge” crosses where the rock walls are almost vertical. Above it stands the pointed Teufelskanzel, the devil’s pulpit, from which he is said to have preached to the witches. The sign on the bridge carries his red head.', 'Die Teufelsbrücke quert die Bode dort, wo die Felswände fast senkrecht stehen. Darüber ragt die spitze Teufelskanzel auf, von der der Teufel den Hexen gepredigt haben soll. Auf dem Schild der Brücke prangt sein roter Kopf.'], more: ['The place is mapped and the height of the deck measured. Shape, colours and the sign follow photos by eye; which end the sign stands at is assumed. Sources date the first bridge to the late 1830s or to 1863.', 'Die Lage ist kartiert, die Höhe des Stegs gemessen. Form, Farben und Schild sind nach Fotos geschätzt; an welchem Ende das Schild steht, ist angenommen. Die erste Brücke datieren die Quellen auf die späten 1830er oder auf 1863.'], src: ['outdoor', 'mddevil', 'hldevil', 'osm'] },
  { id: 'koenigsruhe', s: 3974, view: [4037, 8, 0, 3974, 2], n: ['Königsruhe', 'Königsruhe'],
    t: ['An inn at the foot of the Roßtrappe crag. The stone Jungfernbrücke crosses the river here; the story goes that it only carries virgins. Behind it the car-free promenade from Thale turns into a rocky path.', 'Ein Gasthaus am Fuß des Roßtrappenfelsens. Hier führt die steinerne Jungfernbrücke über den Fluss, die der Sage nach nur Jungfrauen trägt. Dahinter wird die autofreie Promenade aus Thale zum felsigen Pfad.'], more: ['The inn is only a simple block, and the shape of the bridge is assumed.', 'Das Gasthaus ist nur ein einfacher Baukörper, die Form der Brücke ist angenommen.'], src: ['wbode', 'outdoor'] },
  { id: 'goethefelsen', s: 4404, view: [4448, 7, 0, 4394, 10], n: ['Goethefelsen', 'Goethefelsen'],
    t: ['Granite pinnacles right beside the water, earlier called Siebenbrüderfelsen, the rock of the seven brothers. In 1949, 200 years after Goethe’s birth, they were renamed after him.', 'Granittürme direkt am Wasser, früher Siebenbrüderfelsen genannt. 1949, 200 Jahre nach Goethes Geburt, wurden sie nach ihm umbenannt.'], src: ['wbode'] },
  { id: 'katersteg', s: 4676, view: [4762, 9, 0, 4672, 2], n: ['Katersteg', 'Katersteg'],
    t: ['A footbridge at the mouth of the gorge, between the Kleiner Waldkater inn and the youth hostel. Close by is the Schallhöhle, a passage cut into the rock around 1760, where shots were fired so that visitors could hear the echo.', 'Ein Steg am Ausgang der Schlucht, zwischen dem Gasthaus Kleiner Waldkater und der Jugendherberge. In der Nähe liegt die Schallhöhle, ein um 1760 in den Fels gehauener Gang, in dem man für Besucher Schüsse abgab, um den Widerhall vorzuführen.'], src: ['outdoor', 'osm'] },
  { id: 'wehr', s: 5302, view: [5374, 9, 8, 5292, 0], n: ['Weir in the park', 'Wehr am Park'],
    t: ['The river drops here by about 2 m within a few steps. A fish pass is mapped beside the weir, so that fish can get around it.', 'Hier fällt der Fluss auf wenigen Schritten um etwa 2 m. Neben dem Wehr ist eine Fischtreppe kartiert, über die Fische das Hindernis umgehen können.'], src: ['osm', 'scan'] },
  { id: 'huette', s: 5872, view: [6008, 30, 30, 5812, 0], n: ['At the ironworks', 'Am Hüttenwerk'],
    t: ['Without the Bode there would be no ironworks. In 1686 a channel from the river fed the Hammergraben, whose water drove bellows and hammers. Later the works turned the river brown for decades. Today it is clear again.', 'Ohne die Bode gäbe es kein Hüttenwerk. 1686 speiste ein Kanal aus dem Fluss den Hammergraben, dessen Wasser Bälge und Hämmer antrieb. Später färbte das Werk den Fluss jahrzehntelang braun. Heute ist er wieder klar.'], more: ['The works yard is drawn level, so the banks look steeper here than they are.', 'Das Werksgelände ist eben gezeichnet, darum wirken die Ufer hier steiler, als sie sind.'], src: ['ag3', 'ag16', 'natura'] },
  { id: 'ebene', s: 8558, view: [8128, 110, 60, 8748, 0], n: ['Out of the Harz', 'Aus dem Harz hinaus'],
    t: ['Below the town the valley opens and the river calms down. In the gorge it falls about 14 m per kilometre, out here only about 5 m.', 'Unterhalb der Stadt öffnet sich das Tal und der Fluss wird ruhiger. In der Schlucht fällt er etwa 14 m pro Kilometer, hier draußen nur noch etwa 5 m.'], src: ['scan'] }
];
const T = {
  h: ['Down the Bode', 'Die Bode hinab'], big: [`${asl(FROM) - asl(TO)} m drop over ${((TO - FROM) / 1000).toFixed(1)} km`, `${asl(FROM) - asl(TO)} m Gefälle auf ${dec(((TO - FROM) / 1000).toFixed(1), 1)} km`],
  p: ['The Bode gives the gorge its name: Bodetal. It cut up to 280 m deep into the Harz here. Follow the water from below Treseburg to the edge of the mountains.', 'Die Bode gab dem Bodetal seinen Namen. Bis zu 280 m tief hat sie sich hier in den Harz eingeschnitten. Folgen Sie dem Wasser von unterhalb Treseburgs bis an den Rand der Berge.'],
  fly: ['Fly along the river', 'Den Fluss entlangfliegen'], stop: ['Stop', 'Anhalten'], all: ['All', 'Alle'], prev: ['Upstream', 'Flussauf'], next: ['Downstream', 'Flussab'], high: ['above sea level', 'über dem Meer'], prof: ['Height of the river from Treseburg to below Thale', 'Höhe des Flusses von Treseburg bis unterhalb von Thale'],
  note: ['Course, width, water level and banks come from the laser scan. The depth, the stones and the foam are assumed, and the speed of the water is worked out from slope and depth.', 'Lauf, Breite, Wasserstand und Ufer stammen aus dem Laserscan. Tiefe, Steine und Schaum sind angenommen, die Geschwindigkeit des Wassers ist aus Gefälle und Tiefe berechnet.']
};
const L = k => T[k][W.lang];

let box = null, pins = null, tags = [], stop = null, flight = null, here = 0; const v = new THREE.Vector3(), aim = new THREE.Vector3(), eye = new THREE.Vector3();
const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'bode.css'; const styled = new Promise(r => { css.onload = css.onerror = r; }); document.head.append(css); await styled;

/* ---------- height profile: distance along the river to the right, height upwards (20 times enlarged) ---------- */
const PW = 320, PH = 92, X = s => 4 + (s - FROM) / (TO - FROM) * (PW - 8), top = riverAt(FROM).y, low = riverAt(TO).y, Y = y => 24 + (top - y) / (top - low) * (PH - 40);
const curve = Array.from({ length: 161 }, (_, i) => { const s = FROM + (TO - FROM) * i / 160; return X(s).toFixed(1) + ' ' + Y(riverAt(s).y).toFixed(1); }).join('L');
const profile = () => `<svg class="prof" viewBox="0 0 ${PW} ${PH}" role="img" aria-label="${L('prof')}"><path class="below" d="M${curve}L${PW - 4} ${PH}L4 ${PH}Z"/><path class="run" d="M${curve}"/>${STOPS.map(o => `<circle data-stop="${o.id}" class="${o === stop ? 'on' : ''}" cx="${X(o.s).toFixed(1)}" cy="${Y(riverAt(o.s).y).toFixed(1)}" r="${o === stop ? 6.5 : 4.5}"><title>${o.n[W.lang]}</title></circle>`).join('')}<path id="bodeHere" d="M0 -6L4 -13H-4Z" transform="${mark()}"/><text x="4" y="10">${asl(FROM)} m</text><text x="${PW - 4}" y="${PH - 22}" text-anchor="end">${asl(TO)} m</text></svg>`;
const mark = () => `translate(${X(here).toFixed(1)} ${Y(riverAt(here).y).toFixed(1)})`;

function draw() {
  const l = W.lang, i = STOPS.indexOf(stop), y = box.scrollTop, fly = still ? '' : `<button data-fly>${L(flight ? 'stop' : 'fly')}</button>`;
  box.innerHTML = stop ? `<h2>${stop.n[l]}</h2><p class="big">${asl(stop.s)} m <small>${L('high')}</small></p>${taleLinks('bodetal-' + stop.id)}${profile()}<p>${stop.t[l]}</p>${notes(stop.more?.[l], stop.src)}<div class="row"><button class="alt" data-stop="${STOPS[i - 1]?.id || ''}" ${i ? '' : 'disabled'}>‹ ${L('prev')}</button><button data-stop="${STOPS[i + 1]?.id || ''}" ${i < STOPS.length - 1 ? '' : 'disabled'}>${L('next')} ›</button><button class="alt" data-stop="">${L('all')}</button></div>`
    : `<h2>${L('h')}</h2><p class="big">${L('big')}</p>${profile()}<p class="lead2">${L('p')}</p>${taleLinks('bodetal')}<div class="stops">${STOPS.map(o => `<button data-stop="${o.id}">${o.n[l]}</button>`).join('')}</div>${notes(L('note'), ['wbode', 'scan', 'osm'])}<div class="row">${fly}</div>`;
  box.scrollTop = flight ? y : 0; pins.innerHTML = STOPS.map(o => `<button class="tag" data-stop="${o.id}" ${o === stop ? 'aria-current="true"' : ''}>${o.n[l]}</button>`).join(''); tags = [...pins.children].map((el, i) => ({ el, o: STOPS[i], w: el.offsetWidth, h: el.offsetHeight })); size();
}
function make() {
  box = document.createElement('section'); box.id = 'bode'; box.tabIndex = -1; pins = document.createElement('div'); pins.id = 'bodePins'; stage.append(pins, box); folding(['bode'], size);
  const tap = e => { const b = e.target.closest('[data-stop],[data-fly]'); if (!b || b.disabled) return; if ('fly' in b.dataset) return flight ? halt() : start(); halt(true); open(b.dataset.stop); };
  box.addEventListener('click', tap); pins.addEventListener('click', e => { tap(e); if (folded()) box.querySelector('.folder')?.click(); });
  for (const n of ['pointerdown', 'wheel']) ren.domElement.addEventListener(n, () => { if (W.view === view && flight) halt(); }, { passive: true });
}
function open(id) { const h = id ? 'bodetal-' + id : 'bodetal'; try { history.pushState(null, '', '#' + h); } catch {} view.show(h, 2200); box.focus({ preventScroll: true }); }

/* ---------- camera ---------- */
const spot = (s, up, off, out) => { const p = riverAt(s), a = riverAt(s - 3), b = riverAt(s + 3), l = Math.hypot(b.x - a.x, b.z - a.z) || 1; out.set(p.x - (b.z - a.z) / l * off, p.y + up, p.z + (b.x - a.x) / l * off); out.y = Math.max(out.y, ground(out.x, out.z) + 4.2); return out; };
function look(o, ms) {
  const [s, up, off, t, h] = o.view, a = spot(s, up, off, new THREE.Vector3()), p = riverAt(t), b = new THREE.Vector3(p.x, p.y + h, p.z); light(b.x, b.z, Math.max(160, a.distanceTo(b) * 2)); travel(a, b, ms);
}
function travel(a, b, ms) { if (still || !ms) { cam.position.copy(a); ctl.target.copy(b); W.fly = null; } else W.fly = { a: cam.position.clone(), b: a, c: ctl.target.clone(), d: b, s: performance.now(), ms }; W.dirty = true; }
// The flight: along the smoothed course, slower through the narrow part with the Bodekessel
const smooth = (s, r, out) => { out.set(0, 0, 0); for (let i = -4; i <= 4; i++) { const p = riverAt(s + i * r / 4); out.x += p.x / 9; out.y += p.y / 9; out.z += p.z / 9; } return out; };
function start() { flight = { s: here > TO - 300 ? FROM : Math.max(FROM, here), lit: -1e9, ease: 0 }; W.fly = null; draw(); }
function halt(quiet) { if (!flight) return; flight = null; if (!quiet) draw(); }
function glide(dt) {
  const f = flight, tight = s => Math.max(0, 1 - Math.abs(s - 3382) / 420); f.s += dt * (52 - 34 * tight(f.s)); f.ease = Math.min(1, f.ease + dt / 2.5); if (f.s > TO - 60) { f.s = TO - 60; halt(); return; }
  const k = tight(f.s), up = 11 - 4 * k; smooth(f.s, 40 - 26 * k, eye); eye.y = Math.max(eye.y + up, ground(eye.x, eye.z) + 4.5); smooth(f.s + 90 - 40 * k, 34, aim); aim.y += 3; const q = f.ease < 1 ? .03 + .1 * f.ease : 1 - Math.exp(-dt * 5);
  cam.position.lerp(eye, q); ctl.target.lerp(aim, q); here = f.s; if (Math.abs(f.s - f.lit) > 220) { f.lit = f.s; const p = riverAt(f.s + 120); light(p.x, p.z, 420); } $('bodeHere')?.setAttribute('transform', mark()); W.dirty = true;
}

const view = {
  get live() { return !!flight; },
  show(h, ms) {
    if (!box) make(); flight = null; const old = stop; stop = STOPS.find(o => 'bodetal-' + o.id === h) || null; root.classList.add('bode'); outside(); today(true); land.year(2026, true, true); land.tags.children.forEach(s => { s.visible = false; }); here = stop ? stop.s : FROM; draw();
    if (stop) look(stop, ms && old ? Math.min(3600, 1200 + Math.abs(old.s - stop.s) * 1.2) : ms); else { light(-1000, 500, 900); const c = new THREE.Vector3(-1000, 60, 520); travel(c.clone().add(new THREE.Vector3(.72, .62, -.5).normalize().multiplyScalar(side() ? 1700 : 2100)), c, ms); }
  },
  hide() { root.classList.remove('bode'); flight = null; today(false); land.tags.children.forEach(s => { s.visible = true; }); },
  text: () => draw(), frame(_, dt) { if (flight) glide(dt); follow(0); },
  size(w, h) { const p = box.getBoundingClientRect(), s = stage.getBoundingClientRect(); if (side()) cam.setViewOffset(w, h, folded() ? 0 : -(p.right - s.left) / 2, 0, w, h); else cam.setViewOffset(w, h, 0, (s.bottom - p.top) / 2, w, h); },
  place() { // names of the places: nearest first, none on top of another, none behind a mountain
    const w = ren.domElement.clientWidth, h = ren.domElement.clientHeight, s = stage.getBoundingClientRect(), box2 = id => { const q = $(id).getBoundingClientRect(); return [q.left - s.left, q.top - s.top, q.right - s.left, q.bottom - s.top]; }, used = [box2('bode'), box2('tools')];
    for (const t of tags) { const p = riverAt(t.o.s); v.set(p.x, p.y + 12, p.z); t.d = v.distanceTo(cam.position); t.ok = t.d > 30 && (!stop || t.d < 700); if (t.d < 1200) for (let i = 1; i < 12 && t.ok; i++) { aim.lerpVectors(cam.position, v, i / 12); if (ground(aim.x, aim.z) > aim.y + 2) t.ok = false; } v.project(cam); t.x = (v.x + 1) / 2 * w; t.y = (1 - v.y) / 2 * h; t.ok &&= v.z < 1; }
    for (const t of [...tags].sort((a, b) => a.d - b.d)) { const up = 22, r = [t.x - t.w / 2 - 4, t.y - t.h - up, t.x + t.w / 2 + 4, t.y - up], ok = t.ok && t.o !== stop && r[0] > 0 && r[2] < w && r[1] > 0 && t.y < h && !used.some(u => r[0] < u[2] && r[2] > u[0] && r[1] < u[3] + 4 && r[3] > u[1] - 4); t.el.style.visibility = ok ? '' : 'hidden'; if (ok) { used.push(r); t.el.style.setProperty('--stem', up + 'px'); t.el.style.setProperty('--sx', '50%'); t.el.style.transform = `translate(${Math.round(t.x - t.w / 2)}px,${Math.round(t.y - t.h - up)}px)`; } }
  },
  about: () => `<h2>${L('h')}</h2><p>${L('note')}</p>${STOPS.filter(o => o.more).map(o => `<p><b>${o.n[W.lang]}:</b> ${o.more[W.lang]}</p>`).join('')}<ul>${items([...new Set(['osm', ...STOPS.flatMap(o => o.src)])])}</ul>`
};
export default view;
