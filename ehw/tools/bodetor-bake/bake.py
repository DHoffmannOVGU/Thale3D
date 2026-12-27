"""Bakes the Bodetor, the youth hostel, the Kleiner Waldkater and the trail to them for ehw/site.

    python3 bake.py DATA        needs numpy, scipy, shapely, pyproj, pillow, lxml

DATA holds segment.geojson and infrastructure.geojson (OpenStreetMap via Overture Maps, fetched there with ../photo-matching/ov.py and
B=(10.955,51.7000,11.040,51.7450)) and, in any folder below, the state survey's 3D buildings (LoD2_32_638_5732*) and 1 m ground heights
(dgm1_*.tif) of the tiles 32 638 and 32 640, 5732 and 5734. Output, in the model's frame (metres, y = 0 at 171 m above sea level):
  bodetor-data.js    LAND   ground around the two rock towers every metre, since the 8 m grid of the gorge is too coarse for them
                     RAIL   mapped railings of the lookout, BENCH its bench, PATH the footpath up to it
  waldkater-data.js  HOUSES roof and wall planes in the form of sights-data.js, ROAD the road along the river to them
  westbank-data.js   WEST   the footpath on the west bank of the Bode, GORGE its way on through the gorge to Treseburg, CLIMB the Präsidentenweg from it up to the Roßtrappe, STEPS its flights of steps
  trails-own.js      OWN    the trails in the form of trails-data.js, put together from mapped ways: to the Bodetor on the road Waldkater, a
                     bit of the Brunhildenweg and the path to the lookout; along the west bank; and up the Präsidentenweg
"""
import base64, glob, heapq, json, math, os, re, sys, zlib
import numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates
from shapely.geometry import LineString, Point, Polygon
HERE = os.path.dirname(os.path.abspath(__file__)); SITE = os.path.join(HERE, '../../site/'); sys.path.insert(0, os.path.join(HERE, '../survey-buildings'))
import bake as survey

PICK = {'hostel': (-688, 638), 'hostelHall': (-644, 619), 'hostelLink': (-660, 625), 'waldkater': (-727, 693)}
LAND = (-724, 756, 73)  # middle and points of the finer square; its corners lie on the 8 m grid of the gorge and beside the finer bed of the Bode
TERRACE = [[-738, 751], [-731, 750.5], [-724, 752.5], [-722.5, 757], [-723, 763], [-729.5, 759.5], [-736, 757]]
ROAD, HILL, SPUR = (-222, 389), (-583, 679), (-736, 753)  # the ends by which the three ways are found
SQUARE, INN, FORK, HOTEL, CRAG = (-310, 317), (-732, 671), (-586, 546), (-833, 272), (-1160, 620)  # corners of the walks on the west bank


def feats(D, t): return [(f['properties'], f['geometry']) for f in json.load(open(f'{D}/{t}.geojson'))['features']]
def line(g): return [survey.frame(*c[:2]) for c in g['coordinates']]


def router(D):
    """Shortest ways along the mapped roads and paths. Returns route(a, b, name) -> points and the class of each piece; a way with this name
    counts a third of its length, and with a line given, all ways more than 15 m beside it count eightfold."""
    G = {}
    for p, g in feats(D, 'segment'):
        if g['type'] != 'LineString' or p.get('subtype') != 'road': continue
        P = [tuple(round(v, 7) for v in c[:2]) for c in g['coordinates']]
        for a, b in zip(P, P[1:]):
            d = math.dist(survey.frame(*a), survey.frame(*b)); G.setdefault(a, []).append((b, d, p)); G.setdefault(b, []).append((a, d, p))
    F = {k: tuple(float(v) for v in survey.frame(*k)) for k in G}; node = lambda q: min(G, key=lambda k: math.dist(F[k], q))
    def route(a, b, name=None, line=None):
        a, b = node(a), node(b); assert a != b; best, came, heap = {a: 0}, {}, [(0, a)]
        while heap:
            d, u = heapq.heappop(heap)
            if u == b: break
            if d > best[u]: continue
            for v, w, p in G[u]:
                e = d + w * (.3 if name and p.get('names') == name else 1) * (8 if line and line.distance(Point(F[v])) > 15 else 1)
                if e < best.get(v, 1e9): best[v] = e; came[v] = u, p['class']; heapq.heappush(heap, (e, v))
        P, C = [b], []
        while P[-1] != a: u, c = came[P[-1]]; P.append(u); C.append(c)
        return [F[k] for k in P[::-1]], C[::-1]
    return route


