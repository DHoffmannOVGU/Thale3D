// The use cases in the header. Each has a page of its own with its subjects and places: a list, and only their names on the map.
// A use case with a single entry opens that entry at once. An id that does not exist yet is skipped, so a new subject shows up here once focus.js has it.
import { FOCUS, TOURS, MAP } from './focus.js';
import { VILLAGES } from './villages.js';
import { MINI } from './mini-places.js';

// list = ids from focus.js, or [address of a tour, or id, when it began]; at and view = camera of the page, tall = the same for upright phones
// top = the most important ones, whose names stand on the start page. Keep it to two or so
// slide = the teaser on the start page: k = key figure, kl = what it counts, g = graphic in the landscape (overlays.js),
// years = the works grow through these years (years.js), yl = what the card says meanwhile, at, view, tall = camera, wide = metres around it that get shadows
const DEF = [
  { id: 'history', n: ['History', 'Geschichte'], p: ['Choose a chapter, from the oldest to the youngest.', 'Wählen Sie ein Kapitel, vom ältesten zum jüngsten.'], at: [420, 330], view: [[-.62, .5, .72], 2500], tall: [[-.62, .6, .72], 2700],
    list: [['sachsenwall', ['age unsure', 'Alter offen']], ['wendhusen-1', ['c. 825', 'um 825']], ['ehw', ['1686', '1686']], ['rosstrappe-1', ['1819', '1819']], ['hexentanzplatz-1', ['c. 1850', 'um 1850']], ['railway', ['1862', '1862']], ['bergtheater-1', ['1903', '1903']], ['central-theater-1', ['1911', '1911']], ['flood-1925', ['1925', '1925']], ['war-end-1', ['1945', '1945']], ['seilbahn-1', ['1970', '1970']]], top: ['ehw', 'railway'],
    slide: { at: [90, -140], k: ['1686', '1686'], kl: ['the ironworks begins', 'beginnt das Eisenhüttenwerk'], years: [1880, 1912, 1985, 2026], yl: ['the halls of this year in today’s town', 'die Hallen dieses Jahres in der heutigen Stadt'], view: [[-.5, .42, .9], 960] } },
  { id: 'tales', n: ['Legends', 'Sagen'], p: ['Old tales told where they are set, and the figures of Norse myth that stand in town.', 'Alte Sagen an ihren Orten und die Gestalten der nordischen Mythen, die in der Stadt stehen.'], at: [-300, 420], view: [[-.62, .5, .72], 3600], tall: [[-.62, .6, .72], 4600],
    list: ['legends', 'hoofprint', 'myths'], top: ['legends', 'myths'],
    slide: { at: [-1330, 830], g: 'leap', k: ['6', '6'], kl: ['animated legends, told where they are set', 'animierte Sagen, erzählt an ihren Orten'], view: [[.86, .42, .1], 1150], wide: 900 } },
  { id: 'businesses', n: ['Businesses', 'Unternehmen'], list: ['companies'], top: ['companies'],
    slide: { at: [900, -160], g: 'firms', k: ['450', '450'], kl: ['businesses and industrial firms', 'Betriebe und Industriefirmen'], view: [[-.42, .8, .72], 2100], wide: 1500 } },
  { id: 'towns', n: ['Towns', 'Orte'], p: ['Thale, its landmarks and its villages.', 'Thale, seine Wahrzeichen und seine Dörfer.'], at: [-1500, 200], view: [[.5, .62, -.6], 11500], tall: [[.85, .8, -.42], 9700],
    list: ['hexentanzplatz', 'rosstrappe', 'seilbahn', ...FOCUS.filter(f => f.building || f.village).map(f => f.id)], top: ['hexentanzplatz', 'seilbahn'],
    slide: { k: [0, 1].map(() => String(VILLAGES.length)), kl: ['villages belong to the town of Thale', 'Dörfer gehören zur Stadt Thale'], view: [[.5, .62, -.6], 11500], tall: [[.85, .8, -.42], 9700], wide: 1500 } },
  { id: 'visitors', n: ['Stay & eat', 'Übernachten & Essen'], list: ['visit'], top: ['visit'],
    slide: { at: [500, 150], g: 'visit', k: ['241', '241'], kl: ['places to stay and eat', 'Unterkünfte und Lokale'], view: [[.62, .7, .72], 1900], wide: 1500 } },
  { id: 'hiking', n: ['Trails', 'Wandern'], list: ['trails'], top: ['trails'],
    slide: { at: [-2300, 900], g: 'trails', k: ['16 trails', '16 Wege'], kl: ['around Thale, and 59 more in the area', 'rund um Thale, dazu 59 weitere in der Umgebung'], view: [[-.16, .8, .62], 6900], tall: [[-.16, .8, .62], 5200], wide: 1500 } }, // k: trails with "home" in trails-data.js and trails-own.js, and the rest
  { id: 'energy', n: ['Energy', 'Energie'], list: ['energy'], top: ['energy'],
    slide: { at: [430, -330], g: 'sun', k: ['92 GWh', '92 GWh'], kl: ['a year possible from roofs (estimate)', 'im Jahr von Dächern möglich (Schätzung)'], view: [[-.35, .7, .8], 950], wide: 1000 } },
  { id: 'nature', n: ['Nature', 'Natur'], p: ['A deep granite gorge and Germany’s Natural Wonder of 2026 lie right outside the town.', 'Eine tiefe Granitschlucht und Deutschlands Naturwunder 2026 liegen direkt vor der Stadt.'], at: [1300, 700], view: [[.55, .45, -.75], 5200], tall: [[.92, .5, -.34], 7000], 
    list: ['bodetal', 'teufelsmauer', 'rosstrappe', 'hoofprint', 'hexentanzplatz', 'plants', 'forest', 'rain'], top: ['bodetal', 'teufelsmauer'],
    slide: { at: FOCUS.find(f => f.id === 'bodetal').at, g: 'gorge', k: ['280 m', '280 m'], kl: ['deep, roughly: the Bode gorge', 'tief, ungefähr: das Bodetal'], view: [[.72, .52, -.5], 1400], wide: 900 } }, // what is worth seeing comes first, then losses and risks, told just as honestly
  { id: 'wildlife', n: ['Animals', 'Tiere'], list: ['animals'], top: ['animals'],
    slide: { at: [-1530, 4280], k: ['13', '13'], kl: ['animals to walk, swim and fly along with', 'Tiere, die Sie begleiten können'], view: [[.6, .2, .9], 17], tall: [[.6, .24, .9], 15], wide: 60 } }, // at: the roe deer of animals-wild.js, which appear when the camera comes near; k: the list in animals.js
  // quiet: a page without a button in the header and without a teaser; the map and the page of the towns lead to it
  { id: 'mini', quiet: true, n: ['Little scenes', 'Kleine Szenen'], p: ['All invented, for fun. Two more scenes are hidden. Can you find them?', 'Alles ausgedacht, zum Spaß. Zwei Szenen sind versteckt. Finden Sie sie?'], at: [420, 330], view: [[-.62, .5, .72], 2900], tall: [[-.62, .6, .72], 3300], list: MINI.map(f => f.id), top: [] }
];
// The best of the page, first in the panel of the map: [address, name, what happens there]. Keep it to six
export const BEST = [
  ['step-1', ['Inside the steelworks', 'Im Stahlwerk'], ['Molten steel, rolling mill, enamel', 'Flüssiger Stahl, Walzwerk, Email']],
  ['bodetal', ['Down the Bode', 'Die Bode hinab'], ['A flight through the gorge', 'Flug durch die Schlucht']],
  ['seilbahn', ['Cable car', 'Seilbahn'], ['Cabins high above the valley', 'Kabinen hoch über dem Tal']],
  ['legends', ['Legends as films', 'Sagen als Film'], ['Six stories, told where they are set', 'Sechs Geschichten an ihren Orten']],
  ['animals', ['Lynx, stork and wolf', 'Luchs, Storch und Wolf'], ['Walk along with 13 animals', '13 Tiere begleiten']],
  ['mini', ['Little scenes', 'Kleine Szenen'], ['Wedding, fire brigade, knights', 'Hochzeit, Feuerwehr, Ritterturnier']]
];
const find = id => FOCUS.find(f => f.id === id) || TOURS.find(f => f.go === id);
const listed = new Set(DEF.flatMap(g => g.list.map(e => [e].flat()[0])));
export const GROUPS = DEF.map(g => ({ ...g, when: new Map(), list: g.list.map(e => [e].flat()).concat(g.id === 'nature' ? FOCUS.filter(f => !listed.has(f.id)).map(f => [f.id]) : []).map(([id, when]) => [find(id), when]).filter(e => e[0]) }))
  .map(g => { g.list = g.list.map(([f, when]) => { if (when) g.when.set(f, when); return f; }); return g; });

// The address of an entry, and where the header leads
export const address = f => f.go || f.id, target = g => g.list.length === 1 ? address(g.list[0]) : g.id;
// The use case someone is in stays the same when the next place belongs to it too; otherwise it is the place's own one
export const here = { g: null };
export function enter(f) { const own = g => g.list.includes(f); here.g = !f ? null : GROUPS.includes(f) ? f : here.g && own(here.g) ? here.g : GROUPS.find(own) || null; return here.g; }

// The stops of the start page: the open map, then one teaser for each use case
export const STOPS = [MAP, ...GROUPS.filter(g => !g.quiet)];
export const TOP = GROUPS.flatMap(g => g.top.map(id => ({ f: FOCUS.find(f => f.id === id), g }))).filter(t => t.f);
