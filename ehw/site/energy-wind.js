// "Solar and wind", tab "Wind": places where wind turbines could make sense, found by a search and not by a plan. How many there are
// is a result. Places and yields come from energy/tools/turbines.py; the rules and limits are in energy/README.md.
import * as THREE from './vendor/three.js';
import { ground } from './terrain.js';
import { W, cam, ctl, goto, still } from './world.js';
import { small } from './phone.js';
import N from './energy/numbers.js';
import RULES, { OTHER } from './energy/turbines.js';

const T = {
  big: ['%n possible places', '%n mögliche Standorte'], one: ['1 possible place', '1 möglicher Standort'], zero: ['No place left', 'Kein Standort übrig'],
  p: ['for wind turbines, found by our own search. Together about %g GWh a year (%l to %h, depending on the wind map). Thale uses about %u GWh of electricity.', 'für Windräder, gefunden durch eine eigene Suche. Zusammen rund %g GWh im Jahr (%l bis %h, je nach Windkarte). Thale verbraucht rund %u GWh Strom.'],
  p0: ['A group of at least three turbines fits nowhere outside all protected areas, with 1,000 m to homes.', 'Außerhalb aller Schutzgebiete passt mit 1.000 m Abstand zu Wohnhäusern nirgends eine Gruppe von mindestens drei Anlagen.'],
  study: ['A study, no planning proposal: places worth a closer look.', 'Eine Studie, kein Planungsvorschlag: Orte, die einen genaueren Blick wert sind.'],
  rule: ['Where they may stand', 'Wo sie stehen dürfen'], rules: [['Outside all protected areas', 'Landscape protection areas too', 'Forest too'], ['Außerhalb aller Schutzgebiete', 'Auch im Landschaftsschutzgebiet', 'Auch im Wald']],
  count: ['Only the best', 'Nur die besten'], fly: ['Fly to', 'Hinfliegen'], all: ['All', 'Alle'], tap: ['Tap a turbine to see its figures.', 'Tippen Sie auf ein Windrad, um seine Werte zu sehen.'],
  place: ['Place %n', 'Standort %n'], year: ['Yield a year', 'Ertrag im Jahr'], range: ['By wind map', 'Je nach Windkarte'], home: ['Next home', 'Nächstes Wohnhaus'], to: ['to', 'bis'],
  how: ['How the search works', 'So funktioniert die Suche'],
  note: ['Turbines 285 m high with 7.2 MW, the type a 2026 plan in Quedlinburg assumes. The search adds, moves and removes them as long as each one is worth it, counting the wind they take from each other. Nature reserves and Natura 2000 stay free, homes are at least 1,000 m away. With 800 m there would be %a places, with 1,200 m %b, and only %c if the more cautious wind map is right. Not checked: protected birds and bats, radar and military flights, noise, monuments, access roads, the power grid and the regional plan.', 'Anlagen von 285 m Höhe mit 7,2 MW, wie sie ein Plan in Quedlinburg 2026 annimmt. Die Suche setzt, verschiebt und entfernt sie, solange sich jede einzelne lohnt, und zählt mit, wie viel Wind sie sich gegenseitig nehmen. Naturschutzgebiete und Natura 2000 bleiben frei, Wohnhäuser sind mindestens 1.000 m entfernt. Mit 800 m wären es %a Standorte, mit 1.200 m %b und nur %c, wenn die vorsichtigere Windkarte stimmt. Nicht geprüft: geschützte Vögel und Fledermäuse, Radar und Militärflüge, Lärm, Denkmäler, Zuwege, Stromnetz und Regionalplan.']
};
const AREAS = [['Westerhausen', p => p[1] < -4700 && p[0] > 4000], ['Warnstedt', p => p[1] < 0], ['Allrode, Friedrichsbrunn', () => true]];
const L = k => T[k][W.lang], num = (v, d = 0) => v.toLocaleString(W.lang ? 'de' : 'en', { maximumFractionDigits: d });
const area = p => AREAS.findIndex(a => a[1](p)), HUB = 199, R = 86;
let rule = 1, count = RULES[1].places.length, chosen = -1, group = null, mills = [], ring = null;
const shown = () => RULES[rule].places.slice(0, count);

