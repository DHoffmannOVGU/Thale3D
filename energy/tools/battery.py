"""Would a large battery, together with a solar park owned by the town, serve Thale well?

python battery.py fetch            hourly prices (smard.de) and the sun at Leipzig and Braunschweig into ENERGY_DATA
python battery.py <output.json>    the study; needs met.pkl from weather.py and the packages of balance.py, and scipy

Two questions, two calculations:
1. How much of the need is covered at the moment it arises, night and winter included? Battery run for the town: it takes
   what the town cannot use and gives it back as soon as it is needed. Measured hours of 2010 to 2021, as in balance.py.
2. What does it earn? Battery run for the money: a linear program buys, sells and stores at the day-ahead price of every
   hour, month by month. Prices and sun of the same hours, 2023 to November 2026.
All assumptions are in the block below; results and limits are in energy/README.md, "Battery and a solar park of the town".
"""
import io
import json
import os
import sys
import time
import urllib.request
import zipfile

import numpy as np
import pandas as pd
import scipy.sparse as sp
from scipy.optimize import linprog

import balance

DATA = balance.DATA
ROOF, PARK = 12.8, 25.6  # GWh a year of the solar systems of early 2025, as in balance.py
YIELD = 1000  # kWh a year for each kWp of a new park, as in the town's heat plan
CAP = 0.7  # new solar parks may feed in 70 % of their power (EEG 2027)
EFF = 0.95  # each way, 90 % for both
HOURS = 4  # MWh for each MW
WEAR = 5  # EUR per MWh taken out: keeps the battery from working for next to nothing
# cost: middle, low, high
PARK_EUR = (600, 500, 800)  # per kWp, parks over 10 MWp
PARK_RUN = 13.3  # EUR per kWp and year, lease included
BAT_EUR = (250, 180, 330)  # per kWh, with grid connection
BAT_RUN = 0.02  # of the investment, a year
REAL_RATE = 0.035
PARK_LIFE, BAT_LIFE, BAT_LEFT = 30, 15, 0.85  # years; mean share of the capacity over its life
PARK_FADE = 0.965  # mean yield over 30 years at 0.25 % less each year
SUN = {"02932": 0.9155, "00662": 0.9604}  # Leipzig, Braunschweig; factor to Harzgerode from the common hours 2020 to 2023
PERIODS = {"2023": ("2023-01", "2023-12"), "2024": ("2024-01", "2024-12"), "2025": ("2025-01", "2025-12"), "Dec 2025 to Nov 2026": ("2025-12", "2026-11")}


def get(url):
    for i in range(5):
        try:
            return urllib.request.urlopen(url, timeout=60).read()
        except OSError:
            if i == 4:
                raise
            time.sleep(2**i)


def fetch():
    base = "https://www.smard.de/app/chart_data/4169/DE-LU/"
    out = {}
    for t in json.loads(get(base + "index_hour.json"))["timestamps"]:
        if t >= 1671000000000:  # December 2022
            out.update(json.loads(get(f"{base}4169_DE-LU_hour_{t}.json"))["series"])
    with open(DATA + "prices.json", "w") as f:
        json.dump(sorted(out.items()), f)
    for s in SUN:
        url = f"https://opendata.dwd.de/climate_environment/CDC/observations_germany/climate/hourly/solar/stundenwerte_ST_{s}_row.zip"
        with open(DATA + f"sun_{s}.zip", "wb") as f:
            f.write(get(url))


def prices():
    with open(DATA + "prices.json") as f:
        return pd.Series({pd.Timestamp(t, unit="ms"): v for t, v in json.load(f)}, dtype=float)


def sun(station):
    """Hourly sun in UTC. The files count hours by the sun, so the running total is read off at full UTC hours."""
    z = zipfile.ZipFile(DATA + f"sun_{station}.zip")
    name = next(n for n in z.namelist() if n.startswith("produkt"))
    q = pd.read_csv(io.BytesIO(z.read(name)), sep=";", skipinitialspace=True, na_values=[-999])
    q.columns = [c.strip() for c in q.columns]
    q = q[q.MESS_DATUM.astype(str).str[:4].astype(int) >= 2019]
    ends = pd.to_datetime(q.MESS_DATUM.astype(str), format="%Y%m%d%H:%M").values.astype("datetime64[m]").astype(float)
    index = pd.date_range("2020-01-01", "2026-11-30 23:00", freq="h")
    x = index.values.astype("datetime64[m]").astype(float)
    h = pd.DataFrame(index=index)
    for col, field in (("ghi", "FG_LBERG"), ("dhi", "FD_LBERG")):
        v = q[field].values * 1e4 / 3600  # J/cm2 to W/m2
        ok = np.isfinite(v)
        r = np.diff(np.interp(np.append(x, x[-1] + 60), ends, np.cumsum(np.where(ok, v, 0))))
        r[np.interp(x + 30, ends, (~ok).astype(float)) > 0] = np.nan
        s = pd.Series(r * SUN[station], index)
        h[col] = s.fillna(s.groupby(index.hour).transform(lambda g: g.rolling(11, center=True, min_periods=1).mean()))
        h.attrs[col] = int(np.isnan(r).sum())
    return h


