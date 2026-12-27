"""Bakes the marked hiking trails into ehw/site/trails-data.js. Usage: python bake.py <data folder>, after fetch.py
Needs: pip install numpy scipy shapely pyarrow. What to show, and under which name, is the list LIST; everything else is worked out from the data."""
import collections, json, math, os, re, sys
import numpy as np, pyarrow.parquet as pq, shapely
from scipy.ndimage import map_coordinates
from shapely.ops import linemerge, unary_union

D = sys.argv[1].rstrip('/') + '/'; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../site/trails-data.js')
LON, LAT = 11.028333, 51.745556; KX = 111320 * math.cos(math.radians(LAT)); KY = 111240; C, S = math.cos(math.pi / 6), math.sin(math.pi / 6)
def world(p): e, n = (p[0] - LON) * KX, (p[1] - LAT) * KY; return e * C + n * S, e * S - n * C

# relation in OpenStreetMap: address, name in English and German (None: same). Group: l long distance, r circular, p from place to place.
G = 'Hexentanzplatz'
LIST = {
    22603: ('hexenstieg', 'l', 'Harzer-Hexen-Stieg'), 2107193: ('teufelsmauerstieg', 'l', 'Harzer Teufelsmauerstieg'), 6215405: ('bode-selke-stieg', 'l', 'Bode-Selke-Stieg'),
    6087428: ('klosterwanderweg', 'l', 'Harzer Klosterwanderweg'), 14964152: ('kaiserweg', 'l', 'Trail of the emperors and kings', 'Weg Deutscher Kaiser und Könige'), 15574870: ('hexenweg', 'l', 'Hasselfelder Hexenweg'),
    3406135: ('e11', 'l', 'European long-distance path E11', 'Europäischer Fernwanderweg E11'), 1951895: ('het', 'l', 'Harz – Eichsfeld – Thuringian Forest (HET)', 'Harz – Eichsfeld – Thüringer Wald (HET)'), 2153955: ('jakobsweg', 'l', 'Way of St James', 'Jakobsweg'),
    1225266: ('brunhildenstieg', 'p', 'Brunhildenstieg'), 14935486: ('r1', 'r', 'R1 Friedrichsbrunner Rundwanderweg'), 14935320: ('r2', 'r', 'R2 Berg- und Tälerweg'), 12126266: ('r3', 'r', 'R3 Tälerweg'), 12337018: ('r4', 'r', 'R4 Historischer Grenzweg'),
    17973851: ('koehlerhuetten', 'r', 'Köhlerhüttenweg, Friedrichsbrunn'), 14704532: ('mammutbaum', 'r', 'Giant sequoia trail, Allrode', 'Rundweg Mammutbaum, Allrode'), 15574649: ('altenbrak', 'r', 'Altenbrak round trail', 'Rundweg Altenbrak'),
    16739060: ('windenhuette', 'r', 'Windenhütte – Altenbrak'), 12128077: ('gondelteich', 'r', 'Around the Gondelteich, Friedrichsbrunn', 'Rundweg Gondelteich, Friedrichsbrunn'), 16733676: ('haengebruecke', 'r', 'Stemberghaus – hanging bridge', 'Stemberghaus – Hängebrücke'),
    1931727: ('32c', 'p', G + ' – Treseburg'), 6785375: ('32b', 'p', G + ' – Thale'), 18408385: ('46g', 'p', G + ' – Roßtrappe'), 1994418: ('51f', 'p', 'Thale – Altenbrak'), 546403: ('51e', 'p', 'Roßtrappe – Treseburg'), 1931707: ('46f', 'p', 'Friedrichsbrunn – ' + G),
    3863053: ('51d', 'p', 'Georgshöhe – ' + G), 3863084: ('51c', 'p', 'Georgshöhe – Thale'), 1637473: ('georgshoehe', 'p', 'Georgshöhe – Friedrichsbrunn'), 1638966: ('georgshoehe-stecklenberg', 'p', 'Georgshöhe – Stecklenberg'), 3888048: ('51b', 'p', 'Lauenburg – Georgshöhe'),
    18392200: ('neinstedt-georgshoehe', 'p', 'Neinstedt – Georgshöhe'), 3990727: ('50m', 'p', 'Thale – Stecklenberg'), 21501041: ('thale-neinstedt', 'p', 'Thale – Neinstedt'), 3862944: ('pfeildenkmal', 'p', 'Pfeil monument – Friedrichsbrunn', 'Pfeil-Denkmal – Friedrichsbrunn'),
    3990806: ('50l', 'p', 'Timmenrode – Thale'), 1576546: ('46h', 'p', 'Roßtrappe – Wienrode'), 2007815: ('45f', 'p', 'Neinstedt – Quedlinburg'), 15597110: ('45e', 'p', 'Stecklenberg – Neinstedt'), 18395978: ('51g', 'p', 'Bad Suderode – Neinstedt'),
    3888402: ('51a', 'p', 'Bad Suderode – Lauenburg'), 3406144: ('50n', 'p', 'Stecklenberg – Bad Suderode'), 15813288: ('45d', 'p', 'Lauenburg – Stecklenberg'), 1643638: ('teufelsmauer-friedrichsbrunn', 'p', 'Teufelsmauer – Stecklenberg – Friedrichsbrunn'), 1643655: ('stecklenberg-friedrichsbrunn', 'p', 'Stecklenberg – Friedrichsbrunn'),
    15813220: ('45b', 'p', 'Friedrichsbrunn – Lauenburg'), 1803967: ('rote-steiger', 'p', 'Bad Suderode – Friedrichsbrunn'), 2092525: ('44j', 'p', 'Bad Suderode – Friedrichsbrunn'), 3853777: ('47p', 'p', 'Friedrichsbrunn – Treseburg'), 3853770: ('43d', 'p', 'Friedrichsbrunn – Treseburg'),
    5742722: ('43c', 'p', 'Viktorshöhe – Friedrichsbrunn'), 15552062: ('47o', 'p', 'Bergrat-Müller-Teich – Friedrichsbrunn'), 3898650: ('46e', 'p', 'Güntersberge – Friedrichsbrunn'), 18444457: ('friedrichsbrunn-guentersberge', 'p', 'Friedrichsbrunn – Güntersberge'),
    15813219: ('45a', 'p', 'Allrode – Friedrichsbrunn'), 3197810: ('40c', 'p', 'Allrode – Treseburg'), 3197811: ('47j', 'p', 'Stiege – Allrode'), 20217531: ('allrode-stiege', 'p', 'Allrode – Stiege'), 3197809: ('40b', 'p', 'Güntersberge – Allrode'), 3853758: ('47h', 'p', 'Windenhütte – Luppbode valley', 'Windenhütte – Luppbodetal'),
    3857134: ('32d', 'p', 'Treseburg – Hasselfelde'), 546404: ('wilhelmsblick', 'p', 'Treseburg – Wilhelmsblick'), 3847236: ('43e', 'p', 'Treseburg – Todtenrode'), 3847183: ('43f', 'p', 'Hüttenrode – Todtenrode'), 3847240: ('37f', 'p', 'Altenbrak – Todtenrode'), 4046241: ('timmenrode-todtenrode', 'p', 'Timmenrode – Todtenrode'),
    15572037: ('37e', 'p', 'Altenbrak – Hasselfelde'), 15572546: ('roter-stein', 'p', 'Altenbrak – Roter Stein viewpoint', 'Altenbrak – Aussicht Roter Stein'), 15572036: ('harzkoehler', 'p', 'Altenbrak – Stemberghaus'), 15666895: ('24a', 'p', 'Blankenburg – Wendefurth'), 2677792: ('24b', 'p', 'Wendefurth – Hasselfelde'),
}

