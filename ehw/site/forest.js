// Focus point "Forest change": single trees around the Bode gorge and Hexentanzplatz, found in aerial images of five dates.
// The data is written by forest/page.py; how the trees were found and how reliable that is stands in forest/README.md.
import * as THREE from './vendor/three.js';
import { SRC } from './data.js';
import { items } from './notes.js';
import { ground } from './terrain.js';
import { forest, fell } from './trees.js';
import { fetchWoods, kindAt } from './woods-map.js';
import { $, stage, scene, cam, land, wide, light, W, goto, follow, outside, root, size } from './world.js';
import { today } from './thale.js';
import { FOCUS } from './focus.js';
import { clear as built } from './sights-plan.js';
import { side, small, folding, folded } from './phone.js';
import { sapling, outlook, FUTURE } from './forest-future.js';
import { COUNTS, TO, BACK, TREES, GROUND } from './forest-data.js';

Object.assign(SRC, {
  survey: ['Aerial images, surface and ground heights: © GeoBasis-DE / LVermGeo ST, dl-de/by-2-0, edited', 'https://www.lvermgeo.sachsen-anhalt.de/de/gdp-open-data.html'],
  dlrharz: ['DLR: Canopy cover loss in the Harz mountains 2017–2024', 'https://www.dlr.de/en/latest/news/2025/satellite-data-for-germanys-forests-in-distress/canopy-cover-loss-in-the-harz-mountains-2017-2024'],
  wiewaka: ['NW-FVA: Wiederbewaldung 17 years after the storm Kyrill, final report (German, PDF)', 'https://www.nw-fva.de/fileadmin/nwfva/news/termine/pdf/Abschlussbericht_WieWaKa.pdf'],
  keidel: ['NW-FVA: Regeneration of a spruce wood in the high Harz, 2008 (German, PDF)', 'https://www.nw-fva.de/fileadmin/nwfva/publikationen/pdf/keidel_2008_regeneration_eines.pdf'],
  fvabirke: ['FVA Baden-Württemberg: growing birch, 2009 (German)', 'https://www.waldwissen.net/de/waldwirtschaft/waldbau/bestandespflege/herausforderungen-mit-der-sand-birke'],
  tables: ['NW-FVA: yield tables for oak, beech and spruce, Albert et al. 2021, CC BY 4.0 (German)', 'https://zenodo.org/record/6343907'],
  lwfbirke: ['LWF Bavaria: height growth of silver birch, second national forest inventory (German, PDF)', 'https://lwf.bayern.de/mam/cms04/waldbau/dateien/a95_zum_hoehenwachstum_der_sandbirke_bf_gesch.pdf'],
  potterf: ['Potterf et al. 2026: tree regeneration after the disturbances of 2018 to 2020 in Central Europe (PDF)', 'https://depts.washington.edu/bjhlab/wordpress/wp-content/uploads/2026/02/Potterf_etal_2026_GCB_tree-regen-after-unprecedented-disturbances-C-Europe.pdf'],
  method: ['GitHub: method, test plots and tree list', 'https://github.com/DHoffmannOVGU/thale3d/tree/main/forest']
});