# ---- 1. for the town
def serve(load, gen, mwh, mw=None):
    """Hourly delivery at the moment it is needed. As balance.run, but with a limit for the power."""
    mw = mwh / HOURS if mw is None else mw
    level, got = mwh / 2, np.minimum(load, gen)
    out = np.zeros(len(load))
    for i, x in enumerate(gen - load):
        if x > 0:
            level = min(mwh, level + min(x, mw) * EFF)
        elif level > 0:
            out[i] = min(level * EFF, -x, mw)
            level -= out[i] / EFF
    return got + out, out


# ---- 2. for the money
def trade(price, park, mwh, mw, limit):
    """Best use of battery and park for one month. Returns grid exchange (positive: fed in), battery output."""
    n = len(price)
    one, zero = sp.identity(n, format="csr"), sp.csr_matrix((n, n))
    # variables: from the grid, park to battery, battery to grid, park to grid, level
    c = np.concatenate([price, np.zeros(n), WEAR - price, -price, np.zeros(n)])
    before = sp.diags([np.ones(n - 1)], [-1], shape=(n, n), format="csr")  # starts empty, so no energy appears between two blocks
    eq = sp.hstack([-EFF * one, -EFF * one, one / EFF, zero, one - before])
    ub = sp.vstack([
        sp.hstack([zero, one, zero, one, zero]),  # not more than the park gives; the rest is switched off
        sp.hstack([one, one, one, zero, zero]),  # power of the battery
        sp.hstack([zero, zero, one, one, zero]),  # power of the connection
    ])
    r = linprog(c, A_ub=ub, b_ub=np.concatenate([park, np.full(n, mw), np.full(n, limit)]), A_eq=eq, b_eq=np.zeros(n),
                bounds=[(0, None)] * (4 * n) + [(0, mwh)] * n, method="highs")
    assert r.status == 0, r.message
    grid, store, out, sell, _ = r.x.reshape(5, n)
    return out + sell - grid, out


def earn(price, park, mwp, mwh, mw=None, hold=None):
    """Whole period, month by month. The park may feed in 70 % of its power; a battery alone brings its own connection."""
    mw = mwh / HOURS if mw is None else mw
    limit = max(CAP * mwp, mw)
    net, out = np.zeros(len(price)), np.zeros(len(price))
    block = price.index.to_period(hold or "M")
    for m in block.unique():
        k = np.asarray(block == m)
        net[k], out[k] = trade(price.values[k], park[k], mwh, mw, limit)
    return net, out


def annuity(rate, years):
    return rate / (1 - (1 + rate) ** -years)


def yearly(mwp, mwh, rank=0):
    """Cost a year in million EUR; rank 0 middle, 1 low, 2 high."""
    park = mwp * 1000 * (PARK_EUR[rank] * annuity(REAL_RATE, PARK_LIFE) + PARK_RUN)
    bat = mwh * 1000 * BAT_EUR[rank] * (annuity(REAL_RATE, BAT_LIFE) + BAT_RUN)
    return park / 1e6, bat / 1e6


