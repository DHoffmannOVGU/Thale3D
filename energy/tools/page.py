"""Step 6: data for the focus point "Solar and wind" on the page.

python page.py roofs        ehw/site/energy/<column>_<row>.js: houses with their roofs and what each roof could yield
python page.py addresses    ehw/site/energy/addresses.js: street and house number for the search, needs lod2.py addresses
python page.py numbers      ehw/site/energy/numbers.js: need against supply for every setting of the panel, and the sums

The squares of 3.2 km are the same as in ehw/site/areas/. The page fetches them only near the camera.
Roof yields are estimates from the shape of the roof. Which house already has panels is not written, nor any owner; sums by street and district come from left.py.
python page.py land         ehw/site/energy/land.js: open land that is not ruled out for solar parks and wind, sums only
python page.py wind         ehw/site/energy/wind-steps.js: land left after each rule, and the places for wind turbines
python page.py battery      ehw/site/energy/battery.js: a battery with a solar park of the town, coverage and money by size
python page.py sites        ehw/site/energy/sites.js: where that solar park could stand
python page.py hours        ehw/site/energy/year.js: one measured year, hour by hour, for the simulation
"""
import base64
import json
import math
import os
import pickle
import re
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


def houses():
    """Every house on the page: number in roofs.pkl, roof, faces, square, place in the square, position in the frame of the page."""
    from pyproj import Transformer

    from no_roofs import keep

    real = keep()  # no bridges, dams or buildings that are gone
    lonlat = Transformer.from_crs(25832, 4326, always_xy=True)

    def frame(p):
        lon, lat = lonlat.transform(p[..., 0], p[..., 1])
        e, n = (np.asarray(lon) - LON) * KX, (np.asarray(lat) - LAT) * KY
        return e * C + n * S, e * S - n * C

    count = defaultdict(int)
    for number, roof in enumerate(load("roofs.pkl")):
        faces = [(k, simple(f[3][0][:-1])) for k, f in enumerate(roof["faces"]) if real(number, k)]
        if not faces or not roof["key"].startswith("15085330") or sum(roof["faces"][k][0] for k, _ in faces) < 15:
            continue
        middle = np.concatenate([p for _, p in faces]).mean(0)
        x, z = (float(v) for v in frame(middle))
        square = math.floor(x / SQUARE), math.floor(z / SQUARE)
        yield number, roof, faces, middle, square, count[square], x, z, frame
        count[square] += 1


def roofs():
    from roofs import ground

    power, energy = defaultdict(float), defaultdict(float)
    measured = {(x[0], x[1], x[4]): x for x in load("sol_dom.pkl")}
    for x in load("sol_lod2.pkl"):
        x = measured.get((x[0], x[1], x[4]), x)
        power[x[0], x[1]] += x[2]
        energy[x[0], x[1]] += x[2] * x[5]
    squares, total = defaultdict(list), 0
    for number, roof, faces, middle, (column, row), _, x, z, frame in houses():
        base = float(ground(np.array([middle[0]]), np.array([middle[1]]))[0])
        x, z = (round((v - o * SQUARE) * 10) / 10 + o * SQUARE for v, o in ((x, column), (z, row)))
        out = [round((x - column * SQUARE) * 10), round((z - row * SQUARE) * 10), len(faces)]
        for k, p in faces:
            kwp = power[number, k]
            out += [len(p), round(kwp * 10), round(energy[number, k] / kwp) if kwp else 0]
            fx, fz = frame(p)
            for a, b, h in zip(fx, fz, p[:, 2]):
                out += [round((a - x) * 10), round((b - z) * 10), round((h - base) * 10)]
        squares[column, row].append(out)
        total += 1
    for (column, row), rows in squares.items():
        flat = np.array([v for r in rows for v in r])
        assert abs(flat).max() < 32768
        text = base64.b64encode(zlib.compress(flat.astype("<i2").tobytes(), 9)).decode()
        write(f"{column}_{row}.js", CREDIT + f"export default '{text}';\n")
    write("squares.js", "// Written by page.py: the squares that have houses\nexport default " + json.dumps([f"{c}_{r}" for c, r in sorted(squares)]) + ";\n")
    print(total, "houses in", len(squares), "squares")


def numbers():
    import pandas as pd
    from balance import NEED, YEARS, need, run, solar, weather, wind

    h = weather()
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


