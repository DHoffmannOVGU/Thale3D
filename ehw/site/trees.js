// All trees of the model. Near the camera a tree is a real shape with trunk, limbs and leaf clusters.
// Further away it is one flat picture of that same shape, seen from the right height and lit by the same sun. So 100,000 trees stay cheap.
//
// forest([[x, z, height, kind, crown width], …], ground) returns a group. Metres; crown width may be left out; kind is a key of KINDS.
// Single measured trees can be passed in the same way. Shapes and colours are drawn by hand for each kind, not taken from real trees.
import { small as phone } from './phone.js';
import * as THREE from './vendor/three.js';
import { AREA, areaUniforms } from './area-paint.js';

// wide: crown width as a share of the height; leaf, bark: colours; tile: picture in the leaf sheet
export const KINDS = {
  beech: { id: 0, wide: .62, base: .2, leaf: 0x55762f, bark: 0x8b8a80, tile: 0, puffs: 12, egg: 1 },
  oak: { id: 1, wide: .8, base: .24, leaf: 0x647638, bark: 0x5d4c3b, tile: 1, puffs: 11, egg: .8 },
  birch: { id: 2, wide: .42, base: .22, leaf: 0x7c9446, bark: 0xd8d5c8, tile: 2, puffs: 11, egg: .9 },
  spruce: { id: 3, wide: .36, base: .05, leaf: 0x3d5a35, bark: 0x5f4a38, tile: 3 },
  pine: { id: 4, wide: .46, base: .42, leaf: 0x5c7440, bark: 0x8a6750, tile: 2, puffs: 11, egg: .5, puff: .85, thick: .016 },
  larch: { id: 5, wide: .34, base: .1, leaf: 0x6a8440, bark: 0x6b5443, tile: 3 },
  alder: { id: 6, wide: .42, base: .16, leaf: 0x42602c, bark: 0x4b443b, tile: 0, puffs: 12, egg: .9, thick: .014 },
};
const NAMES = Object.keys(KINDS), SHAPES = 3, TILTS = 5, COLS = NAMES.length * SHAPES, HALF = .62; // pictures per kind; camera heights 0 to 90 degrees; half a picture in tree heights
const small = phone(), CELL = small ? 128 : 192, MOST = small ? 80 : 260, REACH = small ? 80 : 130; // near trees: at most so many, up to so far
const rng = s => () => { s = s * 16807 % 2147483647; return s / 2147483647; };

