// Everything in the landscape that moves by itself: lifts, train, river, animals and the miniature scenes. It moves only while someone can see it: near enough, inside
// the picture, and not when somebody has stopped all movement (calm.js). Otherwise nothing is drawn, which saves the battery.
// To add something: an object { g, year(y, open), movers() } whose movers have userData { move(seconds), reach, ball or balls };
// always: true keeps one going while it is out of view itself.
import * as THREE from './vendor/three.js';
import { lifts } from './lifts.js';
import { train } from './train.js';
import { river } from './river.js';
import { wild } from './animals-wild.js';
import { mini } from './mini.js';
import { myths } from './myths-places.js';
import { hydro } from './hydro.js';
import { gates } from './gates.js';

export function motion(land, changed) {
  const small = mini(), line = train(), figures = myths(changed), parts = [lifts(), line, gates(line, small.traffic), wild(), small, figures, hydro()], g = new THREE.Group(), frustum = new THREE.Frustum(), m = new THREE.Matrix4(); parts.forEach(p => g.add(p.g)); small.traffic.train = line; let time = 0;
  const seen = (cam, u) => (u.balls || [u.ball]).some(b => b.center.distanceTo(cam.position) - b.radius < u.reach && frustum.intersectsSphere(b)), look = cam => { cam.updateMatrixWorld(); frustum.setFromProjectionMatrix(m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); };
  const rest = [function* () { const p = yield* river(land); parts.push(p); g.add(p.g); p.year(...last); }]; let last = [2026, true]; // the river takes long to build, so world.js does it after the first picture
  return { g, rest, small, cue: k => parts.forEach(p => p.cue?.(k)), year: (y, open) => { last = [y, open]; parts.forEach(p => p.year(y, open)); },
    // true if something that moves is in view
    near(cam) { if (!g.visible) return false; parts.forEach(p => p.approach?.(cam)); look(cam); return parts.some(p => p.movers().some(o => seen(cam, o.userData))); },
    step(cam, dt) { parts.forEach(p => p.approach?.(cam)); if (!dt) return; time += dt; small.step(time); look(cam); for (const p of parts) for (const o of p.movers()) if (seen(cam, o.userData) || o.userData.always) o.userData.move(time); },
    get time() { return time; } };
}
