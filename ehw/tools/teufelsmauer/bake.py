"""Bakes the Teufelsmauer near Weddersleben for ehw/site/wall.js.

    python bake.py <data folder> <site folder>

wall-data.js: a square of ground on a 10 m grid and the rocks in a few hundred triangles, for the view from afar.
wall-detail.js: fine ground beside the rocks, the rocks, trees and shrubs, and traces on the ground. Loaded near the wall.
README.md in this folder names the input files and says what is measured and what is made up. Heights are metres above y = 0 (171 m above sea level).
"""
import base64, io, math, os, sys, zlib
import numpy as np, pyfqmr
from PIL import Image
from pyproj import Transformer
from scipy import ndimage as ni
from scipy.interpolate import griddata
from skimage.measure import marching_cubes

D, SITE = sys.argv[1], sys.argv[2]
LON, LAT = 11.028333, 51.745556
KX, KY, C, S, Y0 = 111320 * math.cos(math.radians(LAT)), 111240, math.cos(math.pi / 6), .5, 171.0
BOX = (2480, 4720, -1040, 1200)     # x0, x1, z0, z1: a square on the 80 m lines of the wide landscape
STEP, FINE = 10, .4                 # ground grid, fine ground beside the rocks
LIFT = .3                           # the surface from images lies this much above the laser ground on open grass
VOX = .3                            # rock detail
PARTS = {'papen': (2880, 3440, -1040, -400), 'mittel': (3440, 3850, -400, 520), 'koenig': (3850, 4320, 520, 1200)}
# line of the rocks on the aerial image, EPSG:25832, and how far to both sides stone is looked for
CREST = {
    'papen': (13, [(642134, 5737016), (642168, 5737009), (642224, 5736994), (642270, 5736970), (642306, 5736964), (642346, 5736938), (642394, 5736920), (642452, 5736906)]),
    'mittel': (15, [(643076, 5736590), (643116, 5736572), (643154, 5736556), (643192, 5736534), (643220, 5736514), (643250, 5736494), (643280, 5736474), (643304, 5736460), (643340, 5736440)]),
    'koenig': (14, [(643640, 5736232), (643656, 5736214), (643748, 5736162), (643860, 5736108), (643972, 5736056), (644020, 5736040), (644092, 5736024), (644110, 5736016)])}
TRIS = {'papen': (9000, 16000, 200), 'mittel': (9000, 46000, 500), 'koenig': (13000, 66000, 700)}   # ground, rocks, rocks from afar
to_utm = Transformer.from_crs(4326, 25832, always_xy=True)
to_deg = Transformer.from_crs(25832, 4326, always_xy=True)


def lonlat(x, z):
    e, n = x * C + z * S, x * S - z * C
    return LON + e / KX, LAT + n / KY


def world(e, n):
    lo, la = to_deg.transform(e, n)
    a, b = (lo - LON) * KX, (la - LAT) * KY
    return a * C + b * S, a * S - b * C


laser_ = np.load(D + '/dgm.npz')


def laser(x, z):
    """Laser-scan ground (1 m), from web mercator tiles"""
    lo, la = lonlat(x, z)
    k, s = 2 ** int(laser_['z']), int(laser_['s'])
    X, Y = (lo + 180) / 360 * k, (1 - np.arcsinh(np.tan(np.radians(la))) / np.pi) / 2 * k
    return ni.map_coordinates(laser_['a'], [(Y - int(laser_['y0'])) * s - .5, (X - int(laser_['x0'])) * s - .5], order=1, mode='nearest') - Y0


def smooth(a, b, v):
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


