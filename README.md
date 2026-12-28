# Thale 3D

3D models and maps about the history and landscape of Thale in the Harz. An independent project based on real data and sources, not a page of the town or a museum.

The page opens on an open 3D map of the town with a teaser for each of nine subjects: history, legends, businesses, towns, places to stay and eat, trails, energy, nature and animals. A second map shows all places, from the Hexentanzplatz to the Teufelsmauer. All of them share one landscape.

The largest focus point is the former ironworks and enamel works, the Eisen- und Hüttenwerke Thale (EHW): seven dates from 1686 to today, production steps with moving machines, a guided tour, historical works photos over the model, and the real landscape around it. The page is in English and German.

| Folder | Content |
|---|---|
| `ehw/site/` | The page itself. Plain JavaScript modules, no build step; three.js is in `vendor/` |
| `ehw/tools/area-bake/` | Turns heights, map data and the survey's 3D buildings into the squares of the wider town in `ehw/site/areas/` |
| `ehw/tools/river-bake/` | Turns the laser scan into the bed and banks of the Bode |
| `ehw/tools/terrain-bake/` | Turns laser-scan heights, land cover and map data into `terrain-data.js` |
| `ehw/tools/yard-bake/` | Real ground, trees, ground colours, parking bays and cars of today's works yard and station |
| `ehw/tools/street-bake/` | Measures street widths on aerial images and turns mapped streets into carriageways, footways and kerbs in `ehw/site/streets/` |
| `ehw/tools/garden-walls/` | Measures mapped walls and hedges by their shadows on aerial images and turns them, with garden fences, into `ehw/site/gardens-data.js` |
| `ehw/tools/teufelsmauer/` | Turns the survey's 20 cm surface and aerial image into the rocks, trees and paths of the Teufelsmauer |
| `ehw/tools/photo-matching/` | Works out where the photographers stood, to place vanished halls |
| `ehw/tools/` (others) | The remaining folders bake one place or subject each, such as the Tierpark, the trails or the cliffs; `docs/focus-points.md` names them |
| `rain/` | Calculates heavy rain and the flood of 1925 in Thale for the focus point in `ehw/site/rain/` |
| `energy/` | Works out what sun, wind, water and a battery could give the town, for the focus point Energy |
| `forest/` | Follows the Harz forest tree by tree through laser scans and aerial images |
| `companies/` | Builds the company map: fetches open place data, joins it and applies the hand review |
| `docs/focus-points.md` | How the start page and the map work and how to add a focus point |
| `sources/` | Catalogue of open data on Thale, with fetch script and small results |
| `docs/data.md` | Where large data lives |
| `docs/hosting.md` | Imprint, privacy and licences: what is needed before the page goes public |
| `scripts/check.mjs` | Checks before a merge |
| `scripts/preload.mjs` | Lists the files a browser fetches ahead; run it after adding a script |

New subjects keep their tools in their own folder next to `ehw/`. What the page shows of them is a focus point in `ehw/site/`.

## Run it

```
python3 -m http.server 8000 -d ehw/site
```

Then open http://localhost:8000. Opening `index.html` as a file does not work, because browsers only load modules from a server.

## What is certain and what is not

This is a reconstruction, not a survey. The page has a "Show certainty" button for the buildings, and its Sources panel says what is documented, estimated or assumed.

## Credits and licences

See [CREDITS.md](CREDITS.md). The works photos may only be used non-commercially. The project's own code, texts and 3D models are under [CC BY-NC-SA 4.0](LICENSE): use and change them with credit, non-commercially, and share changes under the same terms. Material from others keeps its own licence, and the files made from OpenStreetMap are databases under the ODbL.
