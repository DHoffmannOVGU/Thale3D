# Credits and licences

Keep this file up to date when a source is added, and name the source in the Sources panel of the page too (`ehw/site/data.js`).

The project's own code, texts and 3D models: © 2026 Thale 3D contributors, [CC BY-NC-SA 4.0](LICENSE). The licence does not cover the material below, which keeps the licence named there.

| What | Where | Source | Licence |
|---|---|---|---|
| Pictures of the ironworks on the start page, rendered from our own model | `ehw/site/start/` | This project | [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) |
| Works photos of 1930, 1985 and about 1994, unchanged | `ehw/site/photos/` | © Hüttenmuseum Thale, via museum-digital, objects 2406 to 2408 | [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) |
| Places and sizes of halls and chimneys, measured on an aerial photo of 1953 | `ehw/site/data.js`, `ehw/site/buildings.js`, `ehw/tools/photo-matching/aerial-1953/` | © GeoBasis-DE / LVermGeo ST, aerial photo 153-7/5071; measured and changed | [dl-de/by-2-0](https://www.govdata.de/dl-de/by-2-0) |
| Outlines of buildings, river, railway, park, roads and rock | `ehw/site/geo.js`, `ehw/site/terrain-data.js` | © OpenStreetMap contributors, via Overture Maps | [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) |
| Ground heights, resampled | `ehw/site/terrain-data.js` | © LVermGeo Sachsen-Anhalt and © GDI-Th, via Mapterhorn | [dl-de/by-2-0](https://www.govdata.de/dl-de/by-2-0) |
| Ground heights, resampled | `ehw/site/terrain-data.js` | © LGLN Niedersachsen, via Mapterhorn | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| Land cover, resampled | `ehw/site/terrain-data.js` | © ESA WorldCover 2021, contains modified Copernicus Sentinel data (2021) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| Buildings of the villages: outlines, roof faces and heights (LoD2), simplified | `ehw/site/areas/` | © GeoBasis-DE / LVermGeo ST, changed | [dl-de/by-2-0](https://www.govdata.de/dl-de/by-2-0) |
| Ground heights of the wider town, resampled | `ehw/site/areas/` | © LVermGeo Sachsen-Anhalt, via Mapterhorn | [dl-de/by-2-0](https://www.govdata.de/dl-de/by-2-0) |
| Land cover of the wider town, resampled | `ehw/site/areas/` | © ESA WorldCover 2021, contains modified Copernicus Sentinel data (2021) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| Roads, water, rock, dams and further buildings of the wider town | `ehw/site/areas/` | © OpenStreetMap contributors, via Overture Maps | [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) |
| Facts about the villages, in our own words | `ehw/site/villages.js` | Wikipedia, Vattenfall (data sheet Wendefurth), Komoot; linked at each village | Facts only, no text taken over |
| Facts in the texts of the landscape focus points, in our own words | `ehw/site/focus.js` | Wikipedia (Bode Gorge, Hexentanzplatz, Roßtrappe, Teufelsmauer) and Regionalverband Harz, Natura-Tipp 4; linked at each point | Facts only, no text taken over |
| Solar and hydropower counts by year | `energy/data/register.json` | © Bundesnetzagentur, Marktstammdatenregister, via [open-MaStR](https://zenodo.org/records/14843222), state of 9 February 2025, summed up | [dl-de/by-2-0](https://www.govdata.de/dl-de/by-2-0) |
| Roof solar potential, houses with their roofs, and hourly balance | `ehw/site/energy/`, `energy/data/roofs.json`, `energy/data/balance.json` | © GeoBasis-DE / LVermGeo ST (LoD2, DOM1), changed; heights via Mapterhorn; Deutscher Wetterdienst (hourly sun, wind, temperature), changed | [dl-de/by-2-0](https://www.govdata.de/dl-de/by-2-0), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| Solar panels found on roofs, summed up by year | `energy/data/panels.json` | © GeoBasis-DE / LVermGeo ST (aerial images DOP20 of 2014 to 2026, LoD2), evaluated | [dl-de/by-2-0](https://www.govdata.de/dl-de/by-2-0) |
| Labelled roof images from France, used to train the search for solar panels; not included here | `energy/tools/panels.py` | Kasmi et al., [BDAPPV](https://zenodo.org/records/7358126) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| Company map: names, addresses, kinds and websites of businesses, joined and corrected | `ehw/site/companies-data.js` | Overture Maps places, release 2026-12-16: Meta, Microsoft, BrightQuery, Uberall | [CDLA-Permissive-2.0](https://cdla.dev/permissive-2-0/) |
| The same | `ehw/site/companies-data.js` | Foursquare Open Source Places, via Overture Maps, © 2024 Foursquare Labs, Inc. | [Apache-2.0](https://www.apache.org/licenses/LICENSE-2.0) |
| The same | `ehw/site/companies-data.js` | AllThePlaces, via Overture Maps | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| The same: check whether a business is there, and businesses that the other lists lack | `ehw/site/companies-data.js` | © OpenStreetMap contributors, November 2024, via Daylight Map Distribution | [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/), which therefore covers the joined list as a database |
| Address points, used to place the companies | `ehw/site/companies-data.js` | © GeoBasis-DE / LVermGeo ST, changed, via OpenAddresses and Overture Maps | [dl-de/by-2-0](https://www.govdata.de/dl-de/by-2-0) |
| Boundaries of the municipality and its villages, used to sort the companies | `companies/build.py` | © OpenStreetMap contributors, via Overture Maps | [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) |
| Single facts on companies (is it there, employees, founding year) | `companies/review.txt` | Town of Thale (lists of practices, care homes and housing companies, development plan 2040), Die Deutsche Wirtschaft, Implisense, harz.news, exhibitor list of Schweissen & Schneiden 2025 | Facts only, no text taken over |
| Course of the Bode, positions of pylons and lift stations | `ehw/site/river.js`, `ehw/site/lifts.js` | © OpenStreetMap contributors, via Overture Maps | [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) |
| Facts about the lifts and the railway, in our own words | `ehw/site/lifts.js`, `ehw/site/train.js`, `ehw/site/focus.js` | [Seilbahnen Thale](https://www.seilbahnen-thale.de/bodetal/kabinenbahn), Wikipedia (Bodetal-Seilbahn, Thale Hauptbahnhof), [Lift-World](https://lift-world.info/en/lifts/15766/datas.htm), [DB Regio](https://regional.bahn.de/regionen/sachsen-anhalt/wir/dieselnetz-sachsen-anhalt), [Railcolor News](https://railcolornews.com/2026/05/31/disa-lint-train-appears-in-sachsen-anhalts-new-standard-livery/) | Facts only. Photos were only looked at; none is included, and the operators' logos are left out on purpose |
| Colour values of the page | `ehw/site/colors.css` | Website of the town of Thale, stadt.bodetal.de, read on 27 December 2026 | Colours only; the town's coat of arms, logo and typeface are not used |
| Sun, rain and radar values for Thale, clipped and summed up | `sources/results/` | Deutscher Wetterdienst, Climate Data Center | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| Yearly air values of four stations | `sources/results/air.json` | Umweltbundesamt mit Daten der Messnetze der Länder und des Bundes | Credit asked for, no licence named |
| Emissions and waste reports within 10 km, summed up by year | `sources/results/emissions-register.json` | Umweltbundesamt, PRTR 2007 to 2024, thru.de | No licence named on the pages read |
| three.js r160 with OrbitControls and BufferGeometryUtils | `ehw/site/vendor/` | © three.js authors | MIT, see `three-LICENSE.txt` |

The photo files carry their credit inside the image file as well. Keep it there.
