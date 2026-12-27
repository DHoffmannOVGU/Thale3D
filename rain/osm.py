# OpenStreetMap features around Thale, via Overture Maps on S3
import os; D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../data/rain/')
os.makedirs(D,exist_ok=True)
import json,os,sys,concurrent.futures as cf,pyarrow.fs as fs,pyarrow.parquet as pq,pyarrow.compute as pc
from shapely import wkb; from shapely.geometry import mapping
B=(10.955,51.695,11.13,51.785); s3=fs.S3FileSystem(anonymous=True,region='us-west-2',proxy_options=os.environ.get('HTTPS_PROXY'))
def run(th,ty,cols):
    base=f'overturemaps-us-west-2/release/2026-12-16.0/theme={th}/type={ty}'
    def one(p):
        f=pq.ParquetFile(s3.open_input_file(p)); md=f.metadata; idx={md.schema.column(i).path:i for i in range(md.num_columns)}; out=[]
        for r in range(md.num_row_groups):
            rg=md.row_group(r); st=lambda k:rg.column(idx['bbox.'+k]).statistics
            if not(st('xmin').min<=B[2] and st('xmax').max>=B[0] and st('ymin').min<=B[3] and st('ymax').max>=B[1]): continue
            t=f.read_row_group(r,columns=['geometry','bbox']+cols); b=t['bbox'].combine_chunks()
            m=pc.and_(pc.and_(pc.less_equal(b.field('xmin'),B[2]),pc.greater_equal(b.field('xmax'),B[0])),pc.and_(pc.less_equal(b.field('ymin'),B[3]),pc.greater_equal(b.field('ymax'),B[1])))
            for q in t.filter(m).to_pylist():
                g=mapping(wkb.loads(q.pop('geometry'))); q.pop('bbox'); q['names']=(q.get('names') or {}).get('primary'); out.append({'type':'Feature','geometry':g,'properties':q})
        return out
    fl=[i.path for i in s3.get_file_info(fs.FileSelector(base)) if i.path.endswith('.parquet')]
    with cf.ThreadPoolExecutor(24) as e: res=[x for r in e.map(one,fl) for x in r]
    json.dump({'type':'FeatureCollection','features':res},open(D+ty+'.geojson','w'),default=str); print(ty,len(res)); return res
for th,ty,cols in (('base','water',['names','subtype','class','level','source_tags']),('transportation','segment',['names','subtype','class','road_flags','rail_flags']),('base','land_use',['names','subtype','class']),('base','land',['names','subtype','class']),('buildings','building',['names','class','height','num_floors'])): run(th,ty,cols)
