// Focus point "Companies": businesses in Thale on the map, with filters. The entries are in companies-data.js, which
// companies/build.py writes; how it does that and what is left out is in companies/README.md.
import { SRC } from './data.js';
import { items, name as source } from './notes.js';
import { ground } from './terrain.js';
import { $, stage, cam, ctl, land, light, W, goto, follow, outside, ren, root, size } from './world.js';
import { today } from './thale.js';
import { FOCUS } from './focus.js';
import { folding, folded, side } from './phone.js';
import { CATS, PARTS, ROWS, STATS } from './companies-data.js';
import { VISIT } from './company-tabs.js';
import { names } from './company-names.js';
import { fits } from './company-words.js';

Object.assign(SRC, {
  ovt: ['Overture Maps: places, release 2026-12-16 (Meta, Microsoft and others, CDLA-Permissive-2.0; Foursquare, Apache-2.0; AllThePlaces, CC0)', 'https://docs.overturemaps.org/attribution/'],
  fsq: ['Foursquare Open Source Places: © 2024 Foursquare Labs, Inc.', 'https://opensource.foursquare.com/os-places/'],
  addr: ['Address points: © GeoBasis-DE / LVermGeo ST, dl-de/by-2-0, changed', 'https://www.lvermgeo.sachsen-anhalt.de/'],
  town: ['Stadt Thale: practices and pharmacies', 'https://stadt.bodetal.de/leben-in-thale/medizinische-einrichtungen'],
  town2: ['Stadt Thale: care for older people', 'https://stadt.bodetal.de/soziales/senioren'],
  town3: ['Stadt Thale: housing companies', 'https://stadt.bodetal.de/leben-in-thale/wohnen-in-thale'],
  isek: ['Stadt Thale: development plan 2040 (PDF)', 'https://stadt.bodetal.de/fileadmin/user_upload/Dokumente/Aktuelles/Integriertes_Stadtentwicklungskonzept_Thale_2040_inkl._Anlagen.pdf'],
  ddw: ['Die Deutsche Wirtschaft: companies in Thale', 'https://die-deutsche-wirtschaft.de/standort/thale/'],
  impl: ['Implisense: THALETEC GmbH', 'https://implisense.com/en/companies/thaletec-gmbh-thale-DEOS3QAY2X69'],
  impl2: ['Implisense: company profiles', 'https://implisense.com/'],
  harznews: ['harz.news, 14 May 2025, on Schunk in Thale', 'https://harz.news/'],
  team: ['Evangelische Stiftung Neinstedt: addresses of its workshops', 'https://www.teamwork-wfbm.de/wfbm/anfahrt/'],
  kuriere: ['Stadt Thale: Thale Kurier, issues July 2025 to December 2026', 'https://stadt.bodetal.de/thalekurier'],
  fair: ['Schweissen & Schneiden 2025: list of exhibitors', 'https://www.schweissen-schneiden.com/joining-cutting-surfacing/exhibitor-list/']
});

