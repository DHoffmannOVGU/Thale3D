// A small picture of one plant or bird in 3D beside its map (plants.js, animals.js). It has a renderer of its own, so that the plant can sway
// and turn while the map behind it stays still and costs nothing. Dragging turns it, the wheel or two fingers bring it closer.
//   show(id, name, make)  make() returns { g, spot, eye, d, r, near, far, swing, live, cast, dusk, move(t), drop() }, or a promise of it:
//     the group, the point looked at, direction and distance of the camera, how far the light reaches, where the haze begins and ends
//     (none without near), how far it turns to each side (none = all the way round), whether something moves for good and throws moving shadows, evening light, its movement, its end
//   frame(box, a, b)      puts the middle of the map into the space that this picture and the panel leave free
import * as THREE from './vendor/three.js';
import { stage, cam, W, still } from './world.js';
import { small, side, folded } from './phone.js';

const T = { wait: ['Loading …', 'Lädt …'], turn: ['in 3D. Drag to turn it.', 'in 3D. Ziehen zum Drehen.'], fail: ['The picture could not be loaded.', 'Das Bild konnte nicht geladen werden.'] };
const DAY = { sky: 0xcbd9de, sun: 0xfff5ea, s: 2.5, top: 0xffffff, h: 1.5 }, NIGHT = { sky: 0x1c2c4c, sun: 0xe4ebff, s: 2.6, top: 0xc4d2f4, h: 1.5 }; // at night brighter than the land, so that the plant stays easy to see
const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'look.css'; document.head.append(css);

let broken = false, ren = null, el = null, say = null, now = null, id = null, turn = 0, asked = false, args = null, yaw = 0, pitch = 0, zoom = 1, touched = false, t0 = 0, last = 0, run = 0, dirty = false;
const scene = new THREE.Scene(), eye = new THREE.PerspectiveCamera(38, 1, .01, 500), sun = new THREE.DirectionalLight(), hemi = new THREE.HemisphereLight(0xffffff, 0x8a8468), v = new THREE.Vector3();
sun.castShadow = true; sun.shadow.bias = -.0006; scene.add(sun, sun.target, hemi);

function make() {
  el = document.createElement('div'); el.id = 'look'; el.setAttribute('role', 'img'); say = document.createElement('p'); say.setAttribute('role', 'status'); say.hidden = true;
  ren = new THREE.WebGLRenderer({ antialias: true }); ren.setPixelRatio(Math.min(devicePixelRatio, 2)); ren.toneMapping = THREE.ACESFilmicToneMapping; ren.toneMappingExposure = 1.12;
  ren.shadowMap.enabled = true; ren.shadowMap.type = THREE.PCFSoftShadowMap; ren.shadowMap.autoUpdate = false; sun.shadow.mapSize.setScalar(small() ? 1024 : 2048);
  ren.domElement.addEventListener('webglcontextrestored', () => { ren.shadowMap.needsUpdate = true; dirty = true; });
  el.append(ren.domElement, say); stage.append(el); new ResizeObserver(fit).observe(el);
  const at = new Map(), gap = () => { const [a, b] = [...at.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); }, closer = k => { zoom = Math.max(.5, Math.min(1.7, zoom * k)); dirty = true; };
  el.addEventListener('pointerdown', e => { el.setPointerCapture(e.pointerId); at.set(e.pointerId, [e.clientX, e.clientY]); if (!touched && now) yaw = own(); touched = true; });
  el.addEventListener('pointermove', e => { const p = at.get(e.pointerId); if (!p) return; const was = at.size > 1 && gap(), dx = e.clientX - p[0], dy = e.clientY - p[1]; at.set(e.pointerId, [e.clientX, e.clientY]);
    if (was) return closer(was / Math.max(1, gap())); yaw -= dx * .01; if (now?.swing) yaw = Math.max(-now.swing, Math.min(now.swing, yaw)); pitch += dy * .006; dirty = true; });
  for (const n of ['pointerup', 'pointercancel']) el.addEventListener(n, e => at.delete(e.pointerId));
  el.addEventListener('wheel', e => { e.preventDefault(); closer(Math.exp(e.deltaY * .001)); }, { passive: false });
}
function fit() { const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return; ren.setSize(w, h); eye.aspect = w / h; eye.updateProjectionMatrix(); dirty = true; }

