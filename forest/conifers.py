"""Steps 4 and 5: evergreen conifer crowns in the leafless images of 2014, 2016 and 2018, moved to their true position.

    python3 conifers.py <work folder>

A crown is a bright star-shaped spot inside an evergreen (high NDVI) area. Larch loses its needles in winter, so it is
not found here and counts as broadleaf.
"""
import sys
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from scipy import ndimage as ndi
from common import GREEN, PX, SIZE, load, ndvi

OLD = (2014, 2016, 2018)
SMOOTH = {2014: 3.0, 2016: 3.6, 2018: 3.0}     # pixels; 2016 has the sun low from the side and long, leaning crowns
APART = {2014: 1.7, 2016: 1.9, 2018: 1.7}      # smallest distance between two tops in metres
TILE, PAD = 1250, 60


def block(job):
    work, y, r, c = job
    r0, c0 = max(0, r - PAD), max(0, c - PAD); r1, c1 = min(SIZE, r + TILE + PAD), min(SIZE, c + TILE + PAD)
    im = np.asarray(load(work, f'img{y}')[r0:r1, c0:c1]); v = ndvi(im)
    b = np.log(im.astype('f4').mean(2) + 15)
    s = ndi.gaussian_filter(b, SMOOTH[y]) - ndi.gaussian_filter(b, 12)
    ev = ndi.gaussian_filter(v, 3)
    k = int(2 * round(APART[y] / PX) + 1); yy, xx = np.mgrid[-(k // 2):k // 2 + 1, -(k // 2):k // 2 + 1]
    disk = yy ** 2 + xx ** 2 <= (APART[y] / PX) ** 2
    peak = (s == ndi.maximum_filter(s, footprint=disk)) & (ev > GREEN[y] + 0.02) & (s > 0.03)
    p = np.argwhere(peak)
    if not len(p):
        return np.zeros((0, 4), 'f4')
    out = np.column_stack([p[:, 0] + r0, p[:, 1] + c0, ev[peak], s[peak]])
    m = (out[:, 0] >= r) & (out[:, 0] < r + TILE) & (out[:, 1] >= c) & (out[:, 1] < c + TILE)
    return out[m].astype('f4')


def lean_at(work, row, col, year, height):
    """Shift (rows, columns) of a top at this height in the image of this year."""
    f = np.load(f'{work}/lean.npz'); i = OLD.index(year); n = f['lean'].shape[-1]
    a = np.clip(np.round((np.asarray(row) - 400) / 400).astype(int), 0, n - 1); b = np.clip(np.round((np.asarray(col) - 400) / 400).astype(int), 0, n - 1)
    k = 1  # the lean grows linearly inside a cell
    fly = {2014: 3850, 2016: 2000, 2018: 3290}[year]
    east = f['lean'][i, 0][a, b] + (np.asarray(col) - (b * 400 + 400)) * PX / fly * k
    south = f['lean'][i, 1][a, b] + (np.asarray(row) - (a * 400 + 400)) * PX / fly * k
    return south * height / PX, east * height / PX


if __name__ == '__main__':
    work = sys.argv[1]
    with ProcessPoolExecutor(8) as pool:
        for y in OLD:
            t = np.concatenate(list(pool.map(block, [(work, y, r, c) for r in range(0, SIZE, TILE) for c in range(0, SIZE, TILE)])))
            np.save(f'{work}/conifers{y}.npy', t); print(y, 'evergreen tops', len(t))
