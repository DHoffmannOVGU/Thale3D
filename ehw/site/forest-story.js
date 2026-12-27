// "How we know this": the story behind the forest map in steps, from the free images to the projection up to 2050. forest.js loads it when
// it is first opened and shows on the map what each step asks for. The full method and all scores are in forest/README.md.
import * as THREE from './vendor/three.js';
import { ground } from './terrain.js';
import { W, light, goto } from './world.js';
import { side, small } from './phone.js';
import { TO, COUNTS } from './forest-data.js';
import { SCORES, PLOTS, LEAN } from './forest/plots.js';
import { FUTURE } from './forest-future.js';

const HUES = ['#c2187a', '#7fb03a', '#1583c4', '#d97b00'], SEEN = '#ffd21f'; // the four kinds of test plots; the place of a tree top in the image
const T = {
  at: ['Step %n of %m', 'Schritt %n von %m'], back: ['Back', 'Zurück'], next: ['Next', 'Weiter'], steps: ['Steps', 'Schritte'],
  same: ['The same 25 × 25 m in April 2018 and August 2024', 'Dieselben 25 × 25 m im April 2018 und im August 2024'],
  pic18: ['April 2018. White circles: marked by eye. Pink dots: found by the computer.', 'April 2018. Weiße Kreise: mit dem Auge markiert. Rosa Punkte: vom Computer gefunden.'],
  pic24: ['August 2024. Red dots: where the lost trees stood.', 'August 2024. Rote Punkte: wo die verlorenen Bäume standen.'],
  image: ['Images: © GeoBasis-DE / LVermGeo ST, dl-de/by-2-0, edited', 'Bilder: © GeoBasis-DE / LVermGeo ST, dl-de/by-2-0, bearbeitet'],
  foot: ['Tree', 'Baum'], seen: ['Where its top appears in the image of 2018', 'Wo seine Spitze im Bild von 2018 erscheint'],
  tests: [['Lost conifers', 'Broadleaf trees 2024', 'Trees in the gorge 2024', 'Dense conifers 2024'], ['Verlorene Nadelbäume', 'Laubbäume 2024', 'Bäume in der Schlucht 2024', 'Dichte Nadelbäume 2024']],
  got: [(f, m, w) => `${f} of ${m} found, ${w} false`, (f, m, w) => `${f} von ${m} gefunden, ${w} falsch`], luck: ['Black line: hits by pure chance', 'Schwarzer Strich: Treffer durch reinen Zufall'], open: ['White squares: the eye could not tell either', 'Weiße Quadrate: auch das Auge konnte es nicht sagen'],
  typical: ['Typical height of the young trees', 'Typische Höhe der jungen Bäume'], span: [(a, b, c) => `${b} m (${a} to ${c} m)`, (a, b, c) => `${b} m (${a} bis ${c} m)`], range: ['Bar: from slow to fast growth. Black line: middle', 'Balken: von langsamem bis schnellem Wachstum. Schwarzer Strich: Mittel'],
  dry: ['Not green yet', 'Noch nicht grün'], low: ['Green, up to 1 m', 'Grün, bis 1 m'], mid: ['1 to 2 m high', '1 bis 2 m hoch'], high: ['Above 2 m', 'Über 2 m'], lost: ['Lost conifer', 'Verlorener Nadelbaum']
};
const L = k => T[k][W.lang], gone = l => (Math.round((COUNTS.gone16 + COUNTS.gone18 + COUNTS.gone24) / 10) * 10).toLocaleString(l ? 'de' : 'en');
// map: what forest.js shows. leaf, needle: standing trees; lost: the lost conifers stand again; dots: they are marked, 2 = with larger dots; cells: colours of the cleared ground (0 losses, 1 new growth, from 2030 on the projection)
const STEPS = [
  { map: { leaf: 1, needle: 1, cells: 1 }, own: 'frame', far: 1.5, h: ['Free images from the air', 'Freie Bilder aus der Luft'], p: [[
    'Satellites show that the Harz has lost a lot of forest, but only in coarse squares. We wanted to see single trees.',
    'The state survey of Saxony-Anhalt gives away its aerial images. One pixel is 20 cm on the ground, so a crown is easy to see. We compared flights of 2014, 2016, 2018, 2024 and 2026, and used a height model of the surface from 2024.',
    'So far this covers the outlined 2 × 2 km.'], [
    'Satelliten zeigen, dass der Harz viel Wald verloren hat, aber nur in groben Feldern. Wir wollten einzelne Bäume sehen.',
    'Das Landesamt für Vermessung stellt seine Luftbilder kostenlos bereit. Ein Bildpunkt misst am Boden 20 cm, eine Baumkrone ist also gut zu erkennen. Wir haben Flüge von 2014, 2016, 2018, 2024 und 2026 verglichen, dazu ein Höhenmodell der Oberfläche von 2024.',
    'Bisher gilt das für die umrandeten 2 × 2 km.']] },
  { map: { needle: 1, lost: 1 }, pic: [2018], h: ['Find what is green in early spring', 'Suchen, was im Vorfrühling grün ist'], p: [[
    'The images of 2014 to 2018 were taken in March and April. Broadleaf trees and larches are bare then, so a green crown is a conifer. The computer looks for the bright middle of each one.',
    'The map now shows only the conifers found in 2018. Whether a tree is a spruce or a pine cannot be told this way.'], [
    'Die Bilder von 2014 bis 2018 entstanden im März und April. Laubbäume und Lärchen sind dann kahl, eine grüne Krone ist also ein Nadelbaum. Der Computer sucht die helle Mitte jeder Krone.',
    'Die Karte zeigt jetzt nur die Nadelbäume, die für 2018 gefunden wurden. Ob Fichte oder Kiefer, lässt sich so nicht sagen.']] },
  { map: { needle: 1, lost: 1 }, own: 'lean', close: 1, draw: lean, h: ['Put each tree in its place', 'Jeden Baum an seinen Platz rücken'], p: [[
    'In the older images trees lean away from the camera, like houses at the edge of a photo. A tall tree appears several metres beside its real place, and without a correction we would compare the wrong spots.',
    'We worked out where the plane was. The lean then gives the real place and also the height, mostly to within about 4 m. Here the tops lie about 4.6 m beside the trunks.'], [
    'In den älteren Bildern kippen Bäume von der Kamera weg, wie Häuser am Rand eines Fotos. Ein hoher Baum erscheint mehrere Meter neben seinem wahren Platz, und ohne Korrektur würden wir die falschen Stellen vergleichen.',
    'Wir haben berechnet, wo das Flugzeug war. Aus der Neigung folgen dann der wahre Platz und auch die Höhe, meist auf etwa 4 m genau. Hier liegen die Spitzen rund 4,6 m neben den Stämmen.']] },
  { map: { leaf: 1, needle: 1, dots: 2, cells: 0 }, pic: [2018, 2024], keys: [['#c2187a', 'lost', 1]], h: ['Check whether it is still there', 'Nachsehen, ob er noch da ist'], p: [[
    'For each conifer we look at the same place in the later images and in the height model of 2024. If the crown is missing, the tree counts as lost.',
    n => `That makes about ${n} lost conifers since 2014, almost all of them after April 2018. Some bare trunks may still stand, because they are too thin for the height model. About 3,800 unclear cases are left out.`], [
    'Für jeden Nadelbaum sehen wir an derselben Stelle in den späteren Bildern und im Höhenmodell von 2024 nach. Fehlt die Krone, gilt der Baum als verloren.',
    n => `So kommen rund ${n} verlorene Nadelbäume seit 2014 zusammen, fast alle nach April 2018. Manche kahlen Stämme stehen vielleicht noch, weil sie für das Höhenmodell zu dünn sind. Rund 3.800 unklare Fälle sind weggelassen.`]] },
  { map: { leaf: 1, needle: 1, cells: 1 }, own: 'plots', draw: tests, h: ['Test it: how far can you trust it?', 'Prüfen: Wie verlässlich ist das?'], p: [[
    'On random squares of 25 × 25 m the trees were marked by eye, before the computer’s result was seen. The eye was that of the AI Claude. Nobody has checked on site.'], [
    'Auf zufälligen Quadraten von 25 × 25 m wurden die Bäume mit dem Auge markiert, bevor das Ergebnis des Computers zu sehen war. Das Auge war das der KI Claude. Vor Ort hat niemand geprüft.']],
    q: [['Lost conifers are reliable. In 12 random cases since 2018 a second look confirmed 10, contradicted none and left 2 open.', 'Standing trees are only roughly right, so we give no number for them.'],
      ['Verlorene Nadelbäume sind verlässlich. Bei 12 zufälligen Fällen seit 2018 bestätigte ein zweiter Blick 10, widersprach keinem und ließ 2 offen.', 'Stehende Bäume stimmen nur ungefähr, darum nennen wir für sie keine Zahl.']] },
  { map: { leaf: 1, needle: 1, cells: 1 }, keys: [['#1f6b3a', 'high'], ['#5f9e2f', 'mid'], ['#a9cf5c', 'low'], ['#d0b483', 'dry']], h: ['See what grows back', 'Sehen, was nachwächst'], p: [[
    'Living plants reflect a lot of infrared light. The image of August 2024 records it, so it shows for each square of 5 m whether the cleared ground is green again. The height model adds how high it is.',
    'About 33 of 44 ha were green. At 32 random points with a clear answer, the calculation agreed with the eye at 26.',
    'Which plants grow there cannot be seen. Tall grass and brambles count too.'], [
    'Lebende Pflanzen werfen viel Infrarotlicht zurück. Das Bild vom August 2024 hält es fest und zeigt so für jedes Feld von 5 m, ob die Kahlfläche wieder grün ist. Das Höhenmodell sagt, wie hoch es dort steht.',
    'Etwa 33 von 44 ha waren grün. An 32 zufälligen Punkten mit klarer Antwort stimmte die Rechnung 26-mal mit dem Auge überein.',
    'Welche Pflanzen dort wachsen, ist nicht zu sehen. Hohes Gras und Brombeeren zählen mit.']] },
  { map: { leaf: 1, needle: 1, cells: 2050 }, draw: growth, h: ['Look ahead to 2050', 'Ein Blick voraus bis 2050'], p: [[
    'This part is a projection, not a measurement. It starts from the height of 2024 and lets the trees grow on, summer by summer. The map shows 2050 with middle growth.',
    'How fast young trees grow was measured by others: 17 years after the storm Kyrill, in and near the Harz, it came to 30 to 45 cm a year. That leads to 2030. From then on each tree follows the height tables that foresters use for its kind.',
    'The mix of kinds is assumed, and so are 7% of the ground without trees. New droughts, storms or beetles are not included. The tables are meant for about 20 years, so 2050 is the least certain.'], [
    'Dieser Teil ist eine Projektion, keine Messung. Sie beginnt mit der Höhe von 2024 und lässt die Bäume Sommer für Sommer weiterwachsen. Die Karte zeigt 2050 bei mittlerem Wachstum.',
    'Wie schnell junge Bäume wachsen, haben andere gemessen: 17 Jahre nach dem Sturm Kyrill waren es im Harz und in der Nähe 30 bis 45 cm im Jahr. Das führt bis 2030. Danach folgt jeder Baum den Höhentafeln, die Forstleute für seine Art benutzen.',
    'Die Mischung der Arten ist angenommen, ebenso 7 % der Fläche ohne Bäume. Neue Dürren, Stürme oder Käfer sind nicht eingerechnet. Die Tafeln sind für etwa 20 Jahre gedacht, 2050 ist also am unsichersten.']] },
  { map: { leaf: 1, needle: 1, cells: 1 }, h: ['What we cannot say', 'Was wir nicht sagen können'], p: [[
    'Why the trees died. The images show the loss, not its cause. For the Harz the German Aerospace Center names storms in 2018, then heat, drought and pests.',
    'What happened after August 2024, and how many broadleaf trees were lost. The images do not prove either.',
    'What was planted and what came by itself.',
    'Laser scans from the air and a look on site would help most: for the standing trees, the steep gorge and the young ones. Method, test plots and the full tree list are open for anyone to check.'], [
    'Warum die Bäume starben. Die Bilder zeigen den Verlust, nicht die Ursache. Für den Harz nennt das Deutsche Zentrum für Luft- und Raumfahrt Stürme 2018, danach Hitze, Trockenheit und Schädlinge.',
    'Was nach August 2024 geschah und wie viele Laubbäume verloren gingen. Beides belegen die Bilder nicht.',
    'Was gepflanzt wurde und was von selbst kam.',
    'Am meisten helfen würden Laserscans aus der Luft und ein Blick vor Ort: für die stehenden Bäume, die steile Schlucht und die jungen Bäume. Methode, Testflächen und die ganze Baumliste sind offen, jeder kann sie prüfen.']] }
];
export const LAST = STEPS.length - 1, map = i => STEPS[i].map;

