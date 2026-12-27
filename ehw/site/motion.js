// Everything in the landscape that moves by itself: lifts, train and river. It moves only while someone can see it: near enough, inside
// the picture, and not when the device asks for reduced motion. Otherwise nothing is drawn, which saves the battery.
// To add something: an object { g, year(y, open), movers() } whose movers have userData { move(seconds), reach, ball or balls };
// always: true keeps one going while it is out of view itself.
import * as THREE from './vendor/three.js';
import { lifts } from './lifts.js';
import { train } from './train.js';
import { river } from './river.js';

export function motion(land) {
  const parts = [lifts(), train(), river(land)], g = new THREE.Group(), frustum = new THREE.Frustum(), m = new THREE.Matrix4(); parts.forEach(p => g.add(p.g)); let time = 0;
  const seen = (cam, u) => (u.balls || [u.ball]).some(b => b.center.distanceTo(cam.position) - b.radius < u.reach && frustum.intersectsSphere(b)), look = cam => { cam.updateMatrixWorld(); frustum.setFromProjectionMatrix(m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); };
  return { g, cue: k => parts.forEach(p => p.cue?.(k)), year: (y, open) => parts.forEach(p => p.year(y, open)),
    // true if something that moves is in view
    near(cam) { if (!g.visible) return false; look(cam); return parts.some(p => p.movers().some(o => seen(cam, o.userData))); },
    step(cam, dt) { if (!dt) return; time += dt; look(cam); for (const p of parts) for (const o of p.movers()) if (seen(cam, o.userData) || o.userData.always) o.userData.move(time); },
    get time() { return time; } };
}
