"""Heights of the mapped walls and hedges, from the length of their shadows on aerial photos.

    python3 measure.py DATA PHOTOS LOD2     writes DATA/heights.json (README.md)
"""
import sys, os, glob, gzip, json, math, re, numpy as np
from collections import defaultdict
from multiprocessing import Pool
from PIL import Image
from scipy.ndimage import map_coordinates
from common import lines, utm
Image.MAX_IMAGE_PIXELS = None
D, PHOTOS, LOD2 = sys.argv[1:4]
FLIGHTS = ('2014-03-29', '2016-04-21')  # leafless, with crisp shadows; those of 2018 are too soft
LIMIT = {'wall': 4, 'retaining_wall': 5, 'hedge': 5}  # metres; a longer shadow comes from a house or a tree
LAT = math.radians(51.75)


def declination(date):
    y, m, d = map(int, date.split('-')); n = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334][m - 1] + d + (y % 4 == 0 and m > 2)
    return math.radians(23.44) * math.sin(math.radians(360 / 365.24 * (n - 80.3)))


def sun(date, hour):  # solar time from noon -> direction of the shadow (east, north), length of a shadow for 1 m of height, elevation
    d, w = declination(date), math.radians(15 * hour)
    h = math.asin(math.sin(LAT) * math.sin(d) + math.cos(LAT) * math.cos(d) * math.cos(w))
    e, n = -math.cos(d) * math.sin(w), math.cos(LAT) * math.sin(d) - math.sin(LAT) * math.cos(d) * math.cos(w); l = math.hypot(e, n)
    return -e / l, -n / l, 1 / math.tan(h), math.degrees(h)


def houses(e, n):  # wall corners of the survey's buildings in this tile: ring, height
    out = []
    for f in glob.glob(f'{LOD2}/LoD2_32_{e}_{n}_2_ST*.gml.gz'):
        for b in re.split(r'<bldg:Building ', gzip.open(f, 'rt').read())[1:]:
            h = re.search(r'measuredHeight[^>]*>([\d.]+)', b); g = re.search(r'GroundSurface.*?<gml:posList[^>]*>([^<]+)', b, re.S)
            if h and g: out.append((np.array(g[1].split(), float).reshape(-1, 3)[:, :2], float(h[1])))
    return out


class Photo:
    def __init__(self, e, n, date):
        self.e, self.n, self.date = e * 1000, n * 1000 + 2000, date
        self.a = np.asarray(Image.open(f'{PHOTOS}/32{e}{n}_{date}_rgb.jpg').convert('L')); self.px = 2000 / self.a.shape[0]

    def at(self, E, N): return map_coordinates(self.a, [(self.n - N) / self.px - .5, (E - self.e) / self.px - .5], order=1, mode='nearest', output=np.float32)

    def clock(self, H):  # the hour at which the shadows of the houses fall where the photo is dark
        pick = [(p, h) for p, h in H if 4 < h < 14 and len(p) < 12][:: max(1, len(H) // 400)]; best = []
        for t in np.arange(-3.5, 4.01, .1):
            e, n, k, _ = sun(self.date, t); s = []
            for p, h in pick:  # just inside and just outside the end of the shadow of the eaves side
                c = p.mean(0); a = p[np.argsort(-(p - c) @ (e, n))[:1]][0]; q = a + (c - a) * .15
                r = np.arange(.6, 1.6, .2) * k * h * .62; r = np.r_[np.linspace(.8, k * h * .5, 6), k * h * 1.45 + np.arange(0, 2, .5)]
                v = self.at(q[0] + e * r, q[1] + n * r); s.append(v[6:].mean() - v[:6].mean())
            best.append((np.median(s), t))
        return max(best)


def rows(P, step=.25):
    o = []
    for a, b in zip(P, P[1:]):
        l = math.dist(a, b)
        if l < .5: continue
        t = (np.arange(0, l, step) + step / 2) / l; t = t[t < 1]; u = ((b[0] - a[0]) / l, (b[1] - a[1]) / l)
        o.append(np.column_stack([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, np.full(len(t), u[1]), np.full(len(t), -u[0])]))
    return o


OFF = np.arange(-2.4, 8, .1)
def shadow(photo, s, R, kind):  # one straight piece: height, contrast
    e, n, k, _ = s; q = R[0, 2] * e + R[0, 3] * n; sg = 1 if q > 0 else -1
    if abs(q) < .35 or len(R) < 10: return None
    v = photo.at(R[:, 0] + OFF[:, None] * R[:, 2] * sg, R[:, 1] + OFF[:, None] * R[:, 3] * sg)
    p = np.median(v, 1); far = np.percentile(p[45:], 70); lit = max(far, np.percentile(p[:24], 60))
    j = 10 + int(np.argmin(p[10:52])); lo = p[j]; th = (lit + lo) / 2
    if lit - lo < 22: return None
    a = b = j
    while a > 0 and p[a - 1] < th: a -= 1
    while b < len(p) - 1 and p[b + 1] < th: b += 1
    if a == 0 or b > len(p) - 3 or not -1.4 < OFF[a] < 1.6: return None  # dark for another reason: a tree, a house
    return (b - a + 1) * .1 / abs(q) / k, float(lit - lo), float(OFF[a] * sg)


L = [l for l in lines(D) if l['kind'] in LIMIT]
for l in L: l['utm'] = np.column_stack(utm(*np.array(l['p']).T))


def tile(job):
    (e, n), I = job; out = {}; H = houses(e, n)
    for f in sorted(glob.glob(f'{PHOTOS}/32{e}{n}_*_rgb.jpg')):
        date = f.split('_')[-2]
        if date not in FLIGHTS or len(H) < 20: continue
        ph = Photo(e, n, date); c, t = ph.clock(H); s = sun(date, t); m = 0
        for i in I:  # pieces of about 5 m, so that a tree or a house spoils only its own piece
            r = [x for R in rows(L[i]['utm']) for Q in np.array_split(R, max(1, round(len(R) / 20))) if (x := shadow(ph, s, Q, L[i]['kind'])) and .3 < x[0] < LIMIT[L[i]['kind']]]
            if r: m += 1; out.setdefault(L[i]['id'], {})[date] = [[round(v, 2) for v in x] for x in r]
        print(e, n, date, f'{len(H)} houses, contrast {c:.0f}, {t:+.1f} h from noon, sun {s[3]:.1f} deg, shadow to {math.degrees(math.atan2(s[0], s[1])):.0f} deg; {m} of {len(I)} lines', flush=True)
    return out


if __name__ == '__main__':
    tiles = defaultdict(list)
    for i, l in enumerate(L):
        m = l['utm'].mean(0); tiles[int(m[0] // 2000 * 2), int(m[1] // 2000 * 2)].append(i)
    out = {}
    with Pool(4) as pool:
        for o in pool.imap_unordered(tile, sorted(tiles.items(), key=lambda t: -len(t[1]))): out.update(o)
    json.dump(out, open(D + '/heights.json', 'w'))
