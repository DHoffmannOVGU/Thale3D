// The simulation of "Solar and wind": one measured year, hour by hour, for the mix chosen in the panel. The town gets the light
// of the hour, the roofs in the mix carry panels whose colour shows their output, from red (none) to green (full), and windows are lit at night.
// Which roofs carry panels is drawn by chance. Wind turbines are not shown, because no places for them are settled.
import * as THREE from './vendor/three.js';
import { bytes, ground } from './terrain.js';
import { scene, land, W, ren, theme, still } from './world.js';
import N from './energy/numbers.js';

const T = {
  day: ['Day', 'Tag'], week: ['Week', 'Woche'], year: ['Year', 'Jahr'], play: ['Play', 'Abspielen'], stop: ['Pause', 'Anhalten'], when: ['Time in the year', 'Zeitpunkt im Jahr'],
  sunny: ['Sunniest week', 'Sonnigste Woche'], dark: ['Darkest week', 'Dunkelste Woche'], own: ['of the need comes from Thale right now', 'des Bedarfs kommen gerade aus Thale'],
  glow: ['Colour of the roof panels: their output right now', 'Farbe der Dachmodule: ihre Leistung gerade'], none: ['no power', 'kein Strom'], most: ['full power', 'volle Leistung'],
  need: ['Need', 'Bedarf'], roof: ['Solar on roofs', 'Solar auf Dächern'], park: ['Solar on open land', 'Solar auf Freiflächen'], wind: ['Wind', 'Wind'], bat: ['From batteries', 'Aus Speichern'], buy: ['Bought', 'Zugekauft'], sell: ['Surplus', 'Überschuss'], full: ['Battery level', 'Speicherstand'],
  chart: { day: ['Power through the day, in MW', 'Leistung über den Tag, in MW'], week: ['Power through the week, in MW', 'Leistung über die Woche, in MW'], year: ['Daily average through the year, in MW', 'Tagesmittel über das Jahr, in MW'] },
  sum: ['In the whole year: %o from Thale, %b GWh bought, %s GWh surplus.', 'Im ganzen Jahr: %o aus Thale, %b GWh zugekauft, %s GWh Überschuss.'], wait: ['Loading the year …', 'Das Jahr wird geladen …'], fail: ['The year could not be loaded.', 'Das Jahr ließ sich nicht laden.'],
  note: ['Sun and wind are measured hours of %y, a year close to the average of 2010 to 2021, so the shares differ a little from the tab Mix. The need is an assumed daily course. Panels on the houses are placed by chance and do not show real systems. Wind turbines are left out in the model: Thale will hardly get any, see the tab Wind. Batteries can charge and discharge at any speed, with a tenth lost. All times are winter time.', 'Sonne und Wind sind gemessene Stunden aus %y, einem Jahr nah am Mittel von 2010 bis 2021, daher weichen die Anteile etwas vom Reiter Mix ab. Der Bedarf folgt einem angenommenen Tagesverlauf. Die Module auf den Häusern sind zufällig verteilt und zeigen keine echten Anlagen. Windräder fehlen im Modell: Thale wird kaum welche bekommen, siehe Reiter Wind. Speicher laden und entladen beliebig schnell, ein Zehntel geht verloren. Alle Zeiten sind Winterzeit.']
};
const L = k => T[k][W.lang], num = (v, d = 0) => v.toLocaleString(W.lang ? 'de' : 'en', { maximumFractionDigits: d, minimumFractionDigits: d }), pct = v => num(v) + (W.lang ? ' %' : '%');
export const SCALE = ['#0a8f5b', '#ffd84a', '#ff9a2e', '#a5170f']; // much to no solar power, for roofs and simulation: green is good (David, 2026-12-27); the four stay apart for colour-blind eyes
export const HUES = { roof: '#d97b00', park: '#a83c7c', wind: '#1583c4', bat: '#5d8a00', buy: '#b4bab0' };
const H = 8760, SPAN = { day: 24, week: 168, year: H }, PACE = { day: 1.5, week: 5, year: 110 }; // hours a second
const KEYS = ['roof', 'park', 'wind', 'bat', 'buy'];

let D = null, YEAR = 0, R = null, failed = false, mode = 'day', t = 0, playing = false, box = null, choice = null, raf = 0, last = 0, drawn = -1, at = null, lit = null;

