// Painted ground for the land: rock, scree, forest floor, grass, fields and, on far mountains, tree crowns seen from above.
// The brush is the land itself: rock where it is steep, scree below the rock, the rest from the land cover that terrain.js writes into
// the alpha of its pictures. All of it happens in the shader with one small texture, so it adds no triangles and no download.
// Where rock lies exactly, and what the ground looks like, is assumed; slope and land cover are data.
import * as THREE from './vendor/three.js';
import { small } from './phone.js';
import { AREA, areaUniforms } from './area-paint.js';

export const MARK = [0, 255, 170, 85, 0, 0, 0]; // land cover code to alpha: forest, grass, fields, everything else
const N = 256, LAYERS = 5; // rock, scree, forest floor, grass, crowns
let sheet = null;

// Seamless noise: every pattern repeats after one tile
const hash = (i, j, s) => { let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(s, 1274126177); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
function soft(cells, s, rows = cells) { // smooth noise with so many cells per tile, across and up
  const o = new Float32Array(N * N), k = cells / N; for (let y = 0; y < N; y++) { const v = y * rows / N, j = Math.floor(v), b = v - j, B = b * b * (3 - 2 * b), j1 = (j + 1) % rows; for (let x = 0; x < N; x++) { const u = x * k, i = Math.floor(u), a = u - i, A = a * a * (3 - 2 * a), i1 = (i + 1) % cells; o[y * N + x] = (hash(i, j, s) * (1 - A) + hash(i1, j, s) * A) * (1 - B) + (hash(i, j1, s) * (1 - A) + hash(i1, j1, s) * A) * B; } } return o;
}
function stones(cells, s, stretch = 1) { // distance to the nearest and second nearest point, and the number of the nearest
  const near = new Float32Array(N * N), rim = new Float32Array(N * N), id = new Float32Array(N * N), rows = Math.round(cells / stretch), w = cells / N, h = rows / N, [A, B, C] = [0, 1, 2].map(k => Float64Array.from({ length: cells * rows }, (_, q) => hash(q % cells, Math.floor(q / cells), s + k)));
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x * w, v = y * h, i = Math.floor(u), j = Math.floor(v); let a = 9, b = 9, n = 0; for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) { const I = (i + p + cells) % cells, J = (j + q + rows) % rows, c = J * cells + I, X = i + p + A[c] - u, Y = j + q + B[c] - v, d = Math.sqrt(X * X + Y * Y); if (d < a) { b = a; a = d; n = C[c]; } else if (d < b) b = d; } const k = y * N + x; near[k] = a; rim[k] = b - a; id[k] = n; }
  return { near, rim, id };
}
function draw() {
  const data = new Uint8Array(N * N * 4 * LAYERS), n4 = soft(4, 1), n9 = soft(9, 2), n21 = soft(21, 3), n50 = soft(50, 4), n110 = soft(110, 5), tall = soft(12, 6, 4), fine = soft(30, 7, 9), level = soft(4, 8, 11), blocks = stones(7, 11, .6), rubble = stones(15, 23), pebbles = stones(34, 29), crowns = stones(14, 31), S = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  // height and brightness of each layer, both 0 to 1
  const L = [
    k => { // granite: long upright joints, a few level ones, rough faces between them
      const line = (v, w) => S(0, w, Math.abs(v - .5)), joint = Math.min(line(tall[k] + (n21[k] - .5) * .12, .045), .35 + .65 * line(fine[k] + (n50[k] - .5) * .2, .06), .3 + .7 * line(level[k] + (n21[k] - .5) * .15, .035)), h = .34 * tall[k] + .2 * n9[k] + .16 * blocks.id[k] + .16 * fine[k] + .14 * n50[k]; return [h * (.5 + .5 * joint), .2 + .5 * h + .2 * joint + .12 * n110[k]]; },
    k => { const a = S(0, .3, rubble.rim[k]), b = S(0, .3, pebbles.rim[k]); return [.62 * a * (.5 + .5 * rubble.id[k]) + .3 * b * pebbles.id[k], .22 + .45 * a * (.5 + .5 * rubble.id[k]) + .3 * b * (.4 + .6 * pebbles.id[k])]; },
    k => { const h = .35 * n9[k] + .35 * n50[k] + .3 * n110[k]; return [h, .3 + .3 * n9[k] + .5 * (n110[k] - .3) * .8 + .2 * n50[k]]; },
    k => { const h = .4 * n9[k] + .2 * n21[k] + .4 * n110[k]; return [h, .3 + .4 * n21[k] * .6 + .32 * n110[k] + .16 * n4[k]]; },
    k => { const r = Math.max(0, 1 - crowns.near[k] * crowns.near[k] * 1.5) * (.6 + .4 * crowns.id[k]); return [r, .14 + .5 * r + .22 * crowns.id[k] + .14 * n50[k]]; }];
  L.forEach((f, l) => { const h = new Float32Array(N * N), b = new Float32Array(N * N); let mean = 0; for (let k = 0; k < N * N; k++) { [h[k], b[k]] = f(k); mean += b[k]; } mean /= N * N; const steep = [4, 3, 3, 2.4, 4][l];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const k = y * N + x, p = (l * N * N + k) * 4, dx = h[y * N + (x + 1) % N] - h[y * N + (x + N - 1) % N], dy = h[((y + 1) % N) * N + x] - h[((y + N - 1) % N) * N + x]; data[p] = Math.min(255, b[k] / mean * 127); data[p + 1] = Math.max(0, Math.min(255, 127.5 + dx * steep * 127)); data[p + 2] = Math.max(0, Math.min(255, 127.5 + dy * steep * 127)); data[p + 3] = h[k] * 255; } });
  const t = new THREE.DataArrayTexture(data, N, N, LAYERS); t.format = THREE.RGBAFormat; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = small() ? 1 : 4; t.needsUpdate = true; return t;
}