// run: how long things have moved, so that they go on where they stopped. The picture turns once by itself, or sways from side to side where others would get in the way, until somebody touches it
const ONCE = 36, own = () => { if (still || !now) return 0; const t = (last - t0) / 1000; return now.swing ? now.swing * .6 * Math.sin(Math.min(t, ONCE) / ONCE * 4 * Math.PI) : 2 * Math.PI * Math.min(1, t / ONCE); };
function loop(t) {
  if (!asked) return; requestAnimationFrame(loop); if (!now || t - last < 30) return; const busy = !W.rest && (now.live || !still && !touched && t - t0 < ONCE * 1000); if (!busy && !dirty) return;
  const gone = (t - last) / 1000; last = t; dirty = false; if (busy) run += Math.min(.2, gone); now.move?.(run); if (now.cast && busy) ren.shadowMap.needsUpdate = true;
  const a = touched ? yaw : own(), e = v.copy(now.eye).normalize(), rise = Math.max(now.low ?? .02, Math.min(1.35, Math.asin(e.y) + pitch)), flat = Math.atan2(e.x, e.z) + a, d = now.d * zoom * (eye.aspect < 1 ? 1 / eye.aspect : 1);
  eye.position.set(Math.sin(flat) * Math.cos(rise), Math.sin(rise), Math.cos(flat) * Math.cos(rise)).multiplyScalar(d).add(now.spot); eye.near = d * .05; eye.far = Math.max(d * 30, d + (now.far || 0) * 1.1); eye.updateProjectionMatrix(); eye.lookAt(now.spot);
  if (scene.fog) { scene.fog.near = d + now.near; scene.fog.far = d + now.far; } ren.render(scene, eye);
}
function dress() { // light, haze and sky; the sun stands to one side behind the viewer
  const c = W.night || now.dusk ? NIGHT : DAY, { spot: s, r } = now, e = v.copy(now.eye).normalize(), q = sun.shadow.camera; scene.background = new THREE.Color(c.sky); scene.fog = now.far ? new THREE.Fog(c.sky, 1, 2) : null;
  sun.color.set(c.sun); sun.intensity = c.s; hemi.color.set(c.top); hemi.intensity = c.h; sun.position.set(s.x + r * (e.x * .75 + e.z * .55), s.y + r * .95, s.z + r * (e.z * .75 - e.x * .55)); sun.target.position.copy(s);
  q.left = q.bottom = -r; q.right = q.top = r; q.near = r * .02; q.far = r * 3.5; q.updateProjectionMatrix(); sun.shadow.normalBias = r * .003; ren.shadowMap.needsUpdate = true; dirty = true;
}
const clear = () => { if (now) { scene.remove(now.g); now.drop?.(); now = null; } };

export function show(next, name, build) {
  if (broken) return; if (!el) try { make(); } catch (e) { console.error(e); el?.remove(); broken = true; return; } // no second picture on this device: the map still works
  el.setAttribute('aria-label', `${name} ${T.turn[W.lang]}`); if (!asked) { asked = true; document.documentElement.classList.add('looking'); fit(); requestAnimationFrame(loop); } if (id === next) return;
  id = next; args = [next, name, build]; const me = ++turn; el.classList.add('wait'); say.textContent = T.wait[W.lang]; say.hidden = !!now;
  // the last picture stays, pale, until the next one is there
  requestAnimationFrame(() => setTimeout(async () => { if (me !== turn) return; try { const o = await build(); if (me !== turn) return o.drop?.(); clear(); now = o; scene.add(o.g); yaw = pitch = 0; zoom = 1; touched = false; t0 = last = performance.now(); dress(); el.classList.remove('wait'); say.hidden = true; }
    catch (e) { console.error(e); if (me !== turn) return; clear(); id = null; say.textContent = T.fail[W.lang]; say.hidden = false; } }, 0));
}
export function hide() { if (!asked) return; asked = false; turn++; id = null; clear(); document.documentElement.classList.remove('looking'); }
export const theme = () => { if (now) { id = null; show(...args); } }; // built anew, because the water takes its colour from the sky

export function frame(box, a, b) {
  const s = stage.getBoundingClientRect(), p = box.getBoundingClientRect(), q = asked && el.getBoundingClientRect(), tall = !side(), beside = q && !tall && small();
  const x0 = tall ? 0 : folded() && !q ? 0 : p.right - s.left, x1 = beside ? q.left - s.left : a, y0 = tall && q ? q.bottom - s.top : 0, y1 = tall ? p.top - s.top : b;
  const k = q ? tall ? 1.7 : beside ? 1.25 : 1 : 1; // little room on a phone: show more land in it
  cam.setViewOffset(a, b, a / 2 - (x0 + x1) / 2 * k, b / 2 - (y0 + y1) / 2 * k, a * k, b * k);
}