export async function fetchYear() {
  if (D) return; const m = await import('./energy/year.js'), a = new Uint16Array(await bytes(m.default)); YEAR = m.YEAR; const row = (k, f) => Float32Array.from(a.subarray(k * H, k * H + H), v => v * f);
  D = { need: row(0, .01), roof: row(1, 1e-4), park: row(2, 1e-4), wind: row(3, 1e-4), sky: row(4, .01) }; // MW, or MW for each GWh a year
}
// Every hour of the year for one mix. The battery runs through the year twice, so that it starts as full as it ends.
function simulate(c) {
  const g = { roof: N.choice.roof[c.roof], park: N.choice.park[c.park], wind: N.choice.wind[c.wind] }, size = N.choice.battery[c.battery], o = { size, level: new Float32Array(H), sell: new Float32Array(H) }; for (const k of KEYS) o[k] = new Float32Array(H); let level = size / 2, need = 0, buy = 0, sell = 0;
  for (let i = 0; i < 2 * H; i++) {
    const h = i % H; let left = D.need[h]; for (const k of ['roof', 'park', 'wind']) o[k][h] = D[k][h] * g[k]; const made = o.roof[h] + o.park[h] + o.wind[h], extra = made - left; o.bat[h] = o.buy[h] = o.sell[h] = 0;
    if (extra > 0) { const put = Math.min(size - level, extra * .9); level += put; o.sell[h] = Math.max(0, extra - put / .9); } else { o.bat[h] = Math.min(level, -extra); level -= o.bat[h]; o.buy[h] = -extra - o.bat[h]; }
    o.level[h] = level; if (i >= H) { need += left; buy += o.buy[h]; sell += o.sell[h]; }
  }
  o.sum = { own: 100 * (1 - buy / need), buy: buy / 1000, sell: sell / 1000 }; return o;
}
function week(best) { let sum = 0, top = null, i0 = 0; const s = h => R.roof[h] + R.park[h] + R.wind[h]; for (let h = 0; h < 168; h++) sum += s(h); for (let d = 0; ; d++) { if (top === null || (best ? sum > top : sum < top)) { top = sum; i0 = d * 24; } if ((d + 8) * 24 > H) break; for (let h = 0; h < 24; h++) sum += s((d + 7) * 24 + h) - s(d * 24 + h); } return i0; }

// ---- the town
const cells = new THREE.MeshStandardMaterial({ roughness: .45, metalness: .1, emissiveIntensity: .3, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), lamp = new THREE.PointsMaterial({ color: 0xffd48a, size: 4.2, sizeAttenuation: true, transparent: true, opacity: 0, depthWrite: false });
const STEPS = SCALE.map(c => new THREE.Color(c)).reverse(); // from none to full
function shade(k) { const f = k * (STEPS.length - 1), i = Math.min(STEPS.length - 2, Math.floor(f)); cells.color.copy(STEPS[i]).lerp(STEPS[i + 1], f - i); cells.emissive.copy(cells.color); const m = box?.querySelector('.scale b'); if (m) m.style.left = k * 100 + '%'; }
const hash = n => { let x = Math.imul(n + 1, 2654435761 | 0); x ^= x >>> 15; x = Math.imul(x, 2246822519 | 0); return ((x ^ x >>> 13) >>> 0) / 4294967296; };
const TILE = new THREE.Color(0xa08a80), WALL = new THREE.Color(0xe9e4d8);
export function dress(mesh) { // plain roofs, panels and windows of one square of houses
  if (!box || !R) return; undress(mesh); mesh.tint ||= mesh.geometry.attributes.color;
  if (!mesh.plain) { const a = mesh.tint.array, b = new Float32Array(a.length); for (let i = 0; i < a.length; i += 3) (Math.abs(a[i] - WALL.r) + Math.abs(a[i + 2] - WALL.b) < .01 ? WALL : TILE).toArray(b, i); mesh.plain = new THREE.BufferAttribute(b, 3); }
  mesh.geometry.setAttribute('color', mesh.plain); const share = Math.min(1, N.choice.roof[choice.roof] / N.choice.roof.at(-1)), g = new THREE.Group(), P = [];
  for (const [owner, p] of mesh.solar) if (hash(owner) < share) for (let i = 0; i < 9; i += 3) P.push(p[i], p[i + 1] + .18, p[i + 2]);
  if (P.length) { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.computeVertexNormals(); g.add(new THREE.Mesh(q, cells)); }
  const w = mesh.panes.map((p, i) => [hash(i * 7 + 3), p]).sort((a, b) => a[0] - b[0]).flatMap(p => p[1]), q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(w, 3)); const l = new THREE.Points(q, lamp); l.total = w.length / 3; l.userData.lamps = true; g.add(l); mesh.add(g); mesh.dressed = g; drawn = -1;
}
export function undress(mesh) { const g = mesh.dressed; if (!g) return; g.children.forEach(o => o.geometry.dispose()); g.removeFromParent(); mesh.dressed = null; mesh.geometry.setAttribute('color', mesh.tint); }

