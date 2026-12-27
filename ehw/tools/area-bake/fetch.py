# Fetches ground heights (laser scans, Mapterhorn) and land cover (ESA WorldCover 2021) for the wider town. Usage: python fetch.py <data folder>
import sys,os
D=sys.argv[1]; sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'../terrain-bake'))
import laser,numpy as np,rasterio
from rasterio.windows import from_bounds
if not os.path.exists(D+'/dgm_area.npz'): laser.D=D+'/'; laser.cut('area',14,12800,'6-33-21.pmtiles')
os.environ.update(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR',CPL_VSIL_CURL_ALLOWED_EXTENSIONS='.tif'); b=(10.82,51.60,11.21,51.88)
r=rasterio.open('/vsicurl/https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_N51E009_Map.tif'); a=r.read(1,window=from_bounds(*b,r.transform)); np.savez_compressed(D+'/wc_area',a=a,b=b); print(a.shape)
