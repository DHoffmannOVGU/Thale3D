"""Fetches open data on Thale and reduces it to small result files.

    python3 fetch.py photos | sun | rain | storms | air | emissions     (or: all)

Raw files go to data/raw/ (ignored by Git), results to sources/results/. Finished downloads are kept.
Needs numpy and pyproj. Sources, licences and limits: README.md in this folder.
"""
import collections, csv, gzip, io, json, math, os, re, sys, tarfile, time, urllib.request, zipfile

LAT, LON = 51.7456, 11.0283            # the ironworks, the origin of the 3D model
HERE = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(HERE, '..', 'data', 'raw', 'sources')
OUT = os.path.join(HERE, 'results')
CDC = 'https://opendata.dwd.de/climate_environment/CDC/'
UBA = 'https://luftdaten.umweltbundesamt.de/api-proxy/'
IIIF = 'https://iiif.deutsche-digitale-bibliothek.de/image/2/%s/full/full/0/default.jpg'
PRTR = 'https://thru.de/wp-content/uploads/2026/03/CSV_PRTR-Exprot_2007-2024_2026-03-20.zip'

# Landesarchiv NRW, RW 0229 (Hansa Luftbild), CC BY-SA 4.0: number, date, what it shows, image id
PHOTOS = [
    ('19278', '1927-06-01', 'town, Bode weir and bridge, freight yard', 'd7b37800-0a34-410f-8436-19460a8bfd8e'),
    ('19279', '1927-06-01', 'hotel in the forest, probably near the Rosstrappe', 'c07ab830-e5f8-433d-8233-f9e086f5be35'),
    ('19280', '1927-06-01', 'buildings on a cliff, probably Hexentanzplatz', 'e8587cda-86d5-40ea-91f5-1b28365302b8'),
    ('19281', '1927-06-01', 'Hexentanzplatz, same building as in 26858', '0eb1aeb6-2fb4-4f4b-9b0a-fdb900d0b646'),
    ('26648', '1929-07', 'hotel in the forest, probably near the Rosstrappe', 'e276d76c-2394-4667-9453-52c62144794d'),
    ('26849', '1929-08', 'church in the park and houses around it', 'a674a160-b002-420c-875f-76dc6381491d'),
    ('26851', '1929-08', 'Bode gorge, town in the distance', '811445db-aca4-4411-9b79-2f376125b976'),
    ('26853', '1929-08', 'gorge and the same hotel', 'cba1fcba-d1e9-4ef4-b59c-c8e072ae9f0e'),
    ('26854', '1929-08', 'hotel in the forest, probably near the Rosstrappe', 'c3798635-6ac4-49a5-aec2-7aa681e7668c'),
    ('26855', '1929-08', 'hotel in the forest, probably near the Rosstrappe', 'd18ff571-2691-466f-9b06-9854d75d16ec'),
    ('26856', '1929-08', 'hotel in the forest, probably near the Rosstrappe', 'f0396e0b-6aa3-4282-a95a-1b051a090f99'),
    ('26858', '1929-08', 'Hexentanzplatz', 'e325f3f2-7a45-442e-97a7-644c18b00ab3'),
    ('26860', '1929-08', 'Hexentanzplatz', '416a2b31-20d9-42e4-9df1-cdf3a34752a3'),
]
AIR = {'1785': 'Friedrichsbrunn', '1751': 'Halberstadt', '1726': 'Wernigerode', '1749': 'Brocken'}
RAIN = {'05021': 'Thale', '03456': 'Neinstedt', '00113': 'Altenbrak-Todtenrode', '01488': 'Friedrichsbrunn'}
STORMS = {'20220907': '2022/YW2017.002_202209.tar', '20230622': '2023/YW2017.002_202306.tar'}


def get(url, span=None):
    """The servers drop some connections, so try again a few times."""
    for attempt in range(8):
        try:
            head = {'User-Agent': 'Mozilla/5.0 (compatible; open-data-script)'}
            if span:
                head['Range'] = 'bytes=%d-%d' % span
            with urllib.request.urlopen(urllib.request.Request(url, headers=head), timeout=90) as r:
                return r.read()
        except OSError:
            if attempt == 7:
                raise
            time.sleep(2)


def keep(url, name):
    path = os.path.join(RAW, name)
    if not os.path.exists(path):
        os.makedirs(os.path.dirname(path), exist_ok=True)
        data = get(url)
        with open(path + '.part', 'wb') as f:
            f.write(data)
        os.replace(path + '.part', path)
    return path


def save(name, data):
    os.makedirs(OUT, exist_ok=True)
    with open(os.path.join(OUT, name), 'w') as f:
        json.dump(data, f, ensure_ascii=False, indent=1)
    print('wrote', name)


def station(kind, folder, prefix, num):
    index = os.path.join(RAW, 'dwd', kind + '.html')
    keep(CDC + folder, 'dwd/' + kind + '.html')
    name = re.search(prefix + '_' + num + r'_[^"]*?hist\.zip', open(index).read())[0]
    z = zipfile.ZipFile(keep(CDC + folder + name, 'dwd/' + name))
    text = z.read(next(n for n in z.namelist() if n.startswith('produkt'))).decode('latin1')
    rows = [[c.strip() for c in r] for r in csv.reader(io.StringIO(text), delimiter=';')]
    return [dict(zip(rows[0], r)) for r in rows[1:]]