def land():
    with open(os.path.join(HERE, "..", "data", "land.json")) as f:
        r = json.load(f)
    s, m = r["solar"], "landscape_protection"
    out = {"town": r["town_ha"], "protected": r["any_protection_ha"], "townPlan": 148.5,
           "solar": [s[f"also_outside_{m}"]["ha"], s["outside_natura2000_and_reserves"]["ha"]],
           "wind": [[w["distance_to_homes_m"], w[f"also_outside_{m}_ha"], w["outside_natura2000_and_reserves_ha"]] for w in r["wind"]]}
    write("land.js", "// Written by energy/tools/page.py from energy/data/land.json. Hectares; pairs: outside all protection, and with landscape\n"
          "// protection areas added; wind: distance to homes in m first. townPlan: GWh a year from open land in the town's heat plan\n"
          "export default " + json.dumps(out) + ";\n")


def battery():
    """Battery and a solar park of the town: coverage and money for every size, from energy/data/battery.json."""
    with open(os.path.join(HERE, "..", "data", "battery.json")) as f:
        d = json.load(f)
    t, m = d["town"], d["market"]
    parks, stores = (0, 20, 40, 80, 120), (0, 50, 100, 200, 400)
    key = lambda a, b: f"{a} MWp, {b} MWh"
    row = lambda c: [c[k] for k in ("covered", "summer_night", "winter")]
    out = {
        "parks": parks, "stores": stores, "need": t["need_by_month"], "gap": t["winter_gap_gwh_40_100"], "periods": list(m["price"]),
        "sizes": [[{"share": row(t["grid"][key(a, b)]), "direct": t["grid"][key(a, b)]["direct_by_month"], "store": t["grid"][key(a, b)]["battery_by_month"],
                    "income": [v[1] for v in m["both"][key(a, b)].values()], "cost": [round(sum(m["cost_meur_a_year"][key(a, b)][r]), 2) for r in ("low", "middle", "high")]}
                   for b in stores] for a in parks],
        "wind": row(t["other"]["6 turbines, no new park, 100 MWh"]),
    }
    write("battery.js", "// Written by energy/tools/page.py from energy/data/battery.json. share: percent of the need covered in the year, in summer nights and from November\n"
          "// to February; direct, store: GWh by month from the sun at once and out of the battery; income, cost: million EUR a year\nexport default " + json.dumps(out) + ";\n")


def sites():
    """Sites for the solar park of the town, from energy/data/sites.json, in the frame of the page."""
    from pyproj import Transformer

    with open(os.path.join(HERE, "..", "data", "sites.json")) as f:
        d = json.load(f)
    with open(os.path.join(HERE, "..", "data", "site_rules.json")) as f:
        rules = json.load(f)["sites"]
    assert [(s["lon"], s["lat"]) for s in rules] == [(s["lon"], s["lat"]) for s in d["sites"]], "run siterules.py again"
    turn = Transformer.from_crs(25832, 4326, always_xy=True).transform

    def at(x, y):
        lon, lat = turn(x, y)
        e, n = (lon - LON) * KX, (lat - LAT) * KY
        return np.array([e * C + n * S, e * S - n * C])

    keep = {"ha": "ha", "mwp": "mwp", "far": "ha_300_m_from_homes", "near": "homes_within_500_m", "see": "homes_that_see_half", "of": "homes_within_2_km",
            "wall": "teufelsmauer_km", "share": "seen_from_teufelsmauer_percent", "grid": "substation_km"}
    a, step = np.array(d["sites"][0]["squares_utm32"][0]), d["square_m"]
    side = [[round(float(v), 1) for v in at(*(a + b)) - at(*a)] for b in ((step, 0), (0, -step))]
    rows, (x, y) = d["squares_north_to_south"], d["corner_utm32"]
    w, h = len(rows[0]), len(rows)
    corners = [at(x + i * step, y - j * step) for i, j in ((0, 0), (w, 0), (0, h), (w, h))]
    assert np.hypot(*(sum(corners) / 4 - at(x + w * step / 2, y - h * step / 2))) < 10  # m: between the corners the page may count in straight lines
    squares = np.array([[int(c) for c in r] for r in rows], np.uint8)
    out = {"ha": list(d["land_left_ha"].values()), "side": side, "motorway": d["motorway"]["within_200_m_of_motorway_ha"], "limit": round(d["land_left_ha"]["town"] * 0.025),
           "sites": [{**{k: s[v] for k, v in keep.items()}, "soil": r["soil_points"], "squares": [round(float(v)) for q in s["squares_utm32"] for v in at(*q)]} for s, r in zip(d["sites"], rules)],
           "grid": {"w": w, "h": h, "corners": [[round(float(v)) for v in c] for c in corners], "squares": base64.b64encode(zlib.compress(squares.tobytes(), 9)).decode()}}
    write("sites.js", "// Written by energy/tools/page.py from energy/data/sites.json. ha: land of the municipality, then what is left after each rule. far: ha at least 300 m from homes; near: homes within 500 m; see: homes, of those within 2 km,\n"
          "// that see at least half; wall, share: km to the Teufelsmauer and percent seen from it; grid: km to the substation. soil: mean points of 0 to 102 (SQR1000, BGR). motorway: ha within 200 m of it, all protected landscape. limit: 2.5 % of the municipality in ha, the most for solar parks in the state plan of 2026.\n"
          "// squares: north-west corners x, z of squares of 100 m, side: their two sides. grid: all squares of 100 m; 0 outside, 1 to 6 the rule by which most of it falls away, 7 left. Coarse on purpose, no outlines of protected areas.\nexport default " + json.dumps(out) + ";\n")


