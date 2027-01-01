// The Teufelsmauer near Weddersleben: rocks measured by laser scan, as fine meshes in the holes of their own square of ground.
// The ground (wall-data.js) is one more level of terrain.js. The rocks (wall-detail.js, 1.6 MB) load when someone comes near.
// Baked by tools/teufelsmauer/bake.py. Outline and heights of the rocks are measured from above; ledges, joints and overhangs in their
// faces are made up, and the grain and colours of the stone follow photos by eye.
import * as THREE from './vendor/three.js';
import { prepare } from './ready.js';
import { WALL, FAR } from './wall-data.js';
import { painted } from './ground.js';
import { forest } from './trees.js';
import { small } from './phone.js';

export { WALL };
export const NEAR = 2600; // metres from the middle of the wall at which the rocks load
const HALF = (WALL.n - 1) * WALL.s / 2;
const bytes = async s => { const b = Uint8Array.from(atob(s), c => c.charCodeAt(0)); return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer(); };
const holes = new Uint8Array(await bytes(WALL.hole));
WALL.gap = (i, j) => { const k = j * WALL.m + i; return holes[k >> 3] >> (7 - (k & 7)) & 1; }; // cells the rock meshes fill

const box = { x0: WALL.cx - HALF, x1: WALL.cx + HALF, z0: WALL.cz - HALF, z1: WALL.cz + HALF };
export const RIVER = { x0: box.x0, x1: 3200, z0: 80, z1: box.z1 }; // this corner of the square is left to the measured bed of the Bode (bed.js)
export const HOLES = [{ ...box, z1: RIVER.z0 }, { ...box, x0: RIVER.x1, z0: RIVER.z0 }]; // what the square takes from the other levels
export const inWall = (x, z) => HOLES.some(b => x > b.x0 && x < b.x1 && z > b.z0 && z <= b.z1);

// Bends the rim onto the land around it, over the last eight cells
export function fit(l, outside) {
  const n = l.n; l.own ||= l.H.slice();
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const e = Math.max(0, Math.min(i, j, n - 1 - i, n - 1 - j, Math.max(l.x0 + i * l.s - RIVER.x1, RIVER.z0 - l.z0 - j * l.s) / l.s)) / 8, p = j * n + i; if (e < 1) l.H[p] = l.own[p] * e + outside(l.x0 + i * l.s, l.z0 + j * l.s) * (1 - e); }
}

