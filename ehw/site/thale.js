// The general view of Thale as it is today, with its focus points. The town here is a light version: houses from their mapped
// outlines, and the same buildings as in the works (buildings.js) for those that still stand. The years, vehicles and halls to enter belong to app.js.
import * as THREE from './vendor/three.js';
import { B, UI } from './data.js';
import { items, notes } from './notes.js';
import { HOUSES, NEW, RAILS, WESTSIDE, CENTRE } from './geo.js';
import { ground } from './terrain.js';
import { settle } from './relief.js';
import { town, track } from './build.js';
import { replaced, STILL } from './station.js';
import { building, marks, SHEDS, shed } from './buildings.js';
import { $, scene, cam, land, light, W, goto, follow, outside, ren, size, ctl, moving } from './world.js';
import { TALES, talesAt, taleLinks, talePins } from './tales.js';
import { FOCUS } from './focus.js';
import { GROUPS, BEST, here, address } from './groups.js';
import { small, side, folded } from './phone.js';
import { life } from './mini.js';
import { glade } from './trees.js';

const T = {
  h: ['Thale in the Harz', 'Thale im Harz'], p: ['Start with one of these, choose a subject, or tap a name on the map.', 'Beginnen Sie hier, wählen Sie ein Thema oder tippen Sie auf einen Namen in der Karte.'], subjects: ['All subjects', 'Alle Themen'],
  hint: ['Drag to turn, scroll or pinch to zoom.', 'Ziehen zum Drehen, Scrollen oder Spreizen zum Zoomen.'],
  own: ['An independent project based on real data and sources, not a page of the town of Thale.', 'Ein unabhängiges Projekt auf Basis echter Daten und Quellen, keine Seite der Stadt Thale.'],
  colours: ['The colours are based on the town’s website.', 'Die Farben orientieren sich an der städtischen Website.'],
  villages: ['Villages', 'Ortsteile'], sights: ['Landmarks', 'Wahrzeichen'], all: ['All places', 'Alle Orte'], next: ['Next', 'Weiter'],
  mini: ['Little scenes', 'Kleine Szenen'], inside: ['In and around Thale', 'In und um Thale'], outside: ['In the villages', 'In den Ortsteilen'], stop: ['Scenes off', 'Szenen aus'], start: ['Scenes on', 'Szenen an'],
  now: ['Now', 'Heute'], then: ['Then', 'Früher'], both: ['Time', 'Zeit'],
  lead: ['This is an independent project. It is not a page of the town of Thale or of a museum and does not speak for them. It is based on real data and sources: official surveys, maps, statistics, old photos and published research. Where they say nothing, we estimated or assumed something. What is certain and what is not is said with each subject.',
    'Dies ist ein unabhängiges Projekt. Es ist keine Seite der Stadt Thale oder eines Museums und spricht nicht für sie. Grundlage sind echte Daten und Quellen: amtliche Vermessung, Karten, Statistiken, alte Fotos und veröffentlichte Forschung. Wo sie nichts sagen, haben wir geschätzt oder etwas angenommen. Was sicher ist und was nicht, steht beim jeweiligen Thema.'],
  aboutH: ['About this model', 'Über dieses Modell'],
  about: ['The general view shows Thale today. Heights come from laser scans, and houses, roads, river and railway follow mapped outlines. Heights and roof shapes of most houses come from the state survey’s 3D buildings. For houses it lacks, Thale itself uses the survey’s surface model of 2024, which is less exact; the rest is assumed, as all colours are. The widths of about two fifths of the streets, in the centre of Thale nearly four fifths, are measured on the state survey’s aerial images of 2014 to 2026; elsewhere the usual width for the kind of road is used. Lamps, centre lines and small bridges are assumed. So are the barriers at the level crossings, except at the Musestieg, where they are reported. Garden walls, hedges and fences appear where they are mapped, which is not everywhere. Just over half of the walls and hedges are measured by their shadows on aerial images of 2014 and 2016; the other heights, nearly all fences and all looks are assumed. In the woods the height of the trees is measured in the state survey’s surface model of August 2024, at one point in every 10 m near Thale and every 20 m further out. Their kind follows a satellite map of tree species of 2022, which can be wrong for single trees; other broadleaf trees than beech, oak, birch and alder are drawn as one of the first three. The ground is open where conifers were lost by August 2024, around the Bode gorge as found in aerial images, elsewhere where the satellite map shows a loss and the surface model no tree. Shapes and crown widths are assumed. The ironworks opens with its own notes on what is known and what is guessed. The traffic, the people, the steam and timber trains and the little scenes are invented.',
    'Die Übersicht zeigt Thale heute. Die Höhen stammen aus Laserscans, Häuser, Straßen, Fluss und Bahn folgen kartierten Umrissen. Höhen und Dachformen der meisten Häuser stammen aus den 3D-Gebäuden der Landesvermessung. Fehlt ein Haus dort, dient in Thale selbst deren Oberflächenmodell von 2024, das ungenauer ist; der Rest ist angenommen, ebenso alle Farben. Die Breite von rund zwei Fünfteln der Straßen, im Zentrum von Thale fast vier Fünfteln, ist auf Luftbildern der Landesvermessung von 2014 bis 2026 gemessen, anderswo gilt die übliche Breite der Straßenart. Laternen, Mittellinien und kleine Brücken sind angenommen. Das gilt auch für die Schranken an den Bahnübergängen, außer am Musestieg, wo sie belegt sind. Gartenmauern, Hecken und Zäune stehen dort, wo sie kartiert sind, und das ist nicht überall. Gut die Hälfte der Mauern und Hecken ist an ihren Schatten auf Luftbildern von 2014 und 2016 gemessen. Die übrigen Höhen, fast alle Zäune und das Aussehen sind angenommen. Im Wald ist die Höhe der Bäume im Oberflächenmodell des Landes vom August 2024 gemessen, nahe Thale an einem Punkt je 10 m, weiter draußen je 20 m. Ihre Art folgt einer Satellitenkarte der Baumarten von 2022, die bei einzelnen Bäumen falsch liegen kann. Andere Laubbäume als Buche, Eiche, Birke und Erle sind als eine der ersten drei gezeichnet. Der Boden ist offen, wo bis August 2024 Nadelbäume verschwunden sind: rund um das Bodetal nach Luftbildern, sonst dort, wo die Satellitenkarte einen Verlust und das Oberflächenmodell keinen Baum zeigt. Formen und Kronenbreiten sind angenommen. Das Eisenhüttenwerk hat eigene Hinweise, was belegt ist und was geschätzt. Verkehr, Menschen, Dampfzug, Holzzug und die kleinen Szenen sind ausgedacht.']
};
const L = k => T[k][W.lang], places = FOCUS.filter(f => !f.load);
let open = null, was = null, tags = [], go = () => {};
export const onGo = f => { go = f; };

