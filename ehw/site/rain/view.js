// Focus point "Heavy rain": calculated water depths over the laser-scanned ground of Thale.
// The files next to this one are made by rain/export.py from the results of rain/simulate.py. Frames: at the minutes in TIMES,
// three to an image (red, green, blue), depth in metres = 6 ((v - 1) / 254)². Method and limits: rain/README.md.
import * as THREE from '../vendor/three.js';
import { SRC } from '../data.js';
import { toWorld } from '../terrain.js';
import { $, scene, land, wide, light, W, goto, follow, outside, size, cam, ctl, root, still } from '../world.js';
import { folding, folded, side } from '../phone.js';
import { CORNERS, NX, NZ, SX, SZ, HEIGHTS, HOUSES } from './base.js';
import { CASES, STEP, TIMES, RAIN_END } from './cases.js';

Object.assign(SRC, {
  kostra: ['Deutscher Wetterdienst: KOSTRA-DWD-2020, grid cell 123158', 'https://opendata.dwd.de/climate_environment/CDC/help/landing_pages/doi_landingpage_KOSTRA_DWD_2020-en.html'],
  cover: ['ESA WorldCover 2021', 'https://esa-worldcover.org/en'],
  bkg: ['BKG: Hinweiskarte Starkregengefahren', 'https://sgx.geodatenzentrum.de/web_public/gdz/dokumentation/deu/hwk_srg.pdf'],
  mapterhorn: ['Mapterhorn: laser-scan heights of LVermGeo Sachsen-Anhalt', 'https://mapterhorn.com/attribution'],
  saw22: ['radio SAW on the storm of 7 September 2022', 'https://www.radiosaw.de/keine-herbstwanderung-mehr-im-bodetal'],
  vs22: ['Volksstimme: Straßen und Keller in Thale überflutet, 2022', 'https://www.volksstimme.de/lokal/halberstadt/unwetter-video-schlammlawine-im-harz-strassen-und-keller-in-thale-ueberflutet-3440639'],
  uba: ['Umweltbundesamt: the sponge city', 'https://www.umweltbundesamt.de/wie-gelingt-die-transformation-zur-schwammstadt'],
  bmu: ['Bundesumweltministerium: precautions against heavy rain and floods', 'https://bundesumweltministerium.de/faq/welche-vorsorgemassnahmen-kann-ich-gegen-starkregen-und-hochwasser-treffen'],
  jungfern: ['Wikipedia: Jungfernbrücke, flood of 30 December 1925', 'https://de.wikipedia.org/wiki/Jungfernbr%C3%BCcke_(Thale)'],
  bodetal: ['Wikipedia: Bodetal, peak of the flood', 'https://de.wikipedia.org/wiki/Bodetal'],
  iksk: ['Town of Thale: climate concept 2025, short version (PDF)', 'https://stadt.bodetal.de/fileadmin/user_upload/Redakteur-Klimaschutz/Dokumente/iKSK_Thale_2025_-_Kurzversion.pdf']
});

