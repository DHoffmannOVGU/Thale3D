"""python fetch.py DATA: tree species (DLR, 2022, 10 m) and land cover (ESA WorldCover 2021, 10 m) for the wider town, as dlr.npz and wc.npz.

The heights are the state survey's DOM1 and DGM1 (GeoTIFF, 2 km tiles). Its servers refuse cloud computers, so fetch those on an ordinary one.
"""
import os
import sys

import numpy as np
import rasterio
from rasterio.warp import transform_bounds
from rasterio.windows import from_bounds

os.environ.update(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', CPL_VSIL_CURL_ALLOWED_EXTENSIONS='.tif')
BOX = 10.80, 51.58, 11.26, 51.90
MAPS = {
    'dlr': 'https://download.geoservice.dlr.de/TREE_SPECIES_DE/files/treespecies_de_2022.tif',
    'wc': 'https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_N51E009_Map.tif',
}
for name, url in MAPS.items():
    r = rasterio.open('/vsicurl/' + url)
    w = from_bounds(*transform_bounds(4326, r.crs, *BOX), r.transform).round_offsets().round_lengths()
    a = r.read(1, window=w)
    np.savez_compressed(f'{sys.argv[1]}/{name}', a=a, t=np.array(r.window_transform(w))[:6], crs=str(r.crs))
    print(name, a.shape)
