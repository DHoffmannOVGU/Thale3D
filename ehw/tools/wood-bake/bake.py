"""python bake.py DATA: writes ehw/site/wood-near.js, wood-far.js and ehw/site/areas/wood_<column>_<row>.js, the trees of the woods.

DATA holds dlr.npz and wc.npz (fetch.py) and canopy/ (canopy.py).
How it works and how good it is stands in README.md.
"""
import base64
import glob
import os
import re
import sys
import zlib

import numpy as np
from pyproj import Transformer
from rasterio.transform import Affine
from scipy.ndimage import distance_transform_edt, gaussian_filter, maximum_filter, uniform_filter
from scipy.spatial import cKDTree

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'heights'))
from compare import utm  # noqa: E402

SITE = os.path.join(HERE, '..', '..', 'site')
# codes in the files, see woods-map.js; 9: a conifer that stood here and is gone
BEECH, OAK, BIRCH, SPRUCE, PINE, LARCH, ALDER, OTHER, LOST = range(1, 10)
DLR = {0: PINE, 1: SPRUCE, 2: SPRUCE, 3: LARCH, 5: BEECH, 6: OAK, 7: BIRCH, 8: ALDER, 9: OTHER}  # Douglas firs are drawn as spruces
CONIFER = SPRUCE, PINE, LARCH
LOSS = 666
LOW = 3     # metres: what is lower is no tree yet
E0, N0 = 638000, 5732000  # tile 326385732, where forest/ found the trees one by one