const CAT = { // colour, name
  make: ['#7a5cff', 'Industry', 'Industrie'], craft: ['#e07b00', 'Building & trades', 'Bau & Handwerk'], auto: ['#5f6b7a', 'Vehicles & transport', 'Fahrzeuge & Transport'],
  farm: ['#6b8e23', 'Farming & animals', 'Landwirtschaft & Tiere'], shop: ['#d81b72', 'Shops', 'Geschäfte'], food: ['#d32f2f', 'Food & drink', 'Essen & Trinken'],
  stay: ['#0b72d0', 'Hotels & camping', 'Hotels & Camping'], let: ['#35a7e8', 'Holiday lets', 'Ferienwohnungen'], fun: ['#c9a400', 'Leisure & culture', 'Freizeit & Kultur'],
  health: ['#00917c', 'Health & care', 'Gesundheit & Pflege'], svc: ['#8d5a3b', 'Services & finance', 'Dienste & Finanzen']
};
// The same map serves two tabs. Each has independent groups with a switch of their own; only the businesses have kinds to choose from.
const TABS = { companies: ['biz', 'make'], visit: VISIT };
const GROUPS = { biz: ['Businesses', 'Betriebe'], make: ['Industry', 'Industrie'], stay: ['Hotels', 'Hotels'], let: ['Holiday lets', 'Ferienwohnungen'], food: ['Restaurants', 'Restaurants'] }, groupOf = c => GROUPS[c] ? c : 'biz', KINDS = CATS.filter(c => !GROUPS[c]);
let tab = 'companies'; const firms = () => tab === 'visit' ? GUEST : TRADE;
const LISTS = { m: 'Meta', f: 'Foursquare', b: 'BrightQuery', i: 'Microsoft', u: 'Uberall', a: 'AllThePlaces', o: 'OpenStreetMap' };
const T = {
  h: { companies: ['Companies in Thale', 'Unternehmen in Thale'], visit: ['Stay & eat', 'Übernachten & Essen'] }, find: ['Search by name or street', 'Name oder Straße suchen'], kind: ['Kind of business', 'Art des Betriebs'], show: ['Show on the map', 'Auf der Karte zeigen'], all: ['All businesses', 'Alle Betriebe'],
  part: ['Part of town', 'Ortsteil'], parts: ['All parts of town', 'Alle Ortsteile'], core: ['Thale (town)', 'Thale (Kernstadt)'], sure: ['How sure', 'Wie sicher'],
  s0: ['Incl. unsure', 'Auch unsichere'], s1: ['Confirmed only', 'Nur bestätigte'], s2: ['Without unsure', 'Ohne unsichere'], s4: ['Also possibly closed', 'Auch evtl. geschlossene'],
  key: ['unsure: not confirmed that they still exist', 'unsicher: Bestehen nicht bestätigt'], still: ['Still there?', 'Gibt es ihn noch?'],
  k: [{ kurier: 'In the Thale Kurier of ', active: 'Own website in use, December 2026', undated: 'Website online, but nothing recent on it', silent: 'Website did not answer, December 2026', gone: 'The old web address now shows something else', moved: 'Seems to have moved away', 3: 'Not confirmed', 4: 'Probably not' },
    { kurier: 'Im Thale Kurier, ', active: 'Eigene Website in Betrieb, Dezember 2026', undated: 'Website erreichbar, aber ohne aktuelle Angaben', silent: 'Website antwortete nicht, Dezember 2026', gone: 'Die alte Webadresse zeigt jetzt etwas anderes', moved: 'Offenbar weggezogen', 3: 'Nicht bestätigt', 4: 'Vermutlich nicht' }],
  hit: ['match', 'Treffer'], hits: ['matches', 'Treffer'], inVisit: ['under “Stay & eat”', 'unter „Übernachten & Essen“'], inTrade: ['under “Businesses”', 'unter „Unternehmen“'],
  off: ['Switch on a group above to see it on the map.', 'Schalten Sie oben eine Gruppe ein, um sie auf der Karte zu sehen.'], none: ['Nothing matches these filters.', 'Kein Eintrag passt zu diesen Filtern.'], reset: ['Clear filters', 'Filter löschen'], more: ['Show more', 'Mehr anzeigen'], back: ['Back to the list', 'Zurück zur Liste'], here: ['at this place', 'an diesem Ort'], others: ['+ # more', '+ # weitere'], about: ['Only roughly here', 'Nur ungefähr hier'], partly: ['Some only roughly here', 'Teils nur ungefähr hier'],
  st: [['', 'Checked with a second, reliable source', 'Listed in several data sets, not checked further', 'In one data set only, not confirmed', 'May be closed: an old entry, or marked as closed'],
    ['', 'Mit einer zweiten, verlässlichen Quelle geprüft', 'In mehreren Datensätzen, nicht weiter geprüft', 'Nur in einem Datensatz, nicht bestätigt', 'Vielleicht geschlossen: alter oder als geschlossen markierter Eintrag']],
  short: [['', 'checked', 'several lists', 'unsure', 'may be closed'], ['', 'geprüft', 'mehrere Listen', 'unsicher', 'evtl. geschlossen']],
  area: ['Only the area is shown, because this may be run from a home.', 'Nur die Gegend ist gezeigt, weil es ein Betrieb in einer Wohnung sein kann.'], jobs: ['Employees', 'Beschäftigte'], since: ['Founded', 'Gegründet'], web: ['Website', 'Website'], lists: ['Data', 'Daten'],
  chain: ['Branch list of the company', 'Filialliste des Unternehmens'], david: ['Local knowledge', 'Ortskenntnis'], aboutH: { companies: ['About the company map', 'Über die Unternehmenskarte'], visit: ['About places to stay and eat', 'Über Unterkünfte und Lokale'] }
};
const L = k => T[k][W.lang], name = c => CAT[c][1 + W.lang], partName = p => p ? PARTS[p] : L('core');
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), fold = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss');
const FIRMS = ROWS.map(([n, c, p, st, x, z, a, area, web, src, ref, jobs, since, k]) => ({ n, c: CATS[c], p, st, x, z, y: ground(x, z) + 6, a, area, web: /^https?:\/\//.test(web) ? web : '', src, ref, jobs, since, k, q: fold(n + ' ' + a), w: fold(n).split(/[^a-z0-9]+/) }));

const GUEST = VISIT.flatMap(c => FIRMS.filter(f => f.c === c)), TRADE = FIRMS.filter(f => !VISIT.includes(f.c));

// ---- filters
const F = { on: new Set(TABS.companies), cats: new Set(), part: -1, sure: 0, q: '' }; let typed = '', hits = [], sel = null, group = null, max = 60, top = 0; // top: how far the list was scrolled when an entry opened
const sure = f => [f.st < 4, f.st === 1, f.st < 3, true][F.sure];
const pass = f => sure(f) && (F.part < 0 || f.p === F.part) && fits(f, F.q);
function filter() {
  const all = firms().filter(pass), kind = f => groupOf(f.c) !== 'biz' || !F.cats.size || F.cats.has(f.c), n = {}; hits = all.filter(f => F.on.has(groupOf(f.c)) && kind(f)).sort((a, b) => (a.st > 2) - (b.st > 2)); /* confirmed ones first */ if (sel && !hits.includes(sel)) sel = null; group = null; max = 60;
  for (const f of all) { n[f.c] = (n[f.c] || 0) + 1; if (kind(f)) n['+' + groupOf(f.c)] = (n['+' + groupOf(f.c)] || 0) + 1; }
  for (const b of box.querySelectorAll('[data-group]')) { const c = b.dataset.group; b.setAttribute('aria-checked', F.on.has(c)); b.querySelector('small').textContent = n['+' + c] || 0; }
  box.querySelector('.fc').hidden = !F.on.has('biz');
  for (const b of box.querySelectorAll('[data-cat]')) { const c = b.dataset.cat; b.setAttribute('aria-pressed', c ? F.cats.has(c) : !F.cats.size); if (c) b.querySelector('small').textContent = n[c] || 0; }
  list(); W.dirty = true;
}
function fit(fs, ms = 1200) { // brings the given companies into view, seen from the south
  if (!fs.length) return; const xs = fs.map(f => f.x), zs = fs.map(f => f.z), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), x = (x0 + x1) / 2, z = (z0 + z1) / 2;
  goto(x, ground(x, z), z, [-.42, 1, .72], Math.min(13000, Math.max(420, Math.hypot(x1 - x0, z1 - z0) * 1.45)), ms);
}

// ---- panel
let box, map, g;
const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'companies.css'; const styled = new Promise(r => { css.onload = css.onerror = r; }); document.head.append(css); await styled; // the camera is set by the size of the panel
function make() {
  map = document.createElement('canvas'); map.id = 'firmMap'; map.setAttribute('aria-hidden', 'true'); g = map.getContext('2d'); ren.domElement.after(map);
  box = document.createElement('section'); box.id = 'firms'; box.tabIndex = -1; stage.append(box); folding(['firms'], size);
  box.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.group) { F.on.has(d.group) ? F.on.delete(d.group) : F.on.add(d.group); filter(); }
    else if ('cat' in d) { if (!d.cat) F.cats.clear(); else F.cats.has(d.cat) ? F.cats.delete(d.cat) : F.cats.add(d.cat); filter(); }
    else if (d.i) pick(FIRMS[d.i], true); else if ('back' in d) { if (sel && history.state?.firm >= 0) history.back(); else back(); }
    else if ('other' in d) { carry = F.q; location.hash = tab === 'visit' ? 'companies' : 'visit'; } else if ('more' in d) { max += 120; list(true); }
    else if ('reset' in d) { F.cats.clear(); F.part = -1; F.sure = 0; F.q = ''; shell(); }
  });
  box.addEventListener('input', e => { if (e.target.type === 'search') { typed = e.target.value; F.q = fold(typed.trim()); filter(); } });
  box.addEventListener('change', e => { const v = +e.target.value; if (e.target.name === 'part') { F.part = v; filter(); fit(v < 0 ? firms().filter(f => !f.p) : hits.length ? hits : firms().filter(f => f.p === v)); } else if (e.target.name === 'sure') { F.sure = v; filter(); } });
  addEventListener('popstate', () => { if (W.view !== view || !view.mine(location.hash.slice(1))) return; const f = open(); if (f) { sel = f; list(); W.dirty = true; } else if (sel) back(); }); // "Back" of the browser closes an entry
  let down = null; const el = ren.domElement; // a tap, not a drag
  el.addEventListener('pointerdown', e => { down = W.view === view && e.isPrimary ? [e.clientX, e.clientY] : null; });
  el.addEventListener('pointerup', e => { if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 7) tap(e.clientX, e.clientY, e.pointerType === 'mouse' ? 4 : 12); down = null; });
  el.addEventListener('pointermove', e => { if (W.view === view && e.pointerType === 'mouse' && !e.buttons) el.style.cursor = at(e.clientX, e.clientY, 3) || label(e.clientX, e.clientY) ? 'pointer' : ''; });
}
function shell() {
  const opt = (v, t, on) => `<option value="${v}"${on ? ' selected' : ''}>${esc(t)}</option>`, order = PARTS.map((_, i) => i).filter(i => i).sort((a, b) => PARTS[a].localeCompare(PARTS[b], 'de'));
  box.innerHTML = `<div class="fh"><h2>${esc(T.h[tab][W.lang])}</h2><p class="fn" role="status"></p></div>
    <input type="search" placeholder="${L('find')}" aria-label="${L('find')}" enterkeyhint="search" autocomplete="off">
    <div class="fg" role="group" aria-label="${L('show')}">${TABS[tab].map(c => `<button role="switch" data-group="${c}"><b>${CAT[c] ? `<i style="background:${CAT[c][0]}"></i>` : ''}${GROUPS[c][W.lang]}</b><small></small></button>`).join('')}</div>
    <div class="fc" hidden role="group" aria-label="${L('kind')}"><button data-cat="">${L('all')}</button>${KINDS.map(c => `<button data-cat="${c}"><i style="background:${CAT[c][0]}"></i>${esc(name(c))} <small></small></button>`).join('')}</div>
    <div class="fs"><select name="part" aria-label="${L('part')}">${opt(-1, L('parts'), F.part < 0)}${[0, ...order].map(i => opt(i, partName(i), F.part === i)).join('')}</select><select name="sure" aria-label="${L('sure')}">${['s0', 's2', 's1', 's4'].map(k => { const v = { s0: 0, s1: 1, s2: 2, s4: 3 }[k]; return opt(v, L(k), F.sure === v); }).join('')}</select></div>
    <div class="fl" tabindex="-1"></div>`;
  box.querySelector('input').value = F.q && typed; const s = sel; filter(); if (s && hits.includes(s)) { sel = s; list(); }
}
const dot = f => f.st > 2 ? `<i class="q" style="border-color:${CAT[f.c][0]}">?</i>` : `<i style="background:${CAT[f.c][0]}"></i>`;
const seen = f => { const t = T.k[W.lang], m = /^(\d{4})-(\d\d)$/.exec(f.k); return m ? t.kurier + new Date(+m[1], m[2] - 1).toLocaleDateString(W.lang ? 'de' : 'en-GB', { month: 'long', year: 'numeric' }) : t[f.k] || t[f.st] || ''; };
const line = f => `<button data-i="${FIRMS.indexOf(f)}">${dot(f)}<span><b>${esc(f.n)}</b><small>${esc([f.a, partName(f.p)].filter(Boolean).join(', '))}${f.st > 2 ? ' · ' + T.short[W.lang][f.st] : ''}</small></span></button>`;
function list(keep) {
  const el = box.querySelector('.fl'), shown = group || hits, y = el.scrollTop; box.classList.toggle('one', !!sel); box.querySelector('.fn').textContent = hits.length;
  el.innerHTML = sel ? card(sel) : (group ? `<p class="meta">${group.length} ${L('here')}</p>` : '') + (shown.some(f => f.st > 2) ? `<p class="key"><i class="q">?</i>${shown.filter(f => f.st > 2).length} ${L('key')}</p>` : '') + (shown.length ? shown.slice(0, max).map(line).join('') : F.on.size ? `<p>${L('none')}</p><button class="go" data-reset>${L('reset')}</button>` : `<p>${L('off')}</p>`) + (shown.length > max ? `<button class="go" data-more>${L('more')}</button>` : '') + elsewhere() + (group ? `<button class="go" data-back>${L('back')}</button>` : '');
  el.scrollTop = keep ? y : 0;
}
function card(f) {
  const link = (u, t) => `<a href="${esc(u)}" target="_blank" rel="noopener nofollow">${esc(t)}</a>`, refs = f.ref === 'town' ? f.c === 'svc' ? ['town3'] : ['town'] : [f.ref], row = (k, v) => v ? `<dt>${k}</dt><dd>${v}</dd>` : '';
  const ref = f.ref === 'chain' || f.ref === 'david' ? L(f.ref) : f.ref ? refs.map(r => link(SRC[r][1], source(r))).join('') : '', data = [...f.src].map(k => LISTS[k]).join(', ');
  return `<button class="go" data-back>‹ ${L('back')}</button><h3>${esc(f.n)}</h3><p class="kind">${dot(f)}${esc(name(f.c))}</p><p>${esc([f.a, partName(f.p)].filter(Boolean).join(', '))}</p>${f.area ? `<p class="meta">${L('area')}</p>` : ''}
    <dl>${row(L('jobs'), esc(f.jobs))}${row(L('since'), esc(f.since))}${row(L('web'), f.web && link(f.web, f.web.replace(/^https?:\/\/(www\.)?/, '').split('/')[0]))}${row(L('still'), seen(f))}${row(L('sure'), T.st[W.lang][f.st])}${row(L('lists'), [data, ref].filter(Boolean).join('<br>'))}</dl>`;
}
// An open entry is a step of its own in the browser's history. The address stays that of the list, since entries have no lasting number
const open = () => hits.includes(FIRMS[history.state?.firm]) ? FIRMS[history.state.firm] : null;
function back() { sel = null; list(); box.querySelector('.fl').scrollTop = top; W.dirty = true; box.querySelector('.fl').focus({ preventScroll: true }); }
// The other tab may have what someone looks for: bakeries are under "Stay & eat", not under "Businesses"
let carry = '';
function elsewhere() {
  if (!F.q || group) return ''; const visit = tab !== 'visit', n = (visit ? GUEST : TRADE).filter(f => f.st < 4 && fits(f, F.q)).length;
  return n ? `<button class="go" data-other>${n} ${L(n > 1 ? 'hits' : 'hit')} ${esc(L(visit ? 'inVisit' : 'inTrade'))} ›</button>` : '';
}
function pick(f, fly) { if (!sel) top = box.querySelector('.fl').scrollTop; try { history[sel ? 'replaceState' : 'pushState']({ firm: FIRMS.indexOf(f) }, ''); } catch {} sel = f; list(); W.dirty = true; if (fly) { const d = cam.position.clone().sub(ctl.target).normalize(); goto(f.x, f.y, f.z, [d.x, Math.max(.45, d.y), d.z], Math.min(f.p ? 1300 : 700, cam.position.distanceTo(ctl.target)), 900); } }

