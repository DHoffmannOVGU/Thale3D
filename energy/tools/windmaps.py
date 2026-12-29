"""Which of the two wind maps of the German weather service is closer to what wind turbines really deliver?

python windmaps.py <folder with the downloads> energy/data/windmaps.json [chart.png]     (needs numba, scipy, pandas, pyproj, matplotlib)

Downloads:
- wind.zip: bnetza_mastr_wind_raw.csv.zip of https://zenodo.org/records/14843222 (register of 9 February 2025)
- mov_<operator>_<year>.zip: "EEG-Zahlungen Bewegungsdaten" of the four grid operators, https://www.netztransparenz.de
- q100.nc, q120.nc, q140.nc: re_ff_mean_year_201902280000_l<height>.nc of QuWind100, unpacked, and
  wind_wdat_geo_{50,80,100}m_BRD_200m.asc.zip, weibull_kdat_geo_80m_BRD_200m.asc.zip: the older statistical wind field model,
  all from https://opendata.dwd.de/climate_environment/CDC/grids_germany/multi_annual/wind_parameters/
- ff_*.zip: hourly wind of the stations 03126, 00722, 02115, 01975 and 05856, same server

Two separate ways lead from output to wind speed at hub height:
A. electricity fed in during 2024 and 2025, divided by how windy the year was in that state, and a general power curve;
B. the yield of the first five years as a share of the certified reference yield of the type (in the register). The power curve
   drops out almost completely, and for older turbines the grid was hardly congested in those years.
Both take off the wind that turbines take from each other. Single turbines stay out of the repository.
"""
import glob
import json
import sys
import zipfile

import numba
import numpy as np
import pandas as pd
from pyproj import Transformer
from scipy.interpolate import RegularGridInterpolator
from scipy.io import netcdf_file
from scipy.spatial import cKDTree
from scipy.special import gamma

NET_A, NET_B = 0.85, 0.92  # share left after stand-still, cables, noise and bat limits, negative prices, congestion; assumed
THALE, NEAR = (11.04, 51.74), 60  # km
STATES = ["Baden-Württemberg", "Bayern", "Berlin", "Brandenburg", "Bremen", "Hamburg", "Hessen", "Mecklenburg-Vorpommern", "Niedersachsen",
          "Nordrhein-Westfalen", "Rheinland-Pfalz", "Saarland", "Sachsen", "Sachsen-Anhalt", "Schleswig-Holstein", "Thüringen"]
# yield of the year in percent of the 20 years before: anemos Windreport 2024 and 2025, table 1
WINDY = {2024: [104.9, 103.6, 103.6, 103.0, 100.7, 100.3, 102.5, 99.7, 101.6, 102.0, 101.8, 101.2, 104.2, 102.9, 100.4, 104.7],
         2025: [84.8, 80.7, 88.6, 90.0, 89.2, 89.7, 91.0, 90.2, 90.7, 91.7, 92.1, 94.8, 90.0, 90.4, 90.5, 89.5]}
# wind speed in published reports for wind farms: name, UTM 32 east, north, height in m, m/s
REPORTS = [("Quenstedt", 670046, 5732791, 149, 7.46), ("Förderstedt", 684408, 5750576, 166, 6.9),
           ("Pfiffelbach", 673972, 5661171, 166, 6.55), ("Kindelbrück", 644700, 5679000, 140, 6.57)]
SPEEDS, SPEC, MEAN, K = np.arange(.25, 30, .5), np.arange(150, 701, 10.), np.arange(3, 12.01, .1), np.arange(1.5, 2.81, .1)
to = lambda epsg, x, y, since=4326: Transformer.from_crs(since, epsg, always_xy=True).transform(x, y)


