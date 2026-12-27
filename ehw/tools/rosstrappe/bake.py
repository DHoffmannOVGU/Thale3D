"""Bakes the Roßtrappe crag for ehw/site/crag.js.

    python bake.py <data folder> <site folder>        needs numpy, scipy, scikit-image, pillow, pyproj, shapely, lxml, pyfqmr; about a minute

crag-data.js:   ground of a square of 320 m every 2 m, trees, railings. Loaded with the page.
crag-detail.js: the rock as a fine mesh, the slab with the hoofprint, shrubs. Loaded when the camera comes near.
README.md in this folder names the input files and says what is measured and what is made up. Heights are metres above y = 0 (171 m above sea level).
"""
import base64, glob, os, sys, zlib
import numpy as np, pyfqmr
from PIL import Image
from scipy import ndimage as ni
from scipy.spatial import cKDTree
from skimage.measure import marching_cubes
from shapely import contains_xy
from shapely.geometry import LineString, Polygon
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../survey-buildings'))
from bake import utm

D, SITE = sys.argv[1], sys.argv[2]
X0, X1, Z0, Z1, STEP, VOX = -1304, -1000, 560, 800, 2, .5           # the fine rock
L0, L1, M0, M1 = -1304, -984, 480, 800                              # the square of ground every 2 m
HOOF = (-1182.5, 648.6)             # mapped in OpenStreetMap (attraction "Rosstrappe"), good to a few metres
TURN = .9                           # which way the print points: assumed
CROSS = (-1270.2, 679.6)            # mapped in OpenStreetMap
# Railings, drawn after the aerial image of April 2018, where they show as white lines; the ends in the north-east from OpenStreetMap
RAILS = [
    [(-1082.6, 566.2), (-1081.1, 576.5), (-1090.9, 584.4), (-1121.8, 609.3), (-1126, 611), (-1127, 618.5), (-1128.3, 622), (-1131, 624.8), (-1137, 627.7), (-1146, 631), (-1152, 633), (-1160, 636), (-1168.5, 639), (-1171.2, 643), (-1171.3, 646.5), (-1174.5, 649.7), (-1181.5, 653), (-1184.5, 655.8), (-1187.5, 658.8), (-1193, 660), (-1198, 661), (-1200.3, 659.5), (-1203.2, 657.7), (-1206, 658.9), (-1209.5, 659.2), (-1210.7, 657.8), (-1209.5, 656.2), (-1206, 655.2), (-1203.5, 656), (-1199.3, 657.7), (-1198.3, 659.3), (-1196.5, 659.3), (-1193, 658), (-1188.6, 656.1), (-1188.4, 650.9), (-1185.9, 646.1), (-1182.9, 645.1), (-1177, 642.3), (-1172, 640), (-1169, 637.8), (-1160, 634.5), (-1153, 631.5), (-1151, 629.3), (-1151.2, 627.8), (-1155, 625.2), (-1161.5, 622.5), (-1162.8, 621.2), (-1161.6, 619.3), (-1159.4, 617.8), (-1157, 621.5), (-1151.5, 626), (-1148, 629), (-1145, 629), (-1138, 625.5), (-1132, 621.5), (-1130.2, 618.5), (-1129.3, 613), (-1128.3, 610.2), (-1132.3, 608), (-1133, 606), (-1130, 603.9), (-1127, 603.4), (-1124.5, 604.9), (-1119.3, 602.4), (-1112.6, 596.3), (-1101.4, 587.7), (-1100.5, 576.3), (-1096.4, 573.7), (-1089.1, 577.9), (-1086.4, 573)],
    [(-1169, 637.8), (-1172.3, 634.5)]]
PATHS = [[(-1082, 562), (-1083.4, 574), (-1091.7, 582), (-1104, 593), (-1115, 602), (-1125, 608), (-1127.9, 616), (-1131, 622.7), (-1138, 626.6), (-1146, 630), (-1152, 632.2), (-1160, 635.3), (-1169, 638.6), (-1176, 645), (-1186, 654), (-1191, 658.6), (-1198.8, 660.1), (-1203, 656.9), (-1208, 657.2)], [(-1147, 629.8), (-1151.5, 626.8), (-1159.5, 620.5)], [(-1125.5, 607.5), (-1130, 606)]]
SLAB = Polygon([(-1187.9, 656.6), (-1188.6, 650.9), (-1186, 645.6), (-1182.9, 644.8), (-1177, 641.8), (-1170.9, 641), (-1171, 646.5), (-1174.3, 650), (-1181.3, 653.4), (-1184.3, 656.4)])  # bare, trodden rock on the images


