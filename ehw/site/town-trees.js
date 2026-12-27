// The trees of today's town outside the works yard, the woods and the Friedenspark: places and heights measured in the state's surface
// model of 2024, kinds assumed. Baked by tools/heights. They show from the same year on as today's ground; app.js has the assumed trees of earlier years.
import * as THREE from './vendor/three.js';
import { TOWN } from './tree-heights.js';
import { actual, change } from './relief.js';
import { ground } from './terrain.js';
import { forest } from './trees.js';

// Rows of x, z and height as a list for forest()
export const measured = a => Array.from({ length: a.length / 3 }, (_, i) => { const x = a[i * 3], z = a[i * 3 + 1], h = a[i * 3 + 2] / 10, v = Math.abs(x * 7 + z * 13) % 10; return [x, z, h, h < 6 ? v < 4 ? 'birch' : 'beech' : v < 4 ? 'oak' : v < 7 ? 'beech' : v < 9 ? 'birch' : 'spruce']; });

export function townTrees(land) {
  const g = new THREE.Group(); g.add(actual(() => forest(measured(TOWN), ground))); land.g.add(g); change(on => { g.visible = on; });
}
