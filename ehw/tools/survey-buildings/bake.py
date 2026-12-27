"""Bakes the surveyed shapes of Thale's key buildings into ehw/site/sights-data.js.

    python3 bake.py <folder>        needs: pip install lxml numpy pillow pyproj shapely

The folder holds, unpacked, for the tiles 32_638_5732, 32_638_5734, 32_640_5732 and 32_640_5734:
  LoD2_*.gml or .gml.gz   3D buildings (roof, wall and ground planes)
  dom1_*.tif, dgm1_*.tif  surface and ground heights, 1 m
  building.geojson        outlines from Overture Maps (OpenStreetMap), made with ../photo-matching/ov.py
How to download the survey's tiles: forest/fetch.py. Source: (c) GeoBasis-DE / LVermGeo ST, dl-de/by-2-0, changed.

Output, all in the model's frame (metres, y = 0 at 171 m above sea level):
  SURVEY  name: { o: origin [x, y, z], R: roof planes, W: wall planes }, planes as flat lists of x, y, z in 5 cm steps from the origin
  HULLS   in sights-hulls.js, loaded with the page: the ground of each surveyed building as [x, z, x, z, …], where plain houses make room
  VILLAGE the houses of Ferienhausdorf Thale: x, z, width, depth, turn in degrees, height of the ridge above the ground
Roof planes stand out over the walls: every edge that no other plane shares is moved outwards within its own plane.
"""
import glob, gzip, json, math, os, sys
import numpy as np
from lxml import etree
from PIL import Image
from pyproj import Transformer
from shapely.geometry import LineString, MultiPoint, Point, shape

# name: (point inside, eaves in m). A point is matched to the building whose ground outline holds it.
PICK = {
    'rathaus': [(880, -165)], 'klubhaus': [(394, 740)], 'therme': [(-108, 270)], 'central': [(236, 95)],
    'kloster': [(1834, -297)], 'klosterWing': [(1841, -318)], 'klosterBarn': [(1840, -355)], 'klosterHouse': [(1795, -325)], 'klosterYard': [(1786, -356)],
    'reception': [(-169, -128)], 'factory': [(-163, -92)],
    'hexentanz': [(-912, 1088)], 'berghuette': [(-899, 1115)], 'restaurant': [(-884, 1075)], 'mystery': [(-932, 1130)],
    'homburg': [(-195, 831)], 'walpurgis': [(-446, 966)], 'theatreHall': [(-386, 980)],
    'plateauWest': [(-425, 922)], 'plateauNorth': [(-398, 947)], 'plateauRed': [(-434, 987)],
    'rosstrappe': [(-817, 250)], 'rossSaal': [(-813, 287)], 'rossHaus': [(-848, 262)], 'rossShed': [(-825, 225)],
}
FLAT = .15   # how far flat roofs stand out
EAVES = .55  # and pitched ones
LON, LAT = 11.028333, 51.745556
KX, KY = 111320 * math.cos(math.radians(LAT)), 111240
C, S = math.cos(math.pi / 6), .5
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'site', 'sights-data.js')
to_lonlat = Transformer.from_crs(25832, 4326, always_xy=True)
to_utm = Transformer.from_crs(4326, 25832, always_xy=True)
NS = {'b': 'http://www.opengis.net/citygml/building/1.0', 'g': 'http://www.opengis.net/gml'}


def frame(lon, lat):
    a, b = (lon - LON) * KX, (lat - LAT) * KY
    return a * C + b * S, a * S - b * C


def utm(x, z):
    return to_utm.transform(LON + (x * C + z * S) / KX, LAT + (x * S - z * C) / KY)


def ring(text):
    v = list(map(float, text.split()))
    p = [(*frame(*to_lonlat.transform(v[i], v[i + 1])), v[i + 2] - 171) for i in range(0, len(v), 3)]
    return p[:-1] if math.dist(p[0], p[-1]) < .01 else p


