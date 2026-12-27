"""Fetches the raw data for the hiking trails into <data folder>. Usage: python fetch.py <data folder>
Needs: pip install osmium pyarrow pmtiles pillow numpy

Marked trails are route relations in OpenStreetMap. Overpass and Geofabrik refused connections from the cloud machine this was made on, so the
relations are read from the weekly planet file in the public bucket osm-pds: they fill its last gigabyte, whose start is found by bisection.
Their ways come from Overture Maps, which keeps the OpenStreetMap number of each way. Heights: laser scan via Mapterhorn."""
import io, json, math, os, re, struct, sys, urllib.request, zlib
from concurrent.futures import ThreadPoolExecutor
import numpy as np, osmium, pyarrow.compute as pc, pyarrow.dataset as ds, pyarrow.fs as fs, pyarrow.parquet as pq
from PIL import Image
from pmtiles.reader import Reader

D = sys.argv[1].rstrip('/') + '/'; os.makedirs(D, exist_ok=True)
RELEASE, BOX = '2026-12-16.0', (10.84, 51.64, 11.22, 51.86)  # Overture release; west, south, east, north
PLANET = 'https://osm-pds.s3.amazonaws.com/planet-latest.osm.pbf'

def part(url, a, n):
    for k in range(4):
        try: return urllib.request.urlopen(urllib.request.Request(url, headers={'Range': f'bytes={a}-{a + n - 1}', 'User-Agent': 'pmtiles'}), timeout=120).read()
        except Exception:
            if k == 3: raise

# ---------- ways, viewpoints, rocks and the outline of the town ----------
def overture():
    kw = {}
    if os.environ.get('HTTPS_PROXY'): kw['proxy_options'] = os.environ['HTTPS_PROXY']
    if os.environ.get('SSL_CERT_FILE'): kw['tls_ca_file_path'] = os.environ['SSL_CERT_FILE']
    s3 = fs.S3FileSystem(anonymous=True, region='us-west-2', **kw); f = pc.field; w, s, e, n = BOX
    def get(a):
        d = ds.dataset(f'overturemaps-us-west-2/release/{RELEASE}/theme={a[0]}/type={a[1]}/', filesystem=s3, format='parquet')
        t = d.to_table(filter=(f('bbox', 'xmin') < e) & (f('bbox', 'xmax') > w) & (f('bbox', 'ymin') < n) & (f('bbox', 'ymax') > s)); pq.write_table(t, D + a[1] + '.parquet'); print(a[1], t.num_rows)
    with ThreadPoolExecutor(4) as p: list(p.map(get, [('transportation', 'segment'), ('base', 'infrastructure'), ('base', 'land'), ('divisions', 'division_area')]))

# ---------- relations: the protocol buffers of the planet file, read just far enough ----------
def num(b, p):
    r = s = 0
    while True:
        c = b[p]; p += 1; r |= (c & 127) << s; s += 7
        if c < 128: return r, p
def fields(b):
    p = 0
    while p < len(b):
        t, p = num(b, p); v, p = num(b, p)
        if t & 7 == 2: yield t >> 3, b[p:p + v]; p += v
        else: yield t >> 3, v
def block(at, size):  # the next block of data after a position: where its header begins, where the data begins, its length
    for w in (300_000, 3_000_000, 20_000_000):
        b = part(PLANET, at, min(w, size - at))
        for m in re.finditer(b'\x0a\x07OSMData', b):
            i = m.start() - 4
            if i < 0 or (h := struct.unpack('>I', b[i:i + 4])[0]) > 64: continue
            return at + i, at + i + 4 + h, dict(fields(b[i + 4:i + 4 + h]))[3]
def holds(at, size):  # 2 nodes, 3 ways, 4 relations
    _, a, n = block(at, size); raw = zlib.decompress(dict(fields(part(PLANET, a, n)))[3]); return next(v[0] >> 3 for k, v in fields(raw) if k == 2)
def relations():
    size = int(urllib.request.urlopen(urllib.request.Request(PLANET, method='HEAD')).headers['Content-Length']); lo, hi = int(size * .9), size - 3_000_000
    while hi - lo > 200_000: mid = (lo + hi) // 2; lo, hi = (lo, mid) if holds(mid, size) == 4 else (mid, hi)
    start = block(lo, size)[0]; h = struct.unpack('>I', part(PLANET, 0, 4))[0]; head = part(PLANET, 0, 4 + h + dict(fields(part(PLANET, 4, h)))[3]); step = 32_000_000
    with open(D + 'relations.osm.pbf', 'wb') as o, ThreadPoolExecutor(6) as p:
        o.write(head)
        for b in p.map(lambda a: part(PLANET, a, min(step, size - a)), range(start, size, step)): o.write(b)
    ours = {int(m[1]) for r in pq.read_table(D + 'segment.parquet', columns=['sources']).to_pylist() for s in r['sources'] if (m := re.match(r'w(\d+)@', s['record_id'] or ''))}; out = []
    for r in osmium.FileProcessor(D + 'relations.osm.pbf', osmium.osm.RELATION).with_filter(osmium.filter.KeyFilter('route')):
        if r.tags.get('route') in ('hiking', 'foot') and any(m.type == 'w' and m.ref in ours for m in r.members): out.append({'id': r.id, 'changed': str(r.timestamp)[:10], 'tags': dict(r.tags), 'ways': [(m.ref, m.role) for m in r.members if m.type == 'w']})
    json.dump(out, open(D + 'routes.json', 'w'), ensure_ascii=False); print('trails', len(out))

# ---------- heights ----------
def heights(z=14):
    u = 'https://download.mapterhorn.com/6-33-21.pmtiles'; r = Reader(lambda a, n: part(u, a, n)); n = 2 ** z; w, s, e, t = BOX
    X = lambda lo: int((lo + 180) / 360 * n); Y = lambda la: int((1 - math.asinh(math.tan(math.radians(la))) / math.pi) / 2 * n); x0, x1, y0, y1 = X(w), X(e), Y(t), Y(s); r.header()
    def one(q):
        b = r.get(z, *q); a = np.array(Image.open(io.BytesIO(b)).convert('RGB')).astype(np.float32) if b else None; return q, a if a is None else a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768
    with ThreadPoolExecutor(12) as p: tiles = list(p.map(one, [(x, y) for x in range(x0, x1 + 1) for y in range(y0, y1 + 1)]))
    k = next(a.shape[0] for _, a in tiles if a is not None); A = np.full(((y1 - y0 + 1) * k, (x1 - x0 + 1) * k), np.nan, np.float32)
    for (x, y), a in tiles:
        if a is not None: A[(y - y0) * k:(y - y0 + 1) * k, (x - x0) * k:(x - x0 + 1) * k] = a
    np.savez(D + 'heights.npz', a=A, z=z, x0=x0, y0=y0, s=k); print('heights', A.shape, np.nanmin(A), np.nanmax(A), 'empty', np.isnan(A).mean())

if __name__ == '__main__': overture(); relations(); heights()
