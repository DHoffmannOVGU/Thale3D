"""Bakes the Schurre, the slope of broken rock with the zigzag path behind the Roßtrappe, for ehw/site/schurre.js.

    python bake.py <data folder> <site folder>      needs numpy, scipy, scikit-image, pillow, pyproj, lxml, pyfqmr; about a minute

schurre-data.js:   ground of a square of 384 m every 2 m, the paths. Loaded with the page.
schurre-detail.js: the slope as a fine mesh, where broken rock lies, the walls along the path. Loaded when the camera comes near.
README.md in this folder names the input files and says what is measured and what is made up. Heights are metres above y = 0 (171 m above sea level).
"""
import glob, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as ni
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree
from skimage.measure import marching_cubes
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [os.path.join(HERE, '../survey-buildings'), os.path.join(HERE, '../rosstrappe')]
from bake import utm
from granite import blocks, normals, pack, smooth, thin, z64

D, SITE = sys.argv[1], sys.argv[2]
L0, L1, M0, M1 = -1368, -984, 96, 480                # the square of ground every 2 m; it ends where that of the Roßtrappe begins
X0, X1, Z0, Z1, VOX = -1360, -1000, 200, 560, .5     # the fine slope; west of WEST it ends at SOUTH
WEST, SOUTH, TRIANGLES = -1304, 472, 230000
W, S, E, N = 638880, 5733460, 639520, 5734120        # the crop of the aerial image
# Mapped in OpenStreetMap: the Schurre with its hairpin bends, and the path along the Bode from the Teufelsbrücke. The bends lie within
# two metres of the ledges in the laser scan; the lines are moved onto these below.
SCHURRE = [(-1236.8, 557), (-1228.7, 552.8), (-1223.4, 545.3), (-1206.3, 512.3), (-1201.2, 493.4), (-1193.4, 468.1), (-1193.8, 455.9), (-1197.6, 443.1), (-1204.8, 424.6), (-1211.5, 416.4), (-1210.8, 414.4), (-1190.8, 425.3), (-1173.7, 441.7), (-1170.3, 441), (-1171, 436.6), (-1171.8, 428.3), (-1178.1, 419.6), (-1192, 397), (-1197.2, 386.4), (-1193.2, 387), (-1174.9, 398.9), (-1160.4, 408.4), (-1156.8, 408.6), (-1174, 374), (-1180, 364), (-1187.4, 357), (-1195.6, 348.8), (-1179.3, 355.2), (-1148.9, 374.4), (-1140.3, 378.2), (-1141.6, 374.7), (-1153, 354.6), (-1169.6, 330.8), (-1180.3, 321.4), (-1190.2, 314.7), (-1190.7, 311.9), (-1176.4, 315.8), (-1170.6, 318.5), (-1161.3, 325.5), (-1144.1, 338), (-1134.7, 341.4), (-1123.2, 350.7), (-1119, 359.6), (-1115.7, 377.8), (-1118.2, 390.4), (-1111.5, 382.6), (-1106.6, 373.5), (-1104.4, 361.9), (-1100.6, 369), (-1097.9, 379.4), (-1095.1, 386), (-1095.5, 395.2), (-1104.4, 412.1), (-1095.1, 404.4), (-1092.2, 401.8), (-1087.3, 395.2), (-1084.6, 386.5), (-1081.7, 370.1), (-1079.5, 364.8), (-1072.6, 389.6), (-1070.2, 399.2), (-1070.7, 423.9), (-1066.4, 420.2), (-1060.5, 407.4), (-1058.3, 399.2), (-1056.3, 402.6), (-1057.7, 424.2), (-1060.9, 435.5), (-1057.6, 433.5), (-1052.2, 428.2), (-1048.4, 423), (-1045.7, 410.6), (-1043.6, 414.5), (-1042.3, 419.8), (-1044.5, 430), (-1051.2, 454.4), (-1051.8, 461.9)]
VALLEY = [(-1310.8, 419.3), (-1303.7, 418.6), (-1295.3, 418.9), (-1287.4, 423.4), (-1276.1, 428), (-1266.8, 434.4), (-1258, 442.4), (-1247.1, 462.8), (-1239.3, 468.6), (-1232.4, 476), (-1233, 482.4), (-1231, 495.1), (-1232.4, 506.8), (-1233.5, 520.2), (-1233.7, 529.1), (-1239.3, 538.7), (-1247.9, 544.9), (-1254.1, 546.1)]

laser = np.vstack([np.array(Image.open(glob.glob(f'{D}/dgm1_32_638_{q}*.tif')[0])).astype(np.float32) for q in (5734, 5732)])   # north tile on top
photo = np.asarray(Image.open(D + '/dop20_2026-05-29.png').convert('RGB')).astype(np.float32)


