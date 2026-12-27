# Energy for Thale

What Thale needs, what it already produces and what solar roofs, open-land solar and wind could add.
On the page: the focus point "Sun, wind and water" (`ehw/site/energy.js`).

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
  We ask because the other plants in Thale fed in 14,860 MWh in 2024 and 5,680 MWh in 2025 (see "Water power"), far less than that figure.
- Is the difference between the two industry figures all electricity used by the plant?
- How would the 53 % look with the pumped-storage plant left out on both sides?

### Water power

Fed in by year, from the accounts of the grid operator 50Hertz under the Renewable Energy Sources Act (`tools/hydro.py`, results in `data/hydro.json`):

| Plant | Power | 2024 | 2025 |
|---|---|---|---|
| Rappbode dam, large turbine | 4,500 kW | 6,121 MWh | 2,316 MWh |
| Rappbode dam, drinking water | 921 kW | 5,131 MWh | 1,425 MWh, listed for January to March only |
| Wendefurth dam | 733 kW | 2,943 MWh | 1,557 MWh |
| Show plant by the Therme ("Hammergraben") | 99 kW | 59 MWh | not listed |
| Two small private plants, sum only | 132 kW | 607 MWh | 386 MWh |
| **All** | **6,385 kW** | **14,861 MWh** | **5,683 MWh** |

