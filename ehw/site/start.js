// The start page: a rotation of the main subjects. Swipe, use the arrows or dots, or wait; a tap opens the subject.
// The slides come from focus.js (every entry with `slide`), so a new subject needs no change here.
// Behind each slide is either the live model, slowly turning, or a row of pictures (slide.years) that show one view over time.
import * as THREE from './vendor/three.js';
import { $, W, cam, ctl, land, light, goto, follow, outside, still, stage } from './world.js';
import { ground, toWorld, toLonLat, SEA } from './terrain.js';
import { hexe } from './lifts.js';
import { SUBJECTS } from './focus.js';
import N from './energy/numbers.js';
import { side } from './phone.js';
import thale, { today } from './thale.js';

const T = { open: ['Explore', 'Entdecken'], prev: ['Previous subject', 'Voriges Thema'], next: ['Next subject', 'Nächstes Thema'], stop: ['Pause the rotation', 'Wechsel anhalten'], run: ['Start the rotation', 'Wechsel starten'], all: ['Subjects', 'Themen'], own: ['An independent project, not a page of the town of Thale.', 'Ein unabhängiges Projekt, keine Seite der Stadt Thale.'] };
const L = k => T[k][W.lang], STAY = 9000, ROUNDS = 3; // after three rounds without a touch the rotation rests, which saves the battery

/* ---------- key graphics, drawn from the data of the model ---------- */
const path = p => 'M' + p.map(q => q.map(n => n.toFixed(1)).join(' ')).join('L');
const svg = (h, label, inner) => `<svg class="fig" viewBox="0 0 320 ${h}" role="img" aria-label="${label}">${inner}</svg>`;
const GRAPHICS = {
  // section from the Roßtrappe to the Hexentanzplatz, height and width to the same scale
  gorge() {
    const a = toWorld(11.0187, 51.7352), b = toWorld(11.0252, 51.7328), p = [], K = 320 / 939; let low = [0, 999], left = [0, 0], right = [0, 0];
    for (let i = 0; i <= 80; i++) { const t = -.4 + 1.8 * i / 80, h = SEA + ground(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t), q = [i * 4, 112 - (h - 190) * K]; p.push(q); if (h < low[1]) low = [q[0], h, q[1]]; if (i < 35 && h > left[1]) left = [q[0], h, q[1]]; if (i > 45 && h > right[1] + 1) right = [q[0], h, q[1]]; }
    return svg(118, ['Section through the gorge', 'Schnitt durch die Schlucht'][W.lang], `<path class="land" d="${path(p)}L320 118L0 118Z"/><path class="line" pathLength="1" d="${path(p)}"/><path class="water" d="M${low[0] - 5} ${low[2] - 1.5}h10"/><text x="${left[0]}" y="${left[2] - 7}" text-anchor="middle">Roßtrappe 403 m</text><text x="316" y="${right[2] - 7}" text-anchor="end">Hexentanzplatz 454 m</text><text x="${low[0]}" y="${low[2] - 22}" text-anchor="middle">Bode</text>`);
  },
  // the cable car from the side: rope, pylons and ground as in the model, height and length to the same scale
  lift() {
    const c = hexe(), K = 300 / c.run, y0 = 124, X = d => 10 + d * K, Y = h => y0 - h * K, at = d => ground(c.p[0].x + c.dir.x * d, c.p[0].z + c.dir.z * d), g = Array.from({ length: 81 }, (_, i) => { const d = (i / 80 * 1.066 - .033) * c.run; return [X(d), Y(at(d))]; });
    const rope = path(c.pts.filter((_, i) => i % 4 === 0 || i === c.pts.length - 1).map(q => [X((q.x - c.p[0].x) * c.dir.x + (q.z - c.p[0].z) * c.dir.z), Y(q.y)]));
    return svg(132, ['Side view of the cable car', 'Seitenansicht der Seilbahn'][W.lang], `<path class="land" d="${path(g)}L320 132L0 132Z"/>${c.p.slice(1, -1).map(q => `<path class="post" d="M${X(q.d).toFixed(1)} ${Y(q.foot).toFixed(1)}V${Y(q.y).toFixed(1)}"/>`).join('')}<path class="rope" d="${rope}"/>${[0, 1, 2, 3, 4].map(i => still ? '' : `<rect class="cab" x="-4" y="1" width="8" height="8" rx="2.5"><animateMotion dur="30s" begin="${-i * 6}s" repeatCount="indefinite" path="${rope}"/></rect>`).join('')}<text x="12" y="${Y(at(0)) - 16}">Thale</text><text x="${X(c.run) - 24}" y="${Y(c.p.at(-1).y) - 6}" text-anchor="end">Hexentanzplatz</text>`);
  },
  // the entries of the company map in the town as dots, seen from above, north up, without those that may be closed; the data loads after the page
  firms: () => svg(118, ['The entries in the town as dots', 'Die Einträge in der Stadt als Punkte'][W.lang], '<g class="dots"></g>'),
  // solar power of all suited roofs against the need, month by month, from the data of energy.js
  sun() {
    const top = 13.5, Y = v => 92 - v / top * 80, bars = N.month.roof.map((v, m) => { const h = Y(0) - Y(v * N.choice.roof.at(-1)); return `<rect class="cab" x="${m * 26.6 + 3}" y="${(92 - h).toFixed(1)}" width="20" height="${h.toFixed(1)}" rx="2.5"/>`; }).join('');
    return svg(112, ['Solar power from roofs by month against the need for electricity', 'Solarstrom von Dächern je Monat, verglichen mit dem Strombedarf'][W.lang], `${bars}<path class="line" pathLength="1" d="${path(N.needMonth.map((v, m) => [m * 26.6 + 13, Y(v)]))}"/><text x="2" y="${Y(7) - 9}">${['Need', 'Bedarf'][W.lang]}</text><text x="2" y="108">${['January', 'Januar'][W.lang]}</text><text x="318" y="108" text-anchor="end">${['December', 'Dezember'][W.lang]}</text>`);
  },
  years: s => `<ol class="years">${s.years.map(y => `<li data-y="${y}">${y}</li>`).join('')}</ol>`
};

