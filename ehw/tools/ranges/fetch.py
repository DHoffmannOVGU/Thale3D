# Fetches finds of plants and birds (GBIF), OpenStreetMap features (Overture Maps), tree heights (Meta/WRI) and tree species (DLR).
# Usage: python fetch.py <data folder>. Can be run again: finished parts are skipped.
import json,os,sys,time,urllib.parse,urllib.request,concurrent.futures as cf
import numpy as np,pyarrow.compute as pc,pyarrow.fs as fs,pyarrow.parquet as pq,rasterio
from rasterio.warp import transform_bounds
from rasterio.windows import from_bounds
from shapely import wkb
from shapely.geometry import mapping
D=sys.argv[1]+'/'; os.makedirs(D+'raw',exist_ok=True); done=lambda f:os.path.exists(D+f)

# finds: long downloads stall, so small pages with retries
API='https://api.gbif.org/v1/occurrence/search?'
BOX=dict(decimalLatitude='51.66,51.83',decimalLongitude='10.85,11.20',hasCoordinate='true',year='2000,2026')
KEEP='key species decimalLatitude decimalLongitude coordinateUncertaintyInMeters year datasetKey informationWithheld'.split()
INAT,OBS='50c9509d-22c7-4a22-a47d-8c48425ef4a7','8a863029-f435-446a-821e-275f4f641165'
SETS={'plants':dict(taxonKey=6,coordinateUncertaintyInMeters='0,250'),'birds_i':dict(taxonKey=212,datasetKey=INAT),'birds_o':dict(taxonKey=212,datasetKey=OBS)}
SETS.update({f'bird_{k}':dict(taxonKey=k) for k in (2495093,2481047,2481909,5229168)})
def get(q):
    for i in range(8):
        try: return json.load(urllib.request.urlopen(API+urllib.parse.urlencode(q),timeout=12))
        except Exception as e: err=e; time.sleep(.5+i)
    raise err
def page(name,q,o):
    f=f'raw/{name}_{o}.json'
    if not done(f): r=get({**q,'limit':300,'offset':o}); json.dump([{k:x.get(k) for k in KEEP} for x in r['results']],open(D+f,'w'))

# OpenStreetMap features via Overture Maps
B=(10.84,51.64,11.22,51.84); RELEASE='2026-12-16.0'
def osm(kind):
    if done(kind+'.geojson'): return
    s3=fs.S3FileSystem(anonymous=True,region='us-west-2',proxy_options=os.environ.get('HTTPS_PROXY')); base=f'overturemaps-us-west-2/release/{RELEASE}/theme=base/type={kind}'
    def one(p):
        f=pq.ParquetFile(s3.open_input_file(p)); md=f.metadata; col={md.schema.column(i).path:i for i in range(md.num_columns)}; out=[]
        for r in range(md.num_row_groups):
            st=lambda k:md.row_group(r).column(col['bbox.'+k]).statistics
            if not(st('xmin').min<=B[2] and st('xmax').max>=B[0] and st('ymin').min<=B[3] and st('ymax').max>=B[1]): continue
            t=f.read_row_group(r,columns=['geometry','bbox','names','subtype','class']); b=t['bbox'].combine_chunks()
            m=pc.and_(pc.and_(pc.less_equal(b.field('xmin'),B[2]),pc.greater_equal(b.field('xmax'),B[0])),pc.and_(pc.less_equal(b.field('ymin'),B[3]),pc.greater_equal(b.field('ymax'),B[1])))
            for q in t.filter(m).to_pylist(): out.append({'type':'Feature','geometry':mapping(wkb.loads(q['geometry'])),'properties':{'names':(q['names'] or {}).get('primary'),'subtype':q['subtype'],'class':q['class']}})
        return out
    files=[i.path for i in s3.get_file_info(fs.FileSelector(base)) if i.path.endswith('.parquet')]
    with cf.ThreadPoolExecutor(24) as e: json.dump({'type':'FeatureCollection','features':[x for r in e.map(one,files) for x in r]},open(D+kind+'.geojson','w'))

os.environ.update(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR',CPL_VSIL_CURL_ALLOWED_EXTENSIONS='.tif')
def canopy():
    if done('chm.npz'): return
    r=rasterio.open('/vsicurl/https://dataforgood-fb-data.s3.amazonaws.com/forests/v1/alsgedi_global_v6_float/chm/120203113.tif')
    b=transform_bounds('EPSG:4326',r.crs,10.87,51.67,11.18,51.82); w=from_bounds(*b,r.transform)
    np.savez_compressed(D+'chm',a=r.read(1,window=w,out_shape=(int(w.height/8),int(w.width/8)),resampling=rasterio.enums.Resampling.average),b=b)
def trees():
    if done('dlr.npz'): return
    r=rasterio.open('/vsicurl/https://download.geoservice.dlr.de/TREE_SPECIES_DE/files/treespecies_de_2022.tif')
    w=from_bounds(*transform_bounds(4326,r.crs,10.86,51.66,11.19,51.83),r.transform).round_offsets().round_lengths()
    np.savez_compressed(D+'dlr',a=r.read(1,window=w),t=np.array(r.window_transform(w))[:6],crs=str(r.crs))

with cf.ThreadPoolExecutor(8) as p:
    jobs=[p.submit(canopy),p.submit(trees),p.submit(osm,'water'),p.submit(osm,'land')]
    for name,q in SETS.items():
        q={**q,**BOX}; n=get({**q,'limit':0})['count']; print(name,n); jobs+=[p.submit(page,name,q,o) for o in range(0,n,300)]
    for j in jobs: j.result()