let base = null; // built when the general view is first shown, so that a link into the works does not wait for it
function build(step = f => f()) { // step: runs a part now, or puts it on the list in world.js
  base = new THREE.Group(); scene.add(base); const m = c => new THREE.MeshStandardMaterial({ color: c, roughness: 1 }), middle = (P, k) => P.reduce((s, p) => s + p[k], 0) / P.length;
  const put = (o, years) => { o.userData.years = years; base.add(o); }; // years: used by the start page, which shows the works in other years too
  step(() => { base.add(settle(town(HOUSES.filter(P => Math.hypot(middle(P, 0) - 485, middle(P, 1) + 580) > 45 && !replaced(P)), m(0xe8dfcc), m(0x9b5a45), ground))); put(settle(town([...NEW, ...WESTSIDE, ...CENTRE], m(0xe8dfcc), m(0x9b5a45), ground)), [2001, 2026]); }); // the one left out is the powder metallurgy hall
  for (const b of B) if (b.y[1] >= 2026) step(() => put(building(b), b.y));
  for (const s of SHEDS) if (s[8] >= 2026) step(() => put(shed(s), s.slice(7)));
  step(() => { const o = marks(); base.add(o.church, o.tower); });
  for (const l of RAILS.filter((_, i) => STILL.includes(i)).map(l => l.filter(p => p[0] < 1700))) if (l.length > 1) base.add(settle(track(l, ground)));
}

export const today = (on, step) => { if (on && !base) build(step); if (base) base.visible = on; return base; }; // the town of today, for focus points that need it