const YEARS = [2014, 2016, 2018, 2024, ...FUTURE] /* the last ones are a projection, see forest-future.js */, LOST = [0, COUNTS.gone16, COUNTS.gone16 + COUNTS.gone18, COUNTS.gone16 + COUNTS.gone18 + COUNTS.gone24], C = { lost: '#c2187a', young: '#7fb03a', bare: '#d0b483', low: '#a9cf5c', mid: '#5f9e2f', high: '#1f6b3a', top: '#0c3a20' };
const T = {
  h: ['Forest change', 'Waldwandel'], when: [['March 2014', 'April 2016', 'April 2018', 'August 2024'], ['März 2014', 'April 2016', 'April 2018', 'August 2024']], year: ['Year', 'Jahr'],
  gone: ['conifers gone since 2014', 'Nadelbäume verschwunden seit 2014'], start: ['conifers here that are gone today', 'Nadelbäume hier, die heute fehlen'],
  t: [['The high ground above the gorge is covered with conifers, mostly in dense stands. This is the first of the aerial images compared here.',
    'Few conifers have lost their green crowns so far, most of them in small groups.',
    'The large stands are still there. This is the last image before the great loss.',
    'Whole stands on the high ground are gone. About 44 ha are cleared, and 17 ha of them had growth 1 to 5 m high.'],
  ['Auf der Höhe über der Schlucht stehen Nadelbäume, meist in dichten Beständen. Dies ist das erste der hier verglichenen Luftbilder.',
    'Bisher haben wenige Nadelbäume ihre grüne Krone verloren, die meisten in kleinen Gruppen.',
    'Die großen Bestände stehen noch. Dies ist das letzte Bild vor dem großen Verlust.',
    'Ganze Bestände auf der Höhe sind verschwunden. Etwa 44 ha sind kahl geworden, auf 17 ha davon wuchs es wieder 1 bis 5 m hoch.']],
  mark: ['Mark lost trees', 'Verlorene Bäume markieren'], lost: ['Lost conifer', 'Verlorener Nadelbaum'], young: ['Growing back, 1 to 5 m', 'Wächst nach, 1 bis 5 m'], bare: ['Cleared, still low', 'Kahl, noch niedrig'],
  view: ['View', 'Ansicht'], grown: ['New growth', 'Neues Grün'], losses: ['Losses', 'Verluste'], ha: ['About 33 ha', 'Etwa 33 ha'], again: ['of the 44 ha cleared were green again', 'der 44 ha Kahlfläche waren wieder grün'],
  g: ['On 17 ha plants were already 1 to 5 m high, on almost 3 ha of that more than 2 m. Around it about 250 ha of wood still stand, at least eight tenths of it broadleaf trees or larches.',
    'Auf 17 ha standen schon 1 bis 5 m hohe Pflanzen, auf fast 3 ha davon über 2 m hohe. Ringsum stehen noch etwa 250 ha Wald, mindestens acht Zehntel davon Laubbäume oder Lärchen.'],
  dry: ['Not green yet', 'Noch nicht grün'], low: ['Green, up to 1 m', 'Grün, bis 1 m'], mid: ['1 to 2 m high', '1 bis 2 m hoch'], high: ['Above 2 m', 'Über 2 m'],
  sureG: ['The images show how green and how high it is, not which plants grow. Tall grass and brambles count too.', 'Die Bilder zeigen, wie grün und wie hoch es ist, aber nicht, welche Pflanzen wachsen. Hohes Gras und Brombeeren zählen mit.'],
  sure: ['Lost conifers are reliable: 292 of 306 marked by eye were found. Standing trees are only roughly right, above all in the gorge.', 'Verlorene Nadelbäume sind verlässlich: 292 von 306 mit dem Auge markierten wurden gefunden. Stehende Bäume stimmen nur ungefähr, vor allem in der Schlucht.'],
  proj: ['Projection, not measured', 'Projektion, nicht gemessen'], speed: ['Growth', 'Wachstum'], speeds: [['Slow', 'Middle', 'Fast'], ['Langsam', 'Mittel', 'Schnell']], about: ['About ', 'Etwa '], tall: ['typical height of the young trees', 'typische Höhe der jungen Bäume'],
  f: [(a, b, m) => `This is how the cleared ground may look if it grows as comparable woods did. On about ${a} of the 44 ha young trees would be over ${m[0]} m high, on ${b} ha over ${m[1]} m.`,
    (a, b, m) => `So könnten die Kahlflächen aussehen, wenn es wächst wie in vergleichbaren Wäldern. Auf etwa ${a} der 44 ha wären junge Bäume über ${m[0]} m hoch, auf ${b} ha über ${m[1]} m.`],
  later: [['Slow: poor ground.', 'Middle: average ground for spruce and beech, good ground for oak.', 'Fast: very good ground.'], ['Langsam: schwacher Boden.', 'Mittel: mittlerer Boden für Fichte und Buche, guter für Eiche.', 'Schnell: sehr guter Boden.']],
  far: ['The further ahead, the less certain. The height tables behind this are meant for about 20 years.', 'Je weiter voraus, desto unsicherer. Die Höhentafeln dahinter sind für etwa 20 Jahre gedacht.'],
  why: [['Slow: as where deer browse the young trees.', 'Middle: as measured in and near the Harz 17 years after a storm.', 'Fast: as birch on good ground.'], ['Langsam: wie dort, wo Wild die jungen Bäume verbeißt.', 'Mittel: wie im Harz und in der Nähe 17 Jahre nach einem Sturm gemessen.', 'Schnell: wie Birken auf gutem Boden.']],
  f0: ['Without trees', 'Ohne Bäume'], f1: ['Up to 2 m', 'Bis 2 m'], f2: ['2 to 5 m', '2 bis 5 m'], f3: ['Above 5 m', 'Über 5 m'], f4: ['5 to 10 m', '5 bis 10 m'], f5: ['Above 10 m', 'Über 10 m'],
  sureF: ['Kinds and places of the young trees are assumed. The old wood is shown as in 2024. New droughts, storms or beetles are not included.', 'Arten und Plätze der jungen Bäume sind angenommen. Der alte Wald steht da wie 2024. Neue Dürren, Stürme oder Käfer sind nicht eingerechnet.'],
  how: ['How we know this, step by step', 'Woher wir das wissen, Schritt für Schritt'], map: ['‹ Back to the years', '‹ Zurück zu den Jahren'], story: ['How we know this', 'Woher wir das wissen'],
  more: ['All details and sources', 'Alle Details und Quellen'], aboutH: ['About the forest map', 'Über die Waldkarte']
};
const L = k => T[k][W.lang], esc = s => s.replace(/&/g, '&amp;'), num = n => (Math.round(n / 10) * 10).toLocaleString(W.lang ? 'de' : 'en');

