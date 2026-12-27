"""Bakes the cliffs below the Hexentanzplatz for ehw/site/crag.js, with the method of ../rosstrappe/bake.py.

    python cliffs.py <data folder> <site folder>      needs numpy, scipy, scikit-image, pillow, pyproj, lxml, pyfqmr; 90 seconds, 8 GB of memory

hexe-data.js:   ground every 4 m, which cells are cliff, trees. Loaded with the page.
hexe-detail.js: the rock as a fine mesh, shrubs. Loaded when the camera comes near.
Data folder: the same kinds of files as in ../rosstrappe/README.md, cut to 639380 to 640000 E, 5733040 to 5733720 N.
The faces look north and lie in shadow on the images, so their shape comes from the laser ground (one point a metre). Joints, slabs and
overhangs are made up after photos. Only steep ground becomes rock; the plateau with its houses and paths keeps the ground of the page.
"""
import glob, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as ni
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from skimage.measure import marching_cubes
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [os.path.join(HERE, '../survey-buildings'), os.path.join(HERE, '../rosstrappe')]
from bake import utm
from granite import blocks, normals, pack, smooth, thin, z64

D, SITE = sys.argv[1], sys.argv[2]
X0, X1, Z0, Z1, VOX = -1208, -600, 792, 1160, .5   # where the survey is used
CX, CZ, N4 = -904, 1032, 153                       # the square of ground every 4 m around it, a multiple of the 8 m grid of terrain.js
TRIANGLES = 330000

survey = np.load(D + '/bdom20.npz'); W, S, E, N = survey['bounds']
laser = np.array(Image.open(glob.glob(D + '/dgm1_32_638_5732*.tif')[0])).astype(np.float32)
photo = np.asarray(Image.open(D + '/dop20_2018-04-09.png').convert('RGB')).astype(np.float32).mean(2)


def crop(a, x, z):
    e, n = utm(x, z); return ni.map_coordinates(a, [(N - n) * 5 - .5, (e - W) * 5 - .5], order=1, mode='nearest')


def low(x, z, order=1):
    e, n = utm(x, z); return ni.map_coordinates(laser, [5734000 - n - .5, e - 638000 - .5], order=order, mode='nearest') - 171


pick = lambda a, x, z, s=.5: ni.map_coordinates(a, [(z - Z0) / s, (x - X0) / s], order=1, mode='nearest')
x, z = np.meshgrid(np.arange(X0, X1 + .1, VOX), np.arange(Z0, Z1 + .1, VOX))
inside = utm(x, z)[0] < 639988                                                     # the tile of the survey ends here

# ---------- what the survey says, every 50 cm ----------
G = ni.gaussian_filter(low(x, z, 3), 1).astype(np.float32)
T = (crop(survey['z'], x, z) - 171).astype(np.float32)
c = survey['rgbi'].astype(np.float32)
green = ni.gaussian_filter(crop((c[..., 3] - c[..., 0]) / (c[..., 3] + c[..., 0] + 1), x, z), .7)
gz, gx = np.gradient(ni.gaussian_filter(G, 2), VOX); steep = np.hypot(gx, gz)
gz, gx = np.gradient(ni.gaussian_filter(G, 3), VOX); g = np.hypot(gx, gz)
ox, oz = -gx / (g + .15), -gz / (g + .15)                                          # downhill
stone = ni.gaussian_filter(np.clip(np.maximum(smooth(.26, .1, green) * smooth(.4, .8, steep), smooth(.95, 1.5, steep)), 0, 1), .8)

# ---------- which cells of 4 m are cliff ----------
slope = ni.uniform_filter(np.hypot(*np.gradient(ni.gaussian_filter(G, 6), VOX)), 9)[4::8, 4::8]
near = ni.binary_opening(ni.binary_closing(slope > .72, iterations=2), iterations=2)
lab, k = ni.label(near); size = ni.sum(near, lab, range(k + 1)); near = ni.binary_fill_holes((size > 40)[lab] & near)
near &= ni.binary_erosion(inside[4::8, 4::8], iterations=3)
near[[0, -1]] = False; near[:, [0, -1]] = False
M = np.kron(near, np.ones((8, 8), bool)); M = np.pad(M, ((0, 1), (0, 1)), mode='edge')
deep = (ni.distance_transform_edt(M) - ni.distance_transform_edt(~M)) * VOX        # metres inside the cliff, negative outside
print('cliff:', near.sum() * 16, 'm2 seen from above')