class Survey:
    """One crop of the 20 cm surface: heights, plant index (from infrared) and the aerial image of 2026"""
    def __init__(self, name):
        f, p = np.load(f'{D}/sv/{name}_bdom20.npz'), np.load(f'{D}/sv/{name}_points.npz')
        self.b, self.z = f['bounds'], f['z'] - Y0 - LIFT
        h, w = self.z.shape
        i, j = h - 1 - np.floor(p['y'] / .2).astype(int), np.floor(p['x'] / .2).astype(int)
        red, nir = p['r'].astype(np.float32), p['nir'].astype(np.float32)
        self.green = np.zeros((h, w), np.float32)
        self.green[i, j] = (nir - red) / (nir + red + 1)
        rgb = np.asarray(Image.open(f'{D}/sv/{name}_dop20.png').convert('RGB')).astype(np.float32)
        lum = rgb.mean(2)
        warm = (rgb[..., 0] - rgb[..., 1]) / (lum + 1)
        lit = (lum > 52).astype(np.float32)                                      # shadows and dark crowns say nothing about the ground
        mean = ni.gaussian_filter(lum * lit, 50) / (ni.gaussian_filter(lit, 50) + .02)
        ratio = np.where(lit > 0, lum / (mean + 1), 1)
        self.look = np.stack([smooth(.0, .06, warm + .02) * smooth(108, 145, lum) * smooth(.38, .2, self.green), np.clip(ratio, .4, 1.6) / 2, smooth(-.03, .03, warm) * smooth(105, 80, lum) * lit], 2)

    def at(self, a, x, z, fill, order=1):
        e, n = to_utm.transform(*lonlat(x, z))
        return ni.map_coordinates(a, [(self.b[3] - n) / .2 - .5, (e - self.b[0]) / .2 - .5], order=order, mode='constant', cval=fill)


def grid(x0, x1, z0, z1, s):
    return np.meshgrid(np.arange(x0, x1 + s / 2, s), np.arange(z0, z1 + s / 2, s))


def coarse_at(H, x, z):
    """Height of the drawn 10 m ground: two triangles in each cell, split as in terrain.js"""
    u, v = (x - BOX[0]) / STEP, (z - BOX[2]) / STEP
    i, j = np.clip(np.floor(u).astype(int), 0, H.shape[1] - 2), np.clip(np.floor(v).astype(int), 0, H.shape[0] - 2)
    a, b = u - i, v - j
    p, q, r, t = H[j, i], H[j, i + 1], H[j + 1, i], H[j + 1, i + 1]
    return np.where(a + b <= 1, p + a * (q - p) + b * (r - p), t + (1 - a) * (r - t) + (1 - b) * (q - t))


def plants(up, green, solid, x, z):
    """Single trees and shrubs: the tops of what is green and higher than .9 m. Returns [x, z, height, crown width]"""
    up = ni.gaussian_filter(np.where((green > .36) & ~ni.binary_dilation(solid, iterations=1), up, 0), 1.4)
    out = []
    for lo, hi, gap in ((.9, 3, 1.3), (3, 7, 2.2), (7, 40, 3.4)):
        k = 2 * round(gap / FINE) + 1
        for j, i in np.argwhere((ni.maximum_filter(up, k) == up) & (up >= lo) & (up < hi)):
            t = up[j, i]
            out.append([x[j, i], z[j, i], float(t) * 1.06, float(min(t * 1.25, 1.5 + t * .55))])
    return out


def crest_distance(line, x, z):
    best = np.full(x.shape, 1e9)
    P = [world(*p) for p in line]
    for (ax, az), (bx, bz) in zip(P, P[1:]):
        dx, dz = bx - ax, bz - az
        t = np.clip(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1)
        best = np.minimum(best, np.hypot(x - ax - t * dx, z - az - t * dz))
    return best


def fill(h, hole):
    """Ground under the stone, drawn from what lies around it"""
    out = h.copy()
    lab, n = ni.label(ni.binary_dilation(hole, iterations=2))
    for k, sl in enumerate(ni.find_objects(lab), 1):
        sl = tuple(slice(max(0, s.start - 4), s.stop + 4) for s in sl)
        m, q = lab[sl] == k, out[sl]
        idx = ni.distance_transform_edt(m, return_distances=False, return_indices=True)
        v = q[tuple(idx)]
        for r in (12, 6, 3, 2, 1, 1, 1):                                         # wide to narrow, keeping the known rim
            for _ in range(6):
                v = np.where(m, ni.gaussian_filter(v, r), q)
        out[sl] = np.where(m, v, q)
    return out


