"""Step 6: data for the focus point "Solar and wind" on the page.

python page.py roofs        ehw/site/energy/<column>_<row>.js: houses with their roofs and what each roof could yield
python page.py numbers      ehw/site/energy/numbers.js: need against supply for every setting of the panel, and the sums

The squares of 3.2 km are the same as in ehw/site/areas/. The page fetches them only near the camera.
Roof yields are estimates from the shape of the roof. Which house already has panels is not written, nor any owner.
"""
import base64
import json
import math
import os
import pickle
import sys
import zlib
from collections import defaultdict

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.join(HERE, "..", "..", "ehw", "site", "energy")
DATA = os.path.expanduser(os.environ.get("ENERGY_DATA", "~/energy-data")) + "/"
CREDIT = "// Written by energy/tools/page.py. Buildings: © GeoBasis-DE / LVermGeo ST (LoD2), changed, dl-de/by-2-0.\n"
SQUARE = 3200
LOST = 0.17  # share of the modules blocked by chimneys, windows and dormers, see sample.py: 12 % surely, 17 % with the unclear ones

# the frame of the page, as in terrain.js
LON, LAT = 11.028333, 51.745556
KX, KY = 111320 * math.cos(math.radians(LAT)), 111240
C, S = math.cos(math.pi / 6), math.sin(math.pi / 6)


def load(name):
    with open(DATA + name, "rb") as f:
        return pickle.load(f)


def write(name, text):
    os.makedirs(SITE, exist_ok=True)
    with open(os.path.join(SITE, name), "w") as f:
        f.write(text)


def simple(p):
    """Drops points on straight edges, so that shared edges stay shared but files get small."""
    a, b = p - np.roll(p, 1, 0), np.roll(p, -1, 0) - p
    keep = np.linalg.norm(np.cross(a, b), axis=1) > 0.05 * np.linalg.norm(a, axis=1) * np.linalg.norm(b, axis=1)
    return p[keep] if keep.sum() >= 3 else p


def roofs():
    from pyproj import Transformer
    from roofs import ground

    lonlat = Transformer.from_crs(25832, 4326, always_xy=True)
    power, energy = defaultdict(float), defaultdict(float)
    measured = {(x[0], x[1], x[4]): x for x in load("sol_dom.pkl")}
    for x in load("sol_lod2.pkl"):
        x = measured.get((x[0], x[1], x[4]), x)
        power[x[0], x[1]] += x[2]
        energy[x[0], x[1]] += x[2] * x[5]
    squares, houses = defaultdict(list), 0
    for number, roof in enumerate(load("roofs.pkl")):
        faces = [(k, simple(f[3][0][:-1])) for k, f in enumerate(roof["faces"])]
        if not faces or not roof["key"].startswith("15085330") or sum(f[0] for f in roof["faces"]) < 15:
            continue
        middle = np.concatenate([p for _, p in faces]).mean(0)
        base = float(ground(np.array([middle[0]]), np.array([middle[1]]))[0])

        def frame(p):
            lon, lat = lonlat.transform(p[..., 0], p[..., 1])
            e, n = (np.asarray(lon) - LON) * KX, (np.asarray(lat) - LAT) * KY
            return e * C + n * S, e * S - n * C

        x, z = (float(v) for v in frame(middle))
        column, row = math.floor(x / SQUARE), math.floor(z / SQUARE)
        x, z = (round((v - o * SQUARE) * 10) / 10 + o * SQUARE for v, o in ((x, column), (z, row)))
        out = [round((x - column * SQUARE) * 10), round((z - row * SQUARE) * 10), len(faces)]
        for k, p in faces:
            kwp = power[number, k]
            out += [len(p), round(kwp * 10), round(energy[number, k] / kwp) if kwp else 0]
            fx, fz = frame(p)
            for a, b, h in zip(fx, fz, p[:, 2]):
                out += [round((a - x) * 10), round((b - z) * 10), round((h - base) * 10)]
        squares[column, row].append(out)
        houses += 1
    for (column, row), rows in squares.items():
        flat = np.array([v for r in rows for v in r])
        assert abs(flat).max() < 32768
        text = base64.b64encode(zlib.compress(flat.astype("<i2").tobytes(), 9)).decode()
        write(f"{column}_{row}.js", CREDIT + f"export default '{text}';\n")
    write("squares.js", "// Written by page.py: the squares that have houses\nexport default " + json.dumps([f"{c}_{r}" for c, r in sorted(squares)]) + ";\n")
    print(houses, "houses in", len(squares), "squares")


def numbers():
    import pandas as pd
    from balance import NEED, YEARS, need, run, solar, wind

    h = pd.read_pickle(DATA + "met.pkl")
    h = h[(h.index.year >= YEARS[0]) & (h.index.year <= YEARS[-1])]
    n, month, load_ = len(YEARS), h.index.month.values, need(h.index)
    one = lambda x: x / (x.sum() / n) * 1000  # 1 GWh a year, in MWh for each hour
    roof = one(sum(w * solar(h, t, a) for w, t, a in ((0.5, 30, 180), (0.25, 25, 90), (0.25, 25, 270))))
    park, turbine = one(solar(h, 20, 180)), one(wind(h)[0])
    months = lambda x: [round(float(x[month == m].sum()) / n / 1000, 3) for m in range(1, 13)]
    res = json.load(open(os.path.join(HERE, "..", "data", "roofs.json")))
    potential = res["by_least_yield_kwh_per_kwp"]["750"]["gwh"] * (1 - LOST)
    # GWh a year for each choice of the panel; 2025: from the register, wind and open land: from the town's heat plan
    with open(os.path.join(HERE, "..", "data", "panels.json")) as f:
        panels = json.load(f)
    choice = {"roof": [14.6 * 0.88] + [round(potential * s, 1) for s in (0.25, 0.5, 0.75, 1)],
              "park": [27.0 * 0.95, 148.5], "wind": [0, 21.6, 43.2], "battery": [0, 100, 500]}
    choice = {k: [round(x, 1) for x in v] for k, v in choice.items()}
    from multiprocessing import Pool
    jobs = [(load_, roof * a + park * b + turbine * c, d) for a in choice["roof"] for b in choice["park"]
            for c in choice["wind"] for d in choice["battery"]]
    with Pool() as pool:
        share = pool.starmap(run, jobs)
    out = {"need": NEED, "keep": round(1 - LOST, 2), "needMonth": months(load_), "choice": choice,
           "month": {"roof": months(roof), "park": months(park), "wind": months(turbine)},
           "share": [round(100 * s) for s in share],
           "panels": [[y["year"], y["buildings"], y["area_m2"]] for y in panels["years"]]}
    write("numbers.js", "// Written by energy/tools/page.py from energy/data/. GWh a year; share: percent of the need covered at the moment it arises,\n"
          "// for roof x park x wind x battery in the order of choice\nexport default " + json.dumps(out) + ";\n")
    print(json.dumps(out))


if __name__ == "__main__":
    {"roofs": roofs, "numbers": numbers}[sys.argv[1]]()
