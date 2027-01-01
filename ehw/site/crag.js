// The Roßtrappe: the crag above the Bode with its cliffs, the slab with the hoofprint, the railings of the lookout and the cross below it.
// The ground every 2 m (crag-data.js) is one more level of terrain.js. The rock itself (crag-detail.js, 1.8 MB) loads when the camera
// comes near and then takes the place of that level. Baked by tools/rosstrappe/bake.py: outline and heights are measured from above,
// joints and overhangs in the faces are made up after photos. Size of the print from a hiking guide, shape after photos.
import * as THREE from './vendor/three.js';
import { prepare } from './ready.js';
import { FINE, RAILS, HOOF, SLOPE, WATER, TURN, CROSS } from './crag-data.js';
import { cliff, coarse, ground, bytes } from './terrain.js';
import { granite } from './rock.js';
import { forest } from './trees.js';
import { paint } from './sights-kit.js';
import { small } from './phone.js';

export { HOOF, SLOPE };
export const FENCED = 1900; // a postcard of 1907 shows railings; when the first ones came is not known
const [X0, X1, Z0, Z1] = FINE, MID = new THREE.Vector3((X0 + X1) / 2, 170, (Z0 + Z1) / 2), NEAR = small() ? 1100 : 1700; // metres at which the rock loads
const BENCHES = [[-1159.5, 621.9, 2.4], [-1128.1, 605, 2.7]];

const swap = (s, from, to) => { if (!s.includes(from)) throw new Error('crag.js: shader part missing: ' + from); return s.replace(from, to); };
// look: open sky, bare rock, light or dark stone (from the aerial image without leaves), trodden; dent: inside of the print
const STONE = `
  vec3 bend=vec3(0.);
  { vec3 n=normalize(vUp),P=vLand,q=pow(abs(n),vec3(4.));q/=q.x+q.y+q.z;float sky=vLook.x,bare=vLook.y,tone=vLook.z,trod=vLook.w,far=length(vViewPosition);
    vec2 A=vec2(P.z*.9+P.y*.18,P.y*.42),B=vec2(P.x*.96+P.y*.2,P.y*.42),C=P.xz; // the grain is drawn out down the face, along the slabs
    vec4 a=texture2D(uRock,A/9.)*q.x+texture2D(uRock,C/9.)*q.y+texture2D(uRock,B/9.)*q.z,b=texture2D(uRock,A/2.3+.4)*q.x+texture2D(uRock,C/1.7+.4)*q.y+texture2D(uRock,B/2.3+.4)*q.z;
    vec4 w=texture2D(uRock,(abs(n.x)>abs(n.z)?P.zy:P.xy)/53.),f=texture2D(uRock,mat2(.8,.6,-.6,.8)*C/.47),s=texture2D(uRock,mat2(.28,.96,-.96,.28)*C/.19+f.ab*.3);
    float close=1.-smoothstep(120.,420.,far),grit=(f.r-.5)*(1.-smoothstep(5.,26.,far)),smoothed=1.-.75*trod;
    vec3 g=vec3(0.,a.b-.5,a.g-.5)*q.x+vec3(a.g-.5,0.,a.b-.5)*q.y+vec3(a.g-.5,a.b-.5,0.)*q.z,h=vec3(0.,b.b-.5,b.g-.5)*q.x+vec3(b.g-.5,0.,b.b-.5)*q.y+vec3(b.g-.5,b.b-.5,0.)*q.z;
    bend=-(g*1.1*close+h*.8*close)*smoothed;
    float rough=a.r*.6+b.r*.4,patchy=w.a*.6+a.a*.4;
    vec3 pale=mix(vec3(.19,.185,.172),vec3(.285,.272,.245),patchy),dark=mix(vec3(.05,.049,.047),vec3(.105,.1,.093),patchy);
    vec3 c=mix(dark,pale,clamp(smoothstep(.22,.78,tone+(patchy-.5)*.7)*.75+.25*n.y+.12,0.,1.));
    c=mix(c,vec3(.25,.165,.1),smoothstep(.6,.85,b.a*.4+w.r*.75)*.45*(1.-trod)); // rust along the joints
    c=mix(c,vec3(.17,.18,.09),smoothstep(.5,.78,a.a*.5+w.a*.5+n.y*.15)*.4*(1.-trod)); // lichen
    c=mix(c,mix(vec3(.16,.155,.14),vec3(.235,.22,.19),patchy),trod*.9);c*=.42+rough*1.15+grit*.7;c*=1.+((f.b-.5)*1.3+(s.r-.5)*1.1)*(1.-smoothstep(3.,12.,far));c*=1.-trod*(.38*smoothstep(.45,.75,a.a*.55+b.r*.5)+.12);
    if(uLight>1.){vec3 e=normalize(cross(dFdx(vLand),dFdy(vLand)));if(dot(e,n)<0.)e=-e;c*=uLight*(1.+.85*dot(mix(n,e,.6),vec3(-.72,.3,.35)));} // seen by the soft light of the western sky, so that ledges stand out in the shadow
    vec3 soil=mix(vec3(.075,.09,.03),vec3(.15,.13,.062),b.r)*(.6+.8*a.r);if(uLight>1.)soil=mix(soil,vec3(.1,.135,.045)*(.55+.9*b.r),.55);
    float cover=smoothstep(.62,.34,bare+(a.a-.5)*.5)*smoothstep(.36,.62,n.y+(b.r-.5)*.25)*(1.-trod);c=mix(c,soil,cover);
    c=mix(c,mix(vec3(.24,.15,.09),vec3(.33,.22,.14),b.r)*(.8+grit*.5),vDent*.8);
    diffuseColor.rgb=c*mix(.3,1.,smoothstep(0.,.75,sky)); }`;
