"""A better map of the mean wind for the Harz: both maps of the weather service, corrected with wind farms and weather stations.

python windfield.py prepare <folder>                 table of wind farms, height and land cover grids (about 2 minutes)
python windfield.py test <folder> <case>             farms left out and predicted; cases: harz3, harz20, uplands20, high20, stations20, summits20
python windfield.py map <folder> <out folder>        GeoTIFFs, checks with stations and reports (3 minutes)
python windfield.py picture <out folder>             harz-wind-map.png from these
(needs numba, scipy, pandas, pyproj, rasterio, matplotlib)

<folder> holds the downloads named in windmaps.py, with these additions:
- mov_<operator>_<year>.zip for 2023, 2024 and 2025 (parts of one year: ..._2024_part1.zip and so on)
- dem/*.tif: Copernicus GLO-90, N47 to N55 and E005 to E015, https://copernicus-dem-90m.s3.amazonaws.com
- stations/stundenwerte_FF_<number>_*_hist.zip: hourly wind of all stations with data from 2016 to 2025,
  https://opendata.dwd.de/climate_environment/CDC/observations_germany/climate/hourly/wind/historical/
- gwa_{50,100,150,200}.tif: Global Wind Atlas 4, https://globalwindatlas.info/api/gis/country/DEU/wind-speed/<height>
Land cover (ESA WorldCover 2021) is read from its public address.

Method: each wind farm gives one wind speed at hub height (way A in windmaps.py, mean of three years). What is learned is its
ratio to the geometric mean of both maps of the weather service (the Global Wind Atlas joins as a further hint), as a Gaussian process: a level, slopes for the maps' own values, height and terrain,
a part that fades with distance, and a part that fades with unlikeness of the terrain. The three range and size settings
were fitted on farms more than 120 km from Thale only. Weather stations measure at 10 to 34 m; their wind is raised to 100 m with
the increase of the older map, so they weigh less, except on mountain tops, where no wind farm stands. Single turbines stay out of the repository.
"""
import glob
import json
import os
import sys
import zipfile
from concurrent.futures import ThreadPoolExecutor

import numpy as np
import pandas as pd
import rasterio
from rasterio.transform import from_origin
from rasterio.warp import Resampling, reproject
from scipy.io import netcdf_file
from scipy.linalg import cho_solve, solve_triangular
from scipy.ndimage import distance_transform_edt, gaussian_filter, map_coordinates
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree
from scipy.spatial.distance import cdist

import windmaps as W

# size and range (km) of the part that fades with distance, twice; size and range of the part for like terrain; scatter of one farm
P = (.0299, 572, .0392, 29, .0625, 2.17, .077)
LEVEL, SLOPE = .3, .05
MAPS = ["rat", "lh", "so", "sq", "m", "gm", "gs"]
GROUND = ["z", "rel1", "rel5", "rel20", "rough5", "tree1", "tree5", "built5", "up25"]
ALL = MAPS + GROUND + ["lspec", "age"]
AGE, SPEC = 8, 330  # the turbine the map is drawn for; where ways A and B agree
LEVEL_ERROR = .04  # losses and power curve are assumed (see README), this shifts the whole map
X0, Y1, ROWS, COLS, R = 4030000, 3560000, 4450, 3250, 200
BOX = (10.0, 51.35, 11.7, 52.05)
STATION, TOP, SHELTER = .14, .08, .10  # scatter of a station's raised wind, the same on a mountain top, and a common error of all stations below; chosen by us
TOP_FROM, TOP_ERROR = 150, .17  # m above the mean of the land 5 km around; error there when each mountain top is left out in turn (test summits20)


# ---- ground

