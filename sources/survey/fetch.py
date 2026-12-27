"""Fetches open data of the state survey of Saxony-Anhalt for Thale.

    python3 fetch.py historic <folder> [east north [margin]]   aerial photos of 1944-1955 around a point (EPSG:25832)
    python3 fetch.py lod2     <folder> tile ...                3D buildings, CityGML
    python3 fetch.py height   <folder> tile ...                DGM1, DOM1, bDOM20, DOP20 of all free years, flight dates

A tile is a 2 km label such as 326405734. Only the standard library is needed. Finished files are kept, so a second
run continues. It stops before a folder passes LIMIT bytes.
Source: (c) GeoBasis-DE / LVermGeo ST, https://www.govdata.de/dl-de/by-2-0
The survey's servers reset connections from cloud containers (27 Dec 2026), so run this on an ordinary computer.
"""
import json, os, re, ssl, sys, time, urllib.request, zipfile
from concurrent.futures import ThreadPoolExecutor

LIMIT = 4_000_000_000
PORTAL = 'https://www.lvermgeo.sachsen-anhalt.de/de/'
WFS = ('https://geodatenportal.sachsen-anhalt.de/ows_lvermgeo_wfs_st_geobasis?SERVICE=WFS&VERSION=2.0.0&REQUEST=GetFeature'
       '&TYPENAMES=atkis_geobasis_bestand:%s&OUTPUTFORMAT=GEOJSON&BBOX=%d,%d,%d,%d,urn:ogc:def:crs:EPSG::25832')
NEWEST = 'https://www.geodatenportal.sachsen-anhalt.de/gfds_webshare/sec-download/LVermGeo/DOP20/%s.tif'
OLD = 'gdp-dop20-auswahl-historie.html'
HEIGHT = {'dgm1': 'gdp-dgm1.html', 'dom1': 'gdp-dom1.html', 'bdom20': 'gdp-bdom20.html', 'dop20': 'gdp-dop20-auswahl.html',
          'dop20_2018-2019': OLD, 'dop20_2016-2017': OLD, 'dop20_2014-2015': OLD}
CERTS = ssl.create_default_context(cafile='/etc/ssl/cert.pem' if sys.platform == 'darwin' else None)
pages = {}


def used(folder):
    return sum(os.path.getsize(os.path.join(d, f)) for d, _, fs in os.walk(folder) for f in fs)


def get(url, path=None):
    for attempt in range(4):
        try:
            with urllib.request.urlopen(url, timeout=120, context=CERTS) as r:
                if path is None:
                    return r.read().decode('utf-8', 'replace')
                want = int(r.headers.get('Content-Length') or 0)
                if used(os.path.dirname(path)) + want > LIMIT:
                    raise SystemExit(f'{path} ({want / 1e6:.0f} MB) would pass the size limit')
                with open(path + '.part', 'wb') as f:
                    while block := r.read(1 << 20):
                        f.write(block)
            if want and os.path.getsize(path + '.part') != want:
                raise OSError('download is incomplete')
            os.replace(path + '.part', path)
            return path
        except OSError:
            if attempt == 3:
                raise
            time.sleep(5 * (attempt + 1))


def features(page):
    """A selection page holds all its tiles or photos as GeoJSON, and the address that packs a download."""
    if page not in pages:
        text = get(PORTAL + page)
        start = text.index('{"type": "FeatureCollection"')
        found = json.JSONDecoder().raw_decode(text[start:])[0]['features']
        pages[page] = found, re.search(r"'(https://www\.lvermgeo[^']*/prepare/\?)'", text)[1]
    return pages[page]


def fetch(page, feature_id, path, cycle=None):
    if os.path.exists(path):
        return
    url = get(f'{features(page)[1]}items={feature_id}&format=zip' + (f'&dataCycles={cycle}' if cycle else '')).strip()
    if not url.startswith(PORTAL):
        print('NOT OFFERED', os.path.basename(path), url[:200], flush=True)
        return
    get(url, path)
    if not zipfile.is_zipfile(path):
        os.replace(path, path + '.bad')
        print('NOT A ZIP', path, flush=True)
        return
    print(os.path.basename(path), os.path.getsize(path), flush=True)


def historic(folder, east=640000, north=5734800, margin=1000):
    for year in (1944, 1945, 1946, 1953, 1955):
        page = f'gdp-diglss-alliiertenbefliegung-{year}.html'
        for f in features(page)[0]:
            ring = f['geometry']['coordinates'][0]
            xs, ys = [p[0] - 32e6 for p in ring], [p[1] for p in ring]
            if min(xs) < east + margin and max(xs) > east - margin and min(ys) < north + margin and max(ys) > north - margin:
                p = f['properties']
                yield page, p['id'], f"{folder}/{p['label'].removeprefix('ALLIIERTE_').replace('-', '_', 1)}.zip"


def tiles(folder, wanted, products):
    for name, page in products.items():
        ids = {f['properties']['label']: f['properties']['id'] for f in features(page)[0]}
        for t in wanted:
            if t not in ids:
                print('NO TILE', name, t, flush=True)
                continue
            yield page, ids[t], f'{folder}/{t}_{name}.zip', *([name[6:]] if name.startswith('dop20_') else [])


def main(what, folder, *rest):
    os.makedirs(folder, exist_ok=True)
    if what == 'historic':
        jobs = historic(folder, *map(float, rest))
    elif what == 'lod2':
        jobs = tiles(folder, rest, {'lod2': 'gdp-download-lod2.html'})
    else:
        for t in rest:
            x, y = int(t[2:5]) * 1000 + 1000, int(t[5:]) * 1000 + 1000
            for layer in ('truedop_kacheln', 'bdom_aktualitaet_zyklus'):   # flight dates
                get(WFS % (layer, x - 10, y - 10, x + 10, y + 10), f'{folder}/{t}_{layer}.json')
            path = f'{folder}/{t}_dop20_newest.tif'   # can be a year ahead of the selection page
            if not os.path.exists(path):
                get(NEWEST % t, path)
                print(os.path.basename(path), os.path.getsize(path), flush=True)
        jobs = tiles(folder, rest, HEIGHT)
    groups = {}   # by tile: the server mixes the files of one tile that are asked for at the same time
    for job in jobs:
        groups.setdefault(os.path.basename(job[2]).split('_')[0] if what == 'height' else job[2], []).append(job)
    with ThreadPoolExecutor(3) as pool:   # few at a time, to be polite to the server
        for done in [pool.submit(lambda group: [fetch(*j) for j in group], g) for g in groups.values()]:
            done.result()


if __name__ == '__main__':
    main(*sys.argv[1:])