// light above 1: for faces that look north and lie in shadow; drawn brighter, with some light from the west
export function stone(light = 1) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 });
  m.onBeforeCompile = s => {
    s.uniforms.uRock = { value: granite() }; s.uniforms.uLight = { value: light };
    s.vertexShader = swap(swap(s.vertexShader, '#include <common>', '#include <common>\nattribute vec4 look;attribute float dent;varying vec4 vLook;varying float vDent;varying vec3 vLand,vUp;'), '#include <begin_vertex>', '#include <begin_vertex>\nvLand=position;vUp=normal;vLook=look;vDent=dent;');
    s.fragmentShader = swap(swap(swap(s.fragmentShader, '#include <common>', '#include <common>\nuniform sampler2D uRock;uniform float uLight;varying vec4 vLook;varying float vDent;varying vec3 vLand,vUp;'), '#include <map_fragment>', STONE),
      // broken edges: the true face of each triangle counts for half, except on the trodden slab
      '#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n{vec3 cut=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));if(dot(cut,normal)<0.)cut=-cut;normal=normalize(mix(normal,cut,.55*(1.-vLook.w))+(viewMatrix*vec4(bend,0.)).xyz);}');
  };
  m.customProgramCacheKey = () => 'crag'; return m;
}

// The rim runs into the level of terrain.js over 6 m; the banks of the Bode are left out
function rim(P, n, I) {
  for (let j = 0; j < n; j++) { const x = P[j * 3], z = P[j * 3 + 2]; if (x < X0 || x > X1 || z < Z0 || z > Z1) continue; let e = Math.min(x - X0, X1 - x, z - Z0, Z1 - z); for (const b of cliff.bank) e = Math.min(e, Math.max(0, Math.abs(b[0] - x) - 4, Math.abs(b[1] - z) - 4)); if (e < 6) { const w = e / 6; P[j * 3 + 1] = P[j * 3 + 1] * w + coarse(cliff, x, z) * (1 - w); } }
  const idx = []; for (let i = 0; i < I.length; i += 3) { const [a, c, e] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3]; if (!cliff.out((P[a] + P[c] + P[e]) / 3, (P[a + 2] + P[c + 2] + P[e + 2]) / 3)) idx.push(I[i], I[i + 1], I[i + 2]); } return idx;
}
// fit(P, n, I, extra) may move the points P and returns the triangles to keep; extra(j): the fifth value of point j, which goes to the shader as dent if there is no fit or if fit.dent is set
export async function mesh(d, m, fit) {
  const n = d.n, q = new Int16Array(await bytes(d.p)), I = new Int32Array(await bytes(d.i)), b = new Uint8Array(await bytes(d.b)), P = new Float32Array(n * 3), deep = b.length / n;
  for (let k = 0; k < 3; k++) for (let j = 0, v = 0; j < n; j++) { v += q[k * n + j]; P[j * 3 + k] = v * d.u + d.o[k]; }
  for (let i = 1; i < I.length; i++) I[i] += I[i - 1];
  const idx = fit ? fit(P, n, I, j => b[4 * n + j]) : I;
  const g = new THREE.BufferGeometry(), L = new Uint8Array(n * 4), D = new Uint8Array(n); for (let j = 0; j < n; j++) { for (let k = 0; k < 4; k++) L[j * 4 + k] = b[k * n + j]; if (deep > 4 && (!fit || fit.dent)) D[j] = b[4 * n + j]; }
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('look', new THREE.BufferAttribute(L, 4, true)); g.setAttribute('dent', new THREE.BufferAttribute(D, 1, true)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(idx), 1)); g.computeVertexNormals();
  const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o;
}