def town():
    h = balance.weather()
    n = len(balance.YEARS)
    load = balance.need(h.index)
    roof = sum(w * balance.solar(h, t, a) for w, t, a in ((0.5, 30, 180), (0.25, 25, 90), (0.25, 25, 270)))
    flat = balance.solar(h, 20, 180)
    steep = balance.solar(h, 65, 180)
    turbine, _ = balance.wind(h)
    scale = lambda x, gwh: x / (x.sum() / n) * gwh * 1000
    unit = scale(flat, YIELD / 1000)  # MWh in the hour for each MWp
    now = scale(roof, ROOF) + scale(flat, PARK)
    winter = np.isin(h.index.month, (11, 12, 1, 2))
    night = flat <= 0
    m = h.index.month.values
    months = lambda x: [round(x[m == k].sum() / n / 1000, 2) for k in range(1, 13)]
    share = lambda got, k=slice(None): round(100 * got[k].sum() / load[k].sum(), 1)

    def case(gen, mwh, mw=None):
        got, out = serve(load, gen, mwh, mw)
        return {
            "covered": share(got), "winter": share(got, winter), "summer": share(got, ~winter), "night": share(got, night), "winter_night": share(got, winter & night), "summer_night": share(got, ~winter & night),
            "december": share(got, h.index.month == 12), "supply_gwh": round(gen.sum() / n / 1000, 1), "from_battery_gwh": round(out.sum() / n / 1000, 2),
            "unused_gwh": round((gen.sum() - got.sum()) / n / 1000, 1), "bought_gwh": round((load - got).sum() / n / 1000, 1),
            "direct_by_month": months(np.minimum(load, gen)), "battery_by_month": months(out),
        }

    res = {"grid": {}, "other": {}}
    for mwp in (0, 20, 40, 80, 120):
        # the feed-in cap of 70 % is left out here: the battery beside the park can take what is above it
        for mwh in (0, 50, 100, 200, 400):
            res["grid"][f"{mwp} MWp, {mwh} MWh"] = case(now + unit * mwp, mwh)
    for name, gen in {
        "40 MWp at 65 degrees": now + scale(steep, YIELD / 1000 * steep.sum() / flat.sum()) * 40,
        "6 turbines, no new park": now + scale(turbine, 43.2),
        "40 MWp and 6 turbines": now + unit * 40 + scale(turbine, 43.2),
        "all sensible roofs, no new park": scale(roof, 92.2) + scale(flat, PARK),
        "all sensible roofs and 40 MWp": scale(roof, 92.2) + scale(flat, PARK) + unit * 40,
    }.items():
        for mwh in (0, 100):
            res["other"][f"{name}, {mwh} MWh"] = case(gen, mwh)
    res["longest_wait"] = longest(load, now + unit * 40, 100)
    res["need_night_gwh"] = round(load[night].sum() / n / 1000, 1)
    res["need_winter_gwh"] = round(load[winter].sum() / n / 1000, 1)
    res["night_mwh_mean"] = round(load[night].sum() / n / 365.25)
    res["check_no_power_limit"] = round(100 * balance.run(load, now, 100), 1)
    res["by_year_40_100"] = {int(y): round(100 * serve(load[h.index.year == y], (now + unit * 40)[h.index.year == y], 100)[0].sum() / load[h.index.year == y].sum(), 1) for y in balance.YEARS}
    res["need_by_month"] = months(load)
    gap = serve(load, now + unit * 40, 100)[0]
    res["winter_gap_gwh_40_100"] = round((load - gap)[winter].sum() / n / 1000, 1)
    other = np.full(len(load), load.mean())  # the same need, even day and night
    res["even_need_40_100"] = round(100 * serve(other, now + unit * 40, 100)[0].sum() / other.sum(), 1)
    half = load * 0 + np.where((h.index.hour >= 5) & (h.index.hour < 20), 1.3, 0.5)
    half *= load.sum() / half.sum()
    res["day_need_40_100"] = round(100 * serve(half, now + unit * 40, 100)[0].sum() / half.sum(), 1)
    return res


