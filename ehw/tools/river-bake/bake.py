# Bakes the bed, banks and course of the Bode for river.js. Usage: python bake.py <data folder> <output js>   (see README.md)
# Whole grid cells of the terrain levels "near" and "gorge" along the river are replaced by a finer grid. Stored are the
# differences to the drawn terrain, which are 0 along the outer edge so that both surfaces join without a gap.
import sys, os, re, json, math, zlib, base64, numpy as np
from rasterio.warp import transform
from scipy.ndimage import map_coordinates, gaussian_filter1d, median_filter
from scipy.spatial import cKDTree
from shapely.geometry import LineString
D, OUT = sys.argv[1] + '/', sys.argv[2]; SITE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../site/')
LON, LAT, Y0 = 11.028333, 51.745556, 171; KX = 111320 * math.cos(math.radians(LAT)); KY = 111240; C, S = math.cos(math.pi / 6), .5

# ---- laser heights (heights.py), 1 m grid in UTM 32N
f = np.load(D + 'dgm1.npz'); A, E0, N0 = f['h'], int(f['e0']), int(f['n0'])
def real(x, z):
    x, z = np.asarray(x, float), np.asarray(z, float); e, n = x * C + z * S, x * S - z * C
    E, N = map(np.array, transform('EPSG:4326', 'EPSG:25832', (LON + e / KX).ravel(), (LAT + n / KY).ravel()))
    return map_coordinates(A, [N0 + A.shape[0] - N - .5, E - E0 - .5], order=1, mode='nearest').reshape(x.shape) - Y0

# ---- the terrain as drawn
src = open(SITE + 'terrain-data.js').read(); LV = {}
for m in re.finditer(r"\{name:'(near|gorge)',cx:(-?\d+),cz:(-?\d+),n:(\d+),s:(\d+),m:\d+,h:'([^']+)'", src):
    n = int(m[4]); d = np.frombuffer(zlib.decompress(base64.b64decode(m[6])), '<i2').reshape(n, n).astype(int); d[:, 0] = np.cumsum(d[:, 0]); s = int(m[5]); h = (n - 1) * s // 2
    LV[m[1]] = dict(H=np.cumsum(d, 1) / 5, x0=int(m[2]) - h, z0=int(m[3]) - h, n=n, s=s)
def drawn(l, x, z):
    H, s, n = l['H'], l['s'], l['n']; u, v = (x - l['x0']) / s, (z - l['z0']) / s; i, j = np.clip(np.floor(u).astype(int), 0, n - 2), np.clip(np.floor(v).astype(int), 0, n - 2); a, b = u - i, v - j
    return np.where(a + b <= 1, H[j, i] + a * (H[j, i + 1] - H[j, i]) + b * (H[j + 1, i] - H[j, i]), H[j + 1, i + 1] + (1 - a) * (H[j + 1, i] - H[j + 1, i + 1]) + (1 - b) * (H[j, i + 1] - H[j + 1, i + 1]))

# ---- course: the mapped middle line, moved into the channel that the laser scan shows
def cut(P, STEP):
    L = LineString(P); st = np.arange(0, L.length, STEP); P = np.array([L.interpolate(t).coords[0] for t in st]); T = np.gradient(P, axis=0); T = gaussian_filter1d(T, 2, axis=0); T /= np.hypot(*T.T)[:, None]
    return st, P, np.c_[-T[:, 1], T[:, 0]]
