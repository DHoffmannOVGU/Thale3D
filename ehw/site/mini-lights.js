// A light above every little scene, so that people see from far away where something is happening, by day and at night. It hangs like a lantern
// over the place, swells and fades slowly, and grows smaller when the camera is close, where the scene speaks for itself. A tap on it goes there.
import * as THREE from './vendor/three.js';
import { ground } from './terrain.js';

const HUES = [0xffc83d, 0xff8a3d, 0xff6f9f, 0x5fd0e6, 0xb7e04a, 0xc79bff], V = new THREE.Vector3();
export function lights(places) {
  const all = places.filter(p => !p.secret), n = all.length, g = new THREE.BufferGeometry(), at = new Float32Array(n * 3), hue = new Float32Array(n * 3), c = new THREE.Color(), tops = all.map(p => (p.high || 0) + p.up);
  all.forEach((p, i) => { c.set(HUES[i % HUES.length]); hue.set([c.r, c.g, c.b], i * 3); }); g.setAttribute('position', new THREE.BufferAttribute(at, 3)); g.setAttribute('hue', new THREE.BufferAttribute(hue, 3)); g.setAttribute('no', new THREE.BufferAttribute(Float32Array.from(all, (_, i) => i), 1));
  const u = { t: { value: 0 }, px: { value: 1 }, dark: { value: 0 }, near: { value: Float32Array.from(all, p => p.reach) } };
  const m = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false,
    vertexShader: `attribute vec3 hue; attribute float no; uniform float t, px, dark; varying vec3 vHue; varying float vOn; varying float vRay;
      void main() { vec4 p = modelViewMatrix * vec4(position, 1.); float d = -p.z; vHue = hue; float beat = .5 + .5 * sin(t * 1.7 + no * 2.1); vRay = t * .25 + no; vOn = smoothstep(60., 260., d) * (.82 + .18 * beat);
        gl_Position = projectionMatrix * p; gl_PointSize = px * mix(1., 1.35, dark) * clamp(60000. / d, 46., 74.) * (.88 + .16 * beat) * smoothstep(40., 200., d); }`,
    fragmentShader: `uniform float dark; varying vec3 vHue; varying float vOn; varying float vRay;
      void main() { vec2 q = gl_PointCoord * 2. - 1.; float r = length(q); if (r > 1.) discard; float a = atan(q.y, q.x) + vRay, core = smoothstep(.3, .2, r), ring = smoothstep(.4, .3, r), rays = pow(abs(cos(a * 4.)), 6.) * smoothstep(.95, .3, r), halo = pow(1. - r, 1.6);
        vec3 c = mix(vHue, vec3(1., .98, .9), core); float o = max(ring, max(rays * .75, halo * mix(.5, .8, dark))); gl_FragColor = vec4(c, o * vOn);
        #include <colorspace_fragment>
      }` });
  const o = new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = 5; let floor = NaN;
  const seat = () => { const y = ground(...all[0].at); if (y === floor) return; floor = y; all.forEach((p, i) => at.set([p.at[0], ground(...p.at) + tops[i] + 14, p.at[1]], i * 3)); g.attributes.position.needsUpdate = true; };
  const mover = new THREE.Group(); mover.userData = { reach: 1e6, balls: all.map((p, i) => ({ center: new THREE.Vector3(p.at[0], 0, p.at[1]), radius: 60, i })), move(t) { u.t.value = t % 3600; } }; mover.userData.balls = mover.userData.balls.map(b => { const s = new THREE.Sphere(b.center, 60); s.center.y = ground(b.center.x, b.center.z) + tops[b.i] + 14; return s; });
  return { o, mover, night(on) { u.dark.value = on ? 1 : 0; }, approach() { seat(); u.px.value = Math.min(devicePixelRatio || 1, 2); },
    // the place whose light is under x, y, in pixels of a picture w wide and h high
    hit(cam, x, y, w, h) { if (!o.visible || !o.parent?.visible) return null; let best = 26, id = null; all.forEach((p, i) => { V.fromArray(at, i * 3); if (V.distanceTo(cam.position) < 160) return; V.project(cam); if (V.z > 1) return; const d = Math.hypot((V.x + 1) / 2 * w - x, (1 - V.y) / 2 * h - y); if (d < best) { best = d; id = p.id; } }); return id; } };
}
