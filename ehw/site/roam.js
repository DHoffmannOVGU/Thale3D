// Free movement on the start page: names, teasers and graphics step aside, only the land and one button to return stay.
import { $, root, W } from './world.js';

const T = { on: ['Move freely', 'Frei bewegen'], off: ['Show names', 'Namen zeigen'], mouse: ['Drag to turn, scroll to zoom, drag with the right button to shift.', 'Ziehen dreht, Scrollen zoomt, Ziehen mit der rechten Taste verschiebt.'], touch: ['One finger turns, two fingers zoom and shift.', 'Ein Finger dreht, zwei Finger zoomen und verschieben.'] };
const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'roam.css'; document.head.append(css);
const button = document.createElement('button'), hint = document.createElement('p'); button.id = 'sFree'; hint.id = 'sHint'; hint.setAttribute('role', 'status'); $('start').append(button, hint);

let on = false, changed = () => {};
export const roaming = () => on, onRoam = f => { changed = f; };
export function words() { button.textContent = T[on ? 'off' : 'on'][W.lang]; hint.textContent = on ? T[matchMedia('(pointer:coarse)').matches ? 'touch' : 'mouse'][W.lang] : ''; }
export function roam(to) { if (on === to) return; on = to; root.classList.toggle('roam', on); words(); changed(on); }
button.onclick = () => roam(!on);
addEventListener('keydown', e => { if (e.key === 'Escape' && !$('about').open) roam(false); });
