"""python canopy.py ZIPS OUT: height above the ground for each 2 km tile, as OUT/<tile>.npz (1 m, in 0.1 m; 65535: no data).

ZIPS holds the state survey's <tile>_dom1.zip and <tile>_dgm1.zip. Needs numpy and pillow only, so it runs where the files were downloaded.
"""
import glob
import io
import os
import re
import sys
import zipfile

import numpy as np
from PIL import Image


def read(file):
    z = zipfile.ZipFile(file)
    im = Image.open(io.BytesIO(z.read(next(n for n in z.namelist() if n.endswith('.tif')))))
    return np.array(im, np.float32), im.tag_v2[33550], im.tag_v2[33922]


def main(zips, out):
    os.makedirs(out, exist_ok=True)
    for f in sorted(glob.glob(f'{zips}/*_dom1.zip')):
        t = re.search(r'(\d{9})_dom1', f).group(1)
        (top, *a), (floor, *b) = read(f), read(f'{zips}/{t}_dgm1.zip')
        assert a == b and top.shape == (2000, 2000), t
        c = np.clip(np.round((top - floor) * 10), 0, 1000).astype(np.uint16)
        c[(top < -100) | (floor < -100)] = 65535
        np.savez_compressed(f'{out}/{t}', c=c)


if __name__ == '__main__':
    main(*sys.argv[1:])