def buildings(folder):
    for f in sorted(glob.glob(folder + '/**/LoD2_*', recursive=True)):
        if not f.endswith(('.gml', '.gml.gz')) or f.endswith('.gml') and os.path.exists(f + '.gz'):
            continue
        tree = etree.parse(gzip.open(f) if f.endswith('.gz') else f, etree.XMLParser(huge_tree=True, recover=True, resolve_entities=False, no_network=True))
        for b in tree.iter('{%s}Building' % NS['b']):
            yield {k: [ring(t.text) for s in b.iterfind('.//b:' + n, NS) for t in s.iterfind('.//g:Polygon/g:exterior//g:posList', NS)]
                   for k, n in (('R', 'RoofSurface'), ('W', 'WallSurface'), ('G', 'GroundSurface'))}


def normal(p):
    n = np.zeros(3)
    for a, b in zip(p, p[1:] + p[:1]):
        n += np.cross(a, b)
    return n / (np.linalg.norm(n) or 1)


def tidy(p):
    """Drops points on a straight line."""
    out = []
    for i, q in enumerate(p):
        a, b = np.array(p[i - 1]), np.array(p[(i + 1) % len(p)])
        q = np.array(q)
        if np.linalg.norm(np.cross(b - a, q - a)) / (np.linalg.norm(b - a) or 1) > .03:
            out.append(tuple(q))
    return out if len(out) > 2 else p


def overhang(roofs):
    out = []
    for i, p in enumerate(roofs):
        n = normal(p)
        if abs(n[2]) < .15:
            out.append(p); continue
        others = [LineString([*q, q[0]]) for j, q in enumerate(roofs) if j != i]
        heights = [[*q, q[0]] for j, q in enumerate(roofs) if j != i]
        d = -np.dot(n, p[0])
        area = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(p, p[1:] + p[:1]))
        side = 1 if area > 0 else -1
        reach = FLAT if abs(n[2]) > .985 else EAVES
        lines = []
        for a, b in zip(p, p[1:] + p[:1]):
            m = [(a[k] + b[k]) / 2 for k in range(3)]
            shared = False
            for line, pts in zip(others, heights):
                if line.distance(Point(m[0], m[1])) < .25:
                    for c, e in zip(pts, pts[1:]):
                        s = LineString([c, e])
                        if s.length and s.distance(Point(m[0], m[1])) < .25:
                            t = s.project(Point(m[0], m[1])) / s.length
                            shared |= abs(c[2] + t * (e[2] - c[2]) - m[2]) < .4
            l = math.hypot(b[0] - a[0], b[1] - a[1]) or 1
            u = ((b[0] - a[0]) / l, (b[1] - a[1]) / l)
            o = 0 if shared else reach
            lines.append(((a[0] + u[1] * o * side, a[1] - u[0] * o * side), u))
        q = []
        for (a, u), (b, v), at in zip(lines[-1:] + lines[:-1], lines, p):
            k = u[0] * v[1] - u[1] * v[0]
            if abs(k) < .1:
                x, y = b
            else:
                t = ((b[0] - a[0]) * v[1] - (b[1] - a[1]) * v[0]) / k
                x, y = a[0] + t * u[0], a[1] + t * u[1]
                if math.hypot(x - at[0], y - at[1]) > 2.5 * reach:
                    x, y = at[0], at[1]
            q.append((x, y, -(d + n[0] * x + n[1] * y) / n[2]))
        out.append(q)
    return out


def raster(folder, kind):
    Image.MAX_IMAGE_PIXELS = None
    tiles = {}
    for f in glob.glob(folder + '/**/%s_32_*.tif' % kind, recursive=True):
        e, n = os.path.basename(f).split('_')[2:4]
        tiles[int(e) * 1000, int(n) * 1000 + 2000] = np.array(Image.open(f))
    def at(x, z):
        e, n = utm(x, z)
        for (E, N), a in tiles.items():
            if E <= e < E + 2000 and N - 2000 < n <= N:
                return float(a[min(1999, int(N - n)), min(1999, int(e - E))]) - 171
    return at


