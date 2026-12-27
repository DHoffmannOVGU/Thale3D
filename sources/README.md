# Data catalogue for Thale

Which open data exists for Thale, what it can show and what it cannot. All focus points share this list. `fetch.py` downloads what can be fetched from anywhere and writes small results to `results/`; raw files stay out of Git ([docs/data.md](../docs/data.md)). Looked up on 27 December 2026.

Before using something, check the licence column and add the source to `CREDITS.md`, and to the Sources panel once the page shows it.

## Old aerial photos

| Source | Covers | Licence, credit | Cannot show |
|---|---|---|---|
| State survey, flights of 1953: no. 153-7_5071 (best) and 153-11_8207 | The whole ironworks from above, about 0.6 m a pixel: single halls, roof lights, sidings, chimney shadows | [dl-de/by-2-0](https://www.govdata.de/dl-de/by-2-0), © GeoBasis-DE / LVermGeo ST | Only the year is given. No coordinates, must be fitted to buildings that still stand. Pixel size estimated from the footprint |
| State survey, flights of 1945: no. 366bs315121_110, 366bs314921_103 and _104 | The whole ironworks, about 1.1 m a pixel | same | Small buildings are blurred. No photos of Thale from 1944, 1946 or 1955 in the free offer |
| Landesarchiv NRW, RW 0229 (Hansa Luftbild), 13 oblique photos of 1 June 1927, July and August 1929; `fetch.py photos` | Town with the Bode weir and freight yard (19278), church in the park (26849), gorge and town (26851), Hexentanzplatz and the hotels | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), Landesarchiv NRW, Abteilung Rheinland, RW 0229 and the number, via Deutsche Digitale Bibliothek | None shows the halls of the ironworks. What each photo shows is our own reading; the archive only says "Thale" or "Hexentanzplatz". The script gets 2500 pixels width, the archive lists 5000 |

Cut-outs of the ironworks in 1953 and 1945 are in [`aerial/`](aerial/README.md).

## Town and heights today (state survey)

Licence for all: dl-de/by-2-0, © GeoBasis-DE / LVermGeo ST. The survey's servers refuse connections from cloud computers, so its files must be fetched from an ordinary computer. `survey/fetch.py` does that, and `survey/photos.py` fetches the aerial photos of many tiles while keeping only small copies; `survey/cut_historic.py` and `survey/split_lod2.py` prepare the old photos and the 3D buildings.

| Data | For Thale | Cannot show |
|---|---|---|
| LoD2, 3D buildings with roof shapes | 24 tiles of 2 km (326365734 is not offered), nearly all buildings; 4,254 in the tile of the town centre, 326405734 | Dormers, windows, chimneys, colours |
| DGM1, ground, 1 m | 2019, updated 2024 | |
| DOM1 and bDOM20, surface with roofs and trees, 1 m and 20 cm | August 2024 | Made from images, so weak in shade and under trees |
| DOP20, aerial photos, 20 cm | 2014, 2016, 2018, 2024, 2026 | 2020 to 2023 exist only in the survey's viewer |

Laser point clouds and East German flights (1955 to 1990) cost money and were not ordered.

## Sun and weather

German Weather Service (DWD), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), "Deutscher Wetterdienst", changed data must be marked.

| Data | What it says for Thale | Cannot show |
|---|---|---|
| Global radiation, 1 km grid, 1991 to 2025, `results/sun.json` | 1,039 kWh per m² and year on average 1991 to 2020; every year since 2018 was above that | Shade of the gorge, hills, trees or houses |
| Sunshine hours, 1 km grid | 1,645 hours a year, 1991 to 2020 | same |
| Daily rain, stations Thale (1969 to 2001), Neinstedt, Todtenrode, Friedrichsbrunn, `results/rain-stations.json` | Thale 528 mm a year, wettest day 63.2 mm (10 August 1981). Friedrichsbrunn, about 6 km away and higher, 716 mm | No official rain station in Thale since 2001. A day's total hides short cloudbursts |
| Hourly rain and climate, Quedlinburg (climate since 1945, hourly rain since 2006) | Nearest long climate record still running, 9 km away | Weather in the gorge |
| Heavy rain statistics KOSTRA-DWD-2020, cell 123158, `results/heavy-rain-kostra-2020.json` | 45.2 mm in one hour once in 100 years | The service gives an uncertainty of 13 to 24 % for durations of 5 to 60 minutes at 100 years |
| Radar rain, 5 minutes, 1 km, for 7 September 2022 and 22 June 2023, `results/storm-*.json` | 7.7 mm and 29.5 mm at the works; up to 70 mm north-west of the town in 2023 | Next to the Quedlinburg rain gauge the radar read 4 % and 26 % low |

## Air