// ---- on the map
const own = {}; let group;
const put = (e, n) => TO.map(r => r[0] + r[1] * e + r[2] * n), over = o => { o.renderOrder = 9; o.frustumCulled = false; return o; };
const make = {
  frame() { // outline of the 2 x 2 km, a band of 16 m laid over the hills
    const P = [], I = [], w = 8, edge = (a, b, c, d) => { for (let k = 0; k <= 80; k++) { const e = a + (c - a) * k / 80, n = b + (d - b) * k / 80, u = Math.sign(d - b) * w, v = Math.sign(c - a) * w; for (const s of [-1, 1]) { const [x, z] = put(e + u * s, n + v * s); P.push(x, ground(x, z) + 25, z); } if (k) { const j = P.length / 3 - 4; I.push(j, j + 1, j + 2, j + 1, j + 3, j + 2); } } };
    edge(-w, 0, 2000 + w, 0); edge(2000, -w, 2000, 2000 + w); edge(2000 + w, 2000, -w, 2000); edge(0, 2000 + w, 0, -w);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I);
    return over(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.DoubleSide, toneMapped: false, fog: false, transparent: true, depthTest: false })));
  },
  lean() { // from the foot of each tree to where its top appears in the image
    const o = new THREE.Group(), dot = new THREE.SphereGeometry(.55, 12, 8), rod = new THREE.CylinderGeometry(.16, .16, 1, 6).rotateX(Math.PI / 2), flat = c => new THREE.MeshBasicMaterial({ color: c, toneMapped: false, transparent: true, depthTest: false });
    const feet = new THREE.InstancedMesh(dot, flat('#ffffff'), LEAN.length), tops = new THREE.InstancedMesh(dot, flat(SEEN), LEAN.length), rods = new THREE.InstancedMesh(rod, flat(SEEN), LEAN.length), q = new THREE.Object3D();
    LEAN.forEach(([x, z, , x2, z2], i) => {
      const a = new THREE.Vector3(x, ground(x, z) + .6, z), b = new THREE.Vector3(x2, ground(x2, z2) + .6, z2); q.rotation.set(0, 0, 0); q.scale.set(1, 1, 1);
      q.position.copy(a); q.updateMatrix(); feet.setMatrixAt(i, q.matrix); q.position.copy(b); q.updateMatrix(); tops.setMatrixAt(i, q.matrix);
      q.position.lerpVectors(a, b, .5); q.lookAt(b); q.scale.z = a.distanceTo(b); q.updateMatrix(); rods.setMatrixAt(i, q.matrix);
    }); o.add(over(rods), over(tops), over(feet)); return o;
  },
  plots() { // squares of 25 m, never smaller than a few pixels
    const P = [], C = [], g = new THREE.BufferGeometry(), c = new THREE.Color(), m = new THREE.PointsMaterial({ size: 25, vertexColors: true, toneMapped: false, fog: false, transparent: true, depthTest: false });
    for (const [x, z, k, judged] of PLOTS) { P.push(x, ground(x, z) + 14, z); c.set(judged ? HUES[k] : '#ffffff'); C.push(c.r, c.g, c.b); }
    m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <logdepthbuf_vertex>', `gl_PointSize=max(gl_PointSize,${(11 * Math.min(devicePixelRatio, 2)).toFixed(1)});\n#include <logdepthbuf_vertex>`); s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\nvec2 e=abs(gl_PointCoord-.5);if(max(e.x,e.y)>.4)diffuseColor.rgb=vec3(.02,.04,.01);'); };
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return over(new THREE.Points(g, m));
  }
};
export function show(i, parent) { // i: step, or -1 for none
  const k = STEPS[i]?.own; if (!group) { group = new THREE.Group(); parent.add(group); }
  if (k && !own[k]) group.add(own[k] = make[k]()); for (const j in own) own[j].visible = j === k; if (i >= 0 && STEPS[i].close) light(-1569, 1762, 120);
}
export const same = (a, b) => ['far', 'close'].every(k => STEPS[a]?.[k] === STEPS[b]?.[k]); // both steps look at the same part of the map
export function fly(i, ms) {
  const s = STEPS[i]; if (s.close) return goto(-1569, ground(-1569, 1762) + 4, 1762, [-.3, .95, .55], small() ? 72 : 82, ms);
  goto(...(side() ? [-1950, 230, 1150, [-.45, .62, .75], 2100 * (s.far || 1)] : [-1950, 230, 1150, [-.45, .8, .75], 1900 * (s.far || 1)]), ms);
}

