// Fetches the files of a subject before they are needed: at the touch of a button that leads there, and the small ones one after another
// once the start page is complete. They are only fetched here; they run when the subject opens. Which files: scripts/preload.mjs.
import FILES from './ahead-list.js';

const asked = new Set(), HEAVY = ['forest.js', 'rain/view.js']; // several hundred KB each: only at a touch
const fetchOne = f => asked.has(f) ? null : (asked.add(f), new Promise(done => { const l = document.createElement('link'); if (f.endsWith('.css')) { l.rel = 'preload'; l.as = 'style'; } else l.rel = 'modulepreload'; l.href = f; l.onload = l.onerror = done; document.head.append(l); }));

let find = () => null; // the file of the subject at an address
export const ahead = h => Promise.all((FILES[find(h)] || []).map(fetchOne));
// find: see above; idle: true once nothing else is on its way
export function watch(where, idle) {
  find = where; addEventListener('pointerdown', e => { const b = e.target.closest?.('[data-go]'); if (b) ahead(b.dataset.go); }, { passive: true, capture: true });
  if (navigator.connection?.saveData) return;
  const wait = setInterval(async () => { if (!idle()) return; clearInterval(wait); for (const k in FILES) if (!HEAVY.includes(k)) for (const f of FILES[k]) await fetchOne(f); }, 1000);
}