# Stretches of a long trail that people walk as a trail of their own: address, group, name, relation, from the point nearest this place on to the end
PARTS = [('bodetal', 'p', 'Bode gorge: Thale – Treseburg', 'Bodetal: Thale – Treseburg', 22603, 'Treseburg')]
# Around Thale: starts, ends or turns within this many metres of the town centre or the two crags, and does not leave the area; long trails never count
HOME = {'Thale': 1200, 'Hexentanzplatz': 600, 'Roßtrappe': 1000}

# Centres of the places in the names, to turn every line into the direction of its name
PLACE = {k: world(p) for k, p in {'Thale': (11.0365, 51.7490), 'Treseburg': (10.9690, 51.7205), 'Hexentanzplatz': (11.0262, 51.7330), 'Roßtrappe': (11.0187, 51.7352), 'Altenbrak': (10.9420, 51.7255), 'Friedrichsbrunn': (11.0420, 51.6900), 'Georgshöhe': (11.0546, 51.7330),
    'Stecklenberg': (11.0860, 51.7330), 'Lauenburg': (11.0730, 51.7255), 'Neinstedt': (11.0880, 51.7500), 'Timmenrode': (11.0000, 51.7720), 'Wienrode': (10.9780, 51.7560), 'Quedlinburg': (11.1470, 51.7890), 'Bad Suderode': (11.1200, 51.7300), 'Teufelsmauer': (11.0824, 51.7579), 'Viktorshöhe': (11.0826, 51.6863),
    'Güntersberge': (10.9800, 51.6440), 'Allrode': (10.9680, 51.6790), 'Stiege': (10.8870, 51.6660), 'Hasselfelde': (10.8530, 51.6920), 'Todtenrode': (10.9530, 51.7370), 'Hüttenrode': (10.8990, 51.7650), 'Stemberghaus': (10.8870, 51.7130), 'Blankenburg': (10.9560, 51.7880), 'Wendefurth': (10.9050, 51.7390), 'Windenhütte': (10.9470, 51.6950)}.items()}