// ---- dots on the map, drawn over the picture; dots that would touch are joined into one with a number
const GREY = '#c3c8bf'; let dots = [], labels = [], taken = []; const colour = k => getComputedStyle(root).getPropertyValue(k).trim(); let ink = {};
const at = (cx, cy, slack) => { const s = stage.getBoundingClientRect(), x = cx - s.left, y = cy - s.top; let best = null, d = 1e9; for (const o of dots) { const q = Math.hypot(o.x - x, o.y - y) - o.r; if (q < slack && q < d) { d = q; best = o; } } return best; };
const label = (cx, cy) => { const s = stage.getBoundingClientRect(), x = cx - s.left, y = cy - s.top, l = labels.find(({ q }) => x >= q[0] && x <= q[2] && y >= q[1] && y < q[3]); return l && { f: l.f }; }; // a tap on a name opens that entry
function tap(cx, cy, slack) {
  const o = at(cx, cy, slack) || label(cx, cy); if (!o) return; if (folded()) box.querySelector('.folder').click(); if (o.f.length === 1) { pick(o.f[0]); return; }
  const span = Math.max(...o.f.map(f => Math.hypot(f.x - o.f[0].x, f.z - o.f[0].z)));
  if (span < 60 || cam.position.distanceTo(ctl.target) < 260) { sel = null; group = o.f; list(); } else fit(o.f, 900);
}
const v = cam.position.clone();
function place() {
  const w = ren.domElement.clientWidth, h = ren.domElement.clientHeight, r = Math.min(devicePixelRatio, 2); if (map.width !== Math.round(w * r) || map.height !== Math.round(h * r)) { map.width = Math.round(w * r); map.height = Math.round(h * r); }
  g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, w, h); dots = []; const CELL = 30, grid = new Map();
  const order = sel ? [sel, ...hits] : hits;
  for (const f of order) {
    if (f === sel && dots.length) continue; v.set(f.x, f.y, f.z).project(cam); if (v.z > 1) continue; const x = (v.x + 1) / 2 * w, y = (1 - v.y) / 2 * h; if (x < -20 || y < -20 || x > w + 20 || y > h + 20) continue;
    let o = null; if (f !== sel) { const i = Math.floor(x / CELL), j = Math.floor(y / CELL); for (let a = i - 1; a <= i + 1 && !o; a++) for (let b = j - 1; b <= j + 1 && !o; b++) o = (grid.get(a + '|' + b) || []).find(p => p.k === groupOf(f.c) && Math.hypot(p.x - x, p.y - y) < 26); if (o) { o.f.push(f); continue; } }
    o = { x, y, k: groupOf(f.c), f: [f] }; dots.push(o); if (f !== sel) { const k = Math.floor(x / CELL) + '|' + Math.floor(y / CELL); grid.has(k) ? grid.get(k).push(o) : grid.set(k, [o]); }
  }
  for (const o of dots) o.r = o.f[0] === sel ? 11 : o.f.length > 1 ? Math.min(20, 10 + Math.log2(o.f.length) * 1.7) : o.f[0].st > 2 ? 8 : 7;
  for (let i = 0; i < 6 && dots.length < 250; i++) for (let m = 0; m < dots.length; m++) for (let j = m + 1; j < dots.length; j++) { // groups are not joined: where dots overlap, they move aside
    const a = dots[m], b = dots[j];
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), q = (a.r + b.r + 1 - d) / 2; if (q > 0) { const ux = d > .5 ? dx / d : 1, uy = d > .5 ? dy / d : 0, ka = a.f[0] === sel ? 0 : 1, kb = b.f[0] === sel ? 0 : 1; a.x -= ux * q * ka; a.y -= uy * q * ka; b.x += ux * q * kb; b.y += uy * q * kb; } }
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 2;
  for (const o of [...dots].reverse()) {
    const n = o.f.length, me = o.f[0] === sel, same = o.f.every(f => f.c === o.f[0].c);
    g.beginPath(); g.arc(o.x, o.y, o.r, 0, 7); const c = CAT[o.f[0].c][0], odd = o.f.filter(f => f.st > 2).length; g.fillStyle = n > 1 ? ink.card : odd ? GREY : c; g.fill(); g.strokeStyle = me ? ink.ink : n > 1 ? same ? c : ink.brand : odd ? c : '#fff'; g.lineWidth = me ? 4 : n > 1 ? 3.5 : 2; g.stroke();
    if (n > 1 && odd) { g.beginPath(); g.arc(o.x, o.y, o.r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * odd / n); g.strokeStyle = GREY; g.stroke(); } // the grey part of the ring: the share of unsure entries
    if (n === 1 && odd) { g.fillStyle = '#1b1f1a'; g.font = '700 11px Barlow,system-ui,sans-serif'; g.fillText('?', o.x, o.y + .5); }
    if (n > 1) { g.fillStyle = ink.ink; g.font = '600 13px Barlow,system-ui,sans-serif'; g.fillText(n, o.x, o.y + .5); }
  }
  labels = names(g, dots, sel, ink, w, h, taken, { more: L('others'), area: L('about'), part: L('partly') }, cam.position.distanceTo(ctl.target) < 1400); // taken: the panel and the round buttons
}

