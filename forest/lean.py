"""Step 2: how far do tree tops lean in the older images, and in which direction?

    python3 lean.py <work folder> <results folder>

The 2014, 2016 and 2018 images are ordinary orthophotos. A tree top at height h is moved away from the photo centre by
h x distance / flying height. The 2024 and 2026 images are true orthophotos and need no correction.

1. Anchors: conifer groups that still stand. Their crown pattern in the old image is matched to 2024 AND, separately,
   to 2026. An anchor counts only if both agree within 1.2 m.
2. Stands that are gone: the crown patterns of two old years are matched to each other, which gives the difference in lean.
3. Photo centres are fitted to both. Each 80 m cell gets the centre (per year) and the tree height that explain it best.
"""
import itertools, json, sys
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from numpy.fft import irfft2, rfft2
from scipy import ndimage as ndi
from skimage.feature import match_template
from common import GREEN, PX, load, ndvi

OLD = (2014, 2016, 2018)
FLY = {2014: 3850, 2016: 2000, 2018: 3290}          # flying height above ground, from sensor and 20 cm pixel size
PAIRS = ((2014, 2016), (2016, 2018), (2014, 2018))
CELL, WIN, R, FINE = 400, 800, 32, 0.4               # cell step and window in pixels; search radius in 0.4 m steps
HEIGHTS = np.arange(12, 33, 3)
N = (10000 - WIN) // CELL + 1
CTR = (np.arange(N) * CELL + WIN / 2) * PX           # cell centres in metres from the north-west corner


def pattern(a, s=2.5, wide=12):
    a = np.log(a.astype(np.float32).mean(2) + 15)
    return ndi.gaussian_filter(a, s) - ndi.gaussian_filter(a, wide)


def anchor(job):
    work, r, c = job
    h, q = 100, 70
    z = np.asarray(load(work, 'chm')[r - h:r + h, c - h:c + h])
    if (z > 10).mean() < 0.7:
        return None
    new = [pattern(np.asarray(load(work, f'img{y}')[r - h:r + h, c - h:c + h])[..., :3]) for y in (2024, 2026)]
    out = [r * PX, c * PX, float(np.median(z))]
    for y in OLD:
        o = np.asarray(load(work, f'img{y}')[r - h - q:r + h + q, c - h - q:c + h + q])
        if (ndi.uniform_filter((ndvi(o) > GREEN[y]).astype('f4'), 9) > 0.5)[q:-q, q:-q].mean() < 0.5:
            return None
        o = pattern(o[..., :3]); d = []
        for a in new:
            m = match_template(o, a); i, j = np.unravel_index(m.argmax(), m.shape)
            d.append(((j - q) * PX, (i - q) * PX, m.max()))
        ok = np.hypot(d[0][0] - d[1][0], d[0][1] - d[1][1]) < 1.2 and min(d[0][2], d[1][2]) > 0.15
        out += [(d[0][0] + d[1][0]) / 2, (d[0][1] + d[1][1]) / 2] if ok else [np.nan, np.nan]
    return out if np.isfinite(out[3:]).any() else None


def pair(job):
    work, a, b, r, c = job
    s = (slice(r, r + WIN, 2), slice(c, c + WIN, 2)); f = lambda i: ndi.gaussian_filter(i, 1.5) - ndi.gaussian_filter(i, 10)
    ia, ib = (np.asarray(load(work, f'img{y}')[s]) for y in (a, b))
    m = ndi.gaussian_filter(ndvi(ia), 4) > GREEN[a]
    if m.mean() < 0.04:
        return np.zeros((2 * R + 1, 2 * R + 1), 'f4')
    x, y = f(ia[..., 3].astype('f4')), f(ib[..., 3].astype('f4'))
    x = (x - x[m].mean()) * m
    k = np.fft.fftshift(irfft2(np.conj(rfft2(x)) * rfft2(y), x.shape)); q = k.shape[0] // 2
    k = k[q - R:q + R + 1, q - R:q + R + 1] / np.sqrt((x ** 2).sum() * (y[m] ** 2).sum() + 1e-9)
    k = np.clip(k - np.percentile(k, 95), 0, None)
    return (k / 0.1).clip(0, 1.5).astype('f4') if k.max() > 0.04 else k * 0        # 1 = a clear match


