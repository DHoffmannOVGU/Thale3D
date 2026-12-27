// While someone moves freely on the start page, a card at the bottom names the interesting place in the middle of the picture.
// It is there only where something is near. Places come from focus.js by themselves: every one with a view of its own, and the works and the railway.
import { Vector3 } from './vendor/three.js';
import { $, W, cam, ren } from './world.js';
import { ground } from './terrain.js';
import { riverAt } from './river.js';
import { FOCUS } from './focus.js';

// Places in the gorge, stops of bode.js: address, metres along the river, name, text
const GORGE = [
  ['kessel', 3324, ['Bodekessel', 'Bodekessel'], ['Between granite walls the river is squeezed to a width of 5 to 7 m.', 'Zwischen Granitwänden wird der Fluss auf 5 bis 7 m Breite eingeengt.']],
  ['teufelsbruecke', 3420, ['Teufelsbrücke', 'Teufelsbrücke'], ['The “Devil’s Bridge” crosses where the rock walls are almost vertical.', 'Die Teufelsbrücke quert die Bode dort, wo die Felswände fast senkrecht stehen.']],
  ['koenigsruhe', 3974, ['Königsruhe', 'Königsruhe'], ['An inn at the foot of the Roßtrappe crag.', 'Ein Gasthaus am Fuß des Roßtrappenfelsens.']],
  ['goethefelsen', 4404, ['Goethefelsen', 'Goethefelsen'], ['Granite pinnacles beside the water, named after Goethe in 1949.', 'Granittürme direkt am Wasser, seit 1949 nach Goethe benannt.']],
  ['katersteg', 4676, ['Katersteg', 'Katersteg'], ['A footbridge at the mouth of the gorge.', 'Ein Steg am Ausgang der Schlucht.']]
];
const WORD = ['Explore', 'Entdecken'], sentence = s => /^.*?(?:\D{3}|\d{3})[.!?](?=\s|$)/.exec(s)?.[0] || s;
const spots = [
  ...FOCUS.filter(f => f.view || f.id === 'ehw' || f.id === 'railway').map(f => ({ go: f.id, at: f.at, n: f.n, t: f.t ? f.t.map(sentence) : f.sub, reach: f.village ? 5000 : f.building ? 1500 : 3000 })),
  ...GORGE.map(([id, s, n, t]) => { const p = riverAt(s); return { go: 'bodetal-' + id, at: [p.x, p.z], n, t, reach: 900 }; })
];
const hidden = p => { const c = cam.position; for (let k = .07; k < .95; k += .07) if (ground(c.x + (p.x - c.x) * k, c.z + (p.z - c.z) * k) > c.y + (p.y - c.y) * k) return true; return false; }; // behind a hill
const IN = .28, OUT = .36, LEAD = .06, v = new Vector3(), p = new Vector3(); // shares of the shorter side of the picture, from its middle; LEAD: how much nearer another place must be to take over

const box = document.createElement('section'); box.id = 'nearby'; box.hidden = true; box.setAttribute('aria-live', 'polite'); $('start').append(box);
let cur = null, go = () => {};
export const onNear = f => { go = f; };
box.onclick = () => { if (cur) go(cur.go); };
function draw() {
  box.hidden = !cur; if (!cur) return; const l = W.lang, h = document.createElement('h2'), p = document.createElement('p'), b = document.createElement('button');
  h.textContent = cur.n[l]; p.textContent = cur.t[l]; b.textContent = WORD[l] + ' ›'; b.setAttribute('aria-label', `${WORD[l]}: ${cur.n[l]}`); box.replaceChildren(h, p, b);
}
const show = s => { if (s !== cur) { cur = s; draw(); } };
export const words = draw, clear = () => show(null);
export function step() { // after every picture in free movement
  const w = ren.domElement.clientWidth, h = ren.domElement.clientHeight, m = Math.min(w, h); let best = null, least = IN, mine = Infinity;
  for (const s of spots) {
    const [x, z] = s.at; v.set(x, ground(x, z) + 5, z); if (v.distanceTo(cam.position) > s.reach * (s === cur ? 1.1 : 1)) continue;
    p.copy(v); v.project(cam); const d = Math.hypot(v.x * w, v.y * h) / 2 / m; if (v.z >= 1 || d > OUT || hidden(p)) continue; if (s === cur) mine = d; if (d < least) { least = d; best = s; }
  }
  show(mine < OUT && !(best && least < mine - LEAD) ? cur : best);
}