def smooth(a, b, v):
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def rnd(i, j, k, s):
    h = (i.astype(np.int64) * 374761393 + j.astype(np.int64) * 668265263 + k.astype(np.int64) * 2147483647 + s * 1274126177) & 0xffffffff
    h = ((h ^ (h >> 13)) * 1274126177) & 0xffffffff
    return ((h ^ (h >> 16)) & 0xffffff).astype(np.float32) / 0xffffff


def blocks(u, v, w, s):
    """Uneven blocks: a random number for the block at each point, and the distance to the nearest joint (0 at the joint)"""
    i, j, k = (np.floor(q).astype(np.int32) for q in (u, v, w))
    a = np.full(np.shape(u), 9., np.float32); b, n = a.copy(), np.zeros(np.shape(u), np.float32)
    for di in (-1, 0, 1):
        for dj in (-1, 0, 1):
            for dk in (-1, 0, 1):
                I, J, K = i + di, j + dj, k + dk
                d = np.maximum(np.maximum(np.abs(I + .15 + .7 * rnd(I, J, K, s) - u), np.abs(J + .2 + .6 * rnd(I, J, K, s + 1) - v)), np.abs(K + .15 + .7 * rnd(I, J, K, s + 2) - w))
                new = d < a
                b = np.where(new, a, np.minimum(b, d)); n = np.where(new, rnd(I, J, K, s + 3), n); a = np.where(new, d, a)
    return n, b - a


survey = np.load(D + '/bdom20.npz')
W, S, E, N = survey['bounds']
laser = np.array(Image.open(glob.glob(D + '/**/dgm1_32_638_5732*.tif', recursive=True)[0])).astype(np.float32)
photo = np.asarray(Image.open(D + '/dop20_2018-04-09.png').convert('RGB')).astype(np.float32).mean(2)


def crop(a, x, z, order=1):
    e, n = utm(x, z)
    return ni.map_coordinates(a, [(N - n) * 5 - .5, (e - W) * 5 - .5], order=order, mode='nearest')


def low(x, z, order=1):
    e, n = utm(x, z)
    return ni.map_coordinates(laser, [5734000 - n - .5, e - 638000 - .5], order=order, mode='nearest') - 171


def grid(s): return np.meshgrid(np.arange(X0, X1 + s / 2, s), np.arange(Z0, Z1 + s / 2, s))


one = lambda a, p: float(pick(a, np.array([p[0]]), np.array([p[1]]))[0])
def pick(a, x, z, s=.25, order=1): return ni.map_coordinates(a, [(z - Z0) / s, (x - X0) / s], order=order, mode='nearest')


# ---------- what the survey says, on a grid of 25 cm ----------
x, z = grid(.25)
G = ni.gaussian_filter(low(x, z, 3), 1.2).astype(np.float32)
T = (crop(survey['z'], x, z) - 171).astype(np.float32)
c = survey['rgbi'].astype(np.float32)
green = ni.gaussian_filter(crop((c[..., 3] - c[..., 0]) / (c[..., 3] + c[..., 0] + 1), x, z), 1)
gz, gx = np.gradient(ni.gaussian_filter(G, 4), .25)
steep = np.hypot(gx, gz)
sun = z > 640 + (-x - 1130) * .22                                                 # the north-west face lies in shadow on the images: their heights are too rough there
bare = (green < .14) & sun & (np.abs(T - G) < 2.6)
bare = ni.binary_opening(bare, iterations=2)
k = ni.gaussian_filter(bare.astype(np.float32), 2.5)
top = G + (ni.gaussian_filter(np.where(bare, T - G, 0), 1) / (ni.gaussian_filter(bare.astype(np.float32), 1) + .05)) * smooth(.45, .9, k)
slab = contains_xy(SLAB, x, z)
on = ni.gaussian_filter(slab.astype(np.float32), 2.4)                             # 1 on the slab
flat = ni.gaussian_filter(ni.median_filter(np.where(np.abs(T - G) < 1.6, T, G), 9), 4)
top = top * (1 - on) + flat * on
way = np.full(x.shape, 99., np.float32)
for P in PATHS:
    tree = cKDTree([LineString(P).interpolate(t).coords[0] for t in np.arange(0, LineString(P).length, .2)])
    way = np.minimum(way, tree.query(np.column_stack([x.ravel(), z.ravel()]))[0].reshape(x.shape))
