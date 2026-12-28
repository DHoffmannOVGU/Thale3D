"""Electricity fed in by the water power plants of Thale, from the yearly accounts of the grid operator.

python hydro.py <2024.zip> <2025.zip> energy/data/hydro.json ehw/site/energy/water.js

Source: 50Hertz Transmission GmbH, "EEG-Zahlungen Bewegungsdaten" 2024 and 2025, https://www.netztransparenz.de
(Renewable energies and levies / EEG / annual statements / movement data). The EEG numbers of the plants come from the register, see register.py.
The files list what was fed in or paid under the Renewable Energy Sources Act. Electricity that an owner uses on site may be missing.
Two small private plants are only given as one sum. Their EEG numbers point to the owners, so they are not written here:
set PRIVATE_PLANTS to both, with a space between. Without extra packages.
"""
import collections
import io
import json
import os
import re
import sys
import zipfile

PLANTS = {"rappbode": ["EEG966323027530"], "drinking": ["EEG970903758639"], "wendefurth": ["EEG930913852772"],
          "therme": ["EEG944870002439"], "private": os.environ.get("PRIVATE_PLANTS", "").split()}
KW = {"rappbode": 4500, "drinking": 921, "wendefurth": 733, "therme": 99, "private": 132}
OF = {k: name for name, keys in PLANTS.items() for k in keys}


def read(path):
    total, month = collections.Counter(), collections.Counter()
    with zipfile.ZipFile(path) as z:
        for n in z.namelist():
            if not n.endswith(".csv"):
                continue
            with z.open(n) as f:
                head = io.TextIOWrapper(f, "utf-8-sig", errors="replace")
                cols = next(head).strip().split(";")
                i, j, m = cols.index("EEG_Mastr_Nr"), cols.index("Strommenge"), cols.index("Monat")
                for line in head:
                    if line[:15] not in OF:
                        continue
                    r = line.strip().split(";")
                    kwh, name = float(r[j].replace(",", ".")), OF[r[i]]
                    total[name] += kwh
                    if name == "rappbode" and kwh:
                        month[int(r[m])] += kwh
    # kWh; None: the plant is not listed for that year
    return {"kwh": {k: round(total[k]) if k in total else None for k in PLANTS}, "rappbode_months": [round(month[k]) for k in range(1, 13)]}


if len(PLANTS["private"]) != 2:
    sys.exit("set PRIVATE_PLANTS, see above")
files, (data, page) = sys.argv[1:-2], sys.argv[-2:]
years = {re.search(r"20\d\d", next(n for n in zipfile.ZipFile(p).namelist() if "20" in n)).group(): read(p) for p in files}
out = {"source": "50Hertz Transmission GmbH, EEG-Zahlungen Bewegungsdaten, netztransparenz.de", "kw": KW, "years": years}
json.dump(out, open(data, "w"), indent=1)
open(page, "w").write("// Written by energy/tools/hydro.py. kW, and kWh fed in by year; null: not listed in that year. months: the large turbine at the Rappbode dam\nexport default "
                      + json.dumps({"kw": KW, "kwh": {y: d["kwh"] for y, d in years.items()}, "months": {y: d["rappbode_months"] for y, d in years.items()}}) + ";\n")
for y, d in years.items():
    print(y, d, round(sum(v or 0 for v in d["kwh"].values()) / 1e6, 2), "GWh")
