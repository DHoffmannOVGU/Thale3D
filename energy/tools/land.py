"""Step 8: open land in Thale where solar parks or wind turbines are not ruled out from the start.

python land.py    energy/data/land.json: hectares and possible yield by strictness of the limits

Works on a grid of 10 m. Files in ENERGY_DATA:
  ov/division_area.geojson, wide/*.geojson   Overture Maps (OpenStreetMap): building, land_use, segment, water, address, 10.84 to 11.17 E, 51.62 to 51.88 N
  protected/*.geojson     protected areas of the state agency LAU; used here only, their outlines are not in the repository
  dem/dgm_mid.npz         heights, as in roofs.py
  roofs.pkl, addresses.pkl  for the homes
Land cover: ESA WorldCover 2021. The results are areas for a closer look, not a planning proposal.
"""
import json
import os

import numpy as np
import rasterio
import shapely
from pyproj import Transformer
from rasterio.features import rasterize
from rasterio.transform import from_origin
from rasterio.warp import Resampling, reproject
from scipy.ndimage import distance_transform_edt, label
from shapely.geometry import shape

from page import DATA, HERE, load

os.environ["AWS_NO_SIGN_REQUEST"] = "YES"
COVER = "/vsicurl/https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_N51E009_Map.tif"
CELL = 10  # m
KWP_HA, KWH_KWP = 750, 1000  # as in the town's heat plan
SLOPE = 15  # degrees; slopes over 5 degrees that face north are left out for solar
SETTLED = {"residential", "developed", "cemetery", "horticulture", "recreation", "park", "education", "managed", "transportation", "campground", "entertainment", "medical", "military", "religious"}
ROAD = {"motorway": 20, "primary": 10, "secondary": 8, "tertiary": 7}  # m from the middle; others 4
utm = Transformer.from_crs(4326, 25832, always_xy=True).transform


def read(name):
    with open(DATA + name) as f:
        return [(shapely.make_valid(shapely.transform(shape(x["geometry"]), utm, interleaved=False)), x["properties"]) for x in json.load(f)["features"]]


def main():
    from roofs import ground

    town = shapely.unary_union([g for g, p in read("ov/division_area.geojson") if p["names"] == "Thale" and p["subtype"] == "locality"])
    x0, y0, x1, y1 = (int(v // CELL * CELL) + d for v, d in zip(town.bounds, (-1300, -1300, 1300, 1300)))
    size, grid = ((y1 - y0) // CELL, (x1 - x0) // CELL), from_origin(x0, y1, CELL, CELL)

    def cells(shapes, touched=False):
        shapes = [(g, 1) for g in shapes if not g.is_empty]
        return rasterize(shapes, size, transform=grid, all_touched=touched).astype(bool) if shapes else np.zeros(size, bool)

    away = lambda mask: distance_transform_edt(~mask) * CELL
    inside = cells([town])
    cover = np.zeros(size, np.uint8)
    with rasterio.open(COVER) as src:
        reproject(rasterio.band(src, 1), cover, dst_transform=grid, dst_crs=25832, resampling=Resampling.nearest)
    areas = lambda name: [g for g, _ in read(f"protected/{name}.geojson")]
    strict = cells(areas("naturschutzgebiete") + areas("ffh_gebiete") + areas("vogelschutzgebiete_spa") + [g.buffer(10) for g in areas("ffh_gebiete_linien")])
    landscape = cells(areas("landschaftsschutzgebiete"))

    e, n = np.meshgrid(x0 + CELL * (np.arange(size[1]) + 0.5), y1 - CELL * (np.arange(size[0]) + 0.5))
    gy, gx = np.gradient(ground(e, n), CELL)
    slope, faces_north = np.degrees(np.arctan(np.hypot(gx, gy))), gy > 0  # rows run south
    ways, use = read("wide/segment.geojson"), read("wide/land_use.geojson")
    kind = lambda wanted: away(cells([g for g, p in ways if p["class"] in wanted], True))
    motorway, railway = kind({"motorway"}), kind({"standard_gauge"})
    roads = cells([g.buffer(ROAD.get(p["class"], 4)) for g, p in ways if p["subtype"] == "road" and p["class"] not in ("steps", "path", "footway")])
    buildings, water = away(cells([g for g, _ in read("wide/building.geojson")], True)), away(cells([g for g, _ in read("wide/water.geojson")], True))
    settled = cells([g for g, p in use if p["subtype"] in SETTLED or p["class"] == "farmyard"])

    def large(mask, hectares):  # drops patches too small to use
        part, _ = label(mask, np.ones((3, 3)))
        count = np.bincount(part.ravel())
        count[0] = 0
        return (count[part] >= hectares * 1e4 / CELL**2) & inside

    ha = lambda mask: float(mask.sum()) * CELL**2 / 1e4
    open_land = np.isin(cover, (30, 40, 60)) & ~settled & ~roads & (buildings >= 30) & (water > 20) & (slope <= SLOPE) & ~((slope > 5) & faces_north)
    beside = motorway <= 215  # 200 m from the edge of the road
    solar = {}
    for name, mask in {"no_protection_considered": open_land, "outside_natura2000_and_reserves": open_land & ~strict,
                       "also_outside_landscape_protection": open_land & ~strict & ~landscape,
                       "beside_motorway_200m_landscape_protection_allowed": open_land & ~strict & beside,
                       "beside_motorway_200m_outside_all_protection": open_land & ~strict & ~landscape & beside}.items():
        m = large(mask, 2)
        solar[name] = {"ha": round(ha(m)), "of_it_cropland_ha": round(ha(m & (cover == 40))), "gwh": round(ha(m) * KWP_HA * KWH_KWP / 1e6)}

    homes = cells([g for g, p in use if p["subtype"] == "residential"] + [g for g, _ in read("wide/address.geojson")])  # neighbouring towns count as well
    known = load("addresses.pkl")
    for roof in load("roofs.pkl"):
        if roof["id"] in known and roof["faces"]:
            x, y = roof["faces"][0][3][0][0][:2]
            i, j = int((y1 - y) // CELL), int((x - x0) // CELL)
            if 0 <= i < size[0] and 0 <= j < size[1]:
                homes[i, j] = True
    homes = away(homes)
    base = (slope <= SLOPE) & (buildings > 100) & (np.minimum(kind({"motorway", "primary", "secondary"}), railway) > 150) & (water > 50) & ~strict
    wind = [{"distance_to_homes_m": d, "outside_natura2000_and_reserves_ha": round(ha(large(base & (homes >= d), 10))),
             "of_it_without_forest_ha": round(ha(large(base & (homes >= d) & (cover != 10), 10))),
             "also_outside_landscape_protection_ha": round(ha(large(base & (homes >= d) & ~landscape, 10)))} for d in (600, 800, 1000)]
    out = {"town_ha": round(ha(inside)), "natura2000_or_reserve_ha": round(ha(inside & strict)), "landscape_protection_ha": round(ha(inside & landscape)),
           "any_protection_ha": round(ha(inside & (strict | landscape))), "forest_ha": round(ha(inside & (cover == 10))), "solar": solar, "wind": wind}
    with open(os.path.join(HERE, "..", "data", "land.json"), "w") as f:
        json.dump(out, f, indent=1)
    print(json.dumps(out, indent=1))


if __name__ == "__main__":
    main()