def crop(a, x, z):
    e, n = utm(x, z); return ni.map_coordinates(a, [(N - n) * 5 - .5, (e - W) * 5 - .5], order=1, mode='nearest')


def low(x, z, order=1):
    e, n = utm(x, z); return ni.map_coordinates(laser, [5736000 - n - .5, e - 638000 - .5], order=order, mode='nearest') - 171


pick = lambda a, x, z, order=1: ni.map_coordinates(a, [(np.asarray(z) - Z0) / VOX, (np.asarray(x) - X0) / VOX], order=order, mode='nearest')
x, z = np.meshgrid(np.arange(X0, X1 + .1, VOX), np.arange(Z0, Z1 + .1, VOX))
G = low(x, z, 3).astype(np.float32)

# ---------- the paths, moved onto their ledges ----------
gz, gx = np.gradient(ni.gaussian_filter(G, 1.6), VOX); tilt = np.hypot(gx, gz)


def ledge(P):
    P = np.array(P); L = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]; t = np.linspace(0, L[-1], round(L[-1]) + 1)
    c = np.column_stack([np.interp(t, L, P[:, 0]), np.interp(t, L, P[:, 1])]); d = np.gradient(ni.gaussian_filter1d(c, 2, axis=0), axis=0); d /= np.hypot(*d.T)[:, None] + 1e-9; n = np.column_stack([-d[:, 1], d[:, 0]])
    o = np.arange(-2.5, 2.6, .25); cost = pick(tilt, c[:, :1] + n[:, :1] * o, c[:, 1:] + n[:, 1:] * o) + .03 * o ** 2
    turn = np.array([min(abs(t[i] - L).min(), 9) for i in range(len(t))]); best, back = cost[0], []                 # the cheapest line, which may shift by 25 cm a metre
    for q in cost[1:]:
        s = np.stack([np.r_[9e9, best[:-1]] + .06, best, np.r_[best[1:], 9e9] + .06]); k = s.argmin(0); back.append(k); best = s.min(0) + q
    k = [int(best.argmin())]
    for b in back[::-1]: k.append(k[-1] + int(b[k[-1]]) - 1)
    off = o[np.array(k[::-1])]; c = ni.gaussian_filter1d(c + n * off[:, None], .8, axis=0)
    y = ni.gaussian_filter1d(pick(ni.gaussian_filter(G, 1), c[:, 0], c[:, 1]), 2.5); print(f'path {L[-1]:.0f} m, moved by {np.abs(off).mean():.1f} m on average, from {y[0] + 171:.0f} to {y[-1] + 171:.0f} m above sea level'); return np.column_stack([c, y])


zigzag, valley = ledge(SCHURRE), ledge(VALLEY); every = np.vstack([zigzag, valley])
fine = np.vstack([np.column_stack([np.interp(np.arange(0, len(p) - 1, .2), np.arange(len(p)), p[:, k]) for k in range(3)]) for p in (zigzag, valley)])
way, at = cKDTree(fine[:, :2]).query(np.column_stack([x.ravel(), z.ravel()])); way, at = way.reshape(x.shape).astype(np.float32), fine[at.reshape(x.shape), 2]
T = ni.gaussian_filter(G, .8); k = smooth(1.9, .95, way); T = (T * (1 - k) + at * k).astype(np.float32)             # an even path about two metres wide

# ---------- what lies on the ground ----------
R, V, B = (ni.gaussian_filter(crop(photo[..., k], x, z), .8) for k in range(3)); total = R + V + B + 1
leaf = smooth(.012, .05, (2 * V - R - B) / total); dark = smooth(.75, .45, ni.gaussian_filter(total, .8) / np.median(total[leaf < .3])); bare = (1 - leaf) * (1 - .8 * dark)
gz, gx = np.gradient(ni.gaussian_filter(G, 3), VOX); g = np.hypot(gx, gz); ox, oz = -gx / (g + .15), -gz / (g + .15)
rough = np.sqrt(ni.gaussian_filter((G - ni.gaussian_filter(G, 5)) ** 2, 4))                                         # rock stands out of the even slope
cliffy = np.clip(ni.gaussian_filter(np.maximum(smooth(.95, 1.25, g), smooth(.5, .9, rough) * smooth(.5, .8, g)), 2), 0, 1)
scree = np.clip(ni.gaussian_filter(bare * smooth(.36, .52, g), 1) * (1 - cliffy), 0, 1)                              # broken rock lies at 20 to 45 degrees
scree = np.maximum(scree, .75 * ni.gaussian_filter(ni.grey_closing(scree[::4, ::4], 5).repeat(4, 0).repeat(4, 1)[:scree.shape[0], :scree.shape[1]], 2) * smooth(.36, .52, g) * (1 - cliffy))   # it goes on under single trees
trod = smooth(1.15, .75, way); stone = np.maximum(ni.gaussian_filter(np.maximum(bare * .85, smooth(1.1, 1.6, g)), .8) * np.maximum(cliffy, .35), scree) * (1 - .3 * trod)
print(f'broken rock: {scree.sum() * VOX ** 2:.0f} m2, rock faces: {(cliffy * stone).sum() * VOX ** 2:.0f} m2, seen from above')