def rnd(i, j, k, s):
    h = (i.astype(np.uint32) * np.uint32(374761393)) ^ (j.astype(np.uint32) * np.uint32(668265263)) ^ (k.astype(np.uint32) * np.uint32(2147483647 - 58)) ^ np.uint32(s * 1274126177 % 2 ** 32)
    h = (h ^ (h >> np.uint32(13))) * np.uint32(1274126177)
    h = (h ^ (h >> np.uint32(15))) * np.uint32(2246822519)
    return ((h ^ (h >> np.uint32(16))) & np.uint32(0xffffff)).astype(np.float32) / 0x1000000


def blocks(u, v, w, s):
    """Cells of broken stone: a number for each block and the distance to the joint beside it"""
    i, j, k = (np.floor(a).astype(np.int32) for a in (u, v, w))
    a, b, n = np.full(u.shape, 9, np.float32), np.full(u.shape, 9, np.float32), np.zeros(u.shape, np.float32)
    for di in (-1, 0, 1):
        for dj in (-1, 0, 1):
            for dk in (-1, 0, 1):
                I, J, K = i + di, j + dj, k + dk
                d = np.maximum(np.maximum(np.abs(I + .15 + .7 * rnd(I, J, K, s) - u), np.abs(J + .2 + .6 * rnd(I, J, K, s + 1) - v)), np.abs(K + .15 + .7 * rnd(I, J, K, s + 2) - w))
                new = d < a
                b = np.where(new, a, np.minimum(b, d))
                n = np.where(new, rnd(I, J, K, s + 3), n)
                a = np.where(new, d, a)
    return n, b - a