off = np.arange(-16, 16.01, .5)
def trace(file, reaches, least): # points every 4 m, half width, water level, depth
    co = np.array(json.load(open(os.path.dirname(os.path.abspath(__file__)) + '/' + file)), float).reshape(-1, 2)
    for turn in range(4):
        st, P, N = cut(co, 4); R = real(P[:, :1] + N[:, :1] * off, P[:, 1:] + N[:, 1:] * off); near = abs(off) <= reaches[turn]
        low = np.where(near, R, 1e9).min(1); a, b = np.zeros(len(P)), np.zeros(len(P))
        for i in range(len(P)):
            ok = R[i] < low[i] + .3; k = np.argmin(np.where(ok & near, abs(off), 99)); p = q = k
            while p > 0 and ok[p - 1]: p -= 1
            while q < len(off) - 1 and ok[q + 1]: q += 1
            a[i], b[i] = off[p], off[q]
        a, b = median_filter(a, 5), median_filter(b, 5); a, b = gaussian_filter1d(a, 1.2), gaussian_filter1d(b, 1.2); mid = (a + b) / 2; co = P + N * mid[:, None]; co = gaussian_filter1d(co, .8, axis=0, mode='nearest') if turn < 3 else co
        hw = np.clip((b - a) / 2, least, 13)
    L = LineString(co); st, P, N = cut(co, 4); q = np.linspace(0, len(hw) - 1, len(P)); hw = np.interp(q, np.arange(len(hw)), hw)
    o3 = np.arange(-3, 3.1, 1) if least > 2 else np.arange(-1, 1.1, .5); lvl = np.median(np.sort(real(P[:, :1] + N[:, :1] * o3, P[:, 1:] + N[:, 1:] * o3), 1)[:, :4], 1); lvl = np.minimum.accumulate(lvl)
    fall = np.maximum(0, -np.gradient(gaussian_filter1d(lvl, 1.5), 4)); deep = np.clip(1.0 - 14 * gaussian_filter1d(fall, 2), .45, 1.0) # depth is assumed: shallow where steep
    print(file, 'length', round(L.length), 'level', lvl[0].round(1), lvl[-1].round(1), 'width', np.percentile(2 * hw, [5, 50, 95]).round(1)); return P, hw, lvl, deep, fall
P, hw, lvl, deep, fall = trace('course.json', [16, 12, 9, 9], 2.6)

# At x = ±3200 m the squares of the wider town (areas.js) go on, with the river as a band on a 20 m grid. Over the last 90 m the
# bed and the water run out into that grid, so that both meet.
def inner(X): t = np.clip((3200 - abs(X)) / 90, 0, 1); return t * t * (3 - 2 * t)
true, lvl = lvl, None; lvl = inner(P[:, 0]) * true + (1 - inner(P[:, 0])) * (drawn(LV['near'], np.clip(P[:, 0], -3199, 3199), P[:, 1]) + .45)

# The side arm past the leisure park at the lifts, which leaves the river at (-291, 432) and comes back at (-180, 45)
aP, ahw, alvl, adeep, _ = trace('arm.json', [5, 4, 4, 4], 1.7); adeep = adeep * .8 # less water than in the river: assumed
given = np.array(json.load(open(os.path.dirname(os.path.abspath(__file__)) + '/arm.json')), float).reshape(-1, 2)
river = lambda q: (lambda d, i: (d - hw[i], true[i]))(*cKDTree(P).query(q))
ok = river(aP)[0] > .5; ends = lambda v, a, b: np.concatenate([[a], v[ok], [b]]) # where both waters meet the trace is lost: straight on to the given ends
aP = np.concatenate([given[:1], aP[ok], given[-1:]]); ahw = ends(ahw, 3.2, ahw[ok][-1]); adeep = ends(adeep, .8, .8); alvl = ends(alvl, *(river(given[[0, -1]])[1] - .03)); alvl = np.minimum.accumulate(np.clip(alvl, alvl[-1], alvl[0]))
_s = np.r_[0, np.cumsum(np.hypot(*np.diff(aP, axis=0).T))]; _t = np.arange(0, _s[-1], 4); aP = np.c_[np.interp(_t, _s, aP[:, 0]), np.interp(_t, _s, aP[:, 1])]; ahw, alvl, adeep = (np.interp(_t, _s, v) for v in (ahw, alvl, adeep))

# ---- target heights around the river
class Way: # nearest point of a course, and its width, level and depth there
    def __init__(o, P, w, y, t): L = LineString(P); o.dd = np.arange(0, L.length, .5); o.L = L.length; o.v = (w, y, t); o.tree = cKDTree(np.array([L.interpolate(k).coords[0] for k in o.dd]))
    def __call__(o, X, Z): d, i = o.tree.query(np.c_[X.ravel(), Z.ravel()]); return [d.reshape(X.shape)] + [np.interp(o.dd[i], np.linspace(0, o.L, len(v)), v).reshape(X.shape) for v in o.v]
