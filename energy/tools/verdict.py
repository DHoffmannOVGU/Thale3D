"""The verdict at the start of the energy section: what each step adds, one after the other.

Usage: ENERGY_DATA=<folder of balance.py> python3 verdict.py ../data/verdict.json ../../ehw/site/energy/verdict.js
Same weather, need and battery as battery.py. "Half of the roofs" is half of the well-suited roof yield, panels of today included.
"""
import json
import sys

import numpy as np

import balance
import battery

ROOFS = 92.2  # GWh a year from all well-suited roofs (data/roofs.json, less 17 % for chimneys, windows and dormers)
PARK_MWP, STORE = 40, 100
OTHER = 567.8 - 113.8  # GWh of all energy in 2022 without the pumped-storage plant (README, first tables)


def main(out, page):
    h = balance.weather()
    n, load, month = len(balance.YEARS), balance.need(h.index), h.index.month.values
    roof = sum(w * balance.solar(h, t, a) for w, t, a in ((0.5, 30, 180), (0.25, 25, 90), (0.25, 25, 270)))
    flat, turbine = balance.solar(h, 20, 180), balance.wind(h)[0]
    scale = lambda x, gwh: x / (x.sum() / n) * gwh * 1000
    parks, new, wind = scale(flat, battery.PARK), scale(flat, battery.YIELD / 1000 * PARK_MWP), scale(turbine, 43.2)
    now, half, full = scale(roof, battery.ROOF), scale(roof, ROOFS / 2), scale(roof, ROOFS)
    winter = np.isin(month, (11, 12, 1, 2))
    cases = {
        "today": (now + parks, 0),
        "half of the roofs": (half + parks, 0),
        "half of the roofs, park": (half + parks + new, 0),
        "half of the roofs, park, battery": (half + parks + new, STORE),
        "no new roofs, park, battery": (now + parks + new, STORE),
        "no new roofs, battery": (now + parks, STORE),
        "half of the roofs, battery": (half + parks, STORE),
        "all roofs": (full + parks, 0),
        "all roofs, battery": (full + parks, STORE),
        "all roofs, park, battery": (full + parks + new, STORE),
        "half of the roofs, park, battery, six turbines": (half + parks + new + wind, STORE),
    }
    res = {"need_gwh": balance.NEED, "all_energy_gwh": round(OTHER, 1), "electricity_percent_of_all": round(100 * balance.NEED / OTHER, 1), "park_mwp": PARK_MWP, "battery_mwh": STORE, "covered_percent": {}}
    for k, (gen, mwh) in cases.items():
        got = battery.serve(load, gen, mwh)[0]
        part = lambda m: round(100 * got[m].sum() / load[m].sum(), 1)
        res["covered_percent"][k] = {"year": part(month > 0), "march_to_october": part(~winter), "april_to_september": part((month > 3) & (month < 10)), "november_to_february": part(winter)}
        print(k, res["covered_percent"][k])
    with open(out, "w") as f:
        json.dump(res, f, indent=1)
    steps = [[round(v) for v in (c["year"], c["march_to_october"], c["november_to_february"])] for c in list(res["covered_percent"].values())[:4]]
    with open(page, "w") as f:
        f.write("// Written by energy/tools/verdict.py. Percent of the electricity covered at the moment it is needed: year, March to October,\n"
                "// November to February; today, then step by step half of the well-suited roofs, the park, the battery\n"
                "export default " + json.dumps(steps) + ";\n")


main(*sys.argv[1:])