walk = smooth(1.5, .7, way) * (1 - on)                                            # the trodden path between the railings: even ground
even = ni.gaussian_filter(G, 5)
top = top * (1 - walk) + even * walk
stone = np.clip(np.maximum(smooth(.3, .12, green) * sun, smooth(.95, 1.5, steep)), 0, 1)
stone = np.maximum(ni.gaussian_filter(stone, 1.5), on) * (1 - walk * .6)


def pillows(x, z):
    """Relief of the trodden slab, after photos: rounded cushions between joints, a few centimetres to two decimetres deep"""
    u, v = x * .82 + z * .57, z * .82 - x * .57
    w = .25 * np.sin(u * .9 + v * .4) + .15 * np.sin(v * 1.7)
    n, j = blocks((u + w) / 1.9, (v + w * .7) / .95, u * 0, 5)
    return (n - .5) * .13 - .17 * np.exp(-j / .07) + .012 * np.sin(u * 5 + 2 * np.sin(v * 4))


hx, hz = HOOF
print('hoofprint at', round(one(top, HOOF) + 171, 1), 'm above sea level, highest rock', round(float(top.max() + 171), 1))
near = np.hypot(x - hx, z - hz)
A = np.column_stack([x[near < 1.1] - hx, z[near < 1.1] - hz, np.ones((near < 1.1).sum())])
PL = np.linalg.lstsq(A, top[near < 1.1], rcond=None)[0]                            # the rock around the print, as a plane
PL[:2] *= .3                                                                      # flatter than the wider slab: on photos water stands in the whole print


def slab_top(x, z):
    r, h = np.hypot(x - hx, z - hz), pick(top, x, z) + pillows(x, z) * pick(on, x, z)
    k = smooth(1.5, .8, r)
    return h * (1 - k) + (PL[0] * (x - hx) + PL[1] * (z - hz) + PL[2] + .012 * np.sin((x + z) * 6) * np.sin((x - z) * 5)) * k


# ---------- ground every 2 m ----------
x2, z2 = np.meshgrid(np.arange(L0, L1 + 1, STEP), np.arange(M0, M1 + 1, STEP))
mine = np.minimum(np.minimum(x2 - X0 + 9, X1 - x2), np.minimum(z2 - Z0, Z1 - z2 + 9)); mine = smooth(0, 8, mine)
H = np.round((pick(ni.gaussian_filter(top, 2), x2, z2) * mine + low(x2, z2) * (1 - mine)) * 50).astype(int)
d = H.copy(); d[:, 1:] -= H[:, :-1]; d[1:, 0] -= H[:-1, 0]
m = (len(x2) - 1) // 2
mx, mz = np.meshgrid(L0 + np.arange(m) * 4 + 2, M0 + np.arange(m) * 4 + 2)
kinds = np.where((pick(stone, mx, mz) > .5) & (mx < X1) & (mz > Z0), 5, 1).astype(np.uint8)

# ---------- trees ----------
up = ni.gaussian_filter(np.where(green > .2, T - G, 0), 1.6)
trees, shrubs = [], []
for lo, hi, gap in ((1., 3, 1.6), (3, 6, 2.6), (6, 30, 4)):
    q = 2 * round(gap / .25) + 1
    for j, i in np.argwhere((ni.maximum_filter(up, q) == up) & (up >= lo) & (up < hi)):
        X, Z, t = x[j, i], z[j, i], float(up[j, i])
        if way[j, i] < 1.7 or slab[j, i] or steep[j, i] > 2.6: continue
        (shrubs if t < 3 else trees).append([round((X - L0) * 5), round((Z - M0) * 5), round(t * 10.6), round(min(t * 1.3, 2 + t * .5) * 10)])
print(len(trees), 'trees,', len(shrubs), 'shrubs')

