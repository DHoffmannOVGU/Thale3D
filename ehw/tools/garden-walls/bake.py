"""Turns the mapped walls, hedges and fences into ehw/site/gardens-data.js.   python3 bake.py DATA   (README.md)"""
import sys, os, json, re, zlib, base64, numpy as np
from collections import Counter, defaultdict
from shapely.geometry import shape, Polygon, LineString, Point
from shapely.ops import transform, unary_union
from shapely.strtree import STRtree
from common import lines, xz
D = sys.argv[1]; SITE = os.path.dirname(os.path.abspath(__file__)) + '/../../site/'
KIND = {'wall': 0, 'retaining_wall': 1, 'hedge': 2, 'fence': 3}
USUAL = {'wall': 1.6, 'retaining_wall': 1, 'hedge': 1.4, 'fence': 1.2}  # assumed where nothing is measured or mapped
NEAR = 25  # a fence further than this from any house bounds a field, not a garden
DONE = [Polygon([(1740, -400), (1930, -400), (1930, -240), (1740, -240)]),  # Kloster Wendhusen: wendhusen-walls.js
        Polygon([[-158, 58], [-150, -60], [-112, -150], [-60, -235], [15, -330], [110, -440], [230, -470], [400, -432], [490, -345], [480, -240], [405, -130], [400, 5], [150, 12], [22, 56], [-50, 95], [-96, 90]])]  # the works yard


def houses():
    for f in json.load(open(D + '/building.geojson'))['features']:
        g = transform(xz, shape(f['geometry'])).buffer(0)
        if g.area > 12: yield g


def streets():  # the carriageways that streets.js draws
    for f in os.listdir(SITE + 'streets'):
        if f == 'squares.js': continue
        i, j = map(int, f[:-3].split('_')); d = json.loads(open(SITE + 'streets/' + f).read()[15:].rstrip(';\n'))
        for k in 'asg':
            a = np.frombuffer(zlib.decompress(base64.b64decode(d[k])), '<i2').tolist(); n = 0
            while n < len(a):
                r = a[n]; n += 1; R = []
                for _ in range(r): m = a[n]; q = np.cumsum(np.array(a[n + 1:n + 1 + 2 * m]).reshape(-1, 2), 0) / 10 + [(i + .5) * 3200, (j + .5) * 3200]; n += 1 + 2 * m; R.append(q)
                g = Polygon(R[0], R[1:]).buffer(-.7)
                if not g.is_empty: yield g


B, R = list(houses()), list(streets()); BT, RT = STRtree(B), STRtree(R)
H = json.load(open(D + '/heights.json')); out = []; length, seen = Counter(), Counter()
for l in lines(D):
    k, g = l['kind'], LineString(l['p'])
    if any(d.contains(g.centroid) for d in DONE): continue
    v = [x[0] for f in H.get(l['id'], {}).values() for x in f]; tag = l['h'] if l['h'] and .3 < l['h'] < 4 else None
    h, how = (tag, 'mapped') if tag else (float(np.median(v)), 'measured') if len(v) > 1 else (USUAL[k], 'assumed')
    near = [B[i] for i in BT.query(g.buffer(NEAR))]
    if k == 'fence': g = g.intersection(unary_union([b.buffer(NEAR) for b in near]))
    g = g.difference(unary_union([b.buffer(.1) for b in near])).difference(unary_union([R[i] for i in RT.query(g)]))
    for p in getattr(g, 'geoms', [g]):
        if p.geom_type != 'LineString' or p.length < 1.5: continue
        length[k] += p.length; seen[k, how] += p.length; q = np.round(np.array(p.simplify(.15).coords) * 10).astype(int); out.append((KIND[k], round(h * 10), q))
CELL = 400; cells = defaultdict(list)
for k, h, q in out: m = q.mean(0) / 10; cells[int(m[0] // CELL), int(m[1] // CELL)].append((k, h, q))
data = {}
for (i, j), l in sorted(cells.items()):
    a = []
    for k, h, q in l: r = q - [i * CELL * 10, j * CELL * 10]; a += [k, h, len(r), *np.vstack([r[:1], np.diff(r, axis=0)]).ravel().tolist()]
    data[f'{i}_{j}'] = base64.b64encode(zlib.compress(np.array(a, '<i2').tobytes(), 9)).decode()
t = '// Walls, hedges and garden fences, written by tools/garden-walls/bake.py: squares of 400 m; kind, height and course in decimetres\nexport default ' + json.dumps(data, separators=(',', ':')) + ';\n'
open(SITE + 'gardens-data.js', 'w').write(t); print(len(t) // 1024, 'KB', len(cells), 'squares', len(out), 'pieces', {k: round(v) for k, v in length.items()}); print({k: round(v) for k, v in seen.items()})
