# Energy for Thale

What Thale needs, what it already produces and what solar roofs, open-land solar and wind could add.
State: data collection. Nothing of this is on the page yet.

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

- **Roof solar.** Town: the heat plan (p. 61 f.) takes 50 % of the ground area of every building over 50 m², 0.22 kWp/m² and 1,000 kWh/kWp, a method from the KEA-BW guide: 153,600 MWh, of which 60 % are called feasible by 2045.
  The climate concept (p. 7) says 100,700 MWh. Own calculation: the same rule on OpenStreetMap outlines (via Overture Maps) gives about 166,000 MWh. A calculation with slope, direction and shade is planned here.
- **Wind.** Town: the heat plan (p. 67) assumes 6 turbines of 4 MW with 1,800 full-load hours, between Westerhausen and Warnstedt and between Allrode and Friedrichsbrunn: 43,200 MWh.
  It says that regional planning is still to be considered (p. 80). The second draft of the regional wind plan was on public display from 23 March to 26 May 2026.
- **Open-land solar.** Town: 148,500 MWh on areas the town chose, at 750 kWp per hectare (p. 62 f.).
- **Solar park Westerhausen.** Own check: absent in the satellite image of 8 September 2023, present on 28 August 2024. The register gives 25 July 2024 as its start.

## Planned: finding places for wind turbines ourselves

Once the data is there, we search for the places in Thale where wind turbines would make sense.
How many there are is a result of the search, not set beforehand. We then compare it with the town's assumption of 6 turbines and 43,200 MWh.
The result will be a study, not a planning proposal.

| Input | State |
|---|---|
| Wind at hub height, by hour and direction | open |
| Terrain | available (Mapterhorn, see `ehw/tools/terrain-bake/`) |
| Homes and distances to them | outlines available (OpenStreetMap), use of many buildings unknown |
| Forest | available coarsely (ESA WorldCover), finer from the forest work |
| Protected areas | open, OpenStreetMap looks incomplete here |
| Power lines and substations | available (OpenStreetMap), free grid capacity unknown |
| Wind areas and distance rules of the regional plan | open, second draft of 2026 |

## Tools

- `tools/register.py` counts systems by year. Result: `data/register.json`. It writes sums only, because small systems belong to private homes.
- `tools/satellite.py` shows one spot year by year in Sentinel-2 images.

## Reports

- [Climate concept 2025, short version](https://stadt.bodetal.de/fileadmin/user_upload/Redakteur-Klimaschutz/Dokumente/iKSK_Thale_2025_-_Kurzversion.pdf)
- [Heat plan, final report of 11 December 2025](https://stadt.bodetal.de/fileadmin/user_upload/Redakteur-Klimaschutz/Dokumente/251211_Abschlussbericht_KWP_Thale.pdf)
- [Regional wind plan, second draft](https://www.rpgharz.de/seite/844435/laufende-aufstellungsverfahren.html)
