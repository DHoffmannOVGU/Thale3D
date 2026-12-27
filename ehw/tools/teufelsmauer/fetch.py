"""Fetches the open inputs of bake.py: laser-scan ground and land cover.

    python fetch.py <data folder>

The 20 cm surface and the aerial images are not fetched here, see README.md.
"""
import io, math, os, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np, rasterio
from PIL import Image
from pmtiles.reader import Reader
from rasterio.windows import from_bounds

OUT = sys.argv[1]
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'terrain-bake'))
from laser import B, rng

BOX = (11.04, 51.745, 11.11, 51.775)
Z = 16                                                                           # about 0.7 m a pixel; finer tiles are missing here


def ground():
    r, n = Reader(rng(B + '6-33-21.pmtiles')), 2 ** Z
    col = lambda lo: int((lo + 180) / 360 * n)
    row = lambda la: int((1 - math.asinh(math.tan(math.radians(la))) / math.pi) / 2 * n)
    x0, x1, y0, y1 = col(11.057), col(11.094), row(51.768), row(51.7535)

    def tile(t):
        a = np.array(Image.open(io.BytesIO(r.get(Z, *t))).convert('RGB')).astype(np.float64)
        return t, a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768

    with ThreadPoolExecutor(12) as pool:
        tiles = list(pool.map(tile, [(x, y) for x in range(x0, x1 + 1) for y in range(y0, y1 + 1)]))
    s = tiles[0][1].shape[0]
    a = np.zeros(((y1 - y0 + 1) * s, (x1 - x0 + 1) * s), np.float32)
    for (x, y), h in tiles:
        a[(y - y0) * s:(y - y0 + 1) * s, (x - x0) * s:(x - x0 + 1) * s] = h
    np.savez(OUT + '/dgm.npz', a=a, z=Z, x0=x0, y0=y0, s=s)
    print('ground', a.shape, a.min(), a.max())


def cover():
    os.environ.update(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', CPL_VSIL_CURL_ALLOWED_EXTENSIONS='.tif')
    r = rasterio.open('/vsicurl/https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_N51E009_Map.tif')
    a = r.read(1, window=from_bounds(*BOX, r.transform))
    np.savez(OUT + '/wc.npz', a=a, b=BOX)
    print('land cover', a.shape)


ground()
cover()
