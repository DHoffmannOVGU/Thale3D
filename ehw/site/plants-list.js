// The searchable list of all plants recorded around Thale, a page of plants.js at #plants-list. Data: plants-list-data.js, loaded with it.
import { W } from './world.js';
import { ROWS, DAY } from './plants-list-data.js';

const fold = s => s.toLowerCase().replace(/ß/g, 'ss').normalize('NFD').replace(/[\u0300-\u036f]/g, ''), esc = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const ALL = ROWS.split('\n').map(r => { const [l, de, en, g, fam, n, y, m, key] = r.split('|'); return { l, n: [en, de], g, fam, c: +n, y: +y, m, key, q: fold([l, de, en, fam].join(' ')) }; });
const living = ALL.filter(o => o.g !== 'x');
export const COUNT = living.length;
const recent = living.filter(o => o.y >= 2000 && o.m !== 'a').length, survey = living.filter(o => o.m === 's').length;

const T = {
  h: ['All recorded plants', 'Alle nachgewiesenen Pflanzen'], find: ['Name or family', 'Name oder Familie'], kind: ['Group', 'Gruppe'], seen: ['Records', 'Nachweise'], sort: ['Order', 'Reihenfolge'],
  g: { '': ['All living plants', 'Alle lebenden Pflanzen'], f: ['Flowering plants', 'Blütenpflanzen'], c: ['Conifers', 'Nadelgehölze'], e: ['Ferns, horsetails, clubmosses', 'Farne, Schachtelhalme, Bärlappe'], m: ['Mosses and liverworts', 'Moose'], x: ['Fossils from Thale', 'Fossilien aus Thale'] },
  s: { '': ['All records', 'Alle Nachweise'], new: ['Seen since 2000', 'Seit 2000 gesehen'], old: ['Older or without a year', 'Älter oder ohne Jahr'], a: ['Unsure names', 'Unsichere Namen'] },
  o: { c: ['Most records', 'Häufigste'], n: ['By name', 'Nach Name'], y: ['Latest seen', 'Zuletzt gesehen'] },
  hits: ['kinds', 'Arten'], hit: ['kind', 'Art'], none: ['Nothing found with these settings.', 'Mit dieser Auswahl nichts gefunden.'], more: ['Show more', 'Mehr zeigen'], back: ['Plants in 3D', 'Pflanzen in 3D'], show: ['See in 3D', 'In 3D ansehen'],
  rec: ['records', 'Nachweise'], one: ['record', 'Nachweis'], last: ['last in', 'zuletzt'], ms: ['national survey, no year given', 'bundesweite Kartierung, ohne Jahr'], mu: ['no year given', 'ohne Jahr'], ma: ['named by a program from photos', 'vom Programm nach Fotos bestimmt'], mx: ['finds, about 240 million years old', 'Funde, rund 240 Millionen Jahre alt'],
  fossil: ['Leaves of a Middle Triassic flora, about 240 million years old. It is known in science as the flora of Thale, and the fern Asterotheca thalensis is named after the town. The exact place where it was found is not known. The main collection is kept in Stockholm.',
    'Blätter einer Pflanzenwelt der Mittleren Trias, rund 240 Millionen Jahre alt. In der Wissenschaft heißt sie Flora von Thale, und der Farn Asterotheca thalensis ist nach der Stadt benannt. Der genaue Fundort ist nicht bekannt. Die Hauptsammlung liegt in Stockholm.'],
  note: [`${recent} of the ${COUNT.toLocaleString('en')} living kinds have a dated record since 2000. ${survey} are known only from the national plant survey, which gives no year and counts by map squares that reach a little beyond the area. Whether these still grow here is not known. Garden plants are included, and closely related kinds are counted singly. Totals only: this list never shows where a plant grows.`,
    `Für ${recent} der ${COUNT.toLocaleString('de')} lebenden Arten gibt es einen datierten Nachweis seit 2000. ${survey} sind nur aus der bundesweiten Kartierung bekannt, die kein Jahr nennt und nach Kartenquadraten zählt, die etwas über das Gebiet hinausreichen. Ob diese hier noch wachsen, ist nicht bekannt. Gartenpflanzen sind enthalten, nah verwandte Arten einzeln gezählt. Nur Summen: Die Liste zeigt nie, wo eine Pflanze wächst.`],
  day: [`Totals from GBIF.org, read on ${DAY}, for about 9 by 12 km around Thale.`, `Summen aus GBIF.org vom ${DAY.split('-').reverse().join('.')} für rund 9 mal 12 km um Thale.`]
};
const L = k => T[k][W.lang], F = { q: '', g: '', s: '', o: 'c' }; let max = 60;
const rank = { c: (a, b) => b.c - a.c, y: (a, b) => b.y - a.y || b.c - a.c, n: (a, b) => title(a).localeCompare(title(b), W.lang ? 'de' : 'en') };
const title = o => o.n[W.lang] || o.l;
const state = o => o.g === 'x' ? `${o.c} ${L('mx')}` : o.m === 's' ? L('ms') : `${o.c} ${L(o.c === 1 ? 'one' : 'rec')}, ${o.y ? `${L('last')} ${o.y}` : L('mu')}${o.m === 'a' ? ', ' + L('ma') : ''}`;
const fits = o => (F.g ? o.g === F.g : o.g !== 'x') && (!F.s || F.g === 'x' || (F.s === 'a' ? o.m === 'a' : F.s === 'new' ? o.y >= 2000 && o.m !== 'a' : o.y < 2000)) && F.q.split(/\s+/).every(w => o.q.includes(w));