def rocks(name, sv):
    """Turns the measured heights of the stone into a solid with ledges, joints and overhangs. Returns vertices, triangles, sky share, height above the foot"""
    P = np.array([world(*p) for p in CREST[name][1]])
    mid = P.mean(0)
    d = P[-1] - P[0]
    d /= np.hypot(*d)
    side = np.array([-d[1], d[0]])                                               # across the wall
    a, q = (P - mid) @ d, (P - mid) @ side
    u = np.arange(a.min() - 14, a.max() + 14, VOX)
    w = np.arange(q.min() - CREST[name][0] - 2, q.max() + CREST[name][0] + 2, VOX)
    W, U = np.meshgrid(w, u)
    x, z = mid[0] + U * d[0] + W * side[0], mid[1] + U * d[1] + W * side[1]
    top, foot, solid = sv(x, z)
    top = np.where(solid > .5, top, foot - 3.5)
    ys = np.arange(foot[solid > .5].min() - 2.5, top.max() + 1.2, VOX).astype(np.float32)
    F = np.empty((len(u), len(w), len(ys)), np.float32)
    big = ni.maximum_filter(top, 9)
    F[:] = -5
    F[...] = np.clip(top[..., None] - ys, -5, 5)
    band = (ys > foot[..., None] - 1.6) & (ys < big[..., None] + 1.2) & (ni.maximum_filter(solid, 9) > .5)[..., None]
    I, J, K = np.nonzero(band)
    Uu, Ww, Yy = u[I].astype(np.float32), w[J].astype(np.float32), ys[K]
    # the layers rise towards the west along the wall and lean a little across it, as on the photos
    lean = Yy + .46 * Uu + .18 * Ww
    along = Uu - .4 * Yy
    bend = .35 * np.sin(Uu * .31 + Yy * .2) + .25 * np.sin(Uu * .83 - Yy * .57 + 2)
    n1, j1 = blocks(along / 4.6, (lean + bend) / 1.6, Ww / 3.4, 11)
    n2, j2 = blocks(along / 2.1, (lean + bend * .6) / .75, Ww / 1.7, 57)
    tall = np.clip((top - foot)[I, J] / 4, .25, 1)
    push = ((n1 - .5) * 1.5 + (n2 - .5) * .6 - .3 * smooth(.12, 0, j1) - .12 * smooth(.16, 0, j2)) * tall     # metres outwards
    centre = np.where(solid.any(1), (solid * w).sum(1) / np.maximum(solid.sum(1), 1), 0)
    s = Ww - centre[I]
    out = s / (np.abs(s) + .8)
    J2, dj = J - out * push / VOX, ((n2 - .5) * .5 - .25 * smooth(.16, 0, j1)) * tall
    I2 = I - (n1 - .5) * .9 * tall / VOX
    t = ni.map_coordinates(ni.gaussian_filter(top, .6), [I2, J2], order=1, mode='nearest')
    F[I, J, K] = np.clip(t + dj - Yy, -5, 5)
    v, f, _, _ = marching_cubes(F, 0)
    # stray crumbs away
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    _, lab = connected_components(coo_matrix((np.ones(len(f) * 2), (np.concatenate([f[:, 0], f[:, 1]]), np.concatenate([f[:, 1], f[:, 2]]))), (len(v), len(v))), False)
    keep = np.bincount(lab)[lab] > 250
    f = f[keep[f].all(1)]
    # nothing is seen of what lies deep in the ground
    fy = foot[np.clip(np.round(v[:, 0]).astype(int), 0, len(u) - 1), np.clip(np.round(v[:, 1]).astype(int), 0, len(w) - 1)]
    f = f[(ys[0] + v[f][:, :, 2] * VOX - fy[f] > -.9).any(1)]
    full = ni.gaussian_filter((F > 0).astype(np.float32), 1.6), ni.gaussian_filter((F[::3, ::3, ::3] > 0).astype(np.float32), 2.2)
    result = []
    for count in (TRIS[name][1], TRIS[name][2]):
        m = pyfqmr.Simplify()
        used = np.unique(f)
        new = np.zeros(len(v), np.int64)
        new[used] = np.arange(len(used))
        m.setMesh(v[used].astype(np.float64), new[f].astype(np.int32))
        m.simplify_mesh(target_count=count, aggressiveness=5 if count > 5000 else 7, preserve_border=False, verbose=False)
        p, g, _ = m.getMesh()
        nrm = np.zeros_like(p)
        c = np.cross(p[g[:, 1]] - p[g[:, 0]], p[g[:, 2]] - p[g[:, 0]])
        for k in range(3):
            np.add.at(nrm, g[:, k], c)
        nrm /= np.linalg.norm(nrm, axis=1, keepdims=True) + 1e-9
        inward = ni.map_coordinates(F, (p + nrm * 1.5).T, order=1).mean() > ni.map_coordinates(F, (p - nrm * 1.5).T, order=1).mean()
        if inward:
            nrm = -nrm
        o1 = ni.map_coordinates(full[0], (p + nrm * 1.6).T, order=1, mode='nearest')
        o2 = ni.map_coordinates(full[1], ((p + nrm * 5) / 3).T, order=1, mode='nearest')
        sky = np.clip(1.12 - 1.15 * o1 - .75 * o2, 0, 1)
        uu, ww, yy = u[0] + p[:, 0] * VOX, w[0] + p[:, 1] * VOX, ys[0] + p[:, 2] * VOX
        fo = ni.map_coordinates(foot, [p[:, 0], p[:, 1]], order=1, mode='nearest')
        V = np.column_stack([mid[0] + uu * d[0] + ww * side[0], yy, mid[1] + uu * d[1] + ww * side[1]])
        if count < 5000:                                                         # from afar the foot shows beside the 10 m ground, so it gets the colour of earth
            sky = np.where(yy < fo + .5, np.maximum(sky, .55), sky)
        # triangles must face outwards
        c = np.cross(V[g[:, 1]] - V[g[:, 0]], V[g[:, 2]] - V[g[:, 0]])
        nw = np.column_stack([nrm[:, 0] * d[0] + nrm[:, 1] * side[0], nrm[:, 2], nrm[:, 0] * d[1] + nrm[:, 1] * side[1]])
        if (c * nw[g[:, 0]]).sum() < 0:
            g = g[:, [0, 2, 1]]
        result.append((V, g, sky, np.clip((yy - fo) / 12, 0, 1)))
    return result


z64 = lambda a: base64.b64encode(zlib.compress(a.tobytes(), 9)).decode()


