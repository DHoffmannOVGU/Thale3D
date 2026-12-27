"""Red kites: reads the published density map of Saxony-Anhalt into a grid that can be asked for any place.

python kites.py    ENERGY_DATA/birds/kites.npz

Source: Nagel et al. 2019, figure 7 (Naturschutz und Landschaftsplanung 51 (1), 14-19; census 2011 to 2013), saved as
ENERGY_DATA/birds/nagel_2019.pdf. The figure has no coordinates, so it is fitted to the state boundary (Overture Maps).
The map shows density over 10 km around each nest, never single nests. It is used for the analysis only; the page and the
repository carry the class of our places, not the map.
"""
import subprocess
import tempfile

import numpy as np
import shapely
from PIL import Image
from scipy.ndimage import binary_erosion, binary_fill_holes, distance_transform_edt, label, median_filter
from scipy.optimize import minimize

from page import DATA

PAGE, DPI, FRAME = 5, 341, (318, 2328, 222, 1795)  # rows and columns of the figure inside the page
COLOURS = np.array([[238, 34, 40], [250, 157, 28], [233, 235, 22], [124, 204, 100], [42, 117, 50], [255, 255, 255], [0, 0, 0]])
CLASSES = ("centre", "close_to_centre", "above_average", "below_average", "below_half")  # of the state's mean of 9.8 pairs per 100 km2
MIDDLE = 700000, 5760000  # UTM 32


def pixels(p, e, n):
    u, v = (np.asarray(e) - MIDDLE[0]) / 1000, (np.asarray(n) - MIDDLE[1]) / 1000
    return p[0] + p[1] * u + p[2] * v, p[3] + p[4] * u - p[5] * v


def bake():
    from land import read

    with tempfile.TemporaryDirectory() as d:
        subprocess.run(["pdftoppm", "-r", str(DPI), "-f", str(PAGE), "-l", str(PAGE), "-singlefile", "-png", DATA + "birds/nagel_2019.pdf", d + "/p"], check=True, stderr=subprocess.DEVNULL)
        a, b, c, d_ = FRAME
        image = np.array(Image.open(d + "/p.png").convert("RGB")).astype(int)[a:b, c:d_]
    apart = ((image[:, :, None] - COLOURS) ** 2).sum(-1)
    colour = apart.argmin(-1)
    parts, _ = label(binary_fill_holes(colour < 5))
    size = np.bincount(parts.ravel())
    size[0] = 0
    state = parts == size.argmax()  # the legend is a separate, smaller part
    rim = distance_transform_edt(~(state ^ binary_erosion(state)))
    land = max((g for g, p in read("ov/division_area.geojson") if p["names"] == "Sachsen-Anhalt" and p["subtype"] == "region"), key=lambda g: g.area)
    land = max(getattr(land, "geoms", [land]), key=lambda g: g.area)
    e, n = shapely.get_coordinates(shapely.line_interpolate_point(land.exterior, np.arange(0, land.exterior.length, 500))).T

    def off(p):
        x, y = (np.clip(np.round(v).astype(int), 0, m - 1) for v, m in zip(pixels(p, e, n), rim.shape[::-1]))
        return np.minimum(rim[y, x], 25).mean()

    ys, xs = np.where(state)
    k = (xs.max() - xs.min()) / (e.max() - e.min()) * 1000  # pixels per km
    p = np.array([xs.min() + (MIDDLE[0] - e.min()) / 1000 * k, k, 0, ys.min() + (n.max() - MIDDLE[1]) / 1000 * k, 0, k])
    for _ in range(3):
        p = minimize(off, p, method="Nelder-Mead", options=dict(maxiter=4000, xatol=1e-4, fatol=1e-5, initial_simplex=p + np.vstack([np.zeros(6), np.diag([8, .1, .1, 8, .1, .1])]))).x
    print(f"the figure meets the state boundary within {off(p) / k * 1000:.0f} m on average")
    # district borders are drawn in black: they take the class next to them
    near = distance_transform_edt((colour > 4) | (apart[..., :5].min(-1) > 1500), return_distances=False, return_indices=True)
    np.savez_compressed(DATA + "birds/kites.npz", grid=median_filter(colour[tuple(near)], 7).astype(np.uint8), p=p)


def kites(e, n):
    """0 inside a density centre to 4 below half of the state's mean, for UTM 32 coordinates."""
    d = np.load(DATA + "birds/kites.npz")
    x, y = (np.round(v).astype(int) for v in pixels(d["p"], e, n))
    return d["grid"][y, x]


if __name__ == "__main__":
    bake()
