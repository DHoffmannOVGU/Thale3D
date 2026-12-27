"""The pumped-storage plant Wendefurth: when such plants pump and deliver, what that earns, and what the store could do for Thale.

python storage.py energy/data/storage.json ehw/site/energy/storage.js

Hours: Bundesnetzagentur, SMARD.de (CC BY 4.0). "Pumpspeicher" and "Verbrauch: Pumpspeicher" in the 50Hertz grid area and the day-ahead price.
No hours are published for Wendefurth alone (80 of roughly 2,900 MW there), so the group stands in for it.
In 2015, 2017 and 2020 pumping and delivery do not fit together (delivery must be about 76 % of pumping), so these years are left out.
Needs numpy and pandas. The downloads are kept in ENERGY_DATA/smard.
"""
import base64
import json
import os
import re
import sys
import urllib.request
import zlib
from concurrent.futures import ThreadPoolExecutor

import numpy as np
import pandas as pd

URL = "https://www.smard.de/app/chart_data/"
SERIES = {"gen": (4070, "50Hertz"), "pump": (4387, "50Hertz"), "price": (4169, "DE-LU")}
DATA = os.path.expanduser(os.environ.get("ENERGY_DATA", "~/energy-data")) + "/smard/"
HERE = os.path.dirname(os.path.abspath(__file__))
# Vattenfall; Heimerl, Kohler, Akpinar 2025 (table 1): 523 MWh, 80 MW turbines, 72 MW pumps; 76 % there and back
STORE, TURBINE, PUMP, BACK, MEAN_YEAR = 523.0, 80.0, 72.0, 0.76, 91.0
SUMMER, WINTER = [5, 6, 7, 8], [11, 12, 1, 2]
NIGHT, MIDDAY = [22, 23, 0, 1, 2, 3, 4, 5], range(9, 17)


def get(url):
    for k in range(5):
        try:
            return json.load(urllib.request.urlopen(url, timeout=30))
        except OSError:
            if k == 4:
                raise


def series(name):
    path = DATA + name + ".json"
    if not os.path.exists(path):
        os.makedirs(DATA, exist_ok=True)
        no, region = SERIES[name]
        weeks = get(f"{URL}{no}/{region}/index_hour.json")["timestamps"]
        with ThreadPoolExecutor(12) as pool:
            parts = pool.map(lambda t: get(f"{URL}{no}/{region}/{no}_{region}_hour_{t}.json")["series"], weeks)
            rows = sorted({t: v for part in parts for t, v in part if v is not None}.items())
        with open(path, "w") as f:
            json.dump(rows, f)
    with open(path) as f:
        s = pd.Series(dict(json.load(f)), dtype=float)
    s.index = pd.to_datetime(s.index.astype("int64"), unit="ms", utc=True).tz_convert("Europe/Berlin")
    return s


def thale(roof_gwh, store):
    """Share of Thale's need covered hour by hour, weather of 2015, with the numbers of the simulation on the page."""
    text = open(os.path.join(HERE, "../../ehw/site/energy/year.js")).read()
    a = np.frombuffer(zlib.decompress(base64.b64decode(re.search(r"default '([^']+)'", text)[1])), "<u2").astype(float)
    n = 8760
    need = a[:n] * 0.01
    supply = a[n : 2 * n] * 1e-4 * roof_gwh + a[2 * n : 3 * n] * 1e-4 * 25.6  # roofs, solar parks of 2025
    level, own = 0.0, np.zeros(n)
    for _ in range(2):  # twice, so that the store starts as full as it ends
        for t in range(n):
            d = supply[t] - need[t]
            if d > 0:
                level += min(d, PUMP, (store - level) / BACK) * BACK
                own[t] = need[t]
            else:
                out = min(-d, TURBINE, level)
                level -= out
                own[t] = supply[t] + out
    i = pd.date_range("2015-01-01", periods=n, freq="h", tz="UTC").tz_convert("Europe/Berlin")
    night, summer, winter = (i.hour >= 19) | (i.hour < 7), i.month.isin(SUMMER), i.month.isin(WINTER)
    share = lambda m: round(100 * own[m].sum() / need[m].sum())
    return {"year": share(i.month > 0), "summer_night": share(summer & night), "winter": share(winter), "winter_night": share(winter & night)}, need[night].sum() / 365


def main():
    d = pd.DataFrame({k: series(k) for k in SERIES})
    hours, shift, money = {}, {}, {}
    for y in sorted(set(d.index.year)):
        q = d[d.index.year == y]
        fit = q.gen.sum() / q["pump"].sum()
        if not 0.72 < fit < 0.8:
            print(y, "left out, delivery / pumping", round(fit, 2))
            continue
        shift[y] = {}
        for name, months in (("summer", SUMMER), ("winter", WINTER)):
            s = q[q.index.month.isin(months)]
            by = s.groupby(s.index.hour)[["gen", "pump"]].mean()
            shift[y][name] = {"night": round(100 * by["pump"][NIGHT].sum() / by["pump"].sum()), "midday": round(100 * by["pump"][list(MIDDAY)].sum() / by["pump"].sum())}
            if y in (2016, 2025):
                hours.setdefault(str(y), {})[name] = [[round(v) for v in by["gen"]], [round(v) for v in by["pump"]]]
        p = q.dropna()
        if len(p) > 8000:
            sold, bought = (p.gen * p.price).sum(), (p["pump"] * p.price).sum()
            left = (sold - bought) / p.gen.sum()
            money[y] = {"sell": round(sold / p.gen.sum()), "buy": round(bought / p["pump"].sum()), "left_per_mwh": round(left, 1), "wendefurth_million": round(left * MEAN_YEAR / 1000, 1)}
    need = thale(0, 0)[1]
    out = {"source": "Bundesnetzagentur, SMARD.de, CC BY 4.0", "store_mwh": STORE, "night_need_mwh": round(need), "nights": round(STORE / need, 1),
           "hours_mw": hours, "pumping_percent": shift, "money": money,
           "thale_percent": {k: {"without": thale(r, 0)[0], "with": thale(r, STORE)[0]} for k, r in (("today", 12.8), ("roofs", 92.2))}}
    with open(sys.argv[1], "w") as f:
        json.dump(out, f, indent=1)
    page = {"store": STORE, "nights": out["nights"], "hours": hours, "shift": {y: shift[y] for y in (2016, 2025)}, "money": {y: money[y] for y in (2019, 2024, 2025, 2026) if y in money}, "thale": out["thale_percent"]}
    with open(sys.argv[2], "w") as f:
        f.write("// Written by energy/tools/storage.py. Bundesnetzagentur, SMARD.de (CC BY 4.0), changed. hours: mean MW delivered and pumped by hour of the day,\n"
                "// all pumped-storage plants in the 50Hertz grid area; shift: percent of the pumping; thale: percent of the need covered\n"
                "export default " + json.dumps(page) + ";\n")
    print(json.dumps({k: out[k] for k in ("pumping_percent", "money", "thale_percent", "nights")}))


main()
