// The start page: one live 3D world. The camera travels through it from one main subject to the next, and names and a short text lie over it.
// Swipe, use the arrows or dots, or wait; a tap on the card or on a name opens it. The stops come from focus.js (every entry with `slide`).
import * as THREE from './vendor/three.js';
import { $, W, cam, ctl, land, moving, light, follow, outside, still, ren, busy, fill, later } from './world.js';
import { ground } from './terrain.js';
import { hexe } from './lifts.js';
import { FOCUS, SUBJECTS } from './focus.js';
import { side } from './phone.js';
import { OVERLAYS } from './overlays.js';
import { growth } from './years.js';
import thale, { today } from './thale.js';

const T = { open: ['Explore', 'Entdecken'], prev: ['Previous subject', 'Voriges Thema'], next: ['Next subject', 'Nächstes Thema'], stop: ['Pause the journey', 'Reise anhalten'], run: ['Continue the journey', 'Reise fortsetzen'], all: ['Subjects', 'Themen'], own: ['An independent project, not a page of the town of Thale.', 'Ein unabhängiges Projekt, keine Seite der Stadt Thale.'] };
const L = k => T[k][W.lang], STAY = 11000, ROUNDS = 3; // milliseconds per stop with the flight; after three rounds without a touch the journey rests, which saves the battery
const STOPS = [SUBJECTS.at(-1), ...SUBJECTS.slice(0, -1)], N = STOPS.length; // it begins with the view over everything

let cur = 0, play = !still, held = false, since = 0, turns = 0, shown = false, lock = 0, tick = 0, before = 0, year = 2026, opening = false, go = () => {};
export const onGo = f => { go = f; };
const track = () => $('track'), travelling = () => play && !held && shown && !document.hidden && !$('about').open;

/* ---------- text over the world ---------- */
let spots = [], taken = [];
function draw() {
  const l = W.lang; track().innerHTML = STOPS.map((f, i) => { const s = f.slide; return `<section class="slide" data-i="${i}" aria-roledescription="slide" aria-label="${i + 1} / ${N}"><div class="card"><h2>${(s.h || f.n)[l]}</h2><p class="big"><span data-n>${s.years ? year : s.k[l]}</span> <small>${s.kl[l]}</small></p><p class="say">${s.t[l]}</p><button class="enter" data-go="${f.id}">${L('open')}<span aria-hidden="true"> ›</span></button></div></section>`; }).join('');
  $('dots').innerHTML = STOPS.map((f, i) => `<button data-i="${i}" aria-label="${f.n[l]}"><i></i></button>`).join(''); $('sPrev').setAttribute('aria-label', L('prev')); $('sNext').setAttribute('aria-label', L('next')); $('start').setAttribute('aria-label', L('all')); $('sOwn').textContent = L('own');
  $('spots').innerHTML = FOCUS.filter(f => !f.village && !f.building).map(f => `<button class="tag${f.slide ? ' main' : ''}" data-go="${f.id}">${f.n[l]}</button>`).join(''); spots = [...$('spots').children].map(el => ({ el, f: FOCUS.find(f => f.id === el.dataset.go), up: 0 }));
  mark(); knob(); measure(); W.dirty = true;
}
function knob() { const b = $('sPlay'); b.setAttribute('aria-label', L(play ? 'stop' : 'run')); b.classList.toggle('off', !play); }
function mark() { const on = (e, y) => { if (y) e.setAttribute('aria-current', 'true'); else e.removeAttribute('aria-current'); }; [...track().children].forEach((e, i) => { e.inert = i !== cur; }); [...$('dots').children].forEach((b, i) => on(b, i === cur)); spots.forEach(s => on(s.el, s.f === STOPS[cur])); }
// One height for all cards, so that nothing jumps while sliding. taken: what the names have to keep clear of
function measure() {
  const c = [...track().querySelectorAll('.card')]; if (!c.length) return; c.forEach(e => { e.style.minHeight = ''; }); const h = Math.max(...c.map(e => e.offsetHeight)); c.forEach(e => { e.style.minHeight = h + 'px'; }); track().scrollLeft = cur * track().clientWidth;
  const s = $('stage').getBoundingClientRect(); taken = [c[cur], $('bar2')].map(e => { const r = e.getBoundingClientRect(); return [r.left - s.left, r.top - s.top, r.right - s.left, r.bottom - s.top]; }); spots.forEach(t => { t.w = t.el.offsetWidth; t.h = t.el.offsetHeight; });
}
function count() { // the key figure counts up
  const s = STOPS[cur].slide, e = track().children[cur].querySelector('[data-n]'), m = /^([\d.,]+)(.*)$/.exec(s.years ? '' : s.k[W.lang]); if (!m || still) return; const n = +m[1].replace(/[.,]/g, ''), t0 = performance.now(), f = now => { if (!e.isConnected) return; const t = Math.min(1, (now - t0) / 1100); e.textContent = t < 1 ? Math.round(n * (1 - (1 - t) ** 3)).toLocaleString(W.lang ? 'de-DE' : 'en-GB') + m[2] : s.k[W.lang]; if (t < 1) requestAnimationFrame(f); }; requestAnimationFrame(f);
}