# ---------- the rock as a solid ----------
xv, zv = grid(VOX)
tv, sv = slab_top(xv, zv).astype(np.float32), pick(stone, xv, zv).astype(np.float32)
wide = ni.gaussian_filter(tv, 3)
gz, gx = np.gradient(wide, VOX); g = np.hypot(gx, gz)
ox, oz = -gx / (g + .15), -gz / (g + .15)                                          # downhill
box = np.minimum(np.minimum(xv - hx + 4.2, hx + 4.2 - xv), np.minimum(zv - hz + 3, hz + 3 - zv))
tv = tv - .5 * smooth(.1, .8, box)                                                 # room for the finer piece with the print
ys = np.arange(np.floor(tv.min()) - 2, tv.max() + 3, VOX).astype(np.float32)
hi, lo = ni.maximum_filter(tv, 5), ni.minimum_filter(tv, 5)
F = np.clip((tv[..., None] - ys), -5, 5).astype(np.float32)
J, I, K = np.nonzero((ys > lo[..., None] - 1.5) & (ys < hi[..., None] + 1.5))
print(len(I), 'points in the band')
X, Z, Y = xv[J, I].astype(np.float32), zv[J, I].astype(np.float32), ys[K]
# Joints as on the photos: long steep slabs that run down the face (seen as stripes in the survey), cut across by level and slanting cracks
a, b = X * .96 - Z * .28 + .22 * (Y - 150), X * .28 + Z * .96
bend = .5 * np.sin(b * .13 + Y * .07) + .3 * np.sin(Y * .23 + a * .2)
n1, j1 = blocks((a + bend) / 2.7, (Y + .35 * b) / 7.5, b / 6.5, 11)
n2, j2 = blocks((a + bend) / 1.25, (Y + .2 * a) / 2.9, b / 2.4, 57)
rough_ = ni.zoom(smooth(.5, 1.3, g), (top.shape[0] / g.shape[0], top.shape[1] / g.shape[1]), order=1) * stone
s, rough = sv[J, I], smooth(.5, 1.3, g[J, I])
push = ((n1 - .5) * 2.7 + (n2 - .5) * 1.15 - .7 * smooth(.12, 0, j1) - .35 * smooth(.14, 0, j2)) * s * rough
lift = ((n2 - .5) * .5 - .2 * smooth(.14, 0, j2)) * s * (1 - rough) * (1 - pick(on, X, Z)) * (1 - pick(walk, X, Z))
t = ni.map_coordinates(tv, [J - oz[J, I] * push / VOX, I - ox[J, I] * push / VOX], order=1, mode='nearest') + lift
rim = np.minimum(np.minimum(X - X0, X1 - X), np.minimum(Z - Z0, Z1 - Z)); q = smooth(2, 8, rim)
F[J, I, K] = np.clip((t * q + tv[J, I] * (1 - q) - Y), -5, 5)
# a denser field across steep faces: distance instead of height
F /= np.sqrt(1 + np.minimum(g, 4) ** 2)[..., None]
v, f, _, _ = marching_cubes(F, 0)
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
_, lab = connected_components(coo_matrix((np.ones(len(f) * 2), (np.r_[f[:, 0], f[:, 1]], np.r_[f[:, 1], f[:, 2]])), (len(v), len(v))), False)
f = f[(np.bincount(lab)[lab] > 4000)[f].all(1)]                                      # stray crumbs away
print(len(f), 'triangles before thinning', flush=True)
solid = [ni.gaussian_filter((F[::k, ::k, ::k] > 0).astype(np.float32), 1.6) for k in (1, 3)]


def thin(v, f, count, border=False):
    used = np.unique(f); new = np.zeros(len(v), np.int64); new[used] = np.arange(len(used)); q = pyfqmr.Simplify()
    q.setMesh(v[used].astype(np.float64), new[f].astype(np.int32)); q.simplify_mesh(target_count=count, aggressiveness=7, preserve_border=border, verbose=False)
    p, g, _ = q.getMesh(); return p, g


def normals(p, g):
    n = np.zeros_like(p); c = np.cross(p[g[:, 1]] - p[g[:, 0]], p[g[:, 2]] - p[g[:, 0]])
    for k in range(3): np.add.at(n, g[:, k], c)
    return n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-9)