def longest(load, gen, mwh):
    """How long the battery stays empty at most, in days."""
    got, _ = serve(load, gen, mwh)
    short = got.reshape(-1)[: len(got) // 24 * 24].reshape(-1, 24).sum(1) < 0.5 * load[: len(load) // 24 * 24].reshape(-1, 24).sum(1)
    best = run = 0
    for s in short:
        run = run + 1 if s else 0
        best = max(best, run)
    return best


def market():
    p = prices()
    res = {"price": {}, "battery": {}, "both": {}, "checks": {}}  # both: million EUR a year, new and as the mean over the life
    ref = balance.weather()
    k = YIELD / (balance.solar(ref, 20, 180).sum() / len(balance.YEARS))
    suns = {}
    for s in SUN:
        h = sun(s)
        suns[s] = pd.Series(balance.solar(h, 20, 180) * k, h.index)
    for name, (a, b) in PERIODS.items():
        q = p[a:b].copy()
        q = q[~q.index.duplicated()].asfreq("h").interpolate()
        u = suns["02932"].reindex(q.index).values
        w = suns["00662"].reindex(q.index).values
        day = q.resample("D").apply(lambda x: x.nlargest(HOURS).mean() - x.nsmallest(HOURS).mean())
        winter = np.isin(q.index.month, (11, 12, 1, 2))
        month = q.index.month.values
        money = lambda net, z=slice(None): float((net * q.values)[z].sum() / 1e6)
        alone, out = earn(q, u * 0, 0, 100)
        res["price"][name] = {
            "mean": round(q.mean(), 1), "spread_4h": round(day.mean(), 1), "spread_4h_winter": round(day[day.index.month.isin((11, 12, 1, 2))].mean(), 1),
            "negative_hours": int((q < 0).sum()), "park_kwh_per_kwp": round(u.sum()), "park_eur_per_mwh": round((u * q.values).sum() / u.sum(), 1),
        }
        res["battery"][name] = {
            "eur_per_kwh_year": round(money(alone) * 10, 1), "winter_share": round(100 * money(alone, winter) / money(alone)), "full_cycles": round(out.sum() / EFF / 100),
            "by_month_meur": [round(money(alone, month == m), 2) for m in range(1, 13)],
            "2 h": round(money(earn(q, u * 0, 0, 100, 50)[0]) * 10, 1), "8 h": round(money(earn(q, u * 0, 0, 100, 12.5)[0]) * 10, 1),
            "one day at a time": round(money(earn(q, u * 0, 0, 100, hold="D")[0]) * 10, 1),
        }
        for mwp in (0, 20, 40, 80, 120):
            for mwh in (0, 50, 100, 200, 400):
                new = money(u * 0 if not mwp and not mwh else earn(q, u * mwp, mwp, mwh)[0])
                first = new if not mwh else first  # the park without a battery
                aged = first * PARK_FADE + (new - first) * BAT_LEFT
                res["both"].setdefault(f"{mwp} MWp, {mwh} MWh", {})[name] = [round(new, 2), round(aged, 2)]
        res["checks"][name] = {"park_at_braunschweig_eur_per_mwh": round((w * q.values).sum() / w.sum(), 1), "40 MWp, 100 MWh at Braunschweig": round(money(earn(q, w * 40, 40, 100)[0]), 2)}
        # what the town would see of it, when the battery follows the price
        balance.YEARS = sorted(set(q.index.year))
        load = pd.Series(balance.need(q.index), q.index).values
        now = u * (ROOF + PARK)  # all of early 2025 at the slope of a park
        net, _ = earn(q, u * 40, 40, 100)
        grid, _ = earn(q, u * 40, 40, 0)
        cover = lambda x: round(100 * np.clip(np.minimum(load, np.maximum(0, now + x)), 0, None).sum() / load.sum(), 1)
        res["checks"][name]["covered_when_run_for_the_price"] = cover(net)
        res["checks"][name]["covered_without_battery"] = cover(grid)
        res["checks"][name]["covered_when_run_for_the_town"] = round(100 * serve(load, now + u * 40, 100)[0].sum() / load.sum(), 1)
        steer = serve_net(load, now, u * 40, 100)
        first = money(u * 40 * PARK_FADE)
        res["checks"][name]["income_when_run_for_the_town"] = round(first + (money(steer) - money(u * 40)) * BAT_LEFT, 2)
        balance.YEARS = range(2010, 2022)
    res["cost_meur_a_year"] = {f"{a} MWp, {b} MWh": {r: [round(v, 2) for v in yearly(a, b, i)] for i, r in enumerate(("middle", "low", "high"))} for a in (0, 20, 40, 80, 120) for b in (0, 50, 100, 200, 400)}
    res["battery_cost_eur_per_kwh_year"] = {r: round(yearly(0, 100, i)[1] * 10, 1) for i, r in enumerate(("middle", "low", "high"))}
    res["park_cost_eur_per_mwh"] = {r: round(yearly(1, 0, i)[0] * 1e6 / (YIELD * PARK_FADE), 1) for i, r in enumerate(("middle", "low", "high"))}
    return res


def serve_net(load, now, park, mwh):
    """What park and battery exchange with the grid when the battery follows the need of the town."""
    mw, level, net = mwh / HOURS, mwh / 2, park.copy()
    for i, x in enumerate(now + park - load):
        if x > 0:
            put = min(x, mw, (mwh - level) / EFF)
            level += put * EFF
            net[i] -= put
        else:
            give = min(level * EFF, -x, mw)
            level -= give / EFF
            net[i] += give
    return net


def main(out):
    res = {"town": town(), "market": market()}
    with open(out, "w") as f:
        json.dump(res, f, indent=1)


if __name__ == "__main__":
    fetch() if sys.argv[1] == "fetch" else main(sys.argv[1])