// ---- turbines in the landscape
let parts = null;
function model() {
  if (parts) return parts; const white = new THREE.MeshStandardMaterial({ color: 0xf4f6f4, roughness: .6 }), blade = new THREE.Shape(); blade.moveTo(-1.4, 2); blade.lineTo(1.6, 2); blade.lineTo(3.1, 16); blade.lineTo(.5, R); blade.lineTo(-.3, R); blade.lineTo(-1.3, 16);
  const tower = new THREE.CylinderGeometry(2.1, 5.2, HUB, 14); tower.translate(0, HUB / 2, 0); const house = new THREE.BoxGeometry(6, 6, 17); house.translate(0, HUB + 1, 3);
  const wing = new THREE.ExtrudeGeometry(blade, { depth: 1.1, bevelEnabled: false }), hub = new THREE.SphereGeometry(3.4, 12, 8); return parts = { white, tower, house, wing, hub };
}
const pins = new Map(); // a numbered pin above each turbine, the same size at every distance, since the turbines are thin from afar
function pin(n) {
  if (pins.has(n)) return pins.get(n).clone(); const c = document.createElement('canvas'), g = c.getContext('2d'), css = getComputedStyle(document.documentElement), v = k => css.getPropertyValue(k).trim(); c.width = 64; c.height = 84;
  g.fillStyle = v('--thale-forest'); g.beginPath(); g.arc(32, 32, 30, 0, 7); g.fill(); g.beginPath(); g.moveTo(16, 56); g.lineTo(32, 83); g.lineTo(48, 56); g.fill(); g.fillStyle = v('--thale-green'); g.beginPath(); g.arc(32, 32, 25, 0, 7); g.fill();
  g.fillStyle = v('--thale-forest'); g.font = '700 30px Barlow, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, 32, 34); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, sizeAttenuation: false, depthTest: false, fog: false, toneMapped: false })); s.center.set(.5, 0); s.renderOrder = 8; pins.set(n, s); return s.clone();
}
function sizes() { const h = innerHeight - 60, k = 34 / h * 2 * Math.tan(cam.fov * Math.PI / 360); for (const m of mills) m.pin.scale.set(k * .76, k, 1); }
function build() {
  if (!group) return; group.clear(); mills = []; const m = model();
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
export function open(scene) { if (group) return; ctl.maxDistance = 45000; group = new THREE.Group(); scene.add(group); build(); W.dirty = true; }
export function close() { if (!group) return; ctl.maxDistance = 14000; group.removeFromParent(); group = null; mills = []; ring = null; chosen = -1; W.dirty = true; }
export const turning = () => !!group && !still && mills.length > 0;
export function step(dt) { if (turning()) for (const m of mills) m.rotor.rotation.z += dt * .75; } // 7 turns a minute
export function fly(k = -1) {
  let P = shown(); if (k >= 0) P = P.filter(p => area(p) === k); if (!P.length) return; const [x0, x1, z0, z1] = [Math.min(...P.map(p => p[0])), Math.max(...P.map(p => p[0])), Math.min(...P.map(p => p[1])), Math.max(...P.map(p => p[1]))], x = (x0 + x1) / 2, z = (z0 + z1) / 2;
  goto(x, ground(x, z) + 90, z, k < 0 ? [-.4, .72, .31] : [.3, .42, .9], Math.max(2400, Math.hypot(x1 - x0, z1 - z0) * (k < 0 ? 1.55 : 1.5)));
}
export function tap(cx, cy, el, draw) { // the turbine nearest to the finger
  const s = el.getBoundingClientRect(), v = new THREE.Vector3(); let best = 34, hit = -1;
  shown().forEach((p, i) => { const g = ground(p[0], p[1]); for (const h of [10, 70, 135, HUB, HUB + R + 12]) { v.set(p[0], g + h, p[1]).project(cam); if (v.z > 1) continue; const d = Math.hypot((v.x + 1) / 2 * s.width + s.left - cx, (1 - v.y) / 2 * s.height + s.top - cy); if (d < best) { best = d; hit = i; } } });
  chosen = hit; mark(); draw(); W.dirty = true; if (hit >= 0) document.querySelector('#energy .house')?.scrollIntoView({ block: 'nearest' });
}

// ---- panel
export function press(d, draw) {
  if (d.wrule) { rule = +d.wrule; count = RULES[rule].places.length; chosen = -1; build(); draw(); fly(); } else if (d.wfly) fly(+d.wfly); W.dirty = true;
}
function figures() {
  const P = shown(), sum = k => P.reduce((a, p) => a + p[k], 0), total = count ? RULES[rule].sums[count - 1] : 0, f = total / (sum(2) || 1), ten = v => num(Math.round(v / 10) * 10);
  return count ? [count === 1 ? L('one') : L('big').replace('%n', count), L('p').replace('%g', count > 3 ? ten(total) : num(total)).replace('%l', count > 3 ? ten(sum(3) * f) : num(sum(3) * f)).replace('%h', count > 3 ? ten(sum(4) * f) : num(sum(4) * f)).replace('%u', num(N.need))] : [L('zero'), L('p0')];
}
export function html() {
  const [big, text] = figures(), all = RULES[rule].places.length, p = shown()[chosen], here = AREAS.map((a, k) => [a[0], k, shown().filter(q => area(q) === k).length]).filter(a => a[2]);
  return `<p class="big" role="status">${big}</p><p class="wtext">${text}</p><p class="hint">${L('study')}</p>${p ? `<div class="house"><h3>${L('place').replace('%n', chosen + 1)}, ${AREAS[area(p)][0]}</h3><dl><dt>${L('year')}</dt><dd>${num(p[2])} GWh</dd><dt>${L('range')}</dt><dd>${num(p[3])} ${L('to')} ${num(p[4])} GWh</dd><dt>${L('home')}</dt><dd>${num(p[5])} m</dd></dl></div>` : ''}
    <div class="set" role="group" aria-label="${L('rule')}"><b>${L('rule')}</b><span>${T.rules[W.lang].map((r, i) => `<button data-wrule="${i}" aria-pressed="${rule === i}">${r}</button>`).join('')}</span></div>
    ${all ? `<label class="wcount"><b>${L('count')}: <output>${count}</output></b><input type="range" min="1" max="${all}" value="${count}"></label><div class="set"><b>${L('fly')}</b><span><button data-wfly="-1">${L('all')}</button>${here.map(a => `<button data-wfly="${a[1]}">${a[0]} (${a[2]})</button>`).join('')}</span></div>${p ? '' : `<p class="meta">${L('tap')}</p>`}` : ''}
    <h3>${L('how')}</h3><p class="meta">${L('note').replace('%a', OTHER.near).replace('%b', OTHER.far).replace('%c', OTHER.cautious)}</p>`;
}
export function wire(box) {
  const i = box.querySelector('label.wcount input'); if (!i) return;
  i.addEventListener('input', () => { count = +i.value; chosen = -1; const [big, text] = figures(); box.querySelector('.big').textContent = big; box.querySelector('.wtext').textContent = text; box.querySelector('.wcount output').textContent = count; box.querySelector('.house')?.remove(); build(); W.dirty = true;
    box.querySelectorAll('[data-wfly]').forEach(b => { const k = +b.dataset.wfly; if (k < 0) return; const n = shown().filter(q => area(q) === k).length; b.textContent = `${AREAS[k][0]} (${n})`; b.disabled = !n; }); });
}
