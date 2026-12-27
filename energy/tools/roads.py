"""Four ways from the motorways to Allrode: could the parts of a wind turbine get there?

A first check, no route survey. Needs in the folder ENERGY_DATA:
- route/segment.geojson: roads, OpenStreetMap via Overture Maps (theme transportation, type segment, with the
  columns routes, road_flags and access_restrictions), 10.55-11.42 E, 51.42-51.86 N
- route/building*.geojson: houses along the ways, Overture Maps (theme buildings)
- dem/dgm_mid.npz: ground heights of the state survey via Mapterhorn, in web map tiles

What is measured, along the middle line of the road:
- slope over 200 m, bends with a radius under 60 m (measured over 50 m of road)
- bridges and limits for weight and height that OpenStreetMap knows
- whether a vehicle hits a house. Both ends follow the road, a shift of 2 m to either side is allowed, and an
  overlap of up to 1 m is forgiven, since the lines are no better than that. Two vehicles:
  "flat": blade of 86 m lying, supports 60 m apart; "raised": blade standing up at an angle, body 26 m between
  the supports, 42 m with the low part of the blade. These shapes are assumed.
Trees, walls, lamps, signs and power lines are not looked at. Result: data/roads.json.
"""
import glob, heapq, json, math, os
import numpy as np
from pyproj import Transformer
from shapely import STRtree, prepare, union_all
from shapely.geometry import LineString, Point, Polygon, shape

DATA = os.path.expanduser(os.environ.get('ENERGY_DATA', '~/ed'))
COST = {'motorway': .8, 'trunk': .9, 'primary': 1, 'secondary': 1.25, 'tertiary': 1.8}
LIMIT = 40  # t: roads closed to less than this are avoided
ALLRODE = (10.990, 51.669)
WAYS = {  # fixed points on the way, the rest is the cheapest road
    'A 36, Blankenburg, Hasselfelde': [(10.93, 51.813), (10.856, 51.691), ALLRODE],
    'A 36, Thale, Friedrichsbrunn': [(11.07, 51.79), (11.037, 51.690), ALLRODE],
    'A 38, Nordhausen, Hasselfelde': [(10.80, 51.46), (10.80, 51.62), (10.856, 51.691), ALLRODE],
    'A 36, Quedlinburg, Harzgerode, Güntersberge': [(11.10, 51.80), (11.235, 51.718), (11.12, 51.625), (10.9795, 51.6425), ALLRODE],
}
BODIES = {'flat': (60, 6, 20), 'raised': (26, 4, 12)}  # m between the supports, in front, behind
metres = Transformer.from_crs(4326, 25832, always_xy=True).transform
degrees = Transformer.from_crs(25832, 4326, always_xy=True).transform


def limits(p):
    for a in p.get('access_restrictions') or []:
        for v in (a.get('when') or {}).get('vehicle') or []:
            yield a.get('between') or [0, 1], v['dimension'], v['value']


def network():
    roads, graph = [], {}
    for f in json.load(open(f'{DATA}/route/segment.geojson'))['features']:
        p = f['properties']
        if p['class'] not in COST or f['geometry']['type'] != 'LineString':
            continue
        line = [metres(*c[:2]) for c in f['geometry']['coordinates']]
        at = np.r_[0, np.cumsum([math.dist(a, b) for a, b in zip(line, line[1:])])]
        cost = COST[p['class']] * (30 if any(d == 'weight' and v < LIMIT for _, d, v in limits(p)) else 1)
        n, keys = len(roads), [tuple(round(v) for v in c) for c in line]
        roads.append((p, at))
        for i, (a, b) in enumerate(zip(keys, keys[1:])):
            w = (at[i + 1] - at[i]) * cost
            graph.setdefault(a, []).append((b, w, n, i))
            graph.setdefault(b, []).append((a, w, n, i))
    return roads, graph


def way(graph, start, end):
    best, before, queue = {start: 0}, {}, [(0, start)]
    while queue:
        d, u = heapq.heappop(queue)
        if u == end:
            break
        if d > best[u]:
            continue
        for v, w, n, i in graph[u]:
            if d + w < best.get(v, math.inf):
                best[v], before[v] = d + w, (u, n, i)
                heapq.heappush(queue, (d + w, v))
    steps = []
    while end != start:
        u, n, i = before[end]
        steps.append((u, end, n, i))
        end = u
    return steps[::-1]


def resample(line, step):
    at = np.r_[0, np.cumsum(np.hypot(*np.diff(line, axis=0).T))]
    t = np.arange(0, at[-1], step)
    return at[-1], np.c_[np.interp(t, at, line[:, 0]), np.interp(t, at, line[:, 1])]