def table(cp=.44):
    """Capacity factor by specific power (W/m2), Weibull k and mean wind; the general curve of turbines.py."""
    def curve(spec):
        raw = lambda u: np.where((u < 3) | (u > 25), 0, np.minimum(.5 * 1.2 * cp * u**3 / spec, 1))
        g = np.linspace(-2, 2, 21)
        w = np.exp(-g * g / 2)
        return sum(a * raw(SPEEDS * (1 + .1 * q)) for a, q in zip(w / w.sum(), g))

    a = MEAN / gamma(1 + 1 / K)[:, None]
    p = np.exp(-((SPEEDS - .25) / a[..., None]) ** K[:, None, None]) - np.exp(-((SPEEDS + .25) / a[..., None]) ** K[:, None, None])
    return RegularGridInterpolator((SPEC, K, MEAN), np.einsum("kvs,cs->ckv", p, np.array([curve(s) for s in SPEC])))


def factor(t, spec, k, v):
    return t((np.clip(spec, 150, 700), np.clip(k, 1.5, 2.8), np.clip(v, 3, 12)))


def implied(t, d, cf):
    """Mean wind at hub height, without the wake of the neighbours, that gives the capacity factor cf."""
    g = np.array([factor(t, d.spec.values, np.full(len(d), 2.), np.full(len(d), v)) for v in MEAN])
    out = [np.interp(c, g[:, i], MEAN) if g[0, i] < c < g[-1, i] else np.nan for i, c in enumerate(np.asarray(cf, float))]
    return np.array(out) / (1 - d.wake.values)


def register(folder):
    names = dict(EegMastrNummer="eeg", Bruttoleistung="kw", Nabenhoehe="hub", Rotordurchmesser="rotor", Laengengrad="lon", Breitengrad="lat", Bundesland="state",
                 Landkreis="county", Gemeinde="muni", Inbetriebnahmedatum="start", DatumEndgueltigeStilllegung="end", EinheitBetriebsstatus="status",
                 VerhaeltnisReferenzertragErtrag5Jahre="five", Lage="where")
    d = pd.read_csv(folder + "/wind.zip", compression="zip", usecols=list(names), low_memory=False).rename(columns=names)
    d = d[(d["where"] == "Windkraft an Land") & d.lat.between(47, 55.2) & d.lon.between(5.5, 15.3) & (d.status != "In Planung")]
    d = d[(d.start < "2024-07-01") & ~(d.end < "2025-01-01") & d.rotor.between(15, 200) & d.hub.between(20, 200) & (d.kw >= 50)].copy()
    d["spec"] = d.kw * 1000 / (np.pi * d.rotor**2 / 4)
    return d


def fed_in(folder, ids):
    out = {}
    for p in glob.glob(folder + "/mov_*_20??.zip"):
        year = out.setdefault(int(p[-8:-4]), pd.Series(dtype=float))
        with zipfile.ZipFile(p) as z:
            for n in z.namelist():
                if n.lower().endswith(".csv"):
                    for c in pd.read_csv(z.open(n), sep=";", dtype=str, chunksize=500000, encoding="utf-8-sig", encoding_errors="replace"):
                        c = c.rename(columns=str.lower).rename(columns={"eeg_mastr_nr": "id", "strommenge": "kwh"})  # the operators spell and order the columns differently
                        c = c[c.id.isin(ids)]
                        year = year.add(c.kwh.str.replace(",", ".").astype(float).groupby(c.id).sum(), fill_value=0)
        out[int(p[-8:-4])] = year
    return out


