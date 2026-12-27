"""Step 7: how much well-suited roof is still free, by street and by district.

python left.py    energy/data/left.json (sums by district) and ehw/site/energy/left.js (streets and districts, for the page)

Needs roofs.pkl, addresses.pkl, sol_*.pkl, panels/checked.json and panels/checked_rest.json (both private: single houses)
and localities.geojson: outlines of the districts from OpenStreetMap, via Overture Maps.
Nothing about a single house is written. A street gets a figure only if it cannot point to one home, see SAFE below.
"""
import json
import math
import os
from collections import defaultdict

import numpy as np

from no_roofs import keep
from page import DATA, HERE, LOST, houses, load, write

KWP_M2 = 0.44 / (1.134 * 1.762)  # the module of roofs.py
SLOPE = math.cos(math.radians(30))  # assumed slope of roofs with panels: turns area seen from above into module area
LEAST = 750  # kWh per kWp and year, as on the page
NEAR = 60  # m; barns and sheds count for the street of the nearest address
HOUSES, WITH, WITHOUT, LARGEST = 15, 3, 3, 0.6  # SAFE: addresses, buildings with and without panels, largest system's part of all panels
CENTRE = "326405734"


def main():
    from pyproj import Transformer
    from shapely.geometry import Point, shape
    import shapely

    checked = {b["building"]: b for b in json.load(open(DATA + "panels/checked_rest.json"))}
    checked.update({b["building"]: b for b in json.load(open(DATA + "panels/checked.json"))})
    tiles = {f[6:-4] for f in os.listdir(DATA + "panels") if f.startswith("align_")} | {CENTRE}
    known, power, energy = load("addresses.pkl"), defaultdict(float), defaultdict(float)
    measured = {(x[0], x[1], x[4]): x for x in load("sol_dom.pkl")}
    face = defaultdict(lambda: [0.0, 0.0])
    for x in load("sol_lod2.pkl"):
        x = measured.get((x[0], x[1], x[4]), x)
        face[x[0], x[1]][0] += x[2]
        face[x[0], x[1]][1] += x[2] * x[5]
    real = keep()
    for (building, number), (kwp, kwh) in face.items():
        if real(building, number) and kwp and round(kwh / kwp) >= LEAST:
            power[building] += kwp * (1 - LOST)
            energy[building] += kwh * (1 - LOST)

    utm = Transformer.from_crs(4326, 25832, always_xy=True).transform
    places = [(f["properties"]["name"], shapely.transform(shape(f["geometry"]), utm, interleaved=False)) for f in json.load(open(DATA + "localities.geojson"))["features"]]
    rows = []
    for number, roof, _, middle, _, _, x, z, _ in houses():
        e, n = middle[0], middle[1]
        point = Point(e, n)
        rows.append({"number": number, "x": x, "z": z, "street": known.get(roof["id"], (None,))[0], "home": roof["id"] in known,
                     "place": next((name for name, area in places if area.contains(point)), "Thale"),
                     "seen": f"32{int(e // 2000) * 2}{int(n // 2000) * 2}" in tiles})
    at = [r for r in rows if r["home"]]
    where = np.array([(r["x"], r["z"]) for r in at])
    for r in rows:
        if not r["home"]:
            d = np.hypot(*(where - (r["x"], r["z"])).T)
            if d.min() < NEAR:
                r["street"] = at[int(d.argmin())]["street"]
    streets, districts = defaultdict(list), defaultdict(list)
    for r in rows:
        b = checked.get(r["number"])
        area = b["area"][-1] if b else 0
        kwp, kwh = power[r["number"]], energy[r["number"]]
        used = min(kwp, area / SLOPE * KWP_M2)
        r.update(kwp=kwp, area=area, panels=bool(b and area > 0 and not b["edge"]), free=kwp - used, free_kwh=kwh * (1 - used / kwp) if kwp else 0)
        districts[r["place"]].append(r)
        if r["street"]:
            streets[r["street"]].append(r)

    def total(v):
        seen = [r for r in v if r["seen"]]
        area = sum(r["area"] for r in seen)
        return {"buildings": len(v), "looked_at": len(seen), "addresses": sum(r["home"] for r in seen), "with_panels": sum(r["panels"] for r in seen),
                "panel_area_m2": round(area), "largest": max((r["area"] for r in seen), default=0) / area if area else 1,
                "suited_kwp": sum(r["kwp"] for r in seen), "free_kwp": sum(r["free"] for r in seen), "free_kwh": sum(r["free_kwh"] for r in seen)}

    def main_place(v):
        names = [r["place"] for r in v if r["home"]]
        return max(set(names), key=names.count)

    page, hidden = {}, 0
    order = sorted(districts)
    for name in sorted(streets):
        v = streets[name]
        t, place = total(v), order.index(main_place(v))
        homes = [r for r in v if r["home"] and r["seen"]]
        safe = (t["addresses"] >= HOUSES and t["with_panels"] >= WITH and sum(not r["panels"] for r in homes) >= WITHOUT
                and t["largest"] <= LARGEST and t["looked_at"] >= 0.95 * t["buildings"] and t["suited_kwp"] > 0)
        hidden += not safe
        page[name] = [place, *([round(t["free_kwp"], -1), min(95, 5 * round(20 * t["free_kwp"] / t["suited_kwp"])), round(t["free_kwh"] / 1000, -1)] if safe else [])]
        page[name] = [int(q) for q in page[name]]
    data, areas = [], []
    for name in order:
        t = total(districts[name])
        ok = t["looked_at"] >= 0.8 * t["buildings"] and t["with_panels"] >= 10 and t["largest"] <= LARGEST
        areas.append([name, int(round(t["free_kwp"], -2)), round(100 * t["free_kwp"] / t["suited_kwp"]), int(round(t["free_kwh"] / 1000, -2))] if ok else [name])
        data.append({"district": name, "buildings": t["buildings"], "looked_at": t["looked_at"],
                     **({"with_panels_2026": t["with_panels"], "panel_area_m2": int(round(t["panel_area_m2"], -2)), "suited_mwp": round(t["suited_kwp"] / 1000, 1),
                         "free_mwp": round(t["free_kwp"] / 1000, 1), "free_gwh": round(t["free_kwh"] / 1e6, 1)} if ok else {})})
        print(data[-1], round(t["largest"], 2))
    t = total(rows)
    whole = {"buildings": t["buildings"], "looked_at": t["looked_at"], "with_panels_2026": t["with_panels"], "panel_area_m2": int(round(t["panel_area_m2"], -2)),
             "suited_mwp": round(t["suited_kwp"] / 1000, 1), "free_mwp": round(t["free_kwp"] / 1000, 1), "free_gwh": round(t["free_kwh"] / 1e6, 1)}
    print(whole, len(page), "streets,", hidden, "without a figure of their own")
    with open(os.path.join(HERE, "..", "data", "left.json"), "w") as f:
        json.dump({"all": whole, "streets": len(page), "streets_with_own_figure": len(page) - hidden, "districts": data}, f, indent=1, ensure_ascii=False)
    dump = lambda x: json.dumps(x, ensure_ascii=False, separators=(",", ":"))
    write("left.js", "// Written by energy/tools/left.py: well-suited roof that is still free in 2026, sums only. free kWp, percent of the well-suited roof, MWh a year.\n"
          "// A street without figures has too few houses or panels for a sum that points to nobody: the page then shows its district (first number).\n"
          f"export const DISTRICTS = {dump(areas)};\nexport const STREETS = {dump(page)};\n")


if __name__ == "__main__":
    main()
