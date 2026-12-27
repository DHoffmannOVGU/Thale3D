# Wider town

Bakes the town with all its villages into squares of 3.2 km for `ehw/site/areas.js`. One file per square, 11 to 220 KB, plus `far.js` with the simple houses.

1. `python fetch.py DATA` fetches ground heights and land cover (needs `../terrain-bake/laser.py`, rasterio).
2. Map data into `DATA/ov/`: run `../terrain-bake/ov.py` with `BOX=10.83,51.62,11.20,51.86` for the types building, water, land, infrastructure, segment, division_area.
3. The survey's 3D buildings (LoD2 CityGML, 2 km tiles, EPSG:25832) as `.gml.gz` into `DATA/gml/`. Without a tile its houses come from OpenStreetMap, with assumed heights and gable roofs.
4. `python bake.py DATA OLD` writes the files. `OLD` holds `H.npz` from `../terrain-bake/bake.py`, so that the squares meet the inner one.

5. `python town.py DATA OLD` gives the houses of Thale itself their surveyed heights and roofs: `ehw/site/town-roofs.js` and `areas/town_*.js`. Run it again when the outlines in `geo.js` or `terrain-data.js` change. The survey offers no LoD2 tile 636_5734.

   Houses that the survey's 3D buildings lack get a simple roof (level, leaning, gable or hip) fitted to its surface model of August 2024 (`surface.py`), an own source with less accuracy: DOM1 minus DGM1, 1 m. Put the GeoTIFFs of the 2 km tiles into `DATA/surface/`; where a 20 cm model (bDOM20) lies there too, it wins. On 243 buildings that have both, the ridge was off by 0.3 m and the eaves by 0.4 m or less for half of the houses from 60 m² up. Tree crowns above a roof spoil it, such houses keep assumed heights. `photo-check.json` lists what was seen by eye on the aerial photos of May 2026: gone, or built since.

   Of 421 houses without a 3D building: 361 measured this way, 30 gone or never a building, 30 still assumed (state 2026-12-27).

About half a minute each. Needs numpy, scipy, shapely, pyproj, lxml, rasterio.

| Measured or mapped | Assumed |
|---|---|
| Ground heights, 20 m apart (laser scan) | Colours of walls and roofs |
| Outlines, roof faces and heights of houses in the survey's tiles | Heights and roofs of houses in the villages that only OpenStreetMap has |
| Heights and simple roofs of most other houses in Thale itself (surface model 2024) | Heights of the few under trees or built since |
| Roads, water, rock, outline of the two dams | Dam shape, rock heights, road widths |
| Where woods are | Single trees, their kinds and heights |
| | Which houses stood in earlier years: a share by year, not real dates |