function lookout() { // railings, benches and the cross; colours, height and the number of rails after photos
  const K = paint(), pipe = 0x8b9194;
  for (const R of RAILS) for (let i = 0; i < R.length; i += 3) { const [x, y, z] = R.slice(i, i + 3); K.cyl(pipe, .028, 1.45, x, y - .35, z, .028, 6); if (i + 3 < R.length) for (const h of [.4, .75, 1.1]) K.bar(pipe, [x, y + h, z], [R[i + 3], R[i + 4] + h, R[i + 5]], h > 1 ? .05 : .035); }
  return K.done();
}
function extras() {
  const K = paint(), wood = 0x7b5b3e; for (const [x, z, t] of BENCHES) { K.at(x, ground(x, z), z, t * 180 / Math.PI); for (const s of [-.65, .65]) K.box(0x55565a, .08, .6, .4, s, -.18, 0); for (const s of [-.13, .05, .23]) K.box(wood, 1.7, .05, .14, 0, .42, s); for (const y of [.62, .82]) K.box(wood, 1.7, .13, .05, 0, y, -.25); K.at(); }
  const [x, y, z] = CROSS; K.bar(0x3b3834, [x, y - .8, z], [x, y + 2.4, z], .11); K.bar(0x3b3834, [x - .5, y + 1.75, z - .4], [x + .5, y + 1.75, z + .4], .1); return K.done();
}
// The slab before the leap of the legend: the same rock without the print
function whole(plate) {
  const g = plate.geometry.clone(), p = g.attributes.position, d = g.attributes.dent; for (let i = 0; i < p.count; i++) { const x = p.getX(i) - HOOF[0], z = p.getZ(i) - HOOF[2]; if (x * x + z * z < .3) p.setY(i, HOOF[1] + SLOPE[0] * x + SLOPE[1] * z); d.setX(i, 0); }
  g.computeVertexNormals(); const o = new THREE.Mesh(g, plate.material); o.receiveShadow = true; return o;
}
// Rain water stands in the print, and visitors throw coins into it
function pool() {
  const g = new THREE.Group(), wet = new THREE.Mesh(new THREE.CircleGeometry(.3, 40).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x3a3226, roughness: .06, transparent: true, opacity: .42, depthWrite: false })); wet.position.set(HOOF[0], WATER + .012, HOOF[2]); wet.scale.set(.8, 1, .62); wet.rotation.y = -TURN;
  const coins = new THREE.InstancedMesh(new THREE.CylinderGeometry(.0115, .0115, .002, 14), new THREE.MeshStandardMaterial({ roughness: .35, metalness: .5 }), 26), M = new THREE.Matrix4(), c = new THREE.Color(); let s = 5; const rn = () => (s = s * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 26; i++) { const r = .15 * Math.sqrt(rn()), a = rn() * 6.283; coins.setMatrixAt(i, M.makeTranslation(HOOF[0] + Math.cos(a) * r, WATER + .008 + SLOPE[0] * Math.cos(a) * r + SLOPE[1] * Math.sin(a) * r, HOOF[2] + Math.sin(a) * r)); coins.setColorAt(i, c.setHex([0xc9a24a, 0xb06f43, 0xc8c6bd][i % 3])); }
  g.add(wet, coins); return g;
}

// Takes the triangles away from a mesh of the land where fine rock lies
export function without(field, here) {
  const g = field.geometry, I = g.index.array, p = g.attributes.position.array, keep = []; for (let i = 0; i < I.length; i += 3) { let x = 0, z = 0; for (let k = 0; k < 3; k++) { x += p[I[i + k] * 3] / 3; z += p[I[i + k] * 3 + 2] / 3; } if (!here(x, z)) keep.push(I[i], I[i + 1], I[i + 2]); } g.setIndex(keep);
}

// land: from landscape(). print(on, film) shows the slab with or without the hoofprint, in a film without water and coins. step(cam) loads the rock once the camera is near and returns true when it has appeared.
export function crag(land) {
  const g = new THREE.Group(), fine = new THREE.Group(), field = land.levels.find(o => o.l === cliff).mesh; g.name = 'crag'; g.add(fine); let state = 0, fresh = false, now = 2026, open = true, struck = true, told = false, rails, more, water, print, lid;
  const show = () => { if (!rails) return; rails.visible = open && now >= FENCED; more.visible = open && now >= 2000; water.visible = more.visible && !told; print.visible = struck; lid.visible = !struck; };
  async function load() {
    const { ROCK, PLATE, SHRUBS } = await import('./crag-detail.js'), m = stone(), [rock, plate] = await Promise.all([mesh(ROCK, m, rim), mesh(PLATE, m)]), a = new Int16Array(await bytes(SHRUBS)), list = [];
    for (let i = 0; i < a.length; i += 4) { const h = a[i + 2] / 10; list.push([cliff.x0 + a[i] / 5, cliff.z0 + a[i + 1] / 5, h * 1.2, ['oak', 'birch', 'oak'][i / 4 % 3], a[i + 3] / 10]); } // kinds assumed
    rails = lookout(); more = extras(); water = pool(); print = plate; lid = whole(plate); const all = new THREE.Group().add(rock, plate, lid, rails, more, water, forest(list, (x, z) => ground(x, z) - .15, { size: 400 })); show(); await prepare(all); fine.add(...all.children);
    without(field, (x, z) => x > X0 && x < X1 && z > Z0 && z < Z1);
    state = 2; fresh = true;
  }
  const start = () => ready ||= load().catch(e => { ready = null; console.error(e); }); let ready = null;
  return { g, load: start, get ready() { return state === 2; }, year(y, o) { now = y; open = o; show(); }, print(on, film = false) { struck = on; told = film; show(); },
    step(cam) { if (!ready && cam.position.distanceTo(MID) < NEAR) start(); if (fresh) { fresh = false; return true; } return false; } };
}