const T = {
  h: ['Heavy rain and flood', 'Starkregen und Hochwasser'],
  warn: ['An illustration, not an official hazard map. It says nothing reliable about a single house.', 'Eine Veranschaulichung, keine amtliche Gefahrenkarte. Über ein einzelnes Haus sagt sie nichts Verlässliches.'],
  case: ['What happens', 'Was passiert'], play: ['Play', 'Abspielen'], pause: ['Pause', 'Anhalten'], max: ['Highest level', 'Höchststand'], time: ['Time since the start', 'Zeit seit Beginn'], flow: [q => `the Bode brings ${q} m³ a second`, q => `die Bode bringt ${q} m³ pro Sekunde`],
  at: [m => `${m} min after the start`, m => `${m} min nach Beginn`], rain: [r => `raining, ${r} mm in 5 min`, r => `Regen, ${r} mm in 5 min`], dry: ['the rain has stopped', 'der Regen hat aufgehört'], peak: ['Highest level at each spot in three hours', 'Höchster Stand an jeder Stelle in drei Stunden'],
  depth: ['Water depth', 'Wassertiefe'], load: ['Loading water …', 'Wasser wird geladen …'], fail: ['The water could not be loaded. Check the connection and choose the case again.', 'Das Wasser ließ sich nicht laden. Bitte Verbindung prüfen und den Fall noch einmal wählen.'],
  views: [['Whole town', 'Steinbach', 'Silberbach', 'Königsruhe'], ['Ganze Stadt', 'Steinbach', 'Silberbach', 'Königsruhe']], look: ['Look at', 'Ansehen']
};
const ABOUT = {
  h: ['How the water was calculated', 'So wurde das Wasser berechnet'],
  p: [
    ['<b>This is an illustration, not an official hazard map.</b> It shows how water could run over the ground. It cannot tell whether a particular house is safe or at risk. For planning, use the federal heavy rain map and ask the town.',
     '<b>Dies ist eine Veranschaulichung, keine amtliche Gefahrenkarte.</b> Sie zeigt, wie Wasser über das Gelände laufen könnte. Ob ein bestimmtes Haus sicher oder gefährdet ist, sagt sie nicht. Für Planungen gelten die Hinweiskarte des Bundes und die Auskunft der Stadt.'],
    ['<b>Measured or official:</b> ground heights from the state’s laser scan (1 m, averaged to 2 m), outlines of houses, streams and culverts from OpenStreetMap, rain amounts from the weather service’s KOSTRA-DWD-2020 statistics for Thale. 45 mm in an hour is reached there about once in 100 years. The service gives an uncertainty of 24 %.',
     '<b>Gemessen oder amtlich:</b> Geländehöhen aus dem Laserscan des Landes (1 m, auf 2 m gemittelt), Umrisse der Häuser, Bäche und Durchlässe aus OpenStreetMap, Regenmengen aus der Statistik KOSTRA-DWD-2020 des Wetterdienstes für Thale. 45 mm in einer Stunde werden dort etwa alle 100 Jahre erreicht. Der Wetterdienst nennt eine Unsicherheit von 24 %.'],
    ['<b>Calculated:</b> the shallow water equations on 9.6 million cells of 2 × 2 m, for 39 km² that drain towards the town, from the first drop until three hours later. Houses block the water, and rain from roofs reaches the ground next to them.',
     '<b>Berechnet:</b> die Flachwassergleichungen auf 9,6 Millionen Zellen von 2 × 2 m, für 39 km², die zur Stadt hin entwässern, vom ersten Tropfen bis drei Stunden danach. Häuser halten das Wasser auf, Regen von Dächern landet neben ihnen auf dem Boden.'],
    ['<b>Assumed:</b> the diameters of the culverts (0.6 to 1.2 m, none blocked), the width of the passages under bridges (2.5 to 8 m), how rough the ground is, and the course of the rain within the hour. With “normal soil” the share that seeps in follows a standard method (curve numbers) with typical values, not measurements from Thale.',
     '<b>Angenommen:</b> die Durchmesser der Durchlässe (0,6 bis 1,2 m, keiner verstopft), die Breite der Durchgänge unter Brücken (2,5 bis 8 m), die Rauheit des Bodens und der Verlauf des Regens innerhalb der Stunde. Bei „normalem Boden“ folgt der versickernde Anteil einem Standardverfahren (Curve Numbers) mit üblichen Werten, nicht Messungen aus Thale.'],
    ['<b>Left out:</b> the sewers, mud and debris, cellars, walls and kerbs too small for the grid, and, in the three rain cases, high water that the Bode brings from further up in the Harz. There the river starts at the level of the day it was scanned.',
     '<b>Nicht enthalten:</b> die Kanalisation, Schlamm und Treibgut, Keller, Mauern und Bordsteine, die für das Raster zu klein sind, und bei den drei Regenfällen Hochwasser, das die Bode von weiter oben aus dem Harz mitbringt. Der Fluss beginnt dort mit dem Wasserstand am Tag der Vermessung.'],
    ['<b>Compared:</b> the federal heavy rain map, calculated by others, assumes the same two amounts of rain and no seepage either. For 45 mm, 83 % of our area with 10 cm or more lies within 6 m of theirs, and 95 % of theirs within 6 m of ours. The largest difference is the north-west: the federal map is calculated in separate blocks, and one ends on the Silberbach west of the town, so its water does not arrive there. Ours follows it through. For water deeper than 30 cm, our area is about twice theirs, mostly for this reason, so ours is the more cautious picture.',
     '<b>Verglichen:</b> Die Hinweiskarte des Bundes, von anderen berechnet, nimmt dieselben beiden Regenmengen und ebenfalls keine Versickerung an. Bei 45 mm liegen 83 % unserer Flächen ab 10 cm höchstens 6 m neben ihren und 95 % ihrer Flächen höchstens 6 m neben unseren. Der größte Unterschied liegt im Nordwesten: Die Karte des Bundes ist in getrennten Blöcken berechnet, und einer endet westlich der Stadt am Silberbach, sodass dessen Wasser dort nicht ankommt. Unsere Rechnung verfolgt es weiter. Tiefer als 30 cm steht das Wasser bei uns auf etwa doppelt so viel Fläche, vor allem aus diesem Grund. Unser Bild ist also das vorsichtigere.'],
    ['<b>The flood of December 1925:</b> on 30 December 1925 a sudden thaw and rain on deep snow made the Bode rise 4.5 m above normal in the gorge, and it swept away the wooden Jungfernbrücke. The peak is given as 350 m³ a second. We let that much water enter above Königsruhe, over the ground, the houses and the river bed of today. Around Königsruhe it then stands 2 to 5 m deep, the same order as the reported 4.5 m; a smoother or rougher bed changes that by at most 0.6 m. How fast the river rose is assumed. The Rappbode dam and its reservoirs were built later to hold back such water, so this is a look at history, not a forecast.',
     '<b>Das Hochwasser vom Dezember 1925:</b> Am 30. Dezember 1925 ließen plötzliches Tauwetter und Regen auf hohem Schnee die Bode in der Schlucht 4,5 m über normal steigen, und sie riss die hölzerne Jungfernbrücke weg. Als Spitze werden 350 m³ pro Sekunde genannt. So viel Wasser lassen wir oberhalb der Königsruhe einströmen, über Gelände, Häuser und Flussbett von heute. Rund um die Königsruhe steht es dann 2 bis 5 m tief, in derselben Größenordnung wie die berichteten 4,5 m; ein glatteres oder raueres Bett ändert das um höchstens 0,6 m. Wie schnell der Fluss stieg, ist angenommen. Die Rappbodetalsperre und ihre Stauseen wurden später gebaut, um solches Wasser zurückzuhalten. Dies ist also ein Blick in die Geschichte, keine Vorhersage.']
  ]
};
const HELP = {
  h: ['What holds the water back, and what helps', 'Was das Wasser zurückhält und was hilft'],
  p: [
    ['<b>Forest, meadows and fields</b> hold back about 1.5 million m³ of the 45 mm rain in the calculation with normal soil, two thirds of it in the woods. If the ground took in nothing, the streets with more than 10 cm of water would grow from 4 to 23 km.',
     '<b>Wald, Wiesen und Felder</b> halten in der Rechnung mit normalem Boden rund 1,5 Millionen m³ des 45-mm-Regens zurück, zwei Drittel davon der Wald. Nähme der Boden nichts auf, wüchsen die Straßen mit mehr als 10 cm Wasser von 4 auf 23 km.'],
    ['<b>Most streets stay almost dry:</b> with normal soil, 42 of 46 km stay below 10 cm.', '<b>Die meisten Straßen bleiben fast trocken:</b> Bei normalem Boden bleiben 42 von 46 km unter 10 cm.'],
    ['<b>The town</b> plans a heavy rain concept in its <a href="$iksk">climate concept</a>. Opening sealed ground and greening roofs keep more rain where it falls (<a href="$uba">Environment Agency</a>).',
     '<b>Die Stadt</b> plant in ihrem <a href="$iksk">Klimakonzept</a> ein Starkregenkonzept. Entsiegelte Flächen und grüne Dächer halten mehr Regen dort, wo er fällt (<a href="$uba">Umweltbundesamt</a>).'],
    ['<b>At home:</b> a backflow valve, raised light wells and doorsteps, and watertight cellar windows (<a href="$bmu">Environment Ministry</a>).',
     '<b>Zu Hause:</b> Rückstausicherung, erhöhte Lichtschächte und Schwellen, dichte Kellerfenster (<a href="$bmu">Bundesumweltministerium</a>).']
  ]
};
const L = k => T[k][W.lang], esc = s => s.replace(/&/g, '&amp;');
const COL = [[.05, '#a9dcf5'], [.1, '#5fb0ea'], [.3, '#2473cf'], [.5, '#153f9c'], [1, '#5a1590']], BAND = [['5–10 cm', '10–30 cm', '30–50 cm', '50–100 cm', 'over 1 m'], ['5–10 cm', '10–30 cm', '30–50 cm', '50–100 cm', 'über 1 m']];