Federal Environment Agency, `results/air.json`, 2016 to 2025, credit "Umweltbundesamt mit Daten der Messnetze der Länder und des Bundes". Free use with this credit, changes marked ([terms](https://luftdaten.umweltbundesamt.de/en/node/3)).

**There is no official station in Thale.** The nearest are Friedrichsbrunn (9 km, forest, higher up), Halberstadt (17 km), Wernigerode (19 km) and the Brocken (29 km). They show the background air of the region. They cannot show what traffic, wood stoves or factories do to the air in the town, nor the air in the days of the ironworks. Friedrichsbrunn had 9.1 µg/m³ of PM10 and 3.2 µg/m³ of NO₂ in 2025.

## River Bode

State agency LHW. Its servers refuse cloud computers as well. Terms are at gld.lhw-sachsen-anhalt.de and were not readable from here, so ask before republishing its tables.

| Data | What it says | Cannot show |
|---|---|---|
| Gauge Thale | Mean level 126 cm, mean flood 178 cm, record 276 cm; 205 cm on 26 December 2023 ([flood report](https://lhw.sachsen-anhalt.de/fileadmin/Bibliothek/Politik_und_Verwaltung/Landesbetriebe/LHW/1.0/Dokumente/Berichte/Bericht_Winterhochwasser_2023-2024.pdf)) | Time series not obtained. Flow is steered by the Wendefurth dam, whose record starts in 1967/68 |
| Water quality, points "Bode oh. Thale" (410139), "Bode Thale uh EHW" (410105, below the ironworks) and Neinstedt (410110), yearly PDF tables, for example [2019](https://lhw.sachsen-anhalt.de/fileadmin/Bibliothek/Politik_und_Verwaltung/Landesbetriebe/LHW/neu_PDF/5.0_GLD/Gew_Daten_2019/SAL17_2019.pdf) | 2005 to 2008 below the ironworks: good chemical state, no pollutant over its limit, oxygen outside its guide value ([report](https://lhw.sachsen-anhalt.de/fileadmin/Bibliothek/Politik_und_Verwaltung/Landesbetriebe/LHW/DownloadBereich/Gew-bericht_OW_2005_2008/SAL17_gesamt_web.pdf)) | The river while the works ran at full size. We found no values for metals near Thale. Read through automatic summaries of the PDFs, so check a number in the PDF before quoting it |

## Pollution from industry, soil, noise

| Subject | Found | Cannot show |
|---|---|---|
| Emissions register PRTR 2007 to 2024, `results/emissions-register.json`, Umweltbundesamt, thru.de; free use with thru.de named, contents not altered ([terms](https://thru.de/nutzungsbedingungen/)) | No site in Thale reports releases to air or water. RST reports the waste it handles. Within 10 km, poultry farms near Quedlinburg report ammonia and an engine parts maker in Blankenburg reported nickel in 2010 and 2014 | Only large sites above a threshold report. Not listed does not mean no emissions, and nothing before 2007 |
| Soil and groundwater at the ironworks | Nothing public found in several searches. The district (Landkreis Harz) is probably the place to ask for its register of contaminated sites | Whether the ground is polluted. Do not guess |
| Noise | The state's [2017 noise map of the district](https://lau.sachsen-anhalt.de/fileadmin/Bibliothek/Politik_und_Verwaltung/MLU/LAU/Laerm/Laermkartierung/Kartierung_HZ_MSH_SLK.pdf) covers main roads only; we found no figures for Thale | Noise in the town, or of the old works |

## Nature

| Source | Covers | Licence |
|---|---|---|
| OpenStreetMap via Overture Maps (theme base, type land_use) | Outlines of the nature reserves Bodetal, "Teufelsmauer und Bode nordöstlich Thale" and others | ODbL 1.0 |
| [Regionalverband Harz, Natura-Tipp 4](https://harzregion.de/files/rvh/content/download/natur_erleben/natura-tipp/NATURA_Tipp_4_Bodetal_und_Laubwaelder_des_Harzrandes_bei_Thale.pdf) | Natura 2000 area DE 4231-303, 5,776 ha: forest types and species | Facts only |
| State protected areas ([metadata](https://gdk.gdi-de.org/geonetwork/srv/api/records/30BC0527-D4BF-4B35-83CC-5070FC995022)) | Official outlines; around Thale (10.85 to 11.20 E, 51.66 to 51.83 N) 18 nature reserves, 18 habitat areas, 2 bird areas, 4 landscape protection areas, no national park or biosphere reserve | The [record](https://metaver.de/trefferanzeige?docuuid=30BC0527-D4BF-4B35-83CC-5070FC995022) says dl-de/by-2-0, credit Landesamt für Umweltschutz Sachsen-Anhalt; the service itself says all rights reserved. Fetched from an ordinary computer, but not published here until that is clear |

## Places and companies

Overture Maps places, addresses and boundaries: see [pull request 5](https://github.com/DHoffmannOVGU/thale3d/pull/5) for script, licences and limits.

## Only on request

- Land registers of Thale 1874 to 1898, Landesarchiv Sachsen-Anhalt, C 38 Quedlinburg, for example [ID 1051652](https://recherche.landesarchiv.sachsen-anhalt.de/Query/detail.aspx?ID=1051652). Whether they are digitised is unchecked.
