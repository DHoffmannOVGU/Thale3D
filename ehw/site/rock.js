// Granite for materials: joints, grain and some moss from one small picture that repeats, projected from three sides, so that steep walls
// are not stretched. rocky(material, strength) adds it to a standard material; it also works for instanced meshes.
import * as THREE from './vendor/three.js';

let picture = null; // red: brightness, green and blue: slope of the surface, alpha: moss
export function granite() {
  if (picture) return picture; let s = 91; const n = 256, rn = () => (s = s * 16807 % 2147483647) / 2147483647, h = new Float32Array(n * n), P = Array.from({ length: 15 }, () => [rn() * n, rn() * n, rn()]), waves = Array.from({ length: 40 }, (_, i) => { const a = Math.round((rn() - .5) * (4 + i * 1.3)), b = Math.round((rn() - .5) * (4 + i * 1.3)); return [a, b, rn() * 6.283, 1 / (1.5 + Math.hypot(a, b))]; }), sum = new Float32Array(n * n), turn = k => waves.map(w => Array.from({ length: n }, (_, i) => { const t = w[k] * i / n * 6.2832 + (k ? 0 : w[2]); return [Math.sin(t), Math.cos(t)]; })), X = turn(0), Y = turn(1); // sines of the sum from those of its two parts
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    let v = 0; for (let w = 0; w < waves.length; w++) { const p = X[w][i], q = Y[w][j]; v += (p[0] * q[1] + p[1] * q[0]) * waves[w][3]; }
    let d1 = 1e9, d2 = 1e9, c = 0; const wx = i + v * 3, wy = j - v * 2.5; for (const p of P) { let x = Math.abs(wx - p[0]) % n, y = Math.abs(wy - p[1]) % n; x = Math.min(x, n - x); y = Math.min(y, n - y) * 1.6; const d = Math.max(x, y) + .35 * Math.min(x, y); if (d < d1) { d2 = d1; d1 = d; c = p[2]; } else if (d < d2) d2 = d; }
    const crack = Math.min(1, (d2 - d1) / 3.5); sum[j * n + i] = v; h[j * n + i] = crack * .45 + c * 1.3 + Math.abs(v) * .8 + .5 + rn() * .2;
  }
  const d = new Uint8Array(n * n * 4), at = (i, j) => h[(j + n) % n * n + (i + n) % n]; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const p = j * n + i, c = v => Math.max(0, Math.min(255, v)); d.set([c(40 + h[p] * 70), c(128 + (at(i + 1, j) - at(i - 1, j)) * 75), c(128 + (at(i, j + 1) - at(i, j - 1)) * 75), c(128 + sum[p] * 90)], p * 4); }
  picture = new THREE.DataTexture(d, n, n); picture.wrapS = picture.wrapT = THREE.RepeatWrapping; picture.magFilter = THREE.LinearFilter; picture.minFilter = THREE.LinearMipmapLinearFilter; picture.generateMipmaps = true; picture.anisotropy = 4; picture.needsUpdate = true; return picture;
}
export function rocky(m, moss = .5) {
  m.onBeforeCompile = s => {
    s.uniforms.granite = { value: granite() }; s.uniforms.mossy = { value: moss };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt, vUpN;').replace('#include <project_vertex>', 'vec4 rp = vec4(transformed, 1.); vec3 rn = objectNormal;\n#ifdef USE_INSTANCING\nrp = instanceMatrix * rp; rn = mat3(instanceMatrix) * rn;\n#endif\nvAt = (modelMatrix * rp).xyz; vUpN = normalize(mat3(modelMatrix) * rn);\n#include <project_vertex>');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D granite; uniform float mossy; varying vec3 vAt, vUpN;')
      .replace('#include <color_fragment>', `#include <color_fragment>
      vec3 up = normalize(vUpN), w3 = pow(abs(up), vec3(4.)); w3 /= w3.x + w3.y + w3.z;
      vec4 tx = texture2D(granite, vAt.zy / 7.5), ty = texture2D(granite, vAt.xz / 7.5), tz = texture2D(granite, vAt.xy / 7.5), t2 = texture2D(granite, (abs(up.x) > abs(up.z) ? vAt.zy : vAt.xy) / 1.9), t4 = texture2D(granite, vAt.xz / 41.);
      vec4 rock = tx * w3.x + ty * w3.y + tz * w3.z; vec3 push = vec3(0., tx.b - .5, tx.g - .5) * w3.x + vec3(ty.g - .5, 0., ty.b - .5) * w3.y + vec3(tz.g - .5, tz.b - .5, 0.) * w3.z;
      diffuseColor.rgb *= (.42 + .95 * rock.r) * (.72 + .5 * t2.r); float green = mossy * smoothstep(.42, .7, rock.a * .6 + t4.a * .4 + up.y * .22 - .08); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.085, .115, .03) * (.6 + .8 * t2.r), green * .8);`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(normal - (viewMatrix * vec4(push * 1.9, 0.)).xyz);');
  };
  m.customProgramCacheKey = () => 'granite'; return m;
}