/* ---------- the camera: looks at a point t from the direction az, el at the distance d ---------- */
const V = () => new THREE.Vector3(), now = { t: V(), az: 0, el: .5, d: 4000 }, goal = { t: V(), az: 0, el: .5, d: 1 }, was = { t: V() }, a = V(), b = V();
let flight = 1, takes = 0, hop = 0, lean = 0, cabin = null, dark = false;
const copy = (p, q) => { p.t.copy(q.t); p.az = q.az; p.el = q.el; p.d = q.d; }, turnBy = v => Math.atan2(Math.sin(v), Math.cos(v));
function look() { a.copy(cam.position).sub(ctl.target); now.t.copy(ctl.target); now.d = a.length(); now.az = Math.atan2(a.x, a.z); now.el = Math.asin(a.y / now.d); }
function aim(f) {
  const s = f.slide, [dir, dist] = side() || !s.tall ? s.view || f.view : s.tall, k = cam.aspect < 1 ? Math.min(1.75, 1.15 / cam.aspect) : 1; goal.t.set(f.at[0], ground(...f.at), f.at[1]); a.set(...dir).normalize(); goal.d = dist * k; goal.az = Math.atan2(a.x, a.z); goal.el = Math.asin(a.y);
  cabin = s.ride ? board(s.ride) : null;
}
// The cable car: the camera goes with the cabin that is nearest to this distance from the valley station, on its way up
function board(from) {
  let u = null; moving.g.traverse(o => { if (o.userData.way && o.userData.S.cab) u ||= o.userData; }); if (!u) return null; const c = hexe(); let best = null, gap = 1e9;
  for (let i = 0; i < u.n; i++) { const t = i / u.n * u.way.total; u.way.at(moving.time + t, a, b); const d = Math.abs((a.x - c.p[0].x) * c.dir.x + (a.z - c.p[0].z) * c.dir.z - from); if (b.y > 0 && b.dot(c.dir) > 0 && d < gap) { gap = d; best = t; } }
  return best === null ? null : t => { u.way.at(t + best, goal.t, b); goal.t.y -= 1.6; };
}
function fly(ms) {
  look(); copy(was, now); aim(STOPS[cur]); cabin?.(moving.time); was.d = Math.max(was.d, 1); const far = was.t.distanceTo(goal.t); flight = still || ms === 0 ? 1 : 0; dark = true; hop = Math.min(.5, far / 6000); takes = Math.min(4.6, 2.4 + far / 900 + Math.abs(Math.log(goal.d / was.d)) * .5); if (flight === 1) copy(now, goal); W.dirty = true;
}
function camera(dt) {
  cabin?.(moving.time + (still ? 0 : dt)); const slide = track(), drag = slide.clientWidth ? slide.scrollLeft / slide.clientWidth - cur : 0; lean += ((Math.abs(drag) < 1 && !still ? drag * .45 : 0) - lean) * Math.min(1, dt * 7);
  if (flight < 1) {
    flight = Math.min(1, flight + dt / takes); const k = flight ** 3 * (flight * (6 * flight - 15) + 10), up = Math.sin(Math.PI * k) * hop; now.t.lerpVectors(was.t, goal.t, k); now.d = Math.exp(Math.log(was.d) + Math.log(goal.d / was.d) * k + up * 1.2); now.az = was.az + turnBy(goal.az - was.az) * k; now.el = Math.min(1.35, was.el + (goal.el - was.el) * k + up * .35);
  } else { if (cabin) now.t.copy(goal.t); if (travelling() && !opening) now.az += dt * .025; }
  if (dark && flight >= .5) { dark = false; const f = STOPS[cur]; light(f.at[0], f.at[1], f.slide.wide || 900); }
  const e = Math.cos(now.el), z = now.az + lean; ctl.target.copy(now.t); cam.position.set(Math.sin(z) * e, Math.sin(now.el), Math.cos(z) * e).multiplyScalar(now.d).add(now.t); follow(0);
}

