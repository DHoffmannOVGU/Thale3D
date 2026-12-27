# Teufelsmauer near Weddersleben

`bake.py` makes `site/wall-data.js` (ground on a 10 m grid, rocks from afar; loaded with the page) and `site/wall-detail.js` (fine rocks, ground, trees and paths; loaded when someone comes near). `site/wall.js` draws them.

    pip install numpy scipy scikit-image pillow pyproj pyfqmr pmtiles rasterio
    python fetch.py data          # laser ground and land cover
    python bake.py data ../../site   # about 40 seconds

## Input

| File in the data folder | What | Source |
|---|---|---|
| `dgm.npz` | Ground without rocks' tops and plants, laser scan (DGM1) | LVermGeo ST via Mapterhorn, by `fetch.py` |
| `wc.npz` | Land cover | ESA WorldCover 2021, by `fetch.py` |
| `sv/<part>_bdom20.npz`, `sv/<part>_points.npz` | Surface with rocks and trees every 20 cm, with colour and infrared (bDOM20, flown on 13 August 2024) | LVermGeo ST, by hand |
| `sv/<part>_dop20.png` | Aerial image, 20 cm (DOP20, 29 May 2026) | LVermGeo ST, by hand |

The state survey answers only from some networks, so the last two are cut out by hand from the open data download at <https://www.lvermgeo.sachsen-anhalt.de/>, tiles 326425736, 326425734, 326445736 and 326445734. Position is EPSG:25832, heights DHHN2016, row 0 is north.

| Part | Easting | Northing |
|---|---|---|
| papen (Papensteine) | 642100 to 642860 | 5736680 to 5737080 |
| mittel (Mittelsteine) | 642980 to 643560 | 5736260 to 5736680 |
| koenig (Königstein and the long wall) | 643580 to 644200 | 5735930 to 5736260 |

`_bdom20.npz`: `z` (float32, metres above sea level) and `bounds` (west, south, east, north). `_points.npz`: `x`, `y` from the south-west corner, `r`, `g`, `b`, `nir`.

## What is measured and what is not

- Measured: position, outline and top of the rocks, the ground, places, heights and crown widths of single trees and shrubs inside the three parts, bare paths and heath. The survey states 0.5 m for the accuracy of its surface.
- Stone is told from plants by infrared, close to a line along the crest that was drawn by hand on the aerial image (`CREST`). Small rocks away from it are missing.
- The surface is seen from above. It holds nothing about overhangs or vertical faces, and high, narrow walls come out slightly sloped. Ledges, joints and overhangs are therefore made up: blocks along layers that rise towards the west, as on photos.
- Ground under the stone is filled in from around it.
- By eye after photos: colours and grain of the stone. Assumed: kinds of trees, and all trees outside the three parts.