def heights(D):
    tiles = {}
    for f in glob.glob(f'{D}/**/dgm1_32_*.tif', recursive=True):
        e, n = os.path.basename(f).split('_')[2:4]; tiles[int(e) * 1000, int(n) * 1000 + 2000] = np.array(Image.open(f)).astype(float)
    def at(x, z):
        e, n = survey.utm(np.asarray(x, float), np.asarray(z, float)); out = np.full(np.shape(e), np.nan)
        for (E, N), a in tiles.items():
            m = (e >= E) & (e < E + 2000) & (n > N - 2000) & (n <= N)
            out[m] = map_coordinates(a, [(N - n[m]) - .5, (e[m] - E) - .5], order=1, mode='nearest')
        assert not np.isnan(out).any(), 'a tile is missing'; return out
    return at


def write(name, text): open(SITE + name, 'w').write(text); print(name, os.path.getsize(SITE + name), 'bytes')
j = lambda v: json.dumps(v, separators=(',', ':'), ensure_ascii=False)


def main(D):
    up = heights(D); seg = [(p, line(g), p) for p, g in feats(D, 'segment') if g['type'] == 'LineString']
    def way(end, name):  # the way with this name that begins or ends here, turned so that it does so at the end given
        for p, P, _ in seg:
            if p.get('names') == name and min(math.dist(P[0], end), math.dist(P[-1], end)) < 3: return P if math.dist(P[0], end) < 3 else P[::-1]
        raise SystemExit(f'way not found: {name} {end}')
    road, hill, spur = way(ROAD, 'Waldkater'), way(HILL, 'Brunhildenweg')[::-1], way(SPUR, None)[::-1]
    k = min(range(len(hill)), key=lambda i: math.dist(hill[i], spur[0])); path = hill[:k + 1] + spur[1:]; walk = road + path
    # ground around the towers
    cx, cz, n = LAND; h = (n - 1) / 2; X, Z = np.meshgrid(cx + np.arange(n) - h, cz + np.arange(n) - h); H = np.round((up(X, Z) - 171) * 50).astype(int)
    d = H.copy(); d[:, 1:] -= H[:, :-1]; d[1:, 0] -= H[:-1, 0]; m = (n - 1) // 2; pack = lambda a: base64.b64encode(zlib.compress(a.tobytes(), 9)).decode(); T = Polygon(TERRACE)
    K = np.array([[5 if T.contains(Point(cx - h + a * 2 + 1, cz - h + b * 2 + 1)) else 1 for a in range(m)] for b in range(m)], np.uint8)
    fence = [[[round(float(v), 1) for v in q] for q in line(g)] for p, g in feats(D, 'infrastructure') if p['class'] == 'fence' and g['type'] == 'LineString' and all(math.dist(q, (-730, 756)) < 18 for q in line(g))]
    bench = next(survey.frame(*g['coordinates'][:2]) for p, g in feats(D, 'infrastructure') if p['class'] == 'bench' and math.dist(survey.frame(*g['coordinates'][:2]), (-733, 753)) < 3)
    write('bodetor-data.js', '// Generated by ehw/tools/bodetor-bake/bake.py, do not edit. Ground every metre in 2 cm steps, laser scan (c) GeoBasis-DE / LVermGeo ST, dl-de/by-2-0, changed;\n// railings, bench and paths (c) OpenStreetMap contributors, ODbL, via Overture Maps.\n'
          + f"export const LAND = {{name:'tor',cx:{cx},cz:{cz},n:{n},s:1,m:{m},per:50,h:'{pack(d.astype(np.int16))}',c:'{pack(K)}'}};\n"
          + f'export const RAIL = {j(fence)};\nexport const BENCH = {j([round(float(v), 1) for v in bench])};\nexport const PATH = {j([round(float(v), 1) for q in path for v in q])};\n')
    # houses
    data = {}
    for b in survey.buildings(D):
        for name, at in PICK.items():
            if any(len(g) > 2 and Polygon([q[:2] for q in g]).contains(Point(at)) for g in b['G']):
                P = [q for g in b['G'] for q in g]; o = [round((min(q[0] for q in P) + max(q[0] for q in P)) / 2), round(min(q[2] for q in P), 2), round((min(q[1] for q in P) + max(q[1] for q in P)) / 2)]
                put = lambda polys: [[round((q[a] - o[c]) * 20) for q in p for a, c in ((0, 0), (2, 1), (1, 2))] for p in polys]
                data[name] = {'o': o, 'R': put(survey.overhang([survey.tidy(p) for p in b['R']])), 'W': put([survey.tidy(p) for p in b['W']])}
                print(name, o, 'ground outline', [[round(v, 1) for v in q[:2]] for q in max(b['G'], key=len)])
    assert set(data) == set(PICK), set(PICK) - set(data)
    write('waldkater-data.js', '// Generated by ehw/tools/bodetor-bake/bake.py, do not edit. (c) GeoBasis-DE / LVermGeo ST, dl-de/by-2-0, changed.\nexport const HOUSES = {\n' + ',\n'.join(f' {k}: {j(v)}' for k, v in data.items()) + f'\n}};\n// (c) OpenStreetMap contributors, ODbL, via Overture Maps\nexport const ROAD = {j([round(float(v), 1) for q in road for v in q])};\n')
    # the path on the west bank and the Präsidentenweg
    route = router(D); west, _ = route(SQUARE, INN); start, _ = route(INN, FORK); climb, kinds = route(FORK, HOTEL, 'Präsidentenweg'); crag, more = route(HOTEL, CRAG); kinds += more; top = climb + crag[1:]
    flat = lambda P: j([round(float(v), 1) for q in P for v in q]); i = min(range(len(west)), key=lambda k: math.dist(west[k], (-370, 390))); e = min(range(len(west)), key=lambda k: math.dist(west[k], (-720, 614)))
    v = np.array(re.search(r'"id":"bodetal".*?"p":\["([^"]+)"', open(SITE + 'trails-data.js').read())[1].split(), int).reshape(-1, 2).cumsum(0) # the gorge trail, which the path joins
    gorge, _ = route((-719, 610), tuple(v[-1]), line=LineString(v)); off = max(LineString(v).distance(Point(q)) for q in gorge); print('gorge', len(gorge), 'points', round(LineString(gorge).length), 'm, at most', round(off), 'm beside the trail')
    steps = []
    for k, c in enumerate(kinds):
        if c == 'steps': steps.append([top[k], top[k + 1]]) if not k or kinds[k - 1] != 'steps' else steps[-1].append(top[k + 1])
    bare = next(k for k, q in enumerate(top) if q[0] < -1050 and q[1] > 566) # from here on the measured crag shows the trodden rock between its railings (crag.js)
    write('westbank-data.js', '// Generated by ehw/tools/bodetor-bake/bake.py, do not edit. (c) OpenStreetMap contributors, ODbL, via Overture Maps\n'
          + f'export const WEST = {flat(west[i:e + 1])};\nexport const GORGE = {flat(gorge)};\nexport const CLIMB = {flat(top[:bare])};\nexport const STEPS = [{",".join(map(flat, steps))}];\n')
    # the trails: figures worked out as in ../trail-bake/bake.py
    def trail(id, names, walk, places):
        L = LineString(walk); P = np.array([L.interpolate(t).coords[0] for t in np.linspace(0, L.length, round(L.length / 10) + 1)]); y = up(P[:, 0], P[:, 1]); w = np.hanning(13)[1:-1]; s = np.convolve(np.pad(y, 5, mode='edge'), w / w.sum(), 'valid')
        rise = fall = 0; ref = s[0]
        for v in s:
            if v - ref >= 3: rise += v - ref; ref = v
            elif ref - v >= 3: fall += ref - v; ref = v
        q = np.round(np.array(L.simplify(1.2).coords)).astype(int)
        t = {'id': id, 'g': 'p', 'n': names, 'len': round(L.length), 'up': int(round(rise, -1)), 'down': int(round(fall, -1)), 'h': [round(float(v)) for v in np.interp(np.linspace(0, 1, 81), np.linspace(0, 1, len(s)), s)],
             'p': [' '.join(map(str, np.diff(q, axis=0, prepend=[[0, 0]]).ravel()))], 'at': [[n, round(L.project(Point(p))) if p else round(L.length), k] for n, p, k in places], 'home': 1}
        print({k: v for k, v in t.items() if k not in ('h', 'p')}, 'raw heights', round(float(y.min())), round(float(y.max()))); return t
    own = [trail('bodetor', ['Lifts – Bodetor', 'Seilbahnen – Bodetor'], walk, [('Jugendherberge', (-688, 632), 's'), ('Kleiner Waldkater', (-738, 690), 's'), ('Bodetor', None, 'v')]),
           trail('westufer', ['West bank: Lifts – Waldkater', 'Westufer: Seilbahnen – Waldkater'], west, [('Präsidentenweg', FORK, 'v'), ('Katersteg', (-715, 622), 'v'), ('Kleiner Waldkater', None, 's')]),
           trail('praesidentenweg', ['Präsidentenweg: Waldkater – Roßtrappe'] * 2, start + top[1:], [('Katersteg', (-715, 622), 'v'), ('Bülowhöhe', (-738, 278), 'v'), ('Berghotel Roßtrappe', (-833, 272), 's'), ('Roßtrappe', None, 'v')])]
    write('trails-own.js', '// Generated by ehw/tools/bodetor-bake/bake.py, do not edit. Courses (c) OpenStreetMap contributors (ODbL 1.0) via Overture Maps; heights (c) LVermGeo Sachsen-Anhalt (dl-de/by-2-0), changed.\n// Walks put together from mapped ways, in the form of trails-data.js.\nexport const OWN = [\n  ' + ',\n  '.join(map(j, own)) + '\n];\n')


if __name__ == '__main__':
    main(sys.argv[1])