def grids(folder):
    t, shape = from_origin(X0, Y1, R, R), (ROWS, COLS)
    z = np.full(shape, np.nan, np.float32)
    for p in glob.glob(folder + "/dem/*.tif"):
        b = np.full(shape, np.nan, np.float32)
        with rasterio.open(p) as s:
            reproject(s.read(1), b, src_transform=s.transform, src_crs=s.crs, dst_transform=t, dst_crs="EPSG:3035", resampling=Resampling.average, dst_nodata=np.nan)
        z = np.where(np.isnan(z), b, z)

    def cover(name):
        u = f"/vsicurl/https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_{name}_Map.tif"
        with rasterio.open(u) as s:
            a, st, c = s.read(1, out_shape=(s.height // 8, s.width // 8)), s.transform * s.transform.scale(8, 8), s.crs
        out = np.zeros((2, ROWS, COLS), np.float32)
        for o, k in zip(out, (10, 50)):  # trees, buildings
            reproject((a == k).astype(np.float32), o, src_transform=st, src_crs=c, dst_transform=t, dst_crs="EPSG:3035", resampling=Resampling.average)
        return out

    with ThreadPoolExecutor(5) as e:
        c = np.max(list(e.map(cover, [f"N{a}E{b:03d}" for a in (45, 48, 51, 54) for b in (3, 6, 9, 12, 15) if (a, b) != (54, 3)])), axis=0)
    np.savez(folder + "/ground.npz", z=np.nan_to_num(z), tree=c[0], built=c[1])


def ground(folder):
    a = np.load(folder + "/ground.npz")
    z = np.where(a["z"] > -50, a["z"], 0)
    km = lambda g, r: gaussian_filter(g, r * 5)
    f = {f"mean{r}": km(z, r) for r in (1, 5, 20)}
    return {"z": z, **f, "rough5": np.sqrt(km((z - f["mean5"]) ** 2, 5)), "tree1": km(a["tree"], 1), "tree5": km(a["tree"], 5), "built5": km(a["built"], 5), "mean3": km(z, 3)}


def features(folder, g, lon, lat, hub):
    x, y = W.to(3035, lon, lat)
    s, q = W.older(folder, *W.to(31467, lon, lat)), quwind(folder, x, y)
    o, k = W.at_hub(s, q, np.broadcast_to(np.asarray(hub, float), x.shape))
    at = lambda n, x=x, y=y: map_coordinates(g[n], [(Y1 - y) / R - .5, (x - X0) / R - .5], order=1, mode="nearest")
    f = pd.DataFrame({"x": x, "y": y, "older": o, "quwind": k, "z": at("z"), "m": np.log(o * k) / 2, "rat": np.log(k / o), "lh": np.log(np.broadcast_to(hub, x.shape) / 110),
                      "so": np.log(s[100] / s[50]), "sq": np.log(q[140] / q[100])})
    for r in (1, 5, 20):
        f[f"rel{r}"] = f.z - at(f"mean{r}")
    for n in ("rough5", "tree1", "tree5", "built5"):
        f[n] = at(n)
    f["up25"] = at("mean3", x - .87 * 25000, y - .5 * 25000) - f.z  # land 25 km to the west-southwest, where most wind comes from
    f["lspec"], f["age"] = np.log(SPEC / 380), AGE
    w = atlas(folder, lon, lat)
    heights = np.log(list(w))
    level = np.log(np.maximum(list(w.values()), .1))
    p = np.clip(np.searchsorted(heights, np.log(hub := np.broadcast_to(hub, x.shape))) - 1, 0, 2)
    i, u = np.arange(len(x)), (np.log(hub) - heights[p]) / (heights[p + 1] - heights[p])
    f["atlas"] = np.exp(level[p, i] * (1 - u) + level[p + 1, i] * u)
    f["gm"], f["gs"] = np.log(f.atlas) - f.m, level[2] - level[0]
    return f


def atlas(folder, lon, lat):
    """Global Wind Atlas at 50, 100, 150 and 200 m."""
    out = {}
    for h in (50, 100, 150, 200):
        with rasterio.open(f"{folder}/gwa_{h}.tif") as s:
            a, (c, r) = s.read(1), ~s.transform * (np.asarray(lon), np.asarray(lat))
        out[h] = map_coordinates(np.where(np.isfinite(a), a, 0), [r - .5, c - .5], order=1)
    return out


def quwind(folder, x, y):
    """As in windmaps.py, but towns, which QuWind100 leaves empty, take the nearest value."""
    i, j = np.round((y - 2680050) / 100).astype(int), np.round((x - 4030050) / 100).astype(int)
    a0, b0 = max(i.min() - 30, 0), max(j.min() - 30, 0)
    out = {}
    for h in (100, 120, 140):
        v = netcdf_file(f"{folder}/q{h}.nc", "r", mmap=True).variables
        a, k = (np.array(v[n].data[a0:i.max() + 30, b0:j.max() + 30], float) for n in ("A", "k"))
        ok = (a <= 50) & (k <= 50)
        n = distance_transform_edt(~ok, return_distances=False, return_indices=True)[:, np.clip(i - a0, 0, a.shape[0] - 1), np.clip(j - b0, 0, a.shape[1] - 1)]
        a, k = a[tuple(n)], k[tuple(n)]
        out[h], out[f"k{h}"] = a * W.gamma(1 + 1 / k), k
    return out


# ---- wind farms

def fed_in(job):
    path, ids = job
    out = pd.Series(dtype=float)
    with zipfile.ZipFile(path) as z:
        for n in z.namelist():
            if n.lower().endswith((".csv", ".txt")):
                for c in pd.read_csv(z.open(n), sep=";", dtype=str, chunksize=500000, encoding="utf-8-sig", encoding_errors="replace"):
                    c = c.rename(columns=str.lower).rename(columns={"eeg_mastr_nr": "id", "strommenge": "kwh"})
                    c = c[c.id.isin(ids)]
                    out = out.add(c.kwh.str.replace(",", ".").astype(float).groupby(c.id).sum(), fill_value=0)
    return out


def farms(folder, g):
    d = W.register(folder)
    x, y = W.to(3035, d.lon.values, d.lat.values)
    pairs = cKDTree(np.c_[x, y]).query_pairs(6000, output_type="ndarray")
    d["wake"] = np.clip(W._wake(x, y, d.rotor.values.astype(float), d.hub.values.astype(float), pairs), 0, .6) @ W.rose(folder)
    f = features(folder, g, d.lon.values, d.lat.values, d.hub.values)
    f["lspec"], f["age"] = np.log(d.spec.values / 380), 2024 - d.start.str[:4].astype(int).values
    d = pd.concat([d.reset_index(drop=True), f], axis=1)
    ids = set(d.eeg.dropna())
    e = {}
    for year in (2023, 2024, 2025):
        paths = glob.glob(f"{folder}/mov_*_{year}*.zip")
        with ThreadPoolExecutor(4) as ex:
            e[year] = d.eeg.map(pd.concat(list(ex.map(fed_in, [(p, ids) for p in paths]))).groupby(level=0).sum())
        e[year] = e[year].where((e[year] > 0) & (d.start < f"{year - 1}-12"))
    windy = {y: d.state.map(dict(zip(W.STATES, v))) for y, v in W.WINDY.items()}
    # no index by state was found for 2023: taken from the turbines themselves, which adds steadiness but no information on the level
    windy[2023] = windy[2024] * d.state.map((e[2023] / e[2024]).groupby(d.state).median())
    c = pd.DataFrame({y: e[y] / windy[y] * 100 / d.kw / 8766 for y in e})
    d["cf"] = c.median(axis=1).where((c.notna().sum(axis=1) >= 2) & (c.std(axis=1) / c.mean(axis=1) < .25))
    d = d[d.cf.between(.04, .6) & (d.start >= "1998") & (d.hub >= 50)].dropna(subset=ALL).copy()
    d["v"] = W.implied(W.table(), d, d.cf / W.NET_A)
    d = d[d.v.notna()]
    # one farm: up to 1.2 km from turbine to turbine, hubs of similar height
    p, step = cKDTree(d[["x", "y"]].values).query_pairs(1200, output_type="ndarray"), pd.cut(d.hub, [0, 75, 92, 112, 132, 152, 201], labels=False).values
    p = p[step[p[:, 0]] == step[p[:, 1]]]
    n = connected_components(coo_matrix((np.ones(len(p)), (p[:, 0], p[:, 1])), shape=(len(d),) * 2))[1]
    out = d.groupby(n)[ALL + ["x", "y", "hub", "older", "quwind", "atlas", "v"]].median()
    out["n"] = d.groupby(n).size()
    return out


# ---- the calculation

class Field:
    """t: wind farms, then weather stations (column station)."""

    def __init__(self, t):
        farm = t[~t.station]
        self.t, self.mu, self.sg = t, farm[ALL].mean().values, farm[ALL].std().values
        self.f, self.xy, self.r = self.scale(t), t[["x", "y"]].values / 1000, (np.log(t.v) - t.m).values
        self.b = np.diag([LEVEL**2] + [SLOPE**2] * len(ALL) + [.15**2])
        self.top = t.rel5.values > TOP_FROM
        self.low_station = (t.station.values & ~self.top).astype(float)
        self.noise = np.where(t.station, np.where(self.top, TOP, STATION) ** 2, P[6] ** 2 * (.3 + .7 / t.n.values))

    def scale(self, f):
        """The features, and last how far a place stands out above its surroundings."""
        return np.c_[np.clip((f[ALL].values - self.mu) / self.sg, -4, 4), np.clip(f.rel5.values - TOP_FROM, 0, 300) / 100]

    def like(self, xa, fa, xb, fb):
        d, line = cdist(xa, xb), lambda f: np.c_[np.ones(len(f)), f]
        return (P[0] ** 2 * np.exp(-d / P[1]) + P[2] ** 2 * np.exp(-d / P[3]) + P[4] ** 2 * np.exp(-.5 * cdist(fa[:, :-1], fb[:, :-1], "sqeuclidean") / P[5] ** 2)
                + line(fa) @ self.b @ line(fb).T)

    def fit(self, i):
        k = self.like(self.xy[i], self.f[i], self.xy[i], self.f[i]) + SHELTER**2 * np.outer(self.low_station[i], self.low_station[i])
        k[np.diag_indices(len(i))] += self.noise[i]
        self.i, self.low = i, np.linalg.cholesky(k)
        self.a = cho_solve((self.low, True), self.r[i])
        return self

    def at(self, f):
        """Wind speed and its margin (one standard deviation, as a share), without the errors of the level and of mountain tops."""
        x, a, m, s = f[["x", "y"]].values / 1000, self.scale(f), [], []
        for j in range(0, len(f), 4000):
            xx, aa = x[j:j + 4000], a[j:j + 4000]
            k = self.like(xx, aa, self.xy[self.i], self.f[self.i])
            line = np.c_[np.ones(len(aa)), aa]
            m.append(k @ self.a)
            s.append(np.sqrt(np.maximum(P[0] ** 2 + P[2] ** 2 + P[4] ** 2 + np.einsum("ij,jk,ik->i", line, self.b, line) - (solve_triangular(self.low, k.T, lower=True) ** 2).sum(0), 0)))
        return np.exp(np.concatenate(m) + f.m.values), np.concatenate(s)


def margin(s, f):
    return np.sqrt(s**2 + LEVEL_ERROR**2 + (TOP_ERROR * np.clip((f.rel5.values - TOP_FROM / 2) / (TOP_FROM / 2), 0, 1)) ** 2)


def score(e):
    return {"bias": round(100 * float(np.median(e)), 1), "typical": round(100 * float(np.median(abs(e))), 1), "rms": round(100 * float(np.sqrt((e**2).mean())), 1)}


def load(folder):
    return pd.concat([pd.read_pickle(folder + "/farms.pkl").assign(station=False), pd.read_pickle(folder + "/stations.pkl").assign(station=True)], ignore_index=True)


def test(folder, case):
    t = load(folder)
    f, x0 = Field(t), W.to(3035, *W.THALE)
    km = np.hypot(t.x - x0[0], t.y - x0[1]) / 1000
    kind = case.rstrip("0123456789")
    gap = float(case[len(kind):])
    if kind == "harz":
        pick = np.where(~t.station & (km < 100))[0]
    elif kind == "uplands":
        pick = np.random.default_rng(1).choice(np.where(~t.station & t.z.between(380, 700) & (t.y > 3000000))[0], 250, replace=False)
    elif kind == "high":
        pick = np.where(~t.station & (t.z > 650) & (t.y > 2900000))[0]
    else:
        pick = np.where(t.station & (f.top == (kind == "summits")))[0]
    block = (f.xy // 50).astype(int) @ [1000, 1]
    m, s = np.full(len(t), np.nan), np.full(len(t), np.nan)
    for b in np.unique(block[pick]):
        i = pick[block[pick] == b]
        d = cdist(f.xy, f.xy[i]).min(1)
        use = (d > gap) & ((d < 250) | (f.top & t.station.values))
        if kind == "stations":
            use &= ~t.station.values  # an independent check: farms alone against stations
        m[i], s[i] = f.fit(np.where(use)[0]).at(t.iloc[i])
    e = np.log(m / t.v).values[pick]
    out = {"left_out": len(pick), "nearest_used_km": gap, "new_map": score(e), "mean_of_both": score((t.m - np.log(t.v)).values[pick]), "older_map": score(np.log(t.older / t.v).values[pick]),
           "quwind": score(np.log(t.quwind / t.v).values[pick]), "global_wind_atlas": score(np.log(t.atlas / t.v).values[pick]), "within_one_margin_percent": round(100 * float((abs(e) < np.sqrt(s[pick] ** 2 + f.noise[pick])).mean()))}
    print(case, json.dumps(out))
    json.dump(out, open(f"{folder}/test_{case}.json", "w"))


def stations(folder, g):
    rows, heights = [], (10, 30, 50, 80, 100)
    for p in sorted(glob.glob(folder + "/stations/*_hist.zip")):
        with zipfile.ZipFile(p) as z:
            n = z.namelist()
            d = pd.read_csv(z.open(next(k for k in n if k.startswith("produkt"))), sep=";", skipinitialspace=True, na_values=[-999]).rename(columns=str.strip)
            m = pd.read_csv(z.open(next(k for k in n if k.startswith("Metadaten_Geraete_Windg") and k.endswith("txt"))), sep=";", skipinitialspace=True, encoding="latin1").rename(columns=str.strip)
        a = d.groupby(d.MESS_DATUM // 10**6).F.agg(["mean", "count"]).loc[2006:2025]
        a = a["mean"][a["count"] > 8000]
        m = m[pd.to_numeric(m.Bis_Datum, errors="coerce") >= 20060101]
        if len(a) < 8 or not len(m):
            continue
        lon, lat, h = (pd.to_numeric(m[next(c for c in m if c.startswith(k))], errors="coerce") for k in ("Geo. L", "Geo. B", "Geberh"))
        if np.ptp(lon) + np.ptp(lat) < .02 and h.max() < 1.6 * h.min() and lat.iloc[-1] > 48:  # not moved; without the Alps
            rows.append(dict(name=m.iloc[-1, 1], lon=lon.iloc[-1], lat=lat.iloc[-1], at_m=h.median(), measured=a.mean(), years=len(a)))
    s = pd.DataFrame(rows)
    x, y = W.to(31467, s.lon.values, s.lat.values)
    o = []
    for h in heights:
        with zipfile.ZipFile(f"{folder}/wind_wdat_geo_{h}m_BRD_200m.asc.zip") as z, z.open(next(n for n in z.namelist() if n.endswith(".asc"))) as q:
            for _ in range(6):
                q.readline()
            a = np.array(q.read().split(), np.float32).reshape(4400, 3250)[4399 - ((y - 5230000) // 200).astype(int), ((x - 3280000) // 200).astype(int)]
        o.append(np.where(a > 0, a / 10, np.nan))
    o = np.array(o)
    low = np.array([np.exp(np.interp(np.log(h), np.log(heights), np.log(o[:, i]))) for i, h in enumerate(s.at_m)])
    f = pd.concat([s, features(folder, g, s.lon.values, s.lat.values, 100.)], axis=1)
    grow = np.log(o[-1] / low) / np.log(100 / s.at_m)
    # above a mountain top the wind grows less with height, because the air is squeezed right over the ground; half is assumed
    f["v"] = s.measured * (100 / s.at_m) ** (grow * (1 - .5 * np.clip(f.rel5 / 200, 0, 1)))
    f["hub"], f["n"] = 100., 1
    return f.dropna(subset=ALL + ["v"])


def strange(f, a):
    """Distance of the terrain to the fifth most similar farm; large where no farm stands on such ground."""
    n = [ALL.index(k) for k in GROUND]
    return cKDTree(f.f[~f.t.station.values][:, n]).query(a[:, n], 5)[0][:, 4]


def draw(folder, out):
    os.makedirs(out, exist_ok=True)
    g, t = ground(folder), load(folder)
    x0 = W.to(3035, *W.THALE)
    f = Field(t)
    f.fit(np.where((np.hypot(t.x - x0[0], t.y - x0[1]) < 300000) | (t.station & f.top))[0])
    limit = np.quantile(strange(f, f.f[~t.station.values]), .99)
    (xa, xb), (ya, yb) = W.to(25832, np.array([BOX[0], BOX[2]]), np.array([BOX[1], BOX[3]]))
    xs, ys = np.arange(xa // 200 * 200 + 100, xb, 200), np.arange(yb // 200 * 200 - 100, ya, -200)
    e, n = (a.ravel() for a in np.meshgrid(xs, ys))
    lon, lat = W.to(4326, e, n, 25832)
    keep = {}
    for h in (100, 160, 199):  # few farms have hubs above 166 m, so 199 m is carried further up than the data reach
        q = features(folder, g, lon, lat, h)
        v, s = f.at(q)
        odd = strange(f, f.scale(q)) > limit
        s = margin(s, q)
        keep[h] = [a.reshape(len(ys), len(xs)) for a in (v, 100 * s, odd, np.exp(q.m.values), q.z.values)]
        with rasterio.open(f"{out}/harz-wind-{h}m.tif", "w", driver="GTiff", width=len(xs), height=len(ys), count=3, dtype="float32", crs="EPSG:25832", transform=from_origin(xs[0] - 100, ys[0] + 100, 200, 200), compress="deflate", predictor=3) as d:
            for i, (a, name) in enumerate(zip(keep[h][:3], ("mean wind m/s", "margin in percent (one standard deviation)", "1 = no wind farm on such ground, not reliable")), 1):
                d.write(a.astype("float32"), i)
                d.set_band_description(i, name)
            d.update_tags(source="Own calculation from wind maps of Deutscher Wetterdienst, output of wind farms (netztransparenz.de, Marktstammdatenregister), Copernicus DEM, ESA WorldCover")
    np.savez(out + "/fields.npz", xs=xs, ys=ys, **{f"{k}{h}": a for h, l in keep.items() for k, a in zip(("v", "s", "odd", "mean", "z"), l)})
    r = {"tests": {p[-1][5:-5]: json.load(open("/".join(p))) for p in (k.split("/") for k in sorted(glob.glob(folder + "/test_*.json")))}}
    st = t[t.station & (np.hypot(t.x - x0[0], t.y - x0[1]) < 100000)].copy()
    v, m = f.at(st)
    st = pd.DataFrame(dict(station=st.name, measured_at_m=st.at_m, measured=st.measured, years=st.years, raised_to_100m=st.v, new_map=v, margin_percent=100 * margin(m, st), older_map=st.older, quwind=st.quwind))
    r["stations_within_100_km"] = st.round(2).to_dict("records")
    rep = []
    for name, e, n, h, v in W.REPORTS:
        a = features(folder, g, *(np.array([k]) for k in W.to(4326, e, n, 25832)), h)
        rep.append(dict(site=name, height_m=h, report=v, new_map=round(float(f.at(a)[0][0]), 2), mean_of_both=round(float(np.exp(a.m[0])), 2)))
    r["reports"] = rep
    places = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../data/turbines.json")))["rules"]["landscape_protection_allowed"]["places_best_first"]
    r["places_near_allrode"] = {}
    for h in (160, 199):  # farms with hubs above 166 m are rare, so 199 m is carried further up than the data reach
        a = features(folder, g, np.array([p["lon"] for p in places]), np.array([p["lat"] for p in places]), float(h))
        v, s = f.at(a)
        r["places_near_allrode"][f"{h}_m"] = {"new_map": round(float(v.mean()), 2), "margin_percent": round(100 * float(margin(s, a).mean()), 1), "mean_of_both": round(float(np.exp(a.m).mean()), 2),
                                               "older_map": round(float(a.older.mean()), 2), "quwind": round(float(a.quwind.mean()), 2), "ground_without_wind_farm": int((strange(f, f.scale(a)) > limit).sum())}
    farm = ~t.station.values
    r["farms_used"], r["stations_used"], r["farms_within_100_km"] = int(farm[f.i].sum()), int((~farm[f.i]).sum()), int((farm & (np.hypot(t.x - x0[0], t.y - x0[1]) < 100000)).sum())
    json.dump(r, open(out + "/windfield.json", "w"), indent=1, ensure_ascii=False)
    print(json.dumps(r, ensure_ascii=False, indent=1))


TOWNS = [("Thale", 11.043, 51.751), ("Quedlinburg", 11.147, 51.789), ("Halberstadt", 11.047, 51.896), ("Wernigerode", 10.785, 51.834), ("Goslar", 10.429, 51.906), ("Nordhausen", 10.791, 51.505),
         ("Brocken", 10.6158, 51.7991), ("Allrode", 10.965, 51.675), ("Harzgerode", 11.143, 51.643), ("Braunlage", 10.611, 51.727), ("Osterode", 10.252, 51.728), ("Sangerhausen", 11.298, 51.473),
         ("Aschersleben", 11.461, 51.756), ("Clausthal", 10.336, 51.805)]


def picture(out):
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    from matplotlib.colors import BoundaryNorm, LightSource
    plt.rcParams.update({"font.size": 12, "font.family": "DejaVu Sans", "hatch.linewidth": .5, "hatch.color": "#444444"})
    a, r = np.load(out + "/fields.npz"), json.load(open(out + "/windfield.json"))["tests"]
    xs, ys, v, m, odd, z = a["xs"] / 1000, a["ys"] / 1000, a["v160"], a["s160"], a["odd160"], a["z160"]
    fig = plt.figure(figsize=(13, 15.4), dpi=150)
    grid = fig.add_gridspec(2, 2, height_ratios=(1.55, 1), width_ratios=(1.15, 1), hspace=.1, wspace=.24, left=.03, right=.97, top=.905, bottom=.075)
    shade = LightSource(315, 45).hillshade(gaussian_filter(z, 1), vert_exag=6, dx=200, dy=200)
    ext = (xs[0], xs[-1], ys[-1], ys[0])
    odd = gaussian_filter(odd.astype(float), 2)

    def base(ax, val, cmap, steps, title, names, size):
        i = ax.imshow(val, extent=ext, cmap=cmap, norm=BoundaryNorm(steps, 256, extend="both"))
        ax.imshow(shade, extent=ext, cmap="gray", alpha=.22, vmin=0, vmax=1)
        for n, lon, lat in TOWNS:
            if n in names:
                x, y = W.to(25832, lon, lat)
                ax.plot(x / 1000, y / 1000, "^" if n == "Brocken" else "o", ms=5, color="#191919", mec="white", mew=1)
                ax.annotate(n, (x / 1000, y / 1000), (6, 4), textcoords="offset points", fontsize=size, color="#191919", path_effects=[pe.withStroke(linewidth=2.5, foreground="white")])
        ax.set_xticks([])
        ax.set_yticks([])
        for q in ax.spines.values():
            q.set_visible(False)
        ax.set_title(title, loc="left", fontsize=14, weight="bold", color="#191919")
        return i

    import matplotlib.patheffects as pe
    ax = fig.add_subplot(grid[0, :])
    steps = np.arange(5.25, 8.01, .25)
    i = base(ax, v, "RdYlGn", steps, "Mean wind 160 m above ground, m/s", [t[0] for t in TOWNS], 12)
    c = ax.contour(xs, ys, gaussian_filter(v, 5), levels=[5.5, 6, 6.5, 7, 7.5], colors="#333333", linewidths=.6, alpha=.7)
    ax.clabel(c, fontsize=9, fmt="%.1f")
    ax.contourf(xs, ys, odd, levels=[.5, 2], colors="none", hatches=["////"])
    ax.plot([xs[0] + 4, xs[0] + 24], [ys[-1] + 3] * 2, color="#191919", lw=3)
    ax.text(xs[0] + 14, ys[-1] + 4, "20 km", ha="center", path_effects=[pe.withStroke(linewidth=2.5, foreground="white")])
    b = fig.colorbar(i, ax=ax, fraction=.025, pad=.01, ticks=[5.5, 6, 6.5, 7, 7.5, 8])
    b.outline.set_visible(False)
    ax = fig.add_subplot(grid[1, 0])
    i = base(ax, m, "Blues", [4, 5, 6, 7, 8, 10, 14, 18], "Margin of error, percent up or down", ("Thale", "Brocken", "Allrode", "Nordhausen", "Halberstadt", "Goslar"), 10)
    b = fig.colorbar(i, ax=ax, orientation="horizontal", fraction=.05, pad=.03)
    b.outline.set_visible(False)
    ax = fig.add_subplot(grid[1, 1])
    rows = [("Wind farms\nwithin 100 km", "harz20"), ("Wind farms in\nother uplands", "uplands20"), ("Weather\nstations", "stations20"), ("Mountain-top\nstations", "summits20")]
    for k, (n, key) in enumerate(rows):
        for j, (w, col) in enumerate((("new_map", "#008300"), ("mean_of_both", "#8a8a85"), ("older_map", "#b4b4ae"), ("quwind", "#d5d5d0"), ("global_wind_atlas", "#e8e8e4"))):
            e, y = r[key][w]["typical"], -k * 6 - j
            ax.barh(y, e, height=.86, color=col, label=("New map", "Mean of both official maps", "Older official map", "Newer official map (QuWind100)", "Global Wind Atlas")[j] if k == 0 else None)
            ax.text(e + .3, y, f"{e:.0f} %", va="center", fontsize=10.5, color="#191919", weight="bold" if j == 0 else "normal")
    ax.set_yticks([-k * 6 - 2 for k in range(4)], [f"{n}\n({r[k]['left_out']})" for n, k in rows], fontsize=10.5)
    ax.set_xlim(0, 23)
    ax.set_xticks([])
    ax.tick_params(length=0, colors="#444444")
    for q in ax.spines.values():
        q.set_visible(False)
    ax.set_title("Typical error at places left out", loc="left", fontsize=14, weight="bold", color="#191919")
    ax.legend(loc="upper center", bbox_to_anchor=(.36, 0), ncol=3, frameon=False, fontsize=9.5, handlelength=1)
    fig.suptitle("Wind over the Harz, corrected with wind farms and weather stations", x=.03, y=.982, ha="left", fontsize=20, weight="bold", color="#191919")
    fig.text(.03, .945, "Hatched: hardly any wind farm stands on such ground (steep valleys, high ridges, towns), so the value there is a rough guess.", fontsize=12, color="#555555")
    fig.text(.03, .012, "Own calculation, not an official map and no replacement for measurements on site. Sources: wind maps and stations Deutscher Wetterdienst; output netztransparenz.de; register\n"
             "Bundesnetzagentur; heights Copernicus DEM GLO-90 (© DLR e.V. 2010-2014, © Airbus Defence and Space GmbH 2014-2018); land cover © ESA\nWorldCover 2021; Global Wind Atlas 4 (DTU, CC BY 4.0).", fontsize=9, color="#666666")
    fig.savefig(out + "/harz-wind-map.png")


if __name__ == "__main__":
    if sys.argv[1] == "picture":
        picture(sys.argv[2])
        sys.exit()
    what, folder = sys.argv[1:3]
    if what == "prepare":
        if not os.path.exists(folder + "/ground.npz"):
            grids(folder)
        g = ground(folder)
        for name, make in (("farms", farms), ("stations", stations)):
            if not os.path.exists(f"{folder}/{name}.pkl"):
                t = make(folder, g)
                t.to_pickle(f"{folder}/{name}.pkl")
                print(len(t), name)
    elif what == "test":
        test(folder, sys.argv[3])
    else:
        draw(folder, sys.argv[3])
