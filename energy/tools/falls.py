"""Where the Bode falls over existing weirs between the Wendefurth dam and Weddersleben, and what a plant there could yield.

python falls.py energy/data/falls.json ehw/site/energy/falls.js

1. Laser scan of the state survey (DGM1, via Mapterhorn) as a 2 m grid, kept in ENERGY_DATA/bode2.npz.
2. The course of the river: the cheapest way along the lowest ground.
3. The water level along it. Every step of the level that is larger than the usual slope is printed; which of them are weirs was seen in the
   aerial photos of 29 May 2026 (WEIRS). Weirs whose water the register shows in use are left out.
4. Yield: the show plant by the Therme is reported with 60 kW on average at a fall of 4.1 m. The same river passes all places, so the
   others get the same 14.6 kW for each metre, 24 hours a day. That is a rough guide, no design.
Needs numpy, scipy, scikit-image, rasterio, pillow and pmtiles.
"""
import io
import json
import math
import os
import sys
import time
import urllib.request
from concurrent.futures import ThreadPoolExecutor

import numpy as np
from PIL import Image
from pmtiles.reader import Reader
from rasterio.warp import transform
from scipy.ndimage import map_coordinates, minimum_filter
from skimage.graph import route_through_array

DATA = os.path.expanduser(os.environ.get("ENERGY_DATA", "~/energy-data")) + "/"
SOURCE = "https://download.mapterhorn.com/6-33-21.pmtiles"
E0, N0 = (v[0] for v in transform("EPSG:4326", "EPSG:25832", [11.028333], [51.745556]))  # origin of the page
WEST, SOUTH, WIDE, HIGH, CELL = int(E0) - 9000, int(N0) - 4200, 16000, 9000, 2
C, S = math.cos(math.pi / 6), 0.5
START, END = (-6560, -3380), (5200, -200)  # metres from the origin, turned by 30 degrees in UTM: Wendefurth dam, Weddersleben
WEIRS = {"village": 21.12, "town": 22.03, "camp": 23.22, "reserve": 24.52}  # km below the start
KW_PER_M = 60 / 4.1
NEED = 77900  # MWh a year


