"""Step 5b: is there still tree canopy in May 2026? Colour image only, so this is learned from the 2024 heights.

    python3 canopy2026.py <work folder>

Colours and texture of the 2026 image are compared with the 2024 height model (tall / bare). Few trees fell in between,
so these labels are nearly right. Blocks of 250 m take turns being left out, so no spot is judged by a model that saw it.
"""
import sys
import numpy as np
from concurrent.futures import ThreadPoolExecutor
from scipy import ndimage as ndi
from sklearn.ensemble import HistGradientBoostingClassifier
from common import load


def features(work):
    a = np.asarray(load(work, 'img2026')).astype('f4')
    a = a.reshape(5000, 2, 5000, 2, -1)[..., :3].mean((1, 3)); g = a.mean(2) + 5       # 0.4 m grid
    l = np.log(g); red, blue = a[..., 0] / g, a[..., 2] / g
    jobs = [lambda s=s, v=v: ndi.gaussian_filter(v, s) for v in (l, red, blue) for s in (1, 4, 12)]
    jobs += [lambda s=s: np.sqrt(np.clip(ndi.gaussian_filter(l * l, s) - ndi.gaussian_filter(l, s) ** 2, 0, None)) for s in (2, 5, 12)]
    with ThreadPoolExecutor(6) as pool:
        return np.stack(list(pool.map(lambda f: f().astype('f4'), jobs)), -1)


if __name__ == '__main__':
    work = sys.argv[1]; X = features(work); n = X.shape[0]
    z = ndi.gaussian_filter(np.clip(np.asarray(load(work, 'chm')[::2, ::2]), -5, 50), 1.5)
    y = np.where(z > 5, 1, np.where(z < 2, 0, -1)); fold = np.add.outer(np.arange(n) // 625, np.arange(n) // 625) % 2
    rng = np.random.default_rng(1); prob = np.zeros((n, n), 'f4')
    for k in (0, 1):
        i = np.flatnonzero((fold != k) & (y >= 0)); i = rng.choice(i, 150000, replace=False)
        m = HistGradientBoostingClassifier(max_iter=120, learning_rate=0.15).fit(X.reshape(-1, X.shape[-1])[i], y.ravel()[i])
        j = np.flatnonzero(fold == k); prob.ravel()[j] = m.predict_proba(X.reshape(-1, X.shape[-1])[j])[:, 1]
    np.save(f'{work}/canopy2026.npy', prob)
    q = y >= 0; print('agreement with 2024 heights: tall called tall', ((prob > .5) & (y == 1)).sum() / (y == 1).sum(), 'bare called bare', ((prob < .5) & (y == 0)).sum() / (y == 0).sum())
