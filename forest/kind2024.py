"""Step 4b: does the 2024 summer image itself look like conifer or broadleaf here?

    python3 kind2024.py <work folder>

The winter images say what stood there up to 2018. A broadleaf crown can have closed the gap since, so the tall canopy of
2024 is also judged by its own colour, infrared and texture. Learned from the winter map, blocks take turns being left out.
"""
import sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from scipy import ndimage as ndi
from sklearn.ensemble import HistGradientBoostingClassifier
from common import load

if __name__ == '__main__':
    work = sys.argv[1]
    a = np.asarray(load(work, 'img2024')).astype('f4').reshape(5000, 2, 5000, 2, 4).mean((1, 3)); n = 5000
    z = ndi.gaussian_filter(np.clip(np.asarray(load(work, 'chm')[::2, ::2]), 0, 50), 1)
    g = a[..., :3].mean(2) + 5; l = np.log(g); lit = np.clip(g, 0, None)          # bright pixels count more than shaded ones
    base = [l, np.log(a[..., 3] + 5), a[..., 0] / g, a[..., 2] / g, (a[..., 3] - a[..., 0]) / (a[..., 3] + a[..., 0] + 1)]
    jobs = [lambda v=v, s=s: ndi.gaussian_filter(v * lit, s) / ndi.gaussian_filter(lit, s) for v in base for s in (2, 6)]
    jobs += [lambda v=v, s=s: np.sqrt(np.clip(ndi.gaussian_filter(v * v, s) - ndi.gaussian_filter(v, s) ** 2, 0, None)) for v in (l, z) for s in (2, 6)]
    with ThreadPoolExecutor(6) as pool:
        X = np.stack(list(pool.map(lambda f: f().astype('f4'), jobs)), -1).reshape(n * n, -1)
    ev = ndi.uniform_filter(np.load(f'{work}/evergreen_true.npy').mean(0).astype('f4'), 11)
    y = np.where(z > 6, np.where(ev > 0.8, 1, np.where(ev < 0.05, 0, -1)), -1); fold = np.add.outer(np.arange(n) // 625, np.arange(n) // 625) % 2
    rng = np.random.default_rng(2); prob = np.zeros((n, n), 'f4'); fy, ff = y.ravel(), fold.ravel()
    for k in (0, 1):
        i = np.concatenate([rng.choice(q, min(len(q), 70000), replace=False) for q in (np.flatnonzero((ff != k) & (fy == v)) for v in (0, 1))])
        m = HistGradientBoostingClassifier(max_iter=120, learning_rate=0.15).fit(X[i], fy[i])
        j = np.flatnonzero((ff == k) & (z.ravel() > 3)); prob.ravel()[j] = m.predict_proba(X[j])[:, 1]
    np.save(f'{work}/conifer2024.npy', prob)
    for v, t in ((1, 'evergreen in winter, conifer look in summer'), (0, 'leafless in winter, broadleaf look in summer')):
        print(t, round(float(((prob > .5) == v)[y == v].mean()), 3), 'of', int((y == v).sum()))
    t = np.load(f'{work}/trees2024.npy'); r, c = (t[:, :2] / 2).astype(int).T; k = t[:, 8] > .5
    print('tops evergreen', k.sum(), 'of these look conifer', (prob[r, c][k] > .5).mean(), '| others look conifer', (prob[r, c][~k] > .5).mean())
    print('NDVI of evergreen tops', np.percentile(t[k, 4], [1, 5, 10, 25, 50]).round(2))
