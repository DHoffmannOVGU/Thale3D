# Works out the heights of the 20 m level "near" again in one area after FLAT in bake.py has changed, without the full bake.
# Usage: python relevel.py <data folder with dgm1.npz and line.npz of ../river-bake> x0,x1,z0,z1      Then bake the river again.
# Same steps as bake.py: mean of 4 x 4 laser heights per cell, lowered towards the Bode, 0 on FLAT. Points on FLAT and those that
# come out within 0.3 m of the old height stay as they are.
import sys, os, re, json, math, zlib, base64, numpy as np
from scipy.ndimage import map_coordinates
from scipy.spatial import cKDTree
from rasterio.warp import transform
from shapely.geometry import Point, Polygon, LineString, box
from shapely.ops import unary_union
D = sys.argv[1] + '/'; x0, x1, z0, z1 = map(float, sys.argv[2].split(',')); HERE = os.path.dirname(os.path.abspath(__file__)); SITE = HERE + '/../../site/'
src = open(SITE + 'terrain-data.js').read(); m = re.search(r"\{name:'near',cx:0,cz:0,n:321,s:20,m:\d+,h:'([^']+)'", src)
d = np.frombuffer(zlib.decompress(base64.b64decode(m[1])), '<i2').astype(int).reshape(321, 321).copy(); d[:, 0] = np.cumsum(d[:, 0]); q = np.cumsum(d, 1)
geo, bake = open(SITE + 'geo.js').read(), open(HERE + '/bake.py').read(); arr = lambda n: json.loads(re.search(r'export const ' + n + r' = (\[.*?\]);\n', geo, re.S)[1])
YARD = json.loads(re.search(r'YARD=(\[\[.*?\]\])', bake)[1]); RAILS = [[p for p in l if p[0] < 1700] for l in arr('RAILS')]; FLAT = eval(re.search(r'^FLAT=(.*)$', bake, re.M)[1])
f = np.load(D + 'dgm1.npz'); A, E0, N0 = f['h'], int(f['e0']), int(f['n0']); LON, LAT = 11.028333, 51.745556; KX = 111320 * math.cos(math.radians(LAT)); KY = 111240; C, S = math.cos(math.pi / 6), .5
def real(x, z):
    e, n = x * C + z * S, x * S - z * C; E, N = map(np.array, transform('EPSG:4326', 'EPSG:25832', LON + e / KX, LAT + n / KY)); return map_coordinates(A, [N0 + A.shape[0] - N - .5, E - E0 - .5], order=1) - 171
v = (np.arange(321) - 160) * 20.; X, Z = np.meshgrid(v, v); a = (X >= x0) & (X <= x1) & (Z >= z0) & (Z <= z1); x, z = X[a], Z[a]
r = sum(real(x + (i - 1.5) * 5, z + (j - 1.5) * 5) for i in range(4) for j in range(4)) / 16
L = np.load(D + 'line.npz'); dist, i = cKDTree(L['P']).query(np.c_[x, z]); lvl = L['lvl'][i]; s = lambda t: (lambda t: t * t * (3 - 2 * t))(np.clip(t, 0, 1))
t = s((dist - 20) / 35); h = np.where(dist < 55, lvl * (1 - t) + np.maximum(r, lvl) * t, r) * s((np.array([FLAT.distance(Point(*p)) for p in zip(x, z)]) - 30) / 40)
new = np.round(h * 5).astype(int); old = q[a]; keep = abs(new - old) <= 1.5; q[a] = np.where(keep, old, new); print('points changed', (~keep).sum(), 'by', (new - old)[~keep].min() / 5, 'to', (new - old)[~keep].max() / 5, 'm')
o = q.copy(); o[:, 1:] -= q[:, :-1]; o[1:, 0] -= q[:-1, 0]; open(SITE + 'terrain-data.js', 'w').write(src[:m.start(1)] + base64.b64encode(zlib.compress(o.astype('<i2').tobytes(), 9)).decode() + src[m.end(1):])