const N = 256; let grain = null;
const hash = (i, j, s) => { let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(s, 1274126177); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
// Seamless picture of the stone, seen from the side: r brightness, g and b slope, a height
function draw() {
  const soft = (c, r, s) => (x, y) => { const u = x * c / N, v = y * r / N, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, A = a * a * (3 - 2 * a), B = b * b * (3 - 2 * b), h = (p, q) => hash((p + c) % c, (q + r) % r, s); return (h(i, j) * (1 - A) + h(i + 1, j) * A) * (1 - B) + (h(i, j + 1) * (1 - A) + h(i + 1, j + 1) * A) * B; };
  const beds = soft(3, 22, 1), thin = soft(5, 60, 2), lump = soft(9, 9, 3), grit = soft(70, 70, 4), pock = soft(30, 26, 5), bend = soft(3, 3, 6), crack = soft(9, 3, 7), wide = soft(4, 4, 8), H = new Float32Array(N * N), D = new Uint8Array(N * N * 4), B = new Float32Array(N * N);
  for (let y = 0, k = 0; y < N; y++) for (let x = 0; x < N; x++, k++) { const Y = (y + bend(x, y) * 26) % N, c = 1 - Math.min(1, Math.abs(crack(x, y) - .5) * 26), hole = Math.max(0, pock(x, y) - .72) * 2.4; H[k] = .34 * beds(x, Y) + .16 * thin(x, Y) + .3 * lump(x, y) + .1 * grit(x, y) - .13 * c - hole * .5; B[k] = .5 + (H[k] - .4) * .75 + (grit(x, y) - .5) * .2 + (wide(x, y) - .5) * .25; }
  for (let y = 0, k = 0; y < N; y++) for (let x = 0; x < N; x++, k++) { const p = k * 4, dx = H[y * N + (x + 1) % N] - H[y * N + (x + N - 1) % N], dy = H[(y + 1) % N * N + x] - H[(y + N - 1) % N * N + x]; D[p] = Math.max(0, Math.min(255, B[k] * 255)); D[p + 1] = Math.max(0, Math.min(255, 127.5 + dx * 420)); D[p + 2] = Math.max(0, Math.min(255, 127.5 + dy * 420)); D[p + 3] = Math.max(0, Math.min(255, (H[k] + .3) * 230)); }
  const t = new THREE.DataTexture(D, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = small() ? 2 : 8; t.needsUpdate = true; return t;
}
const swap = (s, from, to) => { if (!s.includes(from)) throw new Error('wall.js: shader part missing: ' + from); return s.replace(from, to); };
// Stone: pale grey where rain and sun reach it, nearly black in the shelter of the ledges, ochre near the foot
const STONE = `
  float sky=vLook.x,up=vLook.y*12.;vec3 bend=vec3(0.);
  { vec3 n=normalize(vUp),P=vLand;vec2 al=vec2(P.x*.60+P.z*.80,P.y);al=vec2(al.x-.42*al.y,al.y+.42*al.x);vec2 ac=vec2(P.z*.60-P.x*.80,P.y+.2*P.x),fl=P.xz;
    float w=abs(dot(n.xz,vec2(-.80,.60))),t=smoothstep(.55,.8,n.y);w=smoothstep(.45,.75,w);
    vec4 a=mix(texture2D(uGrain,ac/7.),texture2D(uGrain,al/7.),w);a=mix(a,texture2D(uGrain,fl/6.),t);
    vec4 b=mix(texture2D(uGrain,ac/2.1+.3),texture2D(uGrain,al/2.1+.3),w);b=mix(b,texture2D(uGrain,fl/2.1+.3),t);
    vec4 far=mix(texture2D(uGrain,ac.yx/43.),texture2D(uGrain,al.yx/43.),w);
    float close=1.-smoothstep(60.,260.,length(vViewPosition));vec2 g=(a.gb-.498)*1.5+(b.gb-.498)*1.*close;
    vec3 side=mix(vec3(-.80,0.,.60),vec3(.60,0.,.80),w);bend=-mix(side*g.x+vec3(0.,g.y,0.),vec3(g.x,0.,g.y),t);
    float rough=a.r*.62+b.r*.38,spot=far.r*.7+a.a*.3;
    vec3 pale=mix(vec3(.27,.248,.215),vec3(.43,.395,.34),spot),dark=mix(vec3(.052,.048,.045),vec3(.115,.102,.088),rough),ochre=mix(vec3(.30,.155,.055),vec3(.44,.27,.12),rough);
    float light=smoothstep(.34,.86,sky+(spot-.5)*1.1+(rough-.5)*.4+n.y*.2);
    vec3 c=mix(dark,pale,light);float rust=(1.-smoothstep(.5,5.5,up+(spot-.5)*7.))*smoothstep(.12,.5,sky)*(1.-t*.55);c=mix(c,ochre,rust*.62);
    c=mix(c,vec3(.17,.18,.085),smoothstep(.62,.8,b.a*.5+spot*.6)*t*.35);
    diffuseColor.rgb=c*(.42+1.16*rough);diffuseColor.rgb*=mix(.36,1.,smoothstep(.0,.55,sky)); }`;
const rocky = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 });
rocky.onBeforeCompile = s => {
  s.uniforms.uGrain = { value: grain ||= draw() };
  s.vertexShader = swap(swap(s.vertexShader, '#include <common>', '#include <common>\nattribute vec2 look;varying vec2 vLook;varying vec3 vLand,vUp;'), '#include <begin_vertex>', '#include <begin_vertex>\nvLand=position;vUp=normal;vLook=look;');
  s.fragmentShader = swap(swap(swap(s.fragmentShader, '#include <common>', '#include <common>\nuniform sampler2D uGrain;varying vec2 vLook;varying vec3 vLand,vUp;'), '#include <map_fragment>', STONE), '#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(normal+(viewMatrix*vec4(bend,0.)).xyz);');
};
// Steep ground here is sandy earth, where the paint of the land would show granite
function earth(m) {
  const paint = m.onBeforeCompile; m.onBeforeCompile = s => { paint(s); s.fragmentShader = swap(s.fragmentShader, '#include <normal_fragment_begin>', '{vec3 n=normalize(vUp);float s=smoothstep(.72,1.05,length(n.xz)/max(n.y,.05));diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.17,.165,.07),vec3(.3,.215,.115),.35+.5*s),s*.92);bend*=1.-.75*s;}\n#include <normal_fragment_begin>'); };
  m.customProgramCacheKey = () => 'wall earth'; return m;
}
// Ground beside the rocks: the paint of the land, with paths, bare sand and heath from the aerial image
function soil(map, look, p) {
  const m = earth(painted(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, map }), false)), paint = m.onBeforeCompile;
  m.onBeforeCompile = s => { paint(s); s.uniforms.uLook = { value: look }; s.uniforms.uBox = { value: new THREE.Vector4(p.x, p.z, p.w, p.d) };
    s.fragmentShader = swap(swap(s.fragmentShader, '#include <common>', '#include <common>\nuniform sampler2D uLook;uniform vec4 uBox;'), '#include <normal_fragment_begin>', 'vec3 seen=texture2D(uLook,(vLand.xz-uBox.xy)/uBox.zw).rgb;diffuseColor.rgb*=mix(1.,seen.g*2.,.6);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.115,.082,.05)*(.5+seen.g),seen.b*.7);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.47,.36,.235)*(.35+seen.g*1.2),smoothstep(.12,.6,seen.r));\n#include <normal_fragment_begin>'); };
  m.customProgramCacheKey = () => 'wall soil'; return m;
}

