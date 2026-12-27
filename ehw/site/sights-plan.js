// Where the buildings of sights.js stand: plain houses and trees make room there. Kept apart from the models, so that the start stays light.
import { HULLS } from './sights-hulls.js';

const pairs = a => a.flatMap((v, i) => i % 2 ? [] : [[v, a[i + 1]]]), hold = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
const grow = (P, d) => { const x = P.reduce((s, p) => s + p[0], 0) / P.length, z = P.reduce((s, p) => s + p[1], 0) / P.length; return P.map(p => { const l = Math.hypot(p[0] - x, p[1] - z) || 1; return [p[0] + (p[0] - x) / l * d, p[1] + (p[1] - z) / l * d]; }); };
// traced from the aerial photo: holiday village, theatre with its square, witches' village with the upside-down house, leisure park by the Bode
const SITES = [
  [[-280, -128], [-262, -178], [-225, -222], [-170, -290], [-112, -334], [-60, -345], [-24, -338], [-28, -312], [-100, -205], [-120, -172], [-180, -160], [-228, -128]],
  [[-404, 962], [-388, 940], [-360, 948], [-334, 955], [-306, 968], [-292, 990], [-294, 1022], [-330, 1022], [-360, 1024], [-390, 1022], [-390, 998], [-386, 980]],
  [[-900, 1163], [-874, 1160], [-862, 1126], [-836, 1132], [-830, 1150], [-822, 1168], [-830, 1178], [-850, 1193], [-864, 1192], [-872, 1181], [-899, 1182]],
  [[-162, 268], [-146, 272], [-150, 294], [-168, 290]], // sauna pavilion of the spa
  [[1826, -360], [1842, -360], [1842, -345], [1826, -345]] // a yard building of the abbey that the map draws as one long block
], PARK = [[-314, 312], [-262, 316], [-240, 324], [-240, 352], [-257, 368], [-262, 382], [-296, 382], [-306, 406], [-344, 404], [-346, 386], [-333, 370], [-326, 358], [-312, 330]];
const HOUSES = HULLS.map(pairs), OPEN = [[-404, 962], [-388, 942], [-360, 950], [-326, 962], [-310, 984], [-308, 1012], [-330, 1011], [-360, 1022], [-390, 1022], [-390, 998], [-386, 980]], ROOM = [...HOUSES.map(P => grow(P, 6)), SITES[0], OPEN, ...SITES.slice(2, 4), PARK, [[-258, 274], [-240, 274], [-240, 294], [-258, 294]]].map(P => [P, Math.min(...P.map(p => p[0])), Math.max(...P.map(p => p[0])), Math.min(...P.map(p => p[1])), Math.max(...P.map(p => p[1]))]);
// a plain house with its centre here is replaced by a model
export const taken = (x, z) => [...HOUSES, ...SITES, PARK].some(P => hold(P, x, z));
// no trees here
const BRIDGE = [[594, -327], [605, -369], [630, -362], [617, -318], [613, -303], [592, -276], [577, -291], [590, -308]]; // Friedensbrücke with the roundabout
export const clear = (x, z) => hold(BRIDGE, x, z) || ROOM.some(([P, a, b, c, d]) => x > a && x < b && z > c && z < d && hold(P, x, z));

// The measured land under the theatre is older than its rebuilding of 2025: the stage lies level now and the slope follows the rows
const STAGE = [[-345, 960], [-326, 960], [-304, 986], [-303, 1016], [-334, 1013], [-338, 1000], [-339, 984]];
export const levelled = (x, z, h) => { if (x < -372 || x > -300 || z < 955 || z > 1025) return h; if (hold(STAGE, x, z)) return 226.5; const r = Math.hypot(x + 309, z - 998), a = (Math.atan2(z - 998, x + 309) / Math.PI * 180 + 360) % 360; return r > 24 && r < 60 && a > 150 && a < 217 ? Math.min(h, r < 50 ? 231 + (r - 28) * .52 : 242.6 + (r - 50) * .62) : h; };

// Fetches the models after the first picture and shows each from its first year on
export function sights(scene, done) {
  let year = 2026, wide = true; const show = () => scene.children.forEach(g => { g.visible = wide && year >= g.userData.y; });
  const idle = () => new Promise(r => setTimeout(r, 30)); setTimeout(() => import('./sights.js').then(m => m.sights(scene, () => { show(); done(); return idle(); })).catch(e => console.error(e)), 400);
  return { year(y, open) { year = y; wide = open; show(); } };
}
