"""Reliability: compare the tree list with the crowns marked by eye on random plots (results/marks.json).

    python3 score.py <work folder> <results folder>

One mark can match one detection. A match means: the detected top lies inside the marked crown (1.5 to 5 m from its middle).
False = detections inside the plot without a mark. Position tolerance is generous, so found includes some lucky hits:
"chance" repeats the count with the detections shifted by 6 m in four directions.
"""
import json, sys
import numpy as np
from scipy.optimize import linear_sum_assignment


def match(marks, det):
    if not len(marks) or not len(det):
        return 0, np.zeros(0, int)
    d = np.hypot(marks[:, None, 0] - det[None, :, 0], marks[:, None, 1] - det[None, :, 1])
    cost = np.where(d <= np.clip(marks[:, 2], 1.5, 5)[:, None], d, 99); i, j = linear_sum_assignment(cost); ok = cost[i, j] < 99
    return int(ok.sum()), j[ok]


def score(plots, marks, tops):
    found = total = false = inside = 0; chance = 0; per = {}
    for pid, m in marks.items():
        p = plots[pid]; m = np.array(m, float); d = np.column_stack([tops[:, 1] - p['col'], tops[:, 0] - p['row']]) * 0.2
        near = lambda q: q[(q[:, 0] > -3) & (q[:, 0] < 28) & (q[:, 1] > -3) & (q[:, 1] < 28)]
        e = near(d); f, j = match(m, e); rest = e[np.setdiff1d(np.arange(len(e)), j)]; box = lambda q: int(((q >= 0) & (q <= 25)).all(1).sum())
        for s in ((6, 0), (-6, 0), (0, 6), (0, -6)):
            chance += match(m, near(d + np.array(s)))[0] / 4
        per[pid] = [f, len(m) - f, box(rest)]; found += f; total += len(m); false += box(rest); inside += box(e)
    return dict(plots=len(marks), marked=total, found=found, missed=total - found, false=false, detected_in_plots=inside, found_by_chance=round(chance), per_plot_found_missed_false=per)


def main(work, out):
    plots = {p['id']: p for p in json.load(open(f'{out}/plots.json'))}; M = json.load(open(f'{out}/marks.json'))
    old = np.load(f'{work}/conifers2018.npy')[:, :2]; k = np.load(f'{work}/tracks.npz'); T = k['T']; T18 = T[k['last'] == 2018]
    new = np.load(f'{work}/trees2024.npy')[:, :2]
    S = M['standing_2026']; g = lambda d, a: {k: v for k, v in d.items() if k[0] == a}
    low = set(M['low_confidence'])
    res = dict(rule=__doc__.split('\n\n')[-1].replace('\n', ' ').strip(), groups=dict(
        conifers_2018_crowns=score(plots, M['conifers_2018_as_seen'], old), conifers_2018_in_final_list=score(plots, M['conifers_2018_as_seen'], T18[:, 1:3]),
        conifers_still_standing_2018_crowns=score(plots, M['conifers_2018_lean_corrected'], T18[:, 3:5]), conifers_still_standing_2024_list=score(plots, M['conifers_2018_lean_corrected'], new),
        broadleaf_2024=score(plots, g(S, 'B'), new), gorge_2024=score(plots, g(S, 'S'), new), gorge_2024_without_doubtful_plots=score(plots, {k: v for k, v in g(S, 'S').items() if k not in low}, new)), not_judgeable_by_eye_2026=M['not_judgeable_2026'])
    old_file = f'{out}/reliability.json'
    try:
        res = {**json.load(open(old_file)), **res}
    except FileNotFoundError:
        pass
    json.dump(res, open(old_file, 'w'), indent=1)
    for n, s in res['groups'].items():
        print(n, {a: b for a, b in s.items() if a[:3] != 'per'}); print('   ', s['per_plot_found_missed_false'])


if __name__ == '__main__':
    main(*sys.argv[1:3])