def grid():
    path = DATA + "bode2.npz"
    if os.path.exists(path):
        return np.load(path)["h"]
    head = {}

    def get(offset, length):
        if (offset, length) in head:
            return head[offset, length]
        for k in range(6):
            try:
                b = urllib.request.urlopen(urllib.request.Request(SOURCE, headers={"Range": f"bytes={offset}-{offset + length - 1}", "User-Agent": "pmtiles"}), timeout=40).read()
                break
            except OSError:
                if k == 5:
                    raise
                time.sleep(1)
        if length < 300000:
            head[offset, length] = b
        return b

    n, size = 2**16, 512

    def pixel(e, n_):
        lo, la = transform("EPSG:25832", "EPSG:4326", e.ravel(), n_.ravel())
        lo, la = np.array(lo), np.radians(np.array(la))
        return ((lo + 180) / 360 * n * size).reshape(e.shape), ((1 - np.arcsinh(np.tan(la)) / np.pi) / 2 * n * size).reshape(e.shape)

    e, k = np.meshgrid(WEST + np.arange(0, WIDE + 51, 50.0), SOUTH + HIGH - np.arange(0, HIGH + 51, 50.0))
    px, py = pixel(e, k)
    x0, x1, y0, y1 = int(px.min() // size), int(px.max() // size), int(py.min() // size), int(py.max() // size)
    tiles = [(x, y) for x in range(x0, x1 + 1) for y in range(y0, y1 + 1)]
    reader = Reader(get)
    reader.get(16, *tiles[0])
    big = np.full(((y1 - y0 + 1) * size, (x1 - x0 + 1) * size), np.nan, np.float32)

    def load(t):
        a = np.array(Image.open(io.BytesIO(reader.get(16, *t))).convert("RGB"))
        return t, a[..., 0].astype(np.float32) * 256 + a[..., 1] + a[..., 2].astype(np.float32) / 256 - 32768

    with ThreadPoolExecutor(32) as pool:
        for (x, y), a in pool.map(load, tiles):
            big[(y - y0) * size : (y - y0 + 1) * size, (x - x0) * size : (x - x0 + 1) * size] = a
    out = np.zeros((HIGH // CELL, WIDE // CELL), np.float32)
    for b in range(0, len(out), 200):
        i = np.arange(b, min(b + 200, len(out)))
        q = np.array(np.meshgrid((i + 0.5) * CELL / 50, (np.arange(out.shape[1]) + 0.5) * CELL / 50, indexing="ij"))
        out[i] = map_coordinates(big, [map_coordinates(py, q, order=1) - y0 * size - 0.5, map_coordinates(px, q, order=1) - x0 * size - 0.5], order=1)
    np.savez(path, h=out)
    return out


def main():
    h = grid()
    k = 4  # the river is followed on cells of 8 m
    m = h.reshape(h.shape[0] // k, k, -1, k).min((1, 3))
    cost = 0.3 + np.clip(m - minimum_filter(m, 31), 0, 40) ** 1.3

    def cell(x, z):
        return int((SOUTH + HIGH - (N0 + x * S - z * C)) / CELL / k), int((E0 + x * C + z * S - WEST) / CELL / k)

    way = np.array(route_through_array(cost, cell(*START), cell(*END), fully_connected=True, geometric=True)[0])
    km = np.r_[0, np.cumsum(np.hypot(*np.diff(way, axis=0).T))] * CELL * k / 1000
    level = np.minimum.accumulate(minimum_filter(h, 5)[way[:, 0] * k + 2, way[:, 1] * k + 2])
    g = np.arange(0, km[-1], 0.01)
    w = np.interp(g, km, level)
    at = lambda v: float(np.interp(v, g, w))

    def page(v):
        r, q = way[np.argmin(abs(km - v))]
        lon, lat = (v[0] for v in transform("EPSG:25832", "EPSG:4326", [WEST + (q + 0.5) * CELL * k], [SOUTH + HIGH - (r + 0.5) * CELL * k]))
        e, n = (lon - 11.028333) * 111320 * math.cos(math.radians(51.745556)), (lat - 51.745556) * 111240  # as in ehw/site/terrain.js; UTM is turned by 1.6 degrees
        return round(e * C + n * S), round(e * S - n * C)

    steps = sorted(((np.median(w[i - 6 : i - 2]) - np.median(w[i + 3 : i + 7]) - (w[i - 20] - w[i - 6] + w[i + 6] - w[i + 20]) / 280 * 90, i) for i in range(20, len(g) - 20)), reverse=True)
    seen = []
    for s, i in steps:
        if s < 0.7:
            break
        if all(abs(i - j) >= 12 for j in seen):
            seen.append(i)
            print(f"km {g[i]:.2f}  step {s:.1f} m  at {page(g[i])}")
    places = {}
    for name, v in WEIRS.items():
        fall = at(v - 0.06) - at(v + 0.1)  # still water above the weir, river 100 m below it
        places[name] = {"at": page(v), "fall_m": round(fall, 1), "mwh": round(fall * KW_PER_M * 8.76, -1), "need_percent": round(fall * KW_PER_M * 8.76 / NEED * 100, 1)}
    out = {"km": round(float(km[-1]), 1), "m_above_sea": {"below_dam": round(at(0.6), 1), "treseburg": round(at(9.6), 1), "therme": round(at(20.4), 1)}, "places": places}
    print(out)
    with open(sys.argv[1], "w") as f:
        json.dump(out, f, indent=1)
    with open(sys.argv[2], "w") as f:
        f.write("// Written by energy/tools/falls.py: weirs that the register shows no plant for. fall in m, MWh a year as a rough guide, percent of the need\nexport default " + json.dumps(places) + ";\n")


main()