const NIGHT = [0x0b142b, 0x1c2c4c], DAY = [0x86b7d6, 0xcfe0e6], DULL = [0x9aa7ae, 0xc3cacb], c1 = new THREE.Color(), c2 = new THREE.Color(), mix = (c, a, b, k) => c.setHex(a).lerp(c2.setHex(b), k);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), high = new THREE.Color(), low = new THREE.Color();
function sunAt(h) { // height and direction of the sun; h: hours of the year in UTC
  const day = h / 24, B = 2 * Math.PI * (day - 81) / 365, tilt = .4093 * Math.sin(B), eq = 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B), a = ((h % 24 + 11.03 / 15 + eq / 60 - 12) * 15) * Math.PI / 180, f = 51.75 * Math.PI / 180;
  const up = Math.sin(f) * Math.sin(tilt) + Math.cos(f) * Math.cos(tilt) * Math.cos(a), e = -Math.cos(tilt) * Math.sin(a), n = Math.cos(f) * Math.sin(tilt) - Math.sin(f) * Math.cos(tilt) * Math.cos(a); return [e * Math.cos(Math.PI / 6) + n * .5, up, e * .5 - n * Math.cos(Math.PI / 6)]; // turned into the frame of the model
}
function scenery(group) {
  if (!lit) { lit = { sun: scene.children.find(o => o.isDirectionalLight), sky: scene.children.find(o => o.isHemisphereLight), shade: null }; }
  const h = mode === 'year' ? Math.floor(t / 24) * 24 + 11 : t, i = Math.floor(h) % H, k = h - Math.floor(h), j = (i + 1) % H, [x, y, z] = sunAt(h), day = clamp((y + .08) / .28), clear = mode === 'year' ? average(D.sky, i - 83, 168) : D.sky[i] * (1 - k) + D.sky[j] * k;
  lit.sun.intensity = 3.1 * clamp((y + .02) / .2) * (.25 + .75 * clear) + .35 * (1 - day); lit.sun.color.setHex(day < .02 ? 0xa9c0ff : 0xfff0d8).lerp(c2.setHex(0xff9a4d), day > .02 ? clamp(1 - y / .3) * .75 : 0); lit.sky.intensity = .55 + 1.05 * day; lit.sky.color.setHex(0x8fa8dd).lerp(c2.setHex(0xffffff), day);
  mix(high, NIGHT[0], DAY[0], day); mix(low, NIGHT[1], DAY[1], day); high.lerp(c1.setHex(DULL[0]), day * (1 - clear) * .8); low.lerp(c1.setHex(DULL[1]), day * (1 - clear) * .8); land.sky(low, high); W.sky.copy(low); W.fog.color.copy(low);
  const s = y > .03 ? [x, Math.max(y, .12), z] : [.4, .8, .45], o = lit.sun.target.position, m = Math.hypot(...s), r = 2100; // the moon stands still
  if (!lit.shade || Math.hypot(s[0] / m - lit.shade[0], s[1] / m - lit.shade[1], s[2] / m - lit.shade[2]) > (mode === 'year' ? .05 : .035)) { lit.shade = s.map(v => v / m); lit.sun.position.set(o.x + lit.shade[0] * r, lit.shade[1] * r, o.z + lit.shade[2] * r); ren.shadowMap.needsUpdate = true; }
  const most = .72 * N.choice.roof[choice.roof], out = mode === 'year' ? average(R.roof, i - 83, 168) * 3 : R.roof[i] * (1 - k) + R.roof[j] * k; shade(most ? clamp(out / most) : 0);
  const dark = mode === 'year' ? 0 : 1 - clamp(day * 1.6), hour = (h + 1) % 24, awake = hour < 5 ? .12 : hour < 7 ? .12 + .3 * (hour - 5) : hour < 21 ? .75 : .75 - .21 * (hour - 21); lamp.opacity = dark; for (const q of group.children) for (const l of q.dressed?.children || []) if (l.userData.lamps) { l.visible = dark > .02; l.geometry.setDrawRange(0, Math.round(l.total * awake)); }
}
const average = (a, from, n = 24) => { let s = 0; for (let h = from; h < from + n; h++) s += a[(h + H) % H]; return s / n; };

