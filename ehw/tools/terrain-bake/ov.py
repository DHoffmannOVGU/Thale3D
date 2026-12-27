import sys,json,concurrent.futures as cf, pyarrow.fs as fs, pyarrow.parquet as pq, pyarrow.compute as pc, os
from shapely import wkb
from shapely.geometry import mapping
B=tuple(map(float,os.environ['BOX'].split(','))) if 'BOX' in os.environ else (10.955,51.695,11.11,51.785)
s3=fs.S3FileSystem(anonymous=True,region='us-west-2',proxy_options=os.environ.get('HTTPS_PROXY'),tls_ca_file_path=os.path.expanduser('~/.ccr/ca-bundle.crt')) if 'tls_ca_file_path' in fs.S3FileSystem.__init__.__doc__ or 0 else fs.S3FileSystem(anonymous=True,region='us-west-2',proxy_options=os.environ.get('HTTPS_PROXY'))
def one(p):
    f=pq.ParquetFile(s3.open_input_file(p)); md=f.metadata; idx={md.schema.column(i).path:i for i in range(md.num_columns)}
    g=[]
    for r in range(md.num_row_groups):
        rg=md.row_group(r); st=lambda k:rg.column(idx['bbox.'+k]).statistics
        if st('xmin').min<=B[2] and st('xmax').max>=B[0] and st('ymin').min<=B[3] and st('ymax').max>=B[1]: g.append(r)
    out=[]
    for r in g:
        cols=[c for c in os.environ.get('MORE','').split(',')+['geometry','bbox','names','subtype','class','subclass','road_surface','road_flags','width_rules','surface','height','num_floors','sources'] if c in f.schema_arrow.names]
        t=f.read_row_group(r,columns=cols); b=t['bbox'].combine_chunks()
        m=pc.and_(pc.and_(pc.less_equal(b.field('xmin'),B[2]),pc.greater_equal(b.field('xmax'),B[0])),pc.and_(pc.less_equal(b.field('ymin'),B[3]),pc.greater_equal(b.field('ymax'),B[1])))
        for q in t.filter(m).to_pylist():
            geo=mapping(wkb.loads(q.pop('geometry'))); q.pop('bbox'); q['names']=(q.get('names') or {}).get('primary'); q['sources']=[s['dataset'] for s in q.get('sources') or []]; out.append({'type':'Feature','geometry':geo,'properties':q})
    return out
th,ty=sys.argv[1:3]; base=f'overturemaps-us-west-2/release/2026-12-16.0/theme={th}/type={ty}'
fl=[i.path for i in s3.get_file_info(fs.FileSelector(base)) if i.path.endswith('.parquet')]
with cf.ThreadPoolExecutor(24) as ex: res=[x for r in ex.map(one,fl) for x in r]
json.dump({'type':'FeatureCollection','features':res},open(ty+'.geojson','w'),default=str); print(ty,len(fl),len(res))