// ---- panel
const key = l => `<div class="wk">${l.map(([c, t, round]) => `<span><i${round ? ' class="lost"' : ''} style="background:${c}"></i>${t}</span>`).join('')}</div>`;
function lean() {
  return key([['#ffffff;box-shadow:inset 0 0 0 1px var(--soft)', L('foot'), 1], [SEEN, L('seen'), 1]]) + `<svg class="fsvg" viewBox="0 0 300 128" aria-hidden="true"><path d="M8 112H292" stroke="var(--soft)" stroke-width="2"/><path d="M60 6h26l8 5-8 5H60l-8-5z" fill="var(--ink)"/><path d="M73 16L262 112" stroke="${SEEN}" stroke-width="3" stroke-dasharray="6 4"/><path d="M192 112V77" stroke="#8a6a45" stroke-width="5"/><path d="M192 74l-16 32h32z" fill="#1f6b3a"/><circle cx="192" cy="112" r="5" fill="#fff" stroke="var(--ink)" stroke-width="1.5"/><circle cx="262" cy="112" r="6" fill="${SEEN}" stroke="var(--ink)" stroke-width="1.5"/></svg>`;
}
function tests() {
  return `<ul class="ftest">${SCORES.map(([m, f, w, luck], i) => `<li><b>${L('tests')[i]}</b><small>${L('got')(f, m, w)}</small><span class="fbar" aria-hidden="true"><i style="width:${f / m * 100}%;background:${HUES[i]}"></i><u style="left:${luck / m * 100}%"></u></span></li>`).join('')}</ul><p class="meta">${L('luck')}. ${L('open')}.</p>`;
}
function growth(ahead) {
  return `<h3>${L('typical')}</h3><ul class="ftest">${FUTURE.map(y => { const [a, b, c] = [0, 1, 2].map(k => ahead(k, y).typical), r = Math.round; return `<li><b>${y}</b><small>${L('span')(r(a), r(b), r(c))}</small><span class="fbar" aria-hidden="true"><i style="margin-left:${a * 5}%;width:${(c - a) * 5}%;background:#5f9e2f"></i><u style="left:${b * 5}%"></u></span></li>`; }).join('')}</ul><p class="meta">${L('range')}.</p>`;
}
const pictures = l => `<div class="fpics">${l.map(y => `<figure><img src="forest/plot-${y}.webp" width="480" height="466" alt="${L(y === 2018 ? 'pic18' : 'pic24')}"><figcaption>${L(y === 2018 ? 'pic18' : 'pic24')}</figcaption></figure>`).join('')}</div><p class="meta">${l[1] ? L('same') + '. ' : ''}${L('image')}</p>`;
export function html(i, ahead) {
  const s = STEPS[i], go = (k, to, off) => `<button data-h="${to}" data-go="${k}"${off ? ' disabled' : ''}>${L(k)}</button>`, P = l => l.map(t => `<p>${typeof t === 'function' ? t(gone(W.lang)) : t}</p>`).join('');
  return `<div class="fnav">${go('back', i - 1, !i)}<span><b role="status">${L('at').replace('%n', i + 1).replace('%m', LAST + 1)}</b><span class="fdots" role="group" aria-label="${L('steps')}">${STEPS.map((q, j) => `<button data-h="${j}" aria-label="${j + 1}. ${q.h[W.lang]}"${j === i ? ' aria-current="step"' : ''}><i></i></button>`).join('')}</span></span>${go('next', i + 1, i === LAST)}</div>
    <h3 class="fh">${s.h[W.lang]}</h3>${P(s.p[W.lang])}${s.keys ? key(s.keys.map(([c, k, r]) => [c, L(k), r])) : ''}${s.draw ? s.draw(ahead) : ''}${s.pic ? pictures(s.pic) : ''}${s.q ? P(s.q[W.lang]) : ''}`;
}