def grid_cell(text):
    """Value of a 1 km weather service grid (Gauss-Krueger zone 3) at the works."""
    from pyproj import Transformer
    head, rows = {}, []
    for line in text.splitlines():
        p = line.split()
        if len(p) == 2 and re.match('(?i)ncols|nrows|xll|yll|cellsize|nodata', p[0]):
            head[p[0].lower()[:9]] = float(p[1])
        elif len(p) > 100:
            rows.append(p)
    x, y = Transformer.from_crs(4326, 31467, always_xy=True).transform(LON, LAT)
    col = int((x - head['xllcorner'[:9]]) / head['cellsize'])
    row = len(rows) - 1 - int((y - head['yllcorner'[:9]]) / head['cellsize'])
    return float(rows[row][col])


def photos():
    for num, date, shows, image in PHOTOS:
        keep(IIIF % image, 'aerial-1927-1929/%s.jpg' % num)
    print(len(PHOTOS), 'photos in data/raw/sources/aerial-1927-1929')


def sun():
    folder = 'grids_germany/annual/radiation_global/'
    names = re.findall(r'grids_germany_annual_radiation_global_(\d{4})\.zip', get(CDC + folder).decode())
    years = {}
    for y in sorted(set(names)):
        z = zipfile.ZipFile(keep(CDC + folder + 'grids_germany_annual_radiation_global_%s.zip' % y, 'dwd/glob_%s.zip' % y))
        years[y] = round(grid_cell(z.read(next(n for n in z.namelist() if n.endswith('.asc'))).decode('latin1')))
    z = zipfile.ZipFile(keep(CDC + 'grids_germany/multi_annual/radiation_global/grids_germany_multi_annual_radiation_global_1991_2020.zip', 'dwd/glob_mean.zip'))
    mean = round(grid_cell(z.read(z.namelist()[0]).decode('latin1')))
    f = keep(CDC + 'grids_germany/multi_annual/sunshine_duration/grids_germany_multi_annual_sunshine_duration_1991-2020_17.asc.gz', 'dwd/sun.asc.gz')
    save('sun.json', {'source': 'Deutscher Wetterdienst, 1 km grids, cell of the ironworks',
                      'global_radiation_kwh_m2_mean_1991_2020': mean,
                      'sunshine_hours_mean_1991_2020': round(grid_cell(gzip.open(f).read().decode('latin1'))),
                      'global_radiation_kwh_m2_by_year': years})


def rain():
    out = {'source': 'Deutscher Wetterdienst, daily station records; day = 24 h to 6 UTC next day', 'stations': {}}
    for num, name in RAIN.items():
        rows = station('rr', 'observations_germany/climate/daily/more_precip/historical/', 'tageswerte_RR', num)
        good = [(float(r['RS']), r['MESS_DATUM']) for r in rows if float(r['RS']) >= 0]
        year = collections.defaultdict(list)
        for mm, d in good:
            year[d[:4]].append(mm)
        full = {y: round(sum(v)) for y, v in year.items() if len(v) >= 360}
        out['stations'][name] = {'id': num, 'from': good[0][1], 'to': good[-1][1], 'complete_years': len(full),
                                 'mean_mm_per_year': round(sum(full.values()) / len(full)),
                                 'wettest_days_mm': [[d, mm] for mm, d in sorted(good)[:-6:-1]]}
    save('rain-stations.json', out)

    base = 'grids_germany/return_periods/precipitation/KOSTRA/KOSTRA_DWD_2020/tab/StatRR_KOSTRA-DWD-2020_D%05d.csv.zip'
    table = {}
    for minutes in (5, 10, 15, 20, 30, 45, 60, 90, 120, 180, 240, 360, 540, 720, 1080, 1440, 2880, 4320):
        z = zipfile.ZipFile(keep(CDC + base % minutes, 'dwd/kostra_%05d.zip' % minutes))
        for r in csv.DictReader(io.StringIO(z.read(z.namelist()[0]).decode('latin1')), delimiter=';'):
            if r['INDEX_RC'] == '123158':
                table[minutes] = {str(int(k[3:6])): float(v.replace(',', '.')) for k, v in r.items() if k.startswith('HN_')}
    save('heavy-rain-kostra-2020.json', {'source': 'Deutscher Wetterdienst, KOSTRA-DWD-2020, cell 123158 (Thale)',
                                         'unit': 'mm by duration in minutes and return period in years', 'mm': table})


