// For devices that ask for reduced motion (on Windows often set without thinking of web pages): camera flights, turning pictures and the
// journey of the start page stay off there, but animals, lifts, trains and the river move. Only these devices get a button that stops
// them all, beside the one for day and night (sky.js), and the browser remembers the choice. W.rest: everything stands still.
import { $, W, store, still } from './world.js';

const KEY = 'thale-rest', T = { on: ['Stop all movement', 'Alle Bewegung anhalten'], off: ['Let everything move', 'Alles bewegen'] };
const all = [];
export function calmWords() { const t = T[W.rest ? 'off' : 'on'][W.lang]; for (const b of all) { b.title = t; b.setAttribute('aria-label', t); b.innerHTML = `<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="${W.rest ? 'M6 3.5v13l10.5-6.5z' : 'M5 3.5h3.6v13H5zM11.4 3.5H15v13h-3.6z'}" fill="currentColor"/></svg>`; } }
export function calmButton() { // as a list: empty where the device does not ask for it
  if (!still) return []; const b = document.createElement('button'); b.className = 'sky'; all.push(b); calmWords();
  b.onclick = () => { W.rest = !W.rest; store.set(KEY, W.rest ? 'on' : 'off'); W.dirty = true; calmWords(); }; return [b];
}
W.rest = still && store.get(KEY) === 'on'; $('compass').before(...calmButton());