const inks = () => { ink = { brand: colour('--brand'), soft: colour('--soft') }; const s = getComputedStyle(box); ink.card = s.backgroundColor; ink.ink = s.color; };
const n = k => firms().filter(k).length;
const view = {
  show(h, ms) {
    if (!box) make(); root.classList.add('firms'); outside(); today(true); land.year(2026, true, true); for (const f of FIRMS) f.y = ground(f.x, f.z) + 6; light(700, -100, 1700); W.dirty = true; land.tags.children.forEach(s => { s.visible = !FOCUS.some(f => f.tag && s.name.startsWith(f.tag)); });
    const c = h.split('-')[1], t = VISIT.includes(c) || h === 'visit' ? 'visit' : 'companies'; if (t !== tab || !F.on.size) { tab = t; sel = group = null; F.on = new Set(TABS[t]); F.cats.clear(); F.part = -1; F.sure = 0; F.q = carry; } carry = ''; if (CAT[c]) { F.on = new Set([groupOf(c)]); F.cats = new Set(GROUPS[c] ? [] : [c]); F.part = -1; F.sure = 0; F.q = ''; } sel = FIRMS[history.state?.firm] || null; shell(); inks(); size(); fit(firms().filter(f => !f.p && f.st < 4 && Math.hypot(f.x - 900, f.z) < 1500), ms);
  },
  mine: h => (VISIT.includes(h.split('-')[1]) || h === 'visit' ? 'visit' : 'companies') === tab,
  hide() { root.classList.remove('firms'); today(false); land.tags.children.forEach(s => { s.visible = true; }); g.clearRect(0, 0, 1e5, 1e5); dots = []; labels = []; ren.domElement.style.cursor = ''; },
  text: () => shell(), theme: () => { if (box) inks(); }, frame: () => follow(0), place,
  size(w, h) { const p = box.getBoundingClientRect(), s = stage.getBoundingClientRect(); taken = [p, $('tools').getBoundingClientRect()].map(q => [q.left - s.left, q.top - s.top, q.right - s.left, q.bottom - s.top]); if (side()) cam.setViewOffset(w, h, folded() ? 0 : -(p.right - s.left) / 2, 0, w, h); else cam.setViewOffset(w, h, 0, (s.bottom - p.top) / 2, w, h); },
  about() {
    const de = W.lang, visit = tab === 'visit', N = firms().length, c = k => n(f => f.c === k), k = [1, 2, 3, 4].map(i => n(f => f.st === i)), P = de ? [
      (visit ? `Die Karte zeigt ${N} Einträge im Gebiet der Stadt Thale mit allen Ortsteilen: ${c('stay')} Hotels, Pensionen und Campingplätze, ${c('let')} Ferienwohnungen und Ferienhäuser und ${c('food')} Restaurants, Cafés, Imbisse und Bäckereien. Freie Zimmer, Preise und Öffnungszeiten zeigt sie nicht. ` : `Die Karte zeigt ${N} Einträge im Gebiet der Stadt Thale mit allen Ortsteilen. Betriebe und Industrie sind getrennte Gruppen mit eigenem Schalter. Unterkünfte und Lokale stehen unter „Übernachten & Essen“. `) + `Die Karte ist kein amtliches Verzeichnis. Ein vollständiges, offenes Verzeichnis gibt es nicht.`,
      `Grundlage beider Karten, für Betriebe und für Unterkünfte und Lokale, sind ${STATS.listings.toLocaleString('de')} Einträge aus offenen Ortsdaten mehrerer Anbieter. Einträge zum selben Betrieb sind zusammengefasst, ${STATS.merged.toLocaleString('de')} blieben übrig. Weggelassen sind ${STATS.person}, die nur den Namen einer Privatperson nennen, und Orte, die keine Betriebe sind, etwa Schulen, Kirchen und Denkmäler.`,
      `Wie sicher: ${k[0]} sind mit einer zweiten Quelle geprüft, ${k[1]} stehen in mehreren Datensätzen oder haben eine aktuelle Website, ${k[2]} sind unsicher. Weitere ${k[3]} sind vielleicht geschlossen und zunächst ausgeblendet. Unsichere sind grau mit Fragezeichen; bei Punkten mit Zahl zeigt der graue Teil des Rings ihren Anteil.`,
      `Gibt es sie noch: Dafür wurden 18 Ausgaben des Thale Kuriers von Juli 2025 bis Dezember 2026 durchsucht; ${STATS.kurier} Einträge beider Karten kommen dort als bestehender Betrieb vor. Außerdem wurden am 27. Dezember 2026 die Websites von ${STATS.web} unsicheren Einträgen aufgerufen, ${STATS.active} davon mit Angaben ab 2024. Eine stumme Website beweist keine Schließung, und nicht jeder bestehende Betrieb steht in der Zeitung.`,
      `Wie vollständig: Von 44 Praxen, Apotheken, Pflegeeinrichtungen und Wohnungsunternehmen auf den Listen der Stadt enthielten die offenen Daten 38, also 86 %. Die sechs fehlenden sind ergänzt. Von ${STATS.osm} Betrieben, die Freiwillige in OpenStreetMap eingetragen haben (Stand November 2024), waren ${STATS.osmKnown} schon enthalten, also ${Math.round(STATS.osmKnown / STATS.osm * 100)} %; auch die übrigen sind ergänzt. Bei Handwerk und kleinen Betrieben ist die Lücke unbekannt und vermutlich größer. Zum Vergleich: Für ihr Konzept Thale 2040 schrieb die Stadt 399 Betriebe und Einrichtungen an.`,
      'Private Angaben: Es gibt keine Telefonnummern und Mailadressen. Betriebe, die in einer Wohnung liegen können, sind nur in der Straßenmitte oder im Ortsteil gezeigt. Wer einen Fehler findet oder nicht gezeigt werden möchte, kann das im Projekt auf GitHub melden.',
      'Branchen sind aus den Daten abgeleitet und von Hand durchgesehen. Beschäftigte und Gründungsjahr stehen nur dort, wo eine Quelle sie nennt.'] : [
      (visit ? `The map shows ${N} entries in the municipality of Thale with all its villages: ${c('stay')} hotels, guest houses and campsites, ${c('let')} holiday lets and ${c('food')} restaurants, cafés, snack bars and bakeries. It does not show free rooms, prices or opening hours. ` : `The map shows ${N} entries in the municipality of Thale with all its villages. Businesses and industry are separate groups with their own switch. Places to stay and eat are under “Stay & eat”. `) + `The map is not an official register. No complete open register exists.`,
      `Both maps, for businesses and for places to stay and eat, are based on ${STATS.listings.toLocaleString('en')} listings in open place data from several providers. Listings of the same business were joined, which left ${STATS.merged.toLocaleString('en')}. Left out are ${STATS.person} that only name a private person, and places that are not businesses, such as schools, churches and monuments.`,
      `How sure: ${k[0]} are checked with a second source, ${k[1]} are in several data sets or have a current website, ${k[2]} are unsure. Another ${k[3]} may be closed and are hidden at first. Unsure ones are grey with a question mark; on dots with a number, the grey part of the ring shows their share.`,
      `Do they still exist: 18 issues of the town’s paper Thale Kurier, from July 2025 to December 2026, were searched, and ${STATS.kurier} entries of both maps appear there as working businesses. On 27 December 2026 the websites of ${STATS.web} unsure entries were opened too, and ${STATS.active} of them carry something from 2024 or later. A silent website does not prove a closure, and not every working business is in the paper.`,
      `How complete: of 44 practices, pharmacies, care homes and housing companies on the town’s own lists, the open data held 38, or 86%. The six missing ones were added. Of ${STATS.osm} businesses that volunteers mapped in OpenStreetMap (as of November 2024), ${STATS.osmKnown} were already there, or ${Math.round(STATS.osmKnown / STATS.osm * 100)}%; the others were added too. For trades and small firms the gap is unknown and probably larger. For comparison, the town wrote to 399 businesses and institutions for its plan Thale 2040.`,
      'Private details: there are no telephone numbers or mail addresses. Businesses that may be run from a home are shown only in the middle of their street or part of town. To report a mistake, or to be taken off the map, use the project on GitHub.',
      'Industries come from the data and were gone through by hand. Employees and founding year are given only where a source names them.'];
    const used = ['ovt', 'fsq', 'addr', 'osm', 'town', 'town2', 'town3', 'isek', 'museum', 'ddw', 'impl', 'impl2', 'harznews', 'fair', 'kuriere', 'team'];
    return `<h2>${T.aboutH[tab][W.lang]}</h2>${P.map(p => `<p>${p}</p>`).join('')}<ul>${items(used)}<li><a href="https://github.com/DHoffmannOVGU/thale3d" target="_blank" rel="noopener">GitHub: thale3d</a></li></ul>`;
  }
};
export default view;
