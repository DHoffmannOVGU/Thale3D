"""python trees.py DATA PHOTOS land.json: writes ehw/site/tree-heights.js, the measured trees of the town and the heights of the woods.

DATA holds the state survey's files, in any folders: dgm1_32_E_N_2_st_2024.tif (bare ground), dom1_32_E_N_2_st_2024.tif (surface) and the
3D buildings (LoD2) as *.gml or *.gml.gz. PHOTOS holds the aerial images 32EN_2026-05-29_rgb.jpg. land.json comes from land.cjs.
"""
import glob
import gzip
import json
import os
import re
import sys

import numpy as np
from PIL import Image
from pyproj import Transformer
from scipy.ndimage import gaussian_filter, maximum_filter, uniform_filter
from scipy.spatial import cKDTree
from shapely import contains_xy
from shapely.geometry import Polygon
from shapely.ops import unary_union

from compare import C, KX, KY, LAT, LON, S, Tiles, utm

Image.MAX_IMAGE_PIXELS = None
SITE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'site')
TO_LONLAT = Transformer.from_crs(25832, 4326, always_xy=True)
X0, Z0, X1, Z1 = -480, -900, 1220, 600  # the town
# park, station and hotel grounds: terrain.js plants no wood there
TENDED = [[-160, 40], [-160, 110], [-95, 175], [-85, 270], [-40, 360], [95, 370], [175, 345], [210, 245], [290, 245], [290, 20]]
CELL = 40  # metres between the heights of the woods


def world(e, n):
    lon, lat = TO_LONLAT.transform(e, n)
    a, b = (np.asarray(lon) - LON) * KX, (np.asarray(lat) - LAT) * KY
    return a * C + b * S, a * S - b * C


def footprints(data):
    """Outlines of the buildings in the 3D model of the survey."""
    out = []
    for f in glob.glob(f'{data}/**/*', recursive=True):
        if not f.endswith(('.gml', '.gml.gz')):
            continue
        text = (gzip.open if f.endswith('.gz') else open)(f, 'rt', encoding='utf-8').read()
        for ground in re.findall(r'<bldg:GroundSurface.*?</bldg:GroundSurface>', text, re.S):
            for ring in re.findall(r'<gml:posList[^>]*>(.*?)</gml:posList>', ground, re.S):
                p = np.array(ring.split(), float).reshape(-1, 3)
                q = Polygon(np.column_stack(world(p[:, 0], p[:, 1]))).buffer(0)
                if q.area and q.bounds[2] > X0 and q.bounds[0] < X1 and q.bounds[3] > Z0 and q.bounds[1] < Z1:
                    out.append(q)
    return out


