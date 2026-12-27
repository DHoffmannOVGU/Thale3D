"""Red kites: distance of any place to the nearest density centre, which the state's guideline wants kept free of new wind turbines.

python kites.py    ENERGY_DATA/birds/centres_2022.geojson (UTM 32)

Source: Hartmann, Kolbe & Steinborn 2023, Berichte des Landesamtes fuer Umweltschutz Sachsen-Anhalt 1/2023, figure 9 on page 69: density
centres from the state-wide count of 2021/22 (17.6 pairs per 100 km2 or more, counted over 10 km around each nest). The boundary of
the centre next to Thale and the state boundary were traced in the figure: ENERGY_DATA/birds/centres_2022.json, in pixels. The figure
has no coordinates, so it is fitted to the state boundary of Overture Maps. It shows areas, never single nests.
The tracing is used for the analysis only. The exact outlines are with the state agency.
"""
import json

import numpy as np
import shapely
from scipy.optimize import least_squares

from page import DATA

MARGIN = 500  # m around the centre: the line in the figure alone is about 680 m wide


def bake():
    from land import read

    with open(DATA + "birds/centres_2022.json") as f:
        d = json.load(f)
    land = max((g for g, p in read("ov/division_area.geojson") if p["names"] == "Sachsen-Anhalt" and p["subtype"] == "region"), key=lambda g: g.area)
    rim = max(getattr(land, "geoms", [land]), key=lambda g: g.area).exterior
    w, s, e, n = rim.bounds
    state = np.array(d["state"])
    low, high = state.min(0), state.max(0)

    def place(p, q):
        u, v = (np.asarray(q) - low).T / 100
        return np.c_[p[0] + p[1] * u + p[2] * v, p[3] + p[4] * u - p[5] * v]

    k = (e - w) / (high[0] - low[0]) * 100
    p = least_squares(lambda p: shapely.distance(rim, shapely.points(place(p, state))), [w, k, 0, n, 0, k], loss="soft_l1", f_scale=200, x_scale=[1000, 100, 100, 1000, 100, 100]).x
    off = shapely.distance(rim, shapely.points(place(p, state)))
    print(f"the traced state boundary lies {np.median(off):.0f} m (median) and {np.percentile(off, 90):.0f} m (nine out of ten) from the real one; {p[1] / 100:.0f} by {p[5] / 100:.0f} m a pixel")
    centre = shapely.Polygon(place(p, d["centre"])).buffer(0)
    with open(DATA + "birds/centres_2022.geojson", "w") as f:
        json.dump({"type": "FeatureCollection", "features": [{"type": "Feature", "properties": {}, "geometry": shapely.geometry.mapping(centre)}]}, f)
    print(f"{centre.area / 1e6:.0f} km2")


def kites(e, n):
    """Distance in m to the density centre, 0 inside, for UTM 32 coordinates."""
    with open(DATA + "birds/centres_2022.geojson") as f:
        centre = shapely.geometry.shape(json.load(f)["features"][0]["geometry"])
    shapely.prepare(centre)
    return shapely.distance(centre, shapely.points(e, n))


if __name__ == "__main__":
    bake()
