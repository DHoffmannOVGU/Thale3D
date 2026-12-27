// Address search of "Solar and wind": street and house number to a roof. The addresses load when someone first uses the field
// or taps a roof (energy/addresses.js, written by energy/tools/page.py).
import { W } from './world.js';

const T = {
  label: ['Find a roof by address', 'Dach über die Adresse finden'], hint: ['Street and number', 'Straße und Hausnummer'], none: ['No roof found for this address.', 'Zu dieser Adresse wurde kein Dach gefunden.'], fail: ['The addresses could not be loaded.', 'Die Adressen ließen sich nicht laden.'], one: ['address', 'Adresse'], many: ['addresses', 'Adressen']
};
const L = k => T[k][W.lang], esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
// "Bergstr. 4a" finds "Bergstraße 4 A"
const plain = s => s.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/str(asse|\.|\b)/g, 'str').replace(/[^a-z0-9]+/g, ' ').replace(/(\d) ?([a-z])\b/g, '$1$2').replace(/ str\b/g, 'str').trim();
let streets = null, names = null, wait = null;
export const load = () => wait ||= import('./energy/addresses.js').then(m => {
  names = new Map(); streets = Object.entries(m.default).map(([name, text]) => ({ name, key: plain(name), houses: text.split(';').map(h => { const [no, square, place, x, z] = h.split(','); names.set(square + '/' + place, [name, no]); return { street: name, no, key: plain(no), square, place: +place, x: +x, z: +z }; }) }));
}).catch(e => { wait = null; throw e; });
export const loaded = () => !!names, nameOf = (square, place) => names?.get(square + '/' + place)?.join(' '), streetOf = (square, place) => names?.get(square + '/' + place)?.[0];

function search(text) { // houses if the street is clear, otherwise streets
  const q = plain(text), m = q.match(/^(.*?) ?(\d+[a-z]?)$/), name = m ? m[1].trim() : q, no = m?.[2]; if (name.length < 2) return [];
  let hit = streets.filter(s => s.key.startsWith(name)); if (hit.length < 6) hit = hit.concat(streets.filter(s => !hit.includes(s) && (s.key.includes(' ' + name) || name.length > 3 && s.key.includes(name)))); const same = hit.find(s => s.key === name); if (same) hit = [same, ...hit.filter(s => s !== same)];
  if (!no) return hit.length === 1 || same ? [...hit[0].houses.slice(0, 40), ...hit.slice(1, 5)] : hit.slice(0, 8);
  const at = n => hit.flatMap(s => s.houses.filter(h => h.key === n || h.key.replace(/[a-z]$/, '') === n)).sort((a, b) => (b.key === n) - (a.key === n)).slice(0, 8), exact = at(no);
  return exact.length ? exact : at(no.replace(/[a-z]$/, '')); // no 4a: offer 4
}
export const field = value => `<div class="find"><label for="efind">${L('label')}</label><input id="efind" type="search" autocomplete="off" enterkeyhint="search" placeholder="${L('hint')}" value="${esc(value || '')}" role="combobox" aria-expanded="false" aria-controls="efound"><ul id="efound" hidden></ul></div>`;
export function wire(box, pick) { // pick: called with the chosen house
  const input = box.querySelector('#efind'), list = box.querySelector('#efound'); if (!input) return; let found = [];
  const say = t => { list.innerHTML = t ? `<li role="status">${t}</li>` : ''; list.hidden = !t; input.setAttribute('aria-expanded', 'false'); };
  const show = () => {
    if (!streets) return; found = search(input.value); if (!found.length) { say(plain(input.value).length > 3 ? L('none') : ''); return; }
    list.innerHTML = found.map((f, i) => `<li><button data-found="${i}">${f.houses ? `${esc(f.name)}<small>${f.houses.length} ${L(f.houses.length > 1 ? 'many' : 'one')}</small>` : esc(`${f.street} ${f.no}`)}</button></li>`).join(''); list.hidden = false; list.scrollTop = 0; input.setAttribute('aria-expanded', 'true');
  };
  const take = i => { const f = found[i]; if (!f) return; if (f.houses) { input.value = f.name + ' '; input.focus(); show(); } else { input.value = `${f.street} ${f.no}`; say(''); input.blur(); pick(f); } };
  const start = () => load().then(show, e => { console.error(e); say(L('fail')); });
  input.addEventListener('focus', start); input.addEventListener('input', start);
  input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); start().then(() => take(0)); } else if (e.key === 'Escape') { say(''); } else if (e.key === 'ArrowDown') { e.preventDefault(); list.querySelector('button')?.focus(); } e.stopPropagation(); });
  list.addEventListener('keydown', e => { const b = [...list.querySelectorAll('button')], i = b.indexOf(document.activeElement); if (e.key === 'ArrowDown') { e.preventDefault(); b[i + 1]?.focus(); } else if (e.key === 'ArrowUp') { e.preventDefault(); (b[i - 1] || input).focus(); } else if (e.key === 'Escape') { input.focus(); say(''); } });
  list.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { e.stopPropagation(); take(+b.dataset.found); } });
}
