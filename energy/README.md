# Energy for Thale

What Thale needs, what it already produces and what solar roofs, open-land solar and wind could add.
On the page: the focus point "Solar and wind" (`ehw/site/energy.js`).

## Figures so far

### Published by the town

| Figure | Value | Source |
|---|---|---|
| Final energy 2022, all uses | 567,812 MWh | climate concept 2025 (short version), p. 9 |
| Electricity 2022, all sectors | about 191,700 MWh | heat plan 2025, p. 39 |
| Industry 2022, with and without the Wendefurth pumped-storage plant | 189,945 and 76,132 MWh | climate concept, p. 6 |
| Hydropower fed in, 2022 | 88,756 MWh | climate concept, p. 5 |
| Share of electricity covered by renewables, 2022 | about 53 % | climate concept, p. 5 |
| Solar systems at the end of 2022 | 406 with 11,333 kWp | climate concept, p. 5 |

### Our own calculations (not confirmed by the town)

| Figure | Value | How |
|---|---|---|
| Electricity used by the pumped-storage plant | about 113,800 MWh | difference of the two industry figures, assuming all of it is electricity |
| Electricity without that plant | about 77,900 MWh | 191,700 minus 113,800 |
| Solar systems at the end of 2022 | 403 with 11,298 kWp | counted in the register |
| Solar systems on 9 February 2025 | 968 with 41,566 kWp, of which 26,974 kWp on open land | counted in the register |

### Open questions for the town

- Does the hydropower figure of 88,756 MWh include electricity that the pumped-storage plant fed back?
  We ask because the register lists 6.4 MW of other hydropower in Thale, which could give at most about 56,000 MWh a year. We may be missing plants or a different way of counting.
- Is the difference between the two industry figures all electricity used by the plant?
- How would the 53 % look with the pumped-storage plant left out on both sides?

### Potentials

- **Roof solar, town.** The heat plan (p. 61 f.) takes 50 % of the ground area of every building over 50 m², 0.22 kWp/m² and 1,000 kWh/kWp, a method from the KEA-BW guide: 153,600 MWh, of which 60 % (92,160 MWh) are called feasible by 2045.
  The climate concept (p. 7) says 100,700 MWh. The same rule on the state survey's building outlines gives us 159,500 MWh.
- **Roof solar, own calculation** from real roof shapes, direction, slope and shade, with modules laid out one by one:

  | Roof faces that yield at least | Power | Electricity in an average year |
  |---|---|---|
  | any | 201 MWp | 155,000 MWh |
  | 650 kWh/kWp | 157 MWp | 132,000 MWh |
  | 750 kWh/kWp | 130 MWp | 113,000 MWh |
  | 850 kWh/kWp | 74 MWp | 68,000 MWh |

  An unshaded roof facing south at 35° yields 1,013 kWh/kWp. We take 750 as the limit for a sensible roof, which is a choice.
  **Chimneys, windows and dormers** are missing in the survey's roof shapes. We drew 300 random modules of the layout on the aerial image of 2024 and looked at each one: 35 are blocked (12 %, 95 % range 8 to 16 %), 15 more are unclear.
  We take off all 50, or 17 %. That turns 113,000 into about 94,000 MWh, close to the town's figure. The sample is from the town centre and is applied to all of Thale. Load limits and monuments are not taken off.
  To reach it, nearly every sensible roof would need panels.
  In the centre, shade is measured with trees and lowers the yield by a further 3.4 % compared with buildings and hills alone. Elsewhere tree shade is missing.
  Check of the roof shapes: in the centre 11.5 % of the roof area differs by more than 1.5 m from the surface model of August 2024 (trees above roofs, rebuilt or simplified houses).
- **Summer and winter.** The sensible roofs would give 16,400 MWh in July and 1,800 MWh in December. Thale's need without the pumped-storage plant is about 6,500 MWh in an average month.
- **Wind.** Town: the heat plan (p. 67) assumes 6 turbines of 4 MW with 1,800 full-load hours, between Westerhausen and Warnstedt and between Allrode and Friedrichsbrunn: 43,200 MWh.
  It says that regional planning is still to be considered (p. 80). The second draft of the regional wind plan was on public display from 23 March to 26 May 2026.
- **Open-land solar.** Town: 148,500 MWh on areas the town chose, at 750 kWp per hectare (p. 62 f.).
- **Solar park Westerhausen.** Own check: absent in the satellite image of 8 September 2023, present on 28 August 2024. The register gives 25 July 2024 as its start.

### Need and supply hour by hour (own calculation)

| Supply | A year | On paper | At the moment it is needed | With 100 MWh of batteries | With 500 MWh |
|---|---|---|---|---|---|
| Solar of early 2025 | 38 GWh | 49 % | 35 % | 47 % | 48 % |
| All sensible roofs, solar parks of 2025 | 120 GWh | 154 % | 48 % | 75 % | 81 % |
| The same with wind as in the heat plan | 163 GWh | 209 % | 66 % | 91 % | 96 % |
| Roofs, open land and wind as in the climate concept | 292 GWh | 375 % | 68 % | 95 % | 99 % |
| Wind as in the heat plan, solar of 2025 | 82 GWh | 105 % | 58 % | 78 % | 86 % |

