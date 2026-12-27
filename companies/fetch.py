"""Fetch the raw data for the company map into data/companies/ (not in Git, see docs/data.md).

python companies/fetch.py       needs: pip install pyarrow
Source: Overture Maps, release below. The release address changes monthly and old ones are taken down after about two months.
"""
import os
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

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    with ThreadPoolExecutor(3) as p:
        for r in p.map(get, [('places', 'place'), ('divisions', 'division_area'), ('addresses', 'address')]): print(*r)
