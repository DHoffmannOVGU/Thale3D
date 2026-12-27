"""Fetches the aerial photos (DOP20) of whole tiles and keeps only small colour copies: JPEG with a world file.

    python3 photos.py <folder> tile ...

For each tile: the flights offered for 2014-2015, 2016-2017 and 2018-2019, the current selection and the newest photo.
Each original (about 330 MB) is deleted once its copy is checked. A second run continues; done.json lists what is done.
It stops when all runs together have loaded more than MAX_LOADED bytes. Needs rasterio and Pillow.
Source: (c) GeoBasis-DE / LVermGeo ST, https://www.govdata.de/dl-de/by-2-0
"""
import json, os, re, sys, threading, zipfile
from concurrent.futures import ThreadPoolExecutor

import numpy as np
import rasterio
from PIL import Image

import fetch

MAX_LOADED = 24_000_000_000
Image.MAX_IMAGE_PIXELS = None
lock = threading.Lock()


def zip_date(path):
    with zipfile.ZipFile(path) as z:
        meta = z.read(next(n for n in z.namelist() if n.endswith('.meta'))).decode('latin-1')
        tif = next(n for n in z.namelist() if n.endswith('.tif'))
    found = re.search(r'^(?:Bildflugdatum|Aktualitaet):\s*(\d{4}-\d\d-\d\d)', meta, re.M)
    return found and found[1], f'/vsizip/{path}/{tif}'


def service_date(folder, tile):
    x, y = int(tile[2:5]) * 1000 + 1000, int(tile[5:]) * 1000 + 1000
    path = f'{folder}/{tile}_date.json'
    fetch.get(fetch.WFS % ('truedop_kacheln', x - 10, y - 10, x + 10, y + 10), path)
    with open(path) as f:
        dates = {p['BFDATUM'] for p in (g['properties'] for g in json.load(f)['features']) if p['NAME'] == tile}
    os.remove(path)
    return '-'.join(reversed(dates.pop().split('.'))) if len(dates) == 1 else None


def convert(source, tile, target):
    left, top = int(tile[2:5]) * 1000, int(tile[5:]) * 1000 + 2000
    with rasterio.open(source) as d:
        t = d.transform
        if (d.width, d.height) != (10000, 10000) or abs(t.c - left) > .01 or abs(t.f - top) > .01:
            raise ValueError(f'unexpected size or place: {d.width} x {d.height}, {t.c}, {t.f}')
        rgb = d.read([1, 2, 3]).transpose(1, 2, 0)
    Image.fromarray(rgb).save(target + '.part', 'JPEG', quality=92, subsampling=0)
    with Image.open(target + '.part') as im:
        copy = np.asarray(im)
    error = np.abs(copy[::7, ::7].astype(int) - rgb[::7, ::7]).mean()
    if copy.shape != rgb.shape or error > 6:
        raise ValueError(f'the copy differs from the original by {error:.1f} on average')
    with open(target[:-4] + '.jgw', 'w') as f:
        f.write(f'{t.a}\n{t.d}\n{t.b}\n{t.e}\n{t.c + t.a / 2}\n{t.f + t.e / 2}\n')
    os.replace(target + '.part', target)
    return f'empty {(rgb.max(2) == 0).mean() + (rgb.min(2) == 255).mean():.1%}, mean error {error:.1f}'


def one(folder, tile, name, done):
    key = f'{tile}_{name}'
    with lock:
        if key in done or sum(d['bytes'] for d in done.values()) > MAX_LOADED:
            return print('SKIPPED', key, 'done before' if key in done else 'LOADED TOO MUCH', flush=True)
    path = f'{folder}/{key}.' + ('tif' if name == 'newest' else 'zip')
    try:
        if name == 'newest':
            date, source = service_date(folder, tile), path
            if not os.path.exists(path):
                fetch.get(fetch.NEWEST % tile, path)
        else:
            page = fetch.HEIGHT[name]
            ids = {f['properties']['label']: f['properties']['id'] for f in fetch.features(page)[0]}
            if tile not in ids:
                return print('NO TILE', key, flush=True)
            fetch.fetch(page, ids[tile], path, *([name[6:]] if name.startswith('dop20_') else []))
            if not os.path.exists(path):
                return
            date, source = zip_date(path)
        target = f'{folder}/{tile}_{date or name + "_date-unknown"}_rgb.jpg'
        note = 'same flight as another file' if os.path.exists(target) else convert(source, tile, target)
        size = os.path.getsize(path)
    except Exception as e:   # keep the original, go on with the others
        return print('FAILED', key, repr(e), flush=True)
    with lock:
        done[key] = {'file': os.path.basename(target), 'bytes': size, 'note': note}
        with open(f'{folder}/done.json', 'w') as f:
            json.dump(done, f, indent=1)
    os.remove(path)
    print(os.path.basename(target), os.path.getsize(target), note, flush=True)


def tile(folder, label, names, done):
    for name in names:   # one after another: the server mixes flights of a tile that are asked for at the same time
        one(folder, label, name, done)


def main(folder, *wanted):
    os.makedirs(folder, exist_ok=True)
    done = {}
    if os.path.exists(f'{folder}/done.json'):
        with open(f'{folder}/done.json') as f:
            done = json.load(f)
    names = [n for n in fetch.HEIGHT if n.startswith('dop20')]
    for page in {fetch.HEIGHT[n] for n in names}:
        fetch.features(page)
    with ThreadPoolExecutor(3) as pool:   # few at a time, to be polite to the server
        for job in [pool.submit(tile, folder, t, [*names, 'newest'], done) for t in wanted]:
            job.result()


if __name__ == '__main__':
    main(*sys.argv[1:])
