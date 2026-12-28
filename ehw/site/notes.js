// The small print of a panel, folded away so that the story comes first: what is measured, estimated or assumed, and the sources.
// Whoever opens it finds it open at the next place too.
import { SRC } from './data.js';
import { DE } from './sources-de.js';
import { W } from './world.js';

const T = [['Sources', 'Quellen'], ['What is certain, and sources', 'Was ist sicher? Quellen']]; let open = false;
export const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// The name of a source in the language of the page. In German it also says where a page is in English
export const name = k => { const [n, u] = SRC[k]; if (!W.lang) return n; const g = DE[k] || n; return /\/\/en\.|\/en\//i.test(u) && !/Englisch\)$/.test(g) ? g + ' (Englisch)' : g; };
const link = k => `<a href="${esc(SRC[k][1])}" target="_blank" rel="noopener">${esc(name(k))}</a>`;
export const links = keys => keys.length ? `<p class="src">${keys.map(link).join('')}</p>` : '', items = keys => keys.map(k => `<li>${link(k)}</li>`).join('');

// real: one text or a list of them, empty ones are left out; more: further links, as HTML
export function notes(real, keys, more = '') {
  const p = [real].flat().filter(Boolean); if (!p.length && !keys.length && !more) return '';
  return `<details class="notes"${open ? ' open' : ''}><summary>${T[+!!p.length][W.lang]}</summary>${p.map(t => `<p class="meta">${t}</p>`).join('')}${more}${links(keys)}</details>`;
}
document.addEventListener('toggle', e => { if (e.target.matches('.notes') && e.target.isConnected) open = e.target.open; }, true);