def official(frame):
    """Wind areas of the regional plan (draft) near Thale, in the frame of the page. ENERGY_DATA/plan/Windgebiete_2Entwurf.geojson"""
    import shapely
    from pyproj import Transformer

    from land import read

    town = shapely.unary_union([g for g, p in read("ov/division_area.geojson") if p["names"] == "Thale" and p["subtype"] == "locality"])
    turn, out = Transformer.from_crs(25832, 4326, always_xy=True).transform, []
    with open(DATA + "plan/Windgebiete_2Entwurf.geojson") as f:
        for area in json.load(f)["features"]:
            g = shapely.geometry.shape(area["geometry"])  # UTM 32 already
            if g.distance(town) < 10000:
                print(area["properties"]["BEZEICH"], round(g.distance(town)), "m from Thale", round(g.intersection(town).area / 1e4, 2), "ha in Thale")
                for part in getattr(g, "geoms", [g]):
                    ring = shapely.get_coordinates(part.simplify(15).exterior)[:-1]
                    out.append([area["properties"]["BEZEICH"], round(g.distance(town) / 1000, 1), [round(float(v)) for x, y in ring for v in frame(*turn(x, y))]])
    return sorted(out, key=lambda a: a[1])


def wind():
    """The story of the tab Wind: land left after each rule, the best places, and how much the search depends on its assumptions."""
    from pyproj import Transformer

    def load_json(name):
        with open(os.path.join(HERE, "..", "data", name)) as f:
            return json.load(f)

    def frame(lon, lat):
        e, n = (lon - LON) * KX, (lat - LAT) * KY
        return e * C + n * S, e * S - n * C

    s, rules = load_json("wind_steps.json"), load_json("turbines.json")["rules"]
    places = [[*(round(v) for v in frame(p["lon"], p["lat"])), p["gwh"], p["low"], p["high"], round(p["to_homes_m"], -1)] for p in s["best_first"]]
    rows, (x, y), d = s["squares_north_to_south"], s["corner_utm32"], s["square_m"]
    turn = Transformer.from_crs(25832, 4326, always_xy=True).transform
    at = lambda i, j: np.array(frame(*turn(x + i * d, y - j * d)))
    w, h = len(rows[0]), len(rows)
    corners = [at(0, 0), at(w, 0), at(0, h), at(w, h)]
    assert np.hypot(*(sum(corners) / 4 - at(w / 2, h / 2))) < 10  # m: between the corners the page may count in straight lines
    squares = np.array([[int(c) for c in r] for r in rows], np.uint8)
    assert all(p["landscape_protection"] for p in s["best_first"])  # the page says so
    out = {"ha": list(s["land_left_ha"].values()), "places": places, "sum": [s["gwh_together"], s["gwh_cautious_wind"], s["gwh_favourable_wind"]],
           "near": rules["homes_800_m"]["turbines"], "far": rules["homes_1200_m"]["turbines"], "kites": rules["red_kite_left_aside"]["turbines"], "official": official(frame),
           "grid": {"w": w, "h": h, "corners": [[round(v) for v in c] for c in corners], "squares": base64.b64encode(zlib.compress(squares.tobytes(), 9)).decode()}}
    write("wind-steps.js", "// Written by energy/tools/page.py from energy/data/wind_steps.json and turbines.json. ha: land of the municipality, then what is left after each rule,\n"
          "// at last outside landscape protection areas. places, best first: x, z, GWh a year, the same with cautious and favourable wind, m to the next home.\n"
          "// near, far: how many places with 800 m and 1,200 m to homes; kites: without the rule for the red kite.\n"
          "// official: wind areas of the regional plan within 10 km of Thale: nearest first: name, km to Thale, outline as x, z, x, z ... Sachlicher Teilplan Erneuerbare Energien - Windenergienutzung, 2. Entwurf vom 26.02.2026, © Regionale Planungsgemeinschaft Harz / 2026, dl-de/by-2-0, simplified to 15 m.\n"
          "// grid: corners NW, NE, SW, SE, squares of 100 m; 0 outside, 1 to 6 the rule by which most of it falls away, 7 left. Coarse on purpose, no outlines of protected areas.\n"
          "export default " + json.dumps(out) + ";\n")


