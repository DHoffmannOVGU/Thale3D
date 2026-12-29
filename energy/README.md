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
- Electricity that an owner uses on site can be missing. For the show plant an average of 60 kW is [reported](https://www.harzlife.de/harzrand/schauwasserkraftwerk-thale.html), about 530 MWh a year, nine times what was fed in in 2024. Why is open: probably own use by the lifts, as people in Thale assume (December 2026). Against that, the register lists the plant as feeding in everything. Ask the operator.
- "Not listed" does not mean that a plant stood still. Of the 68,415 plants that the local grid operator (MITNETZ Strom) has in the 2024 list, 7,658 (11 %) are missing in the 2025 list, among them wind turbines built in 2021. Other plants are only in the 2025 list. Compared by EEG number in December 2026; the reason is not known.
- Fall at the show plant: 4.1 m, from the state survey's laser scan: water at 174.15 m above the weir and 170.0 m below the plant. With the reported 4 m³/s that is 160 kW in the water, which fits a plant of 99 to 130 kW.
- Only two years are published at the moment, one with much water and one with little, so there is no long-term mean.
- The pumped-storage plant Wendefurth (80 MW) is a store and not counted, see below.
- Not in `balance.py` yet: mix and simulation run without water power.

**The store in Wendefurth** (`tools/storage.py`, results in `data/storage.json`)

- 523 MWh in a full upper basin, 80 MW turbines, 72 MW pumps, 126 m of fall, 76 % of the electricity comes back ([WasserWirtschaft 12/2025](https://www.fwt.fichtner.de/userfiles/fileadmin-fwt/Publikationen/WaWi_12_2025_PSW_Heimerl_Kohler_Akpinar.pdf), [Vattenfall](https://powerplants.vattenfall.com/wendefurth)). Mean year 91 GWh, from 4.1 TWh in 45 years.
- No hours are published for the plant alone. We use all pumped-storage plants in the 50Hertz area (about 2,900 MW). That Wendefurth runs like them is an assumption; Vattenfall [describes](https://group.vattenfall.com/press-and-media/newsroom/2026/how-algorithms-are-boosting-pumped-storage-hydropower/) the same change, with two rounds a day. The years 2015, 2017 and 2020 are left out because pumping and delivery do not fit together.

  | Share of the pumping | Summer, 22 to 6 h | Summer, 9 to 17 h | Winter, 22 to 6 h | Winter, 9 to 17 h |
  |---|---|---|---|---|
  | 2016 | 60 % | 31 % | 90 % | 3 % |
  | 2025 | 6 % | 83 % | 69 % | 22 % |

- Money: hours of the group times the day-ahead price, for 91 GWh delivered. 2019 1.2, 2024 5.3, 2025 5.9, 2026 7.1 million euros, before running costs and grid fees and without income from balancing services.
- For Thale: all sensible roofs and today's solar parks, weather of 2015, the whole store used for the town alone. Its real use follows the market of all Germany, so this shows what is possible, not what happens.

**Places for more water power** (`tools/falls.py`, results in `data/falls.json`)

- Yardstick: 14.6 kW on average for each metre of fall, from the reported 60 kW at 4.1 m of the plant by the Therme. The flow is about 5 m³/s at Wendefurth and, by our estimate, 6 m³/s in Thale. The yields are a guide, not a forecast.
- Weirs with a plant in the register are left out. Ownership, water rights and the state of the weirs are not checked.
- The weir at the holiday village may be in use. The state survey's building model gives the building on the bank about 70 m below it (about 10 by 13 m, 12.6 m high) the function 2512, pumping station. A resident reports a water power plant run by Schunk there. Schunk lists [a process water network](https://www.schunk-group.com/en/contact/site-thale) in the streets Am Bodeufer and An der Hütte. The register of February 2025 has no plant at this place, and we found no report of one. Ask Schunk.
- All weirs below the gorge lie on a river protected under the Habitats Directive; the law asks for protection of fish (section 35 WHG).
- Money: 12.03 ct/kWh under section 40 EEG, less 0.5 % a year from 2024, against running costs of about 26,200 euros a year for 100 kW (Ingenieurbüro Floecksmühle 2015). We found no reliable building cost for plants this small. Support for new plants from 2027 waits for approval by the EU.
- Second upper basin (its middle at 51.7519 N, 10.9146 E): a search over all heights within reach of the Wendefurth lake for level ground more than 100 m above the water. It found the existing basin by itself, and one more place of similar size. Cost by comparison only: Riedl, 300 MW, over 400 million euros. Geology is not checked.
- The 3D view (`ehw/site/energy-plants.js`) is our sketch. Second basin: about 20 ha inside a rim that follows the 460 to 467 m contours, water at 470 m, a dam of about 10 m. Weirs: an open screw of 3 m diameter with a small house beside the river. Heights of the water are measured, the buildings and the way of the water are not planned by anyone.
- The gorge (about 100 m of fall between Treseburg and Thale, roughly 16 GWh with half the water) is a nature reserve; the side streams lie in protected areas. Both are named on the page and not advised.

### Potentials

- **Roof solar, town.** The heat plan (p. 61 f.) takes 50 % of the ground area of every building over 50 m², 0.22 kWp/m² and 1,000 kWh/kWp, a method from the KEA-BW guide: 153,600 MWh, of which 60 % (92,160 MWh) are called feasible by 2045.
  The climate concept (p. 7) says 100,700 MWh. The same rule on the state survey's building outlines gives us 159,500 MWh.
- **Roof solar, own calculation** from real roof shapes, direction, slope and shade, with modules laid out one by one:

  | Roof faces that yield at least | Power | Electricity in an average year |
  |---|---|---|
  | any | 198 MWp | 153,000 MWh |
  | 650 kWh/kWp | 154 MWp | 130,000 MWh |
  | 750 kWh/kWp | 127 MWp | 111,000 MWh |
  | 850 kWh/kWp | 73 MWp | 68,000 MWh |

  An unshaded roof facing south at 35° yields 1,013 kWh/kWp. We take 750 as the limit for a sensible roof, which is a choice.
  **Chimneys, windows and dormers** are missing in the survey's roof shapes. We drew 300 random modules of the layout on the aerial image of 2024 and looked at each one: 35 are blocked (12 %, 95 % range 8 to 16 %), 15 more are unclear.
  We take off all 50, or 17 %. That turns 111,000 into about 92,000 MWh, close to the town's figure. The sample is from the town centre and is applied to all of Thale. Load limits and monuments are not taken off.
  **What is no roof** (`tools/no_roofs.py`, corrected on 27 December 2026 after a hint that bridges were coloured). The survey's 3D buildings also hold 129 structures: bridges, the Wendefurth dam, weirs, walls, silos and open stands. They are left out by their function, as are 6 greenhouses.
  188 shapes have an outline but no height, so no roof is known; some are houses built since, whose roof is therefore missing. 27 buildings and parts of 42 more are gone in the laser scan of 2024, and 5 have no usable roof in the photo of 2026.
  Together this takes off 1.7 GWh of 112.8. The scan covers 8 of the 21 squares. In the others we looked at the doubtful ones and the largest roofs in the photo; single demolished houses may be left there, and in the squares of Treseburg and Altenbrak, which have no photo.
  To reach it, nearly every sensible roof would need panels.
  In the centre, shade is measured with trees and lowers the yield by a further 3.4 % compared with buildings and hills alone. Elsewhere tree shade is missing.
  Check of the roof shapes: in the centre 11.5 % of the roof area differs by more than 1.5 m from the surface model of August 2024 (trees above roofs, rebuilt or simplified houses).
- **Summer and winter.** The sensible roofs would give 16,100 MWh in July and 1,800 MWh in December. Thale's need without the pumped-storage plant is about 6,500 MWh in an average month.
- **Wind.** Town: the heat plan (p. 67) assumes 6 turbines of 4 MW with 1,800 full-load hours, between Westerhausen and Warnstedt and between Allrode and Friedrichsbrunn: 43,200 MWh.
  It says that regional planning is still to be considered (p. 80). The second draft of the regional wind plan was on public display from 23 March to 26 May 2026.
- **Open-land solar.** Town: 148,500 MWh on areas the town chose, at 750 kWp per hectare (p. 62 f.).
- **Solar park Westerhausen.** Own check: absent in the satellite image of 8 September 2023, present on 28 August 2024. The register gives 25 July 2024 as its start.

### Need and supply hour by hour (own calculation)

| Supply | A year | On paper | At the moment it is needed | With 100 MWh of batteries | With 500 MWh |
|---|---|---|---|---|---|
| Solar of early 2025 | 38 GWh | 49 % | 35 % | 47 % | 48 % |
| All sensible roofs, solar parks of 2025 | 118 GWh | 151 % | 48 % | 75 % | 80 % |
| The same with wind as in the heat plan | 161 GWh | 206 % | 66 % | 91 % | 96 % |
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
In the 94 % of buildings covered, about 88 of 99.5 MWp are free, or 76 GWh a year. That is 88 %. Missed small systems make this slightly too high.

| District | Buildings looked at | With panels | Still free |
|---|---|---|---|
| Thale (town) | 5,127 of 5,189 | 444 | 36.3 of 41.6 MWp |
| Westerhausen | 1,807 of 1,808 | 162 | 13.6 of 16.9 |
| Neinstedt | 1,259 of 1,261 | 100 | 9.1 of 10.2 |
| Allrode | 797 of 798 | 55 | 6.9 of 7.4 |
| Friedrichsbrunn | 983 of 1,052 | 62 | 6.8 of 7.0 |
| Weddersleben | 801 of 801 | 83 | 6.1 of 6.5 |
| Warnstedt | 413 of 487 | 48 | 5.4 of 5.9 |
| Altenbrak, Stecklenberg, Treseburg | in part or not at all | | no figure |

**No house is named.** The page shows the potential of every roof by address, but existing panels only as a sum. A street gets its own figure only with at least 15 addresses, three buildings with and three without panels, and no system that makes up more than 60 % of the area.
80 of 327 streets meet this; the others show their district. Figures of streets are rounded to 10 kWp and 5 %.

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

Wind turbines may stand in landscape protection areas until the wind area targets are met, and in designated wind areas after that (section 26 BNatSchG). Wind speed, species protection, the regional plan and radar are not part of these figures; see the search below.

**Assumed:** 750 kWp a hectare and 1,000 kWh per kWp, as in the town's heat plan; slopes up to 15 degrees, no north slopes over 5 degrees for solar; 30 m from buildings, 20 m from water; patches of at least 2 ha (wind: 10 ha). For wind also 100 m from any building and 150 m from main roads and railways.
The nature park, protected biotopes and soil quality are not included. Calculated by `tools/land.py`, result in `data/land.json`; `tools/page.py land` writes the sums for the page. The outlines of the protected areas are not in the repository, because their licence is stated in two ways.

## Places for wind turbines (own search)

A study, no planning proposal. How many places there are is a result of the search and not set beforehand.

| Where turbines may stand | Land left | Places | Yield a year (cautious to favourable wind) |
|---|---|---|---|
| Outside all protected areas | 0 ha | 0 | |
| **Landscape protection areas too, no forest** | 85 ha | **7** | 152 GWh (134 to 170) |
| Forest too | 419 ha | 26 | 558 GWh (488 to 624) |

All 7 places lie around Allrode, in the direction of Friedrichsbrunn and of Hasselfelde, and all in landscape protection areas. On paper they yield twice the 77.9 GWh of electricity that Thale needs in a year.
The town's heat plan sketches its 6 turbines (4 MW each, 43 GWh together; figure 44) in two parts of the municipality: three between Allrode and Friedrichsbrunn, where our search ends up too, and three between Westerhausen and Warnstedt, which now lie inside the density centre of the red kite.

The page shows ten places at most (`turbines.py best`). While no more than ten fit, it shows all of them.

It tells the rules one after the other, with the land that is left after each:

| Step | Land left |
|---|---|
| The municipality | 13,782 ha |
| Enough wind (16.6 GWh a year for each turbine) | 13,782 ha |
| 1,000 m to homes, 500 m to any address, 300 m to other buildings | 3,200 ha |
| Roads, railways, power lines, water, slopes, boundary of the municipality | 1,605 ha |
| Nature reserves and Natura 2000 | 634 ha |
| Forest | 290 ha |
| Density centre of the red kite with 500 m around it | 85 ha |
| Radar | 85 ha |
| For comparison: also outside landscape protection areas | 0 ha |

The map on the page shows squares of 100 m of which at least half is left, and by which rule the others fell away. The outlines of the protected areas are not published; landscape protection areas are given as a number only.
The distance of 1,000 m is our choice. It is the most that a state may prescribe (section 249 (9) BauGB); twice the height, here 570 m, usually rules out a looming effect (section 249 (10) BauGB).

**How the number depends on the assumptions** (each changes one thing in the middle row):

| Change | Places |
|---|---|
| Rule for the red kite left aside | 19 (368 GWh; the runs found 12 to 19) |
| Wind lower by its margin of error | 7 (134 GWh) |
| Wind higher by its margin of error | 7 (170 GWh) |
| 800 m to homes instead of 1,000 m | 8 |
| 1,200 m to homes | 3 |
| Least yield 50 % or 70 % instead of 60 % | 7 |

**Red kite** (`tools/kites.py`). The state's guideline on wind turbines and protected species (2018, sections 2.2 and 4.1) asks to keep the density centres of the red kite free of further turbines. It is a guideline for authorities, no law.
We use the centres of the second state-wide count of 2021/22: 17.6 pairs per 100 km² or more, counted over 10 km around each nest (Hartmann, Kolbe & Steinborn 2023, Berichte des LAU 1/2023, p. 69, fig. 9). The boundary was traced in the printed map and fitted to the state boundary: 53 m off at the median, 122 m for nine points out of ten. The line itself is about 680 m wide, so we add 500 m.
All former places near Westerhausen and Warnstedt lie inside. In the older map (count of 2011 to 2013, Nagel et al. 2019, also in annex 7 of the guideline) the centre ended about 3 to 9 km north and east of them. So this result hangs on the newer count; the exact outlines are with the state agency. The tracing is not in the repository, and nests are neither used nor shown.
The places around Allrode are 8 to 12 km from the centre. Nests of red kites, black storks or eagle owls there are not known to us and could rule places out: the law sets 500 m around a red kite's nest as the closest zone and has 1,200 and 3,500 m checked (annex 1 to section 45b BNatSchG).

**Radar.** No land falls away. The weather service keeps 5 km around its weather radars free (15 km until the end of 2023); the nearest, Ummendorf (52.1601 N, 11.1761 E), is 55 to 57 km from the places. The armed forces check turbines within 50 km of the 18 air defence radars. We have no official list with coordinates; the nearest sites we know of, Auenhausen near Brakel and Gleina near Altenburg, are both more than 100 km away.
Routes for low-flying aircraft are not public.

**Regional plan.** The second draft of the sectoral plan for wind (26 February 2026) names 15 priority areas in the Harz region. None lies in Thale. The nearest are Siptenfelde-Güntersberge (78 ha, 1.4 km from the boundary), Wegeleben-Harsleben (4.5 km), Sargstedt-Aspenstedt-Halberstadt (9.1 km) and Badeborn-Quedlinburg (9.6 km).
Once the area target of the state or the region is met, turbines outside such areas are only allowed as an exception (section 249 (2) BauGB); a municipality may still designate areas of its own (section 249 (4)). The plan is a draft and may change. We show it and do not use it as a rule, since it would leave nothing.

**Wind.** Since 29 December 2026 the search uses our own corrected map (`tools/windfield.py`, see "A better wind map for the Harz" below), carried to 199 m: about 7.4 m/s at the 7 places, with a margin of 8 %. The range of the yield is this margin.
Before, it used the mean of two maps of the German weather service, which disagree: QuWind100 (1981 to 2010) gives about 7.9 m/s at the places, the older statistical wind field model (1981 to 2000), carried up to 199 m, about 7.2 m/s. With that mean the search found 7 places with 159 GWh (149 to 168) and, without the rule for the red kite, 22 places.

**Turbine.** 172 m rotor, 199 m hub, 285 m high, 7.2 MW: the type that the draft development plan no. 74 of Quedlinburg (March 2026) assumes. General power curve, not the maker's; 12 % losses assumed.

**Search.** A turbine is added, moved or removed as long as this raises the sum of yield minus 60 % of the yield at the reference site of the EEG (16.6 GWh). Outside southern Germany the support per kWh rises no further below 60 % (section 36h EEG).
The yield counts what turbines take from each other (Jensen wake model, 36 wind directions from the stations Harzgerode and Brocken): 5 % for the 7 places. They stand at least 5 rotors apart along the main wind (240 degrees) and 3 across. Groups of fewer than three are dropped.
Eight searches with different starts all found 7 places; with forest they found 21 to 26.

**Ruled out:** 1,000 m around homes, also those of neighbouring towns; 500 m around any address; 300 m around other buildings; nature reserves and Natura 2000 with 86 m for the rotor; 200 m along the motorway and power lines from 110 kV; 150 m along main roads and railways; 50 m around water; slopes over 10 degrees; the density centre of the red kite with 500 m around it. Felled and dead forest counts as forest, and so do glades.
Saxony-Anhalt has allowed wind turbines in forests again since July 2024. Landscape protection areas are open to them for now (section 26 BNatSchG).

**Not checked:** nests of protected birds, bats, low-flying military aircraft, noise and shadow, monuments, soil, free capacity of the power grid and the owners.

**How likely?** Allrode stays possible in theory, but there are more obvious places for wind than a town right in the Harz, and Thale will hardly get any. That is our assessment (27 December 2026), not a decision by the town: the draft regional plan has no wind area here, all 7 places lie in landscape protection areas, and with 1,200 m to homes only 3 remain. The page says so in the wind steps, and beside the wind choice in the tabs Mix and Simulation, whose 3 and 6 turbines are the town's assumption.

**Transport, a first check.** No obstacle in principle, as far as this check goes.

- Blades of the 172 m class are about 85 m long. A maker's guide for a 163 m rotor ([Nordex](https://uvp.niedersachsen.de/documents-ige-ng/igc_ni/B7FA3AC2-D5CA-4F08-9604-61517A914E08/05_1_Transport_Zuwegung_N163-6.x.pdf)) gives 79.7 m blades, vehicles of about 90 m, at least 4.5 m of road width and slopes up to 12 % on asphalt and 10 % on gravel, more with extra tractors.
- Blades of 85.85 m went to Bad Berleburg in 2026 on vehicles that raise them at an angle, over slopes of 12 to 16 % and through villages and hairpin bends ([trade report by the maker of the vehicles](https://www.windindustrie-in-deutschland.de/news/schwertransport-im-sauerland-85-meter-rotorblaetter-auf-anspruchsvoller-strecke-nach-bad-berleburg)). Such a transport can also fail: near Badenweiler a blade fell in an S-bend in August 2026 ([report](https://www.cleanthinking.de/rotorblatt-transport-windkraft/)).
- Four ways from the motorways to Allrode, measured by `tools/roads.py` (result: `data/roads.json`, method and assumptions at its top):

| Way | Length | Steepest 200 m | Bends under 60 m (tightest) | Flat blade hits houses | Raised blade hits houses |
|---|---|---|---|---|---|
| A 36, Thale, Friedrichsbrunn (L 240, L 239) | 21.5 km | 10.0 % | 16 (14 m) | at 2 places | no |
| A 36, Blankenburg, Hasselfelde (B 81, B 242, L 95) | 34.3 km | 12.2 % | 18 (18 m) | at 4 | at 3 |
| A 38, Nordhausen, Hasselfelde (B 4, B 81, B 242, L 95) | 45.3 km | 7.2 %, 30 % of the way without heights | 26 (18 m) | at 8 | at 1 |
| A 36, Quedlinburg, Harzgerode, Güntersberge (L 85, L 242, B 185, B 242, L 239) | 62.7 km | 8.2 % | 58 (16 m) | at 12 | no |

The test is rough: road lines are good to about a metre, the shapes of the two vehicles are assumed, and trees, walls, signs and power lines are not looked at. In the hairpin bends the blade would swing over the forest edge.

- **Limits known to OpenStreetMap:** 4.0 m of height on the B 4 in Nordhausen, 70 t on the L 242 near Ballenstedt. The short ways by Treseburg (L 93) and Breitenstein (L 236) are closed above 7.5 t and are not used. The bridge at the pond in Stiege has carried only 3.5 t since spring 2026 ([radio SAW](https://www.radiosaw.de/artikel/harz-zwei-bruecken-zu-marode-fuer-16-tonner)); it is not on the ways above.
- **Bridges on federal roads** ([BASt](https://www.bast.de/DE/Publikationen/Statistik/Bruecken/Zustandsnoten.html), March 2026): in the map sheets 4131, 4231, 4232, 4233, 4330 to 4333, 4430 and 4530 all bridges that carry federal roads have a load index of I to III on a scale from I (best) to V. Three have a condition of 3.0 or worse ("not sufficient" or worse): 4331602 (a vault of 1881, 3.9 m long, condition 3.0), 4331603 (5.1 m, 3.4), both around Hasselfelde and Stiege, and 4332550 near Harzgerode (12.9 m, 3.0). The list names only the map sheet, not the place, so we cannot say which way they lie on. Neither figure is a permit: the authority checks each bridge for each transport.
- **Bridges on state and district roads:** we found no public load data. On these ways that includes the 77 m bridge in Thale (L 240, L 92) and one of 20 m on the L 95 before Allrode. The heaviest tower parts weigh up to 98 t without the vehicle (Nordex guide).
- **The last stretch:** the 7 places lie 160 to 1,640 m from the nearest road, and 35 to 160 m from a mapped track or road. Tracks would have to be widened to about 4.5 m and made firm.

## Wind maps against real output

Question: which of the two wind maps of the German weather service is closer to reality? Calculated by `tools/windmaps.py` on 29 December 2026, result in `data/windmaps.json`.

**Answer:** neither. Around Thale the real wind lies between them, nearer to the older map. The mean of both fits best.

| Median of 988 turbines within 60 km of Thale, hub 90 to 170 m | Against output 2024 and 2025 | Against the yield of the first five years (493 turbines) |
|---|---|---|
| Older map, 1981 to 2000 | 10 % too low | 13 % too low |
| QuWind100, 1981 to 2010 | 24 % too high | 20 % too high |
| Mean of both | 7 % too high | 3 % too high |

These are wind speeds. If QuWind100 were right, the turbines would have to lose 45 % of their electricity on top of what they take from each other. If the older map were right, they would deliver 7 % more than turbines without any other loss could.
For the 6.5 and 8.2 m/s at 200 m named above this means about 7 m/s (6.7 to 7.3) on the low land.

**Germany** (15,300 turbines, hub 95 to 170 m): the older map fits in the middle (0 and 3 % too low), but is about 10 % too low in Saxony-Anhalt and about 10 % too high in Rhineland-Palatinate and Hesse. QuWind100 is 11 to 13 % too high, most of all in Thuringia (27 %) and Saxony-Anhalt (15 to 20 %).
In the Thuringian Basin and north of the Harz, QuWind100 shows wind almost as on the coast, and more than on the plateau of the Harz at the same height above ground. The output does not show that. We found no straight seams inside the map.

**How:**

1. The register gives place, hub height, rotor and power of each turbine; the yearly accounts of the four grid operators give the electricity fed in (all of 2025; 2024 only for 50Hertz and Amprion, the other files were not found).
2. The output is divided by how much wind the year had in that state (anemos Windreport 2024 and 2025: Saxony-Anhalt 102.9 and 90.4 % of the 20 years before).
3. A general power curve and a wake model (Jensen, neighbours within 6 km) turn output into wind speed at hub height.
4. The second way uses the yield of the first five years as a share of the certified reference yield of the type. The power curve drops out almost completely, and most of these years lie before the grid was often congested. Both ways give the same picture.

**Assumed:** 15 % of the electricity is lost to stand-still, cables, noise and bat limits, negative prices and a congested grid (8 % in the first five years). With 28 % the older map would be 17 % too low and QuWind100 15 % too high, about equally far off; with 8 % they would be 7 % too low and 28 % too high.

**Independent check:** four reports for wind farms in Saxony-Anhalt and Thuringia name the wind speed. These are all we found that do.

| Report | Height | Report | Older map | QuWind100 |
|---|---|---|---|---|
| [Quenstedt](https://www.uvp-verbund.de/documents-ige-ng/igc_st/FFBBF304-C87D-445E-B65D-24B1E8584E06/15.1.12.1%20%23%20Gutachtliche%20Stellungnahme%20TB%20Quenstedt%20Rev%203.pdf) | 149 m | 7.5 m/s | 6.0 | 8.6 |
| [Förderstedt](https://uvp-verbund.de/documents-ige-ng/igc_st/691B4963-0E44-49DF-9F19-C17CA6CEAEA3/Kapitel%2015%2FKapitel%2015%2F15_1_6_Statik%2F15_1_6%2002_Standsicherheitsnachweis_I17-SE-2020-377%20Rev.02_F%C3%B6rderstedt_SIGNED.pdf) | 166 m | 6.9 m/s | 5.8 | 8.6 |
| [Pfiffelbach](https://www.uvp-verbund.de/documents-ige-ng/igc_th/55fddb62-f65f-4619-b797-6dbf12d3ae80/BOREAS_TGA-Pfiffelbach-R1-final.pdf) | 166 m | 6.6 m/s | 5.8 | 8.7 |
| [Kindelbrück](https://www.uvp-verbund.de/documents-ige-ng/igc_th/cceef14a-1f5a-49ee-835c-9c829180cc15/Kap16_01.04_01_Gutachten_Standorteignu.pdf) | 140 m | 6.6 m/s | 5.7 | 8.5 |

**Limits:** the nearest turbines stand more than 20 km from Thale, all on the lower land around the Harz. For the plateau by Allrode, with other terrain, this proves nothing. The older map ends at 100 m and is carried up by us; at 90 to 110 m, where that hardly matters, the result is the same. Turbines stand where wind is good for their surroundings, so the test says little about valleys and forests. The maps describe 1981 to 2000 and 1981 to 2010; the wind has weakened by about 0.1 % a year since, too little to explain the gap.
At the two measuring masts in Karlsruhe and Hamburg QuWind100 is 10 to 16 % too low (its final report, table 15), so its error changes from place to place.

**What it changes here:** we made a corrected map from this, see the next section. The number of places stays 7.

## A better wind map for the Harz

Question: can the two wind maps, both off in different ways, be turned into a better one with real measurements? `tools/windfield.py`, 29 December 2026, result in `data/windfield.json`.

**Answer:** yes for the land around the Harz and for its lower plateau. On the high ridges it stays a rough guess.

Typical error (median) at places that were left out of the calculation and then predicted, with nothing nearer than 20 km used:

| Left out | New map | Mean of both maps | Older map | QuWind100 | Global Wind Atlas |
|---|---|---|---|---|---|
| 557 wind farms within 100 km of Thale | **4 %** | 6 % | 10 % | 17 % | 14 % |
| 250 wind farms in German uplands, 380 to 700 m | **4 %** | 9 % | 12 % | 9 % | 17 % |
| 17 wind farms above 650 m | **7 %** | 12 % | 17 % | 12 % | 12 % |
| 224 weather stations, compared with a map made from wind farms alone | **10 %** | 12 % | 11 % | 15 % | 20 % |
| 9 weather stations on mountain tops | 11 % | 13 % | 19 % | 18 % | 15 % |

**How:**

1. Each of 5,183 wind farms in Germany gives a mean wind speed at hub height from its output in 2023, 2024 and 2025, as in the section above.
2. For each farm we take the ratio between this wind and the mean of both maps.
3. A statistical model (Gaussian process) learns how this ratio depends on what the maps say, on height, hills and valleys, forest and buildings, and on where the farm lies. The free [Global Wind Atlas 4](https://globalwindatlas.info/) joins as a third hint: alone it is 14 to 17 % too high at the wind farms, but with it the new map is closer in the uplands (4.4 instead of 5.3 %) and above 650 m (7.1 instead of 8.8 %). For the Harz it uses the 3,911 farms within 300 km.
4. Wind farms do not stand on high mountain tops, and a map from farms alone gives only about 7 m/s for the Brocken, where the weather station measures 10.6 m/s. So 233 stations with 8 to 20 full years between 2006 and 2025 join in. Most measure at 10 to 15 m, are raised to 100 m by calculation and weigh little; those on mountain tops weigh more.
5. The ratio is then calculated for every square of 200 m and applied to the mean of both maps, for 100, 160 and 199 m above ground.

**How reliable:** the margin (one standard deviation) is 5 to 10 % on most of the land and 17 % and more on ridges. In the test with farms around the Harz, 82 % lay within one margin, among those above 650 m 65 %. 19 % of the map is ground on which hardly any wind farm stands (high Harz, steep valleys, towns): marked by hatching and in the third band of the GeoTIFFs.

**Allrode:** at the 7 places of our search the new map gives 7.0 m/s at 160 m and 7.4 m/s at 199 m, 2 % less than the mean of both maps (7.5 m/s), with a margin of 8 %. No turbine stands on this plateau; the number rests on other uplands. Few farms have hubs above 166 m, so 199 m is carried further up than the data reach.

**Other checks:** the four wind farm reports named above give 7.5, 6.9, 6.6 and 6.6 m/s; the new map 6.9, 6.9, 6.6 and 6.2; the mean of both maps 7.1, 7.1, 7.0 and 6.9. Two fit within 1 %, Kindelbrück is 6 % and Quenstedt 8 % too low. Four are too few to tell the maps apart.

**Assumed:** the losses (15 %) and the power curve as above. They shift the whole map by about 4 %, and the tests with wind farms cannot show it; the test with stations can only in part, because their wind is raised by calculation. The windiness of 2023 comes from the turbines themselves. Above mountain tops half the usual increase with height is assumed. How much stations weigh is our choice.

**Limits:** a first estimate for the region. It does not replace measurements on site. It is not an official map. The tab "Wind" uses it; the tabs Mix and Simulation still count on the yields of the heat plan.

## Battery and a solar park of the town

`tools/battery.py`, results in `data/battery.json`, shown in the tab "Battery" (`ehw/site/energy-battery.js`). A study of sizes; sites are in the next section.
Question: wind power is unlikely in Thale; could a solar park of the town with a large battery take its place?

**Coverage.** Share of the 77.9 GWh covered at the moment it is needed, battery run for the town, mean of 2010 to 2021. The solar systems of early 2025 are always included.

| New park, battery | Year | Nights March to October | November to February | December |
|---|---|---|---|---|
| none, none | 35 % | 0 % | 15 % | 10 % |
| none, 100 MWh | 47 % | 30 % | 17 % | 10 % |
| 40 MWp, none | 44 % | 0 % | 23 % | 16 % |
| **40 MWp, 100 MWh** | **67 %** | **71 %** | **32 %** | **21 %** |
| 40 MWp, 200 MWh | 70 % | 78 % | 33 % | 21 % |
| 120 MWp, 400 MWh | 85 % | 97 % | 60 % | 40 % |
| 6 turbines of the heat plan, 100 MWh | 78 % | 74 % | 62 % | 63 % |

- **About 100 MWh is the useful size with 40 MWp**: an average night needs 80 MWh. Twice the battery adds 3 points.
- **The winter stays open.** With 40 MWp and 100 MWh, 18.4 GWh are missing from November to February, 184 full batteries. Steep panels (65 degrees) bring December from 21 to 23 %.
- 40 MWp need about 53 ha at the 750 kWp a hectare of the heat plan. 546 ha of suited open land lie outside all protected areas, mostly cropland.

**Money.** Million EUR a year for 40 MWp and 100 MWh (25 MW), battery run for the price, ageing included:

| | 2023 | 2024 | 2025 | Dec 2025 to Nov 2026 |
|---|---|---|---|---|
| Income | 5.2 | 4.7 | 5.1 | 6.7 |
| Cost, middle (low to high) | 4.5 (3.5 to 5.8) | the same | the same | the same |
| Income when run for the town | 3.1 | 2.4 | 2.7 | 3.9 |

- Investment about 49 million EUR (24 park, 25 battery).
- The middle case pays, but narrowly, and at high cost only in the last period. If the battery earned half as much, it would lose money in the first three.
- A battery that follows the price covers 54 to 56 % of the need, one that follows the need 64 to 70 %, in the same years. The second would have lost 0.6 to 2.1 million EUR a year.
- 2026 was a year of high prices (mean 122 EUR/MWh from December 2025 to November 2026, against 79 in 2024). It should not be taken as normal.

**Assumed.** 600 EUR/kWp (500 to 800) for the park: Fraunhofer ISE has 700 to 900 for 2024, trade figures for parks over 10 MWp are 450 to 550, and the tender of December 2026 closed at 4.48 ct/kWh on average, which our middle (4.8 ct) already exceeds. 13.3 EUR/kWp a year to run it (ISE).
250 EUR/kWh (180 to 330) for the battery with grid connection: announced German projects cost about 330 EUR/kWh at two hours and 213 to 250 at four hours; worldwide surveys are lower. 2 % a year to run it, 90 % round trip, 15 years, 85 % of its size on average.
3.5 % interest above inflation, 30 years for the park. The new park may feed in 70 % of its power (EEG 2027). The coverage leaves this cap out, because the battery takes what is above it.

**How reliable.**

- Coverage in single years: 63 to 71 %. An even need day and night gives 66 %, a need mostly by day 69 %.
- Sun from Braunschweig instead of Leipzig changes the income by 3 % at most. Harzgerode has no sun record after September 2024; both stations are scaled to it over 2020 to 2023.
- The plan knows all prices of a month in advance. Planning one day at a time gives 1 % less, since prices are known a day ahead anyway; errors in the sun forecast are not included.
- Income from balancing power and trade within the day is left out. Trade reports see it as large in 2025 and falling, since many batteries compete for it.
- Not included: taxes, the site and its price, free capacity of the grid, support payments, heat pumps and electric cars. From 2029 new storage may have to pay grid fees (draft of the Bundesnetzagentur, August 2026; not decided when checked).
- Electricity of the park reaches homes over the public grid, with its fees. The town may run such plants if they are proportionate to its means (section 128 KVG LSA).

**Prices:** Bundesnetzagentur | SMARD.de, CC BY 4.0. The agency is checking the licence of the exchange prices, so only sums are in the repository; `battery.py fetch` loads the hours.

## Sites for the solar park

`tools/sites.py`, results in `data/sites.json`, shown in the tab "Battery", part "Sites for the park" (`ehw/site/energy-sites.js`). A first look, no planning proposal.

Open land (grass, cropland, bare ground) on a grid of 10 m, without protected areas of any kind (landscape protection included), roads, water, pits, landfills, solar parks, slopes over 15 degrees and north slopes over 5 degrees; 100 m to homes and 30 m to other buildings (our choice).
Land left after each rule, shown on the page step by step with a map in squares of 100 m (each square counts for the rule by which most of it falls away):

| Rule | ha left |
|---|---|
| All of Thale | 13,779 |
| Open land, no settlements, farmyards or pits | 4,930 |
| Without roads, water, solar parks, steep slopes and north slopes | 3,719 |
| Without nature reserves and Natura 2000 | 3,208 |
| Without landscape protection areas | 579 |
| 100 m to homes, 30 m to other buildings | 425 |
| Connected areas of 40 ha or more | 342 |

Fields less than about 70 m apart form one site. Four sites have 40 ha or more:

| Site | ha (300 m from homes) | MWp | Homes within 500 m | See at least half, of homes within 2 km | Teufelsmauer: distance, share seen | 110 kV substation |
|---|---|---|---|---|---|---|
| North of Warnstedt, by the gravel pit | 63 (63) | 47 | 0 | 0 of 889 | 2.8 km, 52 % | 3.2 km |
| Between Thale and Warnstedt | 158 (99) | 118 | 358 | 290 of 2,876 | 1.9 km, 33 % | 0.9 km, a line crosses it |
| North-east of Weddersleben | 74 (74) | 55 | 1 | 243 of 754 | 2.1 km, 100 % | 3.2 km |
| By the railway at Neinstedt | 48 (36) | 36 | 43 | 495 of 1,018 | 1.0 km, 99 % | 1.9 km |

- **The town marks the same four areas** in its heat plan (p. 63, figure 41, "Potenzielle Freiflächen für Photovoltaik"), compared by eye. The two searches are separate, though both leave out protected land. The plan says it has not yet checked spatial planning (section 4.9) and wants to look into solar parks from 2026 to 2029 (measure A.3).
- **The order is our judgement**, from the view of homes, the view from the Teufelsmauer and the way to the grid. Soil and planning (below) gave no reason to change it.
- **Motorway:** 167 ha within 200 m of the A 36 would suit, all of it in landscape protection areas. The plots of the solar park at Westerhausen were first taken out of one.
- **Gravel pit Warnstedt-Timmenrode:** a landfill for inert waste of 19.5 ha is planned there, for 25 to 30 years ([notice of the district](https://stadt.bodetal.de/fileadmin/user_upload/Dokumente/Bauamt/Bauamt_Bekanntmachungen/Bekanntmachung_Auslegung.pdf)). Its study names midwife toad, sand lizard and other animals of the pit.
- **View:** lines of sight over the Copernicus height model of 30 m with trees and houses, from 4 m above it at every address and 6 m at Königstein and Mittelsteine to 2.5 m high panels. An estimate: single hedges are missing, and in the largest site a park would fill only a third.
- **Not checked:** owners, soil quality field by field (about 97 to 99 % is cropland), free capacity in the grid, floods, protected animals, whether the site can get support payments.

**Soil and planning.** `tools/siterules.py`, results in `data/site_rules.json`.

| Site | Soil, mean points | Cells with 70 points or more | Regional plan, share of the site |
|---|---|---|---|
| North of Warnstedt, by the gravel pit | 69 | 76 % | 61 % reserve area for drinking water, 3 % for mining |
| Between Thale and Warnstedt | 63 | 13 % | 77 % reserve area for farming |
| North-east of Weddersleben | 77 | 100 % | 89 % reserve area for mining, 10 % priority area for drinking water |
| By the railway at Neinstedt | 64 | 40 % | 91 % priority area for drinking water |

- **Soil:** Müncheberg Soil Quality Rating of cropland, 0 to 102 points (SQR1000 V1.0, BGR): 60 to 70 medium, 70 to 85 high. A sample of other open land in Thale has a mean of 72. The cells are 250 m wide, but the soil map behind them is 1:1,000,000, too coarse to rank the sites. The soil survey of the state (LAGB, 1:10,000) is open data, but its server sent no data in three tries on 28 December 2026.
- **Regional plan:** measured on the map 1:100,000 (REPHarz 2009, as of 17 May 2011), placed by roads and railways to about 50 m. No site lies in a priority area for farming. The map is protected by copyright, so only the shares are here.
- **State plan 2026** (Landesentwicklungsplan, section 6.2.2): solar parks should take at most 2.5 % of a municipality unless it shows a greater need for its supply (G 6.2.2-4), 344 ha for Thale; effects on landscape, nature, soil and farming have to be set out (Z 6.2.2-2); priority areas for farming are for farming alone (Z 7.1.1-7), except agri-PV. It names no rule for solar parks in areas for drinking water.
- **Draft addition to the regional plan** (second draft of 26 February 2026, section 3.5; not in force): prefers fields of low to medium yield by the soil rating of the state agency LAU (G 3.5-2) and allows solar parks in reserve areas for mining until the deposit is used (G 3.5-10). A ban in reserve areas for farming, described in a [planning paper of Quedlinburg of February 2024](https://www.quedlinburg.de/PDF/5_%C3%84nderung_FNP_Solarpark_Nordost_Begr%C3%BCndung.PDF?ObjSvrID=3771&ObjID=1873&ObjLa=1&Ext=PDF&WTR=1&_ts=1708352892), is no longer in it.

## The verdict

`tools/verdict.py`, results in `data/verdict.json`, shown first in the energy section (`ehw/site/energy-verdict.js`). Our own assessment, not a plan of the town.
Share of the 77.9 GWh covered at the moment it is needed, battery run for the town, mean of 2010 to 2021. Half of the roofs means 46 GWh a year, today's panels included.

| Supply | Year | March to October | November to February |
|---|---|---|---|
| Solar of early 2025 | 35 % | 45 % | 15 % |
| Half of the well-suited roofs | 43 % | 54 % | 22 % |
| The same and a park of 40 MWp | 47 % | 58 % | 27 % |
| The same and a battery of 100 MWh | 74 % | 91 % | 40 % |
| For comparison: half of the roofs and the battery, no park | 65 % | 84 % | 30 % |
| No new roofs, park and battery | 67 % | 86 % | 32 % |
| All well-suited roofs, park and battery | 78 % | 94 % | 49 % |
| Half of the roofs, park, battery and six wind turbines | 90 % | 97 % | 76 % |

- **The order is our judgement**: roofs need no land, the park roughly pays for itself, the battery only just does at middle costs (see "Battery and a solar park of the town"). By coverage alone the battery comes before the park.
- **A sixth of all energy:** 77.9 of 454 GWh, both for 2022 and without the pumped-storage plant (567.8 minus 113.8).
- Not included: the cost of the roofs, the grid, heat pumps and electric cars, and water power (6 to 15 GWh a year, see "Water power").

**What helps in winter.** Share covered from November to February, when Thale needs 27.0 GWh. Each row starts from half of the roofs, the park of 40 MWp and the battery of 100 MWh:

| | November to February | Single years 2010 to 2021 |
|---|---|---|
| The three steps | 40 % | 36 to 43 % |
| Battery of 400 MWh | 46 % | 39 to 51 % |
| The panels of the park at 65 degrees | 41 % | 35 to 44 % |
| Park of 120 MWp, battery of 400 MWh | 66 % | 61 to 72 % |
| 21.6 GWh of wind nearby | 66 % | 58 to 74 % |
| 43.2 GWh of wind nearby | 76 % | 69 to 84 % |
| 21.6 GWh of wind, a quarter of the heat from heat pumps with outside air | 50 % of 38.7 GWh | 40 to 60 % |
| The same with 25.5 % less heat needed and ground heat | 56 % of 33.9 GWh | 47 to 65 % |

- **Wind nearby:** 21.6 GWh are 12 MW at 1,800 full hours, about two turbines of 7 MW. The hours come from the mast in Quedlinburg, on the flat land north of the Harz; 39 % of the yield falls in the four months. A share counts when the wind blows, as if the electricity went to Thale. No farm, price or contract is checked.
- **Example:** Halberstadtwerke plan 9 to 15 turbines of at least 7 MW and a cooperative ([ZfK, 13 March 2026](https://www.zfk.de/unternehmen/halberstadt-gruendet-genossenschaft-fuer-einen-windpark)). Over 3,000 signatures were collected against it; the city council was to rule on the petition on 7 April 2026 and declared it inadmissible ([Volksstimme](https://www.volksstimme.de/lokal/halberstadt/buergerbegehren-windkraft-stadtratwind-raeder-entscheidung-4229369)).
- **Cooperative:** measure ÖB1 of the climate concept, high priority, within three years.
- **Heat pumps:** the quarter is our example. Heat need 281.2 GWh, 77 % of it for rooms, 25.5 % less by 2045 (heat plan, p. 35 and 41). Heat for each unit of electricity: 3.4 with outside air, 4.3 with ground heat, means of 61 and 16 systems in older houses ([Fraunhofer ISE 2025](https://www.ise.fraunhofer.de/content/dam/ise/de/documents/presseinformationen/2025/3025_ISE_PI_Waermepumpen-heizen-auch-im-Altbau-klimafreundlich.pdf)), kept the same on cold days, which flatters outside air. Need for rooms follows the cold below 15 degrees.
- **Waste heat of industry:** 18 GWh a year in the heat plan (p. 68), 14.9 in the climate concept (p. 7). The page uses the heat plan, which names its source. Waste water: 10.9 GWh in the text of the climate concept, 10.6 in its chart; the heat plan (p. 68) finds it possible, but not economical, because the heat networks are more than 1 km from the sewage works.

## Tools

- `tools/verdict.py` calculates the steps of the verdict. Results: `data/verdict.json` and `ehw/site/energy/verdict.js`.
- `tools/register.py` counts systems by year. Result: `data/register.json`. It writes sums only, because small systems belong to private homes.
- `tools/weather.py`, `lod2.py`, `roofs.py`, `no_roofs.py`, `summary.py` calculate the roof potential, in this order; `balance.py` then compares need and supply (`data/balance.json`). Result: `data/roofs.json`. Input files go to the folder named in `ENERGY_DATA`. Results for single houses stay out of the repository.
- `tools/panels.py` searches for solar panels in the aerial images. Result: `data/panels.json`, sums only.
- `tools/land.py` finds open land that is not ruled out for solar parks or wind. Result: `data/land.json`.
- `tools/turbines.py` searches for places for wind turbines (needs numba). Result: `data/turbines.json`; `tools/turbines.py best` writes the steps and the best places, ten at most, to `data/wind_steps.json`, and `tools/page.py wind` the page's copy of both.
- `tools/battery.py` calculates a battery with a solar park of the town: coverage and money. Result: `data/battery.json`; `tools/page.py battery` writes the page's copy.
- `tools/sites.py` finds sites for that solar park. Result: `data/sites.json`; `tools/page.py sites` writes the page's copy.
- `tools/siterules.py` adds soil and regional plan for these sites. Result: `data/site_rules.json`.
- `tools/windmaps.py` tests the two wind maps against the real output of wind turbines. Result: `data/windmaps.json`, medians only.
- `tools/windfield.py` corrects both wind maps with wind farms and weather stations. Result: `data/windfield.json`; the map itself (GeoTIFF, one of them read by `turbines.py`) stays out of the repository.
- `tools/kites.py` fits the traced density centre of the red kite to coordinates, for `turbines.py`.
- `tools/roads.py` checks four ways to Allrode for blade transports. Result: `data/roads.json`.
- `tools/left.py` takes the found panels off the well-suited roofs. Results: `data/left.json` and `ehw/site/energy/left.js`, sums by street and district only.
- `tools/sample.py` draws the random modules for the check of chimneys and windows.
- `tools/page.py` writes the data of the page to `ehw/site/energy/`.
- `tools/satellite.py` shows one spot year by year in Sentinel-2 images.

## Reports

- [Climate concept 2025, short version](https://stadt.bodetal.de/fileadmin/user_upload/Redakteur-Klimaschutz/Dokumente/iKSK_Thale_2025_-_Kurzversion.pdf)
- [Heat plan, final report of 11 December 2025](https://stadt.bodetal.de/fileadmin/user_upload/Redakteur-Klimaschutz/Dokumente/251211_Abschlussbericht_KWP_Thale.pdf)
- [Regional wind plan, second draft](https://www.rpgharz.de/seite/844435/laufende-aufstellungsverfahren.html)

## The cable car as an example

`tools/lift.py`, result in `ehw/site/energy/lift.js`, shown in the tab "Roofs" (`ehw/site/energy-lift.js`).

- **Documented:** both stations of the cable car carry solar panels in the aerial photo of 29 May 2026. The main motor has 198 kW ([operator](https://www.seilbahnen-thale.de/bodetal/kabinenbahn)). The operator also runs two water power plants ([Volksstimme, advertisement](https://www.volksstimme.de/varia/anzeige-unvergessliche-erlebnisse-bei-der-seilbahnen-thale-erlebniswelt-4108559)).
- **Measured:** about 850 m² of panels, 830 to 900 depending on how dark a cell must be to count.
- **Estimated:** 145 to 190 kWp (0.17 to 0.22 kWp/m²) and 110 to 170 MWh a year (750 to 900 kWh/kWp, assumed for flat roofs in a gorge). Divided by 198 kW: 550 to 850 hours at full power. The real need of the cable car is not known.
- **Not known:** how much of its electricity comes from these panels, who owns them, and since when they are there. The register of 9 February 2025 lists no system at the stations, so they are probably newer. The operator's page "Ökologischer Fußabdruck" gave a server error on 27 December 2026; read it once it works again.
- In the model the panels of the valley station sit 2.6 m further up the slope than in the photo, because the modelled hall is a little shorter there. The top station was rebuilt from the photo and the laser surface model (DOM1, 2024).
