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

Searched in the state survey's aerial images (20 cm a pixel) of the two by two kilometres in the town centre, tile 326405734.

| Image | Buildings with panels | Panel area seen from above |
|---|---|---|
| 29 March 2014 | 85 | 2,800 m² |
| 21 April 2016 | 96 | 3,100 m² |
| 9 April 2018 | 110 | 3,600 m² |
| 13 August 2024 | 286 | 13,000 m² |
| 29 May 2026 | 317 | 13,700 m² |

**How.** A small neural network learned panels from about 10,000 labelled French roof images (BDAPPV) and then from 591 checked spots in Thale.
It marked possible panels in every year. We then looked at each of its finds with the five images side by side, threw out greenhouses, roof windows and corrugated roofs, and noted the first year with panels.
So the table is detected by the network and confirmed by eye.

**How reliable.** We labelled 237 randomly chosen buildings over 40 m² by eye before seeing any result. 35 of them (15 %) have panels in 2026.

| Year | Network alone: found | Missed | False alarms |
|---|---|---|---|
| 2014 | 4 | 3 | 8 |
| 2016 | 5 | 3 | 10 |
| 2018 | 5 | 4 | 7 |
| 2024 | 22 | 6 | 5 |
| 2026 | 29 | 6 | 5 |

Alone, the network is too weak for the years up to 2018. The comparison of all years solves most of that: 32 of the 35 roofs were among the finds of at least one year (95 % range 78 to 97 %).
About one roof in ten is therefore missing in the first table, mostly small systems.
The sample and the check were done by the same eyes, so mistakes such as a glass roof taken for panels can be in both. Ten unclear finds are left out.
Panels that were taken down before 2024 could be missing.

**Against the register.** From April 2018 to August 2024 the area in the images grew 3.6 times. The registered power on buildings grew about 4 times in the whole municipality, from roughly 3,400 to 13,600 kWp (between the year ends).
Newer modules give more power per area, so the two fit together. The register does not say which houses these are, so a comparison house by house is not possible.
Solar heating collectors cannot be told apart from above and are included. The register does not list them.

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
| Protected areas | open, OpenStreetMap looks incomplete here |
| Power lines and substations | available (OpenStreetMap), free grid capacity unknown |
| Wind areas and distance rules of the regional plan | open, second draft of 2026 |

## Tools

- `tools/register.py` counts systems by year. Result: `data/register.json`. It writes sums only, because small systems belong to private homes.
- `tools/weather.py`, `lod2.py`, `roofs.py`, `summary.py` calculate the roof potential, in this order; `balance.py` then compares need and supply (`data/balance.json`). Result: `data/roofs.json`. Input files go to the folder named in `ENERGY_DATA`. Results for single houses stay out of the repository.
- `tools/panels.py` searches for solar panels in the aerial images. Result: `data/panels.json`, sums only.
- `tools/sample.py` draws the random modules for the check of chimneys and windows.
- `tools/page.py` writes the data of the page to `ehw/site/energy/`.
- `tools/satellite.py` shows one spot year by year in Sentinel-2 images.

## Reports

- [Climate concept 2025, short version](https://stadt.bodetal.de/fileadmin/user_upload/Redakteur-Klimaschutz/Dokumente/iKSK_Thale_2025_-_Kurzversion.pdf)
- [Heat plan, final report of 11 December 2025](https://stadt.bodetal.de/fileadmin/user_upload/Redakteur-Klimaschutz/Dokumente/251211_Abschlussbericht_KWP_Thale.pdf)
- [Regional wind plan, second draft](https://www.rpgharz.de/seite/844435/laufende-aufstellungsverfahren.html)
