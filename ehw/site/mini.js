// Miniature life: traffic, more people, and small invented scenes all over today's Thale, as in a model railway landscape.
// None of it is documented, and the page says so (mini-places.js). It shows only in the town of today and can be switched off.
// A scene is built when the camera comes near. SCENES in mini-scenes.js and mini-more.js (places with more: true) and mini-rescue.js (the fire brigade) holds them; mini-lights.js hangs a light above each; mini-traffic.js holds the streets.
import * as THREE from './vendor/three.js';
import { ground } from './terrain.js';
import { tell, night } from './mini-folk.js';
import { traffic } from './mini-traffic.js';
import { PLACES } from './mini-places.js';
import { lights } from './mini-lights.js';

const KEY = 'thale-mini', root = document.documentElement; let on = true; try { on = localStorage.getItem(KEY) !== 'off'; } catch {}
export const life = { get on() { return on; }, set on(v) { on = v; try { localStorage.setItem(KEY, v ? 'on' : 'off'); } catch {} } };
export function mini() {
  const g = new THREE.Group(), T = traffic(), lamps = lights(PLACES); g.add(T.g, lamps.o); let year = true, last = 0;
  const all = PLACES.map(p => { const [x, z] = p.at, o = new THREE.Group(), s = { p, o, act: null, wait: null, floor: NaN }; o.visible = false; g.add(o); o.userData = { reach: p.reach, ball: new THREE.Sphere(new THREE.Vector3(x, ground(x, z) + (p.high || 0), z), p.ring), move(t) { if (!s.act) return; const y = ground(x, z); if (y !== s.floor) { s.floor = y; o.userData.ball.center.y = y + (p.high || 0); s.act.seat?.(); } s.act.move(t); } };
    s.build = () => s.wait ||= (async () => { const f = (await (p.id === 'mini-cat' ? import('./mini-rescue.js') : p.more ? import('./mini-more.js') : import('./mini-scenes.js'))).SCENES[p.id], a = f(o, p, T); a.seat?.(); s.act = a; a.move(last); o.traverse(m => { if (m.isMesh && !m.isInstancedMesh) m.receiveShadow = true; }); })().catch(e => console.error(p.id, e)); return s; });
  const shows = () => year && on && !root.classList.contains('legends');
  return { g, scenes: all, traffic: T, lamps, night(on) { night(on); lamps.night(on); },
    movers() { if (!shows()) return []; tell(last); const l = all.filter(s => s.act && s.o.visible).map(s => s.o); if (T.o.visible) l.push(T.o); if (lamps.o.visible) l.push(lamps.mover); return l; },
    year(y, open) { year = open && y >= 2026; }, step(t) { last = t; tell(t); },
    approach(cam) { g.visible = shows(); if (!g.visible) return; T.approach(cam); lamps.o.visible = root.classList.contains('home') || root.classList.contains('start'); lamps.approach(); for (const s of all) { const u = s.o.userData, near = u.ball.center.distanceTo(cam.position) < u.reach + u.ball.radius; if (near && !s.act && !s.wait) s.build(); s.o.visible = near && !!s.act; } } };
}
