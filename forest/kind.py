"""Step 4: was this spot of the 2024 canopy evergreen in 2014, 2016 and 2018?

    python3 kind.py <work folder>

For every 2024 pixel with height z the old image is read where a top of height z appears in it (lean from step 2).
"""
import sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from scipy import ndimage as ndi
from common import GREEN, PX, SIZE, load, ndvi
from conifers import OLD, lean_at


def main(work):
    z = ndi.uniform_filter(np.clip(np.asarray(load(work, 'chm')[::2, ::2]), 0, 40), 5)      # 0.4 m grid
    rr, cc = np.meshgrid(np.arange(0, SIZE, 2), np.arange(0, SIZE, 2), indexing='ij')

    def one(y):
        ev = (ndi.gaussian_filter(ndvi(np.asarray(load(work, f'img{y}')[::2, ::2])), 1.2) > GREEN[y])
        dr, dc = lean_at(work, rr, cc, y, z)
        return ev[np.clip((rr + dr) / 2, 0, SIZE // 2 - 1).astype(int), np.clip((cc + dc) / 2, 0, SIZE // 2 - 1).astype(int)], ev
    with ThreadPoolExecutor(3) as pool:
        res = list(pool.map(one, OLD))
    np.save(f'{work}/evergreen_true.npy', np.stack([a for a, _ in res]))       # at the true position, for the height of 2024
    np.save(f'{work}/evergreen_raw.npy', np.stack([b for _, b in res]))        # as seen in the old image
    print('share evergreen under tall 2024 canopy', [round(float(a[z > 8].mean()), 3) for a, _ in res])


if __name__ == '__main__':
    main(sys.argv[1])
