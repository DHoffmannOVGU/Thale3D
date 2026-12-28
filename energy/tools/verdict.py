"""The verdict at the start of the energy section: what each step adds, one after the other.

Usage: ENERGY_DATA=<folder of balance.py> python3 verdict.py ../data/verdict.json ../../ehw/site/energy/verdict.js
Also what helps from November to February ("winter"), starting from the three steps together.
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

WIND = 21.6  # GWh a year: a share in wind farms nearby, half of the six turbines of the heat plan (12 MW at 1,800 full hours)
# Heating with heat pumps, as an example for a quarter of today's heat
HEAT, ROOMS, SAVED, PART = 281.2, 0.77, 0.255, 0.25  # GWh a year, share for rooms, saving by 2045 (heat plan 2025, p. 35 and 41); a quarter is our example
AIR, GROUND = 3.4, 4.3  # heat for each unit of electricity, means of 61 and 16 systems in older houses (Fraunhofer ISE 2025)


def pumps(h, gwh, factor):
    """MWh of electricity in each hour for so much heat a year: rooms by the cold below 15 degrees, the rest evenly."""
    n = len(balance.YEARS)
    cold = (15 - h.t.interpolate().bfill()).clip(lower=0).values
    return (cold / cold.sum() * ROOMS + (1 - ROOMS) / len(h)) * n * gwh * 1000 / factor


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
    three, steep = half + parks + new, balance.solar(h, 65, 180)
    more = scale(flat, battery.YIELD / 1000 * 3 * PARK_MWP)
    steep = steep / flat.sum() * (battery.YIELD * PARK_MWP * n)  # the same panels, only steeper
    near, both = scale(turbine, WIND), scale(turbine, 2 * WIND)
    air, ground = pumps(h, HEAT * PART, AIR), pumps(h, HEAT * PART * (1 - SAVED), GROUND)
    winters = {
        "three steps": (load, three, STORE), "four times the battery": (load, three, 4 * STORE), "park with steep panels": (load, half + parks + steep, STORE),
        "three times the park, four times the battery": (load, half + parks + more, 4 * STORE),
        "wind nearby": (load, three + near, STORE), "twice the wind nearby": (load, three + both, STORE), "wind nearby, no park, no battery": (load, half + parks + near, 0),
        "wind nearby, heat pumps with outside air": (load + air, three + near, STORE), "wind nearby, better insulation, heat pumps with ground heat": (load + ground, three + near, STORE),
    }
    res["wind_nearby_gwh"], res["wind_winter_percent_of_yield"] = WIND, round(100 * turbine[winter].sum() / turbine.sum())
    res["winter"] = {}
    for k, (use, gen, mwh) in winters.items():
        got = battery.serve(use, gen, mwh)[0]
        years = [100 * got[winter & (h.index.year == y)].sum() / use[winter & (h.index.year == y)].sum() for y in balance.YEARS]
        res["winter"][k] = {"covered_percent": round(100 * got[winter].sum() / use[winter].sum(), 1), "single_years": [round(min(years)), round(max(years))], "whole_year_percent": round(100 * got.sum() / use.sum(), 1),
                            "need_winter_gwh": round(use[winter].sum() / n / 1000, 1), "bought_winter_gwh": round((use - got)[winter].sum() / n / 1000, 1), "extra_need_year_gwh": round((use - load).sum() / n / 1000, 1)}
        print(k, res["winter"][k])
    with open(out, "w") as f:
        json.dump(res, f, indent=1)
    steps = [[round(v) for v in (c["year"], c["march_to_october"], c["november_to_february"])] for c in list(res["covered_percent"].values())[:4]]
    with open(page, "w") as f:
        f.write("// Written by energy/tools/verdict.py. Percent of the electricity covered at the moment it is needed: year, March to October,\n"
                "// November to February; today, then step by step half of the well-suited roofs, the park, the battery\n"
                "export default " + json.dumps(steps) + ";\n"
                "// November to February: the three steps, four times the battery, wind nearby, twice the wind\n"
                "export const WINTER = " + json.dumps([round(res["winter"][k]["covered_percent"]) for k in ("three steps", "four times the battery", "wind nearby", "twice the wind nearby")]) + ";\n")


main(*sys.argv[1:])