/* ---------- slides ---------- */
let cur = 0, play = !still, held = false, since = 0, turns = 0, shown = false, lock = 0, tick = 0, before = 0, year = -1, go = () => {};
export const onGo = f => { go = f; };
const track = () => $('track'), moving = () => play && !held && shown && !document.hidden && !$('about').open;
const picture = () => !!SUBJECTS[cur].slide.years;

function draw() {
  const l = W.lang; track().innerHTML = SUBJECTS.map((f, i) => { const s = f.slide; return `<section class="slide" data-i="${i}" aria-roledescription="slide" aria-label="${i + 1} / ${SUBJECTS.length}"><div class="card"><h2>${(s.h || f.n)[l]}</h2><p class="big"><span data-n>${s.k[l]}</span> <small>${s.kl[l]}</small></p>${s.g ? GRAPHICS[s.g](s) : s.list ? `<p class="chips">${s.list().map(n => `<span>${n[l]}</span>`).join('')}</p>` : ''}<p class="say">${s.t[l]}</p><button class="enter" data-go="${f.id}">${L('open')}<span aria-hidden="true"> ›</span></button></div></section>`; }).join('');
  $('dots').innerHTML = SUBJECTS.map((f, i) => `<button data-i="${i}" aria-label="${f.n[l]}"><i></i></button>`).join(''); $('sPrev').setAttribute('aria-label', L('prev')); $('sNext').setAttribute('aria-label', L('next')); $('start').setAttribute('aria-label', L('all')); $('sOwn').textContent = L('own');
  if (!$('film').children.length) film(); mark(); knob(); measure(); setTimeout(() => dots().catch(() => {}), 600);
}
async function dots() {
  const { ROWS } = await import('./companies-data.js'), box = track().querySelector('.dots'), f = SUBJECTS.find(f => f.slide.g === 'firms'); if (!box) return;
  const [lon0, lat0] = toLonLat(1150, -150), K = 320 / 5200, p = ROWS.filter(r => r[3] < 4), n = String(p.length); // 5.2 km across, the middle of the town
  box.innerHTML = p.map(r => { const [lon, lat] = toLonLat(r[4], r[5]), x = 160 + (lon - lon0) * 68900 * K, y = 59 - (lat - lat0) * 111300 * K; return x > 2 && x < 318 && y > 2 && y < 116 ? `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.3"/>` : ''; }).join('');
  if (f.slide.k[0] !== n) { f.slide.k = [n, n]; box.closest('.card').querySelector('[data-n]').textContent = n; }
}
// The pictures load one after the other, the first one at once
function film() { const y = SUBJECTS.flatMap(f => f.slide.years || []); const next = i => { if (i >= y.length) return; const m = new Image(); m.alt = ''; m.dataset.y = y[i]; m.onload = () => { $('film').append(m); if (year < 0 || m.dataset.y === String(year)) show(+m.dataset.y); next(i + 1); }; m.onerror = () => next(i + 1); m.src = `start/works-${y[i]}.webp`; }; next(0); }
function show(y) { year = y; for (const m of $('film').children) m.classList.toggle('on', +m.dataset.y === y); track().querySelectorAll('.years li').forEach(e => { e.classList.toggle('on', +e.dataset.y === y); }); }
function knob() { const b = $('sPlay'); b.setAttribute('aria-label', L(play ? 'stop' : 'run')); b.classList.toggle('off', !play); }
function mark() { [...track().children].forEach((e, i) => { e.inert = i !== cur; }); [...$('dots').children].forEach((b, i) => { if (i === cur) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); }); $('film').classList.toggle('on', picture()); if (picture()) show(year > 0 ? year : SUBJECTS[cur].slide.years[0]); }
// one height for all cards, so that nothing jumps while sliding
function measure() { const c = [...track().querySelectorAll('.card')]; c.forEach(e => { e.style.minHeight = ''; }); const h = Math.max(...c.map(e => e.offsetHeight)); if (!side()) c.forEach(e => { e.style.minHeight = h + 'px'; }); $('start').style.setProperty('--sheet', h + 'px'); track().scrollLeft = cur * track().clientWidth; }
function count() { // the key figure counts up
  const e = track().children[cur].querySelector('[data-n]'), end = SUBJECTS[cur].slide.k[W.lang], m = /^([\d.,]+)(.*)$/.exec(end); if (!m || still) return; const n = +m[1].replace(/[.,]/g, ''), s = performance.now(), f = now => { if (!e.isConnected) return; const t = Math.min(1, (now - s) / 1100); e.textContent = t < 1 ? Math.round(n * (1 - (1 - t) ** 3)).toLocaleString(W.lang ? 'de-DE' : 'en-GB') + m[2] : end; if (t < 1) requestAnimationFrame(f); }; requestAnimationFrame(f);
}
function scene(ms) { const f = SUBJECTS[cur], [x, z] = f.at, v = side() || !f.slide.tall ? f.slide.view || f.view : f.slide.tall; light(x, z, f.slide.wide || 900); goto(x, ground(x, z), z, ...v, ms); W.dirty = true; }
function turn(i, ms = 2600) { cur = (i + SUBJECTS.length) % SUBJECTS.length; since = 0; if (picture()) show(SUBJECTS[cur].slide.years[still ? SUBJECTS[cur].slide.years.length - 2 : 0]); mark(); count(); scene(ms); }
function to(i) { turn(i); lock = performance.now() + 900; track().scrollTo({ left: cur * track().clientWidth, behavior: still ? 'auto' : 'smooth' }); }

