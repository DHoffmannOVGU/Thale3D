// Which tree stands where in the woods: measured height and kind of tree for one tree in every square of 10 m near Thale and of 20 m
// further out. The data is baked by ehw/tools/wood-bake/ (method and limits in its README) and fetched after the first picture.
import { bytes } from './unpack.js';
import OPEN from './wood-open.js';

const NAMES = [, 'beech', 'oak', 'birch', 'spruce', 'pine', 'larch', 'alder', 'other', 'spruce'], OTHER = 8, LOST = 9;
export const TYPICAL = 22; // metres: the middle height of the lost conifers that forest/ found; used where a lost one was never measured
const hash = (x, z) => { let h = Math.imul(Math.round(x * 10), 374761393) + Math.imul(Math.round(z * 10), 668265263); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
// The map knows hornbeam, ash, maple and others only as "other broadleaf"; they are drawn as one of these
const drawn = (k, x, z) => { if (k !== OTHER) return NAMES[k]; const v = hash(x, z); return v < .5 ? 'beech' : v < .85 ? 'oak' : 'birch'; };

// d: three planes of n x n bytes: kind, height in metres (0: not known), place in the square (thirds, row by row)
export async function map({ x: x0, z: z0, n, s, d }) {
  const a = new Uint8Array(await bytes(d)), N = n * n;
  const cell = (x, z) => { const i = Math.floor((x - x0) / s), j = Math.floor((z - z0) / s); return i < 0 || j < 0 || i >= n || j >= n ? -1 : j * n + i; };
  return {
    cell,
    // the tree of a square: { x, z, h, kind, lost }, or null
    tree(c) {
      const k = a[c]; if (!k) return null; const p = a[2 * N + c], i = c % n, j = Math.floor(c / n), x = x0 + (i + (p % 3 + .15 + .7 * hash(i, j)) / 3) * s, z = z0 + (j + (Math.floor(p / 3) + .15 + .7 * hash(j, i + .5)) / 3) * s;
      return { x, z, h: a[N + c], kind: drawn(k, x, z), lost: k === LOST };
    },
    kind(c, x, z) { const k = a[c]; return k && k !== LOST && k !== OTHER ? NAMES[k] : null; }
  };
}
let asked = null, near = null, far = null;
// Fetches the map of the 6.4 km around the works; if that fails, the woods stay as they were assumed before
export const fetchWoods = () => asked ||= Promise.all(['./wood-near.js', './wood-far.js'].map(f => import(f).then(m => map(m.default)))).then(l => { [near, far] = l; }).catch(e => console.error(e));
const pick = (x, z) => { for (const m of [near, far]) { const c = m ? m.cell(x, z) : -1; if (c >= 0) return [m, c]; } return null; };
export const treeAt = (x, z) => { const q = pick(x, z); return q && { key: (q[0] === near ? 0 : 1e6) + q[1], tree: q[0].tree(q[1]) }; };
// Conifers are narrow, so a stand with one in every 20 m would look like an orchard: two more of nearly the same height stand beside each
export const beside = t => [1, 2].map(i => { const a = hash(t.x, t.z) * 6.283 + i * 2.6, r = 6 + 3 * hash(t.z, t.x + i); return { ...t, x: t.x + Math.cos(a) * r, z: t.z + Math.sin(a) * r, h: t.h * (.88 + .2 * hash(t.x + i, t.z)) }; });
export const kindAt = (x, z) => { const q = pick(x, z); return q && q[0].kind(q[1]); };

// Ground that lies open since conifers were lost, outside the square that clearings.js knows better. Squares of 20 m
export const mask = async ({ x: x0, z: z0, n, s, d }) => { const a = new Uint8Array(await bytes(d)); return (x, z) => { const i = Math.floor((x - x0) / s), j = Math.floor((z - z0) / s); if (i < 0 || j < 0 || i >= n || j >= n) return false; const k = j * n + i; return !!(a[k >> 3] >> 7 - (k & 7) & 1); }; };
export const opened = await mask(OPEN);
