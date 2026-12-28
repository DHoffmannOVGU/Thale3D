"""python check.py DATA: compares the baked trees with the trees that forest/ found one by one. Run bake.py for "near" first."""
import sys

import numpy as np
from scipy.ndimage import maximum_filter
from scipy.spatial import cKDTree

import bake

data = sys.argv[1]
x, z, h, kind, clear = bake.analysed()
canopy, dlr = bake.Canopy(f'{data}/canopy'), bake.Map(f'{data}/dlr.npz')
stands = ~np.char.startswith(kind, 'gone')

o = np.load(f'{data}/out_near.npz')
K, H, P = o['K'], o['H'], o['P']
j, i = np.nonzero((K > 0) & (K != bake.LOST))
X, Z = -2100 + (i + (P[j, i] % 3 + .5) / 3) * 10, -2100 + (j + (P[j, i] // 3 + .5) / 3) * 10
e, n = bake.utm(X, Z)
m = (e > bake.E0 + 20) & (e < bake.E0 + 1980) & (n > bake.N0 + 20) & (n < bake.N0 + 1980)
far, near = cKDTree(np.c_[x, z][stands]).query(np.c_[X, Z][m])
ok = far < 2.5
d = abs(H[j, i][m][ok] - h[stands][near[ok]])
print(f'{m.sum()} trees in the tile, {ok.sum()} less than 2.5 m from a listed one: median difference {np.median(d):.1f} m, {(d <= 2).mean():.0%} within 2 m')

# the rule for lost conifers outside the tile, tried inside it, on squares of 10 m
E, N = np.meshgrid(bake.E0 + 5 + 10 * np.arange(200), bake.N0 + 5 + 10 * np.arange(200))
high = np.nanmax([canopy(E + a, N + b) for a in (-3.5, 0, 3.5) for b in (-3.5, 0, 3.5)], 0)
rule = (dlr(E, N) == bake.LOSS) & (high < bake.LOW)
ge, gn = bake.utm(x[~stands], z[~stands])
gone = np.zeros((200, 200), int)
np.add.at(gone, (((gn - bake.N0) // 10).astype(int).clip(0, 199), ((ge - bake.E0) // 10).astype(int).clip(0, 199)), 1)
print(f'rule: {(maximum_filter(gone, 3)[rule] > 0).mean():.0%} of its squares have a listed lost conifer in or beside them; '
      f'it covers {gone[rule].sum() / gone.sum():.0%} of the lost trees and {(rule & clear).sum() / clear.sum():.0%} of the cleared ground')