const swap = (s, from, to) => { if (!s.includes(from)) throw new Error('ground.js: shader part missing: ' + from); return s.replace(from, to); };
const PAINT = `
  float mark=diffuseColor.a,wood=smoothstep(.72,.97,mark),field=1.-smoothstep(.02,.16,abs(mark-.333)),grass=max(0.,1.-abs(mark-.667)*6.),away=length(vViewPosition);vec3 bend=vec3(0.);
  { vec3 up=normalize(vUp);float tilt=length(up.xz)/max(up.y,.05);vec2 P=vLand.xz,gx=dFdx(P),gy=dFdy(P);
    vec4 wide=textureGrad(uGround,vec3(P/310.,3.),gx/310.,gy/310.);float patchy=wide.a-.5;
    if(uFar>.5){ // no trees stand here: their crowns are painted
      vec4 c=textureGrad(uGround,vec3(P/190.,4.),gx/190.,gy/190.),d=textureGrad(uGround,vec3(P.yx/1370.,2.),gx.yx/1370.,gy.yx/1370.);
      float w=wood;diffuseColor.rgb*=mix(1.,c.r*2.,w*.9)*mix(1.,d.r*2.,.45)*mix(1.,wide.r*2.,.35)*mix(1.,.74,w);bend.xz-=(c.gb-.498)*1.5*w;
    }else if(away<5200.){
      float near=1.-smoothstep(2600.,5200.,away),rock=smoothstep(.84,1.12,tilt+patchy*.6),slide=smoothstep(.8,1.,tilt+patchy*1.5-.12)*(1.-rock)*wood;
      vec2 q=P/11.,qx=gx/11.,qy=gy/11.;
      #ifdef LITE
      vec4 g=textureGrad(uGround,vec3(q,wood>.5?2.:3.),qx,qy),soil=g,turf=g;
      #else
      vec4 soil=textureGrad(uGround,vec3(q,2.),qx,qy),turf=textureGrad(uGround,vec3(q*1.3,3.),qx*1.3,qy*1.3),g=mix(turf,soil,wood);
      #endif
      float blend=mix(wide.r,g.r,.6)*2.;
      vec3 base=diffuseColor.rgb;base=mix(base,base*vec3(1.22,.93,.72),wood*.6*(.6+soil.a*.8));base*=mix(1.,blend,(wood+grass)*.75*near);bend.xz-=(g.gb-.498)*(wood*.9+grass*.5)*near;
      if(field>.01){float r=sin(dot(P,vec2(.454,.891))*1.05);float k=field*(1.-smoothstep(150.,520.,away));base*=1.+k*(.1*r+.12*(turf.r*2.-1.));}
      if(slide>.01){vec4 c=textureGrad(uGround,vec3(P/14.,1.),gx/14.,gy/14.);float w=smoothstep(.0,.35,slide-.35*(1.-c.a))*near*.85;base=mix(base,vec3(.27,.255,.225)*c.r*2.,w);bend=mix(bend,vec3(-(c.g-.498),0.,-(c.b-.498))*2.,w);}
      if(rock>.01){ // steep ground is painted from the side, or the picture would be drawn out long
        vec2 A=vLand.zy,B=vLand.xy;vec2 ax=dFdx(A),ay=dFdy(A),bx=dFdx(B),by=dFdy(B);float f=smoothstep(.35,.65,abs(up.x)/(abs(up.x)+abs(up.z)+.001));
        #ifdef LITE
        f=step(.5,f);vec2 Q=mix(B,A,f);vec4 a=textureGrad(uGround,vec3(Q/31.,0.),mix(bx,ax,f)/31.,mix(by,ay,f)/31.),b=a,c=a,l=a;
        #else
        vec4 a=textureGrad(uGround,vec3(A/31.,0.),ax/31.,ay/31.),b=textureGrad(uGround,vec3(B/31.,0.),bx/31.,by/31.),c=mix(b,a,f),l=mix(textureGrad(uGround,vec3(B/140.,0.),bx/140.,by/140.),textureGrad(uGround,vec3(A/140.,0.),ax/140.,ay/140.),f);
        #endif
        float w=smoothstep(.0,.3,rock-.3*(1.-c.a))*near;vec3 stone=mix(vec3(.2,.19,.17),vec3(.29,.265,.225),wide.a)*mix(c.r*2.,l.r*2.,.5);stone=mix(stone,vec3(.13,.17,.07),smoothstep(.45,.75,c.a)*smoothstep(.5,.8,up.y)*.5);
        base=mix(base,stone,w);bend=mix(bend,vec3(-(b.g-.498)*(1.-f),-(c.b-.498),-(a.g-.498)*f)*1.8,w);}
      diffuseColor.rgb=base;
    }
  }
  diffuseColor.rgb=areaMix(diffuseColor.rgb,vLand.xz);diffuseColor.a=1.;`;
// Gives a land material its paint. far: a coarse square without trees, whose woods are drawn as crowns.
export function painted(m, far) {
  if (small()) m.defines = { ...m.defines, LITE: 1 }; // fewer looks at the texture on phones
  m.onBeforeCompile = s => {
    sheet ||= draw(); s.uniforms.uGround = { value: sheet }; s.uniforms.uFar = { value: far ? 1 : 0 }; areaUniforms(s);
    s.vertexShader = swap(swap(s.vertexShader, '#include <common>', '#include <common>\nvarying vec3 vLand,vUp;'), '#include <begin_vertex>', '#include <begin_vertex>\nvLand=position;vUp=normal;');
    let f = swap(s.fragmentShader, '#include <common>', '#include <common>\nprecision highp sampler2DArray;uniform sampler2DArray uGround;uniform float uFar;varying vec3 vLand,vUp;' + AREA);
    f = swap(f, '#include <map_fragment>', '#include <map_fragment>' + PAINT); s.fragmentShader = swap(f, '#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(normal+(viewMatrix*vec4(bend,0.)).xyz);');
  };
  return m;
}
