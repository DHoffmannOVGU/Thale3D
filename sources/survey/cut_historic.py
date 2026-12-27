"""Cuts the ironworks and town of Thale (about 2 x 2 km) out of the historic aerial photos, at full resolution.

    python3 cut_historic.py <folder with the original .tif> <output folder>        needs Pillow

The photos are plain scans without coordinates, so the centre of the works was read off each scan by eye.
Metres per pixel are nominal: the width the survey's footprint gives the photo, divided by the pixels of its picture area.
"""
import io, os, sys
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
#                          centre of works    m per pixel
PHOTOS = {'1945-366bs315121_110': (6112, 4160, 1.10), '1945-366bs314921_103': (2507, 7840, 1.10),
          '1945-366bs314921_104': (5818, 7805, 1.10), '1953-153-7_5071': (6307, 5410, 0.616),
          '1953-153-11_8207': (10200, 7100, 0.616)}
MOST = 4_800_000


def save(im, path):
    b = io.BytesIO()
    im.save(b, 'JPEG', quality=93)
    if b.tell() > MOST:   # too big for one file: four pieces, named by corner
        w, h = im.size
        for name, box in {'nw': (0, 0, w // 2, h // 2), 'ne': (w // 2, 0, w, h // 2),
                          'sw': (0, h // 2, w // 2, h), 'se': (w // 2, h // 2, w, h)}.items():
            save(im.crop(box), path.replace('.jpg', f'_{name}.jpg'))
        return
    with open(path, 'wb') as f:
        f.write(b.getvalue())
    print(os.path.basename(path), im.size, b.tell())


source, out = sys.argv[1:]
os.makedirs(out, exist_ok=True)
for name, (x, y, m) in PHOTOS.items():
    im = Image.open(f'{source}/ALLIIERTE_{name}.tif')
    for part, half in ('town', 1000), ('works', 450):
        r = round(half / m)
        box = (max(0, x - r), max(0, y - r), min(im.width, x + r), min(im.height, y + r))
        print(name, part, 'box', box)
        save(im.crop(box), f"{out}/{name.replace('-', '_', 1)}_{part}.jpg")