class Canopy:
    """Height above the ground in metres at points in EPSG:25832, nearest cell; NaN where there is no data."""

    def __init__(self, folder):
        assert glob.glob(f'{folder}/*.npz'), f'no heights in {folder}, run canopy.py first'
        self.folder, self.open = folder, {}

    def __call__(self, e, n):
        out = np.full(e.shape, np.nan, np.float32)
        te, tn = (e // 2000 * 2).astype(int), (n // 2000 * 2).astype(int)
        for a, b in set(zip(te.ravel(), tn.ravel())):
            file = f'{self.folder}/32{a}{b}.npz'
            if file not in self.open:
                self.open[file] = np.load(file)['c'] if os.path.exists(file) else None
            c = self.open[file]
            if c is not None:
                m = (te == a) & (tn == b)
                v = c[((b + 2) * 1000 - n[m]).astype(int).clip(0, 1999), (e[m] - a * 1000).astype(int)]
                out[m] = np.where(v == 65535, np.nan, v / 10)
        return out


class Map:
    """A raster map, read at points in EPSG:25832."""

    def __init__(self, file):
        d = np.load(file)
        self.a, self.t = d['a'], ~Affine(*d['t'])
        self.to = Transformer.from_crs(25832, str(d['crs']), always_xy=True)

    def __call__(self, e, n):
        c, r = self.t * self.to.transform(e, n)
        return self.a[np.clip(np.floor(r).astype(int), 0, self.a.shape[0] - 1), np.clip(np.floor(c).astype(int), 0, self.a.shape[1] - 1)]


def species(a):
    """Kind of tree in each pixel of the species map; where it has none (loss, gaps), the nearest one, up to 50 m away, else 0."""
    k = np.zeros(a.shape, np.uint8)
    for v, code in DLR.items():
        k[a == v] = code
    far, (j, i) = distance_transform_edt(k == 0, return_indices=True)
    return np.where(far <= 5, k[j, i], 0)


def unpack(name, text, kind):
    return np.frombuffer(zlib.decompress(base64.b64decode(re.search(name + r'[^"]*"([^"]+)"', text).group(1))), kind)


def analysed():
    """The trees of the forest analysis (metres in the page's frame, height, kind) and its cleared ground, 10 m cells."""
    text = open(f'{SITE}/forest-data.js').read()
    counts = [(k, int(v)) for k, v in re.findall(r'(\w+): ?(\d+)', re.search(r'COUNTS ?= ?\{(.*?)\}', text).group(1))]
    t = unpack('TREES', text, np.int16).reshape(4, -1) / 10
    kind = np.repeat([k for k, _ in counts], [n for _, n in counts])
    bits = np.unpackbits(unpack('MAP = ', open(f'{SITE}/clearings.js').read(), np.uint8)).reshape(200, 200)
    return t[0], t[1], t[2], kind, bits.astype(bool)


def tops(high):
    """Tree tops: highest point within 2 to 4 m, wider for taller trees."""
    soft = gaussian_filter(high, .7)
    out = np.zeros(high.shape, bool)
    for r, a, b in ((2, LOW, 10), (3, 10, 18), (4, 18, 60)):
        v, u = np.mgrid[-r:r + 1, -r:r + 1]
        out |= (soft == maximum_filter(soft, footprint=u * u + v * v <= r * r + 1)) & (soft >= a) & (soft < b)
    return out


def square(x0, z0, size, cell, tiles, dlr, kinds, wc, known):
    """Codes for each cell: kind, height in metres (0: not known) and place of the tree (0 to 8, squares of a third of the cell)."""
    pad, m = 10, size // cell
    a = np.arange(-pad, size + pad) + .5
    high = np.full((len(a), len(a)), np.nan, np.float32)
    for j in range(0, len(a), 400):
        x, z = np.meshgrid(x0 + a, z0 + a[j:j + 400])
        e, n = utm(x, z)
        high[j:j + 400] = tiles(e, n)
    void = np.isnan(high)
    top = tops(np.nan_to_num(high).clip(0, 60)) & (high < 50)

    # one tree in each cell: the highest top, in large cells the one nearest to the middle, so that they do not favour tall trees
    s = slice(pad, -pad)
    grid = lambda q: q[s, s].reshape(m, cell, m, cell).swapaxes(1, 2).reshape(m, m, -1)
    t, h = grid(top), grid(np.nan_to_num(high))
    v, u = np.mgrid[:cell, :cell] - (cell - 1) / 2
    best = np.where(t, h if cell <= 10 else 99 - np.hypot(u, v).ravel(), -1).argmax(2)
    tall = np.take_along_axis(np.where(t, h, 0), best[..., None], 2)[..., 0]
    # below a closed roof of leaves without a top of its own: the height is measured there, the place is not
    roof = (tall == 0) & ((h > LOW).mean(2) > .7)
    tall = np.where(roof, np.percentile(h, 75, 2), tall)
    row, col = best // cell, best % cell
    j, i = np.mgrid[:m, :m]
    rn = np.random.default_rng(int(x0 * 7 + z0 * 13) % 2**32)
    empty = tall == 0
    loose = empty | roof
    row, col = np.where(loose, rn.integers(0, cell, (m, m)), row), np.where(loose, rn.integers(0, cell, (m, m)), col)
    x, z = x0 + i * cell + col + .5, z0 + j * cell + row + .5
    e, n = utm(x, z)

    what, kind = dlr(e, n), kinds(e, n)
    wooded = maximum_filter(wc(e, n) == 10, 3) | np.isin(what, list(DLR))
    bare = grid(void).mean(2) > .5
    lost = (what == LOSS) & empty & ~bare & (h.mean(2) < LOW)
    K = np.where((~empty | bare) & wooded, np.where(kind == 0, OTHER, kind), 0)
    H = np.where(K > 0, np.round(tall), 0)
    K[lost] = LOST

    # inside the analysed tile the kinds, losses and cleared ground of forest/ count
    here = (e >= E0) & (e < E0 + 2000) & (n >= N0) & (n < N0 + 2000)
    if here.any():
        tx, tz, th, tk, clear = known
        K[here & (K == LOST)] = 0
        gone = np.char.startswith(tk, 'gone')
        cleared = np.zeros(K.shape, bool)
        cleared[here] = clear[((n[here] - N0) // 10).astype(int), ((e[here] - E0) // 10).astype(int)]
        K[cleared] = 0
        far, near = cKDTree(np.column_stack([tx, tz])[~gone]).query(np.column_stack([x[here], z[here]]))
        near = np.where(far < 5, tk[~gone][near], '')
        k = K[here]
        print('  conifers by the analysis', (near[k > 0] == 'needle').sum(), 'of them on the species map', np.isin(k[near == 'needle'], CONIFER).sum())
        k = np.where((near == 'needle') & (k > 0) & ~np.isin(k, CONIFER), SPRUCE, k)
        k = np.where((near == 'leaf') & np.isin(k, (SPRUCE, PINE)), OTHER, k)
        k[near == 'dead'] = 0
        K[here] = k
        order = np.argsort(th[gone])  # the tallest of a cell is written last
        gx, gz, gh = (q[gone][order] for q in (tx, tz, th))
        ci, cj = ((gx - x0) // cell).astype(int), ((gz - z0) // cell).astype(int)
        ok = (ci >= 0) & (ci < m) & (cj >= 0) & (cj < m)
        ok[ok] = K[cj[ok], ci[ok]] == 0
        ci, cj, gx, gz, gh = (q[ok] for q in (ci, cj, gx, gz, gh))
        K[cj, ci], H[cj, ci] = LOST, np.round(gh)
        row[cj, ci], col[cj, ci] = ((gz - z0) % cell).astype(int), ((gx - x0) % cell).astype(int)
    H[K == 0] = 0
    P = np.where(K > 0, row * 3 // cell * 3 + col * 3 // cell, 0)
    return K, H.astype(int), P, dict(void=bare, roof=roof, what=what, tall=tall, wooded=wooded, here=here)


def pack(*planes):
    return base64.b64encode(zlib.compress(b''.join(p.astype(np.uint8).tobytes() for p in planes), 9)).decode()


def opened(K, step):
    """Ground that is open since the loss: squares of 20 m, most of them lost conifers and hardly a standing tree."""
    m = K.shape[0] // step
    share = lambda q: uniform_filter(q.reshape(m, step, m, step).mean((1, 3)).astype(float), 3)
    return (share(K == LOST) > .4) & (share((K > 0) & (K != LOST)) < .3)


HEAD = ('// Baked by tools/wood-bake/bake.py from the surface model (DOM1) and ground (DGM1) of the state survey, (c) GeoBasis-DE / LVermGeo ST,\n'
        '// dl-de/by-2-0, changed, and "Tree Species Germany 2022", (c) DLR, CC BY 4.0, changed. Do not edit by hand; read by woods-map.js.\n')


def main(data, *only):
    tiles, dlr, wc, known = Canopy(f'{data}/canopy'), Map(f'{data}/dlr.npz'), Map(f'{data}/wc.npz'), analysed()
    kinds = Map(f'{data}/dlr.npz')
    kinds.a = species(dlr.a)
    todo = [('near', -2100, -2100, 4200, 10), ('far', -3200, -3200, 6400, 20)]
    for f in sorted(glob.glob(f'{SITE}/areas/*.js')):
        if q := re.fullmatch(r'(-?\d)_(-?\d)\.js', os.path.basename(f)):
            i, j = map(int, q.groups())
            if (i, j) not in ((-1, -1), (-1, 0), (0, -1), (0, 0)):
                todo.append((f'{i}_{j}', i * 3200, j * 3200, 3200, 20))
    for name, x0, z0, size, cell in todo:
        if only and name not in only:
            continue
        K, H, P, info = square(x0, z0, size, cell, tiles, dlr, kinds, wc, known)
        tiles.open.clear()
        up = (K > 0) & (K != LOST)
        # the first square covers the ground of the analysis with its own map of clearings
        mask = opened(np.where(info['here'], 0, K), 20 // cell)
        if name == 'far':  # the near square lies inside
            q = np.arange(320)
            q = (q >= 55) & (q < 265)
            K[np.ix_(q, q)] = H[np.ix_(q, q)] = P[np.ix_(q, q)] = 0
            up = (K > 0) & (K != LOST)
        ground = f'{{ x: {x0}, z: {z0}, n: {size // 20}, s: 20, d: "{pack(np.packbits(mask))}" }}'
        if name == 'far':  # needed for the first picture already, so it is a small file of its own
            open(f'{SITE}/wood-open.js', 'w').write(f'{HEAD}export default {ground};\n')
        extra = '' if name in ('near', 'far') else f', open: {ground}'
        text = f'{HEAD}export default {{ x: {x0}, z: {z0}, n: {size // cell}, s: {cell}, d: "{pack(K, H, P)}"{extra} }};\n'
        file = f'{SITE}/wood-{name}.js' if name in ('near', 'far') else f'{SITE}/areas/wood_{name}.js'
        open(file, 'w').write(text)
        print(name, f'{len(text) // 1024} KB, trees {up.sum()}, heights measured {(H[up] > 0).mean():.0%}, lost {(K == LOST).sum()}, open ground {mask.sum() * .04:.0f} ha,',
              'heights', np.percentile(H[up & (H > 0)], [10, 50, 90]) if (up & (H > 0)).any() else '-', 'kinds', np.bincount(K.ravel(), minlength=10)[1:])
        np.savez_compressed(f'{data}/out_{name}', K=K, H=H, P=P, **info)


if __name__ == '__main__':
    main(*sys.argv[1:])