// ---- place of the patch in the landscape
const Q = CORNERS.map(c => toWorld(...c)), at = (u, v) => [0, 1].map(k => (Q[0][k] * (1 - u) + Q[1][k] * u) * (1 - v) + (Q[2][k] * (1 - u) + Q[3][k] * u) * v);
const bytes = async s => new Response(new Blob([Uint8Array.from(atob(s), c => c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer();
const D = new Int16Array(await bytes(HEIGHTS)), H = new Float32Array(NX * NZ), houses = new Int16Array(await bytes(HOUSES));
{ let row = 0; for (let j = 0; j < NZ; j++) { let v = row += D[j * NX]; H[j * NX] = v / 20; for (let i = 1; i < NX; i++) { v += D[j * NX + i]; H[j * NX + i] = v / 20; } } }
const height = (u, v) => H[Math.round(v * (NZ - 1)) * NX + Math.round(u * (NX - 1))];

const END = TIMES.at(-1);
let made = false, building = null, group = null, water, drops, mat, wmat, open = false, cur = 0, t = 15, playing = false, top = false, box, cut = [], tick = 0, seen = 0, frames = [], used = [], ask = 0, ready = false;
const loader = new THREE.TextureLoader(), here = new URL('.', import.meta.url).href;
const tex = (name, col) => new Promise((ok, no) => loader.load(here + name, x => { x.flipY = false; x.generateMipmaps = !!col; x.minFilter = col ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; x.magFilter = THREE.LinearFilter; if (col) { x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 8; } ok(x); }, undefined, no));
const blank = new THREE.DataTexture(new Uint8Array(4), 1, 1); blank.needsUpdate = true;

const FOG = `uniform vec3 fogCol;uniform float fogDen;varying float dist;vec3 haze(vec3 c){float f=1.-exp(-fogDen*fogDen*dist*dist);return mix(c,fogCol,f);}`;
const DEPTH = `uniform sampler2D ta,tb;uniform vec3 ca,cb;uniform float mixf;float dec(float v){v=max(0.,v*255.-1.)/254.;return 6.*v*v;}float depth(vec2 p){return mix(dec(dot(texture2D(ta,p).rgb,ca)),dec(dot(texture2D(tb,p).rgb,cb)),mixf);}`;

async function build() {
  group = new THREE.Group(); group.name = 'rain'; const P = new Float32Array(NX * NZ * 3), U = new Float32Array(NX * NZ * 2), I = [];
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const p = j * NX + i, u = i / (NX - 1), v = j / (NZ - 1), [x, z] = at(u, v); P.set([x, H[p], z], p * 3); U.set([u, v], p * 2); if (i < NX - 1 && j < NZ - 1) I.push(p, p + NX, p + 1, p + 1, p + NX, p + NX + 1); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(U, 2)); geo.setIndex(I);
  const ground = await tex('ground.webp', true); mat = new THREE.MeshBasicMaterial({ map: ground });
  const surface = new THREE.Mesh(geo, mat); surface.frustumCulled = false; group.add(surface);
  // edge of the patch, down to below the coarser landscape around it
  const e = [], ei = [], edge = [...Array(NX).keys()].map(i => i).concat([...Array(NZ).keys()].map(j => j * NX + NX - 1), [...Array(NX).keys()].reverse().map(i => (NZ - 1) * NX + i), [...Array(NZ).keys()].reverse().map(j => j * NX));
  edge.forEach((p, k) => { e.push(P[p * 3], P[p * 3 + 1], P[p * 3 + 2], P[p * 3], P[p * 3 + 1] - 25, P[p * 3 + 2]); if (k) ei.push(2 * k - 2, 2 * k - 1, 2 * k, 2 * k, 2 * k - 1, 2 * k + 1); });
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(e, 3)); sg.setIndex(ei); group.add(new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ color: 0x8b9468, side: THREE.DoubleSide })));
  // houses: mapped outlines, flat tops; heights are mostly assumed
  const hp = [], hc = [], hi = [], wall = new THREE.Color(0xd9cfbd), roof = [0xa86450, 0x9b5a48, 0xb0705a, 0x8f5a4c].map(c => new THREE.Color(c)), flat = new THREE.Color(0xb4aea6), c = new THREE.Color();
  for (let k = 0, q = 0; k < houses.length; q++) { const n = houses[k], y = houses[k + 1] / 10, top = y + houses[k + 2] / 10, R = []; k += 3; for (let i = 0; i < n; i++, k += 2) R.push(new THREE.Vector2(houses[k] / 4, houses[k + 1] / 4)); const area = THREE.ShapeUtils.area(R); if (area < 0) R.reverse(); const w = R.map(r => at(r.x / SX, r.y / SZ));
    w.forEach((a, i) => { const b = w[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, s = .74 + .26 * ((b[1] - a[1]) * .55 - (b[0] - a[0]) * .75) / l, m = hp.length / 3; hp.push(a[0], y - 3, a[1], b[0], y - 3, b[1], b[0], top, b[1], a[0], top, a[1]); c.copy(wall).multiplyScalar(s); for (let r = 0; r < 4; r++) hc.push(c.r, c.g, c.b); hi.push(m, m + 2, m + 1, m, m + 3, m + 2); });
    const m = hp.length / 3, rc = Math.abs(area) > 500 ? flat : roof[q % 4]; for (const a of w) { hp.push(a[0], top, a[1]); hc.push(rc.r, rc.g, rc.b); } for (const f of THREE.ShapeUtils.triangulateShape(R, [])) hi.push(m + f[0], m + f[1], m + f[2]); }
  const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.Float32BufferAttribute(hp, 3)); hg.setAttribute('color', new THREE.Float32BufferAttribute(hc, 3)); hg.setIndex(hi); const town = new THREE.Mesh(hg, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })); town.name = 'houses'; group.add(town);
  // water: the same grid, raised by the calculated depth
  const hex = COL.map(x => new THREE.Color(x[1]));
  wmat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2,
    uniforms: { ta: { value: blank }, tb: { value: blank }, ca: { value: new THREE.Vector3(1, 0, 0) }, cb: { value: new THREE.Vector3(1, 0, 0) }, mixf: { value: 0 }, flow: { value: blank }, clock: { value: 0 }, dim: { value: 1 }, C: { value: hex }, span: { value: new THREE.Vector2(SX, SZ) }, fogCol: { value: new THREE.Color() }, fogDen: { value: 0 } },
    vertexShader: DEPTH + 'varying vec2 q;varying float dist;void main(){q=uv;vec4 m=modelViewMatrix*vec4(position+vec3(0.,depth(uv)+.12,0.),1.);dist=-m.z;gl_Position=projectionMatrix*m;}',
    fragmentShader: DEPTH + FOG + `uniform sampler2D flow;uniform float clock,dim;uniform vec3 C[5];uniform vec2 span;varying vec2 q;
float h2(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
void main(){float d=depth(q);if(d<.03)discard;vec3 c=C[0];c=mix(c,C[1],smoothstep(.09,.11,d));c=mix(c,C[2],smoothstep(.28,.32,d));c=mix(c,C[3],smoothstep(.48,.52,d));c=mix(c,C[4],smoothstep(.95,1.05,d));
vec2 v=texture2D(flow,q).rg*2.-1.;float s=length(v);vec2 p=q*span/7.;float a=fract(clock*.5),b=fract(a+.5);float n=mix(n2(p-v*a*3.),n2(p-v*b*3.+17.),abs(2.*a-1.));
c*=dim;c+=smoothstep(.62,.9,n)*min(1.,s*2.2)*.33*dim;gl_FragColor=vec4(haze(c),smoothstep(.03,.06,d)*.88);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
  water = new THREE.Mesh(geo, wmat); water.frustumCulled = false; water.renderOrder = 3; group.add(water);
  // falling rain around the viewer, only while it rains in the calculation
  const n = 1400, dp = new Float32Array(n * 6), de = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const a = [Math.random(), Math.random(), Math.random()]; dp.set([...a, ...a], i * 6); de[i * 2 + 1] = 1; } const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(dp, 3)); dg.setAttribute('end', new THREE.BufferAttribute(de, 1));
  drops = new THREE.LineSegments(dg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, uniforms: { clock: { value: 0 }, o: { value: 0 }, asp: { value: 1 }, col: { value: new THREE.Color(0x51708c) } }, vertexShader: 'attribute float end;uniform float clock,asp;varying float a;void main(){float k=.5+position.z;float y=1.1-2.3*fract(position.y+clock*1.7*k);gl_Position=vec4(position.x*2.3-1.15+(y-end*.05*k)*.06/asp,y-end*.05*k,0.,1.);a=(1.-end)*k;}', fragmentShader: 'uniform vec3 col;uniform float o;varying float a;void main(){gl_FragColor=vec4(col,a*o);\n#include <colorspace_fragment>\n}' })); drops.frustumCulled = false; drops.renderOrder = 9; group.add(drops);
  // the landscape is cut open where the patch lies
  const mid = at(.5, .5); cut = [[0, 1], [1, 3], [3, 2], [2, 0]].map(([a, b]) => { const n = new THREE.Vector3(Q[b][1] - Q[a][1], 0, Q[a][0] - Q[b][0]).normalize(), p = new THREE.Vector3(Q[a][0], 0, Q[a][1]); if (n.x * (mid[0] - p.x) + n.z * (mid[1] - p.z) > 0) n.negate(); return new THREE.Plane().setFromNormalAndCoplanarPoint(n, p); });
  group.visible = false; scene.add(group); made = true;
}
const hole = on => [land.g, wide.g, ...land.solid.filter(o => o.isGroup)].forEach(g => g.traverse(m => { if (!m.isMesh && !m.isLine) return; for (const q of [m.material].flat()) if (!q.isShaderMaterial) { q.clippingPlanes = on ? cut : null; q.clipIntersection = on; } }));

// ---- water frames. Only a few stay on the graphics card at a time, to suit phones
async function fetchCase() {
  const me = ++ask, name = CASES[cur].file, count = Math.ceil(TIMES.length / 3); ready = false; if (made) water.visible = false; state();
  try { const [flow, peak, ...f] = await Promise.all([tex(name + 'flow.webp'), tex(name + 'max.webp'), ...Array.from({ length: count }, (_, i) => tex(name + i + '.webp'))]); const all = [flow, peak, ...f]; if (me !== ask || !open) { all.forEach(x => x.dispose()); return; }
    frames.forEach(x => x.dispose()); frames = all; used = []; wmat.uniforms.flow.value = flow; ready = true; water.visible = true; set(t); state();
  } catch (e) { console.error(e); if (me === ask) { playing = false; state(true); } }
}
const chan = k => [frames[2 + Math.floor(k / 3)], k % 3];
function set(m) {
  t = Math.max(0, Math.min(END, m)); if (ready) { const u = wmat.uniforms, k = Math.max(0, TIMES.findIndex(m => m >= t) - 1), pick = (n, c, [x, i]) => { u[n].value = x; u[c].value.set(+(i === 0), +(i === 1), +(i === 2)); }; if (top) { pick('ta', 'ca', [frames[1], 0]); pick('tb', 'cb', [frames[1], 0]); u.mixf.value = 0; } else { pick('ta', 'ca', chan(k)); pick('tb', 'cb', chan(k + 1)); u.mixf.value = (t - TIMES[k]) / (TIMES[k + 1] - TIMES[k]); }
    for (const x of [u.ta.value, u.tb.value]) { used = [x, ...used.filter(y => y !== x)]; } while (used.length > 4) used.pop().dispose(); }
  W.dirty = true;
}
const river = () => { const f = CASES[cur].flow, k = Math.min(END, t) / STEP, i = Math.min(f.length - 2, Math.floor(k)); return f[i] + (f[i + 1] - f[i]) * (k - i); }; // of the flood, m³ a second
const rate = () => t < RAIN_END && !CASES[cur].flow ? CASES[cur].rain[Math.min(CASES[cur].rain.length - 1, Math.floor(t / STEP))] : 0, num = v => W.lang ? v.toFixed(1).replace('.', ',') : v.toFixed(1);
function clockText() { const s = $('rnow'); if (!s) return; const r = rate(); s.innerHTML = top ? L('peak') : `<b>${L('at')(Math.round(t))}</b><br>${CASES[cur].flow ? L('flow')(Math.round(river() / 5) * 5) : r ? L('rain')(num(r)) : L('dry')}`; $('rt').value = t; $('rt').setAttribute('aria-valuetext', L('at')(Math.round(t))); }
function state(fail) { const b = $('rplay'); if (!b) return; b.textContent = playing ? L('pause') : L('play'); b.disabled = !ready; $('rmax').setAttribute('aria-pressed', top); $('rt').disabled = !ready; if (ready) clockText(); else $('rnow').textContent = fail ? L('fail') : L('load'); }
const VIEWS = [[.54, .424, [-.25, .75, .85], 2900], [.5, .575, [.1, .62, .9], 1250], [.54, .216, [-.1, .62, .9], 1500], [.155, .895, [-.75, .8, .3], 700]];
function look(i, ms = 1500) { const [u, v, d, r] = VIEWS[i], [x, z] = at(u, v), a = at(u, v + .1), n = Math.hypot(a[0] - x, a[1] - z), s = [(a[0] - x) / n, (a[1] - z) / n]; goto(x, height(u, v), z, [s[0] * d[2] - s[1] * d[0], d[1], s[1] * d[2] + s[0] * d[0]], r, ms); }

function draw() {
  if (!box) { box = document.createElement('section'); box.id = 'rainbox'; box.tabIndex = -1; $('stage').append(box); folding(['rainbox'], size); const css = document.createElement('style'); css.textContent = CSS; document.head.append(css);
    box.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.c) { const was = CASES[cur].flow; cur = +b.dataset.c; draw(); fetchCase(); if (CASES[cur].flow && !was) look(3); } else if (b.dataset.v) look(+b.dataset.v); else if (b.id === 'rplay') { playing = !playing; if (playing) { top = false; if (t >= END) t = 0; } set(t); state(); } else if (b.id === 'rmax') { top = !top; playing = false; set(t); state(); } };
    box.oninput = e => { if (e.target.id === 'rt') { playing = false; top = false; set(+e.target.value); state(); } }; }
  const helpOpen = box.querySelector('.rhelp')?.open, l = W.lang, c = CASES[cur], bars = c.flow || c.rain, big = Math.max(...bars, c.flow ? 0 : 18.7);
  box.innerHTML = `<h2>${L('h')}</h2><p class="rwarn">${L('warn')}</p><div class="rcase" role="group" aria-label="${L('case')}">${CASES.map((q, i) => `<button data-c="${i}" aria-pressed="${i === cur}"><b>${q.n[l]}</b><small>${q.sub[l]}</small></button>`).join('')}</div>