def pack(v, f, *bytes_):
    """Orders a mesh so that neighbours lie together, and stores it as differences"""
    f = f[np.lexsort((np.floor(v[f[:, 0], 0] / 4), np.floor(v[f[:, 0], 2] / 4)))]
    _, idx = np.unique(f.ravel(), return_index=True)
    seq = f.ravel()[np.sort(idx)]
    back = np.zeros(len(v), np.int64)
    back[seq] = np.arange(len(seq))
    v, f = v[seq], back[f]
    P = np.diff(np.round((v - [0, -40, 0]) / .02).astype(np.int64), axis=0, prepend=0).astype('<i4').T.ravel()
    assert abs(P).max() < 32768
    B = np.stack([np.clip(np.round(b[seq] * 255), 0, 255) for b in bytes_]).astype(np.uint8)
    return "n:%d,p:'%s',i:'%s',b:'%s'" % (len(v), z64(P.astype('<i2')), z64(np.diff(f.ravel(), prepend=0).astype('<i4')), z64(B))


def main():
    X, Z = grid(*BOX, STEP)
    H = np.mean([laser(X + a, Z + b) for a in (-3, 0, 3) for b in (-3, 0, 3)], 0)
    hole = np.zeros((H.shape[0] - 1, H.shape[1] - 1), bool)
    fine, looks, trees, detail, afar = {}, {}, [], [], []
    for name, (x0, x1, z0, z1) in PARTS.items():
        x, z = grid(x0, x1, z0, z1, FINE)
        low, sv = laser(x, z).astype(np.float32), Survey(name)
        top = sv.at(sv.z, x, z, np.nan).astype(np.float32)
        green = np.nan_to_num(sv.at(sv.green, x, z, 1), nan=1)
        top = np.where(np.isnan(top), low, top)
        crest = crest_distance(CREST[name][1], x, z)
        base = ni.gaussian_filter(ni.percentile_filter(low[::5, ::5], 25, size=11), 2)
        base = ni.zoom(base, (low.shape[0] / base.shape[0], low.shape[1] / base.shape[1]), order=1)
        bare = ni.gaussian_filter(green, .8) < .36                               # stone is grey in infrared, plants are bright
        gz, gx = np.gradient(low, FINE)
        solid = bare & (crest < CREST[name][0]) & (np.maximum(top, low) - base > .5) & (ni.maximum_filter(top - low, 3) + ni.maximum_filter(np.hypot(gx, gz), 5) * .5 > .7)
        solid = ni.binary_closing(ni.binary_opening(solid), iterations=2)
        lab, n = ni.label(solid)
        size = ni.sum(solid, lab, np.arange(n + 1)) * FINE ** 2
        solid = size[lab] > 3
        # the laser ground without the stone; steep steps at the foot belong to the stone
        ground = fill(low, solid | ((crest < CREST[name][0]) & (np.hypot(gx, gz) > 1.5)))
        ground = np.where(crest < CREST[name][0] + 6, ground, ni.gaussian_filter(low, 1))
        stone = np.where(solid, np.maximum(top, low), ground).astype(np.float32)
        trees += plants(top - low, green, solid, x, z)
        looks[name] = np.stack([sv.at(sv.look[..., q], *grid(x0 + .3, x1 - .3, z0 + .3, z1 - .3, .6), v) for q, v in enumerate((0, .5, 0))], 2)
        near = (ni.distance_transform_edt(~solid) * FINE < 20) & (crest < 60)
        k = int(STEP / FINE)
        cells = near[:-1, :-1].reshape((near.shape[0] - 1) // k, k, -1, k).any((1, 3))
        cells = ni.binary_closing(np.pad(cells, 2), iterations=1)[2:-2, 2:-2] | cells
        i0, j0 = (x0 - BOX[0]) // STEP, (z0 - BOX[2]) // STEP
        hole[j0:j0 + cells.shape[0], i0:i0 + cells.shape[1]] |= cells
        fine[name] = (x, z, ground.astype(np.float32))
        # the 10 m ground must not carry the stone either
        n10 = (slice(j0, j0 + cells.shape[0] + 1), slice(i0, i0 + cells.shape[1] + 1))
        H[n10] = np.where(crest[::k, ::k] < CREST[name][0] + 8, ni.uniform_filter(ground, 15)[::k, ::k], H[n10])
        pick = lambda a, X_, Z_, o=1: ni.map_coordinates(a, [(Z_ - z0) / FINE, (X_ - x0) / FINE], order=o, mode='nearest')
        full, few = rocks(name, lambda a, b: (np.maximum(pick(stone, a, b), 0 * a - 99), pick(ground.astype(np.float32), a, b), (pick(solid.astype(np.float32), a, b) > .5).astype(np.float32)))
        for (v, f, sky, up), to in ((full, detail), (few, afar)):
            to.append("{x:%d,z:%d,%s}" % (x0, z0, pack(v - [x0, 0, z0], f, sky, up)))
        print(name, 'stone', round(solid.sum() * FINE ** 2), 'm2, cells', cells.sum(), 'top', round(float(full[0][:, 1].max() + Y0), 1), 'm, highest face', round(float((stone - ground).max()), 1), 'm, triangles', len(full[1]), len(few[1]))
    H = (np.round(H * 5) / 5).astype(np.float32)                                 # the steps in which it is stored
    soil = []
    for name, (x, z, h) in fine.items():
        x0, x1, z0, z1 = PARTS[name]
        k = int(STEP / FINE)
        i0, j0 = (x0 - BOX[0]) // STEP, (z0 - BOX[2]) // STEP
        wide, deep = (x1 - x0) // STEP, (z1 - z0) // STEP
        full = np.pad(hole, 1)[j0:j0 + deep + 2, i0:i0 + wide + 2]               # with a margin, so that parts join
        d = ni.distance_transform_edt(np.repeat(np.repeat(full, k, 0), k, 1)) * FINE
        d = np.pad(d[k:-k, k:-k], ((0, 1), (0, 1)), mode='edge') - FINE
        t = smooth(0, 5, np.maximum(d, 0))
        y = coarse_at(H, x, z) * (1 - t) + h * t
        cell = np.repeat(np.repeat(hole[j0:j0 + deep, i0:i0 + wide], k, 0), k, 1)
        inner = np.zeros(y.shape, bool)                                          # a vertex on the rim keeps the height of the 10 m ground
        inner[1:-1, 1:-1] = cell[1:, 1:] & cell[:-1, 1:] & cell[1:, :-1] & cell[:-1, :-1]
        inner[1:-1, 0], inner[1:-1, -1] = cell[1:, 0] & cell[:-1, 0], cell[1:, -1] & cell[:-1, -1]
        inner[0, 1:-1], inner[-1, 1:-1] = cell[0, 1:] & cell[0, :-1], cell[-1, 1:] & cell[-1, :-1]
        y = np.where(inner, y, coarse_at(H, x, z))
        w = y.shape[1]
        jj, ii = np.nonzero(cell)
        a = jj * w + ii
        F = np.concatenate([np.column_stack([a, a + w, a + 1]), np.column_stack([a + 1, a + w, a + w + 1])])
        used = np.unique(F)
        new = np.zeros(y.size, np.int64)
        new[used] = np.arange(len(used))
        q = pyfqmr.Simplify()
        q.setMesh(np.column_stack([x.ravel()[used] - x0, y.ravel()[used], z.ravel()[used] - z0]).astype(np.float64), new[F].astype(np.int32))
        q.simplify_mesh(target_count=TRIS[name][0], aggressiveness=4, preserve_border=True, verbose=False)
        v, f, _ = q.getMesh()
        full_e = np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]])      # a lip that runs on under the 10 m ground, against hairline gaps
        _, first, cnt = np.unique(np.sort(full_e, 1), axis=0, return_index=True, return_counts=True)
        rim = full_e[first[cnt == 1]]
        r = len(rim)
        e = v[rim[:, 1]] - v[rim[:, 0]]
        out = np.column_stack([-e[:, 2], 0 * e[:, 0], e[:, 0]]) / np.hypot(e[:, 0], e[:, 2])[:, None] * .8
        lip = np.concatenate([v[rim[:, 0]] + out, v[rim[:, 1]] + out])
        lip[:, 1] = np.minimum(coarse_at(H, lip[:, 0] + x0, lip[:, 2] + z0), v[rim.T.ravel(), 1]) - .15
        low = np.arange(r * 2) + len(v)
        v = np.concatenate([v, lip])
        f = np.concatenate([f, np.column_stack([rim[:, 1], rim[:, 0], low[:r]]), np.column_stack([rim[:, 1], low[:r], low[r:]])])
        lk = looks[name]                                                         # the traces fade out towards the rim
        d = ni.zoom(ni.distance_transform_edt(np.repeat(np.repeat(full, 5, 0), 5, 1))[5:-5, 5:-5] * 2, (lk.shape[0] / deep / 5, lk.shape[1] / wide / 5), order=1)
        lk[:] = np.array([0, .5, 0]) + (lk - [0, .5, 0]) * smooth(1, 12, d)[..., None]
        jpg = io.BytesIO()
        Image.fromarray(np.clip(looks[name] * 255, 0, 255).astype(np.uint8)).save(jpg, 'JPEG', quality=72)
        soil.append("{x:%d,z:%d,w:%d,d:%d,%s,look:'%s'}" % (x0, z0, x1 - x0, z1 - z0, pack(v, f, np.zeros(len(v))), base64.b64encode(jpg.getvalue()).decode()))
        print(name, 'ground', len(f), 'triangles')
    T = np.array(trees)
    print(len(T), 'trees and shrubs, up to', round(T[:, 2].max(), 1), 'm')
    credit = '// Baked by tools/teufelsmauer/bake.py. Ground from the laser scan (DGM1), rocks and trees from the surface model of 13 August 2024 (bDOM20), traces on the ground from the aerial image of 29 May 2026 (DOP20): (c) GeoBasis-DE / LVermGeo ST, dl-de/by-2-0, changed.\n'
    s = credit + '// Meshes: positions in 2 cm steps and triangles, both as differences. ROCKS: open sky and height above the foot (12 m = 255) for each vertex.\n'
    s += 'export const ROCKS = [' + ',\n'.join(detail) + '];\nexport const SOIL = [' + ',\n'.join(soil) + '];\n'
    s += "// Trees and shrubs: x and z in 0.2 m from the corner of the square, height and crown width in 0.1 m\nexport const PLANTS = '%s';\n" % z64(np.round(T * [5, 5, 10, 10] - [BOX[0] * 5, BOX[2] * 5, 0, 0]).astype('<i2'))
    open(SITE + '/wall-detail.js', 'w').write(s)
    wc = np.load(D + '/wc.npz')
    b, a = wc['b'], wc['a']
    lo, la = lonlat(*grid(BOX[0] + STEP / 2, BOX[1] - STEP / 2, BOX[2] + STEP / 2, BOX[3] - STEP / 2, STEP))
    k = a[((b[3] - la) / (b[3] - b[1]) * a.shape[0]).astype(int), ((lo - b[0]) / (b[2] - b[0]) * a.shape[1]).astype(int)]
    code = np.zeros(k.shape, np.uint8)
    for u, w in {10: 1, 20: 2, 30: 2, 40: 3, 50: 4, 60: 5, 80: 6, 90: 2}.items():
        code[k == u] = w
    Q = np.round(H * 5).astype(np.int32)
    P = Q.copy()
    P[:, 1:] -= Q[:, :-1]
    P[1:, 0] -= Q[:-1, 0]
    s = credit + '// Land cover: ESA WorldCover 2021. One more level for terrain.js, in the format of terrain-data.js. hole: cells that the fine ground fills, 8 to a byte. FAR: the rocks for the view from afar.\n'
    s += "export const WALL = {name:'wall',cx:%d,cz:%d,n:%d,s:%d,m:%d,h:'%s',c:'%s',hole:'%s'};\nexport const FAR = [%s];\n" % ((BOX[0] + BOX[1]) / 2, (BOX[2] + BOX[3]) / 2, H.shape[0], STEP, code.shape[0], z64(P.astype('<i2')), z64(code), z64(np.packbits(hole)), ',\n'.join(afar))
    open(SITE + '/wall-data.js', 'w').write(s)
    print('bytes', os.path.getsize(SITE + '/wall-data.js'), os.path.getsize(SITE + '/wall-detail.js'))


main()
