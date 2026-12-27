"""Draws random modules of the calculated layout on the aerial image of 2024, to see by eye how many are blocked.

python sample.py <output folder>       sheets of 100, tile 326405734, modules on faces of at least 750 kWh/kWp

A module counts as blocked when a chimney, window, dormer, step or edge lies under it. Shadows do not count, they are
part of the yield. Result of 27 December 2026 (seed 11): 35 of 300 blocked, 15 unclear.
"""
import glob
import pickle
import sys

import numpy as np
from PIL import Image, ImageDraw

from roofs import DATA, MH, MW, R, face

Image.MAX_IMAGE_PIXELS = None
EAST, NORTH, HALF, ZOOM, CELL = 640000, 5736000, 22, 5, 164  # corner of the tile; half a cut-out in pixels of 20 cm


def axes(f):
    """Directions along and up a roof face."""
    slope, direction, ring = np.radians(f[1]), np.radians(f[2]), f[3][0]
    if f[1] < 8:
        p = ring[:-1, :2]
        sides = np.diff(np.r_[p, p[:1]], axis=0)
        u = sides[np.argmax((sides**2).sum(1))]
        u = np.r_[u / np.linalg.norm(u), 0]
        return u, np.array([-u[1], u[0], 0])
    return (np.array([np.cos(direction), -np.sin(direction), 0]),
            np.array([-np.sin(direction) * np.cos(slope), -np.cos(direction) * np.cos(slope), np.sin(slope)]))


def module(f, rng):
    """Corners and centre of one random module of a face. Upright or lying follows from the nearest neighbour."""
    points, _ = face(f)
    p = points[rng.integers(len(points))]
    u, v = axes(f)
    row = np.abs((points - p) @ u)[np.abs((points - p) @ v) < 0.1]
    row = row[row > 0.01]
    gap = row.min() if len(row) else MW
    a, b = (MW, MH) if abs(gap - MW) < abs(gap - MH) else (MH, MW)
    return p, [p + i * a / 2 * u + j * b / 2 * v for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))]


def main(folder, count=300):
    weight = {}
    for x in pickle.load(open(DATA + "sol_dom.pkl", "rb")):
        if x[5] >= 750 and R[x[0]]["key"].startswith("15085330"):
            weight[x[0], x[1]] = weight.get((x[0], x[1]), 0) + x[2] * x[5]
    keys, w = list(weight), np.array(list(weight.values()))
    rng = np.random.default_rng(11)
    photo = Image.open(glob.glob(DATA + "dop/*2024-*_rgb.jpg")[0]).convert("RGB")
    cuts = []
    for k in rng.choice(len(keys), count + 100, p=w / w.sum()):
        p, corners = module(R[keys[k][0]]["faces"][keys[k][1]], rng)
        x, y = int((p[0] - EAST) * 5), int((NORTH - p[1]) * 5)
        if not (40 < x < 9960 and 40 < y < 9960):
            continue
        cut = photo.crop((x - HALF, y - HALF, x + HALF, y + HALF)).resize((2 * HALF * ZOOM,) * 2, 3)
        outline = [(((c[0] - EAST) * 5 - x + HALF) * ZOOM, ((NORTH - c[1]) * 5 - y + HALF) * ZOOM) for c in corners]
        ImageDraw.Draw(cut).polygon(outline, outline=(255, 0, 255))
        cuts.append(cut.resize((CELL, CELL)))
    for s in range(0, count, 100):
        sheet = Image.new("RGB", (12 * (CELL + 2), 9 * (CELL + 2)))
        for i, cut in enumerate(cuts[s:min(s + 100, count)]):
            sheet.paste(cut, (i % 12 * (CELL + 2), i // 12 * (CELL + 2)))
            ImageDraw.Draw(sheet).text((i % 12 * (CELL + 2) + 3, i // 12 * (CELL + 2) + 2), str(s + i), fill="yellow")
        sheet.save(f"{folder}/modules_{s // 100}.png")


if __name__ == "__main__":
    main(sys.argv[1])
