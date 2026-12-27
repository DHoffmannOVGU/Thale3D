# Mapped walls, hedges and fences of the town of Thale (OpenStreetMap, read from Overture Maps), in the coordinates of the model
import json, math, numpy as np
from pyproj import Transformer
from shapely.geometry import shape, LineString
from shapely.ops import transform
LON, LAT = 11.028333, 51.745556; KX, KY = 111320 * math.cos(math.radians(LAT)), 111240; C, S = math.cos(math.pi / 6), .5
F = Transformer.from_crs(4326, 25832, always_xy=True)
KINDS = ('wall', 'retaining_wall', 'hedge', 'fence')


def xz(lon, lat, _=None): e, n = (np.asarray(lon) - LON) * KX, (np.asarray(lat) - LAT) * KY; return e * C + n * S, e * S - n * C
def utm(x, z): return F.transform(LON + (x * C + z * S) / KX, LAT + (x * S - z * C) / KY)


def town(D): return transform(xz, max((shape(f['geometry']) for f in json.load(open(D + '/division_area.geojson'))['features'] if f['properties']['names'] == 'Thale'), key=lambda g: g.area))


def lines(D):
    T, out = town(D), []
    for i, f in enumerate(json.load(open(D + '/infrastructure.geojson'))['features']):
        p, g = f['properties'], shape(f['geometry'])
        if p['subtype'] != 'barrier' or p['class'] not in KINDS or g.geom_type == 'Point': continue
        g = transform(xz, g)
        if g.geom_type == 'Polygon': g = LineString(g.exterior.coords)
        if g.geom_type == 'LineString' and T.contains(g.centroid): out.append({'id': str(i), 'kind': p['class'], 'p': [tuple(q[:2]) for q in g.coords], 'h': p['height']})
    return out
