"""Step 5c: follow every conifer crown of 2014, 2016 and 2018 to 2024 and 2026.

    python3 track.py <work folder>

Position: seen position - lean x height. Height: from the 2024 height model where the line of sight still meets a crown
there, otherwise from the lean itself (sweep.py). Between the old images only the green of the needles can be followed,
so "gone" there means dead or felled. From 2018 to 2024 it means that the height is gone.
"""
import sys
import numpy as np
from scipy import ndimage as ndi
from scipy.spatial import cKDTree
from common import PX, SIZE, load
from conifers import OLD, lean_at
from sweep import HEIGHTS, OUT, STEP

NEAR = 1.5            # metres: search radius when a crown is looked up in another year
DEAD = 0.42           # NDVI of a tall crown in August 2024 below this: no living needles or leaves
LOWEST = 6            # lean stereo cannot tell smaller plants from the ground


def pick(a, r, c, step=1):
    n = a.shape[-1]
    return a[np.clip(np.round(r / step).astype(int), 0, n - 1), np.clip(np.round(c / step).astype(int), 0, n - 1)]


def heights(work):
    """Height of the evergreen canopy per 4 m, how clear the match is, and the score of flat ground."""
    s = np.load(f'{work}/sweep.npz'); a = s['score']; i = a.argmax(0); best = a.max(0)
    ok = (best > 0.2) & (s['share'].max(0) > 0.03); h = HEIGHTS[i].astype('f4')
    m = ndi.generic_filter if False else ndi.median_filter
    return m(h, 5), best, np.where(ok, best - a[:2].max(0), -1), ok


def main(work):
    chm = ndi.gaussian_filter(np.clip(np.asarray(load(work, 'chm')), -5, 50), 1.5)
    img24 = np.asarray(load(work, 'img2024')).astype('f4'); v24 = ndi.gaussian_filter((img24[..., 3] - img24[..., 0]) / (img24[..., 3] + img24[..., 0] + 1), 3)
    raw = np.load(f'{work}/evergreen_raw.npy').astype('f4'); green = [ndi.uniform_filter(g, 5) for g in raw]      # 2 m patch on 0.4 m grid
    hs, best, over_ground, ok = heights(work); step = OUT * STEP
    out = []
    for i, y in enumerate(OLD):
        t = np.load(f'{work}/conifers{y}.npy'); r, c = t[:, 0], t[:, 1]
        h = np.full(len(t), 20.0)
        for _ in range(4):                                     # height belongs to the true position, which depends on the height
            dr, dc = lean_at(work, r, c, y, h); a, b = r - dr, c - dc; h = np.maximum(pick(hs, a, b, step), 0)
        clear = pick(over_ground, a, b, step); good = pick(best, a, b, step)
        # line of sight through the 2024 height model: the highest point where it meets the canopy
        meet = np.zeros(len(t), 'f4')
        for q in np.arange(45, 3, -0.5):
            dr, dc = lean_at(work, r, c, y, q); m = (meet == 0) & (pick(chm, r - dr, c - dc) >= q); meet[m] = q
        out.append(np.column_stack([np.full(len(t), y), r, c, a, b, h, good, clear, meet, t[:, 2]]))
    T = np.concatenate(out)                                    # year, seen row/col, true row/col, height, match, clearness, 2024 height met
    keep = (T[:, 5] >= LOWEST) & (T[:, 7] > 0.05)
    print('crowns', len(T), 'taken as trees', int(keep.sum()), 'dropped: grass, low plants or unclear', int((~keep).sum()), {y: int((keep & (T[:, 0] == y)).sum()) for y in OLD})
    T = T[keep]
    # is there green at the place where this crown must appear in the other years?
    R = np.zeros((len(T), 3), 'f4')
    for i, y in enumerate(OLD):
        dr, dc = lean_at(work, T[:, 3], T[:, 4], y, T[:, 5]); f = ndi.maximum_filter(green[i], int(2 * round(NEAR / 2 / 0.4) + 1))
        R[:, i] = pick(f, T[:, 3] + dr, T[:, 4] + dc, 2)
    g = R > 0.5
    # one entry per tree: all crowns of the last year in which it was green, plus earlier ones that are no longer green
    y = T[:, 0]; use = (y == 2018) | ((y == 2016) & ~g[:, 2]) | ((y == 2014) & ~g[:, 1] & ~g[:, 2])
    first = np.where(g[:, 0], 2014, np.where(g[:, 1], 2016, 2018))
    T, y, first, g = T[use], y[use], first[use], g[use]
    # standing in 2024: the line of sight still meets a crown of a fitting height. Growth of up to 6 m, height error 5 m.
    fit = (T[:, 8] > np.maximum(5, 0.6 * T[:, 5])) & (T[:, 8] < T[:, 5] + 9)
    z = pick(ndi.maximum_filter(chm, 7), T[:, 3], T[:, 4]); nd = pick(v24, T[:, 3], T[:, 4])
    # a broadleaf crown may have closed the gap: a standing conifer must also look like one in summer, or be dead
    look = pick(np.load(f'{work}/conifer2024.npy'), T[:, 3], T[:, 4], 2); fit &= (look > 0.3) | (nd < DEAD)
    status = np.where(fit, 'standing', np.where((z <= 5) & (T[:, 8] <= 5), 'gone', 'unclear'))
    np.savez(f'{work}/tracks.npz', T=T.astype('f4'), last=y.astype(int), first=first, fit=fit, z2024=z, green=g, ndvi24=nd, status=status)
    n = lambda m: int(m.sum())
    for a in OLD:
        m = y == a; print('last green', a, n(m), 'height met in 2024', n(m & fit), '| tall canopy at the spot but no match', n(m & ~fit & (z > 5)), '| open', n(m & ~fit & (z <= 5)))
    print('heights', np.percentile(T[:, 5], [5, 25, 50, 75, 95]))


if __name__ == '__main__':
    main(sys.argv[1])
