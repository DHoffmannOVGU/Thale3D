"""Step 3b: finds the surfaces in the survey's 3D buildings that are no roof for panels, so that no later step counts them.

python no_roofs.py    writes DATA/no_roofs.pkl: {number of the building in roofs.pkl: None for all of it, or the numbers of the faces}

1. The 3D buildings (LoD2) also hold bridges, dams, weirs, walls, masts, silos and open stands. Buildings have a function that
   starts with 31001; everything else goes, and so do greenhouses (31001_2740).
2. Shapes the survey gives a height of 0.5 m or less: it knows an outline, but no roof.
3. Buildings and parts that are gone: the laser scan of 2024 (DOM1 minus DGM1) lies under 1 m above the ground and more than
   2 m under the roof of the model. Heights are at hand for 8 tiles of 2 km, DATA/height/<tile>_dom1 and _dgm1.
4. DATA/no_roofs_seen.json, checked by eye in the aerial photos of 2026: {"gone": [...], "there": [...]}, numbers of buildings.
   "gone" also holds roofs that are open or full of skylights, "there" new houses and low garages that rule 3 would take out.
   Not in the repository, since it names single houses.
"""
import glob
import json
import os
import pickle
import re
from collections import Counter

import numpy as np

DATA = os.path.expanduser(os.environ.get("ENERGY_DATA", "~/energy-data")) + "/"


def heights():
    import rasterio

    found = {}
    for name in glob.glob(DATA + "height/*/*.tif"):
        kind, e, n = re.search(r"(dgm1|dom1)_32_(\d+)_(\d+)", name).groups()
        with rasterio.open(name) as r:
            found.setdefault((int(e), int(n)), {})[kind] = r.read(1), r.bounds.left, r.bounds.top
    return {k: v for k, v in found.items() if len(v) == 2}


def gone(face, tiles):
    """True if the scan sees open ground where the model has this roof face; None if it cannot tell."""
    import shapely

    ring = face[3][0]
    x, y = ring[:, 0].mean(), ring[:, 1].mean()
    tile = tiles.get((int(x // 2000 * 2), int(y // 2000 * 2)))
    shape = shapely.make_valid(shapely.Polygon(ring[:, :2]))
    if not tile or shape.area < 4:
        return None
    x0, y0, x1, y1 = shape.bounds
    cx, cy = (v.ravel() for v in np.meshgrid(np.arange(np.floor(x0) + 0.5, x1), np.arange(np.floor(y0) + 0.5, y1)))
    inside = shapely.contains_xy(shape.buffer(-0.5) if shape.buffer(-0.5).area > 4 else shape, cx, cy)
    cx, cy = cx[inside], cy[inside]
    values = []
    for kind in ("dom1", "dgm1"):
        a, left, top = tile[kind]
        i, j = (top - cy).astype(int), (cx - left).astype(int)
        ok = (i >= 0) & (j >= 0) & (i < a.shape[0]) & (j < a.shape[1])
        values.append(np.where(ok, a[np.clip(i, 0, a.shape[0] - 1), np.clip(j, 0, a.shape[1] - 1)], np.nan))
    if not len(cx) or np.isnan(values[0]).any():
        return None
    surface, ground = np.median(values[0]), np.median(values[1])
    return bool(surface - ground < 1 and ring[:-1, 2].mean() - surface > 2)


def main():
    with open(DATA + "roofs.pkl", "rb") as f:
        roofs = pickle.load(f)
    seen, tiles, out, why = json.load(open(DATA + "no_roofs_seen.json")), heights(), {}, Counter()
    for number, roof in enumerate(roofs):
        if not roof["key"].startswith("15085330") or not roof["faces"]:
            continue
        reason = ("structure, no building" if not roof["fn"].startswith("31001") else "greenhouse" if roof["fn"] == "31001_2740"
                  else "outline without a height" if roof["h"] <= 0.5 else "no usable roof in the photo" if number in seen["gone"] else None)
        if reason:
            out[number] = None
        elif number not in seen["there"]:
            faces = {k for k, face in enumerate(roof["faces"]) if gone(face, tiles)}
            if faces:
                out[number] = None if len(faces) == len(roof["faces"]) else faces
                reason = "gone, by the scan" if out[number] is None else "partly gone, by the scan"
        why[reason] += 1
    with open(DATA + "no_roofs.pkl", "wb") as f:
        pickle.dump(out, f)
    print(len(tiles), "tiles with heights;", dict(why))


def keep():
    """For the later steps: a test (building, face) -> is it a roof?"""
    with open(DATA + "no_roofs.pkl", "rb") as f:
        out = pickle.load(f)
    return lambda number, face: number not in out or (out[number] is not None and face not in out[number])


if __name__ == "__main__":
    main()
