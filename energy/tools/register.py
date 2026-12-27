"""Counts the power plants of one municipality in the German register (Marktstammdatenregister).

python register.py <folder with the zip files> <output.json>

Source: open-MaStR export of 9 February 2025, https://zenodo.org/records/14843222
(files bnetza_mastr_solar_raw.csv.zip and bnetza_mastr_hydro_raw.csv.zip),
(c) Bundesnetzagentur, dl-de/by-2-0.
Only yearly sums are written, no single systems and no operators, because small systems belong to private homes.
"""
import collections
import csv
import json
import sys
import zipfile

KEY = "15085330"  # official municipality key of Thale
csv.field_size_limit(10**9)


def rows(folder, kind):
    with zipfile.ZipFile(f"{folder}/bnetza_mastr_{kind}_raw.csv.zip") as z, z.open(z.namelist()[0]) as f:
        head = next(csv.reader([f.readline().decode("utf-8-sig")]))
        for line in f:
            if KEY.encode() not in line:
                continue
            r = dict(zip(head, next(csv.reader([line.decode("utf-8")]))))
            if r.get("Gemeindeschluessel") == KEY and r["EinheitBetriebsstatus"] == "In Betrieb":
                yield r


def main(folder, out):
    years = collections.defaultdict(lambda: [0, 0.0, 0.0])  # systems, kWp on buildings, kWp on open land
    for r in rows(folder, "solar"):
        y = years[r["Inbetriebnahmedatum"][:4]]
        y[0] += 1
        y[2 if r["Lage"] == "Freifläche" else 1] += float(r["Bruttoleistung"] or 0)
    hydro = [{"kw": float(r["Bruttoleistung"]), "since": r["Inbetriebnahmedatum"][:4]} for r in rows(folder, "hydro")]
    solar, n, b, o = [], 0, 0.0, 0.0
    for y in sorted(years):
        n, b, o = n + years[y][0], b + years[y][1], o + years[y][2]
        solar.append({"year": int(y), "new": years[y][0], "systems": n, "buildings_kwp": round(b), "open_land_kwp": round(o)})
    json.dump({"date": "2025-02-09", "solar_end_of_year": solar, "hydro": hydro}, open(out, "w"), indent=1)
    print(solar[-1], len(hydro), "hydro plants")


main(*sys.argv[1:])
