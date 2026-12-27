"""Test plots of 25 x 25 m, drawn at random per group. Drawn before any tuning; the seed is fixed.

    python3 plots.py <work folder> <results folder>
"""
import json, sys
import numpy as np
from common import load, to_en

SIDE = 125                                     # pixels
COUNT = {'lost conifers': 14, 'conifers in 2024': 10, 'broadleaf': 12, 'steep gorge': 12}
TUNING = 3


def shares(a, k):
    n = a.shape[0] // k * k
    return a[:n, :n].reshape(n // k, k, n // k, k).mean((1, 3))


def main(work, out):
    z = np.asarray(load(work, 'chm')); g = np.asarray(load(work, 'dtm')[::5, ::5]); s = np.degrees(np.arctan(np.hypot(*np.gradient(g))))
    ev = shares(np.load(f'{work}/evergreen_raw.npy')[2][:, :].repeat(2, 0).repeat(2, 1).astype('f4'), SIDE)
    et = shares(np.load(f'{work}/evergreen_true.npy')[1:].mean(0).repeat(2, 0).repeat(2, 1).astype('f4') * (z > 8), SIDE)
    tall, slope = shares((z > 8).astype('f4'), SIDE), shares(s, SIDE // 5)
    groups = {'lost conifers': (ev > 0.6) & (tall < 0.2), 'conifers in 2024': (et > 0.4) & (tall > 0.6),
              'broadleaf': (ev < 0.15) & (et < 0.15) & (tall > 0.7) & (slope < 25), 'steep gorge': (et < 0.4) & (slope > 35) & (tall > 0.3)}
    rng = np.random.default_rng(20241227); plots = []; used = np.zeros(ev.shape, bool)
    for name, m in groups.items():
        m = m.copy(); m[[0, -1]] = False; m[:, [0, -1]] = False; m &= ~used
        cells = rng.permutation(np.argwhere(m))[:COUNT[name] + TUNING]
        print(name, 'cells to draw from', int(m.sum()))
        for i, (r, c) in enumerate(cells):
            used[r, c] = True; e, n = to_en(r * SIDE + SIDE / 2, c * SIDE + SIDE / 2)
            plots.append(dict(id=f'{name[0].upper()}{i + 1}', group=name, use='test' if i < COUNT[name] else 'tuning', row=int(r) * SIDE, col=int(c) * SIDE, E=round(float(e), 1), N=round(float(n), 1)))
    json.dump(plots, open(f'{out}/plots.json', 'w'), indent=0)


if __name__ == '__main__':
    main(*sys.argv[1:3])
