"""Step 5: electricity need against solar and wind, hour by hour over 2010 to 2021.

python balance.py <output.json>

Need: 77.9 GWh a year (town's 2022 figure without the pumped-storage plant, see energy/README.md). Its course over the
day is assumed: 22 GWh households (BDEW profile H0, about 1,300 kWh per person), half of the rest business (G0),
half industry in two shifts. Heat pumps and electric cars are not included.
Supply: solar from measured hours (weather.py); wind from the hourly wind at 10 m in Quedlinburg, with the height factor
chosen so that a turbine reaches the 1,800 full-load hours of the town's heat plan.
"""
import datetime
import json
import os
import pickle
import sys

import numpy as np
import pandas as pd
import pvlib
from demandlib import bdew

DATA = os.path.expanduser(os.environ.get("ENERGY_DATA", "~/energy-data")) + "/"
YEARS = range(2010, 2022)
NEED, HOUSEHOLDS = 77.9, 22.0  # GWh a year


def weather():
    """Hourly weather of the balance years. Hours without sun measurements get the mean of the same hour on the five days before and after."""
    h = pd.read_pickle(DATA + "met.pkl")
    h = h[(h.index.year >= YEARS[0]) & (h.index.year <= YEARS[-1])].copy()
    for name in ("ghi", "dhi"):
        gaps = h[name].isna()
        near = h[name].groupby(h.index.hour).transform(lambda x: x.rolling(11, center=True, min_periods=1).mean())
        h[name] = h[name].fillna(near)
        assert h[name].notna().all(), name
        h.attrs[name] = gaps.groupby(h.index.year).sum().to_dict()
    return h


def need(index):
    parts = []
    for y in YEARS:
        slp = bdew.ElecSlp(y)
        p = slp.get_scaled_profiles({"h0_dyn": HOUSEHOLDS, "g0": (NEED - HOUSEHOLDS) / 2})
        p = p.resample("1h").sum() if len(p) > 9000 else p
        work = (p.index.dayofweek < 5) & (p.index.hour >= 6) & (p.index.hour < 22)
        ind = np.where(work, 1.0, 0.45)
        s = p.sum(axis=1) * 0
        s += p["h0_dyn"] / p["h0_dyn"].sum() * HOUSEHOLDS + p["g0"] / p["g0"].sum() * (NEED - HOUSEHOLDS) / 2
        parts.append(s + ind / ind.sum() * (NEED - HOUSEHOLDS) / 2)
    s = pd.concat(parts) * 1000  # MWh in the hour, German winter time
    s.index = s.index - pd.Timedelta("1h")  # to UTC
    return s.reindex(index).ffill().bfill().values


def solar(h, tilt, direction):
    """MWh per MWp in each hour."""
    mid = h.index.tz_localize("UTC") + pd.Timedelta("30min")
    pos = pvlib.location.Location(51.75, 11.03, "UTC", 200).get_solarposition(mid)
    ghi = h.ghi.clip(lower=0).values
    dhi = np.minimum(h.dhi.clip(lower=0).values, ghi)
    sin = np.sin(np.radians(np.clip(pos.apparent_elevation.values, 2, 90)))
    extra = pvlib.irradiance.get_extra_radiation(h.index).values
    dni = np.where(pos.apparent_elevation.values > 1.5, np.minimum((ghi - dhi) / sin, 0.85 * extra), 0)
    poa = pvlib.irradiance.get_total_irradiance(
        tilt, direction, pos.apparent_zenith.values, pos.azimuth.values, dni, ghi, dhi, extra, model="haydavies"
    )["poa_global"]
    return np.nan_to_num(np.asarray(poa)) / 1000 * 0.826  # losses as in weather.py


def wind(h):
    v = h.ws.interpolate(limit=6).fillna(h.ws.mean()).values

    def power(f):
        x = v * f
        return np.where((x < 3) | (x > 25), 0, np.minimum(((x**3 - 27) / (11.5**3 - 27)).clip(0), 1))

    lo, hi = 0.5, 6.0
    for _ in range(40):
        f = (lo + hi) / 2
        lo, hi = (f, hi) if power(f).mean() * 8766 < 1800 else (lo, f)
    return power(f), f


def run(load, gen, storage):
    """Share of the need covered at the moment it arises, with a battery of so many MWh (90 % round trip)."""
    level, got = storage / 2, 0.0
    for n, g in zip(load, gen):
        d = min(n, g)
        got += d
        if g > n:
            level = min(storage, level + (g - n) * 0.9)
        else:
            out = min(level, n - g)
            level -= out
            got += out
    return got / load.sum()


def main(out):
    h = weather()
    load = need(h.index)
    roof = sum(w * solar(h, t, a) for w, t, a in ((0.5, 30, 180), (0.25, 25, 90), (0.25, 25, 270)))
    park = solar(h, 20, 180)
    turbine, factor = wind(h)
    n = len(YEARS)
    scale = lambda x, gwh: x / (x.sum() / n) * gwh * 1000
    now = scale(roof, 14.6 * 0.88) + scale(park, 27.0 * 0.95)
    cases = {
        "solar of early 2025": now,
        "all sensible roofs, solar parks of 2025": scale(roof, 94) + scale(park, 27.0 * 0.95),
        "the same with wind as in the heat plan": scale(roof, 94) + scale(park, 27.0 * 0.95) + scale(turbine, 43.2),
        "roofs, open land and wind as in the climate concept": scale(roof, 100.7) + scale(park, 148.5) + scale(turbine, 43.2),
        "wind as in the heat plan, solar of 2025": now + scale(turbine, 43.2),
    }
    month = h.index.month.values
    res = {
        "need_gwh": NEED,
        "wind_factor_10m_to_hub": round(factor, 2),
        "need_by_month_gwh": [round(load[month == m].sum() / n / 1000, 2) for m in range(1, 13)],
        "cases": {
            k: {
                "gwh": round(g.sum() / n / 1000, 1),
                "share_of_need_on_paper": round(g.sum() / load.sum(), 2),
                "covered_at_the_moment": round(run(load, g, 0), 2),
                "with_100_mwh_battery": round(run(load, g, 100), 2),
                "with_500_mwh_battery": round(run(load, g, 500), 2),
                "by_month_gwh": [round(g[month == m].sum() / n / 1000, 2) for m in range(1, 13)],
            }
            for k, g in cases.items()
        },
    }
    with open(out, "w") as f:
        json.dump(res, f, indent=1)
    for k, c in res["cases"].items():
        print(k, {a: b for a, b in c.items() if a != "by_month_gwh"})
    print(res["need_by_month_gwh"], res["wind_factor_10m_to_hub"])


if __name__ == "__main__":
    main(sys.argv[1])
