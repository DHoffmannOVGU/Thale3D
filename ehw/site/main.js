// Start of the page: opens the journey through the subjects (start.js) or, by address, the map with its places (thale.js) or a subject listed in focus.js.
import { $, W, root, store, run, frame, theme, size, finish, complete } from './world.js';
import { whole, changed as check } from './ready.js';
import { ahead, watch } from './ahead.js';
import { folding } from './phone.js';
import { label } from './menu.js';
import { words } from './sky.js';
import { calmWords } from './calm.js';
import { FOCUS, TOURS } from './focus.js';
import { GROUPS, here, enter, target } from './groups.js';
import thale, { onGo } from './thale.js';
import start, { onGo as onStart } from './start.js';
import { legal } from './legal.js';

const TX = { subj: ['Subjects', 'Themen'], home: ['Overview', 'Übersicht'], about: ['Sources', 'Quellen'], close: ['Close', 'Schließen'], wait: ['Loading …', 'Wird geladen …'], fail: ['This part could not be loaded. Check the connection and try again.', 'Dieser Teil ließ sich nicht laden. Bitte Verbindung prüfen und noch einmal versuchen.'] };
const tick = () => new Promise(r => { let done = false; const f = () => { if (!done) { done = true; r(); } }; requestAnimationFrame(() => requestAnimationFrame(f)); setTimeout(f, 200); });
const wait = t => { $('wait').hidden = !t; $('wait').textContent = t || ''; };
let turn = 0, named = null; // named: what is open, for the heading
const heading = l => { $('title').textContent = named ? [named.title || named.n].flat()[l] || [named.title].flat()[0] : 'Thale in 3D'; }; const LOADED = [...TOURS, ...FOCUS];

async function open(h, ms) {
  const one = GROUPS.find(g => g.id === h && target(g) !== h); if (one) { h = target(one); try { history.replaceState(null, '', '#' + h); } catch {} } // a use case with one entry
  const me = ++turn, group = GROUPS.find(g => g.id === h && g.list.length > 1), f = LOADED.find(f => f.routes?.test(h)); const spot = FOCUS.find(f => !f.load && (f.id === h || f.past?.id === h)), place = h === 'map' || group || spot; let view = place ? thale : start;
  if (f && !f.mod) ahead(h); if (view !== start || f) finish();
  if (f) { if (!f.mod) { wait(TX.wait[W.lang]); await tick(); try { f.mod = (await f.load()).default; } catch (e) { console.error(e); if (me === turn) { wait(''); if (!W.view) await open('', 0); $('note').textContent = TX.fail[W.lang]; $('note').hidden = false; } return; } await tick(); /* a breath between building and showing */ if (me !== turn) return; } view = f.mod; }
  if (W.view && W.view !== view) W.view.hide?.();
  const changed = W.view !== view; W.view = view; W.fly = null; enter(f || group || spot); root.classList.toggle('home', view === thale); root.classList.toggle('start', view === start); root.dataset.view = f ? f.id : place ? h : 'start'; head(); named = f || spot || group || null; $('note').hidden = true;
  if (changed) view.theme?.(W.night); view.show(h, ms); text(false); check(); W.dirty = true; if (!$('wait').hidden) whole().then(() => { if (me === turn) wait(''); }); // the note stays until all surfaces are in the picture
}
// The use cases in the header (groups.js)
function head() {
  const box = $('subjects'); box.setAttribute('aria-label', TX.subj[W.lang]);
  box.innerHTML = GROUPS.filter(g => !g.quiet).map(g => `<button data-go="${target(g)}" data-group="${g.id}" ${g === here.g ? 'aria-current="page"' : ''}>${g.n[W.lang]}</button>`).join(''); label(here.g?.n[W.lang], W.lang);
}
function text(all = true) {
  const l = W.lang; root.lang = l ? 'de' : 'en'; heading(l); $('lang').textContent = l ? 'English' : 'Deutsch'; $('tHome').title = TX.home[l]; $('tHome').setAttribute('aria-label', 'Thale, ' + TX.home[l]); $('tAbout').textContent = TX.about[l]; $('aboutX').textContent = TX.close[l]; words(); calmWords(); if (all) { head(); W.view.text?.(); }
}
const go = h => { $('note').hidden = true; try { history.pushState(null, '', '#' + h); } catch {} return open(h, 1600); };
// Whoever opens a subject with the keyboard goes on in its panel, not at the start of the header; a moment later, since menu.js moves the focus too
const content = () => [...document.querySelectorAll('#stage > section')].find(s => s.id !== 'start' && s.offsetWidth)?.focus({ preventScroll: true });
// a view that covers two subjects reports when its address moves from one to the other
addEventListener('subject', () => { const f = LOADED.find(f => f.routes?.test(location.hash.slice(1))); if (!f || f.id === root.dataset.view || !W.view || W.view === thale || W.view === start) return; root.dataset.view = f.id; enter(f); head(); named = f; heading(W.lang); });
onGo(go); onStart(go); $('subjects').onclick = e => { const b = e.target.closest('[data-go]'); if (b) go(b.dataset.go).then(() => { if (!e.detail) setTimeout(content); }); }; $('tHome').onclick = () => go('');
$('lang').onclick = () => { W.lang = 1 - W.lang; store.set('ehw-lang', W.lang ? 'de' : 'en'); text(); };
const dlg = $('about'); $('tAbout').onclick = () => { $('aboutBody').innerHTML = W.view.about() + legal(); dlg.showModal(); dlg.scrollTop = 0; }; $('aboutX').onclick = () => dlg.close(); dlg.onclick = e => { if (e.target === dlg) dlg.close(); };
addEventListener('hashchange', () => open(location.hash.slice(1), 1000));
addEventListener('keydown', e => { if (e.key === 'Escape' && W.view === thale && !dlg.open && location.hash.length > 1) go(''); });

watch(h => { const g = GROUPS.find(g => g.id === h), f = LOADED.find(f => f.routes?.test(g ? target(g) : h)); return /import\('\.\/([^']+)'\)/.exec(f?.load)?.[1]; }, complete);
folding(['home', 'panel'], size);
const alone = new URLSearchParams(location.search).has('manual'); // tests draw each picture themselves
theme(); await open(location.hash.slice(1), 0); if (alone) { frame(0); wait(''); }
window.thale = { W, open, go, frame }; if (!alone) run();
