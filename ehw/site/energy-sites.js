// "Sun, wind and water", tab "Battery", part "Sites for the park": where a solar park of about 40 MWp could stand in Thale.
// A story in steps as in the tab Wind: which rule leaves how much land, how the four areas compare, and the result. Land and
// figures come from energy/tools/sites.py; method and limits are in energy/README.md.
import * as THREE from './vendor/three.js';
import { ground } from './terrain.js';
import { W, cam, ctl, goto } from './world.js';
import { small } from './phone.js';
import { layer, pin } from './energy-wind.js';
import D from './energy/sites.js';

const ha = (i, lang) => (D.ha[i] < 100 ? D.ha[i] : Math.round(D.ha[i] / 10) * 10).toLocaleString(lang);
const RULES = 6; // steps 1 to 6 each take land away, the later ones do not
const T = {
  at: ['Step %n of %m', 'Schritt %n von %m'], back: ['Back', 'Zurück'], next: ['Next', 'Weiter'], steps: ['Steps', 'Schritte'], left: ['%h ha left', '%h ha übrig'],
  funnel: ['Land left after each step, in ha', 'Übrige Fläche nach jedem Schritt in ha'], town: ['All of Thale', 'Ganz Thale'], keys: [['still possible', 'falls away in this step', 'already out'], ['noch möglich', 'fällt in diesem Schritt weg', 'schon ausgeschieden']],
  table: [['Area', 'Homes that see half', 'Seen from the Teufelsmauer', 'Way to the grid'], ['Gebiet', 'Häuser mit Blick auf die Hälfte', 'Von der Teufels\u00admauer zu sehen', 'Weg zum Netz']],
  rules: [['Area', 'Soil, points of 102', 'Regional plan: mostly'], ['Gebiet', 'Boden, Punkte von 102', 'Regionalplan: überwiegend']], soil: ['Soil for farming', 'Boden für den Ackerbau'], points: ['about %s of 102 points', 'rund %s von 102 Punkten'], plan: ['Regional plan', 'Regionalplan'],
  big: ['Four areas come into question', 'Vier Gebiete kommen infrage'],
  p: ['Each has 40 ha or more in one place, outside all protected land. The full park needs about 53 ha.', 'Jedes hat mindestens 40 ha an einem Ort, außerhalb aller Schutzgebiete. Der ganze Park braucht rund 53 ha.'],
  tap: ['Best first, in our view. Tap an area to fly there.', 'Aus unserer Sicht das beste zuerst. Tippen Sie auf ein Gebiet, um hinzufliegen.'], sub: ['%h ha · room for %m MWp', '%h ha · Platz für %m MWp'], key: ['suited fields, in squares of 100 m', 'geeignete Felder, in Quadraten von 100 m'],
  far: ['At least 300 m from homes', 'Mindestens 300 m von Häusern'], near: ['Homes within 500 m', 'Häuser im Umkreis von 500 m'], see: ['Homes that would see at least half', 'Häuser mit Blick auf mindestens die Hälfte'], of: ['%a of %b within 2 km', '%a von %b im Umkreis von 2 km'],
  wall: ['Seen from the Teufelsmauer', 'Von der Teufelsmauer zu sehen'], share: ['%s, %k km away', '%s, %k km entfernt'], grid: ['To the nearest 110 kV substation', 'Zum nächsten 110-kV-Umspannwerk'],
  sure: ['How sure is this?', 'Wie sicher ist das?'],
  sureP: [['The areas themselves are solid: two separate searches lead to the same four. The view from homes is an estimate, since the heights are only known every 30 m and hedges could hide much of a park.', '<b>Still open, and able to rule an area out:</b> who owns the land and whether they would lease it; how good the soil is field by field, because nearly all of it is cropland and we only have a rough map; free capacity in the power grid; floods; protected animals.', 'The heat plan plans to look into solar parks between 2026 and 2029. The town council would have to decide on a development plan. This is a study, no planning proposal.'],
    ['Die Gebiete selbst sind gut belegt: Zwei getrennte Suchen führen zu denselben vier. Der Blick von den Häusern ist geschätzt, denn die Höhen liegen nur alle 30 m vor, und Hecken könnten viel von einem Park verdecken.', '<b>Noch offen, und jedes kann ein Gebiet ausschließen:</b> wem das Land gehört und ob es zu pachten ist; wie gut der Boden auf den einzelnen Feldern ist, denn fast alles ist Acker und wir haben nur eine grobe Karte; freie Leistung im Stromnetz; Hochwasser; geschützte Tiere.', 'Die Wärmeplanung sieht vor, Solarparks von 2026 bis 2029 zu prüfen. Über einen Bebauungsplan müsste der Stadtrat entscheiden. Dies ist eine Studie, kein Planungsvorschlag.']]
};
// name in the list of steps, heading, paragraphs
const STEPS = [
  { h: ['How much land does the park need?', 'Wie viel Land braucht der Park?'], p: [[
    'A solar park of 40 MWp needs about 53 ha, as much as 75 football pitches. That is the size from the first part of this tab.',
    `All of Thale has ${ha(0, 'en')} ha. The steps take away, one by one, what does not suit, and show on the map what is left.`], [
    'Ein Solarpark mit 40 MWp braucht rund 53 ha, so viel wie 75 Fußballfelder. Das ist die Größe aus dem ersten Teil dieses Reiters.',
    `Ganz Thale hat ${ha(0, 'de')} ha. Die Schritte nehmen nacheinander weg, was nicht passt, und zeigen auf der Karte, was übrig bleibt.`]] },
  { n: ['Open land', 'Offenes Land'], h: ['Only open land', 'Nur offenes Land'], p: [[
    'We keep fields, meadows and bare ground. Forest falls away, and so do villages, gardens, farmyards and pits. The land cover comes from satellite images of 2021. This step costs the most land, because Thale is mostly forest.'], [
    'Übrig bleiben Felder, Wiesen und offener Boden. Wald fällt weg, ebenso Orte, Gärten, Höfe und Gruben. Die Bodenbedeckung stammt aus Satellitenbildern von 2021. Dieser Schritt kostet die meiste Fläche, denn Thale besteht vor allem aus Wald.']] },
  { n: ['Roads, water, slopes', 'Straßen, Wasser, Hänge'], h: ['Roads, water and slopes', 'Straßen, Wasser und Hänge'], p: [[
    'Roads and tracks, streams with 20 m beside them and the solar parks that already exist are taken out.',
    'Slopes over 15 degrees are too steep to build on. Slopes over 5 degrees that face north get too little sun.'], [
    'Straßen und Wege, Gewässer mit 20 m Rand und die bestehenden Solarparks fallen heraus.',
    'Hänge über 15 Grad sind zum Bauen zu steil. Nordhänge über 5 Grad bekommen zu wenig Sonne.']] },
  { n: ['Nature reserves', 'Naturschutzgebiete'], h: ['Nature reserves stay free', 'Naturschutzgebiete bleiben frei'], p: [[
    'Nature reserves and the European Natura 2000 areas are out, among them the Bode gorge and the Teufelsmauer.', 'The map shows only squares of 100 m, not the exact boundaries.'], [
    'Naturschutzgebiete und die europäischen Natura-2000-Gebiete scheiden aus, darunter das Bodetal und die Teufelsmauer.', 'Die Karte zeigt nur Quadrate von 100 m, nicht die genauen Grenzen.']] },
  { n: ['Protected landscape', 'Landschaftsschutz'], h: ['No protected landscape', 'Kein Landschaftsschutzgebiet'], p: [[
    'Most of the open land around Thale is a landscape protection area. A solar park is not ruled out there for good, but the land would first have to be taken out of the protected area. So we leave it aside. This is our choice, and it decides the most.',
    `It also takes out the land along the motorway, often the first choice for solar parks. About ${D.motorway} ha within 200 m of the A 36 would suit, all of it protected. For the solar park at Westerhausen the land was taken out of the protected area. That can work again, but it takes longer.`], [
    'Der größte Teil des offenen Landes um Thale ist Landschaftsschutzgebiet. Ein Solarpark ist dort nicht für immer ausgeschlossen, die Fläche müsste aber erst aus dem Schutzgebiet genommen werden. Deshalb lassen wir sie aus. Das ist unsere Wahl, und sie entscheidet am meisten.',
    `Damit fällt auch das Land an der Autobahn weg, für Solarparks oft die erste Wahl. Rund ${D.motorway} ha im Abstand bis 200 m zur A 36 wären geeignet, alles davon geschützt. Für den Solarpark Westerhausen wurden die Flächen aus dem Schutzgebiet genommen. Das kann wieder gelingen, dauert aber länger.`]] },
  { n: ['Away from homes', 'Abstand zu Häusern'], h: ['Some distance to homes', 'Etwas Abstand zu Häusern'], p: [[
    'We leave 100 m to every home and 30 m to all other buildings. A solar park makes hardly any noise, so it can stand much closer than a wind turbine. The distance is our choice.'], [
    'Wir lassen 100 m zu jedem Wohnhaus und 30 m zu allen anderen Gebäuden. Ein Solarpark ist kaum zu hören und kann deshalb viel näher stehen als ein Windrad. Der Abstand ist unsere Wahl.']] },
  { n: ['Large and connected', 'Groß und am Stück'], h: ['Large enough and in one place', 'Groß genug und an einem Ort'], p: [[
    'Many small fields make no park. Fields less than about 70 m apart count as one area, for example on both sides of a road. We keep areas of 40 ha or more.', 'Four are left, together about six times the land the park needs.'], [
    'Viele kleine Felder ergeben keinen Park. Felder mit weniger als etwa 70 m Abstand zählen als ein Gebiet, zum Beispiel beiderseits einer Straße. Es bleiben Gebiete ab 40 ha.', 'Das sind vier, zusammen rund sechsmal so viel Land, wie der Park braucht.']] },
  { h: ['Comparing the four', 'Die vier im Vergleich'], p: [[
    'From a height model we calculate what can be seen from every home within 2 km and from two rocks of the Teufelsmauer. Then we measure the way to the nearest 110 kV substation.'], [
    'Aus einem Höhenmodell berechnen wir, was man von jedem Haus im Umkreis von 2 km und von zwei Felsen der Teufelsmauer aus sieht. Dann messen wir den Weg zum nächsten 110-kV-Umspannwerk.']],
    q: [['The order is our judgement. Few homes with a view count most, then the view from the Teufelsmauer, then the grid. The second area is so large that a park could keep away from the homes.', '<b>A cross-check:</b> the town’s heat plan marks the same four areas on its map of possible solar parks. We compared by eye, after our own search. Satellite and aerial images of May 2026 show open fields in all four.'], [
      'Die Reihenfolge ist unsere Einschätzung. Am meisten zählt, dass wenige Häuser den Park sehen, dann der Blick von der Teufelsmauer, dann das Netz. Das zweite Gebiet ist so groß, dass ein Park Abstand zu den Häusern halten könnte.', '<b>Zur Gegenprobe:</b> Die Wärmeplanung der Stadt zeigt auf ihrer Karte möglicher Solarparks dieselben vier Gebiete. Verglichen haben wir nach Augenmaß und erst nach unserer eigenen Suche. Satelliten- und Luftbilder vom Mai 2026 zeigen in allen vieren offene Felder.']] },
  { h: ['Soil and planning', 'Boden und Planung'], p: [[
    'Good farmland should stay farmland. A federal map rates the soil: 60 to 70 points are medium, 70 to 85 high. The regional plan of 2009 also reserves areas for certain uses.'], [
    'Guter Acker soll Acker bleiben. Eine Karte des Bundes bewertet den Boden: 60 bis 70 Punkte sind mittel, 70 bis 85 hoch. Außerdem sichert der Regionalplan von 2009 Flächen für bestimmte Nutzungen.']],
    q: [['<b>No area falls away.</b> A reserve area gives its use extra weight but does not forbid others. None of the four lies in a priority area for farming, where ordinary solar parks would be ruled out. A priority area is stricter, so the one for drinking water at Neinstedt needs the closest check.',
      `<b>What the rules want:</b> the state plan of 2026 says solar parks should take up at most 2.5 % of a municipality, unless it needs more for its own supply. For Thale that is about ${D.limit} ha, existing parks included. A draft addition to the regional plan prefers fields with low to medium yield. It allows solar parks in reserve areas for mining until the deposit is used.`,
      '<b>How sure?</b> The soil map is rough (1:1,000,000) and says little about a single field. The finer map of the state was not available. So our order stays as it is. The areas of the regional plan are measured on its map, to about 50 m.'], [
      '<b>Kein Gebiet fällt weg.</b> Ein Vorbehaltsgebiet gibt seiner Nutzung mehr Gewicht, verbietet andere aber nicht. Keines der vier liegt in einem Vorranggebiet für Landwirtschaft, dort wären gewöhnliche Solarparks ausgeschlossen. Ein Vorranggebiet ist strenger, deshalb ist das für Trinkwasser bei Neinstedt am genauesten zu prüfen.',
      `<b>Was die Regeln wollen:</b> Laut Landesplan von 2026 sollen Solarparks höchstens 2,5 % einer Gemeinde einnehmen, außer sie braucht für ihre Versorgung mehr. Für Thale sind das rund ${D.limit} ha, bestehende Parks eingerechnet. Ein Entwurf zum Regionalplan bevorzugt Felder mit geringem bis mittlerem Ertrag. In Vorbehaltsgebieten für Rohstoffe erlaubt er Solarparks, bis dort abgebaut wird.`,
      '<b>Wie sicher ist das?</b> Die Bodenkarte ist grob (1:1.000.000) und sagt wenig über ein einzelnes Feld. Die feinere Karte des Landes war nicht abrufbar. Unsere Reihenfolge bleibt deshalb, wie sie ist. Die Gebiete des Regionalplans sind auf seiner Karte gemessen, auf etwa 50 m genau.']] },
  { h: ['What is left', 'Was übrig bleibt'] }
];
const LAST = STEPS.length - 1, COMPARE = LAST - 2, NEAR = 5; // from step NEAR on the camera shows the north, where land is left
// in our order; i: place in energy/sites.js, r: what the regional plan reserves most of it for, from energy/data/site_rules.json
const SITES = [
  { i: 0, r: ['reserve area for drinking water', 'Vorbehalt Trinkwasser'], n: ['North of Warnstedt, by the gravel pit', 'Nördlich von Warnstedt, an der Kiesgrube'], t: [['Our first choice. It lies beside a gravel pit, on the road to Westerhausen, with no home within 500 m. No house nearby would look at half of the park.', 'A landfill for rubble is planned in the pit, for 25 to 30 years. So the landscape stays a working one here. Rare animals live in the pit, which a park would have to respect.'], ['Unsere erste Wahl. Das Gebiet liegt neben einer Kiesgrube an der Straße nach Westerhausen, im Umkreis von 500 m steht kein Wohnhaus. Von keinem Haus in der Nähe sähe man die Hälfte des Parks.', 'In der Grube ist eine Deponie für Bauschutt geplant, für 25 bis 30 Jahre. Die Landschaft bleibt hier also ohnehin genutzt. In der Grube leben seltene Tiere, auf die ein Park Rücksicht nehmen müsste.']] },
  { i: 2, r: ['reserve area for farming', 'Vorbehalt Landwirtschaft'], n: ['Between Thale and Warnstedt', 'Zwischen Thale und Warnstedt'], t: [['By far the largest area, enough for more than two such parks, and the closest to the grid: a 110 kV line runs across it. Industry and a solar park are already there.', 'But homes are close. A park here should keep to the western part, away from Warnstedt.'], ['Mit Abstand das größte Gebiet, genug für mehr als zwei solche Parks, und am nächsten am Netz: Eine 110-kV-Leitung führt hindurch. Industrie und ein Solarpark sind schon da.', 'Dafür sind Häuser nah. Ein Park sollte sich hier auf den Westen beschränken, weg von Warnstedt.']] },
  { i: 1, r: ['reserve area for mining', 'Vorbehalt Rohstoffe'], n: ['North-east of Weddersleben', 'Nordöstlich von Weddersleben'], t: [['One large field in a single piece, with room for the whole park and hardly a home close by. But the slope faces the Teufelsmauer, and visitors there would see all of it.'], ['Ein großes Feld an einem Stück, mit Platz für den ganzen Park und kaum einem Haus in der Nähe. Der Hang ist aber der Teufelsmauer zugewandt, Besucher dort sähen ihn ganz.']] },
  { i: 3, r: ['priority area for drinking water', 'Vorrang Trinkwasser'], n: ['By the railway at Neinstedt', 'An der Bahn bei Neinstedt'], t: [['Flat land beside the railway, next to a solar park that is already there. It is too small for 40 MWp, only 1 km from the Teufelsmauer and in plain view of many homes. More suited to a smaller park.'], ['Ebenes Land an der Bahn, neben einem bestehenden Solarpark. Für 40 MWp ist es zu klein, es liegt nur 1 km von der Teufelsmauer und im Blick vieler Häuser. Eher etwas für einen kleineren Park.']] }
].map(s => { const d = D.sites[s.i], q = d.squares, n = q.length / 2, mid = k => { let a = 0; for (let i = k; i < q.length; i += 2) a += q[i]; return a / n + (D.side[0][k] + D.side[1][k]) / 2; }; return { ...s, d, at: [mid(0), mid(1)] }; });
const L = k => T[k][W.lang], num = (v, d = 0) => v.toLocaleString(W.lang ? 'de' : 'en', { maximumFractionDigits: d }), pct = v => num(v) + (W.lang ? ' %' : '%');
let now = 0, at = 0, group = null, flags = [], sheets = [], reach = 0, land = null, laid = false; // now: the step, at: the area chosen in the last step

