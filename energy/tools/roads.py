"""Bends and slopes of the main roads to Allrode, a first check for blade transports.

Needs in the folder ENERGY_DATA: wide/segment.geojson (roads, OpenStreetMap via Overture Maps)
and dem/dgm_mid.npz (ground heights of the state survey via Mapterhorn, web map tiles).
A bend counts when its radius, measured over 50 m of road, is under 60 m. Slopes are taken over 200 m.
"""
import heapq, json, math, os
import numpy as np
from pyproj import Transformer

DATA = os.path.expanduser(os.environ.get('ENERGY_DATA', '~/ed'))
COST = {'primary': 1, 'trunk': 1, 'motorway': 1, 'secondary': 1.1, 'tertiary': 1.3, 'unclassified': 2.5}
PLACES = {'Allrode': (10.9775, 51.6745), 'Güntersberge': (10.9795, 51.6425), 'Stiege': (10.883, 51.665),
          'Friedrichsbrunn': (11.037, 51.690), 'Thale': (11.045, 51.752)}
ROUTES = [('Güntersberge', 'Allrode'), ('Friedrichsbrunn', 'Allrode'), ('Stiege', 'Allrode'), ('Thale', 'Friedrichsbrunn')]
metres = Transformer.from_crs(4326, 25832, always_xy=True).transform
degrees = Transformer.from_crs(25832, 4326, always_xy=True).transform


def network():
    graph = {}
    for f in json.load(open(f'{DATA}/wide/segment.geojson'))['features']:
        cost = COST.get(f['properties'].get('class'))
        if not cost or f['geometry']['type'] != 'LineString':
            continue
        line = [tuple(round(v) for v in metres(*c[:2])) for c in f['geometry']['coordinates']]
        for a, b in zip(line, line[1:]):
            d = math.dist(a, b) * cost
            graph.setdefault(a, []).append((b, d))
            graph.setdefault(b, []).append((a, d))
    return graph


def route(graph, start, end):
    a, b = (min(graph, key=lambda k: math.dist(k, metres(*PLACES[p]))) for p in (start, end))
    best, before, queue = {a: 0}, {}, [(0, a)]
    while queue:
        d, u = heapq.heappop(queue)
        if u == b:
            break
        if d > best[u]:
            continue
        for v, w in graph[u]:
            if d + w < best.get(v, math.inf):
                best[v], before[v] = d + w, u
                heapq.heappush(queue, (d + w, v))
    line = [b]
    while line[-1] != a:
        line.append(before[line[-1]])
    return np.array(line[::-1], float)


def resample(line, step):
    at = np.r_[0, np.cumsum(np.hypot(*np.diff(line, axis=0).T))]
    t = np.arange(0, at[-1], step)
    return at[-1], np.c_[np.interp(t, at, line[:, 0]), np.interp(t, at, line[:, 1])]


def bends(line, limit=60, n=5):
    _, p = resample(line, 5.)
    p = np.c_[[np.convolve(np.pad(c, 2, 'edge'), np.ones(5) / 5, 'valid') for c in p.T]].T
    a, b, c = p[:-2 * n], p[n:-n], p[2 * n:]
    area = np.abs((b[:, 0] - a[:, 0]) * (c[:, 1] - a[:, 1]) - (c[:, 0] - a[:, 0]) * (b[:, 1] - a[:, 1]))
    sides = np.hypot(*(b - a).T) * np.hypot(*(c - b).T) * np.hypot(*(c - a).T)
    radius, found, low = sides / np.maximum(2 * area, 1e-6), [], None
    for r in [*radius, math.inf]:
        if r < limit:
            low = r if low is None else min(low, r)
        elif low is not None:
            found.append(round(low))
            low = None
    return found


def slope(line, dem):
    side = 2 ** int(dem['z']) * int(dem['s'])
    _, p = resample(line, 25.)
    h = []
    for e, n in p:
        lon, lat = degrees(e, n)
        x = (lon + 180) / 360 * side - int(dem['x0']) * int(dem['s'])
        y = (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * side - int(dem['y0']) * int(dem['s'])
        h.append(dem['a'][int(y), int(x)])
    h = np.array(h, float)
    return np.abs(h[8:] - h[:-8]).max() / 2


if __name__ == '__main__':
    graph, dem = network(), np.load(f'{DATA}/dem/dgm_mid.npz')
    dem = {k: dem[k] for k in dem.files}
    for start, end in ROUTES:
        line = route(graph, start, end)
        found = bends(line)
        print(f'{start} to {end}: {resample(line, 5.)[0] / 1000:.1f} km, steepest {slope(line, dem):.1f} %, {len(found)} tight bends, tightest {min(found)} m')