WAYS = [Way(P, hw, true, deep), Way(aP, ahw, alvl, adeep)]
geo = open(SITE + 'geo.js').read(); rails = [r for r in json.loads(re.search(r'export const RAILS = (\[.*?\]);\n', geo, re.S)[1])]; rt = cKDTree(np.concatenate([np.array([LineString(r).interpolate(t).coords[0] for t in np.arange(0, LineString(r).length, 2)]) for r in rails if len(r) > 1]))
def town(X): s = lambda t: (lambda t: t * t * (3 - 2 * t))(np.clip(t, 0, 1)); return s((X - 500) / 60) * s((1700 - X) / 60) # 1 along the streets of the town, where the exact ground reaches 45 m from the water
def delta(l, X, Z):
    X, Z = np.asarray(X, float), np.asarray(Z, float); m = drawn(l, X, Z); r = real(X, Z); h = e = None
    for way in WAYS:
        d, w, y, t = way(X, Z); f = d - w
        n = np.where(f < 0, y - .08 - t * np.clip(1 - (d / w) ** 2, 0, 1) ** .7, np.where(f < .9, y - .08, np.where(f < 3, np.maximum(r, y + .15 + .12 * f), r)))
        h, e = (n, f) if h is None else (np.where((f < .9) & (e < .9), np.minimum(h, n), np.where(f < e, n, h)), np.minimum(e, f))
    flat = abs(m) < .11; wide = town(X) * np.clip((5 - (m - r)) / 2, 0, 1) # not where the land climbs to the works yard, which is drawn level
    q = np.clip((e - np.where(flat, 3, 8 + 37 * wide)) / np.where(flat, 11, 12), 0, 1); q = 1 - q * q * (3 - 2 * q); k = np.clip((rt.query(np.c_[X.ravel(), Z.ravel()])[0].reshape(X.shape) - 4) / 5, 0, 1)
    return (h - m) * q * np.where(flat, k, 1) * inner(X)
def reach(X, Z): return np.min([(lambda q: q[0] - q[1])(way(X, Z)) for way in WAYS], 0)

# ---- which cells, and how fine: 1 m around the Bodekessel, 2 m down to the end of the works, 4 m further out
KESSEL = (-1470, 300, -1230, 560); PATCH = [('gorge', 1), ('gorge', 2), ('near', 2), ('near', 4)]; g = LV['gorge']; gx1, gz1 = g['x0'] + (g['n'] - 1) * g['s'], g['z0'] + (g['n'] - 1) * g['s']; cells = {}
for name, l in LV.items():
    s, n = l['s'], l['n']; j, i = np.mgrid[0:n - 1, 0:n - 1]; x, z = l['x0'] + (i + .5) * s, l['z0'] + (j + .5) * s; r = np.full(x.shape, 99.); u = np.linspace(-.5, .5, 5) * s
    ok = np.min([way(x, z)[0] for way in WAYS], 0) < 100; r[ok] = np.min([reach(x[ok] + a, z[ok] + b) for a in u for b in u], 0)
    for b, a in zip(*np.where(r < 20 + 37 * town(x))):
        X, Z = x[b, a], z[b, a]
        if name == 'near' and g['x0'] < X < gx1 and g['z0'] < Z < gz1: continue
        if abs(X) > 3200 or abs(Z) > 3200: continue
        cells[(name, a, b)] = (0 if KESSEL[0] < X < KESSEL[2] and KESSEL[1] < Z < KESSEL[3] else 1) if name == 'gorge' else 2 if -2300 < X < 760 else 3