class Fit:
    def __init__(self, surfaces, anchors):
        self.s = surfaces; self.i, self.j = np.meshgrid(range(N), range(N), indexing='ij'); self.a = {}
        for y, k in zip(OLD, (3, 5, 7)):
            e, n, w = np.zeros((N, N)), np.zeros((N, N)), np.zeros((N, N))
            for q in anchors:
                if np.isfinite(q[k]):
                    i, j = (int(np.clip(round((v - 80) / 80), 0, N - 1)) for v in q[:2])
                    e[i, j] += q[k] / q[2]; n[i, j] += q[k + 1] / q[2]; w[i, j] += 1
            self.a[y] = (e / np.maximum(w, 1), n / np.maximum(w, 1), w)

    def unit(self, y, c):       # lean per metre of height, east and south
        return np.broadcast_to((CTR - c[0]) / FLY[y], (N, N)), np.broadcast_to(((CTR - c[1]) / FLY[y])[:, None], (N, N))

    def anchor_score(self, y, u):
        e, s, w = self.a[y]
        return np.where(w > 0, 4 * (np.exp(-((u[0] - e) ** 2 + (u[1] - s) ** 2) / 2 / 0.05 ** 2) - 0.2), 0)

    def pair_score(self, p, ua, ub, h):
        j = np.round((ub[0] - ua[0]) * h / FINE).astype(int) + R; i = np.round((ub[1] - ua[1]) * h / FINE).astype(int) + R
        ok = (i >= 0) & (i <= 2 * R) & (j >= 0) & (j <= 2 * R)
        return np.where(ok, self.s[p][self.i, self.j, i.clip(0, 2 * R), j.clip(0, 2 * R)], 0)

    def solve(self, C):
        U = {y: [self.unit(y, c) for c in C[y]] for y in OLD}
        A = {y: [self.anchor_score(y, u) for u in U[y]] for y in OLD}
        best = np.full((N, N), -99.0); pick = np.zeros((N, N, 4), int)
        for hi, h in enumerate(HEIGHTS):
            P = {p: [[self.pair_score(p, a, b, h) for b in U[p[1]]] for a in U[p[0]]] for p in PAIRS}
            for k in itertools.product(*(range(len(C[y])) for y in OLD)):
                s = sum(A[y][k[i]] for i, y in enumerate(OLD)) + P[PAIRS[0]][k[0]][k[1]] + P[PAIRS[1]][k[1]][k[2]] + P[PAIRS[2]][k[0]][k[2]]
                m = s > best + 1e-9
                best[m] = s[m]; pick[m] = (*k, hi)
        return best, pick


def main(work, out):
    grid = [(work, r, c) for r in range(200, 9801, 50) for c in range(200, 9801, 50)]
    cells = [(r * CELL, c * CELL) for r in range(N) for c in range(N)]
    with ProcessPoolExecutor(8) as pool:
        anchors = [a for a in pool.map(anchor, grid, chunksize=100) if a]
        S = {p: np.array(list(pool.map(pair, [(work, *p, r, c) for r, c in cells], chunksize=16))).reshape(N, N, 2 * R + 1, 2 * R + 1) for p in PAIRS}
    np.savez(f'{work}/lean_raw.npz', anchors=np.array(anchors), **{f'{a}_{b}': s for (a, b), s in S.items()})
    fit(work, out)


START = {2014: [(750, 1650), (1640, 1650), (-290, 1600)], 2016: [(990, 950), (1995, 2280), (40, 2160)],
         2018: [(540, 970), (1480, 890)]}            # read off the anchors


