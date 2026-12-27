"""Fits the aerial photo of 1945 to the model and writes ehw/site/photos/air-1945.jpg (see RESULTS.md).
python3 fit.py <folder with the _town cut-outs of 1945 and 1953> heights.json out.jpg     needs numpy, scipy, opencv, pillow"""
import json, math, os, sys
import cv2, numpy as np
from PIL import Image
from scipy.optimize import least_squares
src, heights, out = sys.argv[1:4]
D = json.load(open(heights)); G = np.array(D['H']).reshape(D['n'], D['n']).astype(np.float32); C, S = math.cos(math.pi / 6), .5
old = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../aerial-1953/p53.json'))); P, PP = old['p'], old['pp'] # the camera of the 1953 photo
OFF = 892 # where the _works cut-out of 1953, which that camera belongs to, begins in the _town cut-out
en = lambda x, z: (x * C + z * S, x * S - z * C); e0, n0 = en(-31.5, 63)
def norm(x, z): e, n = en(x, z); return (e - e0) / 500, (n - n0) / 500
def height(x, z): return cv2.remap(G, ((np.atleast_2d(x) - D['x0']) / D['s']).astype(np.float32), ((np.atleast_2d(z) - D['z0']) / D['s']).astype(np.float32), cv2.INTER_LINEAR)
def plane(p, a, b): w = 1 + a * p[6] + b * p[7]; return (a * p[0] + b * p[1] + p[2]) / w, (a * p[3] + b * p[4] + p[5]) / w
def lean(p, a, b, h): u, v = plane(p, a, b); return u + h * (p[8] + p[10] * u / 1000) / 100, v + h * (p[9] + p[10] * v / 1000) / 100 # high ground leans away from the centre of the photo
x0, x1, z0, z1 = -900, 1300, -1100, 1000
X, Z = np.meshgrid(np.arange(x0, x1, 1.), np.arange(z0, z1, 1.)); H = height(X, Z); a, b = norm(X, Z)
def draw(im, u, v, how): return cv2.remap(im, u.astype(np.float32), v.astype(np.float32), how)
# 1953 seen from straight above, in the coordinates of the model
u, v = plane(P, a, b); k = 1 + H / old['H']
o53 = draw(cv2.imread(f'{src}/1953_153-7_5071_town.jpg', 0), PP[0] + (u - PP[0]) * k + OFF, PP[1] + (v - PP[1]) * k + OFF, cv2.INTER_LINEAR)
# points found in both photos
a45 = cv2.imread(f'{src}/1945_366bs315121_110_town.jpg', 0); cl = cv2.createCLAHE(3, (8, 8)); sift = cv2.SIFT_create(30000, contrastThreshold=.008)
k1, d1 = sift.detectAndCompute(cl.apply(cv2.GaussianBlur(o53, (0, 0), .9)), None); k2, d2 = sift.detectAndCompute(cl.apply(a45), None)
M = [q for q, y in cv2.BFMatcher().knnMatch(d1, d2, k=2) if q.distance < .85 * y.distance]
W = np.float32([k1[q.queryIdx].pt for q in M]) + [x0, z0]; I = np.float32([k2[q.trainIdx].pt for q in M])
ok = cv2.findHomography(W, I, cv2.RANSAC, 8)[1][:, 0] > 0; W, I = W[ok], I[ok]
wa, wb = norm(W[:, 0], W[:, 1]); wh = height(W[:, 0], W[:, 1])[0]; A = cv2.estimateAffine2D(np.c_[wa, wb].astype(np.float32), I)[0]
err = lambda p: np.c_[lean(p, wa, wb, wh)] - I
p = least_squares(lambda p: np.r_[err(p).ravel(), p[6:8] * 50, p[8:] * .3], np.r_[A[0], A[1], np.zeros(5)], loss='soft_l1', f_scale=1.5).x
r = np.linalg.norm(err(p), axis=1); print(len(r), 'points, median', np.median(r).round(2), 'px, nine in ten within', np.percentile(r, 90).round(2), 'px of 1.1 m')
o = draw(a45, *lean(p, a, b, H), cv2.INTER_CUBIC)
EDGE = [(-350, -1084), (544, -1093), (1284, -830), (1284, -330), (743, 956), (324, 956), (-350, 653)] # the outline in war-end.js
m = np.zeros(o.shape, np.uint8); cv2.fillPoly(m, [np.array([(x - x0, z - z0) for x, z in EDGE], np.int32)], 255); m = cv2.dilate(m, np.ones((25, 25)))
xs, zs = zip(*EDGE); o = np.where(m > 0, o, 128)[min(zs) - z0:max(zs) - z0, min(xs) - x0:max(xs) - x0].astype(np.uint8)
Image.fromarray(o).save(out, quality=72, comment='Luftbild 1945 (Bild 366bs315121_110), (c) GeoBasis-DE / LVermGeo ST, dl-de/by-2-0, https://www.govdata.de/dl-de/by-2-0; entzerrt und zugeschnitten / rectified and cropped')
