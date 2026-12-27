// The flowing Bode: ripples and white water that drift downstream over the river's surface. The course and direction are mapped
// (OpenStreetMap via Overture). The speed is assumed, about 1 m/s on level ground and up to 2 m/s in the steep gorge, where more foam shows.
import * as THREE from './vendor/three.js';
import { ground } from './terrain.js';

// middle of the river from Treseburg to below Thale, x, z in metres
const COURSE = [-3139,433,-3125,404,-3103,326,-3094,268,-3077,213,-3053,198,-2973,188,-2872,171,-2808,175,-2759,162,-2721,159,-2700,171,-2661,206,-2619,269,-2626,294,-2636,302,-2659,318,-2687,328,-2697,340,-2701,348,-2701,357,-2691,367,-2676,373,-2630,378,-2587,395,-2499,363,-2432,349,-2401,336,-2310,335,-2289,326,-2247,292,-2169,194,-2124,146,-2080,104,-2062,73,-2054,49,-2060,24,-2093,3,-2099,-24,-2093,-72,-2076,-125,-2064,-153,-2034,-182,-2002,-202,-1969,-212,-1924,-222,-1871,-217,-1835,-208,-1814,-196,-1785,-146,-1722,-60,-1712,-24,-1711,-1,-1722,47,-1734,76,-1758,126,-1765,205,-1748,242,-1713,259,-1665,269,-1623,276,-1584,268,-1540,247,-1522,225,-1501,207,-1462,208,-1440,229,-1418,260,-1436,300,-1448,318,-1453,336,-1410,369,-1389,379,-1369,386,-1324,412,-1303,439,-1271,464,-1260,485,-1261,511,-1277,528,-1290,549,-1303,556,-1323,578,-1345,588,-1365,592,-1375,602,-1403,644,-1397,671,-1403,690,-1405,707,-1388,780,-1359,803,-1325,811,-1298,807,-1278,803,-1248,809,-1210,831,-1099,872,-1055,870,-1001,841,-977,824,-950,810,-848,791,-814,757,-760,667,-721,624,-645,585,-500,551,-450,534,-380,507,-355,485,-299,449,-263,415,-195,321,-148,235,-139,177,-142,161,-149,141,-171,88,-180,50,-169,-15,-161,-42,-126,-96,-70,-212,-57,-225,-34,-265,-18,-282,36,-326,57,-358,81,-402,110,-440,150,-468,180,-481,210,-490,237,-488,318,-460,392,-440,437,-420,482,-396,529,-375,588,-349,645,-333,689,-330,751,-345,855,-362,895,-366,929,-381,989,-418,1044,-438,1071,-436,1115,-414,1155,-377,1190,-348,1270,-300,1379,-261,1471,-251,1536,-236,1573,-218,1607,-199,1695,-127,1731,-91,1790,-80,1873,-99,1952,-138,2028,-184,2071,-205,2144,-222,2215,-189,2239,-171,2269,-133,2313,-41,2321,-10,2319,27,2330,98,2358,153,2390,208,2428,241,2469,269,2536,297,2617,310,2679,305,2747,288,2774,295,2805,319,2850,343,2887,355,2929,362,3003,366,3088,397,3121,418,3126,440,3149,468];

// Soft streaks, drawn once: a picture that repeats along the river
function streaks() {
  const c = document.createElement('canvas'), W = 128, H = 512; c.width = W; c.height = H; const q = c.getContext('2d'); let s = 5; const rn = () => (s = s * 16807 % 2147483647) / 2147483647; q.lineCap = 'round';
  for (let i = 0; i < 230; i++) { const x = 8 + rn() * (W - 16), y = rn() * H, l = 10 + rn() * 46, b = (rn() - .5) * 9, foam = rn() < .3; q.strokeStyle = foam ? `rgba(255,255,255,${.35 + rn() * .5})` : `rgba(${rn() < .5 ? '205,232,238' : '40,86,104'},${.2 + rn() * .3})`; q.lineWidth = foam ? 1.5 + rn() * 3 : 1 + rn() * 2; for (const o of [-H, 0, H]) { q.beginPath(); q.moveTo(x, y + o); q.quadraticCurveTo(x + b, y + l / 2 + o, x, y + l + o); q.stroke(); } }
  const t = new THREE.CanvasTexture(c); t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
export function river() {
  const P = []; for (let i = 2; i < COURSE.length; i += 2) { const [a, b, c, d] = COURSE.slice(i - 2, i + 2), n = Math.max(1, Math.ceil(Math.hypot(c - a, d - b) / 6)); for (let k = 0; k < n; k++) P.push([a + (c - a) * k / n, b + (d - b) * k / n]); }
  const pos = [], uv = [], colour = [], idx = [], h = P.map(p => ground(...p)); let along = 0;
  P.forEach((p, i) => { const a = P[Math.max(0, i - 2)], b = P[Math.min(P.length - 1, i + 2)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l * 5, nz = (b[0] - a[0]) / l * 5; if (i) along += Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]);
    const u = Math.max(0, i - 12), v = Math.min(P.length - 1, i + 12), fall = Math.max(0, h[u] - h[v]) / ((v - u) * 6), k = Math.min(1, .3 + fall * 28); // whiter where the river drops faster
    for (const s of [-1, 0, 1]) { const x = p[0] + nx * s, z = p[1] + nz * s, y = ground(x, z); pos.push(x, y + (Math.abs(y) < .01 ? .2 : .5), z); uv.push((s + 1) / 2, along / 42); colour.push(1, 1, 1, s ? 0 : k); }
    if (i) for (const s of [0, 1]) { const q = i * 3 + s; idx.push(q - 3, q, q - 2, q - 2, q, q + 1); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(colour, 4)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(idx);
  const map = streaks(), o = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map, vertexColors: true, transparent: true, depthWrite: false, roughness: .6, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); o.renderOrder = 1; o.receiveShadow = true;
  // The picture is only worth moving where someone can see it, so the river is checked in pieces
  const balls = []; for (let i = 0; i < P.length; i += 40) balls.push(new THREE.Sphere(new THREE.Vector3(P[i][0], h[i], P[i][1]), 130));
  o.userData = { balls, reach: 900, move: t => { map.offset.y = -(t * 1.3 / 42 % 1); } };
  return { g: o, movers: () => o.visible ? [o] : [], year(y, open) { o.visible = open; } };
}
