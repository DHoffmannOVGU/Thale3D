import sys,os,rasterio,numpy as np
from rasterio.windows import from_bounds
os.environ.update(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR',CPL_VSIL_CURL_ALLOWED_EXTENSIONS='.tif',CURL_CA_BUNDLE=os.path.expanduser('~/.ccr/ca-bundle.crt'))
k=sys.argv[1]; D=os.path.expanduser('~/dem/')
wc='/vsicurl/https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_N51E009_Map.tif'
ch='/vsicurl/https://dataforgood-fb-data.s3.amazonaws.com/forests/v1/alsgedi_global_v6_float/chm/120203113.tif'
def rd(u,b,shape,rs,name):
    r=rasterio.open(u)
    if r.crs.to_epsg()!=4326:
        from rasterio.warp import transform_bounds; b=transform_bounds('EPSG:4326',r.crs,*b)
    w=from_bounds(*b,r.transform); print(name,r.crs,r.res,w)
    if shape is None: shape=(int(w.height),int(w.width))
    a=r.read(1,window=w,out_shape=shape,resampling=rs); np.savez_compressed(D+name,a=a,b=b); print(a.shape,a.dtype,np.unique(a)[:14])
from rasterio.enums import Resampling as R
if k=='near': rd(wc,(10.96,51.70,11.10,51.79),None,R.nearest,'wc_near')
if k=='mid': rd(wc,(10.80,51.60,11.27,51.89),(3480//3,5640//3),R.nearest,'wc_mid')
if k=='far': rd(wc,(10.2,51.2,11.85,52.3),(2200,3300),R.nearest,'wc_far')
if k=='chm': rd(ch,(10.96,51.70,11.10,51.79),(1700,1700),R.average,'chm')