tone = ni.gaussian_filter(crop(photo, x, z), 2.5); tone = np.clip(tone / ni.gaussian_filter(tone, 90) - .5, 0, 1)   # light and dark rock on the image without leaves


def joint(P):
    """How deep a point lies in a joint, 0 to 1"""
    X, Y, Z = P.T.astype(np.float32); a, b = X * .96 - Z * .28 + .22 * (Y - 150), X * .28 + Z * .96; bend = .5 * np.sin(b * .13 + Y * .07) + .3 * np.sin(Y * .23 + a * .2)
    j1, j2 = blocks((a + bend) / 2.7, (Y + .35 * b) / 7.5, b / 6.5, 11)[1], blocks((a + bend) / 1.25, (Y + .2 * a) / 2.9, b / 2.4, 57)[1]
    return np.maximum(smooth(.16, 0, j1), .7 * smooth(.16, 0, j2)) * pick(rough_, X, Z)


def look(P, n):
    """Per point: open sky, how much bare rock, light or dark, trodden"""
    at = np.column_stack([(P[:, 2] - Z0) / VOX, (P[:, 0] - X0) / VOX, (P[:, 1] - ys[0]) / VOX]); m = n[:, [2, 0, 1]]
    o1 = ni.map_coordinates(solid[0], (at + m * 2.4).T, order=1, mode='nearest'); o2 = ni.map_coordinates(solid[1], ((at + m * 9) / 3).T, order=1, mode='nearest')
    return [np.clip(1.15 - 1. * o1 - .8 * o2, 0, 1), pick(stone, P[:, 0], P[:, 2]), pick(tone, P[:, 0], P[:, 2]) * (1 - .85 * joint(P)), np.maximum(pick(on, P[:, 0], P[:, 2]), pick(walk, P[:, 0], P[:, 2]))]


z64 = lambda a: base64.b64encode(zlib.compress(a.tobytes(), 9)).decode()


def pack(P, f, extra, unit):
    """Orders a mesh so that neighbours lie together, and stores it as differences"""
    f = f[np.lexsort((np.floor(P[f[:, 0], 0] / 4), np.floor(P[f[:, 0], 2] / 4)))]
    _, first = np.unique(f.ravel(), return_index=True); seq = f.ravel()[np.sort(first)]; back = np.zeros(len(P), np.int64); back[seq] = np.arange(len(seq))
    o = np.round(P[seq[0]], 1); Q = np.diff(np.round((P[seq] - o) / unit).astype(np.int64), axis=0, prepend=0).T.ravel(); assert abs(Q).max() < 32768
    B = np.stack([np.clip(np.round(b[seq] * 255), 0, 255) for b in extra], 1).astype(np.uint8)
    return "{n:%d,o:%s,u:%g,p:'%s',i:'%s',b:'%s'}" % (len(seq), [float(t) for t in o], unit, z64(Q.astype('<i2')), z64(np.diff(back[f].ravel(), prepend=0).astype('<i4')), z64(B.T))


p, g3 = thin(v, f, 215000)
P = np.column_stack([X0 + p[:, 1] * VOX, ys[0] + p[:, 2] * VOX, Z0 + p[:, 0] * VOX])
n = normals(P, g3)
if (n[:, 1]).sum() < 0: g3 = g3[:, [0, 2, 1]]; n = -n
rock = pack(P, g3, look(P, n), .02)
print(len(g3), 'triangles of rock')

# ---------- the slab with the hoofprint ----------
def axis(half): # fine in the middle, wider steps outwards
    a, s = [0.], .018
    while a[-1] < half: a.append(a[-1] + (s if a[-1] < .56 else min(.12, s * 1.07))); s = a[-1] - a[-2]
    return np.r_[-np.array(a[:0:-1]), a]