// ---- panel
const stamp = () => { const d = new Date(Date.UTC(YEAR, 0, 1) + (Math.floor(t) + 1) * 36e5), o = { timeZone: 'UTC' }, l = W.lang ? 'de' : 'en-GB'; return mode === 'year' ? d.toLocaleDateString(l, { ...o, day: 'numeric', month: 'long' }) : `${d.toLocaleDateString(l, { ...o, weekday: 'short', day: 'numeric', month: 'long' })}, ${String(d.getUTCHours()).padStart(2, '0')}:00`; };
export function html(settings) {
  if (!R) return `<p role="status">${L(failed ? 'fail' : 'wait')}</p>`;
  const s = R.sum, row = k => `<div data-r="${k}"><i style="background:${HUES[k] || 'var(--ink)'}"></i><span>${L(k)}</span><b></b></div>`;
  return `<div class="simh"><button data-sim="play" class="play"></button><div><b class="now"></b><span class="et">${['day', 'week', 'year'].map(m => `<button data-sim="${m}" aria-pressed="${mode === m}">${L(m)}</button>`).join('')}</span></div></div>
    <input type="range" min="0" max="${H - 1}" step="1" aria-label="${L('when')}">
    <p class="ownrow"><b class="own"></b> ${L('own')}</p>
    <h3>${L('glow')}</h3><div class="scale" aria-hidden="true"><span style="background:linear-gradient(90deg,${[...SCALE].reverse().join()})"><b></b></span><small>${L('none')}</small><small>${L('most')}</small></div>
    <h3>${T.chart[mode][W.lang]}</h3><div class="plot"><svg class="simc" viewBox="0 0 322 150" aria-hidden="true"></svg></div><div class="flows">${row('need')}${KEYS.map(row).join('')}${row('sell')}</div>${R.size ? `<div class="level"><span>${L('full')}</span><span class="bar"><i></i></span><b></b></div>` : ''}
    <div class="row2"><button data-sim="sunny">${L('sunny')}</button><button data-sim="dark">${L('dark')}</button></div><p class="total">${L('sum').replace('%o', pct(s.own)).replace('%b', num(s.buy, 1)).replace('%s', num(s.sell, 1))}</p>${settings}<p class="meta">${L('note').replace('%y', YEAR)}</p>`;
}
function chart() { // areas on top of each other for the window around the current time, and the line of the need
  const svg = box.querySelector('.simc'); if (!svg) return; const span = SPAN[mode], from = mode === 'year' ? 0 : Math.min(H - span, Math.max(0, Math.floor((t + 1) / span) * span - 1)), key = mode + from + W.lang; const X = h => 24 + (h - from) / span * 294;
  if (svg.dataset.key !== key) {
    const step = mode === 'year' ? 24 * 5 : 1, hs = []; for (let h = from; h < from + span; h += step) hs.push(h); const val = (a, h) => { if (step === 1) return a[h]; let s = 0, n = 0; for (let k = h; k < Math.min(H, h + step); k++, n++) s += a[k]; return s / n; };
    const rows = hs.map(h => KEYS.map(k => val(R[k], h))), needs = hs.map(h => val(D.need, h)); let top = 0; rows.forEach((r, i) => { top = Math.max(top, needs[i], r.reduce((a, b) => a + b)); }); if (mode !== 'year') top = Math.max(top, 14); const q = [2, 5, 10, 20, 50].find(v => top / v <= 4) || 100, max = Math.ceil(top / q) * q, Y = v => 128 - v / max * 116;
    let g = ''; for (let v = 0; v <= max; v += q) g += `<path class="grid" d="M24 ${Y(v)}H320"/><text x="19" y="${Y(v) + 4}" text-anchor="end">${v}</text>`; const base = hs.map(() => 0), end = from + span;
    KEYS.forEach((k, i) => { const lo = [...base]; rows.forEach((r, n) => { base[n] += r[i]; }); if (!rows.some(r => r[i] > .005)) return; let d = ''; hs.forEach((h, n) => { d += `${n ? 'L' : 'M'}${X(h).toFixed(1)} ${Y(base[n]).toFixed(1)}L${X(Math.min(end, h + step)).toFixed(1)} ${Y(base[n]).toFixed(1)}`; }); for (let n = hs.length - 1; n >= 0; n--) d += `L${X(Math.min(end, hs[n] + step)).toFixed(1)} ${Y(lo[n]).toFixed(1)}L${X(hs[n]).toFixed(1)} ${Y(lo[n]).toFixed(1)}`; g += `<path fill="${HUES[k]}" d="${d}Z"/>`; });
    let d = ''; hs.forEach((h, n) => { d += `${n ? 'L' : 'M'}${X(h).toFixed(1)} ${Y(needs[n]).toFixed(1)}L${X(Math.min(end, h + step)).toFixed(1)} ${Y(needs[n]).toFixed(1)}`; }); g += `<path class="need" fill="none" d="${d}"/>`;
    const l = W.lang ? 'de' : 'en', ticks = mode === 'day' ? [0, 6, 12, 18].map(h => [Math.max(0, Math.floor((t + 1) / 24) * 24 - 1 + h), h + ':00']) : mode === 'week' ? [0, 1, 2, 3, 4, 5, 6].map(d => [from + d * 24 + 12, new Date(Date.UTC(YEAR, 0, 1) + (from + 1 + d * 24 + 6) * 36e5).toLocaleDateString(l, { timeZone: 'UTC', weekday: 'short' })]) : [0, 3, 6, 9].map(m => [(Date.UTC(YEAR, m, 1) - Date.UTC(YEAR, 0, 1)) / 36e5, new Date(Date.UTC(YEAR, m, 1)).toLocaleDateString(l, { timeZone: 'UTC', month: 'short' })]);
    for (const [h, s] of ticks) g += `<text x="${X(h).toFixed(1)}" y="144" text-anchor="${mode === 'week' ? 'middle' : 'start'}">${s}</text>`; svg.innerHTML = g + '<path class="cursor"/>'; svg.dataset.key = key;
  }
  svg.querySelector('.cursor').setAttribute('d', `M${X(Math.min(from + span, t)).toFixed(1)} 8V128`);
}
function update() { // numbers of the hour
  const y = mode === 'year', h = y ? Math.floor(t / 24) * 24 : Math.floor(t), v = a => y ? average(a, h) : a[h], need = v(D.need), q = s => box.querySelector(s); q('.now').textContent = stamp(); q('input[type=range]').value = t; q('input[type=range]').setAttribute('aria-valuetext', stamp());
  q('.own').textContent = pct(100 * (1 - v(R.buy) / need)); for (const k of ['need', ...KEYS, 'sell']) q(`[data-r=${k}] b`).textContent = num(k === 'need' ? need : v(R[k]), 1) + ' MW'; if (R.size) { const l = 100 * v(R.level) / R.size; q('.level i').style.width = l + '%'; q('.level b').textContent = pct(l); } chart();
}
const button = () => { const b = box?.querySelector('[data-sim=play]'); if (b) { b.innerHTML = `<svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path fill="currentColor" d="${playing ? 'M3 2h4v14H3zM11 2h4v14h-4z' : 'M4 2l12 7-12 7z'}"/></svg>`; b.setAttribute('aria-label', L(playing ? 'stop' : 'play')); } };
let town = null;
function tick(now) {
  raf = 0; if (!box) return; const dt = Math.min(.1, (now - last) / 1000); if (dt < .028) { raf = requestAnimationFrame(tick); return; } last = now;
  if (playing && !document.hidden) { t += dt * PACE[mode]; if (t >= H) t -= H; show(); } if (playing) raf = requestAnimationFrame(tick);
}
export function show() { if (!box || !R || !box.querySelector('b.now')) return; const n = mode === 'year' ? Math.floor(t / 24) : Math.floor(t); if (n !== drawn) { drawn = n; update(); } else chart(); scenery(town); W.dirty = true; }
function run(on) { playing = on; button(); if (on && !raf) { last = performance.now(); raf = requestAnimationFrame(tick); } }

