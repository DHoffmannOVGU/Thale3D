// Start of the page: opens the journey through the subjects (start.js) or, by address, the map with its places (thale.js) or a subject listed in focus.js.
import { $, W, root, store, run, frame, theme, size, finish } from './world.js';
import { folding } from './phone.js';
import { label } from './menu.js';
import { FOCUS, SUBJECTS } from './focus.js';
import thale, { onGo } from './thale.js';
import start, { onGo as onStart } from './start.js';

const TX = { subj: ['Subjects', 'Themen'], home: ['Overview', 'Übersicht'], about: ['Sources', 'Quellen'], close: ['Close', 'Schließen'], wait: ['Loading …', 'Wird geladen …'], fail: ['This part could not be loaded. Check the connection and try again.', 'Dieser Teil ließ sich nicht laden. Bitte Verbindung prüfen und noch einmal versuchen.'] };
const tick = () => new Promise(r => { let done = false; const f = () => { if (!done) { done = true; r(); } }; requestAnimationFrame(() => requestAnimationFrame(f)); setTimeout(f, 200); });
const wait = t => { $('wait').hidden = !t; $('wait').textContent = t || ''; };
let turn = 0;

async function open(h, ms) {
  const me = ++turn, f = FOCUS.find(f => f.routes?.test(h)); const place = h === 'map' || FOCUS.some(f => !f.load && f.id === h); let view = place ? thale : start;
  if (view !== start || f) finish();
  if (f) { if (!f.mod) { wait(TX.wait[W.lang]); await tick(); try { f.mod = (await f.load()).default; } catch (e) { console.error(e); if (me === turn) { wait(''); if (!W.view) await open('', 0); $('note').textContent = TX.fail[W.lang]; $('note').hidden = false; } return; } if (me !== turn) return; } view = f.mod; }
  if (W.view && W.view !== view) W.view.hide?.();
  const changed = W.view !== view; W.view = view; W.fly = null; root.classList.toggle('home', view === thale); root.classList.toggle('start', view === start); root.dataset.view = f ? f.id : place ? h : 'start'; head(); $('note').hidden = true;
  if (changed) view.theme?.(W.night); view.show(h, ms); text(false); wait('');
}
// The subjects in the header; a place that is no subject of its own belongs to the map
function head() {
  const at = root.dataset.view, on = SUBJECTS.some(f => f.id === at) ? at : at === 'start' ? '' : 'map', box = $('subjects'); box.setAttribute('aria-label', TX.subj[W.lang]);
  box.innerHTML = SUBJECTS.map(f => `<button data-go="${f.id}" ${f.id === on ? 'aria-current="page"' : ''}>${f.n[W.lang]}</button>`).join(''); label(SUBJECTS.find(f => f.id === on)?.n[W.lang], W.lang);
}
function text(all = true) {
  const l = W.lang; root.lang = l ? 'de' : 'en'; const f = FOCUS.find(f => f.mod && f.mod === W.view); $('title').textContent = !f ? 'Thale in 3D' : Array.isArray(f.title) ? f.title[l] : f.title; $('lang').textContent = l ? 'English' : 'Deutsch'; $('tHome').title = TX.home[l]; $('tHome').setAttribute('aria-label', 'Thale, ' + TX.home[l]); $('tAbout').textContent = TX.about[l]; $('aboutX').textContent = TX.close[l]; if (all) { head(); W.view.text?.(); }
}
const go = h => { $('note').hidden = true; try { history.pushState(null, '', '#' + h); } catch {} open(h, 1600); };
// a view that covers two subjects reports when its address moves from one to the other
addEventListener('subject', () => { const f = FOCUS.find(f => f.routes?.test(location.hash.slice(1))); if (!f || f.id === root.dataset.view || !W.view || W.view === thale || W.view === start) return; root.dataset.view = f.id; head(); $('title').textContent = f.title; });
onGo(go); onStart(go); $('subjects').onclick = e => { const b = e.target.closest('[data-go]'); if (b) go(b.dataset.go); }; $('tHome').onclick = () => go('');
$('lang').onclick = () => { W.lang = 1 - W.lang; store.set('ehw-lang', W.lang ? 'de' : 'en'); text(); };
const dlg = $('about'); $('tAbout').onclick = () => { $('aboutBody').innerHTML = W.view.about(); dlg.showModal(); dlg.scrollTop = 0; }; $('aboutX').onclick = () => dlg.close(); dlg.onclick = e => { if (e.target === dlg) dlg.close(); };
addEventListener('hashchange', () => open(location.hash.slice(1), 1000));
addEventListener('keydown', e => { if (e.key === 'Escape' && W.view === thale && !dlg.open && location.hash.length > 1) go(''); });

folding(['home', 'panel'], size);
theme(); await open(location.hash.slice(1), 0); frame(0);
window.thale = { W, open, go, frame }; if (!new URLSearchParams(location.search).has('manual')) run();
