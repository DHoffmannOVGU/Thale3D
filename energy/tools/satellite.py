"""Contact sheet of one spot in Sentinel-2 images, one clear summer image a year, to date large solar parks.

python satellite.py <longitude> <latitude> <output.png> [first year] [last year]

Source: Copernicus Sentinel-2 L2A, https://registry.opendata.aws/sentinel-2-l2a-cogs/, tile 32UPC.
A pixel is 10 m wide: good for solar parks, too coarse for house roofs.
"""
import json
import re
import sys
import urllib.request
from concurrent.futures import ThreadPoolExecutor

import numpy as np
import rasterio
from PIL import Image, ImageDraw
from pyproj import Transformer
from rasterio.windows import from_bounds

BASE = "https://sentinel-cogs.s3.us-west-2.amazonaws.com/"
HALF, SIZE = 500, 150  # half width in metres, picture size in pixels


def get(path):
    return urllib.request.urlopen(BASE + path, timeout=40).read().decode()


def cloud(scene):
    try:
        p = json.loads(get(f"{scene}{scene.split('/')[-2]}.json"))["properties"]
        return p.get("eo:cloud_cover", 100), scene
    except OSError:
        return 100, scene


def year(y, e, n):
    scenes = []
    for m in range(5, 10):
        listing = get(f"?list-type=2&delimiter=/&prefix=sentinel-s2-l2a-cogs/32/U/PC/{y}/{m}/")
        scenes += re.findall(r"<Prefix>([^<]+/S2[^<]+/)</Prefix>", listing)
    for _, s in sorted(map(cloud, scenes))[:4]:
        with rasterio.open(f"/vsicurl/{BASE}{s}TCI.tif") as r:
            w = from_bounds(e - HALF, n - HALF, e + HALF, n + HALF, r.transform)
            a = np.moveaxis(r.read(window=w, out_shape=(3, SIZE, SIZE), boundless=True), 0, 2)
        if (a.max(2) > 0).mean() > 0.99:  # the spot lies inside the recorded strip
            return re.search(r"_(\d{8})_", s)[1], a
    return f"{y}: none", None


def main(lon, lat, out, first=2017, last=2026):
    e, n = Transformer.from_crs(4326, 32632, always_xy=True).transform(float(lon), float(lat))
    with ThreadPoolExecutor(6) as ex:
        found = list(ex.map(lambda y: year(y, e, n), range(int(first), int(last) + 1)))
    sheet = Image.new("RGB", (len(found) * (SIZE + 2), SIZE + 14))
    draw = ImageDraw.Draw(sheet)
    for i, (date, a) in enumerate(found):
        draw.text((i * (SIZE + 2) + 4, 1), date, fill="white")
        if a is not None:
            sheet.paste(Image.fromarray(np.clip(a.astype(np.uint16) * 3 // 2, 0, 255).astype(np.uint8)), (i * (SIZE + 2), 14))
    sheet.save(out)
    print([d for d, _ in found])


main(*sys.argv[1:])
