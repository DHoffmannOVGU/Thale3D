"""Writes ehw/site/forest-data.js, the trees and cleared ground that forest.js shows, and ehw/site/clearings.js, a small map of
the cleared ground for the general landscape.

    python3 page.py        needs numpy and pyproj; reads trees, regrowth and growth (.csv.gz) in results/

Positions are turned from EPSG:25832 into the frame of the 3D model (toWorld in terrain.js). Rows marked unclear are left out,
because they can repeat a standing tree.
"""
import base64, csv, gzip, math, os, zlib
import numpy as np
from pyproj import Transformer

HERE = os.path.dirname(os.path.abspath(__file__))
E0, N0 = 638000, 5732000   # south-west corner of tile 326385732
LON, LAT = 11.028333, 51.745556
KX, KY = 111320 * math.cos(math.radians(LAT)), 111240
C, S = math.cos(math.pi / 6), math.sin(math.pi / 6)
LONLAT = Transformer.from_crs(25832, 4326, always_xy=True)


def world(e, n):
    lon, lat = LONLAT.transform(e, n)
    a, b = (np.asarray(lon) - LON) * KX, (np.asarray(lat) - LAT) * KY
    return a * C + b * S, a * S - b * C


def rows(name):
    with gzip.open(f'{HERE}/results/{name}.csv.gz', 'rt') as f:
        return list(csv.DictReader(f))


def pack(a):
    return base64.b64encode(zlib.compress(a.tobytes(), 9)).decode()


groups = {
    'leaf': ('broadleaf', 'standing', ''), 'needle': ('conifer', 'standing', ''), 'dead': ('conifer', 'dead standing', ''),
    'gone16': ('conifer', 'gone', '2014-2016'), 'gone18': ('conifer', 'gone', '2016-2018'), 'gone24': ('conifer', 'gone', '2018-2024'),
}
trees, parts, counts = rows('trees'), [], {}
for name, key in groups.items():
    g = [t for t in trees if (t['kind'], t['status'], t['vanished_between']) == key]
    x, z = world([float(t['E']) for t in g], [float(t['N']) for t in g])
    # position and height in decimetres, crown width in decimetres (0 = not known); sorted by place, which packs better
    a = np.array([np.round(x * 10), np.round(z * 10), [round(float(t['height_m']) * 10) for t in g],
                  [round(float(t['crown_width_m'] or 0) * 10) for t in g]]).astype(np.int16)
    a = a[:, np.lexsort((a[1], a[0] // 100))]
    parts.append(a)
    counts[name] = len(g)
cells = [{**c, **g} for c, g in zip(rows('regrowth'), rows('growth'), strict=True) if float(c['cleared_share']) >= .5]
# cleared ground: cell number east and north (5 m cells), then in percent: plants 1 to 5 m high, green, plants 2 to 5 m high; last the mean height in decimetres
ground = np.array([[(float(c['E']) - 2.5 - E0) / 5, (float(c['N']) - 2.5 - N0) / 5, float(c['share_1_to_5m']) * 100, float(c['share_green']) * 100, float(c['share_2_to_5m']) * 100, float(c['mean_height_m']) * 10] for c in cells]).round().astype(np.int16).T
# E, N in kilometres from the corner <-> model frame: a plane fits to a few centimetres over 2 km
e, n = np.meshgrid(np.linspace(0, 2000, 9), np.linspace(0, 2000, 9))
x, z = world(e.ravel() + E0, n.ravel() + N0)
A = np.c_[np.ones(81), e.ravel(), n.ravel()]
to = np.linalg.lstsq(A, np.c_[x, z], rcond=None)[0]
print('largest error of the plane, m', np.abs(A @ to - np.c_[x, z]).max())
back = np.linalg.lstsq(np.c_[np.ones(81), x, z], np.c_[e.ravel(), n.ravel()], rcond=None)[0]

with open(f'{HERE}/../ehw/site/forest-data.js', 'w') as f:
    f.write('// Written by forest/page.py from forest/results. © GeoBasis-DE / LVermGeo ST, dl-de/by-2-0, edited. Do not edit by hand.\n')
    f.write(f'export const COUNTS = {counts};\n'.replace("'", ''))
    f.write(f'export const TO = {to.T.round(8).tolist()}, BACK = {back.T.round(8).tolist()};\n')
    f.write(f'export const TREES = "{pack(np.concatenate(parts, axis=1))}";\n')
    f.write(f'export const GROUND = "{pack(ground)}";\n')
# 10 m cells, one bit each: cleared where at least half of the ground lies near a lost conifer
half = np.zeros((200, 200))
for c in rows('regrowth'):
    half[int((float(c['N']) - N0) // 10), int((float(c['E']) - E0) // 10)] += float(c['cleared_share']) / 4
with open(f'{HERE}/../ehw/site/clearings.js', 'w') as f:
    f.write('''// Where conifers were lost between 2014 and 2024 around the Bode gorge, in cells of 10 m, for today's landscape.
// Written by forest/page.py from forest/results. © GeoBasis-DE / LVermGeo ST, dl-de/by-2-0, edited. Do not edit by hand.
import { bytes } from './unpack.js';
''')
    f.write(f'const BACK = {back.T.round(8).tolist()}, MAP = new Uint8Array(await bytes("{pack(np.packbits(half >= .5))}"));\n')
    f.write('''export const cleared = (x, z) => {
  const [e, n] = BACK.map(r => Math.floor((r[0] + r[1] * x + r[2] * z) / 10)); if (e < 0 || e > 199 || n < 0 || n > 199) return false;
  const i = n * 200 + e; return !!(MAP[i >> 3] >> 7 - (i & 7) & 1);
};
''')
print('cleared in 10 m cells, ha', (half >= .5).sum() / 100)
print(counts, 'cells', len(cells), 'KB', os.path.getsize(f'{HERE}/../ehw/site/forest-data.js') // 1024)
print('focus point', world(638900, 5732500))