def storms():
    """5-minute radar rain on a 1 km grid around Thale for two storms with mudslides in the Bode gorge."""
    import numpy as np
    from pyproj import CRS, Transformer
    crs = CRS.from_proj4('+proj=stere +lat_0=90 +lat_ts=60 +lon_0=10 +a=6370040 +b=6370040 +units=m +no_defs')
    x, y = Transformer.from_crs(4326, crs, always_xy=True).transform(LON, LAT)
    x0, y0, n = -443462, -4758645, 12      # lower left corner of the 1100 x 900 km grid; 12 km each way
    row, col = int((y - y0) // 1000), int((x - x0) // 1000)
    back = Transformer.from_crs(crs, 4326, always_xy=True)
    lonlat = [[[round(v, 4) for v in back.transform(x0 + (c + .5) * 1000, y0 + (r + .5) * 1000)]
               for c in range(col - n, col + n + 1)] for r in range(row - n, row + n + 1)]
    for day, name in STORMS.items():
        path = os.path.join(RAW, 'dwd', day + '.tar.gz')
        if not os.path.exists(path):
            url, pos = CDC + 'grids_germany/5_minutes/radolan/reproc/2017_002/bin/' + name, 0
            while True:                    # walk the monthly archive (0.5 GB) and take one day only
                head = get(url, (pos, pos + 511))
                label, size = head[:100].rstrip(b'\0').decode(), int(head[124:136].rstrip(b'\0 ') or b'0', 8)
                if not label:
                    raise SystemExit(day + ' not found')
                if day in label:
                    os.makedirs(os.path.dirname(path), exist_ok=True)
                    data = get(url, (pos + 512, pos + 511 + size))
                    open(path, 'wb').write(data)
                    break
                pos += 512 + (size + 511) // 512 * 512
        steps = {}
        with tarfile.open(path) as tar:
            for m in tar:
                d = tar.extractfile(m).read()
                v = np.frombuffer(d[d.index(b'\x03') + 1:], '<u2').reshape(1100, 900)[row - n:row + n + 1, col - n:col + n + 1]
                if (v & 0x2000).any():
                    print('missing cells', m.name)
                mm = np.where(v & 0x2000, 0, v & 0xfff)            # 0.01 mm
                if mm.any():
                    steps[m.name.split('-')[2]] = mm.tolist()
        steps = dict(sorted(steps.items()))
        total = sum(np.array(s) for s in steps.values()) / 100
        print(day, 'works %.1f mm, highest within 12 km %.1f mm' % (total[n, n], total.max()), 'at', lonlat[int(total.argmax()) // (2 * n + 1)][int(total.argmax()) % (2 * n + 1)])
        os.makedirs(OUT, exist_ok=True)
        with open(os.path.join(OUT, 'storm-%s.json' % day), 'w') as f:
            json.dump({'source': 'Deutscher Wetterdienst, RADKLIM YW 2017.002, clipped',
                       'unit': '0.01 mm in 5 minutes; key = UTC time yymmddhhmm; rows from south to north',
                       'cell_centres_lon_lat': lonlat, 'steps': steps}, f, separators=(',', ':'))


def air():
    out = {'source': 'Umweltbundesamt mit Daten der Messnetze der Länder und des Bundes', 'unit': 'µg/m³, yearly mean', 'stations': {n: {} for n in AIR.values()}}
    for comp, label in ((1, 'PM10'), (9, 'PM2.5'), (5, 'NO2')):
        for year in range(2016, 2026):
            data = json.loads(get(UBA + 'annualbalances/json?component=%d&year=%d&lang=de' % (comp, year)))['data']
            for r in data.values() if isinstance(data, dict) else data:
                if str(r[0]) in AIR and r[1] is not None:
                    out['stations'][AIR[str(r[0])]].setdefault(label, {})[year] = float(r[1])
    save('air.json', out)


def emissions():
    z, seen = zipfile.ZipFile(keep(PRTR, 'prtr.zip')), {}
    for name in z.namelist():
        for r in csv.DictReader(io.TextIOWrapper(z.open(name), 'utf-8-sig', errors='replace'), delimiter=';'):
            try:
                la, lo = (float(r['Koordinaten_geo_%s_ETRS89' % k].replace(',', '.')) for k in ('lat', 'long'))
            except ValueError:
                continue
            km = math.hypot((la - LAT) * 111.2, (lo - LON) * 68.9)
            if km < 10:
                what = r.get('Schadstoff') or 'waste, ' + r['Abfallart'].replace('nicht gefaehrlich', 'not hazardous').replace('gefaehrlich', 'hazardous')
                e = seen.setdefault((r['Name_Betrieb'].strip(), round(km, 1), r.get('Kompartiment') or 'waste', what), {})
                amount = r.get('Schadstoffmenge_(kg/Jahr)') or r.get('Abfallmenge_(Tonne/Jahr)') or '0'
                e[r['Berichtsjahr']] = round(e.get(r['Berichtsjahr'], 0) + float(amount.replace(',', '.')), 2)
    save('emissions-register.json', {'source': 'Umweltbundesamt, PRTR 2007-2024 (thru.de)', 'unit': 'kg a year for releases, tonnes a year for waste',
                                     'sites': [dict(zip(('name', 'km_from_works', 'to', 'what'), k), by_year=v) for k, v in sorted(seen.items())]})


if __name__ == '__main__':
    jobs = dict(photos=photos, sun=sun, rain=rain, storms=storms, air=air, emissions=emissions)
    for a in sys.argv[1:] or [sys.exit(__doc__)]:
        for j in jobs if a == 'all' else [a]:
            jobs[j]()
