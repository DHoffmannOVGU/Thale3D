// Colours an area on the land itself: ground.js and trees.js mix it into their own colours, so hills, light and trees stay visible.
// paint(map) shows a map from ranges/ and greys the land around it, paint(null) takes it away. map: { w, h, at, data }, data holds 0, 1
// (possible) or 2 (most likely) for each square, at turns x and z of the page into a place on the map: u = a x + b z + c, v = d x + e z + f.
import * as THREE from './vendor/three.js';

export const COLOURS = ['#a5e05a', '#0f6a1c']; // some, much: light and dark green, on land greyed and lightened so that the dark green stands out
const none = new THREE.DataTexture(new Uint8Array(1), 1, 1, THREE.RedFormat); none.needsUpdate = true;
const U = { uArea: { value: none }, uAreaOn: { value: 0 }, uAreaU: { value: new THREE.Vector3() }, uAreaV: { value: new THREE.Vector3() }, uAreaLow: { value: new THREE.Color(COLOURS[0]) }, uAreaTop: { value: new THREE.Color(COLOURS[1]) } };
export const areaUniforms = s => Object.assign(s.uniforms, U);

// colour, its place (x, z)
export const AREA = `
  uniform sampler2D uArea;uniform float uAreaOn;uniform vec3 uAreaU,uAreaV,uAreaLow,uAreaTop;
  vec3 areaMix(vec3 c,vec2 p){ if(uAreaOn<.5)return c;
    vec2 q=vec2(dot(uAreaU,vec3(p,1.)),dot(uAreaV,vec3(p,1.)));float v=q.x<0.||q.y<0.||q.x>1.||q.y>1.?0.:texture2D(uArea,q).r,l=dot(c,vec3(.3,.59,.11));
    vec3 pale=mix(c,vec3(l)*.55*vec3(1.02,1.,.96)+.3,.88),hue=mix(uAreaLow,uAreaTop,smoothstep(.62,.86,v));
    return mix(pale,hue*(.55+1.9*min(l,.35)),smoothstep(.16,.36,v)*.9);}\n`;

export function paint(map) {
  if (U.uArea.value !== none) { U.uArea.value.dispose(); U.uArea.value = none; }
  U.uAreaOn.value = map ? 1 : 0; if (!map) return;
  const t = new THREE.DataTexture(map.data.map(v => v * 127), map.w, map.h, THREE.RedFormat); t.unpackAlignment = 1; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
  U.uArea.value = t; U.uAreaU.value.fromArray(map.at); U.uAreaV.value.fromArray(map.at, 3);
}