const list = (a, g) => `<div class="list">${a.map(f => `<button data-go="${address(f)}">${g?.when.size ? `<span class="when">${g.when.get(f)?.[W.lang] || ''}</span>` : ''}<b>${f.n[W.lang]}</b>${g?.when.size || f.mini ? '' : `<small>${f.sub[W.lang]}</small>`}</button>`).join('')}</div>`;
// The lists of one use case. The towns are split into landmarks and villages
const parts = g => g.id === 'towns' ? `<h3>${L('sights')}</h3>${list(g.list.filter(f => !f.village))}<h3>${L('villages')}</h3>${list(g.list.filter(f => f.village))}<div class="row"><button data-go="mini">${L('mini')}</button></div>` : g.id === 'mini' ? `<h3>${L('inside')}</h3>${list(g.list.filter(f => !f.out))}<h3>${L('outside')}</h3>${list(g.list.filter(f => f.out))}` : list(g.list, g);
function draw() {
  const p = $('home'), l = W.lang, g = here.g, near = g ? g.list : places, shown = was ? [open] : [...g ? g.list : FOCUS.filter(f => !f.mini), ...talePins(open ? talesAt(open.id) : g ? [] : TALES)];
  const o = was || open; // was: the place as it may have looked long ago, with a switch between then and now
  p.innerHTML = open ? `<h2>${open.n[l]}</h2>${open.past ? `<div class="then" role="group" aria-label="${L('both')}">${[['then', open.past.id, !!was], ['now', open.id, !was]].map(([k, id, on]) => `<button data-go="${id}" aria-pressed="${on}">${L(k)}</button>`).join('')}</div>` : ''}<p class="big">${o.k[l]}</p>${was ? '' : taleLinks(open.id)}<p>${o.t[l]}</p>${o.mini ? `<p class="meta">${o.real[l]}</p>` : notes(o.real[l], o.s)}<div class="row">${[open.tour || []].flat(Array.isArray(open.tour?.[0]) ? 1 : 0).filter(e => e.length).map(([go, n], i) => `<button ${i ? 'class="alt" ' : ''}data-go="${go}">${n[l]}</button>`).join('')}<button ${open.tour ? 'class="alt" ' : ''}data-go="${address(near[(near.indexOf(open) + 1) % near.length])}">${L('next')} ›</button><button class="alt" data-go="${g ? g.id : 'map'}">${g ? g.n[l] : L('all')}</button></div>`
    : g ? `<h2>${g.n[l]}</h2><p class="intro">${g.p[l]}</p>${parts(g)}<div class="row">${g.quiet ? `<button class="alt" data-life>${L(life.on ? 'stop' : 'start')}</button>` : ''}<button class="alt" data-go="map">${L('all')}</button></div>`
    : `<h2>${L('h')}</h2><p class="intro">${L('p')}</p><div class="list best">${BEST.map(([a, n, t]) => `<button data-go="${a}"><b>${n[l]}</b><small>${t[l]}</small></button>`).join('')}</div><h3>${L('subjects')}</h3><div class="subjects">${GROUPS.filter(g => !g.quiet).map(g => `<button class="alt" data-go="${g.id}">${g.n[l]}</button>`).join('')}</div><p class="meta hint drag">${L('hint')}</p><p class="meta hint own">${L('own')}</p>`;
  p.scrollTop = 0; $('pins').innerHTML = shown.map(f => `<button class="tag${f.told ? ' told' : ''}" data-go="${address(f)}" ${f === open ? 'aria-current="true"' : ''}>${f.n[l]}</button>`).join('');
  tags = [...$('pins').children].map((el, i) => ({ el, f: shown[i], w: el.offsetWidth, h: el.offsetHeight })); size();
}
$('home').addEventListener('click', e => { if (e.target.closest('[data-life]')) { life.on = !life.on; draw(); W.dirty = true; $('home').querySelector('[data-life]').focus(); } });
for (const id of ['home', 'pins']) $(id).onclick = e => { const b = e.target.closest('[data-go]'); if (b) { go(b.dataset.go); if (id === 'home') $('home').focus(); } };