def fit(work, out):
    raw = np.load(f'{work}/lean_raw.npz'); anchors = raw['anchors']
    F = Fit({p: raw[f'{p[0]}_{p[1]}'] for p in PAIRS}, anchors)
    C = {y: [tuple(c) for c in START[y]] for y in OLD}
    best, pick = F.solve(C); history = [round(float(best.sum()), 1)]
    for _ in range(12):                              # add the photo centre that explains most, as long as it helps
        options = []
        for y in OLD:
            i = OLD.index(y); others = [q for q in OLD if q != y]; h = HEIGHTS[pick[..., 3]]
            u = {}
            for q in others:
                c = np.array(C[q])[pick[..., OLD.index(q)]]
                u[q] = ((CTR[None, :] - c[..., 0]) / FLY[q], (CTR[:, None] - c[..., 1]) / FLY[q])
            pq = tuple(others); base = sum(F.anchor_score(q, u[q]) for q in others) + F.pair_score(pq, u[pq[0]], u[pq[1]], h)

            def gain(c):
                v = F.unit(y, c); s = base + F.anchor_score(y, v)
                for q in others:
                    s = s + (F.pair_score((y, q), v, u[q], h) if y < q else F.pair_score((q, y), u[q], v, h))
                return float(np.clip(s - best, 0, None).sum())
            g = max((gain((e, n)), (e, n)) for e in range(-900, 3001, 100) for n in range(-900, 3001, 100))
            g = max((gain((g[1][0] + a, g[1][1] + b)), (g[1][0] + a, g[1][1] + b)) for a in range(-80, 81, 20) for b in range(-80, 81, 20))
            options.append((g[0], y, g[1]))
        g, y, c = max(options)
        if g < 6:
            break
        C[y].append(c); best, pick = F.solve(C); history.append(round(float(best.sum()), 1))
        print('added', y, c, 'gain', round(g, 1), 'total', history[-1], flush=True)
    # cells without evidence take the centre their neighbours use
    lean = np.zeros((3, 2, N, N), 'f4'); sure = best > 0.6
    near = ndi.distance_transform_edt(~sure, return_distances=False, return_indices=True)
    for i, y in enumerate(OLD):
        k = pick[..., i][near[0], near[1]]; c = np.array(C[y])[k]
        lean[i, 0] = (CTR[None, :] - c[..., 0]) / FLY[y]; lean[i, 1] = (CTR[:, None] - c[..., 1]) / FLY[y]
    np.savez(f'{work}/lean.npz', lean=lean, height=HEIGHTS[pick[..., 3]], score=best, sure=sure, pick=pick)
    res = dict(anchors=len(anchors), cells_with_evidence=int(sure.sum()), cells=N * N, centres={str(y): C[y] for y in OLD}, years={})
    for i, (y, k) in enumerate(zip(OLD, (3, 5, 7))):
        a = anchors[np.isfinite(anchors[:, k])]
        d = np.hypot(a[:, k], a[:, k + 1]); q = np.clip(((a[:, :2] - 80) / 80).round().astype(int), 0, N - 1)
        r = np.hypot(a[:, k] - lean[i, 0][q[:, 0], q[:, 1]] * a[:, 2], a[:, k + 1] - lean[i, 1][q[:, 0], q[:, 1]] * a[:, 2])
        t = np.hypot(lean[i, 0], lean[i, 1])[sure] * 22
        res['years'][str(y)] = dict(anchors=len(a), measured_shift_median_m=round(float(np.median(d)), 1), measured_shift_max_m=round(float(d.max()), 1),
                                    left_after_correction_median_m=round(float(np.median(r)), 1), left_after_correction_p90_m=round(float(np.percentile(r, 90)), 1),
                                    lean_of_22m_tree_median_m=round(float(np.median(t)), 1), lean_of_22m_tree_p95_m=round(float(np.percentile(t, 95)), 1))
        print(y, res['years'][str(y)])
    print('cells with evidence', int(sure.sum()), 'of', N * N); print(np.round(best[::2, ::2], 1)); print(HEIGHTS[pick[..., 3]][::2, ::2] * sure[::2, ::2])
    json.dump(res, open(f'{out}/alignment.json', 'w'), indent=1)


if __name__ == '__main__':
    (fit if sys.argv[3:] == ['fit'] else main)(*sys.argv[1:3])
