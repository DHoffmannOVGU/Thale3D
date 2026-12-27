"""Where in Thale could a solar park of about 40 MWp (53 ha) stand? Connected open land outside all protected areas, site by site.

python sites.py    energy/data/sites.json

Grid of 10 m, files in ENERGY_DATA as for land.py (ov/, wide/ with infrastructure.geojson, protected/), and
  dem/cop*.tif     Copernicus DEM GLO-30, https://registry.opendata.aws/copernicus-dem/, heights with trees and houses
Fields are cut along roads, tracks and water in OpenStreetMap; pieces less than 70 m apart form one site.
A study for a first look, not a planning proposal: owners, soil quality and free grid capacity are not known.
The results are figures and squares of 100 m, no outlines of protected areas. squares_north_to_south: 0 outside, 1 to 6 the rule
by which most of a square falls away, 7 left.
"""
import glob
import json
import os

import numpy as np
import rasterio
import shapely
from pyproj import Transformer
from rasterio.features import rasterize
from rasterio.transform import from_origin
from rasterio.warp import Resampling, reproject
from scipy.ndimage import binary_dilation, binary_opening, distance_transform_edt, gaussian_filter, label, map_coordinates

from land import COVER, KWP_HA, ROAD, SETTLED, read
from page import DATA, HERE

CELL = 10
MARGIN = 100  # m to homes, our choice; there is no fixed distance for solar parks
SMALL, SITE = 3, 40  # ha: smallest piece of a site, smallest site
SQUARE = 100  # m, for the map
CRESTS = {"Königstein": (643723, 5736168), "Mittelsteine": (643213, 5736520)}  # rocks of the Teufelsmauer, OpenStreetMap
PANEL, EYE, ROCK = 2.5, 4, 6  # m above the height model: top of the panels, a window upstairs, a person on the rock