def village(folder):
    top, low, out = raster(folder, 'dom1'), raster(folder, 'dgm1'), []
    for f in json.load(open(folder + '/building.geojson'))['features']:
        if f['properties'].get('class') != 'bungalow':
            continue
        g = shape(f['geometry'])
        P = [frame(*c[:2]) for c in (g if g.geom_type == 'Polygon' else g.geoms[0]).exterior.coords]
        c = MultiPoint(P).convex_hull.centroid
        if not (-280 < c.x < 0 and -340 < c.y < -120):
            continue
        r = list(MultiPoint(P).minimum_rotated_rectangle.exterior.coords)
        a, b = math.dist(r[0], r[1]), math.dist(r[1], r[2])
        turn = math.degrees(math.atan2(-(r[1][1] - r[0][1]), r[1][0] - r[0][0]))
        if a < b:
            a, b, turn = b, a, turn + 90
        ridge = max(top(c.x + i * .8, c.y + j * .8) for i in (-2, -1, 0, 1, 2) for j in (-2, -1, 0, 1, 2)) - low(c.x, c.y)
        m = MultiPoint(P).minimum_rotated_rectangle.centroid
        out.append([round(m.x, 1), round(m.y, 1), round(a, 1), round(b, 1), round((turn + 90) % 180 - 90), round(ridge, 1)])
    return sorted(out)


def main(folder):
    found = {}
    for b in buildings(folder):
        if not b['G']:
            continue
        for name, ((x, z),) in PICK.items():
            for g in b['G']:
                if name not in found and len(g) > 2 and shape({'type': 'Polygon', 'coordinates': [[q[:2] for q in g]]}).contains(Point(x, z)):
                    found[name] = b
    missing = set(PICK) - set(found)
    if missing:
        raise SystemExit('not found: ' + ', '.join(sorted(missing)))
    data, hulls = {}, []
    for name in PICK:
        b = found[name]
        P = [q for g in b['G'] for q in g]
        o = [round((min(q[0] for q in P) + max(q[0] for q in P)) / 2), round(min(q[2] for q in P), 2), round((min(q[1] for q in P) + max(q[1] for q in P)) / 2)]
        pack = lambda polys: [[round((q[k] - o[j]) * 20) for q in p for k, j in ((0, 0), (2, 1), (1, 2))] for p in polys]
        hulls.append([round(v) for q in list(MultiPoint([q[:2] for q in P]).convex_hull.exterior.coords)[:-1] for v in q])
        data[name] = {'o': o, 'R': pack(overhang([tidy(p) for p in b['R']])), 'W': pack([tidy(p) for p in b['W']])}
    with open(OUT, 'w') as f:
        f.write('// Generated by ehw/tools/survey-buildings/bake.py, do not edit. (c) GeoBasis-DE / LVermGeo ST, dl-de/by-2-0, changed;\n// outlines of the holiday village (c) OpenStreetMap contributors, ODbL, via Overture Maps.\n')
        f.write('export const SURVEY = {\n' + ',\n'.join(' %s: %s' % (k, json.dumps(v, separators=(',', ':'))) for k, v in data.items()) + '\n};\n')
        f.write('export const VILLAGE = ' + json.dumps(village(folder), separators=(',', ':')) + ';\n')
    with open(OUT.replace('sights-data', 'sights-hulls'), 'w') as f:
        f.write('// Generated by ehw/tools/survey-buildings/bake.py, do not edit. (c) GeoBasis-DE / LVermGeo ST, dl-de/by-2-0, changed.\nexport const HULLS = ' + json.dumps(hulls, separators=(',', ':')) + ';\n')
    print(os.path.getsize(OUT), 'bytes', {k: (len(v['R']), len(v['W'])) for k, v in data.items()})


if __name__ == '__main__':
    main(sys.argv[1])
