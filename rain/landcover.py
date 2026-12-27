# ESA WorldCover 2021 (10 m) around Thale
import os; D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../data/rain/')
import rasterio; from rasterio.windows import from_bounds
os.environ.update(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR',CPL_VSIL_CURL_ALLOWED_EXTENSIONS='.tif',CURL_CA_BUNDLE=os.path.expanduser('~/.ccr/ca-bundle.crt'))
r=rasterio.open('/vsicurl/https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_N51E009_Map.tif'); w=from_bounds(10.92,51.67,11.12,51.81,r.transform).round_offsets().round_lengths(); a=r.read(1,window=w)
p=dict(driver='GTiff',height=a.shape[0],width=a.shape[1],count=1,dtype='uint8',crs=r.crs,transform=r.window_transform(w)); 
with rasterio.open(D+'wc.tif','w',**p) as o: o.write(a,1)