// ---- trees and cleared ground
const bytes = async s => new Response(new Blob([Uint8Array.from(atob(s), c => c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer();
const [trees, cells] = await Promise.all([...[TREES, GROUND].map(async s => new Int16Array(await bytes(s))), fetchWoods()]), put = (m, a, b) => m.map(r => r[0] + r[1] * a + r[2] * b);
let story, how = -1; // forest-story.js once it is needed, and its step; -1: the years are shown
let all, leaves, needles, lost, cleared, mapped, now = 3, mark = true, grow = true, speed = 1, box; // grow: the new growth is shown for 2024, else the losses
function build() {
  all = new THREE.Group(); all.name = 'forest'; const N = trees.length / 4, hash = i => (Math.imul(i, 2654435761) >>> 0) / 4294967296, sets = {}; let i = 0;
  for (const k in COUNTS) for (sets[k] = []; sets[k].length < COUNTS[k]; i++) sets[k].push([trees[i] / 10, trees[N + i] / 10, trees[2 * N + i] / 10, trees[3 * N + i] / 10, hash(i + 1)]);
  const free = t => !built(t[0], t[1]); // not inside the buildings that are modelled one by one
  const wood = (l, kind, wide) => forest(l.map(t => [t[0], t[1], t[2], kind(t), wide(t)]), ground, { size: 500, shadow: !small() }), fir = () => 'spruce', seen = (t, may, or) => { const k = kindAt(t[0], t[1]); return may.includes(k) ? k : or; }, slim = t => Math.min(t[2] * .36, t[3] || 4.6);
  leaves = wood(sets.leaf.filter(free), t => seen(t, ['beech', 'oak', 'birch', 'alder', 'larch'], t[4] < .55 ? 'oak' : 'beech'), t => Math.max(2.5, Math.min(t[3], t[2] * .95))); needles = wood(sets.needle.filter(free), t => seen(t, ['spruce', 'pine'], 'spruce'), slim); all.add(leaves, needles); // broadleaf or conifer comes from the aerial images, the kind from the satellite map where it agrees
  const stems = new THREE.InstancedMesh(new THREE.CylinderGeometry(.08, .28, 1, 5).translate(0, .5, 0), new THREE.MeshStandardMaterial({ color: 0x9a9285, roughness: 1 }), sets.dead.length), m = new THREE.Matrix4(); // dead, still standing
  sets.dead.forEach(([x, z, h], j) => stems.setMatrixAt(j, m.makeScale(1, h, 1).setPosition(x, ground(x, z), z))); stems.castShadow = true; stems.computeBoundingSphere(); all.add(stems);
  lost = ['gone16', 'gone18', 'gone24'].map((k, j) => { const g = wood(sets[k], fir, slim); g.userData.until = j; all.add(g); return g; }); // shown up to this date
  const P = [], pt = new THREE.BufferGeometry(), dots = new THREE.PointsMaterial({ color: C.lost, size: 3.2, map: disc(), alphaTest: .4, toneMapped: false, fog: false });
  dots.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <logdepthbuf_vertex>', `gl_PointSize=max(gl_PointSize,${(2.4 * Math.min(devicePixelRatio, 2)).toFixed(1)});\n#include <logdepthbuf_vertex>`); }; // never smaller than this, so that single trees stay visible from afar
  lost.dots = ['gone16', 'gone18', 'gone24'].flatMap(k => sets[k]);
  for (const [x, z] of lost.dots) P.push(x, ground(x, z) + 1.6, z); pt.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); lost.dots = new THREE.Points(pt, dots); all.add(lost.dots);
  cleared = patches(); all.add(cleared); scene.add(all);
}
function disc() { const c = document.createElement('canvas'), q = c.getContext('2d'); c.width = c.height = 32; q.fillStyle = '#fff'; q.arc(16, 16, 15, 0, 7); q.fill(); const t = new THREE.CanvasTexture(c); t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return t; }
const mix = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), Math.min(1, t));
const PAINT = [(young) => mix(C.bare, C.young, young / 70), (young, green, high) => high > 40 ? new THREE.Color(C.high) : young > 50 ? new THREE.Color(C.mid) : mix(C.bare, C.low, green < 50 ? 0 : 1)]; // losses, new growth
function patches() { // squares of 5 m, coloured by what grew on each in 2024 (shares in percent)
  const n = cells.length / 6, P = new Float32Array(n * 12), K = PAINT.map(() => new Float32Array(n * 12)), I = [];
  for (let i = 0; i < n; i++) { const e = cells[i] * 5, h = cells[n + i] * 5; const c = PAINT.map(f => f(cells[2 * n + i], cells[3 * n + i], cells[4 * n + i])); [[0, 0], [5, 0], [5, 5], [0, 5]].forEach(([u, v], k) => { const [x, z] = put(TO, e + u, h + v); P.set([x, ground(x, z) + .5, z], i * 12 + k * 3); K.forEach((a, j) => a.set([c[j].r, c[j].g, c[j].b], i * 12 + k * 3)); }); const p = i * 4; I.push(p, p + 1, p + 2, p, p + 2, p + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); const paint = K.map(a => new THREE.BufferAttribute(a, 3)); g.setAttribute('color', paint[0]); g.setIndex(I); g.computeVertexNormals();
  const o = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); o.receiveShadow = true; o.paint = i => g.setAttribute('color', paint[i]);
  o.future = (s, y) => { const id = y + '-' + s; // 2030 and later: coloured by the projected height, blended at the corners that squares share
    if (!paint[id]) { const a = new Float32Array(n * 12), c = new THREE.Color(), sum = new Map(), at = (i, k) => (cells[i] + (k === 1 || k === 2)) * 1000 + cells[n + i] + (k > 1);
      ahead(s, y).H.forEach((h, i) => { c.set(h > 10 ? C.top : h > 5 ? C.high : h > 2 ? C.mid : h ? C.low : C.bare); for (let k = 0; k < 4; k++) { const q = at(i, k), m = sum.get(q) || [0, 0, 0, 0]; m[0] += c.r; m[1] += c.g; m[2] += c.b; m[3]++; sum.set(q, m); } });
      for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { const [r, g, b, m] = sum.get(at(i, k)); a.set([r / m, g / m, b / m], i * 12 + k * 3); } paint[id] = new THREE.BufferAttribute(a, 3); }
    g.setAttribute('color', paint[id]);
  }; return o;
}
// The projected young trees, made when they are asked for; only one set is kept. One drawn tree stands for several.
const views = {}, ahead = (s, y = 2030) => views[y + '-' + s] ||= outlook(cells, s, y); let young = null;
function future(s, y) {
  const id = y + '-' + s; if (young?.name === id) return; if (young) fell(young); const n = cells.length / 6, l = [];
  for (let i = 0; i < n; i++) for (let k = 0; k < (small() ? 1 : 2); k++) { const t = sapling(cells, i, k, s, y); if (!t) continue; const [x, z] = put(TO, cells[i] * 5 + t.u, cells[n + i] * 5 + t.v); if (!built(x, z)) l.push([x, z, t.h, t.kind, Math.min(t.h * (t.kind === 'spruce' ? .5 : .75), 2 + t.h * .22)]); }
  young = forest(l, ground, { size: 500, shadow: !small() }); young.name = id; all.add(young);
}
// The landscape has its own trees, placed by land cover. Inside the square they give way to the measured ones.
function clear(on) {
  if (on) { mapped ||= []; land.g.traverse(o => { const a = o.geometry?.attributes.aP; if (!a || mapped.some(m => m[0] === a)) return; // the woods can be planted while this view is open
    const list = []; for (let i = 0; i < a.count; i++) { const [e, n] = put(BACK, a.getX(i), a.getZ(i)); if (e > 0 && e < 2000 && n > 0 && n < 2000) list.push([i, a.getY(i), a.getW(i)]); } if (list.length) mapped.push([a, list]); }); }
  for (const [a, list] of mapped || []) { for (const [i, y, h] of list) { a.setY(i, on ? -1e5 : y); a.setW(i, on ? 0 : h); } a.needsUpdate = true; }
}

// ---- panel
const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'forest.css'; const styled = new Promise(r => { css.onload = css.onerror = r; }); document.head.append(css); await styled; // the camera is set by the size of the panel
const address = () => { try { history.replaceState(null, '', '#forest-' + (how >= 0 ? 'how' + (how ? '-' + (how + 1) : '') : now === 3 && grow ? 'growth' : YEARS[now])); } catch {} };
function make() {
  box = document.createElement('section'); box.id = 'woods'; box.tabIndex = -1; box.setAttribute('aria-live', 'polite'); stage.append(box); folding(['woods'], size);
  box.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.h) { tell(+b.dataset.h); return; } if (b.dataset.y) { now = +b.dataset.y; address(); } else if (b.dataset.s) speed = +b.dataset.s; else if (b.dataset.v) { grow = b.dataset.v === '1'; address(); } else if ('mark' in b.dataset) mark = !mark; else { $('tAbout').click(); return; } const key = b.dataset.y ? `[data-y="${now}"]` : b.dataset.s ? `[data-s="${speed}"]` : b.dataset.v ? `[data-v="${b.dataset.v}"]` : '[data-mark]'; draw(); box.querySelector(key)?.focus(); });
}
// The story behind the results: step i, or -1 for back to the years
async function tell(i, ms, quiet) { // quiet: opened by its address, so nothing takes the focus
  if (i >= 0) try { story ||= await import('./forest-story.js'); } catch (e) { console.error(e); return; }
  const was = how; if (!root.classList.contains('woods')) return; how = i < 0 ? -1 : Math.min(i, story.LAST); address(); draw();
  if (how < 0) { overview(ms); box.querySelector('[data-h]')?.focus({ preventScroll: true }); return; }
  if (was < 0 || !story.same(was, how)) story.fly(how, ms); if (!quiet) (box.querySelector(`.fnav [data-go="${how >= was ? 'next' : 'back'}"]:not(:disabled)`) || box.querySelector('.fnav button:not(:disabled)')).focus({ preventScroll: true });
}
const overview = ms => goto(...(side() ? [-1950, 230, 1150, [-.45, .62, .75], 2100] : [-1950, 230, 1150, [-.45, .8, .75], 1900]), ms);
// What stands on the map. m: leaf, needle (standing trees), lost (index of the date up to which lost conifers stand), dots (2: larger), cells (0 losses, 1 new growth, from 2030 on the projection), speed
function stand(m) {
  leaves.visible = !!m.leaf; needles.visible = !!m.needle; lost.forEach(g => { g.visible = m.lost !== undefined && m.lost <= g.userData.until; }); lost.dots.visible = !!m.dots; lost.dots.material.size = m.dots === 2 ? 6 : 3.2; cleared.visible = m.cells !== undefined;
  const before = m.lost !== undefined && m.lost < 3; land.lost(before); wide.lost(before); // around the square the lost conifers stand again too
  if (m.cells >= 2030) { cleared.future(m.speed, m.cells); future(m.speed, m.cells); } else if (cleared.visible) cleared.paint(m.cells); if (young) young.visible = m.cells >= 2030;
  box.scrollTop = 0; size(); W.dirty = true; light(-1950, 950, 1500); story?.show(how, all);
}
function draw() {
  box.classList.toggle('tale', how >= 0);
  if (how >= 0) {
    box.innerHTML = `<button class="fback" data-h="-1">${L('map')}</button><h2>${L('story')}</h2>${story.html(how, ahead)}<button class="alt" data-more>${L('more')}</button>`;
    const m = story.map(how); stand({ ...m, lost: m.lost ? 2 : undefined, speed: 1 }); return;
  }
  const next = now >= 4, y = YEARS[now], o = next && ahead(speed, y), over = y > 2030 ? [5, 10] : [2, 5], ha = m => Math.round(44.5 * o.over(m)), last = now === 3, fresh = last && grow, key = (...l) => `<div class="wk">${l.map(([k, t]) => `<span><i class="${k}" style="background:${C[k]}"></i>${L(t || k)}</span>`).join('')}</div>`;
  box.innerHTML = `<h2>${L('h')}</h2><div class="wy years" role="group" aria-label="${L('year')}">${YEARS.map((y, i) => `<button data-y="${i}"${i >= 4 ? ' class="soon"' : ''} aria-pressed="${i === now}">${y}</button>`).join('')}</div>
    ${next ? `<p class="proj">${L('proj')}</p><div class="wy wv" role="group" aria-label="${L('speed')}">${L('speeds').map((t, i) => `<button data-s="${i}" aria-pressed="${i === speed}">${t}</button>`).join('')}</div>
    <p class="big">${L('about')}${Math.round(o.typical)} m</p><p class="lead">${L('tall')}</p><p class="wt"><b>${W.lang ? 'Sommer' : 'Summer'} ${y}.</b> ${L('f')(ha(over[0]), ha(over[1]), over)}</p>${y > 2030 ? key(['top', 'f5'], ['high', 'f4'], ['mid', 'f2'], ['bare', 'f0']) : key(['high', 'f3'], ['mid', 'f2'], ['low', 'f1'], ['bare', 'f0'])}<p class="wt">${L(y > 2030 ? 'later' : 'why')[speed]}${y > 2030 ? ' ' + L('far') : ''}</p>` : `
    ${last ? `<div class="wy wv" role="group" aria-label="${L('view')}">${['losses', 'grown'].map((k, i) => `<button data-v="${i}" aria-pressed="${!!i === grow}">${L(k)}</button>`).join('')}</div>` : ''}
    <p class="big">${fresh ? L('ha') : num(LOST[now || 3])}</p><p class="lead">${fresh ? L('again') : now ? L('gone') : L('start')}</p><p class="wt"><b>${L('when')[now]}.</b> ${fresh ? L('g') : L('t')[now]}</p>
    ${fresh ? key(['high'], ['mid'], ['low'], ['bare', 'dry']) : last ? key(['lost'], ['young'], ['bare']) + `<button class="alt" data-mark aria-pressed="${mark}">${L('mark')}</button>` : ''}`}
    <p class="meta">${L(next ? 'sureF' : fresh ? 'sureG' : 'sure')}</p><button class="alt" data-h="0">${L('how')}</button>`;
  stand({ leaf: 1, needle: 1, lost: now, dots: last && mark && !grow, cells: next ? y : last ? +grow : undefined, speed });
}

