"""Step 5a: how tall were the conifers that are gone? Stereo from the lean of the old images.

    python3 sweep.py <work folder>

For each assumed height h the three old images are shifted back by lean x h. At the right height the crown patterns of
the years lie on top of each other. Height 0 wins on meadows and forest floor, so evergreen grass is told apart too.
"""
import sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from scipy import ndimage as ndi
from common import GREEN, PX, SIZE, load
from conifers import OLD, lean_at

HEIGHTS = np.arange(0, 41, 2)
STEP, BOX = 2, 75                  # 0.4 m grid; 30 m window
OUT = 10                           # results every 4 m


def main(work):
    rr, cc = np.meshgrid(np.arange(0, SIZE, STEP), np.arange(0, SIZE, STEP), indexing='ij'); n = SIZE // STEP
    green = np.load(f'{work}/evergreen_raw.npy').astype('f4')

    def pattern(y):
        a = np.log(ndi.uniform_filter(np.asarray(load(work, f'img{y}')).astype('f4').mean(2), STEP)[::STEP, ::STEP] + 15)
        p = ndi.gaussian_filter(a, 1.3) - ndi.gaussian_filter(a, 6)
        return np.clip(p, -0.6, 0.6)
    with ThreadPoolExecutor(3) as pool:
        P = list(pool.map(pattern, OLD))
        L = list(pool.map(lambda y: [v.astype('f4') for v in lean_at(work, rr, cc, y, 1.0)], OLD))

    def at(h):
        q, g = [], []
        for i in range(3):
            r = np.clip((rr + L[i][0] * h) / STEP, 0, n - 1).astype('i4'); c = np.clip((cc + L[i][1] * h) / STEP, 0, n - 1).astype('i4')
            q.append(P[i][r, c]); g.append(green[i][r, c])
        box = lambda v: ndi.uniform_filter(v, BOX)[OUT // 2::OUT, OUT // 2::OUT]
        s = w = 0
        for a, b in ((0, 1), (1, 2), (0, 2)):
            m = g[a] * g[b]; k = box(m)
            s = s + box(q[a] * q[b] * m) / np.sqrt(box(q[a] ** 2 * m) * box(q[b] ** 2 * m) + 1e-9) * k; w = w + k
        return s / np.maximum(w, 1e-3), w / 3
    with ThreadPoolExecutor(5) as pool:
        res = list(pool.map(at, HEIGHTS))
    score = np.stack([a for a, _ in res]); share = np.stack([b for _, b in res])
    np.savez(f'{work}/sweep.npz', score=score.astype('f4'), share=share.astype('f4'), heights=HEIGHTS)
    return score, share


if __name__ == '__main__':
    work = sys.argv[1]; s, w = main(work)
    z = ndi.gaussian_filter(np.clip(np.asarray(load(work, 'chm')[::2, ::2]), 0, 40), 2)
    ev = np.load(f'{work}/evergreen_true.npy').mean(0)
    # check on stands that still exist: height from the lean against the 2024 height model
    box = lambda v: ndi.uniform_filter(v.astype('f4'), BOX)[OUT // 2::OUT, OUT // 2::OUT]
    m = (ev > 0.6) & (z > 8); k = box(m); true = box(z * m) / np.maximum(k, 1e-3); ok = k > 0.6
    h = HEIGHTS[s.argmax(0)]; top = s.max(0)
    for t in (0, .1, .2, .3):
        q = ok & (top > t); d = (h - true)[q]; print('score >', t, 'cells', int(q.sum()), 'difference median', np.median(d).round(1), 'within 4 m', (abs(d - np.median(d)) < 4).mean().round(2))
