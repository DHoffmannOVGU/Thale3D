"""Step 8: what is green again on the cleared ground, and which kind of wood still stands.

    python3 growth.py <work folder> <results folder>

Green = NDVI above 0.48 in August 2024, averaged over 1.2 m. The limit was set on 48 random points looked at by eye and then
checked on 48 new ones (check below). Height is the surface model minus the ground, smoothed, so tall grass and bramble count.
"""
import csv, gzip, json, sys
import numpy as np
from scipy import ndimage as ndi
from common import SIZE, load, to_en, to_rc

LIMIT, N = 0.48, SIZE // 2                                                       # 0.4 m grid
half = lambda a: a.reshape(N, 2, N, 2, -1).mean((1, 3), dtype='f4').squeeze()
ha = lambda m: round(float(m.sum()) * 0.16 / 1e4, 1)


def main(work, out):
    with gzip.open(f'{out}/trees.csv.gz', 'rt') as f:
        lost = np.array([(float(t['E']), float(t['N'])) for t in csv.DictReader(f) if t['status'] == 'gone'])
    r, c = to_rc(lost[:, 0], lost[:, 1]); far = np.ones((N, N), bool)
    far[np.clip(r / 2, 0, N - 1).astype(int), np.clip(c / 2, 0, N - 1).astype(int)] = False
    cleared = ndi.distance_transform_edt(far) * 0.4 < 3                          # as in result.py: within 3 m of a lost conifer
    a = half(np.asarray(load(work, 'img2024'))); red, infra = (ndi.uniform_filter(a[..., k], 3) for k in (0, 3))
    ndvi = (infra - red) / (infra + red + 1); green = ndvi > LIMIT
    z = ndi.gaussian_filter(half(np.clip(np.asarray(load(work, 'chm')), -2, 50)), 0.75)
    # what still stands: over 5 m high and green in summer; leafless in the spring images = broadleaf or larch
    wood = (z > 5) & ~cleared & (ndi.uniform_filter(ndvi, 11) > 0.35)
    spring = ndi.uniform_filter(np.asarray(load(work, 'evergreen_true')).mean(0, dtype='f4'), 5) < 0.5
    summer = ndi.uniform_filter(half(np.asarray(load(work, 'conifer2024')).repeat(2, 0).repeat(2, 1)), 5) < 0.5
    result = dict(cleared_ha=ha(cleared), green_share=round(float(green[cleared].mean()), 2),
                  green_share_if_limit_is=dict((str(v), round(float((ndvi[cleared] > v).mean()), 2)) for v in (0.45, 0.5)),
                  ha_by_height_m={k: ha(cleared & (z >= lo) & (z < hi)) for k, lo, hi in (('below 1', -9, 1), ('1 to 2', 1, 2), ('2 to 5', 2, 5), ('above 5', 5, 99))},
                  check_48_new_points=dict(eye_green=21, of_these_called_green=19, eye_dry_or_dead=11, of_these_called_not_green=7, eye_unsure_or_shade=16),
                  standing_wood_ha=ha(wood), of_this_leafless_in_spring=round(float(spring[wood].mean()), 2), of_this_broadleaf_look_in_summer=round(float(summer[wood].mean()), 2))
    json.dump(result, open(f'{out}/growth.json', 'w'), indent=1); print(json.dumps(result, indent=1))
    # the same 5 m cells as regrowth.csv.gz
    M = 25; n = SIZE // M; big = lambda m: m.repeat(2, 0).repeat(2, 1).reshape(n, M, n, M).mean((1, 3)); share = np.maximum(big(cleared), 1e-6)
    g, tall = big(cleared & green) / share, big(cleared & (z >= 2) & (z <= 5)) / share
    with gzip.open(f'{out}/regrowth.csv.gz', 'rt') as f:
        cells = [(float(q['E']), float(q['N'])) for q in csv.DictReader(f)]
    with gzip.open(f'{out}/growth.csv.gz', 'wt', newline='') as f:
        w = csv.writer(f); w.writerow(['E', 'N', 'share_green', 'share_2_to_5m'])
        for e, m in cells:
            i, j = (int(v // M) for v in to_rc(e, m)); w.writerow([f'{e:.1f}', f'{m:.1f}', f'{min(g[i, j], 1):.2f}', f'{min(tall[i, j], 1):.2f}'])


if __name__ == '__main__':
    main(*sys.argv[1:3])
