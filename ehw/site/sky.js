// Day or night in the whole model. The page always opens by day, whatever the device is set to; a button with a moon or a sun switches,
// and the browser remembers the choice. On the start page the button stands beside "Move freely", everywhere else beside the compass.
// sky.css hides it where a story or the simulated hour sets the light.
import { $, W, store, theme } from './world.js';

const KEY = 'thale-night', T = { night: ['Switch to night', 'Auf Nacht umschalten'], day: ['Switch to day', 'Auf Tag umschalten'] };
const MOON = '<path d="M16.5 12.4A7.2 7.2 0 0 1 7.6 3.5a7.2 7.2 0 1 0 8.9 8.9z" fill="currentColor"/>';
const SUN = '<circle cx="10" cy="10" r="4" fill="currentColor"/><path d="M10 1.2v2.4M10 16.4v2.4M1.2 10h2.4M16.4 10h2.4M3.8 3.8l1.7 1.7M14.5 14.5l1.7 1.7M3.8 16.2l1.7-1.7M14.5 5.5l1.7-1.7" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>';
const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'sky.css'; document.head.append(css);

const all = [];
export function words() { const t = T[W.night ? 'day' : 'night'][W.lang]; for (const b of all) { b.title = t; b.setAttribute('aria-label', t); b.innerHTML = `<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">${W.night ? SUN : MOON}</svg>`; } }
export function skyButton() {
  const b = document.createElement('button'); b.className = 'sky'; all.push(b); words();
  b.onclick = () => { W.night = !W.night; store.set(KEY, W.night ? 'on' : 'off'); theme(); words(); }; return b;
}
W.night = store.get(KEY) === 'on'; $('compass').before(skyButton());