def photo(folder, e, n):
    """Colour of the aerial image at each point."""
    rgb = np.zeros(e.shape + (3,))
    te, tn = (e // 2000 * 2).astype(int), (n // 2000 * 2).astype(int)
    for a, b in set(zip(te.ravel(), tn.ravel())):
        m = (te == a) & (tn == b)
        im = Image.open(f'{folder}/32{a}{b}_2026-05-29_rgb.jpg').convert('RGB')
        k = im.width / 2000
        u, v = ((e[m] - a * 1000) * k).astype(int), (((b + 2) * 1000 - n[m]) * k).astype(int)
        part = np.asarray(im.crop((u.min(), v.min(), u.max() + 1, v.max() + 1)))
        rgb[m] = part[v - v.min(), u - u.min()]
    return rgb


def town(tiles, data, photos, land):
    x, z = np.meshgrid(np.arange(X0, X1) + .5, np.arange(Z0, Z1) + .5)
    e, n = utm(x, z)
    high = np.nan_to_num(tiles('dom1', e, n) - tiles('dgm1', e, n))
    solid = [p.buffer(1.5) for p in footprints(data)] + [Polygon(p).buffer(1.5) for p in land['houses']]
    house = contains_xy(unary_union(solid), x, z)
    house |= np.hypot(x - 39, z - 292) < 20  # St. Petri, whose spire the 3D buildings leave out
    f = photo(photos, e, n)
    green = uniform_filter(2 * f[..., 1] - f[..., 0] - f[..., 2], 3)
    flags = np.kron(np.array(land['town']).reshape(-1, (X1 - X0) // 4), np.ones((4, 4), int))
    river = contains_xy(Polygon(land['river']).buffer(1), x, z)
    cover = np.array(land['cover']).reshape(800, 800)[((z + 3200) // 8).astype(int), ((x + 3200) // 8).astype(int)]
    may = (green > 4) & ~house & ~river & ((flags & 3) == 0) & ((cover != 1) | contains_xy(Polygon(TENDED), x, z))

    # a tree is the highest point within 2 to 4 m, wider for taller ones
    soft = gaussian_filter(np.where(house, 0, high), 1)
    top = np.zeros(soft.shape, bool)
    for r, a, b in ((2, 3, 10), (3, 10, 18), (4, 18, 45)):
        v, u = np.mgrid[-r:r + 1, -r:r + 1]
        top |= (soft == maximum_filter(soft, footprint=u * u + v * v <= r * r + 1)) & (soft >= a) & (soft < b)
    j, i = np.nonzero(top & may)

    # crowns reach over the street, so the foot moves to the nearest free ground, by 4 m at most
    q, p = np.nonzero(((flags & 4) == 0) & ~house & ~river)
    far, near = cKDTree(np.column_stack([p, q])).query(np.column_stack([i, j]))
    ok = far <= 4
    j, i, near = j[ok], i[ok], near[ok]
    trees = np.column_stack([x[0][p[near]], z[:, 0][q[near]], np.maximum(high, soft)[j, i]])
    lawn = contains_xy(Polygon(land['lawn']), trees[:, 0], trees[:, 1])
    print('trees', len(trees), 'of them in the park', lawn.sum(), 'heights 10, 50, 90 %', np.percentile(trees[:, 2], [10, 50, 90]).round(1))
    return trees[~lawn], trees[lawn]


def woods(tiles):
    """Height of the wood in squares of 40 m: upper quarter of the highest points in squares of 8 m. 0: no closed wood, or no data."""
    m = 6400 // CELL
    a = np.arange(-3199, 3200, 2.)
    x, z = np.meshgrid(a, a)
    e, n = utm(x, z)
    high = tiles('dom1', e, n) - tiles('dgm1', e, n)
    tops = high.reshape(800, 4, 800, 4).max((1, 3)).reshape(m, CELL // 8, m, CELL // 8).swapaxes(1, 2).reshape(m, m, -1)
    out = np.zeros((m, m), int)
    for j in range(m):
        for i in range(m):
            t = tops[j, i]
            if np.isfinite(t).all() and (t > 5).mean() > .4:
                out[j, i] = round(min(48, np.percentile(t[t > 5], 75)))
    print('squares with wood', (out > 0).sum(), 'of', m * m, 'median height', np.median(out[out > 0]))
    return out


def pack(trees):
    t = np.round(trees * [1, 1, 10]).astype(int)
    return json.dumps(t[np.lexsort((t[:, 0], t[:, 1]))].ravel().tolist(), separators=(',', ':'))


def main(data, photos, land):
    land, tiles = json.load(open(land)), Tiles(data)
    outside, park = town(tiles, data, photos, land)
    wood = '\n'.join(''.join(chr(40 + h) for h in row) for row in woods(tiles))
    with open(f'{SITE}/tree-heights.js', 'w') as f:
        f.write('// Baked by tools/heights/trees.py from the surface model (DOM1) and the ground (DGM1) of 2024, (c) GeoBasis-DE / LVermGeo ST,\n'
                '// dl-de/by-2-0, changed. Trees of the town and of the Friedenspark: x, z in metres, height in 0.1 m. Kinds are not measured.\n'
                f'export const TOWN = {pack(outside)};\nexport const PARK_TREES = {pack(park)};\n'
                f'// Height of the woods in squares of {CELL} m from x = z = -3200 on, one row for each z: character code minus 40, in metres. 0: not known\n'
                f'const WOOD = `{wood}`;\n'
                f'export const wood = (x, z) => {{ const i = Math.floor((x + 3200) / {CELL}), j = Math.floor((z + 3200) / {CELL}); return i < 0 || j < 0 || i > {6400 // CELL - 1} || j > {6400 // CELL - 1} ? 0 : WOOD.charCodeAt(j * {6400 // CELL + 1} + i) - 40; }};\n')


if __name__ == '__main__':
    main(*sys.argv[1:4])