def older(folder, x, y, near=0):
    """Older map at points in Gauss-Krueger zone 3: 50, 80 and 100 m, and k at 80 m; near: median of so many cells around."""
    out = {}
    for name, f, by in ((50, "wind_wdat_geo_50m", 10), (80, "wind_wdat_geo_80m", 10), (100, "wind_wdat_geo_100m", 10), ("k", "weibull_kdat_geo_80m", 1000)):
        with zipfile.ZipFile(f"{folder}/{f}_BRD_200m.asc.zip") as z, z.open(next(n for n in z.namelist() if n.endswith(".asc"))) as g:
            for _ in range(6):
                g.readline()
            a = np.array(g.read().split(), np.float32).reshape(4400, 3250)
        r, c = 4399 - ((np.asarray(y) - 5230000) // 200).astype(int), ((np.asarray(x) - 3280000) // 200).astype(int)
        ok = (r > near) & (c > near) & (r < 4399 - near) & (c < 3249 - near)
        v = np.array([np.median(a[i - near:i + near + 1, j - near:j + near + 1]) if o else -1 for i, j, o in zip(r, c, ok)])
        out[name] = np.where(v > 0, v / by, np.nan)
    return out


def quwind(folder, x, y, near=0):
    """QuWind100 at points in EPSG:3035: mean and k at 100, 120 and 140 m."""
    out = {}
    i, j = np.round((np.asarray(y) - 2680050) / 100).astype(int), np.round((np.asarray(x) - 4030050) / 100).astype(int)
    for h in (100, 120, 140):
        v = netcdf_file(f"{folder}/q{h}.nc", "r", mmap=True).variables
        pick = lambda n: np.array([np.nanmedian(np.where(w > 50, np.nan, w)) if (w <= 50).any() else np.nan for w in
                                   (v[n].data[max(a - near, 0):a + near + 1, max(b - near, 0):b + near + 1].astype(float) for a, b in zip(i, j)) if w.size])
        a, k = pick("A"), pick("k")
        out[h], out[f"k{h}"] = a * gamma(1 + 1 / k), k
    return out


def at_hub(s, q, h):
    up = lambda a, b, ha, hb: a * (h / ha) ** (np.log(b / a) / np.log(hb / ha))
    return (np.where(h <= 80, up(s[50], s[80], 50, 80), up(s[80], s[100], 80, 100)),
            np.where(h <= 120, up(q[100], q[120], 100, 120), up(q[120], q[140], 120, 140)))


def rose(folder):
    out = np.zeros(36)
    for p in glob.glob(folder + "/ff_*.zip"):
        with zipfile.ZipFile(p) as z:
            d = pd.read_csv(z.open(next(n for n in z.namelist() if n.startswith("produkt"))), sep=";", skipinitialspace=True, na_values=[-999])
        d.columns = [c.strip() for c in d.columns]
        d = d[(d.MESS_DATUM // 10**6 >= 2005) & (d.F > d.F.median()) & d.D.between(1, 360)]
        n = np.bincount((d.D / 10).round().astype(int) % 36, minlength=36)
        out += n / n.sum()
    return out / out.sum()


@numba.njit
def _wake(x, y, rot, hub, pairs):
    """Loss of wind speed for 36 directions (Jensen, thrust 0.8, widening 0.06)."""
    out = np.zeros((len(x), 36))
    for q in range(len(pairs)):
        for a, b in ((pairs[q, 0], pairs[q, 1]), (pairs[q, 1], pairs[q, 0])):
            dx, dy = x[a] - x[b], y[a] - y[b]
            for t in range(36):
                ux, uy = -np.sin(t * np.pi / 18), -np.cos(t * np.pi / 18)
                along = dx * ux + dy * uy
                if along <= rot[b]:
                    continue
                r, own = rot[b] / 2 + .06 * along, rot[a] / 2
                off = np.sqrt((dx * uy - dy * ux) ** 2 + (hub[a] - hub[b]) ** 2)
                if off >= r + own:
                    continue
                share = 1. if off <= abs(r - own) else min(1., (r + own - off) / (2 * min(r, own)))
                if own > r:
                    share *= (r / own) ** 2
                out[a, t] += ((1 - np.sqrt(.2)) * (rot[b] / 2 / r) ** 2 * share) ** 2
    return np.sqrt(out)


def turbines(folder):
    d = register(folder)
    x, y = to(3035, d.lon.values, d.lat.values)
    pairs = cKDTree(np.c_[x, y]).query_pairs(6000, output_type="ndarray")
    d["wake"] = np.clip(_wake(x, y, d.rotor.values.astype(float), d.hub.values.astype(float), pairs), 0, .6) @ rose(folder)
    s, q, h = older(folder, *to(31467, d.lon.values, d.lat.values)), quwind(folder, x, y), d.hub.values
    d["older"], d["quwind"] = at_hub(s, q, h)
    kq = np.where(h < 110, q["k100"], np.where(h < 130, q["k120"], q["k140"]))
    years = [d.eeg.map(e) / d.state.map(dict(zip(STATES, WINDY[y]))) * 100 for y, e in fed_in(folder, set(d.eeg.dropna())).items()]
    d["cf"] = pd.concat([e.where(e > 0) for e in years], axis=1).mean(axis=1) / d.kw / 8766
    t = table()
    for m, k in (("older", s["k"]), ("quwind", kq)):
        ok = d[m].notna() & ~np.isnan(k)
        d.loc[ok, "left_" + m] = d.cf[ok] / factor(t, d.spec[ok].values, k[ok], (d[m] * (1 - d.wake))[ok].values)
    d = d[d.cf.between(.04, .6) & d.older.notna() & d.quwind.notna() & (d.start >= "2000")].copy()
    d["a"] = implied(t, d, d.cf / NET_A)
    # reference site: 5.5 m/s at 30 m with a logarithmic profile until 2016, 6.45 m/s at 100 m with exponent 0.25 since 2017
    ref = np.where(d.start < "2017", 5.5 * np.log(d.hub / .1) / np.log(300), 6.45 * (d.hub / 100) ** .25)
    # round figures are often entries by hand, not measurements
    five = d.five.where(d.five.between(35, 140) & ~d.five.isin([50, 60, 70, 75, 77.5, 80, 82.5, 85, 90, 100]))
    d["b"] = implied(t, d, five / 100 * factor(t, d.spec.values, np.full(len(d), 2.), ref) / NET_B)
    e, n = to(25832, d.lon.values, d.lat.values)
    e0, n0 = to(25832, *THALE)
    d["km"] = np.hypot(e - e0, n - n0) / 1000
    return d


def summary(d):
    r = {"turbines": len(d), "hub_m": round(d.hub.median()), "older_map": d.older.median(), "quwind": d.quwind.median(), "from_output": d.a.median(), "from_five_years": d.b.median(),
         "turbines_with_five_years": int(d.b.notna().sum())}
    for w, c in (("output", "a"), ("five_years", "b")):
        t = d[d[c].notna()]
        r["against_" + w] = {m: round(float((t[m] / t[c]).median() - 1) * 100) for m in ("older", "quwind")}
        r["against_" + w]["mean_of_both"] = round(float(((t.older + t.quwind) / 2 / t[c]).median() - 1) * 100)
    r["output_of_what_the_map_promises_percent"] = {m: round(float(d["left_" + m].median()) * 100) for m in ("older", "quwind")}
    return {k: round(float(v), 2) if isinstance(v, float) else v for k, v in r.items()}


def chart(out, path):
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    plt.rcParams.update({"font.size": 12, "font.family": "DejaVu Sans"})
    rows = [(f"Turbines {k} m high (hub)\n{v['turbines']} within {NEAR} km of Thale", v["older_map"], v["quwind"], sorted((v["from_output"], v["from_five_years"]))) for k, v in out["near_thale_by_hub_height"].items()]
    rows += [(f"Wind farm report {r['site']}\n{r['height_m']} m, {r['km']} km from Thale", r["older_map"], r["quwind"], (r["report"], r["report"])) for r in out["reports"]]
    fig, ax = plt.subplots(figsize=(11, 7.2), dpi=170)
    for i, (_, s, q, (lo, hi)) in enumerate(rows):
        y = -i - (.5 if i > 2 else 0)
        ax.plot([s, q], [y, y], color="#dddddd", lw=2, zorder=1)
        if hi > lo:
            ax.plot([lo, hi], [y, y], color="#00b894", lw=9, solid_capstyle="round", zorder=2)
        else:
            ax.scatter(lo, y, s=110, marker="D", color="#00b894", edgecolor="white", linewidth=2, zorder=3)
        for v, c in ((s, "#257de0"), (q, "#f47230")):
            ax.scatter(v, y, s=130, color=c, edgecolor="white", linewidth=2, zorder=3)
            ax.annotate(f"{v:.1f}", (v, y), (0, 10), textcoords="offset points", ha="center", color="#666666", fontsize=11)
        ax.annotate(f"{lo:.1f} to {hi:.1f}" if f"{lo:.1f}" != f"{hi:.1f}" else f"{lo:.1f}", ((lo + hi) / 2, y), (0, 10), textcoords="offset points", ha="center", color="#191919", weight="bold")
    ax.set_yticks([-i - (.5 if i > 2 else 0) for i in range(len(rows))], [r[0] for r in rows])
    ax.set_ylim(-len(rows) + .1, 1.1)
    ax.set_xlim(4.8, 9.3)
    ax.set_xlabel("Mean wind speed at hub height, m/s", color="#666666")
    ax.grid(axis="x", color="#eeeeee")
    ax.set_axisbelow(True)
    ax.tick_params(length=0, colors="#444444")
    for s in ax.spines.values():
        s.set_visible(False)
    for x, c, t in ((5.0, "#257de0", "Older map (1981-2000)"), (6.4, "#00b894", "Real output or wind report"), (8.0, "#f47230", "QuWind100 (1981-2010)")):
        ax.scatter(x, .8, s=110, color=c)
        ax.text(x + .08, .8, t, va="center", color="#191919")
    fig.suptitle("The real wind around Thale lies between the two official maps", x=.02, ha="left", fontsize=16, weight="bold", color="#191919")
    fig.text(.02, .012, "Wind maps: Deutscher Wetterdienst. Output: accounts of the four grid operators 2024 and 2025 (netztransparenz.de), register: Bundesnetzagentur. Own calculation.", fontsize=8.5, color="#666666")
    fig.tight_layout(rect=(0, .025, 1, .97))
    fig.savefig(path)


def main(folder, path, picture=None):
    d = turbines(folder)
    tall, near = d[d.hub.between(95, 170)], d[(d.km < NEAR) & d.hub.between(90, 170)]
    out = {"near_thale": summary(near), "near_thale_by_hub_height": {f"{a} to {b}": summary(near[near.hub.between(a, b, inclusive="left")]) for a, b in ((90, 110), (110, 145), (145, 171))},
           "germany": summary(tall), "states": {s: summary(g) for s, g in tall.groupby("state") if len(g) >= 100}}
    # how far other assumptions move the answer from output near Thale
    out["if_assumed_otherwise"] = {}
    for name, net, cp in (("few losses", .92, .44), ("many losses", .72, .44), ("weaker turbines", .85, .40), ("stronger turbines", .85, .47)):
        v = implied(table(cp), near, near.cf / net)
        out["if_assumed_otherwise"][name] = {"share_left": net, "best_power_coefficient": cp, "older_percent": round(float(np.nanmedian(near.older / v) - 1) * 100), "quwind_percent": round(float(np.nanmedian(near.quwind / v) - 1) * 100)}
    e, n = np.array([r[1] for r in REPORTS]), np.array([r[2] for r in REPORTS])
    s, q = at_hub(older(folder, *to(31467, e, n, 25832), 2), quwind(folder, *to(3035, e, n, 25832), 5), np.array([float(r[3]) for r in REPORTS]))
    e0, n0 = to(25832, *THALE)
    out["reports"] = [{"site": r[0], "height_m": r[3], "report": r[4], "older_map": round(float(a), 2), "quwind": round(float(b), 2), "km": round(float(np.hypot(r[1] - e0, r[2] - n0) / 1000))} for r, a, b in zip(REPORTS, s, q)]
    json.dump(out, open(path, "w"), indent=1, ensure_ascii=False)
    print(json.dumps({k: v for k, v in out.items() if k != "states"}, ensure_ascii=False))
    if picture:
        chart(out, picture)


if __name__ == "__main__":
    main(*sys.argv[1:])