async function mesh(p, m) {
  const d = new Int16Array(await bytes(p.p)), i = new Int32Array(await bytes(p.i)), b = new Uint8Array(await bytes(p.b)), n = p.n, P = new Float32Array(n * 3), off = [p.x, -40, p.z];
  for (let k = 0; k < 3; k++) for (let j = 0, v = 0; j < n; j++) { v += d[k * n + j]; P[j * 3 + k] = v * .02 + off[k]; }
  for (let j = 1; j < i.length; j++) i[j] += i[j - 1];
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(i), 1)); g.computeVertexNormals();
  if (b.length === n * 2) { const B = new Uint8Array(n * 2); for (let j = 0; j < n; j++) { B[j * 2] = b[j]; B[j * 2 + 1] = b[n + j]; } g.setAttribute('look', new THREE.BufferAttribute(B, 2, true)); }
  else { const U = new Float32Array(n * 2); for (let j = 0; j < n; j++) { U[j * 2] = (P[j * 3] - box.x0) / HALF / 2; U[j * 2 + 1] = (P[j * 3 + 2] - box.z0) / HALF / 2; } g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); }
  const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o;
}
const picture = async s => { const i = new Image(); i.src = 'data:image/jpeg;base64,' + s; await i.decode(); const t = new THREE.Texture(i); t.flipY = false; t.anisotropy = small() ? 2 : 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true; return t; };
const far = await Promise.all(FAR.map(p => mesh(p, rocky)));

// field: the mesh of the ground square, first without holes. Returns a group; step(cam, wait) loads the fine rocks once the camera is near; wait: not yet, more important things are on their way.
export function wall(field, ground, cover) {
  const g = new THREE.Group(), fine = new THREE.Group(), coarse = new THREE.Group(); g.name = 'teufelsmauer'; earth(field.material); g.add(field, coarse); coarse.add(...far); let state = 0;
  async function load() {
    const { ROCKS, SOIL, PLANTS } = await import('./wall-detail.js'); for (const p of ROCKS) fine.add(await mesh(p, rocky)); for (const p of SOIL) { const o = await mesh(p, soil(field.material.map, await picture(p.look), p)); o.castShadow = false; fine.add(o); }
    const a = new Int16Array(await bytes(PLANTS)), list = []; for (let i = 0; i < a.length; i += 4) { const x = box.x0 + a[i] / 5, z = box.z0 + a[i + 1] / 5, h = a[i + 2] / 10, r = hash(a[i], a[i + 1], 9); list.push([x, z, h < 4 ? h * 1.35 : h, r < .5 ? 'oak' : r < .85 ? 'beech' : 'birch', a[i + 3] / 10]); }
    fine.add(forest(list, (x, z) => ground(x, z) - .1, { size: 400 }));
    await prepare(fine); g.add(fine); coarse.visible = false; field.geometry.setIndex(cut); state = 2;
  }
  const n = WALL.n, cut = []; for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) { const p = j * n + i; if (!WALL.gap(i, j) && inWall(box.x0 + (i + .5) * WALL.s, box.z0 + (j + .5) * WALL.s)) cut.push(p, p + n, p + 1, p + 1, p + n, p + n + 1); }
  // Trees further off the rocks stand where woods are mapped; their places, kinds and heights are assumed
  const wood = []; let r = 77; const rn = () => (r = r * 16807 % 2147483647) / 2147483647; for (let x = box.x0 + 6; x < box.x1; x += 17) for (let z = box.z0 + 6; z < box.z1; z += 17) { const X = x + rn() * 11, Z = z + rn() * 11, q = rn(), s = .7 + rn() * .5; if (inWall(X, Z) && cover(X, Z) === 1 && !measured(X, Z)) wood.push([X, Z, 17 * s, q < .55 ? 'oak' : q < .85 ? 'beech' : 'birch', 13 * s]); }
  g.add(forest(wood, ground));
  g.rim = l => { const p = field.geometry.attributes.position; for (let i = 0; i < l.H.length; i++) p.setY(i, l.H[i]); p.needsUpdate = true; };
  g.step = (cam, wait) => { if (!state && !wait && Math.hypot(cam.position.x - WALL.cx - 200, cam.position.y, cam.position.z - WALL.cz - 200) < NEAR) { state = 1; load().then(() => { g.fresh = true; }, () => { state = 0; }); } if (g.fresh) { g.fresh = false; return true; } return false; };
  g.load = load; return g;
}
// The three strips of the 20 cm survey, turned by 30 degrees: single trees are measured there
const STRIPS = [[642100, 642860, 5736680, 5737080], [642980, 643560, 5736260, 5736680], [643580, 644200, 5735930, 5736260]];
function measured(x, z) { const e = x * .8660254 + z * .5, n = x * .5 - z * .8660254, E = 640035.4 + e * 1.00013 + n * -0.03050, M = 5734691.7 + e * 0.02739 + n * 0.99750; return STRIPS.some(s => E > s[0] && E < s[1] && M > s[2] && M < s[3]); }
