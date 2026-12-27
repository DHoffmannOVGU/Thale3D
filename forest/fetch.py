"""Fetches the state survey's open data for one or more 2 km tiles.

    python3 fetch.py <folder> [tile ...]        default tile: 326385732 (Bode gorge, Hexentanzplatz, Rosstrappe)

Only the standard library is needed. Finished files are kept, so a second run continues.
Source: (c) GeoBasis-DE / LVermGeo ST, https://www.govdata.de/dl-de/by-2-0
The survey's servers reset connections from Claude's cloud containers (27 Dec 2026), so run this on an ordinary computer.
"""
import json, os, re, ssl, sys, time, urllib.request, zipfile

PORTAL = 'https://www.lvermgeo.sachsen-anhalt.de/de/'
ATOM = 'https://www.geodatenportal.sachsen-anhalt.de/gfds_webshare/sec-download/LVermGeo/DOP20/%s.tif'
WFS = ('https://geodatenportal.sachsen-anhalt.de/ows_lvermgeo_wfs_st_geobasis?SERVICE=WFS&VERSION=2.0.0&REQUEST=GetFeature'
       '&TYPENAMES=atkis_geobasis_bestand:%s&OUTPUTFORMAT=GEOJSON&BBOX=%d,%d,%d,%d,urn:ogc:def:crs:EPSG::25832')
# name: (page with the tile numbers, download module)
PRODUCTS = {
    'dgm1': ('gdp-dgm1.html', '2,2913,501'),            # ground, 1 m
    'bdom20': ('gdp-bdom20.html', '4,1974,501'),        # surface from aerial images, 0.2 m
    'dop20': ('gdp-dop20-auswahl.html', '4,1962,501'),  # aerial image, colour and infrared
}
HISTORY = ('gdp-dop20-auswahl-historie.html', '4,1963,501')
for period in ('2018-2019', '2016-2017', '2014-2015'):
    PRODUCTS['dop20_' + period] = HISTORY
# Python from python.org on a Mac comes without root certificates; the system's list is used then
CERTS = ssl.create_default_context(cafile='/etc/ssl/cert.pem' if sys.platform == 'darwin' else None)


def get(url, path=None):
    for attempt in range(4):
        try:
            with urllib.request.urlopen(url, timeout=120, context=CERTS) as r:
                if path is None:
                    return r.read().decode('utf-8', 'replace')
                want = int(r.headers.get('Content-Length') or 0)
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


def tile_ids(page):
    """The page holds every tile as GeoJSON with an internal id and a label such as 326385732."""
    page = page.replace('&quot;', '"').replace('\\"', '"')
    out = {}
    for props in re.findall(r'"properties"\s*:\s*(\{[^{}]*\})', page):
        p = json.loads(props)
        if p.get('label') and p.get('id'):
            out[str(p['label'])] = str(p['id'])
    return out


def main(folder, tiles):
    os.makedirs(folder, exist_ok=True)
    for t in tiles:
        x, y = int(t[2:5]) * 1000 + 1000, int(t[5:]) * 1000 + 1000
        for layer in ('truedop_kacheln', 'bdom_aktualitaet_zyklus'):   # flight dates
            path = f'{folder}/{t}_{layer}.json'
            if not os.path.exists(path):
                get(WFS % (layer, x - 10, y - 10, x + 10, y + 10), path)
        path = f'{folder}/{t}_dop20_newest.tif'
        if not os.path.exists(path):
            print('newest aerial image', t, flush=True)
            get(ATOM % t, path)
    for name, (page, module) in PRODUCTS.items():
        todo = [t for t in tiles if not os.path.exists(f'{folder}/{t}_{name}.zip')]
        if not todo:
            continue
        ids = tile_ids(get(PORTAL + page))
        cycle = '&dataCycles=' + name[6:] if name.startswith('dop20_') else ''
        for t in todo:
            print(name, t, flush=True)
            url = get(f'{PORTAL}mod/{module}/ajax/1/prepare/?items={ids[t]}&format=zip{cycle}').strip()
            if not url.startswith(PORTAL):
                raise SystemExit(f'unexpected answer for {name} {t}: {url[:200]}')
            path = get(url, f'{folder}/{t}_{name}.zip')
            with zipfile.ZipFile(path) as z:
                for m in z.namelist():
                    if m.endswith('.meta'):
                        print(z.read(m).decode('latin-1'))


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2:] or ['326385732'])
