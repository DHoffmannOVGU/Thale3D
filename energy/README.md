# Energy for Thale

What Thale needs, what it already produces and what solar roofs, open-land solar and wind could add.
State: data collection. Nothing of this is on the page yet.

## Figures so far

| Figure | Value | Status |
|---|---|---|
| Final energy 2022, all uses | 567,812 MWh | town, climate concept 2025 (short version), p. 9 |
| Electricity 2022, all sectors | about 191,700 MWh | town, heat plan 2025, p. 39 |
| of which the Wendefurth pumped-storage plant | about 113,800 MWh | derived: industry 189,945 MWh with it, 76,132 MWh without (climate concept, p. 6) |
| Electricity without that plant | about 77,900 MWh | derived, assumes the whole difference is electricity |
| Solar systems at the end of 2022 | 403 with 11,298 kWp | counted in the register; the town names 406 with 11,333 kWp |
| Solar systems on 9 February 2025 | 968 with 41,566 kWp, of which 26,974 kWp on open land | counted in the register |

- **Hydropower.** The town counts 88,756 MWh of hydropower for 2022 and concludes that renewables cover about 53 % of the electricity.
  The register lists only 6.4 MW of hydropower without pumped storage, which could give at most 56,000 MWh if it ran at full power all year.
  So most likely much of that figure is electricity the pumped-storage plant gave back. It equals 78 % of what the plant took in, a normal value for such plants.
  This is our reading, not confirmed by the town.
- **Roof solar.** The heat plan (p. 61) takes 50 % of the ground area of every building over 50 m², 0.22 kWp/m² and 1,000 kWh/kWp: 153,600 MWh, of which 60 % are called feasible by 2045.
  The climate concept says 100,700 MWh. Slope, direction and shade are not considered.
  The same rule on OpenStreetMap outlines (via Overture Maps) gives about 166,000 MWh.
- **Wind.** The heat plan (p. 67) assumes 6 turbines of 4 MW with 1,800 full-load hours, between Westerhausen and Warnstedt and between Allrode and Friedrichsbrunn: 43,200 MWh.
  The report prints "43,2 MWh/a", which must mean GWh. It does not check the regional plan (p. 80).
  The second draft of the regional wind plan was on public display from 23 March to 26 May 2026.
- **Open-land solar.** 148,500 MWh on areas the town chose, at 750 kWp per hectare (p. 62 f.).
- **Solar park Westerhausen.** Absent in the satellite image of 8 September 2023, present on 28 August 2024. The register gives 25 July 2024 as its start.

## Tools

- `tools/register.py` counts systems by year. Result: `data/register.json`. It writes sums only, because small systems belong to private homes.
- `tools/satellite.py` shows one spot year by year in Sentinel-2 images.

## Reports

- [Climate concept 2025, short version](https://stadt.bodetal.de/fileadmin/user_upload/Redakteur-Klimaschutz/Dokumente/iKSK_Thale_2025_-_Kurzversion.pdf)
- [Heat plan, final report of 11 December 2025](https://stadt.bodetal.de/fileadmin/user_upload/Redakteur-Klimaschutz/Dokumente/251211_Abschlussbericht_KWP_Thale.pdf)
- [Regional wind plan, second draft](https://www.rpgharz.de/seite/844435/laufende-aufstellungsverfahren.html)