// Opens the simulation in the panel el. group: the squares of houses; c: the mix; again: draws the panel once more
export async function open(el, group, c, again) {
  box = el; town = group; choice = c; if (!D) { try { await fetchYear(); } catch (e) { console.error(e); failed = true; again(); return; } if (!box) return; }
  R = simulate(c); R.for = JSON.stringify(c); if (at === null) { t = at = 168 * 24 + 6; } group.children.forEach(m => m.solar && dress(m)); again(); if (!still) run(true);
}
export const ready = c => !!(box && R && R.for === JSON.stringify(c)), opened = () => !!box;
export function mount() { if (!R || !box?.querySelector('b.now')) return; drawn = -1; button(); show(); box.querySelector('input[type=range]').addEventListener('input', e => { run(false); t = +e.target.value; show(); }); }
export function press(k, again) {
  if (k === 'play') { run(!playing); return; } if (SPAN[k]) mode = k; else { t = week(k === 'sunny') + 5; mode = 'week'; run(!still); } drawn = -1; again(); box.querySelector(`[data-sim="${k}"]`)?.focus();
}
export function close() { if (!box) return; run(false); box = null; if (raf) cancelAnimationFrame(raf); raf = 0; town?.children.forEach(m => m.solar && undress(m)); lit = null; theme(); }