<div class="rtime"><div class="rbars" aria-hidden="true">${Array.from({ length: END / STEP }, (_, i) => `<i style="height:${Math.round((bars[i] || 0) / big * 100)}%"></i>`).join('')}</div><input id="rt" type="range" min="0" max="${END}" step="1" aria-label="${L('time')}"></div>
<div class="rrow"><button id="rplay"></button><button id="rmax" class="ralt"></button><p id="rnow"></p></div>
<div class="rkey" role="img" aria-label="${L('depth')}: ${BAND[l].join(', ')}">${COL.map((x, i) => `<span><i style="background:${x[1]}"></i>${BAND[l][i]}</span>`).join('')}</div>
<p class="rtext">${c.t[l]}</p><div class="rrow rlook"><span>${L('look')}</span>${L('views').map((n, i) => `<button class="ralt" data-v="${i}">${n}</button>`).join('')}</div><details class="rhelp"${helpOpen ? ' open' : ''}><summary>${HELP.h[l]}</summary>${HELP.p.map(p => `<p>${p[l].replace(/\$(\w+)"/g, (_, k) => `${SRC[k][1]}" target="_blank" rel="noopener"`)}</p>`).join('')}</details>`;
  $('rmax').textContent = L('max'); state(); size();
}
const CSS = `.rain :is(#home,#pins,#panel,#labels,#eras,#key,#cert,#lab,#harz,#tWorks,#tTour,#tProd,#tPhoto){display:none!important}:root:not(.rain) #rainbox{display:none}
#rainbox{position:absolute;left:16px;top:16px;width:340px;max-height:calc(100% - 32px);overflow:auto;background:var(--card);color:var(--ink);border-radius:12px;padding:16px 18px;font-size:15px;line-height:1.4}
#rainbox h2{font:600 30px/1.05 "Barlow Condensed",Barlow,sans-serif;margin:0 0 6px}#rainbox p{margin:0 0 10px}#rainbox .rwarn{font-size:14px;font-weight:600;border-left:4px solid var(--brand);padding-left:10px}
.rcase{display:grid;gap:4px;margin-bottom:12px}.rcase button{display:flex;flex-direction:column;align-items:flex-start;justify-content:center;gap:1px;padding:6px 12px;text-align:left}.rcase small{font-size:13px;font-weight:400}
#rainbox :is(.rcase button,.ralt){background:var(--card);color:var(--ink);text-shadow:none;box-shadow:inset 0 0 0 1px var(--line)}#rainbox .ralt{font-weight:600;font-size:16px}#rainbox .ralt[aria-pressed=true]{background:var(--brand);color:var(--on-brand);font-weight:700;text-shadow:var(--edge);box-shadow:none}#rainbox .rcase button[aria-pressed=true]{box-shadow:inset 0 0 0 3px var(--brand)}.rcase b{font-weight:600;font-size:16px}
.rbars{display:flex;align-items:flex-end;height:34px;gap:1px;margin:0 8px}.rbars i{all:unset;flex:1;background:#3d86d8;border-radius:1px 1px 0 0}#rt{width:100%;height:32px;margin:0;accent-color:var(--brand);cursor:pointer}#rainbox #rnow{flex:1 1 100%;min-height:42px;margin:0}
.rhelp{border-top:1px solid var(--line);margin-top:12px;padding-top:4px}.rhelp summary{cursor:pointer;font-weight:600;min-height:40px;display:flex;align-items:center;text-decoration:underline;text-decoration-color:var(--mark);text-decoration-thickness:2px;text-underline-offset:3px}.rhelp a{color:inherit;text-decoration-color:var(--mark)}
.rrow{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:12px}#rplay{min-width:112px}.rkey{display:flex;flex-wrap:wrap;gap:4px 12px;margin-bottom:12px;font-size:13px}.rkey span{display:flex;gap:5px;align-items:center}.rkey i{width:14px;height:14px;border-radius:3px;border:1px solid #0005}.rlook{margin:0}.rlook span{font-size:14px;color:var(--soft)}.rlook button{padding:0 10px}
/* Phones: the same conditions as in phone.css. Folded, the warning, the time and the depths stay */
@media (max-width:760px),(max-height:500px) and (orientation:landscape){
#rainbox{padding:10px 14px}#rainbox h2{font-size:23px;margin-bottom:4px}#rainbox p{margin-bottom:8px}#rainbox .rwarn{font-size:13px;line-height:1.3}.rbars{height:22px}#rainbox #rnow{flex:1 1 120px;font-size:14px;line-height:1.3;min-height:36px}.rrow{margin-bottom:8px}#rainbox .rrow button{min-height:40px;padding:0 10px;font-size:16px}#rplay{min-width:0}.rkey{gap:2px 8px;font-size:12px;margin-bottom:8px}.rkey span{gap:3px}.rkey i{width:11px;height:11px}.rcase{margin-bottom:8px}
#rainbox .folder{display:grid;place-items:center;float:right;width:44px;height:40px;min-height:0;margin:-8px -12px -14px 4px;padding:0;background:none;color:var(--ink);text-shadow:none}.fold #rainbox>:is(h2,.rcase,.rtext,.rlook,.rhelp){display:none}.fold #rainbox .rkey{margin:0}}
@media (max-width:760px) and (orientation:portrait),(max-width:760px) and (min-height:501px){#rainbox{left:8px;right:8px;top:auto;bottom:8px;width:auto;max-height:50%}.rcase{grid-template-columns:1fr 1fr}.rcase button{padding:4px 8px;min-height:44px}#rainbox .rcase b{font-size:14px;line-height:1.2}.rcase small{display:none}}
@media (max-height:500px) and (orientation:landscape){#rainbox{left:8px;top:8px;width:min(310px,42%);max-height:calc(100% - 16px)}}`;

export default {
  live: true,
  show(h, ms) {
    open = true; if (h === 'flood-1925') { if (!CASES[cur].flow) t = 60; cur = CASES.findIndex(c => c.flow); } const spot = CASES[cur].flow ? 3 : 0; root.classList.add('rain'); outside(); land.year(2026, true, true); const first = !made; draw();
    (building ||= build()).then(() => { if (!open) return; group.visible = true; hole(true); this.theme(W.night); look(spot, first ? 0 : ms); fetchCase(); W.dirty = true; }).catch(e => { console.error(e); state(true); });
    const [x, z] = at(.5, .5); light(x, z, 2000); look(spot, ms);
  },
  hide() { open = false; playing = false; ask++; root.classList.remove('rain'); if (made) { group.visible = false; hole(false); } frames.forEach(x => x.dispose()); frames = []; used = []; ready = false; },
  text: draw,
  theme(night) { if (!made) return; const d = night ? .42 : 1; mat.color.setScalar(d); mat.toneMapped = false; group.children.forEach(m => { if (m.material !== mat && m.material.isMeshBasicMaterial) { m.material.toneMapped = false; m.material.color.set(m.name ? 0xffffff : 0x8b9468).multiplyScalar(d); } }); wmat.toneMapped = false; wmat.uniforms.dim.value = night ? .72 : 1; wmat.uniforms.fogCol.value.copy(W.fog.color); wmat.uniforms.fogDen.value = W.fog.density; drops.material.uniforms.col.value.set(night ? 0xb9cde6 : 0x51708c); },
  frame(clock, dt) {
    follow(0); if (!made) return; if (++seen % 90 === 0) hole(true); // also what has been loaded meanwhile
    wmat.uniforms.clock.value = drops.material.uniforms.clock.value = clock; drops.material.uniforms.asp.value = cam.aspect;
    if (playing && ready) { set(t + dt * 4); if (t >= END) { playing = false; state(); } if (++tick % 4 === 0) clockText(); }
    drops.material.uniforms.o.value = top || !ready ? 0 : Math.min(.75, rate() ? .18 + rate() * .035 : 0);
  },
  size(w, h) { if (!box) return; const p = box.getBoundingClientRect(), s = $('stage').getBoundingClientRect(); if (side()) cam.setViewOffset(w, h, folded() ? 0 : -(p.right - s.left) / 2, 0, w, h); else cam.setViewOffset(w, h, 0, (s.bottom - p.top) / 2, w, h); },
  about: () => { const l = W.lang; return `<h2>${ABOUT.h[l]}</h2>${ABOUT.p.map(p => `<p>${p[l]}</p>`).join('')}<ul>${['bkg', 'mapterhorn', 'osm', 'kostra', 'cover', 'saw22', 'vs22', 'iksk', 'uba', 'bmu', 'jungfern', 'bodetal'].map(k => `<li><a href="${SRC[k][1]}" target="_blank" rel="noopener">${esc(SRC[k][0])}</a></li>`).join('')}</ul>`; },
  test: { set, get ready() { return ready; }, max(v) { top = v; set(t); state(); }, pick(i) { cur = i; draw(); return fetchCase(); }, look } // for the browser check
};
if (still) setInterval(() => { if (open && playing && ready) { set(t + STEP); if (t >= END) playing = false; state(); } }, 900); // reduced motion: step from picture to picture