# ---------- ground every 4 m ----------
half = (N4 - 1) * 2
x4, z4 = np.meshgrid(np.arange(CX - half, CX + half + 1, 4), np.arange(CZ - half, CZ + half + 1, 4))
valid = (z4 >= Z0) & (z4 <= Z1) & (utm(x4, z4)[0] < 639996)
H = np.where(valid, np.round(low(x4, z4) * 50), 0).astype(int)
for j in range(N4):                                                                # empty places repeat their neighbour, which packs well
    v = np.nonzero(valid[j])[0]
    H[j] = H[j][v[np.abs(np.arange(N4)[:, None] - v).argmin(1)]] if len(v) else 0
d = H.copy(); d[:, 1:] -= H[:, :-1]; d[1:, 0] -= H[:-1, 0]; assert abs(d).max() < 32768
m = (N4 - 1) // 2
mx, mz = np.meshgrid(CX - half + np.arange(m) * 8 + 4, CZ - half + np.arange(m) * 8 + 4)
kinds = np.where((mz > Z0) & (mz < Z1) & (pick(ni.uniform_filter(stone, 15), mx, mz) > .45) & (pick(deep, mx, mz) > -2), 5, 0).astype(np.uint8)

# ---------- trees ----------
up = ni.gaussian_filter(np.where((green > .2) | (green > .04) & (T - G > 3.5), T - G, 0), .8)     # crowns in the shadow show little infrared
trees, shrubs = [], []
for lo, hi, gap in ((1., 3, 1.8), (3, 6, 2.6), (6, 30, 3.6)):
    q = 2 * round(gap / VOX) + 1
    for j, i in np.argwhere((ni.maximum_filter(up, q) == up) & (up >= lo) & (up < hi) & (deep > .5)):
        t = float(up[j, i])
        if steep[j, i] > 2.6: continue
        (shrubs if t < 3 else trees).append([round((x[j, i] - X0) * 5), round((z[j, i] - Z0) * 5), round(t * 10.6), round(min(t * 1.3, 2 + t * .5) * 10), round((float(G[j, i]) - .15) * 10)])
print(len(trees), 'trees,', len(shrubs), 'shrubs')

# ---------- the rock as a solid, in two halves so that it fits into memory ----------
tone = ni.gaussian_filter(crop(photo, x, z), 1.3); tone = np.clip(tone / ni.gaussian_filter(tone, 45) - .5, 0, 1)
hard = smooth(.5, 1.3, g) * smooth(1, 7, deep)                                     # where the rock is broken up; none at the rim
flat = smooth(2, 8, deep) * (1 - smooth(.5, 1.3, g))


def cracks(X, Y, Z):
    """Slabs that run down the face, cut across by level and slanting cracks; blocks a little wider than at the Roßtrappe"""
    a, b = X * .93 + Z * .37 + .2 * (Y - 150), Z * .93 - X * .37; bend = .5 * np.sin(b * .13 + Y * .07) + .3 * np.sin(Y * .23 + a * .2)
    return *blocks((a + bend) / 4.2, (Y + .35 * b) / 11, b / 9, 23), *blocks((a + bend) / 1.6, (Y + .2 * a) / 4, b / 3, 71)