function sheet(q) { // the squares of one area, laid over the fields in steps of 50 m
  const P = [], I = [], [[ax, az], [bx, bz]] = D.side;
  for (let i = 0; i < q.length; i += 2) for (const u of [0, .5]) for (const v of [0, .5]) { const k = P.length / 3; for (const [s, t] of [[u, v], [u + .5, v], [u + .5, v + .5], [u, v + .5]]) { const x = q[i] + ax * s + bx * t, z = q[i + 1] + az * s + bz * t; P.push(x, ground(x, z) + 5, z); } I.push(k, k + 2, k + 1, k, k + 3, k + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: getComputedStyle(document.documentElement).getPropertyValue('--thale-green').trim(), transparent: true, depthWrite: false, toneMapped: false, fog: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 })); m.renderOrder = 3; return m;
}
const mark = () => { sheets.forEach((m, i) => { m.material.opacity = now !== LAST || i === at ? .85 : .5; }); W.dirty = true; };
function build() { // land by step, then the four areas with their numbers
  if (!group) return; group.clear(); for (const m of sheets) { m.geometry.dispose(); m.material.dispose(); } flags = []; sheets = [];
  if (now < COMPARE) { if (laid) { land.tint(now, RULES, LAST); group.add(land.mesh); } }
  else SITES.forEach((s, i) => { const m = sheet(s.d.squares), f = pin(i + 1); f.position.set(s.at[0], ground(...s.at) + 30, s.at[1]); group.add(m, f); sheets.push(m); flags.push(f); });
  step(); mark();
}
export function open(scene) {
  if (group) return; reach = ctl.maxDistance; ctl.maxDistance = 60000; group = new THREE.Group(); scene.add(group); scene.fog = null; build(); // no haze, since the whole municipality is seen from far above
  land ??= layer(D.grid); land.ready.then(() => { if (laid) return; laid = true; build(); }, e => console.error(e));
}
export function close() { if (!group) return; ctl.maxDistance = reach; group.parent.fog = W.fog; group.removeFromParent(); for (const m of sheets) { m.geometry.dispose(); m.material.dispose(); } group = null; flags = []; sheets = []; W.dirty = true; }
export function step() { const k = 34 / (innerHeight - 60) * 2 * Math.tan(cam.fov * Math.PI / 360); for (const f of flags) f.scale.set(k * .76, k, 1); }
const mean = (P, n) => P.reduce((a, p) => a + p[n], 0) / P.length;
export function fly(ms) {
  if (now === LAST) { const s = SITES[at], [x, z] = s.at; return goto(x, ground(x, z), z, [-.35, .75, .6], Math.sqrt(s.d.ha) * (small() ? 330 : 280), ms); }
  const P = now < NEAR ? D.grid.corners : SITES.map(s => s.at), x = mean(P, 0), z = mean(P, 1); goto(x, ground(x, z), z, [-.4, 1.05, .69], now < NEAR ? small() ? 27000 : 28000 : small() ? 11500 : 9500, ms); // north at the top
}
const view = s => s === LAST ? 2 : s < NEAR ? 0 : 1;
export function press(d, draw, box) {
  if (d.site) { const again = now === LAST; at = +d.site; if (!again) { now = LAST; build(); } fly(); mark(); draw(); box.querySelector('.wcard').scrollIntoView({ block: 'nearest' }); box.querySelector(`[data-site="${at}"]`).focus({ preventScroll: true }); return; }
  const was = now; now = Math.max(0, Math.min(LAST, +d.sstep)); if (now === was) return; build(); draw(); box.querySelector('.eb').scrollTop = 0; if (view(was) !== view(now)) fly();
  (box.querySelector(`.wnav [data-go="${now > was ? 'next' : 'back'}"]:not(:disabled)`) || box.querySelector('.wnav button:not(:disabled)')).focus({ preventScroll: true });
}

