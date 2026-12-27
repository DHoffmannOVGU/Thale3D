"""Step 9: places in Thale where wind turbines could make sense. How many there are is a result, not a setting.

python turbines.py wind     cuts the wind maps of the weather service to Thale: ENERGY_DATA/wind/thale.npz
python turbines.py          energy/data/turbines.json: positions, yields and how much they depend on the assumptions
python turbines.py best     energy/data/wind_steps.json: the land left after each rule, and the best places on what is left, ten at most

1. Land: a 25 m grid of the municipality without homes and a distance around them, protected areas, roads, lines and so on.
2. Wind 200 m above ground from two maps that disagree (see energy/README.md); the search uses the mean of both.
3. Search: a turbine is added, moved or removed as long as that raises the sum of (yield - least sensible yield). The yield
   counts the wind that turbines take from each other, so a turbine stays only if it adds at least the least sensible yield.
   Turbines keep a distance of 5 rotors along the main wind and 3 across. Groups of fewer than three are dropped.

Files in ENERGY_DATA: wide/*.geojson (Overture Maps, box 10.84 to 11.17 E, 51.62 to 51.88 N), protected/*.geojson,
ov/division_area.geojson, dem/dgm_mid.npz, birds/centres_2022.geojson (kites.py), roofs.pkl, addresses.pkl, dwd/ (hourly wind of Harzgerode 02044 and Brocken 00722).
The result is a study, no planning proposal: nests of protected birds, bats, low-flying military aircraft, noise, soil and
access roads are not looked at. Radar: see energy/README.md.
"""
import glob
import json
import os
import sys
import zipfile

import numba
import numpy as np
import shapely
from scipy.ndimage import distance_transform_edt, label
from scipy.special import gamma

from page import DATA, HERE, load

ROTOR, HUB, RATED = 172, 199, 7.2  # m, m, MW: the turbine that a plan in Quedlinburg assumes in 2026 (Vestas V172)
LEAST = 0.60  # of the yield at the reference site of the EEG; below it the support per kWh rises no further (section 36h)
LOSSES = 0.12  # stand-still, cables, icing, noise and bat limits; assumed
CELL = 25  # m
ALONG, ACROSS = 5, 3  # least distance in rotors
MAIN_WIND = 240  # degrees, from the two stations
WAKE = 0.06  # how fast the wake widens, usual value on land
SPEEDS = np.arange(0.25, 30, 0.5)


def power(v):
    """MW at wind speed v at hub height, a general curve: 44 % of the wind's power up to 7.2 MW, smoothed for gusts."""
    raw = lambda u: np.where((u < 3) | (u > 25), 0, np.minimum(0.5 * 1.2 * np.pi * (ROTOR / 2) ** 2 * 0.44 * u**3 / 1e6, RATED))
    gusts = np.linspace(-2, 2, 21)
    w = np.exp(-gusts**2 / 2)
    return sum(a * raw(v * (1 + 0.1 * g)) for a, g in zip(w / w.sum(), gusts))


def table():
    """GWh a year by scale A of the Weibull distribution (k = 1.9) and the share of wind speed lost to other turbines."""
    A, lost = np.arange(4, 11.01, 0.1), np.arange(0, 0.61, 0.02)

    def year(a, d, k=1.9):
        p = np.exp(-((SPEEDS - 0.25) / a) ** k) - np.exp(-((SPEEDS + 0.25) / a) ** k)
        return float((p * power(SPEEDS * (1 - d))).sum() * 8766 / 1000 * (1 - LOSSES))

    return A, lost, np.array([[year(a, d) for d in lost] for a in A]), year


A_, LOST, YEAR, year = table()
REFERENCE = year(6.45 * (HUB / 100) ** 0.25 / gamma(1.5), 0, 2) / (1 - LOSSES)  # the EEG counts it without losses