def smooth(p, n):
    return np.c_[[np.convolve(np.pad(c, n // 2, 'edge'), np.ones(n) / n, 'valid') for c in p.T]].T


def bends(line, limit=60, n=5):
    p = smooth(resample(line, 5.)[1], 5)
    a, b, c = p[:-2 * n], p[n:-n], p[2 * n:]
    area = np.abs((b[:, 0] - a[:, 0]) * (c[:, 1] - a[:, 1]) - (c[:, 0] - a[:, 0]) * (b[:, 1] - a[:, 1]))
    sides = np.hypot(*(b - a).T) * np.hypot(*(c - b).T) * np.hypot(*(c - a).T)
    found, low = [], None
    for r in [*(sides / np.maximum(2 * area, 1e-6)), math.inf]:
        if r < limit:
            low = r if low is None else min(low, r)
        elif low is not None:
            found.append(round(low))
            low = None
    return found


def slope(line, dem):
    """Steepest 200 m in %; parts outside the heights are left out. Also the share of the way that was covered."""
    side, s = 2 ** int(dem['z']) * int(dem['s']), int(dem['s'])
    h = []
    for e, n in resample(line, 25.)[1]:
        lon, lat = degrees(e, n)
        x = int((lon + 180) / 360 * side) - int(dem['x0']) * s
        y = int((1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * side) - int(dem['y0']) * s
        h.append(dem['a'][y, x] if 0 <= y < dem['a'].shape[0] and 0 <= x < dem['a'].shape[1] else np.nan)
    h = np.array(h, float)
    return round(float(np.nanmax(np.abs(h[8:] - h[:-8])) / 2), 1), round(float(np.isfinite(h).mean()), 2)


def houses(lines):
    near, found = union_all([LineString(q).buffer(60) for q in lines]), []
    prepare(near)
    for name in glob.glob(f'{DATA}/route/building*.geojson'):
        for f in json.load(open(name))['features']:
            c = f['geometry']['coordinates'][0]
            c = c[0] if f['geometry']['type'] == 'Polygon' else c[0][0]
            if near.contains(Point(metres(*c[:2]))):
                parts = f['geometry']['coordinates'] if f['geometry']['type'] == 'MultiPolygon' else [f['geometry']['coordinates']]
                found += [Polygon([metres(*q[:2]) for q in part[0]]).buffer(0) for part in parts]
    return found


def hits(line, tree, base, front, rear, wide=4.4):
    p, places = smooth(resample(line, 2.)[1], 7), []
    for i in range(0, len(p) - base // 2, 2):
        j = i + base // 2
        while j < len(p) - 1 and math.dist(p[i], p[j]) < base:
            j += 1
        u = (p[j] - p[i]) / math.dist(p[i], p[j])
        v, least = np.array([-u[1], u[0]]), math.inf
        for shift in (0, -1, 1, -2, 2):
            a, b = p[i] - u * rear + v * shift, p[i] + u * (base + front) + v * shift
            body, deep = Polygon([a + v * wide / 2, b + v * wide / 2, b - v * wide / 2, a - v * wide / 2]), 0
            for k in tree.query(body, predicate='intersects'):
                cut = tree.geometries[k].intersection(body)
                for part in getattr(cut, 'geoms', [cut]):
                    if part.geom_type == 'Polygon':
                        deep = max(deep, float((wide / 2 - np.abs((np.array(part.exterior.coords) - a) @ v)).max()))
            least = min(least, deep)
            if not least:
                break
        at = i * 2 + base / 2
        if least > 1:
            if places and at - places[-1][1] < 100:
                places[-1][1] = at
            else:
                places.append([at, at])
    return [round((a + b) / 2000, 1) for a, b in places]


if __name__ == '__main__':
    roads, graph = network()
    dem = np.load(f'{DATA}/dem/dgm_mid.npz')
    dem = {k: dem[k] for k in dem.files}
    ways = {}
    for name, points in WAYS.items():
        nodes = [min(graph, key=lambda k: math.dist(k, metres(*q))) for q in points]
        ways[name] = [s for a, b in zip(nodes, nodes[1:]) for s in way(graph, a, b)]
    lines = {}
    for name, steps in ways.items():
        q = [steps[0][0]]
        q += [s[1] for s in steps if s[1] != s[0]]
        lines[name] = np.array(q, float)
    tree, result = STRtree(houses(lines.values())), {}
    for name, steps in ways.items():
        line, bridges, known, km = lines[name], {}, {}, 0
        for _, _, n, i in steps:
            p, at = roads[n]
            km += (at[i + 1] - at[i]) / 1000
            m = (at[i] + at[i + 1]) / 2 / at[-1]
            ref = '/'.join(sorted({r.get('ref') or '' for r in p.get('routes') or []} - {''})) or p['class']
            for f in p.get('road_flags') or []:
                a, b = f.get('between') or [0, 1]
                if 'is_bridge' in f['values'] and a <= m <= b:
                    bridges.setdefault((n, a), {'km': round(km, 1), 'road': ref, 'length_m': round((b - a) * at[-1])})
            for (a, b), what, value in limits(p):
                if a <= m <= b:
                    known.setdefault((ref, what, value), {'km': round(km, 1), 'road': ref, what: value})
        steep, covered = slope(line, dem)
        tight = bends(line)
        result[name] = {'km': round(km, 1), 'steepest_percent_over_200_m': steep, 'share_with_heights': covered,
                        'bends_under_60_m': len(tight), 'bends_under_20_m': sum(r < 20 for r in tight), 'tightest_m': min(tight),
                        'bridges': list(bridges.values()), 'limits': list(known.values()),
                        'hits_houses_at_km': {k: hits(line, tree, *v) for k, v in BODIES.items()}}
        print(name, json.dumps(result[name], ensure_ascii=False))
    out = os.path.join(os.path.dirname(__file__), '..', 'data', 'roads.json')
    json.dump(result, open(out, 'w'), ensure_ascii=False, indent=1)