Shares of the 77.9 GWh of electricity, calculated for every hour of 2010 to 2021. The station has no sun measurements for 0.7 % of the hours; they get the mean of the same hour on the five days before and after. The course of the need over the day is assumed, see `tools/balance.py`.
Heat pumps and electric cars are not included and would raise the need, mostly in winter. The wind hours come from a 10 m mast in Quedlinburg and are raised to hub height only roughly.
Limits of the power grid are not considered.
The simulation on the page (`ehw/site/energy-sim.js`) plays the measured year 2015, written by `tools/page.py hours`: of the years with less than a day of gaps it comes closest to the average. The Wendefurth plant could store 531 MWh (Vattenfall), but it does not belong to the town.

## Existing solar panels in the aerial images

Searched in the state survey's aerial images (20 cm a pixel) of 13 map squares of two by two kilometres. They hold 94 % of the buildings on the page. Treseburg and parts of Altenbrak and Stecklenberg are missing.

| Year | Buildings with panels | Panel area seen from above | Of these in the centre square |
|---|---|---|---|
| 2014 | 293 | 23,300 m² | 85 buildings, 2,800 m² |
| 2016 | 343 | 25,600 m² | 96, 3,100 m² |
| 2018 | 367 | 26,500 m² | 110, 3,600 m² |
| 2024 | 878 | 57,800 m² | 286, 13,000 m² |
| 2026 | 1,003 | 62,900 m² | 317, 13,700 m² |

The flights were on 29 March and 4 October 2014, 21 April and 7 May 2016, 9 April to 4 May 2018, 13 and 28 August 2024, 22 April and 29 May 2026.
A few large barns and halls hold much of the area in the early years.

**How.** A small neural network learned panels from about 10,000 labelled French roof images (BDAPPV) and then from 591 checked spots in Thale.
It marked possible panels in every year. We then looked at each of its finds with the five images side by side, threw out greenhouses, roof windows and corrugated roofs, and noted the first year with panels.
So the table is detected by the network and confirmed by eye. In the 12 squares outside the centre these were 1,400 marked buildings, 766 of them with panels.

**How reliable.** Before seeing any result we labelled random buildings over 40 m² by eye.

| Sample | Buildings | With panels | Among the finds | 95 % range |
|---|---|---|---|---|
| Centre square | 237 | 35 | 32 | 78 to 97 % |
| Other 12 squares | 260 | 45 | 35 | 64 to 87 % |

About one roof in six is therefore missing in the first table. Outside the centre we looked at the ten missed ones again: eight have only one to about six modules, so the area is more complete than the count.
Alone, the network is weaker, above all in the early years, and gives false alarms; `data/panels.json` has the numbers for each year.
The sample and the check were done by the same eyes, so mistakes such as a glass roof taken for panels can be in both. 24 unclear finds are left out.

**Against the register.** From 2018 to August 2024 the area in the images grew 2.2 times. The registered power on buildings grew about 4 times, from roughly 3,400 to 13,600 kWp (between the year ends).
Newer modules give about half as much again per area, which explains part of the difference, not all of it. For 2024 the two fit: 57,800 m² are about 12,000 to 14,000 kWp. For 2018 the images show more than the register, partly solar heating.
The register does not say which houses these are, so a comparison house by house is not possible.
Solar heating collectors cannot be told apart from above and are included. The register does not list them.

## How much roof is still free

Well-suited roof (750 kWh per kWp and more, after the 17 % for chimneys, windows and dormers) minus the panels found in 2026. The panel area is counted as today's modules, with an assumed slope of 30 degrees.
In the 94 % of buildings covered, about 89 of 101 MWp are free, or 77 GWh a year. That is 88 %. Missed small systems make this slightly too high.

| District | Buildings looked at | With panels | Still free |
|---|---|---|---|
| Thale (town) | 5,210 of 5,278 | 444 | 37.0 of 42.4 MWp |
| Westerhausen | 1,843 of 1,844 | 163 | 13.6 of 16.9 |
| Neinstedt | 1,281 of 1,283 | 100 | 9.1 of 10.3 |
| Allrode | 806 of 807 | 55 | 7.0 of 7.6 |
| Friedrichsbrunn | 999 of 1,070 | 62 | 6.8 of 7.1 |
| Weddersleben | 825 of 825 | 83 | 6.4 of 6.8 |
| Warnstedt | 424 of 498 | 48 | 5.4 of 6.0 |
| Altenbrak, Stecklenberg, Treseburg | in part or not at all | | no figure |

