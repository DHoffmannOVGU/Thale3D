// Where the buildings of sights.js stand: plain houses and trees make room there. Kept apart from the models, so that the start stays light.
import { HULLS } from './sights-hulls.js';
import { AXIS, BASE } from './rampart-data.js';
import { ZOO } from './zoo-data.js';
import { PATH } from './bodetor-data.js';
import { WEST, GORGE, CLIMB } from './westbank-data.js';

const pairs = a => a.flatMap((v, i) => i % 2 ? [] : [[v, a[i + 1]]]), hold = (P, x, z) => { const b = P.frame ||= [0, 1].flatMap(k => [Math.min(...P.map(p => p[k])), Math.max(...P.map(p => p[k]))]); if (x < b[0] || x > b[1] || z < b[2] || z > b[3]) return false; let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
const grow = (P, d) => { const x = P.reduce((s, p) => s + p[0], 0) / P.length, z = P.reduce((s, p) => s + p[1], 0) / P.length; return P.map(p => { const l = Math.hypot(p[0] - x, p[1] - z) || 1; return [p[0] + (p[0] - x) / l * d, p[1] + (p[1] - z) / l * d]; }); };
// traced from the aerial photo: holiday village, theatre with its square, witches' village with the upside-down house, leisure park by the Bode
const SITES = [
  [[-280, -128], [-262, -178], [-225, -222], [-170, -290], [-112, -334], [-60, -345], [-24, -338], [-28, -312], [-100, -205], [-120, -172], [-180, -160], [-228, -128]],
  [[-404, 962], [-388, 940], [-360, 948], [-334, 955], [-306, 968], [-292, 990], [-294, 1022], [-330, 1022], [-360, 1024], [-390, 1022], [-390, 998], [-386, 980]],
  [[-900, 1163], [-874, 1160], [-862, 1126], [-836, 1132], [-830, 1150], [-822, 1168], [-830, 1178], [-850, 1193], [-864, 1192], [-872, 1181], [-899, 1182]],
  [[-163, 268], [-153, 258], [-140, 222], [-126, 208], [-112, 210], [-104, 312], [-128, 317], [-152, 310], [-169, 290]], // garden of the spa with its pools and pavilions
  [[1826, -360], [1842, -360], [1842, -345], [1826, -345]], // a yard building of the abbey that the map draws as one long block
  [[-221, -20], [-186, -14], [-190, 12], [-206, 16], [-224, 2]], // the Eis-Alm with its forecourt
  [[928, -304], [955, -310], [953, -317], [927.5, -312]], // fire station: shed in the yard, then the halls, then the forecourt
  [[953.5, -263], [989, -292], [972.5, -312.5], [961.5, -303.5], [967, -297], [958, -292], [951, -293.5], [941, -286]],
  [[956, -265], [989, -292], [1000, -268], [968, -256]],
  [[-792, 1298], [-843, 1333], [-862, 1304], [-811, 1269]], // car park deck on the Hexentanzplatz
  [[-958, 304], [-952, 298], [-942, 298], [-936, 304], [-936, 314], [-942, 320], [-952, 320], [-958, 314]], // Winzenburg tower, with room so that it can be seen
  [[-617, 594], [-625, 623], [-656, 640], [-701, 660], [-722, 652], [-724, 634], [-706, 629], [-664, 611], [-650, 603], [-622, 591]], // youth hostel with its yard
  [[-742, 685], [-722, 673], [-711, 693], [-733, 707], [-744, 700]], // Kleiner Waldkater
  [[-129.5, 166], [-108, 173], [-107, 185], [-112, 198], [-121, 196], [-136, 182]], // water power plant by the Therme with its basin (hydro.js)
  [[1070.4, -1018.3], [1081.1, -1010], [1066.3, -991], [1055.7, -999.3]], // Sommerbad (sommerbad.js): the long hall, the entrance building, then pools, terrace and huts
  [[1079.8, -1000.2], [1091.6, -991], [1065.8, -957.9], [1054, -967.1]],
  [[1003.9, -1028.9], [1063.5, -985], [1034, -947.1], [1001.6, -933.1], [984.2, -946.6], [1014.9, -986.1], [987.3, -1007.6]]
], PARK = [[-314, 312], [-262, 316], [-240, 324], [-240, 352], [-257, 368], [-262, 382], [-296, 382], [-306, 406], [-344, 404], [-346, 386], [-333, 370], [-326, 358], [-312, 330]];
// Tierpark Hexentanzplatz (zoo.js): its trees are measured one by one (terrain.js), its huts and aviaries modelled. The big hall at its eastern corner stays a plain house
export const inZoo = (x, z) => x > -1575 && x < -1075 && z > 1180 && z < 1570 && hold(ZOO, x, z);
const ZOO_HOUSE = (x, z) => x < -1117 && x > -1580 && z > 1180 && z < 1560 && hold(grow(ZOO, 6), x, z);
const WEDDING = [[-1180, 627], [-1172, 625], [-1138, 626], [-1136, 652], [-1178, 652]]; // open rock at the Roßtrappe, with the wedding of mini-scenes.js
const FORECOURT = [[-448, 948], [-440, 958], [-452, 974], [-464, 972], [-474, 958], [-466, 944]]; // in front of the Walpurgishalle
const HOUSES = HULLS.map(pairs), OPEN = [[-404, 962], [-388, 942], [-360, 950], [-326, 962], [-310, 984], [-308, 1012], [-330, 1011], [-360, 1022], [-390, 1022], [-390, 998], [-386, 980]], ROOM = [...HOUSES.map(P => grow(P, 6)), SITES[0], OPEN, ...SITES.slice(2, 4), ...SITES.slice(5), PARK, [[1888, -288], [1898, -275], [1875, -263], [1865, -270]], [[-258, 274], [-240, 274], [-240, 294], [-258, 294]], WEDDING, FORECOURT].map(P => [P, Math.min(...P.map(p => p[0])), Math.max(...P.map(p => p[0])), Math.min(...P.map(p => p[1])), Math.max(...P.map(p => p[1]))]);
// The Sachsenwall (rampart.js): its centre line every metre as [x, z, and the unit vector to its side]. near(x, z): the closest place on it
export const ints = s => { const b = Uint8Array.from(atob(s), c => c.charCodeAt(0)); return new Int16Array(b.buffer); };
const line = pairs([...ints(AXIS)].map(v => v / 10)), sides = ints(BASE), SIDE = 9; export const AXIS_AT = line.map(([x, z], i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [x, z, -(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
const near = (x, z) => { if (x < -520 || x > -380 || z < 955 || z > 1050) return null; let i = 0, d = 1e9; AXIS_AT.forEach((p, k) => { const q = Math.hypot(p[0] - x, p[1] - z); if (q < d) { d = q; i = k; } }); const [a, b, u, v] = AXIS_AT[i]; return d < SIDE ? { i, d: (x - a) * u + (z - b) * v } : null; };
// a plain house with its centre here is replaced by a model
export const taken = (x, z) => ZOO_HOUSE(x, z) || [...HOUSES, ...SITES, PARK].some(P => hold(P, x, z));
// no trees here
const BRIDGE = [[594, -327], [605, -369], [630, -362], [617, -318], [613, -303], [592, -276], [577, -291], [590, -308]]; // Friedensbrücke with the roundabout
const LOOKOUT = [[-746, 742], [-728, 736], [-708, 750], [-710, 764], [-722, 767], [-740, 759]], TRACK = pairs(PATH); // the Bodetor and the footpath up to it
const onPath = (x, z) => x > -775 && x < -655 && z > 700 && z < 772 && TRACK.some((p, i) => { const q = TRACK[i + 1]; if (!q) return false; const u = q[0] - p[0], v = q[1] - p[1], t = Math.max(0, Math.min(1, ((x - p[0]) * u + (z - p[1]) * v) / (u * u + v * v || 1))); return Math.hypot(p[0] + u * t - x, p[1] + v * t - z) < 2; });
// the paths on the west bank, through the gorge and up to the Roßtrappe, as squares of 2 m that they and their edges touch
const TROD = new Set(), square = (x, z) => Math.floor(x / 2) * 4096 + Math.floor(z / 2);
for (const P of [WEST, GORGE, CLIMB].map(pairs)) P.forEach(([x, z], i) => { const [a, b] = P[i + 1] || [x, z], n = Math.ceil(Math.hypot(a - x, b - z)) || 1; for (let k = 0; k < n; k++) for (const u of [-1.5, 0, 1.5]) for (const v of [-1.5, 0, 1.5]) TROD.add(square(x + (a - x) * k / n + u, z + (b - z) * k / n + v)); });
export const clear = (x, z) => TROD.has(square(x, z)) || hold(BRIDGE, x, z) || hold(LOOKOUT, x, z) || onPath(x, z) || Math.abs(near(x, z)?.d ?? 9) < 7.5 || ROOM.some(([P, a, b, c, d]) => x > a && x < b && z > c && z < d && hold(P, x, z));

// The measured land under the theatre is older than its rebuilding of 2025: the stage lies level now and the slope follows the rows.
// Under the Sachsenwall the coarse land is laid flat, since rampart.js draws the bank itself, metre by metre.
const STAGE = [[-345, 960], [-326, 960], [-304, 986], [-303, 1016], [-334, 1013], [-338, 1000], [-339, 984]];
const SIDE_STAND = [[-353, 962], [-364, 975.5], [-341, 980], [-337.5, 976.5]];
// The plot of the Central-Theater lies level with the street in the past as well: there the level ground would rise into its hall. Today's ground (relief.js) is not touched
export const levelled = (x, z, h) => { if (x > 219 && x < 251 && z > 84 && z < 117) return Math.min(h, 0); const w = near(x, z); if (w && w.i > 4) { const a = sides[w.i * 2] / 100 + 200, b = sides[w.i * 2 + 1] / 100 + 200; return Math.min(h, a + (b - a) * (w.d + SIDE) / 2 / SIDE); } if (x < -372 || x > -300 || z < 955 || z > 1025) return h; if (hold(STAGE, x, z)) return 226.5; const r = Math.hypot(x + 309, z - 998), a = (Math.atan2(z - 998, x + 309) / Math.PI * 180 + 360) % 360; if (hold(SIDE_STAND, x, z)) h = Math.min(h, 243 - (x + 350) * .4977 - (z - 972) * .4266); return r > 24 && r < 60 && a > 150 && a < 217 ? Math.min(h, r < 50 ? 231 + (r - 28) * .52 : 242.6 + (r - 50) * .55) : h; };

// The water power plant by the Therme (hydro.js) stands in a pit: open towards the river, with the basin of its water behind it. terrain.js digs it into the finer ground along the Bode
export const pit = (x, z, h) => { if (x < -146 || x > -106 || z < 160 || z > 200) return h; const c = .9219, s = .3875, a = (x + 126) * c + (z - 176.4) * s, b = (z - 176.4) * c - (x + 126) * s; return Math.min(h, Math.abs(b) < 7.6 && a > -9 && a < 7 ? a < 3.4 ? -1.9 : 2.2 : hold(POND, x, z) ? 2.2 : h); };
const POND = grow([[-118.1, 176], [-113, 179.1], [-111.5, 183.3], [-114.3, 195.5], [-117.9, 194.6], [-119.1, 188], [-122.5, 183.6]], 1.1);
// The Therme (therme.js) and its garden stand on one level, 176.05 m above the sea, cut into the slope behind; the coarse ground would rise through pools and terraces
const SPA = [[-139, 212], [-114, 208], [-119, 232], [-108, 238], [-97, 262], [-109, 304], [-126, 309], [-151, 309], [-157, 291], [-148, 262], [-141, 230]];
export const garden = (x, z, h) => x > -158 && x < -76 && z > 184 && z < 310 ? hold(SPA, x, z) ? 5.05 : hold(LOT, x, z) ? 8.1 : h : h;
const LOT = [[-101, 198], [-90, 195], [-90, 184], [-76, 184], [-81, 216], [-101, 216]]; // the car park in front runs level up to the wall

// The Sommerbad (sommerbad.js) lies level, up to 0.5 m deeper than the coarse land there, which would rise into the pools
export const bath = (x, z, h) => { const a = (x - 1020.4) * .789 + (z + 1011) * .614, b = (z + 1011) * .789 - (x - 1020.4) * .614; return a > -28 && a < 58 && b > -26 && b < 90 ? Math.min(h, -8.05) : h; };

// Fetches the models after the first picture and shows each from its first year on, and earlier stages until their last year.
// Those are fetched only when one of their years is shown: first year, last year, file
const PAST = [[-1e4, -1, () => import('./rampart-past.js')], [1903, 2025, () => import('./theatre-past.js')], [825, 1540, () => import('./wendhusen-past.js')], [1780, 1911, () => import('./plateau-past.js')], [2022, 2023, () => import('./plateau-past.js')], [1911, 2018, () => import('./cinema-past.js')]];
export function sights(scene, done) {
  const plan = { ready: false }; // ready: every model stands
  let year = 2026, wide = true; const show = () => scene.children.forEach(g => { g.visible = wide && year >= g.userData.y && year <= (g.userData.to ?? 1e4); }), past = () => { for (const [a, b, load] of PAST) if (wide && year >= a && year <= b) load().then(m => { if (m.past(scene, year)) { show(); done(); } }).catch(e => console.error(e)); };
  const idle = () => new Promise(r => setTimeout(r, 8)); setTimeout(() => import('./sights.js').then(m => m.sights(scene, () => { show(); done(); return idle(); })).catch(e => console.error(e)).then(() => { plan.ready = true; }), 0);
  return Object.assign(plan, { year(y, open) { year = y; wide = open; show(); past(); } });
}