def half_rock(i0, i1, part):
    a0, a1 = max(0, i0 - 24), min(x.shape[1], i1 + 25); C = np.s_[:, a0:a1]
    t0, sv, gv, hv = G[C], stone[C], g[C], hard[C]; ys = np.arange(np.floor(t0.min()) - 2, t0.max() + 3, VOX).astype(np.float32)
    hi, lo = ni.maximum_filter(t0, 7), ni.minimum_filter(t0, 7)
    F = np.clip(t0[..., None] - ys, -5, 5).astype(np.float32); J, I, K = np.nonzero((ys > lo[..., None] - 1.5) & (ys < hi[..., None] + 1.5) & (deep[C] > .5)[..., None])
    X, Z, Y = x[C][J, I].astype(np.float32), z[C][J, I].astype(np.float32), ys[K]
    n1, j1, n2, j2 = cracks(X, Y, Z); s = sv[J, I]
    push = ((n1 - .5) * 4.6 + (n2 - .5) * 1.5 - 1. * smooth(.12, 0, j1) - .35 * smooth(.14, 0, j2)) * s * hv[J, I]
    t = ni.map_coordinates(t0, [J - oz[C][J, I] * push / VOX, I - ox[C][J, I] * push / VOX], order=1, mode='nearest') + ((n2 - .5) * .5 - .2 * smooth(.14, 0, j2)) * s * flat[C][J, I]
    F[J, I, K] = np.clip(t - Y, -5, 5); F /= np.sqrt(1 + np.minimum(gv, 4) ** 2)[..., None]
    solid = [ni.gaussian_filter((F[::k, ::k, ::k] > 0).astype(np.float32), 1.6) for k in (1, 3)]
    v, f, _, _ = marching_cubes(F[:, i0 - a0:i1 - a0 + 1], 0); del F
    _, lab = connected_components(coo_matrix((np.ones(len(f) * 2), (np.r_[f[:, 0], f[:, 1]], np.r_[f[:, 1], f[:, 2]])), (len(v), len(v))), False)
    keep = ni.binary_dilation(M, iterations=6)                                     # three metres more than the cells that it replaces
    q = v[f].mean(1); f = f[(np.bincount(lab)[lab] > 4000)[f].all(1) & keep[q[:, 0].astype(int), q[:, 1].astype(int) + i0]]
    print(len(f), 'triangles before thinning', flush=True)
    p, f = thin(v, f, round(TRIANGLES * part), True)
    P = np.column_stack([X0 + (p[:, 1] + i0) * VOX, ys[0] + p[:, 2] * VOX, Z0 + p[:, 0] * VOX]); n = normals(P, f)
    if n[:, 1].sum() < 0: f = f[:, [0, 2, 1]]; n = -n
    at = np.column_stack([p[:, 0], p[:, 1] + i0 - a0, p[:, 2]]); w = n[:, [2, 0, 1]]
    o1 = ni.map_coordinates(solid[0], (at + w * 2.4).T, order=1, mode='nearest'); o2 = ni.map_coordinates(solid[1], ((at + w * 9) / 3).T, order=1, mode='nearest')
    X, Y, Z = P.T.astype(np.float32); _, j1, _, j2 = cracks(X, Y, Z); joint = np.maximum(smooth(.16, 0, j1), .7 * smooth(.16, 0, j2)) * pick(hard * stone, X, Z)
    return P, f, [np.clip(1.15 - o1 - .8 * o2, 0, 1), pick(stone, X, Z), pick(tone, X, Z) * (1 - .85 * joint), np.zeros(len(P)), np.clip((pick(deep, X, Z) + 4) / 16, 0, 1)]


mid = x.shape[1] // 2; part = M[:, :mid].sum() / M.sum(); A, B = half_rock(0, mid, part), half_rock(mid, x.shape[1] - 1, 1 - part)
P = np.r_[A[0], B[0]]; f = np.r_[A[1], B[1] + len(A[0])]; L = [np.r_[a, b] for a, b in zip(A[2], B[2])]
_, first, back = np.unique(np.round(P * 500).astype(np.int64), axis=0, return_index=True, return_inverse=True); f = back.ravel()[f]; f = f[(f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2])]
rock = pack(P[first], f, [a[first] for a in L], .02); print(len(f), 'triangles of rock')

i16 = lambda a: z64(np.array(a, '<i2'))
note = 'Generated by ehw/tools/hexentanzplatz/cliffs.py, do not edit. Heights and trees (c) GeoBasis-DE / LVermGeo ST, dl-de/by-2-0, changed.'
open(SITE + '/hexe-data.js', 'w').write(f"// {note}\nexport const LAND = {{name:'hexe',cx:{CX},cz:{CZ},n:{N4},s:4,m:{m},per:50,h:'{z64(d.astype('<i2'))}',c:'{z64(kinds)}'}};\n"
    f"export const FINE = {[X0, X1, Z0, Z1]}; // the part of the square with survey data\nexport const CLIFF = '{z64(np.packbits(near))}'; // cells of 4 m that are cliff, row by row from the corner of FINE\n"
    f"export const TREES = '{i16(trees)}'; // x, z (steps of 20 cm), height, crown width, ground (decimetres)\n")
open(SITE + '/hexe-detail.js', 'w').write(f"// {note}\nexport const ROCK = {rock};\nexport const SHRUBS = '{i16(shrubs)}';\n")
for q in ('hexe-data.js', 'hexe-detail.js'): print(q, os.path.getsize(SITE + '/' + q) // 1000, 'kB')