{
  const t = track(), s = $('start'); let drag = null, slid = false;
  t.addEventListener('scroll', () => { if (!shown || performance.now() < lock) return; const i = Math.round(t.scrollLeft / t.clientWidth); if (i !== cur && SUBJECTS[i]) { turns = 0; turn(i); } }, { passive: true });
  // a mouse can drag as well
  t.addEventListener('pointerdown', e => { slid = false; turns = 0; if (e.pointerType === 'mouse' && !e.button) drag = [e.clientX, t.scrollLeft]; else if (e.pointerType !== 'mouse') held = true; });
  addEventListener('pointermove', e => { if (!drag) return; const d = e.clientX - drag[0]; if (Math.abs(d) > 6) { slid = true; t.classList.add('drag'); lock = Infinity; t.scrollLeft = drag[1] - d; } });
  addEventListener('pointerup', e => { held = false; if (!drag) return; const d = e.clientX - drag[0]; drag = null; if (!slid) return; t.classList.remove('drag'); t.scrollLeft = t.scrollLeft; to(Math.max(0, Math.min(SUBJECTS.length - 1, cur + (d < -50 ? 1 : d > 50 ? -1 : 0)))); });
  addEventListener('pointercancel', () => { held = false; }); // the browser takes over the swipe
  t.addEventListener('click', e => { if (slid) { slid = false; return; } const c = e.target.closest('.slide'); if (c && +c.dataset.i === cur) go(SUBJECTS[cur].id); });
  $('dots').onclick = e => { const b = e.target.closest('button'); if (b) { turns = 0; to(+b.dataset.i); } }; $('sPrev').onclick = () => { turns = 0; to(cur - 1); }; $('sNext').onclick = () => { turns = 0; to(cur + 1); };
  $('sPlay').onclick = () => { play = !play; turns = 0; since = 0; knob(); W.dirty = true; };
  // it waits while someone reads with the mouse on a card or moves through it with the keyboard
  s.addEventListener('pointerover', e => { if (e.pointerType === 'mouse') held = !!e.target.closest('.card'); }); s.addEventListener('pointerleave', () => { held = false; });
  s.addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) held = true; }); s.addEventListener('focusout', () => { held = false; });
  addEventListener('keydown', e => { if (!shown || $('about').open) return; if (e.key === 'ArrowRight') to(cur + 1); if (e.key === 'ArrowLeft') to(cur - 1); });
}
// The clock runs only while the start page is open
function clock() {
  const now = performance.now(), dt = Math.min(1000, now - before); before = now; const t = track(), at = Math.round(t.scrollLeft / t.clientWidth); if (now > lock && !held && at !== cur && SUBJECTS[at]) turn(at); // a swipe that fell into a change of slide
  if (!moving()) return; since += dt; const s = SUBJECTS[cur].slide; $('start').style.setProperty('--done', Math.min(1, since / STAY));
  if (s.years) { const y = s.years[Math.min(s.years.length - 1, Math.floor(since / STAY * s.years.length))]; if (y !== year) show(y); }
  if (since >= STAY) { if (cur === SUBJECTS.length - 1 && ++turns >= ROUNDS) { play = false; turns = 0; knob(); return; } to(cur + 1); }
}

const off = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
export default {
  get live() { return moving() && !picture(); },
  show(h, ms) { shown = true; today(true); outside(); land.year(2026, true, true); ctl.enabled = false; draw(); turn(cur, ms); $('start').scrollTop = 0; clearInterval(tick); before = performance.now(); tick = setInterval(clock, 100); },
  hide() { shown = false; clearInterval(tick); ctl.enabled = true; today(false); },
  frame(_, dt) { if (!W.fly && moving()) { off.copy(cam.position).sub(ctl.target).applyAxisAngle(UP, dt * .025); cam.position.copy(ctl.target).add(off); } follow(0); },
  text() { draw(); }, about: () => thale.about(),
  size(w, h) { measure(); const c = track().children[cur]?.querySelector('.card'); if (!c) return; if (side()) cam.setViewOffset(w, h, -(c.offsetLeft + c.offsetWidth) / 2, 0, w, h); else cam.setViewOffset(w, h, 0, (stage.getBoundingClientRect().bottom - c.getBoundingClientRect().top) / 2, w, h); }
};