export default {
  show(h, ms) {
    if (!box) make(); if (!all) build(); how = -1; const y = YEARS.indexOf(+h.split('-')[1]); if (y >= 0) now = y; if (y === 3) grow = false; if (h === 'forest-growth') { now = 3; grow = true; }
    root.classList.add('woods'); outside(); today(true); land.year(2026, true, true); clear(true); land.wooded.then(() => { if (root.classList.contains('woods')) { clear(true); W.dirty = true; } }); all.visible = true; land.tags.children.forEach(s => { s.visible = !FOCUS.some(f => f.tag && s.name.startsWith(f.tag)); }); draw();
    const step = /^forest-how(?:-(\d))?$/.exec(h); overview(ms); if (step) tell(Math.max(0, (+step[1] || 1) - 1), ms, true);
  },
  hide() { root.classList.remove('woods'); all.visible = false; clear(false); land.lost(false); wide.lost(false); today(false); land.tags.children.forEach(s => { s.visible = true; }); },
  text: () => draw(), frame: () => follow(0),
  size(w, h) { const p = box.getBoundingClientRect(), s = stage.getBoundingClientRect(); if (side()) cam.setViewOffset(w, h, folded() ? 0 : -(p.right - s.left) / 2, 0, w, h); else cam.setViewOffset(w, h, 0, (s.bottom - p.top) / 2, w, h); },
  about() {
    const P = W.lang ? [
      'Die Karte zeigt ein Gebiet von 2 × 2 km um Bodetal, Hexentanzplatz und Roßtrappe. Verglichen sind Luftbilder mit 20 cm Auflösung vom 29. März 2014, 21. April 2016, 9. April 2018, 13. August 2024 und 29. Mai 2026, dazu ein Höhenmodell der Oberfläche von 2024.',
      'Nadelbäume sind auf den laublosen Bildern bis 2018 grün und lassen sich dort einzeln finden. „Verschwunden“ heißt, dass die grüne Krone fehlt. Einige kahle Stämme stehen noch. Lärchen zählen als Laubbäume, weil sie im Winter kahl sind.',
      'Prüfung: Auf zufälligen Flächen von 25 × 25 m wurden Bäume mit dem Auge markiert, bevor das Ergebnis zu sehen war. Das Auge war das der KI Claude, vor Ort hat niemand geprüft. Gefunden wurden 292 von 306 verlorenen Nadelbäumen (45 falsche), 35 von 47 stehenden Laubbäumen (21 falsche), 68 von 124 Bäumen in der Schlucht (37 falsche) und 67 von 175 in dichten Nadelbeständen (19 falsche). Ein Teil der Treffer ist Zufall, außer bei den verlorenen Nadelbäumen spielt er eine große Rolle.',
      'Stehende Laubbäume sind für alle Jahre so gezeigt, wie sie 2024 gefunden wurden. Verluste bei Laubbäumen und nach 2024 zeigt die Karte nicht, weil die Bilder sie nicht sicher belegen. Rund 4.000 unklare Funde sind weggelassen. Einzelne junge Bäume sind nicht erkennbar, darum sind nur Flächen gezeigt. Hohes Gras und Brombeeren zählen dort mit.',
      'Die Arten der stehenden Bäume folgen der Satellitenkarte des Deutschen Zentrums für Luft- und Raumfahrt von 2022, wo sie bei Laub- oder Nadelbaum mit den Luftbildern übereinstimmt, sonst sind sie angenommen. Rund um das Gebiet stehen verlorene Nadelbäume dort, wo diese Karte zwischen 2017 und 2023 einen Verlust und das Höhenmodell von 2024 keinen Baum zeigt. Im Gebiet selbst stimmte diese Regel in 96 % ihrer Felder von 10 m mit den einzeln gefundenen verlorenen Bäumen überein, übersah aber etwa ein Viertel davon. Die Höhen der verlorenen Bäume ringsum sind angenommen, und sie zählen in den Zahlen nicht mit.',
      'Neues Grün: Als grün gilt Boden, der im Infrarotbild vom August 2024 deutlich nach lebenden Pflanzen aussieht. Das sind rund 76 % der Kahlfläche, je nach Grenzwert 69 bis 84 %. An 48 neuen Zufallspunkten sah das Auge 21-mal Grün und 11-mal Trockenes oder Totes, 16 Punkte blieben unklar. Die Rechnung lag bei 19 der 21 grünen und 7 der 11 trockenen Punkte richtig, sie sieht also eher etwas zu viel Grün. Darum steht oben etwa 33 ha.',
      'Baumarten: Von der Waldfläche über 5 m Höhe waren 95 % auf den Frühjahrsbildern bis 2018 meist kahl, also Laubbäume oder Lärchen. Nach dem Sommerbild von 2024 sehen 82 % nach Laubwald aus. Welche Arten auf den Kahlflächen nachwachsen, ist nicht zu erkennen, und auch nicht, was gepflanzt wurde und was von selbst kam.',
      '2030 ist eine Projektion. Sie beginnt mit Höhe und Grün jeder Fläche von 5 × 5 m im August 2024 und rechnet sechs Sommer weiter. Das mittlere Wachstum folgt den Baumhöhen, die die Nordwestdeutsche Forstliche Versuchsanstalt 17 Jahre nach dem Sturm Kyrill im Harz, Solling und Kaufunger Wald gemessen hat, umgerechnet 30 bis 45 cm im Jahr je nach Baumart. Dort zählten nur Bäume ab 1,3 m. Langsam ist das 0,4-Fache, nach verbissenen Ebereschen im Hochharz, schnell das Doppelte, nach Birken auf guten Böden.',
      '2040 und 2050: Von 2030 an folgt jeder Baum einer Höhenkurve seiner Art. Für Fichte, Buche und Eiche sind das die Ertragstafeln der Nordwestdeutschen Forstlichen Versuchsanstalt von 2021, in den Klassen III (langsam), I, bei Eiche 0 (mittel) und −I (schnell). Für Birken gelten Höhen aus der zweiten Bundeswaldinventur in Bayern, auf die Messungen nach Kyrill umgerechnet, für Ebereschen dieselbe Kurve, nur niedriger. Letzteres ist angenommen. Typisch wären 2040 etwa 4, 7 oder 12 m, 2050 etwa 7, 12 oder 18 m. Die Tafeln sind für höchstens 20 Jahre voraus gedacht, weil sich die Standorte schnell ändern. 2050 liegt 26 Jahre nach der letzten Messung.',
      'Angenommen ist dabei viel: Die Mischung (Fichte, Buche, Birke, Eberesche, Eiche) stammt aus derselben Untersuchung und nicht von hier. Ebereschen sind als Birken gezeichnet. Wo 2024 nichts grün war, beginnen die Bäume drei Jahre später. 7 % der Fläche bleiben ohne Bäume, so wie im Mittel vieler Kahlflächen in Mitteleuropa. Ein Teil der Höhe von 2024 ist Gras und Brombeere. Ein gezeichneter Baum steht für mehrere.',
      'Die Höhe verlorener Bäume ist aus ihrer Neigung in alten Bildern berechnet, meist auf etwa 4 m genau. Ihre Kronenbreite, ob ein Laubbaum als Eiche oder Buche erscheint und dass Nadelbäume als Fichten gezeichnet sind, ist angenommen.',
      'Die Bilder zeigen den Verlust, nicht seine Ursache. Für den Harz nennt das Deutsche Zentrum für Luft- und Raumfahrt Stürme 2018 sowie Hitze, Trockenheit und danach Schädlinge 2019 bis 2022.'] : [
      'The map shows an area of 2 × 2 km around the Bode gorge, Hexentanzplatz and Roßtrappe. It compares aerial images with 20 cm pixels from 29 March 2014, 21 April 2016, 9 April 2018, 13 August 2024 and 29 May 2026, and uses a height model of the surface from 2024.',
      'Conifers are green in the leafless images up to 2018 and can be found there one by one. “Gone” means that the green crown is missing. Some bare trunks still stand. Larches count as broadleaf trees, because they are bare in winter.',
      'Check: on random plots of 25 × 25 m, trees were marked by eye before the result was seen. The eye was that of the AI Claude, and nobody has checked on site. Found were 292 of 306 lost conifers (45 false), 35 of 47 standing broadleaf trees (21 false), 68 of 124 trees in the gorge (37 false) and 67 of 175 in dense conifer stands (19 false). Some matches are chance, and for all groups but the lost conifers that share is large.',
      'Standing broadleaf trees are shown in every year as they were found in 2024. The map shows no losses of broadleaf trees and none after 2024, because the images do not prove them. About 4,000 unclear finds are left out. Single young trees cannot be told apart, so only areas are shown. Tall grass and brambles count there too.',
      'Kinds of the standing trees follow the satellite map of the German Aerospace Center of 2022 wherever it agrees with the aerial images on broadleaf or conifer; elsewhere they are assumed. Around the square, lost conifers stand where that map shows a loss between 2017 and 2023 and the height model of 2024 no tree. Inside the square this rule was right in 96% of its cells of 10 m, compared with the lost trees found one by one, but it missed about a quarter of them. The heights of the lost trees around the square are assumed, and they are not in the numbers.',
      'New growth: ground counts as green when the infrared image of August 2024 clearly shows living plants. That is about 76% of the cleared ground, 69 to 84% depending on the limit. At 48 new random points the eye saw green 21 times and dry or dead matter 11 times, and 16 points stayed unclear. The calculation was right for 19 of the 21 green and 7 of the 11 dry points, so it tends to see slightly too much green. That is why the figure above is about 33 ha.',
      'Kinds of trees: of the wood above 5 m, 95% was mostly leafless in the spring images up to 2018, which means broadleaf trees or larches. In the summer image of 2024, 82% looks like broadleaf wood. Which species grow back on the cleared ground cannot be seen, nor what was planted and what came by itself.',
      '2030 is a projection. It starts from the height and green of each 5 × 5 m square in August 2024 and adds six summers. Middle growth follows the tree heights that the Northwest German Forest Research Institute measured 17 years after the storm Kyrill in the Harz, Solling and Kaufunger Wald, which works out at 30 to 45 cm a year depending on the kind. Only trees from 1.3 m counted there. Slow is 0.4 times that, after browsed rowans in the high Harz, and fast is twice that, after birches on good ground.',
      '2040 and 2050: from 2030 on, each tree follows a height curve of its kind. For spruce, beech and oak these are the yield tables of the Northwest German Forest Research Institute of 2021, in the classes III (slow), I, for oak 0 (middle) and −I (fast). Birches follow heights from the second national forest inventory in Bavaria, scaled to the measurements after Kyrill, and rowans the same curve, only lower. The latter is assumed. Typical would be about 4, 7 or 12 m in 2040 and 7, 12 or 18 m in 2050. The tables are meant for at most 20 years ahead, because sites are changing fast. 2050 is 26 years after the last measurement.',
      'Much of it is assumed: the mix (spruce, beech, birch, rowan, oak) comes from the same study, not from here. Rowans are drawn as birches. Where nothing was green in 2024, trees start three years later. 7% of the ground stays without trees, the average of many cleared areas in Central Europe. Part of the height of 2024 is grass and brambles. One drawn tree stands for several.',
      'The height of lost trees is worked out from their lean in the old images, mostly to within about 4 m. Their crown width, whether a broadleaf tree appears as an oak or a beech, and that conifers are drawn as spruces are assumed.',
      'The images show the loss, not its cause. For the Harz, the German Aerospace Center names storms in 2018, then heat and drought followed by pests from 2019 to 2022.'];
    return `<h2>${L('aboutH')}</h2>${P.map(p => `<p>${p}</p>`).join('')}<ul>${items(['survey', 'method', 'wiewaka', 'keidel', 'fvabirke', 'tables', 'lwfbirke', 'potterf', 'dlrharz', 'osm'])}</ul>`;
  }
};