# ---------- ground every 2 m ----------
x2, z2 = np.meshgrid(np.arange(L0, L1 + 1, 2), np.arange(M0, M1 + 1, 2))
edge = np.minimum(np.minimum(x2 - X0, X1 - x2), np.minimum(z2 - Z0, M1 - z2)); k = smooth(0, 8, edge)               # its own heights inside, the bare survey at the rim, as at the Roßtrappe next to it
H = np.round((pick(ni.gaussian_filter(T, 1.2), x2, z2) * k + low(x2, z2) * (1 - k)) * 20).astype(int)
d = H.copy(); d[:, 1:] -= H[:, :-1]; d[1:, 0] -= H[:-1, 0]; assert abs(d).max() < 32768
m = (len(x2) - 1) // 2; mx, mz = np.meshgrid(L0 + np.arange(m) * 4 + 2, M0 + np.arange(m) * 4 + 2)
kinds = np.where((mx > X0) & (mz > Z0) & (mx < X1) & (pick(ni.uniform_filter(np.maximum(scree, stone * cliffy), 7), mx, mz) > .45), 5, 1).astype(np.uint8)

# ---------- the slope as a solid ----------
hard = smooth(.5, 1.3, g) * cliffy; ys = np.arange(np.floor(T.min()) - 2, T.max() + 3, VOX).astype(np.float32)
hi, lo = ni.maximum_filter(T, 7), ni.minimum_filter(T, 7); F = np.clip(T[..., None] - ys, -5, 5).astype(np.float32)
J, I, K = np.nonzero((ys > lo[..., None] - 1.5) & (ys < hi[..., None] + 1.5) & (cliffy > .05)[..., None]); X, Z, Y = x[J, I].astype(np.float32), z[J, I].astype(np.float32), ys[K]


def cracks(X, Y, Z):
    """Slabs that run down the face, cut across by level and slanting cracks, as at the Roßtrappe"""
    a, b = X * .96 - Z * .28 + .22 * (Y - 150), X * .28 + Z * .96; bend = .5 * np.sin(b * .13 + Y * .07) + .3 * np.sin(Y * .23 + a * .2)
    return *blocks((a + bend) / 3.1, (Y + .35 * b) / 8, b / 7, 31), *blocks((a + bend) / 1.35, (Y + .2 * a) / 3.1, b / 2.5, 83)


n1, j1, n2, j2 = cracks(X, Y, Z); s = (stone * smooth(1.2, 3, way))[J, I]
push = ((n1 - .5) * 3 + (n2 - .5) * 1.2 - .7 * smooth(.12, 0, j1) - .35 * smooth(.14, 0, j2)) * s * hard[J, I]
t = ni.map_coordinates(T, [J - oz[J, I] * push / VOX, I - ox[J, I] * push / VOX], order=1, mode='nearest') + ((n2 - .5) * .5 - .2 * smooth(.14, 0, j2)) * s * (cliffy * (1 - hard))[J, I]
F[J, I, K] = np.clip(t - Y, -5, 5); F /= np.sqrt(1 + np.minimum(g, 4) ** 2)[..., None]
solid = [ni.gaussian_filter((F[::k, ::k, ::k] > 0).astype(np.float32), 1.6) for k in (1, 3)]
v, f, _, _ = marching_cubes(F, 0); del F
_, lab = connected_components(coo_matrix((np.ones(len(f) * 2), (np.r_[f[:, 0], f[:, 1]], np.r_[f[:, 1], f[:, 2]])), (len(v), len(v))), False)
q = v[f].mean(1); f = f[(np.bincount(lab)[lab] > 4000)[f].all(1) & ((q[:, 1] * VOX + X0 > WEST) | (q[:, 0] * VOX + Z0 < SOUTH))]
print(len(f), 'triangles before thinning', flush=True); p, f = thin(v, f, TRIANGLES, True)
P = np.column_stack([X0 + p[:, 1] * VOX, ys[0] + p[:, 2] * VOX, Z0 + p[:, 0] * VOX]); n = normals(P, f)
if n[:, 1].sum() < 0: f = f[:, [0, 2, 1]]; n = -n
w = n[:, [2, 0, 1]]; o1 = ni.map_coordinates(solid[0], (p + w * 2.4).T, order=1, mode='nearest'); o2 = ni.map_coordinates(solid[1], ((p + w * 9) / 3).T, order=1, mode='nearest')
X, Y, Z = P.T.astype(np.float32); _, j1, _, j2 = cracks(X, Y, Z); joint = np.maximum(smooth(.16, 0, j1), .7 * smooth(.16, 0, j2)) * pick(hard * stone, X, Z)
tone = ni.gaussian_filter(total, 1); tone = np.clip(tone / ni.gaussian_filter(tone, 45) - .5, 0, 1)
rock = pack(P, f, [np.clip(1.15 - o1 - .8 * o2, 0, 1), pick(stone, X, Z), pick(tone, X, Z) * (1 - .85 * joint), pick(trod, X, Z), pick(scree * (1 - trod), X, Z)], .02); print(len(f), 'triangles')

