"""Fetch the raw data for the company map into data/companies/ (not in Git, see docs/data.md).

python companies/fetch.py       needs: pip install pyarrow
python companies/fetch.py osm   OpenStreetMap as an independent check; reads about 175 GB of columns, takes about 15 minutes
Source: Overture Maps, release below. The release address changes monthly and old ones are taken down after about two months.
OpenStreetMap comes from the last Daylight release (v1.58, state of November 2024, ODbL) in a public bucket. Geofabrik and Overpass would be
newer, but refused connections from the cloud machine this was made on.
"""
import json, os, sys
from concurrent.futures import ThreadPoolExecutor
import pyarrow.compute as pc, pyarrow.dataset as ds, pyarrow.fs as fs, pyarrow.parquet as pq

RELEASE = '2026-12-16.0'
BOX = 10.90, 51.64, 11.17, 51.81  # west, south, east, north
OUT = 'data/companies'
kw = {}
if os.environ.get('HTTPS_PROXY'): kw['proxy_options'] = os.environ['HTTPS_PROXY']
if os.environ.get('SSL_CERT_FILE'): kw['tls_ca_file_path'] = os.environ['SSL_CERT_FILE']
S3 = fs.S3FileSystem(anonymous=True, region='us-west-2', **kw)

def get(a):
    theme, kind = a; f = pc.field; w, s, e, n = BOX
    d = ds.dataset(f'overturemaps-us-west-2/release/{RELEASE}/theme={theme}/type={kind}/', filesystem=S3, format='parquet')
    t = d.to_table(filter=(f('bbox', 'xmin') < e) & (f('bbox', 'xmax') > w) & (f('bbox', 'ymin') < n) & (f('bbox', 'ymax') > s))
    pq.write_table(t, f'{OUT}/{kind}.parquet'); return kind, t.num_rows

KEYS = 'shop', 'office', 'craft', 'healthcare', 'industrial', 'amenity', 'tourism', 'leisure'
def osm(info):
    f = pc.field; w, s, e, n = BOX; d = ds.dataset(info.path, filesystem=S3, format='parquet')
    t = d.to_table(columns=['id', 'created_at', 'tags', 'min_lon', 'min_lat', 'max_lon', 'max_lat'], filter=(f('min_lon') < e) & (f('max_lon') > w) & (f('min_lat') < n) & (f('max_lat') > s), batch_readahead=4, fragment_readahead=1)
    return [dict(id=r['id'], year=r['created_at'].year, x=(r['min_lon'] + r['max_lon']) / 2, y=(r['min_lat'] + r['max_lat']) / 2, tags=dict(r['tags'])) for r in t.to_pylist() if any(k in dict(r['tags']) for k in KEYS)]

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    if sys.argv[1:] == ['osm']:
        files = [i for k in ('node', 'way') for i in S3.get_file_info(fs.FileSelector(f'daylight-openstreetmap/parquet/osm_features/release=v1.58/type={k}'))]
        with ThreadPoolExecutor(3) as p: out = [r for part in p.map(osm, files) for r in part]
        json.dump(sorted(out, key=lambda r: r['id']), open(f'{OUT}/osm.json', 'w'), ensure_ascii=False); print('osm', len(out)); raise SystemExit
    with ThreadPoolExecutor(3) as p:
        for r in p.map(get, [('places', 'place'), ('divisions', 'division_area'), ('addresses', 'address')]): print(*r)