def addresses():
    """Street: number, square and place of the house in it, position in metres."""
    from collections import Counter

    known, streets = load("addresses.pkl"), defaultdict(list)
    for number, roof, _, _, (column, row), place, x, z, _ in houses():
        if roof["id"] in known:
            street, house = known[roof["id"]]
            streets[street].append((int(re.match(r"\d+", house)[0]), house, f"{house},{column}_{row},{place},{x:.0f},{z:.0f}"))
    assert max(Counter((s, a[1]) for s, v in streets.items() for a in v).values()) == 1
    text = {s: ";".join(a[2] for a in sorted(streets[s])) for s in sorted(streets)}
    write("addresses.js", CREDIT + "// house number, square, place in the square, x, z\nexport default " + json.dumps(text, ensure_ascii=False, separators=(",", ":")) + ";\n")
    print(sum(map(len, streets.values())), "addresses in", len(streets), "streets")


def hours():
    """One measured year for the simulation: the one whose sun and wind come closest to the average of 2010 to 2021, among the years with less than a day of gaps."""
    import pandas as pd
    import pvlib
    from balance import YEARS, need, solar, weather, wind

    h = weather()
    one = lambda x: x / (x.sum() / len(YEARS)) * 1000
    roof = one(sum(w * solar(h, t, a) for w, t, a in ((0.5, 30, 180), (0.25, 25, 90), (0.25, 25, 270))))
    park, turbine, load_ = one(solar(h, 20, 180)), one(wind(h)[0]), need(h.index)
    year = h.index.year.values
    off = {y: abs(roof[year == y].sum() / 1000 - 1) + abs(turbine[year == y].sum() / 1000 - 1) for y in YEARS if y % 4 and h.attrs["ghi"][y] < 24}
    best = min(off, key=off.get)
    mid = h.index.tz_localize("UTC") + pd.Timedelta("30min")
    clear = pvlib.location.Location(51.75, 11.03, "UTC", 200).get_clearsky(mid, model="haurwitz")["ghi"].values
    bright = np.where(clear > 40, h.ghi.values / np.maximum(clear, 40), 1).clip(0, 1)  # 1: clear sky
    m = year == best
    assert m.sum() == 8760, m.sum()
    rows = [np.round(x[m]).astype("<u2") for x in (load_ * 100, roof * 10000, park * 10000, turbine * 10000, bright * 100)]
    text = base64.b64encode(zlib.compress(np.concatenate(rows).tobytes(), 9)).decode()
    write("year.js", f"// Written by energy/tools/page.py: hours of {best} in UTC. Weather: Deutscher Wetterdienst (CC BY 4.0), changed. Five rows of 8760:\n"
          "// need in 10 kW; roofs, open land and wind in 0.1 kW for each GWh a year; brightness of the sky in percent\n"
          f"export const YEAR = {best};\nexport default '{text}';\n")
    print(best, {k: round(v, 3) for k, v in off.items()}, len(text))


if __name__ == "__main__":
    {"roofs": roofs, "addresses": addresses, "numbers": numbers, "land": land, "wind": wind, "hours": hours, "battery": battery, "sites": sites}[sys.argv[1]]()
