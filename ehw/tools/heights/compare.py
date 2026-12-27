"""python compare.py DATA model.json: the works halls of the model against the surface model of 13 August 2024.

DATA holds the state survey's files, in any folders: bdom20_326405734_2024-08-13_cm.tif (heights in cm above 200 m), and for the tiles
638_5734 and 640_5734 dgm1_32_E_N_2_st_2024.tif (bare ground) and dom1_32_E_N_2_st_2024.tif (surface, used where there is no bdom20).
model.json comes from dump.cjs. Prints, for each hall, the median of model minus survey, the median absolute difference and the share of the
roof that is less than 1 m off.
"""
import glob
import json
import math
import sys

import numpy as np
import rasterio
from pyproj import Transformer

LON, LAT = 11.028333, 51.745556
KX, KY = 111320 * math.cos(math.radians(LAT)), 111240
C, S = math.cos(math.pi / 6), .5
TO_UTM = Transformer.from_crs(4326, 25832, always_xy=True)
STEP = .5


def utm(x, z):
    return TO_UTM.transform(LON + (x * C + z * S) / KX, LAT + (x * S - z * C) / KY)


class Tiles:
    """Heights at any point: 2 km tiles in the survey's own raster, nearest cell."""

    def __init__(self, data):
        self.data, self.open = data, {}

    def tile(self, kind, e, n):
        key = kind, e, n
        if key not in self.open:
            name = f'bdom20_32{e}{n}*.tif' if kind == 'bdom20' else f'{kind}_32_{e}_{n}_2_st_2024.tif'
            found = glob.glob(f'{self.data}/**/{name}', recursive=True)
            r = rasterio.open(found[0]) if found else None
            self.open[key] = r and (r.read(1), r.transform)
        return self.open[key]

    def __call__(self, kind, e, n):
        out = np.full(e.shape, np.nan)
        te, tn = (e // 2000 * 2).astype(int), (n // 2000 * 2).astype(int)
        for a, b in set(zip(te.ravel(), tn.ravel())):
            if t := self.tile(kind, a, b):
                m = (te == a) & (tn == b)
                h = t[0][((n[m] - t[1].f) / t[1].e).astype(int), ((e[m] - t[1].c) / t[1].a).astype(int)].astype(float)
                out[m] = h * .01 + 200 if kind == 'bdom20' else h
        return out


def roof(triangles, xs, zs):
    """Highest surface of the model over each point of the grid."""
    top = np.full((len(zs), len(xs)), np.nan)
    for q in np.array(triangles).reshape(-1, 3, 3):
        a, b, c = q
        area = (b[0] - a[0]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[0] - a[0])
        if abs(area) < 1e-6:
            continue
        i0, i1 = max(0, math.ceil((q[:, 0].min() - xs[0]) / STEP)), min(len(xs) - 1, int((q[:, 0].max() - xs[0]) // STEP))
        j0, j1 = max(0, math.ceil((q[:, 2].min() - zs[0]) / STEP)), min(len(zs) - 1, int((q[:, 2].max() - zs[0]) // STEP))
        if i1 < i0 or j1 < j0:
            continue
        x, z = np.meshgrid(xs[i0:i1 + 1], zs[j0:j1 + 1])
        u = ((x - a[0]) * (c[2] - a[2]) - (z - a[2]) * (c[0] - a[0])) / area
        v = ((b[0] - a[0]) * (z - a[2]) - (b[2] - a[2]) * (x - a[0])) / area
        inside = (u >= -1e-6) & (v >= -1e-6) & (u + v <= 1 + 1e-6)
        part = top[j0:j1 + 1, i0:i1 + 1]
        part[inside] = np.fmax(part[inside], (a[1] + u * (b[1] - a[1]) + v * (c[1] - a[1]))[inside])
    return top


def main(data, model):
    tiles = Tiles(data)
    print('hall         median  absolute  within 1 m')
    for name, h in json.load(open(model)).items():
        def place(x, z):
            return utm(h['p'][0] + x * h['x'][0] + z * h['z'][0], h['p'][1] + x * h['x'][1] + z * h['z'][1])
        w, d = h['size']
        g = tiles('dgm1', *place(np.array([0, -1, 1, 1, -1]) * w / 2, np.array([0, -1, -1, 1, 1]) * d / 2))
        floor = g.min() + .6 * (g.max() - g.min())  # the same rule as seat() in ehw/site/buildings.js
        xs, zs = np.arange(-w / 2 - 6, w / 2 + 6, STEP), np.arange(-d / 2 - 6, d / 2 + 6, STEP)
        at = place(*np.meshgrid(xs, zs))
        fine, coarse = tiles('bdom20', *at), tiles('dom1', *at)  # the 1 m model holds the highest 20 cm value of each cell
        real, made = np.where(np.isnan(fine), coarse, fine) - floor, roof(h['t'], xs, zs)
        diff = (made - real)[(made > 2) & (real > 2)]
        print(f'{name:12} {np.median(diff):+5.1f}  {np.median(abs(diff)):7.1f}  {100 * np.mean(abs(diff) < 1):8.0f} %')


if __name__ == '__main__':
    main(*sys.argv[1:3])