out, count = [], 0
def neighbour(name, a, b, dx, dz): # the patch step beyond an edge, None where the plain terrain begins
    l = LV[name]; k = cells.get((name, a + dx, b + dz));
    if k is not None: return PATCH[k][1]
    s = l['s']; X, Z = l['x0'] + (a + .5 + dx * .51) * s, l['z0'] + (b + .5 + dz * .51) * s
    for nm, o in LV.items():
        if nm != name: k = cells.get((nm, int((X - o['x0']) // o['s']), int((Z - o['z0']) // o['s'])));
        if nm != name and k is not None and (nm == 'gorge') == (g['x0'] < X < gx1 and g['z0'] < Z < gz1): return PATCH[k][1]
    return None
for p, (name, step) in enumerate(PATCH):
    l = LV[name]; mine = [(a, b) for (nm, a, b), k in cells.items() if k == p]; k = l['s'] // step; a0, b0 = min(a for a, b in mine), min(b for a, b in mine); a1, b1 = max(a for a, b in mine) + 1, max(b for a, b in mine) + 1
    nx, nz = (a1 - a0) * k + 1, (b1 - b0) * k + 1; Q = np.zeros((nz, nx)); use = np.zeros((nz, nx), bool)
    for a, b in mine: use[(b - b0) * k:(b - b0 + 1) * k + 1, (a - a0) * k:(a - a0 + 1) * k + 1] = True
    j, i = np.where(use); x, z = l['x0'] + a0 * l['s'] + i * step, l['z0'] + b0 * l['s'] + j * step; Q[j, i] = delta(l, x, z)
    for a, b in mine: # edges: 0 beside the plain terrain, straight between the coarser neighbour's points
        for dx, dz in ((-1, 0), (1, 0), (0, -1), (0, 1)):
            t = neighbour(name, a, b, dx, dz)
            if t == step or t is not None and t < step: continue
            i0, j0 = (a - a0) * k, (b - b0) * k; sl = (slice(j0, j0 + k + 1), i0 + (k if dx > 0 else 0)) if dx else (j0 + (k if dz > 0 else 0), slice(i0, i0 + k + 1))
            if t is None: Q[sl] = 0
            else: r = t // step; v = Q[sl]; Q[sl] = np.interp(np.arange(k + 1), np.arange(0, k + 1, r), v[::r])
    v = np.round(Q * 10).astype(np.int32); count += use.sum(); e = v.copy(); e[:, 1:] -= v[:, :-1]; e = np.where(use, e, 0); v0 = np.where(use, v, 0); e = v0.copy(); e[:, 1:] -= v0[:, :-1]
    print(name, step, 'cells', len(mine), 'grid', nx, nz, 'points', use.sum(), 'difference', Q.min().round(1), Q.max().round(1)); out.append(dict(level=name, step=step, a=a0, b=b0, nx=nx, nz=nz, cells=[c for a, b in sorted(mine, key=lambda c: (c[1], c[0])) for c in (a - a0, b - b0)], q=e.astype('<i2').tobytes()))
z = lambda b: base64.b64encode(zlib.compress(b, 9)).decode(); diff = lambda v, k: np.diff(np.round(np.asarray(v) * k).astype(int), prepend=0).astype('<i2').tobytes()
s = ("// Baked by tools/river-bake/bake.py. Heights and water level: laser scan (DGM1) of LVermGeo Sachsen-Anhalt, dl-de/by-2-0, via Mapterhorn, changed.\n"
     "// Course: OpenStreetMap contributors (ODbL), moved into the channel seen in the laser scan. The depth of the water is assumed.\n"
     "// PATCHES: finer ground along the river as differences to the terrain, 0.1 m steps. LINE, and ARM for the side arm: every 4 m x, z, half width, water level, depth (0.1, 0.1, 0.1, 0.05, 0.05 m).\n")
s += 'export const PATCHES = [' + ',\n'.join("{level:'%s',step:%d,a:%d,b:%d,nx:%d,nz:%d,cells:'%s',q:'%s'}" % (o['level'], o['step'], o['a'], o['b'], o['nx'], o['nz'], z(np.array(o['cells'], '<i2').tobytes()), z(o['q'])) for o in out) + '];\n'
for name, q in (('LINE', (P, hw, lvl, deep)), ('ARM', (aP, ahw, alvl, adeep))): s += "export const %s = '%s';\n" % (name, z(diff(q[0][:, 0], 10) + diff(q[0][:, 1], 10) + diff(q[1], 10) + diff(q[2], 20) + diff(q[3], 20)))
open(OUT, 'w').write(s); print('points', count, 'size', len(s)); np.savez(D + 'line', aP=aP, ahw=ahw, alvl=alvl, P=P, hw=hw, lvl=lvl, deep=deep, fall=fall)
