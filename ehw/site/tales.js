// Which legend belongs to which place. Read by the pages of the places (thale.js, bode.js) and by the legends (legends.js), so that both sides
// lead to each other. at and up = where its name stands on the map; places = [address, name] of the places it is told at.
import { W } from './world.js';

const HEX = ['hexentanzplatz', ['Hexentanzplatz', 'Hexentanzplatz']], ROSS = ['rosstrappe', ['Roßtrappe', 'Roßtrappe']], TRES = ['treseburg', ['Treseburg', 'Treseburg']];
export const TALES = [
  { id: 'rosstrappe', at: [-1128, 705], up: 24, n: ['The leap to the Roßtrappe', 'Der Sprung zur Roßtrappe'], places: [HEX, ROSS] },
  { id: 'krone', at: [-1402, 375], up: 14, n: ['The crown in the Bodekessel', 'Die Krone im Bodekessel'], places: [['bodetal-kessel', ['Bodekessel', 'Bodekessel']], ['bodetal', ['Bode gorge', 'Bodetal']]] },
  { id: 'walpurgis', at: [-887, 1133], up: 20, n: ['Walpurgis night', 'Walpurgisnacht'], places: [HEX] },
  { id: 'teufelsmauer', at: [3938, 684], up: 24, n: ['The devil’s wall', 'Die Mauer des Teufels'], places: [['teufelsmauer', ['Teufelsmauer', 'Teufelsmauer']]] },
  { id: 'hirsch', at: [-4568, 1030], up: 14, n: ['The white stag', 'Der weiße Hirsch'], places: [TRES] },
  { id: 'fischer', at: [-4811, 792], up: 14, n: ['The fisherman of Treseburg', 'Der Fischer von Treseburg'], places: [TRES] }
];
export const talesAt = place => TALES.filter(t => t.places.some(p => p[0] === place));
// Links for the panel of a place
const T = [['Legend told here', 'Sage zu diesem Ort'], ['Legends told here', 'Sagen zu diesem Ort']];
export const taleLinks = place => { const a = talesAt(place), l = W.lang; return a.length ? `<div class="told"><span>${T[+(a.length > 1)][l]}</span>${a.map(t => `<a href="#legends-${t.id}">${t.n[l]}</a>`).join('')}</div>` : ''; };
// Names for the map, as entries that look like places
export const talePins = list => list.map(t => ({ id: 'legends-' + t.id, at: t.at, up: t.up, n: t.n.map(s => '▶ ' + s), told: true }));