TO = {'hexenstieg': 'Thale', 'het': 'Thale', 'teufelsmauerstieg': 'Neinstedt', 'klosterwanderweg': 'Quedlinburg', 'e11': 'Bad Suderode', 'hexenweg': 'Treseburg', 'bode-selke-stieg': 'Güntersberge', 'brunhildenstieg': 'Roßtrappe', 'kaiserweg': 'Güntersberge'}

dist = lambda a, b: math.hypot(a[0] - b[0], a[1] - b[1])
length = lambda c: sum(map(dist, c, c[1:]))

# ---------- ways: Overture cuts and joins them, "between" says which part of a segment a way is ----------
ways, names = collections.defaultdict(list), {}
for r in pq.read_table(D + 'segment.parquet', columns=['geometry', 'sources']).to_pylist():
    c = [world(p) for p in shapely.from_wkb(r['geometry']).coords]
    for s in r['sources']:
        m = re.match(r'w(\d+)@', s['record_id'] or '')
        if not m: continue
        q = c
        if s['between']:
            at = [0.]
            for a, b in zip(c, c[1:]): at.append(at[-1] + dist(a, b))
            i, j = (min(range(len(c)), key=lambda k: abs(at[k] / at[-1] - f)) for f in s['between'])
            if j <= i: continue
            q = c[i:j + 1]
        ways[int(m[1])].append(q)
town = unary_union([shapely.transform(shapely.from_wkb(r['geometry']), lambda a: np.array([world(p) for p in a])) for r in pq.read_table(D + 'division_area.parquet').to_pylist() if r['names']['primary'] == 'Thale' and r['class'] == 'land'])
print('town', round(town.area / 1e6), 'km2'); near = town.buffer(1500)

h = np.load(D + 'heights.npz'); A, Z, X0, Y0, TS = h['a'], int(h['z']), int(h['x0']), int(h['y0']), int(h['s'])
def height(P):
    P = np.asarray(P); e, n = P[:, 0] * C + P[:, 1] * S, P[:, 0] * S - P[:, 1] * C; lo, la = LON + e / KX, LAT + n / KY; k = 2 ** Z
    return map_coordinates(A, [((1 - np.arcsinh(np.tan(np.radians(la))) / np.pi) / 2 * k - Y0) * TS - .5, ((lo + 180) / 360 * k - X0) * TS - .5], order=1)

# ---------- one line out of the ways of a trail ----------
def pieces(ids):
    out, single = [], False  # single: the piece is one way so far, so its direction is still open
    for i in ids:
        g = ways.get(i)
        if not g: continue
        g = linemerge(g) if len(g) > 1 else shapely.LineString(g[0])
        for c in ([list(x.coords) for x in g.geoms] if hasattr(g, 'geoms') else [list(g.coords)]):
            if out:
                e = out[-1]; same = lambda a, b: dist(a, b) < .5
                if same(e[-1], c[0]): e += c[1:]; single = False; continue
                if same(e[-1], c[-1]): e += c[::-1][1:]; single = False; continue
                if single and same(e[0], c[0]): e.reverse(); e += c[1:]; single = False; continue
                if single and same(e[0], c[-1]): e.reverse(); e += c[::-1][1:]; single = False; continue
            out.append(c); single = True
    return out