const lang = () => W.lang ? 'de' : 'en';
const key = () => { const k = L('keys'); return `<div class="legend wkey"><span><i class="more"></i>${k[0]}</span>${now ? `<span><i class="gone"></i>${k[1]}</span>` : ''}${now > 1 ? `<span><i class="free"></i>${k[2]}</span>` : ''}</div>`; };
const funnel = () => `<h3>${L('funnel')}</h3><ul class="land wleft">${D.ha.slice(0, now + 1).map((v, i) => `<li${i === now ? ' aria-current="step"' : ''}><b>${i ? STEPS[i].n[W.lang] : L('town')}</b><span class="bar" aria-hidden="true"><i class="more" style="width:${v / D.ha[0] * 100}%"></i></span><small>${ha(i, lang())}</small></li>`).join('')}</ul>`;
const table = (h, cells, kind = '') => `<table class="four${kind}"><tr>${L(h).map(t => `<th>${t}</th>`).join('')}</tr>${SITES.map((s, i) => `<tr><td><button data-site="${i}">${i + 1}. ${s.n[W.lang]}</button></td>${cells(s).map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</table>`;
const compare = () => table('table', s => [num(s.d.see), pct(s.d.share), `${num(s.d.grid, 1)} km`]), rules = () => table('rules', s => [num(s.d.soil), s.r[W.lang]], ' plan');
function result() {
  const s = SITES[at], d = s.d, row = (k, v) => `<dt>${L(k)}</dt><dd>${v}</dd>`;
  return `<p>${L('p')}</p><p class="meta">${L('tap')}</p><ol class="wlist">${SITES.map((q, i) => `<li><button data-site="${i}" aria-pressed="${i === at}"><b>${i + 1}. ${q.n[W.lang]}</b><small>${L('sub').replace('%h', num(q.d.ha)).replace('%m', num(q.d.mwp))}</small></button></li>`).join('')}</ol>
    <div class="legend wkey"><span><i class="more"></i>${L('key')}</span></div><div class="house wcard"><h3>${s.n[W.lang]}</h3>${s.t[W.lang].map(t => `<p>${t}</p>`).join('')}<dl>${row('far', `${num(d.far)} ha`)}${row('near', num(d.near))}${row('see', L('of').replace('%a', num(d.see)).replace('%b', num(d.of)))}${row('wall', L('share').replace('%s', pct(d.share)).replace('%k', num(d.wall, 1)))}${row('grid', `${num(d.grid, 1)} km`)}${row('soil', L('points').replace('%s', num(d.soil)))}${row('plan', s.r[W.lang])}</dl></div>
    <h3>${L('sure')}</h3>${L('sureP').map(t => `<p>${t}</p>`).join('')}`;
}
export function html() {
  const s = STEPS[now], text = P => P[W.lang].map(t => `<p>${t}</p>`).join(''), go = (k, to, off) => `<button data-sstep="${to}" data-go="${k}"${off ? ' disabled' : ''}>${L(k)}</button>`;
  return `<div class="wnav">${go('back', now - 1, !now)}<span><b role="status">${L('at').replace('%n', now + 1).replace('%m', LAST + 1)}</b><span class="dots" role="group" aria-label="${L('steps')}">${STEPS.map((q, i) => `<button data-sstep="${i}" aria-label="${i + 1}. ${q.h[W.lang]}"${i === now ? ' aria-current="step"' : ''}><i></i></button>`).join('')}</span></span>${go('next', now + 1, now === LAST)}</div>
    <h3 class="wh">${now === LAST ? L('big') : s.h[W.lang]}</h3>${now && now <= RULES ? `<p class="big">${L('left').replace('%h', ha(now, lang()))}</p>` : ''}${now <= RULES ? key() : ''}${s.p ? text(s.p) : ''}${now === LAST ? result() : s.q ? (now === COMPARE ? compare() : rules()) + text(s.q) : now ? funnel() : ''}`;
}