def rose():
    """Share of the energy-bearing hours for 36 wind directions, mean of Harzgerode and Brocken since 2008."""
    import pandas as pd

    out = np.zeros(36)
    for s in ("02044", "00722"):
        with zipfile.ZipFile(glob.glob(DATA + f"dwd/stundenwerte_FF_{s}_*.zip")[0]) as z:
            d = pd.read_csv(z.open(next(n for n in z.namelist() if n.startswith("produkt"))), sep=";", skipinitialspace=True, na_values=[-999])
        d.columns = [c.strip() for c in d.columns]
        d = d[(d.MESS_DATUM // 10**6 >= 2008) & d.F.notna() & (d.F > 0.5) & (d.D <= 360)]
        n = np.bincount((d.D / 10).round().astype(int) % 36, minlength=36).astype(float)
        out += n / n.sum() / 2
    return out


def wind_maps():
    """QuWind100: 100 m grid, 200 m above ground, 1981-2010. Statistical wind field model: 200 m grid, up to 100 m, 1981-2000."""
    from pyproj import Transformer
    from scipy.io import netcdf_file

    xs, ys = np.arange(626050, 650000, 100), np.arange(5749950, 5719000, -100)
    e, n = np.meshgrid(xs, ys)
    x, y = Transformer.from_crs(25832, 3035, always_xy=True).transform(e, n)
    j, i = np.round((x - 4030050) / 100).astype(int), np.round((y - 2680050) / 100).astype(int)
    f = netcdf_file(DATA + "wind/y_l200.nc", "r", mmap=True)
    part = lambda k: np.array(f.variables[k][i.min():i.max() + 1, j.min():j.max() + 1], float)[i - i.min(), j - j.min()]
    out = {"xs": xs, "ys": ys, "A": part("A"), "k": part("k")}
    x, y = Transformer.from_crs(25832, 31467, always_xy=True).transform(e, n)
    c, r = ((x - 3280000) // 200).astype(int), 4399 - ((y - 5230000) // 200).astype(int)
    for h in (50, 100):
        with open(glob.glob(DATA + f"wind/wind_wdat_geo_{h}m*asc/*.asc")[0]) as f:
            rows = [np.array(line.split()[c.min():c.max() + 1], float) for q, line in enumerate(f, -6) if r.min() <= q <= r.max()]
        out[f"swm{h}"] = np.array(rows)[r - r.min(), c - c.min()] / 10
    np.savez_compressed(DATA + "wind/thale.npz", **out)


def land():
    """The grid with everything that does not depend on the choices, and the distances to homes, forest and protected land."""
    import rasterio
    from rasterio.features import rasterize
    from rasterio.transform import from_origin
    from rasterio.warp import Resampling, reproject

    from kites import MARGIN, kites
    from land import COVER, read, utm
    from roofs import ground

    town = shapely.unary_union([g for g, p in read("ov/division_area.geojson") if p["names"] == "Thale" and p["subtype"] == "locality"])
    x0, y0, x1, y1 = (int(v // 100 * 100) + d for v, d in zip(town.bounds, (-1200, -1200, 1300, 1300)))
    size, grid = ((y1 - y0) // CELL, (x1 - x0) // CELL), from_origin(x0, y1, CELL, CELL)

    def cells(shapes):
        shapes = [(g, 1) for g in shapes if not g.is_empty]
        return rasterize(shapes, size, transform=grid, all_touched=True).astype(bool) if shapes else np.zeros(size, bool)

    away = lambda mask: distance_transform_edt(~mask) * CELL if mask.any() else np.full(size, 1e9)
    with rasterio.open(COVER) as src:
        fine = np.zeros((size[0] * 5, size[1] * 5), np.uint8)
        reproject(rasterio.band(src, 1), fine, dst_transform=from_origin(x0, y1, 5, 5), dst_crs=25832, resampling=Resampling.nearest)
        cover = (fine == 10).reshape(size[0], 5, size[1], 5).mean((1, 3))
    # felled or dead forest is still forest: mapped woodland counts as well, not only standing trees
    cover = np.maximum(cover, cells([g for g, p in read("wide/land.geojson") if p["subtype"] == "forest" and g.area > 5000]))
    # glades do not count as open land: only what is wide enough for 125 m and part of at least 50 ha does
    part, _ = label(distance_transform_edt(cover < 0.2) * CELL > 62, np.ones((3, 3)))
    count = np.bincount(part.ravel())
    count[0] = 0
    cover = np.where((cover < 0.2) & (away(count[part] * CELL**2 >= 50e4) < 75), 0, 1)
    areas = lambda name: [g for g, _ in read(f"protected/{name}.geojson")]
    use, ways, lines = read("wide/land_use.geojson"), read("wide/segment.geojson"), read("wide/infrastructure.geojson")
    strict = areas("naturschutzgebiete") + areas("ffh_gebiete") + areas("vogelschutzgebiete_spa") + areas("ffh_gebiete_linien")
    strict += [g for g, p in use if p["names"] == "Hoppelberg"]  # just north of the box of the state agency's file
    work = shapely.union_all([g for g, p in use if p["class"] in ("industrial", "commercial", "quarry", "landfill")])
    shapely.prepare(work)
    homes = [g for g, p in use if p["class"] == "residential"] + [g for g, _ in read("wide/address.geojson") if not work.contains(g)]
    known = load("addresses.pkl")
    homes += [q for q in (shapely.Point(r["faces"][0][3][0][0][:2]) for r in load("roofs.pkl") if r["id"] in known and r["faces"]) if not work.contains(q)]
    tags = lambda p: dict(p.get("source_tags") or [])
    high = [g for g, p in lines if p["class"] == "power_line" and any(v.isdigit() and int(v) >= 110000 for v in str(tags(p).get("voltage", "")).split(";"))]
    road = lambda *c: away(cells([g for g, p in ways if p["class"] in c]))
    e, n = np.meshgrid(x0 + CELL * (np.arange(size[1]) + 0.5), y1 - CELL * (np.arange(size[0]) + 0.5))
    gy, gx = np.gradient(ground(e, n), CELL)
    fits = {  # least distances in m; the rotor reaches 86 m
        "inside the municipality": away(~cells([town]) | ~shapely.contains_xy(town, e, n)) > ROTOR / 2,
        "300 m from other buildings": away(cells([g for g, _ in read("wide/building.geojson") if g.area > 60])) > 300,
        "500 m from any address, also of firms": away(cells([g for g, _ in read("wide/address.geojson")])) > 500,
        "motorway 200 m, main roads and railways 150 m": (road("motorway", "trunk") > 200) & (road("primary", "secondary", "standard_gauge", "narrow_gauge") > 150),
        "power lines from 110 kV 200 m": away(cells(high)) > 200,
        "water 50 m": away(cells([g for g, _ in read("wide/water.geojson")])) > 50,
        "slope up to 10 degrees": np.degrees(np.arctan(np.hypot(gx, gy))) <= 10,
        "Natura 2000 and nature reserves with the rotor's reach": away(cells(strict)) > ROTOR / 2,
    }
    base, steps = np.ones(size, bool), {}
    for k, m in fits.items():
        base &= m
        steps[k] = round(float(base.sum()) * CELL**2 / 1e4)
    return dict(e=e, n=n, base=base, steps=steps, fits=fits, corner=(x0, y1), town=shapely.contains_xy(town, e, n), homes=away(cells(homes)), landscape=away(cells(areas("landschaftsschutzgebiete"))),
                forest=cover, z=ground(e, n), kites=kites(e, n) > MARGIN)


def winds(e, n):
    """Weibull scale A at hub height: cautious (statistical model, carried up from 50 and 100 m) and favourable (QuWind100)."""
    from scipy.interpolate import RegularGridInterpolator

    w = np.load(DATA + "wind/thale.npz")
    mean = np.where(w["A"] < 50, w["A"] * gamma(1 + 1 / w["k"]), np.nan)
    up = w["swm100"] * (HUB / 100) ** (np.log(w["swm100"] / w["swm50"]) / np.log(2))
    mean = np.where(np.isnan(mean), np.nanmedian(mean), mean)
    at = lambda v: RegularGridInterpolator((w["ys"][::-1], w["xs"]), v[::-1], bounds_error=False, fill_value=None)((n, e))
    return at(up) / gamma(1 + 1 / 1.9), at(mean) / gamma(1 + 1 / 1.9)


T36 = np.radians(np.arange(36) * 10)
DX, DY = -np.sin(T36), -np.cos(T36)  # the way the wind blows, for each direction it comes from


@numba.njit(fastmath=True, cache=True)
def _wake(dx, dy, out, sign):
    """Adds to out the squared loss of wind speed behind a turbine (Jensen, thrust 0.8), for 36 directions."""
    r = ROTOR / 2
    for d in range(36):
        s = dx * DX[d] + dy * DY[d]
        if s > r:
            wide = r + WAKE * s
            hit = (wide + r - abs(dx * DY[d] - dy * DX[d])) / (2 * r)  # share of the rotor in the wake
            if hit > 0:
                out[d] += sign * (0.5527864 * (r / wide) ** 2 * min(hit, 1.0)) ** 2


@numba.njit(fastmath=True, cache=True)
def _year(a, loss2, share, tab):
    i = min(max((a - 4) / 0.1, 0), tab.shape[0] - 1.001)
    p, sum_ = int(i), 0.0
    f = i - p
    for d in range(36):
        j = min(np.sqrt(max(loss2[d], 0)) / 0.02, tab.shape[1] - 1.001)
        q = int(j)
        g = j - q
        sum_ += share[d] * ((tab[p, q] * (1 - f) + tab[p + 1, q] * f) * (1 - g) + (tab[p, q + 1] * (1 - f) + tab[p + 1, q + 1] * f) * g)
    return sum_


@numba.njit(fastmath=True, cache=True)
def _yields(x, y, a, share, tab):
    out, loss = np.zeros(len(x)), np.zeros((len(x), 36))
    for i in range(len(x)):
        for j in range(len(x)):
            if i != j:
                _wake(x[i] - x[j], y[i] - y[j], loss[i], 1)
        out[i] = _year(a[i], loss[i], share, tab)
    return out, loss


@numba.njit(fastmath=True, cache=True)
def _gain(x, y, a, cx, cy, ca, share, tab):
    before, loss = _yields(x, y, a, share, tab)
    out, mine = np.zeros(len(cx)), np.zeros(36)
    for c in range(len(cx)):
        mine[:] = 0
        for i in range(len(x)):
            _wake(cx[c] - x[i], cy[c] - y[i], mine, 1)
            theirs = loss[i].copy()
            _wake(x[i] - cx[c], y[i] - cy[c], theirs, 1)
            out[c] += _year(a[i], theirs, share, tab) - before[i]
        out[c] += _year(ca[c], mine, share, tab)
    return out


class Site:
    """Places (x, y), the wind there, and what turbines take from each other."""

    def __init__(self, x, y, a, share):
        self.x, self.y, self.a, self.share = x, y, a, share
        m = np.radians(MAIN_WIND)
        self.mx, self.my = -np.sin(m), -np.cos(m)

    def close(self, i, j):
        dx, dy = self.x[i] - self.x[j], self.y[i] - self.y[j]
        return ((dx * self.mx + dy * self.my) / (ALONG * ROTOR)) ** 2 + ((dx * self.my - dy * self.mx) / (ACROSS * ROTOR)) ** 2 < 1

    def yields(self, at, a=None):
        at = np.asarray(at, int)
        return _yields(self.x[at], self.y[at], (self.a if a is None else a)[at], self.share, YEAR)[0]

    def gain(self, at, c):
        """What a further turbine at each of c adds to the yield of all, after what it takes from the others."""
        at = np.asarray(at, int)
        return _gain(self.x[at], self.y[at], self.a[at], self.x[c], self.y[c], self.a[c], self.share, YEAR)


def search(site, least, seed, rounds=300):
    """Fills the land one turbine after the other, then again and again clears a neighbourhood and fills it anew."""
    rng, every = np.random.default_rng(seed), np.arange(len(site.x))
    worth = lambda at: float((site.yields(at) - least).sum())

    def fill(at):
        open_ = every[~np.any([site.close(every, t) for t in at], 0)] if at else every
        while len(open_):
            c = rng.choice(open_, min(len(open_), 400), replace=False)
            g = site.gain(at, c) - least
            # of the good places the one that takes the least room from others
            good = c[g > max(0, g.max() - 0.05 * least)]
            if not len(good):
                if len(c) == len(open_):
                    break
                open_ = np.setdiff1d(open_, c)
                continue
            good = rng.choice(good, min(len(good), 40), replace=False)
            t = int(good[np.argmin([site.close(open_, q).sum() for q in good])])
            at = at + [t]
            open_ = open_[~site.close(open_, t)]
        return at

    best = fill([])
    score = worth(best)
    for _ in range(rounds if best else 0):
        t = best[rng.integers(len(best))]
        d, r = np.hypot(site.x[best] - site.x[t], site.y[best] - site.y[t]), rng.choice([10, 700, 1200, 2000])
        new = fill([b for b, q in zip(best, d) if q > r])
        s = worth(new)
        if s > score + 1e-6:
            best, score = new, s
    return best, score


def groups(site, at, reach=1500):
    at, left, out = list(at), set(range(len(at))), []
    while left:
        todo, g = [left.pop()], []
        while todo:
            i = todo.pop()
            g.append(at[i])
            near = [j for j in left if np.hypot(site.x[at[i]] - site.x[at[j]], site.y[at[i]] - site.y[at[j]]) <= reach]
            left.difference_update(near)
            todo += near
        out.append(g)
    return out


def study(job):
    """One set of rules: one search, without lone turbines. Returns places and yields for both wind maps."""
    g, share, homes, landscape, forest, wind, least, birds, seed = job
    ok = g["base"] & (g["homes"] >= homes) & (bool(landscape) | (g["landscape"] > ROTOR / 2)) & (bool(forest) | (g["forest"] < 1)) & (g["kites"] | (not birds))
    x, y = g["e"][ok], g["n"][ok]
    out, held = dict(ha=round(float(ok.sum()) * CELL**2 / 1e4), score=0, x=[]), np.ones(len(x), bool)
    lo, hi = winds(x, y)
    a = {"mean": (lo + hi) / 2, "cautious": lo, "favourable": hi}[wind]
    while held.any():
        site = Site(x[held], y[held], a[held], share)
        at, score = search(site, least * REFERENCE, seed)
        lone = [i for p in groups(site, at) if len(p) < 3 for i in p]
        if not lone:
            if at:
                at = ranked(site, at)
                out |= dict(score=score, x=site.x[at], y=site.y[at], gwh=site.yields(at), low=site.yields(at, lo[held]), high=site.yields(at, hi[held]),
                            alone=float(sum(site.yields([i])[0] for i in at)), sums=[float(site.yields(at[:n]).sum()) for n in range(1, len(at) + 1)],
                            homes=g["homes"][ok][held][at], z=g["z"][ok][held][at], landscape=g["landscape"][ok][held][at] <= ROTOR / 2)
            break
        for i in lone:  # the land of lone turbines is given up
            held &= np.hypot(x - site.x[i], y - site.y[i]) >= 800
    return out


def ranked(site, at):
    """Best first: again and again the turbine that is missed least is taken away."""
    at, last = list(at), []
    while at:
        rest = [float(site.yields(at[:i] + at[i + 1:]).sum()) for i in range(len(at))]
        last.append(at.pop(int(np.argmax(rest))))
    return last[::-1]


RULES = {  # distance to homes, landscape protection areas, forest, wind map, least yield, red kite
    "outside_all_protected_areas": (1000, False, False, "mean", LEAST, True),
    "landscape_protection_allowed": (1000, True, False, "mean", LEAST, True),
    "forest_allowed_too": (1000, True, True, "mean", LEAST, True),
    # how much the number depends on the assumptions, each compared with landscape_protection_allowed
    "cautious_wind": (1000, True, False, "cautious", LEAST, True),
    "favourable_wind": (1000, True, False, "favourable", LEAST, True),
    "homes_800_m": (800, True, False, "mean", LEAST, True),
    "homes_1200_m": (1200, True, False, "mean", LEAST, True),
    "least_yield_50_percent": (1000, True, False, "mean", 0.5, True),
    "least_yield_70_percent": (1000, True, False, "mean", 0.7, True),
    "red_kite_left_aside": (1000, True, False, "mean", LEAST, False),
}


COUNT = 10  # the most that the page shows
BLOCK = 4  # cells of 25 m to a square of 100 m on the page; coarse on purpose, see best()


def story(g):
    """The rules in the order in which the page tells them, each with the cells that keep to it."""
    f, lo_hi = g["fits"], winds(g["e"], g["n"])
    scale = np.arange(3, 14, 0.05)
    wind = np.interp(sum(lo_hi) / 2, scale, [year(a, 0) for a in scale]) >= LEAST * REFERENCE
    return {
        "wind": wind,
        "homes": (g["homes"] >= 1000) & f["500 m from any address, also of firms"] & f["300 m from other buildings"],
        "built": f["inside the municipality"] & f["motorway 200 m, main roads and railways 150 m"] & f["power lines from 110 kV 200 m"] & f["water 50 m"] & f["slope up to 10 degrees"],
        "nature": f["Natura 2000 and nature reserves with the rotor's reach"],
        "forest": g["forest"] < 1,
        "kites": g["kites"],
    }


def ten(job):
    """The COUNT places with the highest yield together, in groups of at least three: takes a few away and sets them anew, again and again."""
    site, seed, seconds = job
    import time

    rng, every, end = np.random.default_rng(seed), np.arange(len(site.x)), time.time() + seconds
    total = lambda at: float(site.yields(at).sum())

    def add(at, count):
        for _ in range(count):
            size = [len(p) for p in groups(site, at)] if at else []
            open_ = every[~np.any([site.close(every, t) for t in at], 0)] if at else every
            short = [t for p in groups(site, at) if len(p) < 3 for t in p] if at else []
            near = short or (at if at and (min(size) < 3 or rng.random() < 0.7) else [])
            if near:  # next to one that still lacks company, or to any
                open_ = open_[np.any([np.hypot(site.x[open_] - site.x[t], site.y[open_] - site.y[t]) <= 1500 for t in near], 0)]
            if not len(open_):
                return None
            c = rng.choice(open_, min(len(open_), 500), replace=False)
            at = at + [int(c[np.argmax(site.gain(at, c))])] if at else [int(c[0])]
        return at if all(len(p) >= 3 for p in groups(site, at)) else None

    now = None
    while now is None:
        now = add([], COUNT)
    score = total(now)
    best, top = now, score
    while time.time() < end:
        heat = 0.4 * max(0.0, (end - time.time()) / seconds)  # GWh
        if rng.random() < 0.3:  # a whole neighbourhood
            t = now[rng.integers(COUNT)]
            keep = [b for b in now if np.hypot(site.x[b] - site.x[t], site.y[b] - site.y[t]) > 1500]
        else:
            keep = list(rng.permutation(now)[rng.integers(1, 5):])
        new = add([int(k) for k in keep], COUNT - len(keep))
        if new is None:
            continue
        s = total(new)
        if s > score or (heat and rng.random() < np.exp((s - score) / heat)):
            now, score = new, s
            if s > top:
                best, top = new, s
    return best, top


def best(seconds=45):
    """The story for the page. The squares say only where land is left, half a square or more, and by which rule the rest fell away.
    They are too coarse to stand in for the outlines of the protected areas, whose licence is not cleared up."""
    from multiprocessing import Pool
    from pyproj import Transformer

    g, share = land(), rose()
    left, ha = g["town"].copy(), {}
    area = lambda m: round(float(m.sum()) * CELL**2 / 1e4)
    h, w = (v // BLOCK for v in left.shape)
    half = lambda m: m[: h * BLOCK, : w * BLOCK].reshape(h, BLOCK, w, BLOCK).mean((1, 3)) >= 0.5
    ha["town"], squares = area(left), half(left).astype(int)
    for k, m in story(g).items():
        left &= m
        ha[k] = area(left)
        squares += half(left)
    ha["outside_landscape_protection"] = area(left & (g["landscape"] > ROTOR / 2))
    lo, hi = winds(g["e"][left], g["n"][left])
    site = Site(g["e"][left], g["n"][left], (lo + hi) / 2, share)
    with Pool() as pool:
        most = pool.map(study, [(g, share, *RULES["landscape_protection_allowed"], s) for s in range(8)], chunksize=1)
        most = max(most, key=lambda r: r["score"])
        if len(most["x"]) > COUNT:
            runs = pool.map(ten, [(site, s, seconds) for s in range(os.cpu_count())], chunksize=1)
        else:  # there is no choice: all that fit
            runs = [([int(np.argmin(np.hypot(site.x - x, site.y - y))) for x, y in zip(most["x"], most["y"])], float(sum(most["gwh"])))]
    at = ranked(site, max(runs, key=lambda r: r[1])[0])
    lonlat = Transformer.from_crs(25832, 4326, always_xy=True).transform
    lon, lat = lonlat(site.x[at], site.y[at])
    out = {"land_left_ha": ha, "corner_utm32": g["corner"], "square_m": BLOCK * CELL, "gwh_together": round(float(site.yields(at).sum()), 1),
           "gwh_in_other_runs": sorted(round(r[1], 1) for r in runs), "gwh_cautious_wind": round(float(site.yields(at, lo).sum()), 1), "gwh_favourable_wind": round(float(site.yields(at, hi).sum()), 1),
           "best_first": [{"lon": round(p, 5), "lat": round(q, 5), "gwh": round(float(v), 1), "low": round(float(l), 1), "high": round(float(u), 1), "to_homes_m": int(d), "landscape_protection": bool(s)}
                          for p, q, v, l, u, d, s in zip(lon, lat, site.yields(at), site.yields(at, lo), site.yields(at, hi), g["homes"][left][at], g["landscape"][left][at] <= ROTOR / 2)],
           # 0 outside, 1 falls away by the first rule ... 7 left after all rules
           "squares_north_to_south": ["".join(map(str, row)) for row in squares]}
    with open(os.path.join(HERE, "..", "data", "wind_steps.json"), "w") as f:
        json.dump(out, f, indent=1)
    print({k: v for k, v in out.items() if k != "squares_north_to_south"})


def main():
    from multiprocessing import Pool
    from pyproj import Transformer

    g = land()
    steps, share = g.pop("steps"), rose()
    del g["fits"]
    jobs = [(name, seed) for name in RULES for seed in range(8)]
    with Pool() as pool:
        found = pool.map(study, [(g, share, *RULES[name], seed) for name, seed in jobs], chunksize=1)
    lonlat = Transformer.from_crs(25832, 4326, always_xy=True).transform
    out = {"turbine": {"rotor_m": ROTOR, "hub_m": HUB, "mw": RATED}, "least_yield_gwh": round(LEAST * REFERENCE, 1), "land_left_after_each_limit_ha": steps, "rules": {}}
    for name in RULES:
        runs = [r for (n, _), r in zip(jobs, found) if n == name]
        b = max(runs, key=lambda r: r["score"])
        o = {"land_ha": b["ha"], "turbines": len(b["x"]), "turbines_in_other_runs": sorted(len(r["x"]) for r in runs)}
        if len(b["x"]):
            o |= {"gwh": round(sum(b["gwh"])), "gwh_cautious_wind": round(sum(b["low"])), "gwh_favourable_wind": round(sum(b["high"])),
                  "taken_from_each_other_percent": round(100 * (1 - sum(b["gwh"]) / b["alone"]), 1)}
        if name in list(RULES)[:3] and not len(b["x"]):
            o |= {"gwh_of_the_best": [], "places_best_first": []}
        elif name in list(RULES)[:3]:
            lon, lat = lonlat(b["x"], b["y"])
            o |= {"gwh_of_the_best": [round(v, 1) for v in b["sums"]],
                  "places_best_first": [{"lon": round(p, 5), "lat": round(q, 5), "gwh": round(float(v), 1), "low": round(float(l), 1), "high": round(float(h), 1), "to_homes_m": int(d), "height_m": round(float(z)), "landscape_protection": bool(s)}
                                        for p, q, v, l, h, d, z, s in zip(lon, lat, b["gwh"], b["low"], b["high"], b["homes"], b["z"], b["landscape"])]}
        out["rules"][name] = o
    with open(os.path.join(HERE, "..", "data", "turbines.json"), "w") as f:
        json.dump(out, f, indent=1)
    print({k: {a: b for a, b in v.items() if not isinstance(b, list) or a == "turbines_in_other_runs"} for k, v in out["rules"].items()}, steps)


if __name__ == "__main__":
    {"wind": wind_maps, "best": best}.get("".join(sys.argv[1:]), main)()
