// How far visitors can move the camera by hand: how close, how flat, and how low above the ground.
// A view can still open closer or flatter than that on purpose (a tour stop, the gorge, an animal). From there nobody gets
// closer or flatter than the view itself, and whoever moves away has the usual limits again.
import { Vector3 } from './vendor/three.js';
import { ground } from './terrain.js';

const OUTSIDE = { near: 90, tilt: 73, low: 30 }, FLATTEST = 1.5, LOWEST = 4, STILL = 1e-3; // metres; degrees from looking straight down; metres above the ground
export const HALL = { near: 3, tilt: 80, low: 0 };

export function limits(ctl) {
  const cam = ctl.object, p = new Vector3(), t = new Vector3(), v = new Vector3(), move = ctl.update; let max = OUTSIDE, low = OUTSIDE.low;
  const note = () => { p.copy(cam.position); t.copy(ctl.target); }, height = o => o.y - ground(o.x, o.z);
  // Takes the usual limits, or the present position where that is closer, flatter or lower
  const allow = () => {
    const d = v.subVectors(cam.position, ctl.target).length(); if (!d) return;
    ctl.minDistance = Math.min(max.near, d); ctl.maxPolarAngle = Math.min(FLATTEST, Math.max(max.tilt * Math.PI / 180, Math.acos(v.y / d))); low = Math.max(LOWEST, Math.min(max.low, height(cam.position)));
  };
  // After zooming towards a far hill the point looked at can hang in the air. Then it moves on along the view to the ground, so that the zoom does not end there
  const land = () => {
    if (max !== OUTSIDE || ctl.minDistance < max.near || cam.position.distanceTo(ctl.target) > max.near * 1.1 || height(ctl.target) < max.near) return;
    const d = cam.getWorldDirection(new Vector3()); for (let s = max.near; s < 12000; s *= 1.04) if (height(v.copy(cam.position).addScaledVector(d, s)) <= 0) { ctl.target.copy(v); return note(); }
  };
  // Every hand movement passes through update(). If the camera is elsewhere than update() left it, a view has placed it there
  ctl.update = (...a) => { if (cam.position.distanceTo(p) > STILL || ctl.target.distanceTo(t) > STILL) allow(); const r = move.apply(ctl, a); note(); return r; };
  ctl.addEventListener('start', () => { land(); allow(); });
  return {
    set(m = OUTSIDE) { max = m; allow(); p.x = Infinity; }, // other limits, for halls and small things
    get low() { return low; }, note
  };
}
