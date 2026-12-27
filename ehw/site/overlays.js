// Key graphics drawn into the landscape itself, at their true place and size. A use case with slide.g in groups.js names one of them.
// Each function returns { g, grow(k) }: a group, and how far it has appeared, from 0 to 1.
import { HOOF } from './crag-data.js';
import * as THREE from './vendor/three.js';
import { ground, toWorld } from './terrain.js';
import { entries } from './company-tabs.js';

const colour = k => new THREE.Color(getComputedStyle(document.documentElement).getPropertyValue(k).trim());
const flat = (c, o) => new THREE.MeshBasicMaterial({ color: colour(c), fog: false, toneMapped: false, side: THREE.DoubleSide, ...o });

export const OVERLAYS = {
  // section across the gorge, from the Roßtrappe to the Hexentanzplatz: the space between the two rims, down to the Bode.
  // Drawn over trees and slopes in front of it, so that the whole section can be seen
  gorge() {
    const a = toWorld(11.0187, 51.7352), b = toWorld(11.0252, 51.7328), n = 120, top = [ground(...a), ground(...b)], g = new THREE.Group(), v = [], idx = [], at = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], line = [], floor = [];
    for (let i = 0; i <= n; i++) { const t = i / n, [x, z] = at(t), y = ground(x, z), h = Math.max(y, top[0] + (top[1] - top[0]) * t); v.push(x, y, z, x, h, z); line.push(new THREE.Vector3(x, h + 1, z)); floor.push(new THREE.Vector3(x, y + 2, z)); if (i) idx.push(2 * i - 2, 2 * i, 2 * i - 1, 2 * i - 1, 2 * i, 2 * i + 1); }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); q.setIndex(idx); const wall = new THREE.Mesh(q, flat('--brand', { transparent: true, opacity: .55, depthWrite: false, depthTest: false })), tube = p => new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), n, 3, 6), flat('--thale-white', { depthTest: false, transparent: true })), lines = [tube(line), tube(floor)];
    g.add(wall, ...lines); return { g, grow(k) { const m = Math.round(k * n); wall.geometry.setDrawRange(0, m * 6); lines.forEach(l => l.geometry.setDrawRange(0, m * 36)); } };
  },
  // the leap of the legend, from the Hexentanzplatz to the Roßtrappe: hoofprints of light in a high arc (the same points as in legends-scenes.js)
  leap() {
    const a = [-925, 1069], b = [HOOF[0], HOOF[2]], y0 = ground(...a), y1 = ground(...b), n = 60, p = Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return new THREE.Vector3(a[0] + (b[0] - a[0]) * t, y0 + (y1 - y0) * t + 4 + 60 * 4 * t * (1 - t), a[1] + (b[1] - a[1]) * t); }), c = new THREE.CatmullRomCurve3(p), g = new THREE.Group();
    const line = new THREE.Mesh(new THREE.TubeGeometry(c, 120, 3.2, 8), flat('--brand', { transparent: true })), steps = Array.from({ length: 9 }, (_, i) => { const o = new THREE.Mesh(new THREE.TorusGeometry(9, 3, 8, 20, 4.9).rotateZ(-.88), flat('--thale-white', { transparent: true })); o.position.copy(c.getPoint((i + .5) / 9)); o.userData.t = (i + .5) / 9; o.onBeforeRender = (_, s, cam) => o.quaternion.copy(cam.quaternion); g.add(o); return o; });
    g.add(line); return { g, grow(k) { line.geometry.setDrawRange(0, Math.round(k * 120) * 48); steps.forEach(o => { const s = Math.max(.001, Math.min(1, (k - o.userData.t) * 8 + .001)); o.scale.setScalar(s); o.visible = s > .01; }); } };
  },
  // the entries of the company map as columns at their address, without those that may be closed: businesses, or places to stay and eat
  visit: () => OVERLAYS.firms(true),
  firms(visit = false) {
    const g = new THREE.Group(); let o = null, p = [], at = 0; const M = new THREE.Matrix4();
    const grow = k => { at = k; if (!o) return; p.forEach(([x, y, z, d], i) => { const h = Math.min(1, Math.max(0, k * 2 - d)); M.makeScale(1, Math.max(.001, h * (2 - h)), 1).setPosition(x, y, z); o.setMatrixAt(i, M); }); o.instanceMatrix.needsUpdate = true; };
    import('./companies-data.js').then(m => { p = entries(m, visit).map(r => [r[4], ground(r[4], r[5]), r[5], Math.min(1, Math.hypot(r[4] - 900, r[5] + 160) / 2200)]); o = new THREE.InstancedMesh(new THREE.CylinderGeometry(7, 7, 62, 8).translate(0, 31, 0), new THREE.MeshLambertMaterial({ color: colour('--brand'), emissive: colour('--brand'), emissiveIntensity: .35 }), p.length); o.frustumCulled = false; g.add(o); grow(at); }).catch(() => {});
    return { g, grow };
  },
  // the hiking trails around Thale in white, and the Harzer-Hexen-Stieg grows down the valley of the Bode to Thale
  trails() {
    const g = new THREE.Group(); let o = null, at = 0; const grow = k => { at = k; if (o) { o.all.set(3, .85 * k); o.edge.till(k * o.n); o.line.till(k * o.n); } };
    Promise.all([import('./trails-line.js'), import('./trails-data.js')]).then(([{ course, ribbon }, { TRAILS }]) => { const c = course(TRAILS.find(t => t.id === 'hexenstieg').p[0]); o = { n: c.at(-1)[2], all: ribbon(TRAILS.filter(t => t.home).flatMap(t => t.p.map(course)), { order: 5 }), edge: ribbon([c], { wide: 10, order: 6 }), line: ribbon([c], { wide: 6, color: '#c8321e', order: 7 }) }; g.add(o.all, o.edge, o.line); grow(at); }).catch(() => {});
    return { g, grow };
  },
  // the measured roofs of the centre, coloured by what they could yield in a year, as in the view "Solar and wind"
  sun() {
    let r = null, at = 0; const grow = k => { at = k; if (r) r.g.visible = k > 0 && r.ready(); };
    import('./energy.js').then(m => { r = m.roofs; r.load(); grow(at); }).catch(() => {});
    return { g: new THREE.Group(), grow, covers: () => !!r?.g.visible, step: () => grow(at) };
  }
};