# ---------- dry walls: above the path where broken rock lies over it, and below it ----------
walls = []; along = np.gradient(ni.gaussian_filter1d(zigzag[:, :2], 1, axis=0), axis=0); along /= np.hypot(*along.T)[:, None] + 1e-9
one = lambda a, x, z: pick(a, [x], [z])[0]
for (a, b, y), (u, v) in zip(zigzag, along):
    n = np.array([-v, u]); side = 1 if one(G, a + n[0] * 2, b + n[1] * 2) > one(G, a - n[0] * 2, b - n[1] * 2) else -1; n = n * side
    far = cKDTree(zigzag[:, :2]).query([a + n[0] * 3.2, b + n[1] * 3.2])[0]; lying = float(one(ni.gaussian_filter(scree, 4), a, b)) > .22 and far > 2 and b < 556      # none inside the bends
    up = float(one(T, a + n[0] * 1.9, b + n[1] * 1.9)) - y; down = y - float(one(T, a - n[0] * 1.9, b - n[1] * 1.9))
    walls += [round(a * 10), round(b * 10), round(y * 50), round(n[0] * 100), round(n[1] * 100), round(np.clip(up * .95, 0, 1.6) * 100) if lying else 0, round(np.clip(down * .9, 0, 1.2) * 100) if lying else 0]
print('walls along', sum(v > 0 for v in walls[5::7]), 'of', len(zigzag), 'm')
i16 = lambda a: z64(np.array(a, '<i2')); c2 = pick(scree * smooth(1.2, 2.2, way), *np.meshgrid(np.arange(X0 + 1, X1, 2), np.arange(Z0 + 1, Z1, 2)))
flat = lambda p: [round(float(t), 1) for q in p[::3] for t in q[:2]]
note = 'Generated by ehw/tools/schurre/bake.py, do not edit. Heights and aerial image (c) GeoBasis-DE / LVermGeo ST, dl-de/by-2-0, changed; course of the paths (c) OpenStreetMap contributors, ODbL, moved onto the laser scan.'
open(SITE + '/schurre-data.js', 'w').write(f"// {note}\nexport const LAND = {{name:'schurre',cx:{(L0 + L1) // 2},cz:{(M0 + M1) // 2},n:{len(x2)},s:2,m:{m},per:20,h:'{z64(d.astype('<i2'))}',c:'{z64(kinds)}'}};\n"
    f"export const FINE = {[X0, X1, Z0, Z1]}, WEST = {WEST}, SOUTH = {SOUTH}; // where the fine slope lies; west of WEST it ends at SOUTH\nexport const PATHS = [{flat(zigzag)}, {flat(valley)}]; // x, z every 3 m: the Schurre, and the path along the Bode\n")
open(SITE + '/schurre-detail.js', 'w').write(f"// {note}\nexport const SLOPE = {rock};\nexport const SCREE = '{z64(np.round(c2 * 255).astype(np.uint8))}'; // share of broken rock in cells of 2 m, row by row\nexport const WALLS = '{i16(walls)}'; // every metre of the Schurre: x, z (10 cm), y (2 cm), direction uphill (1/100), height of the wall above and below the path (cm)\n")
for q in ('schurre-data.js', 'schurre-detail.js'): print(q, os.path.getsize(SITE + '/' + q) // 1000, 'kB')
if len(sys.argv) > 3:                                                                                               # a picture to check
    Image.fromarray(np.uint8(np.stack([np.maximum(cliffy * stone, trod), np.maximum(scree, trod), trod * .6 + bare * .4], -1) * 255)).save(sys.argv[3])