// Leaf sheet, drawn once: three broadleaf clusters, a spruce branch and plain bark. Grey values only, the colour comes from the tree.
const TILE = 256;
function sheet() {
  const c = document.createElement('canvas'), q = c.getContext('2d'), rn = rng(77); c.width = TILE * 3; c.height = TILE * 2;
  const grey = v => `rgb(${v},${v},${v})`;
  [[300, 9.5, .7], [260, 11, .85], [360, 6.5, .75]].forEach(([n, len, round], t) => {
    q.save(); q.translate(TILE * (t + .5), TILE / 2);
    for (let i = 0; i < n; i++) { const a = rn() * 6.283, far = Math.sqrt(rn()), r = far * (92 + 16 * Math.sin(a * 5 + t)), l = len * (.75 + rn() * .5), v = 150 + 95 * (i / n) * (.7 + .3 * rn()) | 0; q.save(); q.translate(Math.cos(a) * r, Math.sin(a) * r); q.rotate(a + (rn() - .5) * 2.4); q.fillStyle = grey(v); q.beginPath(); q.ellipse(0, 0, l, l * round * .62, 0, 0, 6.3); if (t === 1) for (const s of [-1, 1]) q.ellipse(l * .3 * s, 0, l * .34, l * .62, 0, 0, 6.3); q.fill(); q.strokeStyle = grey(v * .8 | 0); q.lineWidth = 1; q.beginPath(); q.moveTo(-l, 0); q.lineTo(l, 0); q.stroke(); q.restore(); }
    q.restore();
  });
  // spruce: half a branch, stem along the lower edge, twigs with needles towards the upper edge
  q.save(); q.translate(0, TILE); q.beginPath(); q.rect(0, 0, TILE, TILE); q.clip(); q.lineCap = 'round';
  for (let i = 0; i < 26; i++) { const x = 6 + i * 9.2, full = (1 - (x / 262) ** 2) * 205 * (.72 + rn() * .28) + 12, lean = .5; for (let k = 0; k < full; k += 3.2) { const t = k / full, px = x + k * lean, py = 250 - k, n = 11 * (1 - t * .55); if (px > 250) break; q.strokeStyle = grey(95 + 135 * t * (.8 + rn() * .2) | 0); q.lineWidth = 3; q.beginPath(); q.moveTo(px - n, py - n * .5); q.lineTo(px, py + 2); q.lineTo(px + n, py - n * .1); q.stroke(); } }
  q.fillStyle = grey(90); q.fillRect(2, 246, 240, 8); q.restore();
  for (let i = 0; i < 2; i++) { q.fillStyle = grey(215); q.fillRect(TILE * (1 + i), TILE, TILE, TILE); for (let k = 0; k < 240; k++) { q.fillStyle = grey(i ? 60 + rn() * 90 | 0 : 150 + rn() * 90 | 0); if (i && k > 46) break; q.fillRect(TILE * (1 + i) + rn() * TILE, TILE + rn() * TILE, i ? 20 + rn() * 50 : 5, i ? 5 : 20 + rn() * 50); } }
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; t.premultiplyAlpha = true; return t;
}