def grid():
    town = shapely.unary_union([g for g, p in read("ov/division_area.geojson") if p["names"] == "Thale" and p["subtype"] == "locality"])
    x0, y0, x1, y1 = (int(v // CELL * CELL) + d for v, d in zip(town.bounds, (-1300, -1300, 1300, 1300)))
    size, at = ((y1 - y0) // CELL, (x1 - x0) // CELL), from_origin(x0, y1, CELL, CELL)

    def cells(items, touched=False):
        items = [(g, 1) for g in items if not g.is_empty]
        return rasterize(items, size, transform=at, all_touched=touched).astype(bool) if items else np.zeros(size, bool)

    def warp(path, how, kind):
        out = np.zeros(size, kind)
        with rasterio.open(path) as src:
            reproject(rasterio.band(src, 1), out, dst_transform=at, dst_crs=25832, resampling=how, dst_nodata=0)
        return out

    away = lambda mask: distance_transform_edt(~mask) * CELL if mask.any() else np.full(size, 1e9)
    tags = lambda p: dict(p.get("source_tags") or [])
    areas = lambda name: [g for g, _ in read(f"protected/{name}.geojson")]
    use, ways, lines = read("wide/land_use.geojson"), read("wide/segment.geojson"), read("wide/infrastructure.geojson")
    z = np.max([warp(p, Resampling.bilinear, np.float32) for p in glob.glob(DATA + "dem/cop*.tif")], 0)
    gy, gx = np.gradient(gaussian_filter(z, 2), CELL)
    high = lambda p: any(v.isdigit() and int(v) >= 110000 for v in str(tags(p).get("voltage", "")).split(";"))
    solar = [g for g, p in lines if p["class"] == "plant" and "solar" in json.dumps(p, ensure_ascii=False).lower()] + [g for g, p in lines if p["class"] == "generator" and g.area > 400]
    kind = lambda wanted: away(cells([g for g, p in ways if p["class"] in wanted], True))
    strict = areas("naturschutzgebiete") + areas("ffh_gebiete") + areas("vogelschutzgebiete_spa") + [g.buffer(10) for g in areas("ffh_gebiete_linien")]
    return dict(
        town=cells([town]), cover=warp(COVER, Resampling.nearest, np.uint8), z=z, slope=np.degrees(np.arctan(np.hypot(gx, gy))), north=gy > 0, corner=(x0, y1),
        strict=cells(strict), landscape=cells(areas("landschaftsschutzgebiete")), solar=cells(solar, True),
        settled=cells([g for g, p in use if p["subtype"] in SETTLED or p["class"] in ("farmyard", "quarry", "landfill")]),
        homes=away(cells([g for g, p in use if p["subtype"] == "residential"] + [g for g, _ in read("wide/address.geojson")])),
        buildings=away(cells([g for g, _ in read("wide/building.geojson")], True)), water=away(cells([g for g, _ in read("wide/water.geojson")], True)),
        roads=cells([g.buffer(ROAD.get(p["class"], 4)) for g, p in ways if p["subtype"] == "road" and p["class"] not in ("steps", "path", "footway")], True),
        motorway=kind({"motorway"}), railway=kind({"standard_gauge"}),
        substations=[(p["names"], g.centroid) for g, p in lines if p["class"] == "substation" and high(p) and tags(p).get("substation") != "traction"],
        lines=[g for g, p in lines if p["class"] == "power_line" and high(p)], homes_at=np.array([[g.x, g.y] for g, _ in read("wide/address.geojson")]))


def sees(g, eyes, above, spots):
    """For each eye the share of the spots in plain sight, along 116 points of each line; the first and last 40 m do not count."""
    x0, y1 = g["corner"]
    height = lambda p: map_coordinates(g["z"], [(y1 - p[..., 1].ravel()) / CELL - 0.5, (p[..., 0].ravel() - x0) / CELL - 0.5], order=1, mode="nearest").reshape(p.shape[:-1])
    way, top, out = np.linspace(0, 1, 121)[3:-2, None], height(spots) + PANEL, []
    for eye, own in zip(eyes, height(eyes) + above):
        far = np.hypot(*(spots - eye).T)
        hidden = (height(eye + (spots - eye) * way[..., None]) > own + (top - own) * way) & (far * way > 40) & (far * (1 - way) > 40)
        out.append(1 - hidden.any(0).mean())
    return np.array(out)


def half(m):
    """Squares of 100 m of which at least half is left."""
    k = SQUARE // CELL
    return m[: m.shape[0] // k * k, : m.shape[1] // k * k].reshape(m.shape[0] // k, k, -1, k).mean((1, 3)) >= 0.5


def main():
    g = grid()
    x0, y1 = g["corner"]
    rules = {
        "open_land": np.isin(g["cover"], (30, 40, 60)) & ~g["settled"],
        "roads_water_slopes": ~g["roads"] & ~g["solar"] & (g["water"] > 20) & (g["slope"] <= 15) & ~((g["slope"] > 5) & g["north"]),
        "nature_reserves": ~g["strict"],
        "landscape_protection": ~g["landscape"],
        "away_from_homes": (g["homes"] >= MARGIN) & (g["buildings"] >= 30),
    }
    motorway = np.logical_and.reduce([g["town"], g["motorway"] <= 215, *(v for k, v in rules.items() if k != "landscape_protection")])
    left, ok = {"town": g["town"]}, g["town"]
    for name, rule in rules.items():
        left[name] = ok = ok & rule
    ok = binary_opening(ok, np.hypot(*np.mgrid[-2:3, -2:3]) <= 2)  # nothing narrower than 50 m
    part, _ = label(ok)
    area = np.bincount(part.ravel()) * CELL**2 / 1e4
    area[0] = 0
    ok = area[part] >= SMALL
    site, n = label(binary_dilation(ok, np.ones((7, 7))))
    left["large_areas"] = np.isin(site, [i for i in range(1, n + 1) if ((site == i) & ok).sum() * CELL**2 / 1e4 >= SITE]) & ok
    turn, lines, out = Transformer.from_crs(25832, 4326, always_xy=True).transform, shapely.union_all(g["lines"]), []
    for i in range(1, n + 1):
        m = (site == i) & ok
        if m.sum() * CELL**2 / 1e4 < SITE:
            continue
        r, q = np.nonzero(m)
        at = np.c_[x0 + (q + 0.5) * CELL, y1 - (r + 0.5) * CELL]
        points, few = shapely.points(at), at[(r % 6 == 0) & (q % 6 == 0)]
        near = np.array([np.hypot(*(few - h).T).min() for h in g["homes_at"]])
        views = sees(g, g["homes_at"][near < 2000], EYE, few)
        name, km = min(((s, shapely.distance(points, p).min() / 1000) for s, p in g["substations"]), key=lambda s: s[1])
        big = half(m)
        lon, lat = turn(*at.mean(0))
        out.append({
            "lon": round(lon, 4), "lat": round(lat, 4), "ha": round(m.sum() * CELL**2 / 1e4), "ha_300_m_from_homes": round((m & (g["homes"] >= 300)).sum() * CELL**2 / 1e4),
            "mwp": round(m.sum() * CELL**2 / 1e4 * KWP_HA / 1000), "pieces": len(np.unique(part[m])), "slope_deg": round(float(g["slope"][m].mean()), 1), "cropland_percent": round(100 * (g["cover"][m] == 40).mean()),
            "homes_within_500_m": int((near < 500).sum()), "homes_within_2_km": len(views), "homes_that_see_half": int((views >= 0.5).sum()),
            "teufelsmauer_km": round(min(shapely.distance(points, shapely.Point(p)).min() for p in CRESTS.values()) / 1000, 1),
            "seen_from_teufelsmauer_percent": round(100 * float(sees(g, np.array(list(CRESTS.values()), float), ROCK, few).max())),
            "substation": name, "substation_km": round(km, 1), "line_110_kv_km": round(shapely.distance(points, lines).min() / 1000, 1),
            "squares_utm32": [[int(x0 + c * SQUARE), int(y1 - r * SQUARE)] for r, c in np.argwhere(big)],
        })
        print({k: v for k, v in out[-1].items() if k != "squares_utm32"})
    protected = {"within_200_m_of_motorway_ha": round(motorway.sum() * CELL**2 / 1e4), "of_it_in_landscape_protection_percent": round(100 * float(g["landscape"][motorway].mean()))}
    print(protected)
    ha = {k: round(m.sum() * CELL**2 / 1e4) for k, m in left.items()}
    squares = sum(half(m).astype(int) for m in left.values())
    print(ha)
    with open(os.path.join(HERE, "..", "data", "sites.json"), "w") as f:
        json.dump({"square_m": SQUARE, "sites": sorted(out, key=lambda s: s["homes_that_see_half"]), "motorway": protected,
                   "land_left_ha": ha, "corner_utm32": [int(v) for v in g["corner"]], "squares_north_to_south": ["".join(map(str, r)) for r in squares]}, f, indent=1, ensure_ascii=False)


if __name__ == "__main__":
    main()