// box: the card, shown: plants with a model as { scientific name: entry of PLANTS }, src: links to the sources
export function draw(box, shown, src) {
  for (const o of ALL) { const p = shown[o.l]; if (p && o.n !== p.n) { o.n = p.n; o.q += fold(' ' + p.n.join(' ')); } } // the names used in the 3D view
  const pick = k => `<select name="${k}" aria-label="${L({ g: 'kind', s: 'seen', o: 'sort' }[k])}">${Object.entries(T[k]).map(([v, t]) => `<option value="${v}"${F[k] === v ? ' selected' : ''}>${t[W.lang]}</option>`).join('')}</select>`;
  box.innerHTML = `<h2>${L('h')}</h2><div class="pick"><input type="search" id="plantFind" value="${esc(F.q)}" placeholder="${L('find')}" aria-label="${L('find')}" enterkeyhint="search" autocomplete="off">${pick('g')}${pick('s')}${pick('o')}</div><p class="hits" role="status"></p><div class="found"></div><p class="row"><button data-plant="">‹ ${L('back')}</button></p>`;
  const list = keep => {
    if (!keep) max = 60; const hits = ALL.filter(fits).sort(rank[F.o]), fossil = F.g === 'x'; box.querySelector('[name=s]').hidden = fossil;
    box.querySelector('.hits').textContent = `${hits.length.toLocaleString(W.lang ? 'de' : 'en')} ${L(hits.length === 1 ? 'hit' : 'hits')}`;
    box.querySelector('.found').innerHTML = (fossil ? `<p>${L('fossil')}</p>` : '') + (hits.length ? `<ul>${hits.slice(0, max).map(o => `<li>${o.n[W.lang] ? `<b>${esc(o.n[W.lang])}</b> ` : ''}<a href="https://www.gbif.org/species/${o.key}" target="_blank" rel="noopener"><em lang="la">${esc(o.l)}</em></a><small>${esc([o.fam, state(o)].filter(Boolean).join(' · '))}</small>${shown[o.l] ? `<button data-plant="${shown[o.l].id}">${L('show')}</button>` : ''}</li>`).join('')}</ul>` : `<p>${L('none')}</p>`)
      + (hits.length > max ? `<button class="more">${L('more')}</button>` : '') + `<p class="meta">${fossil ? '' : L('note') + ' '}${L('day')}</p>${src(fossil ? ['flora240', 'gbif'] : ['gbif', 'flork'])}`;
  };
  const q = box.querySelector('input'); q.oninput = () => { F.q = fold(q.value.trim()); list(); };
  for (const s of box.querySelectorAll('select')) s.onchange = () => { F[s.name] = s.value; list(); };
  box.querySelector('.found').onclick = e => { if (e.target.closest('.more')) { max += 120; list(true); } };
  list();
}