// One tree, one unit high, foot at 0. K: an entry of KINDS, or one of plants-kinds.js (also: puff = size of the leaf masses, cards = leaf clusters on each, card = size of a cluster, thick = trunk).
// Vertex colour = leaf or bark colour, darker inside and low in the crown.
export function shape(K, seed) {
  const rn = rng(seed), P = [], N = [], T = [], C = [], I = [], leaf = new THREE.Color(K.leaf), bark = new THREE.Color(K.bark), V = (...a) => new THREE.Vector3(...a), R = K.wide / 2;
  const put = (p, n, u, v, c, k) => { P.push(p.x, p.y, p.z); N.push(n.x, n.y, n.z); T.push(u / 3, v / 2); C.push(c.r * k, c.g * k, c.b * k); return P.length / 3 - 1; };
  const pole = (a, b, r0, r1, n) => { const d = b.clone().sub(a).normalize(), s = V(d.y, -d.x, .01).normalize(), t = d.clone().cross(s), base = P.length / 3, col = K === KINDS.birch ? 2 : 1; for (let e = 0; e < 2; e++) for (let i = 0; i <= n; i++) { const w = i / n * 6.283, o = s.clone().multiplyScalar(Math.cos(w)).addScaledVector(t, Math.sin(w)); put((e ? b : a).clone().addScaledVector(o, e ? r1 : r0), o, col + .05 + .9 * i / n, .04 + .92 * e, bark, .85); } for (let i = 0; i < n; i++) I.push(base + i, base + i + 1, base + n + 1 + i, base + i + 1, base + n + 2 + i, base + n + 1 + i); };
  if (K.tile === 3) {
    pole(V(0, -.03, 0), V(0, .97, 0), .014, .002, 5); const rows = 15;
    for (let j = 0; j < rows; j++) {
      const t = j / (rows - 1), y = K.base + .03 + (1 - K.base - .07) * t ** .92, len = R * (1.06 - t) ** .85 * (.9 + rn() * .2) + .012, n = t > .85 ? 4 : t > .5 ? 5 : 7, turn = rn() * 6.283, drop = (.42 - .75 * t) * len + .012;
      for (let i = 0; i < n; i++) {
        const a = turn + (i + rn() * .4) / n * 6.283, l = len * (.82 + rn() * .3), o = V(Math.cos(a), 0, Math.sin(a)), s = V(-o.z, 0, o.x), foot = V(0, y + (rn() - .5) * .02, 0), tip = foot.clone().addScaledVector(o, l); tip.y -= drop; const w = l * (n < 6 ? .62 : .5);
        for (const e of [-1, 1]) { const q = [foot, tip, tip.clone().addScaledVector(s, w * e), foot.clone().addScaledVector(s, w * e)]; q[2].y -= w * .55; q[3].y -= w * .55; const up = o.clone().multiplyScalar(.75).addScaledVector(s, e * .45).add(V(0, .55, 0)).normalize(), uv = [[.02, .02], [.98, .02], [.98, .98], [.02, .98]], k = [.45, 1, 1, .55], id = q.map((p, m) => put(p, up, uv[m][0], uv[m][1], leaf, k[m] * (.8 + .3 * t))); I.push(id[0], id[1], id[2], id[0], id[2], id[3]); }
      }
    }
    { const y = .86; for (let i = 0; i < 3; i++) { const a = i * 1.047, s = V(Math.cos(a), 0, Math.sin(a)).multiplyScalar(.022); const id = [[-1, 0], [1, 0], [1, 1], [-1, 1]].map(([u, v]) => put(V(s.x * u * (1 - v * .8), y + v * .14, s.z * u * (1 - v * .8)), V(0, 1, 0), .3 + u * .15, .1 + v * .3, leaf, 1)); I.push(id[0], id[1], id[2], id[0], id[2], id[3]); } }
  } else {
    const mid = K.base + (1 - K.base) * .52, H = (1 - K.base) / 2, bend = V((rn() - .5) * .05, 0, (rn() - .5) * .05), fork = V(bend.x, K.base + H * .55, bend.z), thick = K.thick || (K === KINDS.oak ? .024 : K === KINDS.birch ? .011 : .017);
    pole(V(0, -.03, 0), fork, thick * 1.25, thick * .75, 7); pole(fork, V(bend.x * 1.6, mid + H * .55, bend.z), thick * .75, thick * .2, 5);
    // leaf masses on a golden spiral over the crown, then clusters on the outside of each
    const puffs = []; for (let i = 0; i < K.puffs; i++) { const v = 1 - 2 * (i + .5) / K.puffs, a = i * 2.4 + rn() * .7, f = Math.sqrt(1 - v * v), low = v < 0 ? 1 - v * v * .35 * K.egg : 1, r = R * (.4 + rn() * .16) * (K.puff || 1), k = .62 + rn() * .16; puffs.push([V(bend.x + Math.cos(a) * f * R * k * low, mid + v * (H - r * .72) + (rn() - .5) * .04, bend.z + Math.sin(a) * f * R * k * low), r]); }
    puffs.push([V(bend.x, mid + H * .1, bend.z), R * .62]);
    puffs.forEach(([c, r], i) => {
      if (i < (K.limbs || 9) && c.y < mid + H * .5) pole(V(fork.x * .8, Math.min(fork.y, c.y - .06), fork.z * .8), c, thick * .42, thick * .12, 3);
      const n = K.cards || 9; for (let j = 0; j < n; j++) {
        const v = 1 - 2 * (j + .5) / n, a = j * 2.4 + rn(), f = Math.sqrt(1 - v * v), d = V(Math.cos(a) * f, v, Math.sin(a) * f), p = c.clone().addScaledVector(d, r * .62), face = d.clone().add(V(rn() - .5, rn() - .5, rn() - .5).multiplyScalar(1.3)).normalize(), s = V(face.z, 0, -face.x).normalize(), t = face.clone().cross(s), z = r * (.72 + rn() * .25) * (K.card || 1), w = rn() * 6.283;
        const id = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => {
          const q = p.clone().addScaledVector(s, (x * Math.cos(w) - y * Math.sin(w)) * z).addScaledVector(t, (x * Math.sin(w) + y * Math.cos(w)) * z), out = V((q.x - bend.x) / R, (q.y - mid) / H, (q.z - bend.z) / R), far = Math.min(1, out.length()), up = (q.y - K.base) / (1 - K.base), nr = out.normalize().multiplyScalar(.75).addScaledVector(q.clone().sub(c).normalize(), .7).normalize();
          return put(q, nr, K.tile + .5 + x * .49, 1.5 + y * .49, leaf, (.42 + .58 * far ** 2.2) * (.7 + .34 * Math.max(0, Math.min(1, up))) * (.92 + .16 * (i % 3) / 2));
        }); I.push(id[0], id[1], id[2], id[0], id[2], id[3]);
      }
    });
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); return g;
}

