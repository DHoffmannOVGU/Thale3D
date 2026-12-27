"""Step 4: sums over all roofs for energy/data/roofs.json. No single building is written.

python summary.py <output.json>
"""
import json
import os
import pickle
import sys

import numpy as np

from no_roofs import keep

DATA = os.path.expanduser(os.environ.get("ENERGY_DATA", "~/energy-data")) + "/"


def load(name):
    with open(DATA + name, "rb") as f:
        return pickle.load(f)


# building, face, kWp, slope, direction, yield, yield without shade, yield by month, face area, visible sky
measured = {(x[0], x[1], x[4]): x for x in load("sol_dom.pkl")}
roof = keep()  # no bridges, dams or buildings that are gone
faces = [x for x in load("sol_lod2.pkl") if roof(x[0], x[1])]
centre = [(measured[k], x) for x in faces if (k := (x[0], x[1], x[4])) in measured]
trees = sum(a[2] * a[5] for a, _ in centre) / sum(b[2] * b[5] for _, b in centre)
faces = [measured.get((x[0], x[1], x[4]), x) for x in faces]
kwp = np.array([x[2] for x in faces])
y = np.array([x[5] for x in faces])
out = {
    "what": "Roof solar potential of Thale from LoD2 roof shapes, average year 2010 to 2021",
    "not_included": "chimneys, windows, load limits, monuments; about 3 % of the buildings lie outside the 21 tiles",
    "tree_shade_factor_measured_in_centre": round(trees, 3),
    "by_least_yield_kwh_per_kwp": {
        str(c): {"mwp": round(kwp[y >= c].sum() / 1e3, 1), "gwh": round((kwp * y)[y >= c].sum() / 1e6, 1)}
        for c in (0, 650, 700, 750, 800, 850)
    },
    "gwh_by_month_from_750": [round(float(v), 1) for v in sum(x[2] * x[7] for x in faces if x[5] >= 750) / 1e6],
}
with open(sys.argv[1], "w") as f:
    json.dump(out, f, indent=1)
print(json.dumps(out, indent=1))
