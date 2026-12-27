"""Steps 3 to 7 put together: one list of trees and one list of cleared ground.

    python3 result.py <work folder> <results folder>

Standing trees come from the 2024 height model, lost conifers from the old images (track.py). No loss is claimed between 2024
and 2026 and none for broadleaf: in the check by eye such answers were mostly wrong or could not be confirmed.
Confidence: roughly the share of such entries that the check by eye confirmed; lowered in steep or unclear places.
"""
import csv, gzip, json, sys
import numpy as np
from scipy import ndimage as ndi
from common import PX, SIZE, load, to_en
from track import DEAD, pick



def buildings(work):
    """Tall, not green in summer, and flat or evenly sloped over a large patch."""
    z = np.asarray(load(work, 'chm')[::2, ::2]); a = np.asarray(load(work, 'img2024')[::2, ::2]).astype('f4')
    v = (a[..., 3] - a[..., 0]) / (a[..., 3] + a[..., 0] + 1)
    m = ndi.binary_opening((z > 2.5) & (ndi.uniform_filter(v, 5) < 0.2), iterations=4)
    return ndi.binary_dilation(m, iterations=4)


def regrowth(work, lost):
    """Ground within 3 m of a lost conifer, in 5 m cells: share of the cell, median height, share with plants of 1 to 5 m."""
    z = np.clip(np.asarray(load(work, 'chm')), -2, 50); s = ndi.gaussian_filter(z, 1.5)
    near = np.ones(z.shape, bool); near[np.clip(lost[:, 0], 0, SIZE - 1).astype(int), np.clip(lost[:, 1], 0, SIZE - 1).astype(int)] = False
    near = ndi.distance_transform_edt(near) * PX < 3; n = SIZE // 25
    cells = lambda a: a.reshape(n, 25, n, 25).mean((1, 3))
    share, young, low = cells(near), cells(near & (s > 1) & (s <= 5)), cells(near & (s <= 1)); mean = cells(np.where(near, np.clip(s, 0, 5), 0)) / np.maximum(share, 1e-6)
    r, c = np.nonzero(share > 0.2)
    return r * 25 + 12, c * 25 + 12, share[r, c], mean[r, c], young[r, c] / share[r, c], [float(v.sum() * 25 / 1e4) for v in (share, young, low)]


def main(work, out):
    t = np.load(f'{work}/trees2024.npy'); k = np.load(f'{work}/tracks.npz'); T = k['T']; r, c = t[:, 0], t[:, 1]
    house = pick(buildings(work), r, c, 2); chm = load(work, 'chm'); dtm = np.asarray(load(work, 'dtm')[::5, ::5])
    gy, gx = np.gradient(ndi.gaussian_filter(dtm, 2), 1.0); slope = np.degrees(np.arctan(np.hypot(gx, gy))); sl = pick(slope, r, c, 5)
    look = pick(np.load(f'{work}/conifer2024.npy'), r, c, 2); c26 = ndi.uniform_filter(np.load(f'{work}/canopy2026.npy'), 5); can = pick(c26, r, c, 2)
    rock = (t[:, 4] < 0.3) & (sl > 40)
    water = t[:, 4] < 0.0
    use = ~(house | rock | water) & (t[:, 3] > 1.0)
    print('2024 tops', len(t), 'removed: building', int(house.sum()), 'rock', int((rock & ~house).sum()), 'other', int((~use & ~house & ~rock).sum()))
    conifer = t[:, 8] > 0.5; dead = t[:, 4] < DEAD; open26 = conifer & (can < 0.2)
    kind = np.where(conifer, 'conifer', np.where(dead, 'unknown', 'broadleaf'))       # grey and never evergreen: often a roof or wall
    status = np.where(dead, np.where(conifer, 'dead standing', 'unclear'), np.where(open26, 'unclear', 'standing'))
    conf = np.where(status == 'unclear', 0.2, np.where(conifer, 0.4, 0.65)) - 0.1 * (t[:, 5] > 0.3) - 0.15 * (sl > 40) - 0.1 * (conifer & (look < 0.5) & ~dead)
    rows = [(*to_en(r[i], c[i]), t[i, 2], t[i, 3], kind[i], status[i], '', max(conf[i], 0.1)) for i in np.flatnonzero(use)]
    span = {2014: ('2014-2016', 0.6), 2016: ('2016-2018', 0.55), 2018: ('2018-2024', 0.8)}
    for i in np.flatnonzero(k['status'] != 'standing'):
        g = k['status'][i] == 'gone'; e, n = to_en(T[i, 3], T[i, 4]); years, q = span[int(k['last'][i])]
        rows.append((e, n, T[i, 5], np.nan, 'conifer', 'gone' if g else 'unclear', years if g else '', (q if T[i, 6] > 0.35 else q - 0.2) if g else 0.2))
    a, b, share, h, young, area = regrowth(work, T[k['status'] == 'gone'][:, 3:5])
    with gzip.open(f'{out}/regrowth.csv.gz', 'wt', newline='') as f:
        w = csv.writer(f); w.writerow(['E', 'N', 'cleared_share', 'mean_height_m', 'share_1_to_5m'])
        for i in range(len(a)):
            e, n = to_en(a[i], b[i]); w.writerow([f'{e:.1f}', f'{n:.1f}', f'{share[i]:.2f}', f'{h[i]:.1f}', f'{young[i]:.2f}'])
    with gzip.open(f'{out}/trees.csv.gz', 'wt', newline='') as f:
        w = csv.writer(f); w.writerow(['E', 'N', 'height_m', 'crown_width_m', 'kind', 'status', 'vanished_between', 'confidence'])
        for e, n, h, d, *x, q in rows:
            w.writerow([f'{e:.1f}', f'{n:.1f}', f'{h:.1f}', '' if np.isnan(d) else f'{d:.1f}', *x, f'{q:.1f}'])
    count = {}
    for q in rows:
        count['|'.join(q[4:7])] = count.get('|'.join(q[4:7]), 0) + 1
    json.dump(dict(rows=len(rows), kind_status_interval=count, cleared_ha=round(area[0], 1), of_this_1_to_5m_high_ha=round(area[1], 1), below_1m_ha=round(area[2], 1)), open(f'{out}/summary.json', 'w'), indent=1)
    print(count, area)


if __name__ == '__main__':
    main(*sys.argv[1:3])