/* ---------- what changes in the world at a stop ---------- */
const shows = {}; let halls = null, grows = false, base = null, shade = 0;
function world(dt) {
  const s = STOPS[cur].slide; grows = false;
  shows.sun?.step(); for (const k in shows) { const o = shows[k], to = s.g === k && flight > .55 ? 1 : 0; if (o.k !== to) { grows = true; o.k = still ? to : to ? Math.min(1, o.k + dt / 1.8) : Math.max(0, o.k - dt / .6); o.g.visible = o.k > 0; o.grow(o.k); } }
  if (base) base.visible = !(shows.sun?.k > 0 && shows.sun.covers()); // the measured roofs take the place of the simple houses
  if (halls?.step(dt)) { grows = true; if ((shade += dt) > .25) { shade = 0; ren.shadowMap.needsUpdate = true; } } else if (shade) { shade = 0; ren.shadowMap.needsUpdate = true; }
}
function setYear(y, now) { if (y === year && !now) return; year = y; halls?.show(y, now); ren.shadowMap.needsUpdate = true; W.dirty = true; const i = STOPS.findIndex(f => f.slide.years), e = track().children[i]?.querySelector('[data-n]'); if (e && y !== 2026 || e && i === cur) e.textContent = y; }

/* ---------- moving on ---------- */
const first = s => s.years[still || !play ? s.years.length - 2 : 0]; // without the journey one earlier year stands for all
function turn(i, ms) {
  cur = (i + N) % N; since = 0; opening = false; const s = STOPS[cur].slide; if (s.g && !shows[s.g]) { const o = shows[s.g] = { ...OVERLAYS[s.g](), k: 0 }; o.g.visible = false; o.grow(0); base.parent.add(o.g); }
  if (!s.years) setYear(2026); else if (halls?.ready()) setYear(first(s), still); mark(); count(); fly(ms); if (still) { world(1); W.dirty = true; }
}
// While the page itself slides the cards, their position says nothing about what the person wants. A slow phone can take seconds for it
let sliding = false;
const busySliding = () => { const t = track(), x = cur * t.clientWidth; if (sliding && (Math.abs(t.scrollLeft - x) < 2 || performance.now() > lock + 3000)) { sliding = false; t.scrollLeft = x; } return sliding || performance.now() < lock; };
function to(i) { turn(i); sliding = !still; lock = performance.now() + 900; track().scrollTo({ left: cur * track().clientWidth, behavior: still ? 'auto' : 'smooth' }); }
{
  const t = track(), s = $('start'); let drag = null, slid = false;
  t.addEventListener('scroll', () => { if (!shown || busySliding()) return; W.dirty = true; const i = Math.round(t.scrollLeft / t.clientWidth); if (i !== cur && STOPS[i]) { turns = 0; turn(i); } }, { passive: true });
  // a mouse can drag as well
  t.addEventListener('pointerdown', e => { slid = sliding = false; turns = 0; if (e.pointerType === 'mouse' && !e.button) drag = [e.clientX, t.scrollLeft]; else if (e.pointerType !== 'mouse') held = true; });
  addEventListener('pointermove', e => { if (!drag) return; const d = e.clientX - drag[0]; if (Math.abs(d) > 6) { slid = true; t.classList.add('drag'); lock = Infinity; t.scrollLeft = drag[1] - d; } });
  addEventListener('pointerup', e => { held = false; if (!drag) return; const d = e.clientX - drag[0]; drag = null; if (!slid) return; t.classList.remove('drag'); t.scrollLeft = t.scrollLeft; const i = Math.max(0, Math.min(N - 1, cur + (d < -50 ? 1 : d > 50 ? -1 : 0))); if (i !== cur) to(i); else { lock = 0; t.scrollTo({ left: cur * t.clientWidth, behavior: still ? 'auto' : 'smooth' }); } });
  addEventListener('pointercancel', () => { held = false; }); // the browser takes over the swipe
  t.addEventListener('click', e => { if (slid) { slid = false; return; } if (e.target.closest('.card')) go(STOPS[cur].id); });
  $('spots').onclick = e => { const b = e.target.closest('button'); if (b) go(b.dataset.go); };
  $('dots').onclick = e => { const b = e.target.closest('button'); if (b) { turns = 0; to(+b.dataset.i); } }; $('sPrev').onclick = () => { turns = 0; to(cur - 1); }; $('sNext').onclick = () => { turns = 0; to(cur + 1); };
  $('sPlay').onclick = () => { play = !play; turns = 0; since = 0; knob(); W.dirty = true; };
  // it waits while someone reads with the mouse on a card or moves through it with the keyboard
  s.addEventListener('pointerover', e => { if (e.pointerType === 'mouse') held = !!e.target.closest('.card'); }); s.addEventListener('pointerleave', () => { held = false; });
  s.addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) held = true; }); s.addEventListener('focusout', () => { held = false; });
  addEventListener('keydown', e => { if (!shown || $('about').open) return; if (e.key === 'ArrowRight') to(cur + 1); if (e.key === 'ArrowLeft') to(cur - 1); });
}
// The clock runs only while the start page is open
function clock() {
  const at = performance.now(), dt = Math.min(1000, at - before); before = at; const t = track(), i = Math.round(t.scrollLeft / t.clientWidth); if (!busySliding() && !held && i !== cur && STOPS[i]) turn(i); // a swipe that fell into a change of stop
  if (busy()) return; if (opening) turn(cur); // the world is complete: the first flight begins
  const s = STOPS[cur].slide; if (!halls) halls = growth(base, STOPS.flatMap(f => f.slide.years || [])); else if (!halls.ready() && (flight === 1 || s.years)) for (const end = performance.now() + 25; performance.now() < end && !halls.ready();) halls.build();
  if (s.g === 'firms' || cur === 0) firms(); if (s.years && halls.ready() && year === 2026 && !since) setYear(first(s), still); if (!travelling() || s.years && !halls.ready()) return; since += dt; $('start').style.setProperty('--done', Math.min(1, since / STAY));
  if (s.years && halls.ready()) setYear(s.years[Math.min(s.years.length - 1, Math.floor(since / STAY * s.years.length))]);
  if (since >= STAY) { if (cur === N - 1 && ++turns >= ROUNDS) { play = false; turns = 0; knob(); return; } to(cur + 1); }
}
let counted = false; // the number of companies comes from their data
async function firms() { if (counted) return; counted = true; try { const { ROWS, CATS } = await import('./companies-data.js'), n = String(ROWS.filter(r => r[3] < 4 && CATS[r[1]] !== 'let').length), i = STOPS.findIndex(f => f.slide.g === 'firms'), s = STOPS[i].slide; if (s.k[0] !== n) { s.k = [n, n]; track().children[i].querySelector('[data-n]').textContent = n; } } catch {} }

