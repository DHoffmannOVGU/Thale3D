"""Soil and regional planning for the four sites of the solar park, from sites.py.

python siterules.py    energy/data/site_rules.json, in the order of sites.json

Soil: Müncheberg Soil Quality Rating of cropland (SQR1000 V1.0, BGR), 0 to 102 points, asked at the middle of every square of 100 m.
Its cells are 250 m wide, but the soil map behind it is 1:1,000,000: good for the level of a site, not for single fields.
Plan: shares of each site in areas of the regional plan Harz (map 1:100,000 of 17 May 2011), measured on the picture of the map.
  plan/REPHarz2009_Karte.pdf in ENERGY_DATA, https://www.rpgharz.de/regionaler-entwicklungsplan-harz (download by hand, its server bars
  scripts). Roads and railways from OpenStreetMap (wide/segment.geojson) place the picture, to about 50 m. Needs pdftoppm.
The map itself is protected by copyright, so only the shares are kept.
"""
import json
import os
import statistics
import subprocess
import tempfile
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor

import numpy as np
import shapely
from PIL import Image
from pyproj import Transformer
from scipy.ndimage import binary_closing, distance_transform_edt
from scipy.optimize import minimize

from land import read
from page import DATA, HERE

SOIL = "https://services.bgr.de/arcgis/rest/services/boden/sqr1000/MapServer/identify?"
DPI, LEFT, TOP, WIDTH, HEIGHT = 600, 9700, 6950, 3000, 2200  # the part of the map around Thale, in pixels
PIXEL = 100_000 * 0.0254 / DPI  # m
MIDDLE, SEEN = (11.089, 51.765), (1520, 1232)  # Weddersleben: lon, lat and about where it is in the picture
# colours of the map and how far the lines of a pattern lie apart, in pixels
AREAS = {
    "farming_reserve": (lambda r, g, b: (r > 235) & (g > 220) & (g < 245) & (b > 175) & (b < 215), (29, 29)),
    "farming_priority": (lambda r, g, b: (r > 235) & (g > 230) & (b > 110) & (b < 165), (15, 15)),
    "water_priority": (lambda r, g, b: (abs(r - 160) < 8) & (abs(g - 219) < 8) & (abs(b - 211) < 8), (25, 25)),
    "water_reserve": (lambda r, g, b: (abs(r - 55) < 15) & (abs(g - 72) < 15) & (abs(b - 165) < 20), (75, 1)),
    "mining_reserve": (lambda r, g, b: (r > 225) & (abs(g - 148) < 14) & (b < 45), (25, 25)),
}


def points(at):
    x, y = at
    ask = {"f": "json", "geometry": f"{x},{y}", "geometryType": "esriGeometryPoint", "sr": 25832, "tolerance": 1, "layers": "all:0",
           "mapExtent": f"{x - 500},{y - 500},{x + 500},{y + 500}", "imageDisplay": "400,400,96", "returnGeometry": "false"}
    for left in (2, 1, 0):
        try:
            with urllib.request.urlopen(SOIL + urllib.parse.urlencode(ask), timeout=40) as f:
                found = json.load(f)["results"]
            break
        except (OSError, KeyError):
            if not left:
                raise
    value = found[0]["attributes"]["Classify.Pixel Value"] if found else "NoData"
    return None if value == "NoData" else float(value.replace(",", "."))  # the service answers with a comma or a dot


def plan():
    """The map around Thale as colours, and a function from UTM 32 to its pixels."""
    with tempfile.TemporaryDirectory() as d:
        subprocess.run(["pdftoppm", "-r", str(DPI), "-x", str(LEFT), "-y", str(TOP), "-W", str(WIDTH), "-H", str(HEIGHT), "-singlefile", "-png",
                        DATA + "plan/REPHarz2009_Karte.pdf", d + "/map"], check=True)
        r, g, b = np.moveaxis(np.array(Image.open(d + "/map.png").convert("RGB")).astype(int), 2, 0)
    grey = (abs(r - g) < 14) & (abs(g - b) < 14) & (r > 80) & (r < 140)  # roads and railways of the topographic map below
    away = np.minimum(distance_transform_edt(~grey), 25)
    turn = Transformer.from_crs(25832, 31468, always_xy=True).transform  # the map is drawn in Gauss-Krüger, zone 4
    middle = np.array(Transformer.from_crs(4326, 31468, always_xy=True).transform(*MIDDLE))
    ways = [w for w, p in read("wide/segment.geojson") if p["class"] in ("motorway", "primary", "secondary", "tertiary", "unclassified", "residential", "standard_gauge")]
    known = np.array([(p.x, p.y) for w in shapely.get_parts(shapely.union_all(ways)) for p in (w.interpolate(m) for m in np.arange(0, w.length, 25))])
    known = np.c_[turn(*known.T)]
    known = known[np.abs(known - middle).max(1) < 5200]

    def pixel(at, fit):
        dx, dy, angle, scale = fit
        e, n = ((at - middle) / PIXEL * scale).T
        return np.c_[SEEN[0] + dx + e * np.cos(angle) - n * np.sin(angle), SEEN[1] + dy - e * np.sin(angle) - n * np.cos(angle)]

    def miss(fit):
        q = np.round(pixel(known, fit)).astype(int)
        q = q[(q >= 0).all(1) & (q[:, 0] < WIDTH) & (q[:, 1] < HEIGHT)]
        return away[q[:, 1], q[:, 0]].mean() if len(q) > 0.5 * len(known) else 25

    start = min(((x, y, 0, 1) for x in range(-220, 221, 12) for y in range(-220, 221, 12)), key=miss)
    simplex = np.array([start] * 5, float)
    simplex[1:] += np.diag([10, 10, 0.006, 0.004])
    fit = minimize(miss, start, method="Nelder-Mead", options={"initial_simplex": simplex}).x
    print("shift, turn, scale", fit.round(4), "mean distance to a line in px", round(miss(fit), 1))
    return (r, g, b), lambda at: pixel(np.c_[turn(*at.T)], fit)


def main():
    with open(os.path.join(HERE, "..", "data", "sites.json")) as f:
        d = json.load(f)
    size, out = d["square_m"], []
    colours, pixel = plan()
    masks = {k: binary_closing(is_it(*colours), np.ones(gap)) for k, (is_it, gap) in AREAS.items()}
    inside = np.stack(np.meshgrid(*[np.arange(5, size, 10)] * 2), -1).reshape(-1, 2) * (1, -1)
    for s in d["sites"]:
        corners = np.array(s["squares_utm32"])
        with ThreadPoolExecutor(6) as pool:
            soil = [v for v in pool.map(points, (corners + (size // 2, -size // 2)).tolist()) if v is not None]
        q = np.round(pixel((corners[:, None] + inside).reshape(-1, 2).astype(float))).astype(int)
        out.append({"lon": s["lon"], "lat": s["lat"], "soil_points": round(statistics.mean(soil)), "soil_70_or_more_percent": round(100 * np.mean(np.array(soil) >= 70)),
                    "soil_known_percent": round(100 * len(soil) / len(corners)), **{k + "_percent": round(100 * float(m[q[:, 1], q[:, 0]].mean())) for k, m in masks.items()}})
        print(out[-1])
    with open(os.path.join(HERE, "..", "data", "site_rules.json"), "w") as f:
        json.dump({"sites": out}, f, indent=1)


if __name__ == "__main__":
    main()