- Power, place and first year come from the register of February 2025. Since June 2026 the drinking water plant has a second turbine; 9,600 instead of 6,000 MWh a year are expected ([dpa](https://www.news.de/wirtschaft/859705684/rappbodetalsperre-liefert-mehr-klimafreundlichen-strom-news-aus-sachsen-anhalt-harz-wendefurth-zu-energie-und-erneuerbare-energie-dpa-st/1/)).
- Electricity that an owner uses on site can be missing. For the show plant an average of 60 kW is [reported](https://www.harzlife.de/harzrand/schauwasserkraftwerk-thale.html), about 530 MWh a year, nine times what was fed in in 2024. Why is open: own use by the lifts, or a standstill. Ask the operator.
- Fall at the show plant: 4.1 m, from the state survey's laser scan: water at 174.15 m above the weir and 170.0 m below the plant. With the reported 4 m³/s that is 160 kW in the water, which fits a plant of 99 to 130 kW.
- Only two years are published at the moment, one with much water and one with little, so there is no long-term mean.
- The pumped-storage plant Wendefurth (80 MW) is a store and not counted.
- Not in `balance.py` yet: mix and simulation run without water power.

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
| 600 m | 2,035 ha | 1,361 ha | 169 ha |
| 800 m | 1,494 ha | 945 ha | 101 ha |
| 1,000 m | 1,041 ha | 604 ha | 26 ha |

Wind turbines may stand in landscape protection areas until the wind area targets are met, and in designated wind areas after that (section 26 BNatSchG). Wind speed, species protection, the regional plan and radar are not included yet.

**Assumed:** 750 kWp a hectare and 1,000 kWh per kWp, as in the town's heat plan; slopes up to 15 degrees, no north slopes over 5 degrees for solar; 30 m from buildings, 20 m from water; patches of at least 2 ha (wind: 10 ha). For wind also 100 m from any building and 150 m from main roads and railways.
The nature park, protected biotopes and soil quality are not included. Calculated by `tools/land.py`, result in `data/land.json`; `tools/page.py land` writes the sums for the page. The outlines of the protected areas are not in the repository, because their licence is stated in two ways.

## Places for wind turbines (own search)

A study, no planning proposal. How many places there are is a result of the search and not set beforehand.

| Where turbines may stand | Land left | Places | Yield a year (cautious to favourable wind) |
|---|---|---|---|
| Outside all protected areas | 23 ha | 0, no room for a group of three | |
| **Landscape protection areas too, no forest** | 290 ha | **22** | 485 GWh (395 to 563) |
| Forest too | 634 ha | 42 | 880 GWh (795 to 953) |

The 22 places lie around Westerhausen (10), near Warnstedt (5) and between Allrode and Friedrichsbrunn (7). These are the same two parts of the municipality that the town's heat plan names for its 6 turbines of 4 MW and 43 GWh. The best four alone would yield about 98 GWh, more than the 77.9 GWh of electricity Thale needs in a year, on paper.

**The ten best places** are what the page shows. They come from a search of their own on the same 290 ha: exactly ten turbines with the highest yield together, in groups of at least three.
Together 235 GWh a year (187 to 275): four near Westerhausen, three near Warnstedt, three between Allrode and Friedrichsbrunn. Nine of the ten lie in landscape protection areas. Four searches with different starts ended between 234.5 and 234.8 GWh.

The page tells the rules one after the other, with the land that is left after each:

| Step | Land left |
|---|---|
| The municipality | 13,782 ha |
| Enough wind (16.6 GWh a year for each turbine, mean of both maps) | 13,779 ha |
| 1,000 m to homes, 500 m to any address, 300 m to other buildings | 3,200 ha |
| Roads, railways, power lines, water, slopes, boundary of the municipality | 1,605 ha |
| Nature reserves and Natura 2000 | 634 ha |
| Forest | 290 ha |
| For comparison: also outside landscape protection areas | 23 ha |

The map on the page shows squares of 100 m of which at least half is left, and by which rule the others fell away. The outlines of the protected areas are not published; landscape protection areas are given as a number only.
The distance of 1,000 m is our choice. It is the most that a state may prescribe (section 249 (9) BauGB); twice the height, here 570 m, usually rules out a looming effect (section 249 (10) BauGB).

**How the number depends on the assumptions** (each changes one thing in the middle row):

| Change | Places |
|---|---|
| Only the cautious wind map is right | 11 |
| Only the favourable wind map is right | 21 |
| 800 m to homes instead of 1,000 m | 38 |
| 1,200 m to homes | 14 |
| Least yield 50 % instead of 60 % | 23 |
| Least yield 70 % | 22 |

So 22 is no fixed number: with the distance to homes or the wind it lies between 11 and 38.

**Wind.** Two maps of the German weather service, which disagree:
the project QuWind100 (1981 to 2010, 100 m grid, 200 m above ground) gives about 8.2 m/s on this land, the older statistical wind field model (1981 to 2000, 200 m grid, up to 100 m, carried up to 199 m with its own increase from 50 to 100 m) about 6.5 m/s. We take the mean for the search and show both as the range.
In the lowland the maps lie far apart, on the plateau by Allrode close together. Only measurements on site would settle this.
QuWind100 itself was 12 to 16 % too low at a measuring mast in Hamburg, which says little about the Harz.

**Turbine.** 172 m rotor, 199 m hub, 285 m high, 7.2 MW: the type that the draft development plan no. 74 of Quedlinburg (March 2026) assumes. General power curve, not the maker's; 12 % losses assumed.

**Search.** A turbine is added, moved or removed as long as this raises the sum of yield minus 60 % of the yield at the reference site of the EEG (16.6 GWh). Outside southern Germany the support per kWh rises no further below 60 % (section 36h EEG).
The yield counts what turbines take from each other (Jensen wake model, 36 wind directions from the stations Harzgerode and Brocken): 5 % for the 22 places. They stand at least 5 rotors apart along the main wind (240 degrees) and 3 across. Groups of fewer than three are dropped.
Eight searches with different starts all found 22 places; with forest they found 38 to 42.

**Ruled out:** 1,000 m around homes, also those of neighbouring towns; 500 m around any address; 300 m around other buildings; nature reserves and Natura 2000 with 86 m for the rotor; 200 m along the motorway and power lines from 110 kV; 150 m along main roads and railways; 50 m around water; slopes over 10 degrees. Felled and dead forest counts as forest, and so do glades.
Saxony-Anhalt has allowed wind turbines in forests again since July 2024. Landscape protection areas are open to them for now (section 26 BNatSchG).

**Not checked:** protected birds and bats (the red kite above all), weather radar, low-flying military aircraft, noise and shadow, monuments and the World Heritage town of Quedlinburg (5 to 9 km from the northern places), the view from the Teufelsmauer, soil, access roads, free capacity of the power grid and the owners.
The priority areas of the regional plan (second draft, 2026) are not included, because their maps cannot be read automatically.

## Tools

- `tools/register.py` counts systems by year. Result: `data/register.json`. It writes sums only, because small systems belong to private homes.
- `tools/weather.py`, `lod2.py`, `roofs.py`, `summary.py` calculate the roof potential, in this order; `balance.py` then compares need and supply (`data/balance.json`). Result: `data/roofs.json`. Input files go to the folder named in `ENERGY_DATA`. Results for single houses stay out of the repository.
- `tools/panels.py` searches for solar panels in the aerial images. Result: `data/panels.json`, sums only.
- `tools/land.py` finds open land that is not ruled out for solar parks or wind. Result: `data/land.json`.
- `tools/turbines.py` searches for places for wind turbines (needs numba). Result: `data/turbines.json`; `tools/turbines.py best` writes the steps and the best ten to `data/wind_steps.json`, and `tools/page.py wind` the page's copy of both.
- `tools/left.py` takes the found panels off the well-suited roofs. Results: `data/left.json` and `ehw/site/energy/left.js`, sums by street and district only.
- `tools/sample.py` draws the random modules for the check of chimneys and windows.
- `tools/page.py` writes the data of the page to `ehw/site/energy/`.
- `tools/satellite.py` shows one spot year by year in Sentinel-2 images.

## Reports

- [Climate concept 2025, short version](https://stadt.bodetal.de/fileadmin/user_upload/Redakteur-Klimaschutz/Dokumente/iKSK_Thale_2025_-_Kurzversion.pdf)
- [Heat plan, final report of 11 December 2025](https://stadt.bodetal.de/fileadmin/user_upload/Redakteur-Klimaschutz/Dokumente/251211_Abschlussbericht_KWP_Thale.pdf)
- [Regional wind plan, second draft](https://www.rpgharz.de/seite/844435/laufende-aufstellungsverfahren.html)
