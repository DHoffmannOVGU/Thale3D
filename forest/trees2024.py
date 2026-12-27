"""Step 3: trees standing in August 2024, from the height model and the 2024 image.

    python3 trees2024.py <work folder>

The height model blurs neighbouring crowns in dense stands, while the image still shows them. Both are true to position and
come from the same flight, so the search surface is: smoothed height + BRIGHT x local brightness (sunlit crowns).
"""
import sys
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from scipy import ndimage as ndi
from skimage.segmentation import watershed
from common import PX, SIZE, load, ndvi

BRIGHT = 3.0          # metres of "height" per unit of log brightness contrast
MINH = 5.0            # smaller plants are handled as regrowth
TILE, PAD = 1250, 100


CONE = (1.0, 0.055, 2.8)       # smallest distance between two tops: a + b x height, at most c (metres); conifers
WIDE = (1.0, 0.12, 4.0)        # the same for broadleaf crowns


WIDE_SMOOTH = 4.0      # pixels, broadleaf crowns
WIDE_BRIGHT = 10.0


def surface(work, r0, r1, c0, c1, opt):
    z = np.clip(np.asarray(load(work, 'chm')[r0:r1, c0:c1]), 0, 50)
    img = np.asarray(load(work, 'img2024')[r0:r1, c0:c1])
    b = np.log(img[..., :3].astype('f4').mean(2) + 20)
    fine = ndi.gaussian_filter(z, 2) + BRIGHT * np.clip(ndi.gaussian_filter(b, 3) - ndi.gaussian_filter(b, 14), -0.6, 0.6)
    wide = ndi.gaussian_filter(z, opt['smooth']) + opt['bright'] * np.clip(ndi.gaussian_filter(b, opt['smooth'] + 1) - ndi.gaussian_filter(b, 25), -0.6, 0.6)
    ev = np.load(f'{work}/evergreen_true.npy', mmap_mode='r')[1:, r0 // 2:(r1 + 1) // 2, c0 // 2:(c1 + 1) // 2].mean(0)
    ev = ndi.uniform_filter(ev.repeat(2, 0).repeat(2, 1)[r0 % 2:, c0 % 2:][:z.shape[0], :z.shape[1]].astype('f4'), 25)
    return z, img, np.where(ev > 0.5, fine, wide), ev


OPT = dict(smooth=WIDE_SMOOTH, bright=WIDE_BRIGHT, wide=WIDE)


def tops(z, s, ev, wide, minh=MINH):
    zs = ndi.gaussian_filter(z, 2)
    peak = (s == ndi.maximum_filter(s, 7)) & (zs > minh)
    p = np.argwhere(peak); p = p[np.argsort(-s[p[:, 0], p[:, 1]])]
    keep = []; grid = {}
    for r, c in p:                         # highest first; drop weaker tops inside the window of a stronger one
        a0, b0, c1 = CONE if ev[r, c] > 0.5 else wide; d = min(a0 + b0 * zs[r, c], c1) / PX; g = int(r // 30), int(c // 30); near = False
        for a in (-1, 0, 1):
            for b in (-1, 0, 1):
                for q in grid.get((g[0] + a, g[1] + b), ()):
                    if (q[0] - r) ** 2 + (q[1] - c) ** 2 < d * d:
                        near = True
        if not near:
            grid.setdefault(g, []).append((r, c)); keep.append((r, c))
    return np.array(keep, int).reshape(-1, 2)


def block(job):
    work, r, c, opt = job
    r0, c0 = max(0, r - PAD), max(0, c - PAD); r1, c1 = min(SIZE, r + TILE + PAD), min(SIZE, c + TILE + PAD)
    z, img, s, ev = surface(work, r0, r1, c0, c1, opt)
    p = tops(z, s, ev, opt['wide'])
    if not len(p):
        return np.zeros((0, 9), 'f4')
    mark = np.zeros(z.shape, 'i4'); mark[p[:, 0], p[:, 1]] = np.arange(1, len(p) + 1)
    lab = watershed(-s, mark, mask=ndi.gaussian_filter(z, 1) > np.maximum(MINH * 0.6, 0))
    ids = np.arange(1, len(p) + 1); top = ndi.maximum(z, lab, ids)
    lab[z < 0.5 * np.concatenate([[0], top])[lab]] = 0            # cut the crown where it falls below half the tree height
    v = ndvi(img); area = ndi.sum(lab > 0, lab, ids) * PX ** 2
    syn = np.asarray(load(work, 'synthetic')[r0:r1, c0:c1]).astype('f4')
    rough = np.abs(z - ndi.uniform_filter(z, 5))
    zs = ndi.gaussian_filter(z, 1.5)[p[:, 0], p[:, 1]]
    out = np.column_stack([p[:, 0] + r0, p[:, 1] + c0, np.maximum(zs, top * 0.95), 2 * np.sqrt(area / np.pi), ndi.mean(v, lab, ids),
                           ndi.mean(syn, lab, ids), ndi.mean(img[..., 3], lab, ids), ndi.mean(rough, lab, ids), ndi.mean(ev, lab, ids)])
    m = (out[:, 0] >= r) & (out[:, 0] < r + TILE) & (out[:, 1] >= c) & (out[:, 1] < c + TILE)
    return np.nan_to_num(out[m]).astype('f4')


def run(work, opt=OPT):
    jobs = [(work, r, c, opt) for r in range(0, SIZE, TILE) for c in range(0, SIZE, TILE)]
    with ProcessPoolExecutor(8) as pool:
        return np.concatenate(list(pool.map(block, jobs)))


if __name__ == '__main__':
    t = run(sys.argv[1]); np.save(f'{sys.argv[1]}/trees2024.npy', t)
    print('tops', len(t), 'height', np.percentile(t[:, 2], [5, 50, 95]).round(1), 'crown width', np.percentile(t[:, 3], [5, 50, 95]).round(1))
    print('NDVI', np.percentile(t[:, 4], [1, 5, 50]).round(2))