**No house is named.** The page shows the potential of every roof by address, but existing panels only as a sum. A street gets its own figure only with at least 15 addresses, three buildings with and three without panels, and no system that makes up more than 60 % of the area.
81 of 328 streets meet this; the others show their district. Figures of streets are rounded to 10 kWp and 5 %.

## Open land for solar parks and wind

85 % of the municipality is under some kind of protection: 6,538 of 13,779 ha are Natura 2000 or nature reserve, 11,590 ha are landscape protection area (they overlap). 7,715 ha are forest.

| Open land that could hold solar parks | Area | Of it cropland | Possible yield |
|---|---|---|---|
| Outside Natura 2000 and nature reserves | 3,212 ha | 2,447 ha | 2,409 GWh |
| Also outside landscape protection | 546 ha | 454 ha | 410 GWh |
| Within 200 m of the A36, landscape protection allowed | 184 ha | 170 ha | 138 GWh |
| Within 200 m of the A36, outside all protection | 7 ha | 7 ha | 5 GWh |

The town's 148.5 GWh would need about 200 ha. That fits, but nearly only on cropland, or in the landscape protection area along the motorway.
Within 200 m of a motorway a solar park needs no development plan (section 35 BauGB); the first 40 m must stay free of buildings (section 9 FStrG), which is not taken off here. Whether landscape protection stands against it is decided case by case. The state's guide for solar parks advises against landscape protection areas and good cropland.

| Land for wind turbines, by distance to homes | Outside Natura 2000 and reserves | Of it without forest | Also outside landscape protection |
|---|---|---|---|
| 600 m | 2,134 ha | 1,453 ha | 176 ha |
| 800 m | 1,638 ha | 1,080 ha | 114 ha |
| 1,000 m | 1,215 ha | 749 ha | 41 ha |

Wind turbines may stand in landscape protection areas until the wind area targets are met, and in designated wind areas after that (section 26 BNatSchG). Wind speed, species protection, the regional plan and radar are not included yet.

**Assumed:** 750 kWp a hectare and 1,000 kWh per kWp, as in the town's heat plan; slopes up to 15 degrees, no north slopes over 5 degrees for solar; 30 m from buildings, 20 m from water; patches of at least 2 ha (wind: 10 ha). For wind also 100 m from any building and 150 m from main roads and railways.
The nature park, protected biotopes and soil quality are not included. Calculated by `tools/land.py`, result in `data/land.json`; `tools/page.py land` writes the sums for the page. The outlines of the protected areas are not in the repository, because their licence is stated in two ways.

## Planned: finding places for wind turbines ourselves

Once the data is there, we search for the places in Thale where wind turbines would make sense.
How many there are is a result of the search, not set beforehand. We then compare it with the town's assumption of 6 turbines and 43,200 MWh.
The result will be a study, not a planning proposal.

| Input | State |
|---|---|
| Wind at hub height, by hour and direction | open; hourly wind at 10 m from Quedlinburg is there |
| Terrain | available (Mapterhorn, see `ehw/tools/terrain-bake/`) |
| Homes and distances to them | outlines available (OpenStreetMap), use of many buildings unknown |
| Forest | available coarsely (ESA WorldCover), finer from the forest work |
| Protected areas | available from the state agency (LAU), outlines not published here |
| Power lines and substations | available (OpenStreetMap), free grid capacity unknown |
| Wind areas and distance rules of the regional plan | open, second draft of 2026 |

## Tools

- `tools/register.py` counts systems by year. Result: `data/register.json`. It writes sums only, because small systems belong to private homes.
- `tools/weather.py`, `lod2.py`, `roofs.py`, `summary.py` calculate the roof potential, in this order; `balance.py` then compares need and supply (`data/balance.json`). Result: `data/roofs.json`. Input files go to the folder named in `ENERGY_DATA`. Results for single houses stay out of the repository.
- `tools/panels.py` searches for solar panels in the aerial images. Result: `data/panels.json`, sums only.
- `tools/land.py` finds open land that is not ruled out for solar parks or wind. Result: `data/land.json`.
- `tools/left.py` takes the found panels off the well-suited roofs. Results: `data/left.json` and `ehw/site/energy/left.js`, sums by street and district only.
- `tools/sample.py` draws the random modules for the check of chimneys and windows.
- `tools/page.py` writes the data of the page to `ehw/site/energy/`.
- `tools/satellite.py` shows one spot year by year in Sentinel-2 images.

## Reports

- [Climate concept 2025, short version](https://stadt.bodetal.de/fileadmin/user_upload/Redakteur-Klimaschutz/Dokumente/iKSK_Thale_2025_-_Kurzversion.pdf)
- [Heat plan, final report of 11 December 2025](https://stadt.bodetal.de/fileadmin/user_upload/Redakteur-Klimaschutz/Dokumente/251211_Abschlussbericht_KWP_Thale.pdf)
- [Regional wind plan, second draft](https://www.rpgharz.de/seite/844435/laufende-aufstellungsverfahren.html)