const v = new THREE.Vector3(), held = new THREE.Vector3(); let ride = null, line = null;
let cleared = false; const clearing = l => { if (l || cleared) glade(l || []); cleared = !!l; }; // trees that would stand between the camera and a scene
// A scene that travels takes the camera along, until somebody moves the map by hand; its line changes with the story
function along(dt) {
  const a = moving.small.scenes.find(s => s.p.id === open.id)?.act; if (!a?.eye) return; if (ride === null) { a.begin(); ride = true; line = null; held.copy(ctl.target); return; }
  const s = a.say(); if (s && s !== line) { line = s; $('home').querySelector('.big').textContent = s[W.lang]; }
  if (W.fly) { held.copy(ctl.target); return; } if (held.distanceTo(ctl.target) > 4) ride = false; if (!ride) return; v.copy(a.eye()).sub(ctl.target).multiplyScalar(1 - Math.exp(-2.2 * dt)); ctl.target.add(v); cam.position.add(v); held.copy(ctl.target);
}
export default {
  show(h, ms) {
    const before = open; ride = null; clearing(places.find(f => f.id === h || f.past?.id === h)?.glade); open = places.find(f => f.id === h || f.past?.id === h) || null; const same = ms && open?.past && open === before; was = open?.past?.id === h ? open.past : null;
    if (open?.mini) life.on = true; if (!base) build(); base.visible = !was; outside(); land.year(was ? was.y : 2026, true, true); land.tags.children.forEach(s => { s.visible = !FOCUS.some(f => f.tag && s.name.startsWith(f.tag)); });
    draw(); if (same) { W.dirty = true; } /* then and now from the same spot */ else if (open) { const [dir, far, to = open.at] = !side() && open.tall || open.view, [x, z] = to; /* a view can look at another point than the middle */ light(x, z, open.wide || 900); goto(x, ground(x, z) + (open.lift || 0), z, dir, far, ms); } else if (here.g) { const [x, z] = here.g.at; light(x, z, 1500); goto(x, ground(x, z), z, ...(side() ? here.g.view : here.g.tall), ms); } else { light(-250, 150, 1500); goto(...(side() ? [-420, 60, 420, [.62, .42, -.72], 3600] : [-520, 60, 620, [.62, .5, -.72], 3300]), ms); }
  },
  hide() { clearing(); base.visible = false; if (was) land.year(2026, true, true); open = was = null; land.tags.children.forEach(s => { s.visible = true; }); },
  text: draw, frame(_, dt) { if (open?.rides && !was) along(dt); follow(0); },
  about: () => `<h2>${L('aboutH')}</h2><p><b>${L('lead')}</b></p><p>${L('about')}</p><p>${L('colours')}</p><p>${UI.aboutP[W.lang].at(-1)}</p><ul>${items([...new Set(['osm', 'stadt', ...places.flatMap(f => f.s)])])}</ul>`,
  size(w, h) { const p = $('home').getBoundingClientRect(), s = $('stage').getBoundingClientRect(); if (side()) cam.setViewOffset(w, h, folded() ? 0 : -(p.right - s.left) / 2, 0, w, h); else cam.setViewOffset(w, h, 0, (s.bottom - p.top) / 2, w, h); },
  place() { // labels: nearest first, moved up where two would overlap
    const w = ren.domElement.clientWidth, h = ren.domElement.clientHeight, s = $('stage').getBoundingClientRect(), box = id => { const q = $(id).getBoundingClientRect(); return [q.left - s.left, q.top - s.top, q.right - s.left, q.bottom - s.top]; }, used = [box('home'), box('tools')], gap = small() ? 9 : 3;
    for (const t of tags) { const [x, z] = t.f.at; v.set(x, ground(x, z) + t.f.up, z); t.d = v.distanceTo(cam.position); v.project(cam); t.x = (v.x + 1) / 2 * w; t.y = (1 - v.y) / 2 * h; t.ok = v.z < 1; }
    for (const t of [...tags].sort((a, b) => (b.f === open) - (a.f === open) || (!open && !!a.f.told - !!b.f.told) || a.d - b.d)) { let r, up, dx, ok = false; for (let i = 0; i < 48 && !ok; i++) { up = 8 + Math.floor(i / 3) * 12; dx = [0, -.4, .4][i % 3] * t.w; r = [t.x + dx - t.w / 2 - 3, t.y - t.h - up, t.x + dx + t.w / 2 + 3, t.y - up]; ok = t.ok && r[0] > 0 && r[2] < w && r[1] > 0 && t.y < h && !used.some(u => r[0] < u[2] && r[2] > u[0] && r[1] < u[3] + gap && r[3] > u[1] - gap); }
      t.el.style.visibility = ok ? '' : 'hidden'; t.el.style.zIndex = 99999 - Math.round(t.d); if (ok) { used.push(r); t.el.style.setProperty('--stem', up + 'px'); t.el.style.setProperty('--sx', `calc(50% - ${Math.round(dx)}px)`); t.el.style.transform = `translate(${Math.round(t.x + dx - t.w / 2)}px,${Math.round(t.y - t.h - up)}px)`; } }
  }
};