def chain(P, gap=60):  # the longest piece, continued at both ends; what is left over are branches
    P = sorted(P, key=length, reverse=True); main = P.pop(0); more = True
    while more:
        more = False
        for k, c in enumerate(P):
            for q in (c, c[::-1]):
                if dist(main[0], main[-1]) < 1: break
                if dist(main[-1], q[0]) < gap: main = main + q; more = True
                elif dist(q[-1], main[0]) < gap: main = q + main; more = True
                if more: break
            if more: P.pop(k); break
    return main, [c for c in P if length(c) > 80]
def cut(c):  # keeps what runs near the town, from the first point inside to the last
    i = [k for k, p in enumerate(c) if near.contains(shapely.Point(p))]; return c[i[0]:i[-1] + 1] if len(i) > 1 else None
def even(c, step):
    L = shapely.LineString(c); n = max(2, round(L.length / step) + 1); return np.array([L.interpolate(t).coords[0] for t in np.linspace(0, L.length, n)])
def climb(c):
    """Up and down along a line. The laser scan also sees the slope beside a narrow path, so the heights are smoothed over about 100 m, and ups and downs under 3 m do not count."""
    P = even(c, 10); y = height(P); k = 11 if len(y) > 30 else 3; y = np.convolve(np.pad(y, k // 2, mode='edge'), np.hanning(k + 2)[1:-1] / np.hanning(k + 2).sum(), 'valid'); up = down = 0; ref = y[0]
    for v in y:
        if v - ref >= 3: up += v - ref; ref = v
        elif ref - v >= 3: down += ref - v; ref = v
    return y, up, down

# ---------- places along the way ----------
SKIP = re.compile(r'Tunnel|Rundweg|Tourist|Parkplatz|Kurpark|weg$|str(aße|\.)|Bahn|Chaussee|gasse|Brennerpass|Modell|Stollen')
KIND = {'viewpoint': 'v', 'cliff': 'r', 'rock': 'r', 'stone': 'r', 'bare_rock': 'r', 'peak': 'p', 'cave_entrance': 'c', 'bridge': 'b'}; spots = []
for f in ('infrastructure', 'land'):
    for r in pq.read_table(D + f + '.parquet', columns=['geometry', 'names', 'class']).to_pylist():
        n = (r['names'] or {}).get('primary')
        if n and r['class'] in KIND and not SKIP.search(n) and (r['class'] != 'bridge' or n in ('Teufelsbrücke', 'Hexenbrücke', 'Zinnoberbrücke', 'Katerstieg', 'Schwarze Brücke', 'Rolandseck', 'Marienbrücke')):
            g = shapely.from_wkb(r['geometry']).centroid; spots.append((n, KIND[r['class']], world((g.x, g.y))))
def along(c):
    L = shapely.LineString(c); best = {}
    for n, k, p in spots:
        q = shapely.Point(p); d = L.distance(q)
        if d < {'b': 25, 'p': 60}.get(k, 80) and (n not in best or d < best[n][0]): best[n] = (d, k, L.project(q))
    out = []
    for n, (d, k, at) in sorted(best.items(), key=lambda e: (e[1][1] != 'v', e[1][0])):
        if all(abs(at - o[1]) > 90 for o in out): out.append((n, round(at), k))
    return sorted(out, key=lambda o: o[1])

# ---------- the sign on the trees; left out where the map contradicts itself ----------
COL = {'rot': 'red', 'gelb': 'yellow', 'grün': 'green', 'blau': 'blue'}
SHAPE = [('dreieck', 'triangle'), ('quadrat', 'rectangle'), ('balken', 'bar'), ('punkt', 'dot'), ('kreisscheibe', 'dot'), ('kreuz', 'x'), (' x', 'x')]
PLAIN = {'r4', 'gondelteich', 'klosterwanderweg'}  # sources disagree, or the sign is a shape of its own
def sign(t):
    m = re.fullmatch(r'[a-z]*:[a-z]*:(red|yellow|green|blue)_(dot|triangle|rectangle|bar|x)', t.get('osmc:symbol', '')); s = (t.get('symbol') or '').lower()
    word = next(((v, w) for k, v in COL.items() if s.startswith(k) for a, w in SHAPE if a in s), None); code = m and (m[1], m[2])
    return None if code and word and code != word else code or word

routes = {r['id']: r for r in json.load(open(D + 'routes.json'))}; out = []; seen = set()
for i, key, group, en, de, start in [(i, k, g, en, [de], start) for k, g, en, de, i, start in PARTS] + [(i, k, g, en, de, None) for i, (k, g, en, *de) in LIST.items()]:
    r = routes[i]; t = r['tags']; ids = [w for w, role in r['ways'] if role in ('', 'main', 'forward', 'backward')]; lost = sum(w not in ways for w in ids)
    whole, rest = chain(pieces(ids)); part = cut(whole); rest = [q for c in rest if (q := cut(c))]
    if start:  # only this stretch, without branches
        k = min(range(len(part)), key=lambda k: dist(part[k], PLACE[start])); part = max(part[:k + 1], part[k:], key=lambda c: -dist(c[0] if c[-1] == part[k] else c[-1], PLACE['Thale'])); whole, rest = part, []
    ends = [PLACE[k] for k in en.split(': ')[-1].split(' – ') if k in PLACE] if group == 'p' and ' – ' in en else []; a, b = (ends[0], ends[-1]) if len(ends) > 1 else (None, PLACE.get(TO.get(key)))
    turned = b and (dist(part[0], b) - (dist(part[0], a) if a else 0) < dist(part[-1], b) - (dist(part[-1], a) if a else 0)); part = part[::-1] if turned else part
    closed = dist(whole[0], whole[-1]) < 40; full = bool(start) or lost < 3 and length(part) > .995 * length(whole); L = length(part)
    y, up, down = climb(part); prof = even(part, L / 80); ph = np.interp(np.linspace(0, 1, 81), np.linspace(0, 1, len(y)), y)
    simple = lambda c: np.array(shapely.LineString(c).simplify(1.2).coords)
    def pack(c): q = np.round(simple(c)).astype(int); return ' '.join(map(str, np.diff(q, axis=0, prepend=[[0, 0]]).ravel()))
    o = {'id': key, 'osm': i, 'g': group, 'n': [en, de[0] if de else en], 'len': round(L), 'up': int(round(up, -1)), 'down': int(round(down, -1)), 'h': [round(float(v)) for v in ph], 'p': [pack(part)] + [pack(c) for c in rest], 'at': along(part)}
    if closed: o['loop'] = 1
    if group != 'l' and full and any(dist(e, PLACE[k]) < m for e in (part[0], part[-1]) for k, m in HOME.items()): o['home'] = 1
    if not full: o['cut'] = 1
    if key not in PLAIN and (s := sign(t)): o['sign'] = s
    if re.fullmatch(r'\d\d ?[A-Z]', t.get('ref', '')): o['ref'] = t['ref'].replace(' ', '')
    out.append(o); assert key not in seen; seen.add(key)
    print(f"{key:28} {L / 1000:5.1f} km (tag {t.get('distance')}) up {up:4.0f} down {down:4.0f} lost {lost} branches {[round(length(c)) for c in rest]} {'loop' if closed else ''} {'home' if 'home' in o else ''} {'cut' if not full else ''} {o.get('sign')} {'turned' if turned else ''} {[round(dist(part[0], a)), round(dist(part[-1], b))] if a else ''} {[q[0] for q in o['at']]}")
used = {w for r in routes.values() for w, _ in r['ways'] if w in ways}  # every marked trail in the map, each path counted once, inside the town only
net = unary_union([shapely.LineString(c) for w in used for c in ways[w]]).intersection(town).length; count = sum(any(shapely.LineString(c).intersects(town) for w, _ in r['ways'] for c in ways.get(w, [])) for r in routes.values()); print('marked paths in the town', round(net / 1000, 1), 'km,', count, 'trails touch it')
with open(OUT, 'w') as f:
    f.write('// Generated by ehw/tools/trail-bake/bake.py, do not edit. Courses: © OpenStreetMap contributors (ODbL 1.0), state of ' + max(r['changed'] for r in routes.values()) + '; heights: © LVermGeo Sachsen-Anhalt via Mapterhorn (dl-de/by-2-0), changed.\n')
    f.write('// len, up, down in metres; h: 81 heights above sea level, evenly spaced; p: main line, then branches, in metres as differences x z; at: places [name, metres from the start, kind]; home: around Thale itself\n')
    f.write(f"export const STATE = '{max(r['changed'] for r in routes.values())}', NET = {round(net / 1000)}; // NET: km of marked paths inside the town, each counted once\n")
    f.write('export const TRAILS = [\n' + ',\n'.join('  ' + json.dumps(o, ensure_ascii=False, separators=(',', ':')) for o in out) + '\n];\n')
print(len(out), 'trails', os.path.getsize(OUT) // 1000, 'kB')
