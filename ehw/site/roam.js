// Free movement on the start page: names, teasers and graphics step aside, only the land stays, with one button to return
// and a card for the place in the middle of the picture (nearby.js).
import { $, root, W, cam, ctl, still } from './world.js';
import * as nearby from './nearby.js';
import { skyButton } from './sky.js';
import { calmButton } from './calm.js';

const T = { on: ['Move freely', 'Frei bewegen'], off: ['Show names', 'Namen zeigen'], mouse: ['Drag to turn, scroll to zoom, drag with the right button to shift.', 'Ziehen dreht, Scrollen zoomt, Ziehen mit der rechten Taste verschiebt.'], touch: ['One finger turns, two fingers zoom and shift.', 'Ein Finger dreht, zwei Finger zoomen und verschieben.'] };
const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'roam.css'; document.head.append(css);
const button = document.createElement('button'), hint = document.createElement('p'), top = document.createElement('div'); top.id = 'sTop'; button.id = 'sFree'; hint.id = 'sHint'; hint.setAttribute('role', 'status'); top.append(skyButton(), ...calmButton(), button); $('start').append(top, hint);

let on = false, changed = () => {};
export const roaming = () => on, onRoam = f => { changed = f; };
export function words() { button.textContent = T[on ? 'off' : 'on'][W.lang]; hint.textContent = on ? T[matchMedia('(pointer:coarse)').matches ? 'touch' : 'mouse'][W.lang] : ''; nearby.words(); }
export function roam(to) { if (on === to) return; on = to; root.classList.toggle('roam', on); words(); if (!on) nearby.clear(); changed(on); }
export const step = nearby.step;
// Whoever opens a place from here comes back to the same spot, still moving freely
let left = null;
export function onVisit(go) { nearby.onNear(h => { left = [cam.position.clone(), ctl.target.clone()]; go(h); }); }
export function resume(ms) {
  if (!left) return; const [b, d] = left; left = null; roam(true);
  if (still || !ms) { cam.position.copy(b); ctl.target.copy(d); } else W.fly = { a: cam.position.clone(), b, c: ctl.target.clone(), d, s: performance.now(), ms }; W.dirty = true;
}
button.onclick = () => roam(!on);
addEventListener('keydown', e => { if (e.key === 'Escape' && !$('about').open) roam(false); });