ax, az = np.meshgrid(hx + axis(4.6), hz + axis(3.4))
r = slab_top(ax, az)
cu, su = np.cos(TURN), np.sin(TURN)
u, w = (ax - hx) * cu + (az - hz) * su, (az - hz) * cu - (ax - hx) * su            # along and across the print
half = .275 * (1 - .22 * np.clip(u / .35, -1, 1))                                   # pear: wider at one end
e = np.sqrt((u / .35) ** 2 + (w / half) ** 2) + .03 * np.sin(np.arctan2(w, u) * 3 + 1)
deep = .13 * smooth(1.04, .74 - .1 * smooth(-.2, .3, w), e) * (.82 + .18 * smooth(.9, 0, e))
for a, b, R, h in ((-.235, .03, .036, .05), (-.12, -.19, .046, .06), (.12, -.165, .04, .065)): deep += h * smooth(1.1, .7, np.hypot(u - a, w - b) / R)   # three smaller holes
deep += .025 * smooth(1, .4, np.hypot((u - .04) / .2, (w - .03) / .13) + .12 * np.sin(np.arctan2(w, u) * 2 + 2))                               # the shallow middle where water stands
edge = np.minimum(4.6 - np.abs(ax - hx), 3.4 - np.abs(az - hz))
y = r + .015 - deep - .7 * smooth(.7, 0, edge)
P = np.column_stack([ax.ravel(), y.ravel(), az.ravel()]); q = np.arange(y.size).reshape(y.shape); a, b, c2, d2 = q[:-1, :-1].ravel(), q[1:, :-1].ravel(), q[:-1, 1:].ravel(), q[1:, 1:].ravel()
f = np.r_[np.column_stack([a, b, c2]), np.column_stack([c2, b, d2])]
P, f = thin(P, f, 26000, True); n = normals(P, f)
L = look(P, n); inner = ni.map_coordinates(deep, [np.interp(P[:, 2], az[:, 0], np.arange(len(az))), np.interp(P[:, 0], ax[0], np.arange(len(ax[0])))], order=1)
L[0], L[1] = np.clip(1 - inner * 2.6, 0, 1), np.full(len(P), 1.); L.append(smooth(.01, .1, inner))
plate = pack(P, f, L, .001)
water = float(PL[2] - .13 - .004)

rails = []
for R in RAILS:                                                                     # a post about every 1.8 m, with the height of the rock below it
    q, Q = LineString(R), []
    for A_, B_ in zip(R, R[1:]):
        m_ = max(1, round(np.hypot(A_[0] - B_[0], A_[1] - B_[1]) / 1.8)); Q += [(A_[0] + (B_[0] - A_[0]) * k / m_, A_[1] + (B_[1] - A_[1]) * k / m_) for k in range(m_)]
    Q.append(R[-1]); Q = np.array(Q); h = slab_top(Q[:, 0], Q[:, 1]); rails.append([round(float(t), 2) for p_ in np.column_stack([Q[:, 0], h, Q[:, 1]]) for t in p_])
i16 = lambda a: z64(np.array(a, '<i2'))
note = 'Generated by ehw/tools/rosstrappe/bake.py, do not edit. Heights, trees and railings (c) GeoBasis-DE / LVermGeo ST, dl-de/by-2-0, changed; hoofprint, cross and some railings (c) OpenStreetMap contributors, ODbL.'
cy = one(top, CROSS)
open(SITE + '/crag-data.js', 'w').write(f"// {note}\nexport const LAND = {{name:'crag',cx:{(L0 + L1) // 2},cz:{(M0 + M1) // 2},n:{len(x2)},s:{STEP},m:{m},per:50,h:'{z64(d.astype('<i2'))}',c:'{z64(kinds)}'}};\n"
    f"export const TREES = '{i16(trees)}'; // x, z (steps of 20 cm), height, crown width (decimetres)\nexport const RAILS = {rails};\nexport const FINE = {[X0, X1, Z0, Z1]}; // where the fine rock lies\nexport const HOOF = {[hx, round(float(PL[2]), 3), hz]}, SLOPE = {[round(float(PL[0]), 4), round(float(PL[1]), 4)]}, TURN = {TURN}, WATER = {round(water, 3)}, CROSS = {[CROSS[0], round(cy, 2), CROSS[1]]};\n")
open(SITE + '/crag-detail.js', 'w').write(f"// {note}\nexport const ROCK = {rock};\nexport const PLATE = {plate};\nexport const SHRUBS = '{i16(shrubs)}';\n")
for f_ in ('crag-data.js', 'crag-detail.js'): print(f_, os.path.getsize(SITE + '/' + f_) // 1000, 'kB')