// The pictures hold colour times coverage, so that edges stay clean when they are blurred; the shaders divide by the coverage. Edges are sharpened to one pixel and smoothed by the multisampling.
const COVER = 'diffuseColor.a=(diffuseColor.a-.42)/max(fwidth(diffuseColor.a),.0001)+.5;if(diffuseColor.a<.02)discard;diffuseColor.a=min(1.,diffuseColor.a);';
const THROUGH = 'gl_FragColor=vec4(outgoingLight+diffuseColor.rgb*directionalLights[0].color*vec3(.09,.1,.045),diffuseColor.a);'; // sunlight that shines through the leaves
const swap = (s, from, to) => { if (!s.includes(from)) throw new Error('trees.js: shader part missing: ' + from); return s.replace(from, to); };
const leaves = sheet(), eye = { value: new THREE.Vector4(0, 0, 0, 0) }, looks = { value: null }, bumps = { value: null }; // eye: where the near trees were chosen, and how far they reach

// Coverage smooths the edges, but the canvas itself must stay opaque, or the page behind it shines through.
const edges = { alphaToCoverage: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
// near trees
export { leaves };
export const leafy = map => { const m = new THREE.MeshLambertMaterial({ map, vertexColors: true, side: THREE.DoubleSide, ...edges }); m.onBeforeCompile = s => {
  s.fragmentShader = swap(s.fragmentShader, '#include <map_fragment>', 'vec4 leaf=texture2D(map,vMapUv);diffuseColor.rgb*=leaf.rgb/max(leaf.a,.05);diffuseColor.a=leaf.a;');
  s.fragmentShader = swap(s.fragmentShader, '#include <alphatest_fragment>', COVER);
  s.fragmentShader = swap(s.fragmentShader, '#include <normal_fragment_begin>', 'float faceDirection=1.;vec3 normal=normalize(normalize(vNormal)+(viewMatrix*vec4(0.,.45,0.,0.)).xyz);vec3 nonPerturbedNormal=normal;');
  s.fragmentShader = swap(s.fragmentShader, '#include <opaque_fragment>', THROUGH);
}; return m; };
const nearMat = leafy(leaves);

// far trees: aP = foot and height, aK = width factor, column, mirrored; aC = tint
const TURN = near => `
  vec4 mvPosition=modelViewMatrix*vec4(aP.x,aP.y+aP.w*.5,aP.z,1.);
  vec3 D=${near ? 'isOrthographic?vec3(0.,0.,-1.):normalize(mvPosition.xyz)' : 'vec3(0.,0.,-1.)'},up=normalize((modelViewMatrix*vec4(0.,1.,0.,0.)).xyz);
  vR=normalize(cross(D,up)+vec3(.0001,0.,0.));vU=cross(vR,D);vD=D;
  float se=clamp(-dot(D,up),0.,1.),hh=aP.w*sqrt(1.-se*se+aK.x*aK.x*se*se),ww=aP.w*aK.x;
  vTilt=asin(se)/1.5708*${(TILTS - 1).toFixed(1)};vCell=vec2(position.x*aK.z,position.y)*.5+.5;vCol=aK.y;
  ${near ? 'float gone=step(distance(vec3(aP.x,aP.y+aP.w*.5,aP.z),uEye.xyz),uEye.w);' : 'float gone=0.;'}
  mvPosition.xyz+=(vR*position.x*ww+vU*position.y*hh)*${(HALF).toFixed(2)}*(1.-gone);
  ${near ? 'mvPosition.xyz-=D*min(aP.w*.25,-mvPosition.z*.2);' : ''}
  gl_Position=projectionMatrix*mvPosition;if(gone>.5)gl_Position=vec4(2.,2.,2.,1.);`;
const HEAD = 'attribute vec4 aP;attribute vec3 aK;attribute vec3 aC;uniform vec4 uEye;varying vec3 vR,vU,vD,vTint;varying vec2 vCell;varying float vTilt,vCol;\n';
const READ = `varying vec3 vR,vU,vD,vTint;varying vec2 vCell;varying float vTilt,vCol;uniform sampler2D uLook,uBump;
  vec4 pick(sampler2D t){float a=min(floor(vTilt),${(TILTS - 2).toFixed(1)});vec2 u=vec2((vCol+vCell.x)/${COLS}.,(a+vCell.y)/${TILTS}.),d=vec2(0.,1./${TILTS}.);return mix(texture2D(t,u),texture2D(t,u+d),clamp(vTilt-a,0.,1.));}
  float level(){vec2 p=vec2(vCell.x,vCell.y)*${CELL}.;return max(0.,.5*log2(max(dot(dFdx(p),dFdx(p)),dot(dFdy(p),dFdy(p)))));}\n`;
const tie = s => { s.uniforms.uEye = eye; s.uniforms.uLook = looks; s.uniforms.uBump = bumps; };
const farMat = new THREE.MeshLambertMaterial({ ...edges, shadowSide: THREE.DoubleSide });
farMat.onBeforeCompile = s => {
  tie(s); areaUniforms(s); s.vertexShader = swap('varying vec2 vFoot;\n' + HEAD + s.vertexShader, '#include <project_vertex>', TURN(true) + 'vTint=aC;vFoot=aP.xz;');
  let f = 'varying vec2 vFoot;\n' + AREA + READ + s.fragmentShader;
  f = swap(f, '#include <map_fragment>', 'vec4 look=pick(uLook);look.rgb/=max(look.a,.05);diffuseColor.rgb=areaMix(look.rgb*look.rgb*vTint,vFoot);diffuseColor.a=look.a*(1.+level()*.22);');
  f = swap(f, '#include <alphatest_fragment>', COVER);
  f = swap(f, '#include <normal_fragment_begin>', `float faceDirection=1.;vec4 bump=texture2D(uBump,vec2((vCol+vCell.x)/${COLS}.,(floor(vTilt+.5)+vCell.y)/${TILTS}.));vec3 bn=bump.xyz/max(bump.a,.05)*2.-1.;vec3 normal=normalize(normalize(vR*bn.x+vU*bn.y-vD*bn.z)+(viewMatrix*vec4(0.,.45,0.,0.)).xyz);vec3 nonPerturbedNormal=normal;`);
  s.fragmentShader = swap(f, '#include <opaque_fragment>', THROUGH);
};
const shadeMat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
shadeMat.onBeforeCompile = s => { tie(s); s.vertexShader = swap(HEAD + s.vertexShader, '#include <project_vertex>', TURN(false)); s.fragmentShader = swap(READ + s.fragmentShader, '#include <map_fragment>', 'if(pick(uLook).a<.4)discard;'); };

// Takes the pictures for the far trees: colour (as square root) and surface direction, each kind from TILTS camera heights
const shapes = []; let near = null;
export function plant(ren) {
  if (!shapes.length) NAMES.forEach((k, i) => { for (let j = 0; j < SHAPES; j++) shapes.push(shape(KINDS[k], 1000 + i * 97 + j * 13)); });
  const target = () => new THREE.WebGLRenderTarget(COLS * CELL, TILTS * CELL, { samples: 4, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 2 });
  const mat = out => new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { map: { value: leaves } }, vertexShader: 'attribute vec3 color;varying vec3 c,n;varying vec2 t;void main(){c=color;n=normalMatrix*normal;t=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform sampler2D map;varying vec3 c,n;varying vec2 t;void main(){vec4 l=texture2D(map,t);if(l.a<.42)discard;l.rgb/=l.a;gl_FragColor=vec4(${out},1.);}` });
  const scene = new THREE.Scene(), one = new THREE.Mesh(shapes[0]), cam = new THREE.OrthographicCamera(-HALF, HALF, HALF, -HALF, .1, 10), old = ren.getRenderTarget(), auto = ren.autoClear, col = new THREE.Color(), a = ren.getClearAlpha(); ren.getClearColor(col); scene.add(one); ren.autoClear = false; ren.setClearColor(0, 0);
  [[looks, 'sqrt(c*l.rgb)'], [bumps, 'normalize(n)*.5+.5']].forEach(([slot, out]) => {
    const rt = target(); one.material = mat(out); ren.setRenderTarget(rt); ren.clear();
    shapes.forEach((g, i) => { one.geometry = g; for (let j = 0; j < TILTS; j++) { const e = Math.min(1.5706, j / (TILTS - 1) * Math.PI / 2); cam.position.set(0, .5 + 4 * Math.sin(e), 4 * Math.cos(e)); cam.lookAt(0, .5, 0); rt.viewport.set(i * CELL, j * CELL, CELL, CELL); rt.scissor.copy(rt.viewport); rt.scissorTest = true; ren.setRenderTarget(rt); ren.render(scene, cam); } });
    rt.viewport.set(0, 0, rt.width, rt.height); rt.scissorTest = false; slot.value?.dispose(); slot.value = rt.texture; one.material.dispose();
  });
  ren.setRenderTarget(old); ren.autoClear = auto; ren.setClearColor(col, a); near && (near.key = '');
}

const quad = new THREE.PlaneGeometry(2, 2), blocks = [], dark = new THREE.Color();
// Opens clearings in all woods, now and in what is planted later: spots = [[x, z, radius], …]. An empty list closes them again. A forest made with own: true keeps its trees
let holes = [];
const thin = o => { if (o.userData.own) return; const a = o.geometry.attributes.aP, h = o.userData.tall ||= Float32Array.from({ length: a.count }, (_, i) => a.getW(i)); let changed = false; for (let i = 0; i < a.count; i++) { const x = a.getX(i), z = a.getZ(i), w = holes.some(q => (q[0] - x) ** 2 + (q[1] - z) ** 2 < q[2] * q[2]) ? 0 : h[i]; if (a.getW(i) !== w) { a.setW(i, w); changed = true; } } if (changed) a.needsUpdate = true; };
export function glade(spots) { holes = spots; blocks.forEach(thin); if (near) near.key = ''; }
// Takes a forest away again and frees its memory
export function fell(g) { g.removeFromParent(); g.traverse(o => { const i = blocks.indexOf(o); if (i < 0) return; blocks.splice(i, 1); const q = o.geometry; for (const n of ['position', 'normal', 'uv']) q.deleteAttribute(n); q.setIndex(null); q.dispose(); }); } // the shared card stays
export function forest(list, ground, { size = 800, shadow = true, seed = 7, own = false } = {}) {
  const g = new THREE.Group(), rn = rng(seed), cells = new Map(); for (const t of list) { const k = Math.floor(t[0] / size) + ',' + Math.floor(t[1] / size); cells.get(k)?.push(t) ?? cells.set(k, [t]); }
  for (const l of cells.values()) {
    const p = new Float32Array(l.length * 4), k = new Float32Array(l.length * 3), c = new Float32Array(l.length * 3), box = new THREE.Box3(), v = new THREE.Vector3(); let top = 0;
    l.forEach(([x, z, h, kind, w], i) => {
      const K = KINDS[kind], y = ground ? ground(x, z) : 0, t = rn(), warm = rn(); p.set([x, y - .02 * h, z, h], i * 4); k.set([(w ? w / h : K.wide * (.85 + rn() * .3)) / K.wide, K.id * SHAPES + Math.floor(rn() * SHAPES), rn() < .5 ? -1 : 1], i * 3);
      dark.setRGB(.76 + t * .3 + warm * .12, .78 + t * .28, .78 + t * .28 - warm * .1); c.set([dark.r, dark.g, dark.b], i * 3); box.expandByPoint(v.set(x, y + h / 2, z)); top = Math.max(top, h);
    });
    const q = new THREE.InstancedBufferGeometry(); q.index = quad.index; for (const n of ['position', 'normal', 'uv']) q.setAttribute(n, quad.attributes[n]); q.setAttribute('aP', new THREE.InstancedBufferAttribute(p, 4)); q.setAttribute('aK', new THREE.InstancedBufferAttribute(k, 3)); q.setAttribute('aC', new THREE.InstancedBufferAttribute(c, 3)); q.instanceCount = l.length; q.boundingSphere = box.getBoundingSphere(new THREE.Sphere()); q.boundingSphere.radius += top;
    const o = new THREE.Mesh(q, farMat); o.customDepthMaterial = shadeMat; o.castShadow = shadow; o.raycast = () => {}; o.userData.keep = true; o.userData.own = own; blocks.push(o); if (holes.length) thin(o); g.add(o);
  }
  return g;
}

// Before each picture: gives the trees around the camera their real shape. Works out a new choice only after the camera has moved.
export const stir = () => { if (near) near.key = ''; }; // after trees were moved
const seen = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
export const stand = new THREE.Group(); stand.name = 'near trees';
export function around(cam) {
  const p = cam.position; near ||= { key: '', at: new THREE.Vector3(1e9, 0, 0), sets: shapes.map(g => { const o = new THREE.InstancedMesh(g, nearMat, MOST); o.setColorAt(0, dark); o.count = 0; o.frustumCulled = false; o.raycast = () => {}; stand.add(o); return o; }) };
  const close = blocks.filter(b => { const s = b.geometry.boundingSphere; return s.center.distanceTo(p) < s.radius + REACH && seen(b); }), key = close.map(b => b.id).join();
  if (key === near.key && near.at.distanceTo(p) < 3) return; near.key = key; near.at.copy(p);
  const got = []; for (const b of close) { const a = b.geometry.attributes.aP.array; for (let i = 0; i < a.length; i += 4) { const d = Math.hypot(a[i] - p.x, a[i + 1] + a[i + 3] * .5 - p.y, a[i + 2] - p.z); if (d < REACH) got.push([d, b, i / 4]); } }
  got.sort((a, b) => a[0] - b[0]); const reach = got.length > MOST ? got[MOST][0] - .001 : REACH; got.length = Math.min(got.length, MOST); eye.value.set(p.x, p.y, p.z, got.length ? reach : 0);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), at = new THREE.Vector3(), s = new THREE.Vector3(); near.sets.forEach(o => { o.count = 0; });
  for (const [, b, i] of got) { const { aP, aK, aC } = b.geometry.attributes, o = near.sets[aK.getY(i)], h = aP.getW(i), w = h * aK.getX(i), x = aP.getX(i), z = aP.getZ(i); m.compose(at.set(x, aP.getY(i), z), q.setFromAxisAngle(up, (x * 7.3 + z * 3.1) % 6.283), s.set(w, h, w)); o.setMatrixAt(o.count, m); o.setColorAt(o.count++, dark.setRGB(aC.getX(i), aC.getY(i), aC.getZ(i))); }
  near.sets.forEach(o => { o.visible = o.count > 0; o.instanceMatrix.needsUpdate = o.instanceColor.needsUpdate = true; });
}