// A phone that cannot keep up gets a slightly softer picture instead of a jerky flight
let sharp = 0, last = 0, slow = 0;
function ease() { const at = performance.now(), gap = at - last; last = at; if (busy() || gap > 400) return; slow += (gap - slow) * .06; if (slow > 42 && ren.getPixelRatio() > 1) { sharp ||= ren.getPixelRatio(); ren.setPixelRatio(Math.max(1, ren.getPixelRatio() * .75)); slow = 20; } }

const v = V();
export default {
  get live() { return shown && !document.hidden && (travelling() && !busy() || flight < 1 || grows || Math.abs(lean) > .002); },
  show(h, ms) {
    const first = !base; shown = true; cur = 0; year = 2026; base = today(true, first && !ms ? later : undefined); if (first && !ms) land.quick().forEach(later); outside(); land.year(2026, true, true); land.tags.children.forEach(s => { s.visible = !FOCUS.some(f => f.tag && s.name.startsWith(f.tag)); }); ctl.enabled = false; draw();
    turn(0, ms ? undefined : 0); if (first && !ms && !still) { opening = true; now.az -= .55; now.d *= 1.5; now.el += .12; } camera(0); fill(); clearInterval(tick); before = performance.now(); tick = setInterval(clock, 100);
  },
  hide() { shown = false; if (sharp) { ren.setPixelRatio(sharp); sharp = 0; } clearInterval(tick); setYear(2026, true); for (const k in shows) { shows[k].k = 0; shows[k].g.visible = false; } land.tags.children.forEach(s => { s.visible = true; }); ctl.enabled = true; today(false); },
  frame(_, dt) { ease(); camera(dt); world(dt); },
  text: draw, about: () => thale.about(),
  size(w, h) { measure(); const [c] = taken; if (!c) return; if (side()) cam.setViewOffset(w, h, -(c[0] >= 0 ? c[2] : 0) / 2, 0, w, h); else cam.setViewOffset(w, h, 0, (h - c[1]) / 2, w, h); },
  // The names: the open subject first, then the nearest. A name keeps its height while there is room, so that nothing jumps during the flight
  place() {
    const w = ren.domElement.clientWidth, h = ren.domElement.clientHeight, used = [...taken], open = STOPS[cur], p = cam.position;
    for (const t of spots) {
      const [x, z] = t.f.at; v.set(x, ground(x, z) + t.f.up, z); t.d = v.distanceTo(p); t.ok = t.d < 9000 && t.d > 60; for (let i = 1; i < 14 && t.ok; i++) { const k = i / 14; if (ground(p.x + (v.x - p.x) * k, p.z + (v.z - p.z) * k) > p.y + (v.y - p.y) * k) t.ok = false; }
      v.project(cam); t.x = (v.x + 1) / 2 * w; t.y = (1 - v.y) / 2 * h; if (v.z >= 1) t.ok = false;
    }
    for (const t of [...spots].sort((a, b) => (b.f === open) - (a.f === open) || !!b.f.slide - !!a.f.slide || a.d - b.d)) {
      let ok = false, r; for (const up of t.ok ? [t.up, 0, 1, 2, 3, 4] : []) { const y = t.y - 10 - up * (t.h + 6); r = [t.x - t.w / 2 - 3, y - t.h, t.x + t.w / 2 + 3, y]; ok = r[0] > 0 && r[2] < w && r[1] > 0 && t.y < h && !used.some(u => r[0] < u[2] && r[2] > u[0] && r[1] < u[3] + 3 && r[3] > u[1] - 3); if (ok) { t.up = up; break; } }
      t.el.classList.toggle('gone', !ok); t.el.inert = !ok; if (ok) { used.push(r); t.el.style.setProperty('--stem', 10 + t.up * (t.h + 6) + 'px'); t.el.style.transform = `translate(${(t.x - t.w / 2).toFixed(1)}px,${r[1].toFixed(1)}px)`; }
    }
  }
};
