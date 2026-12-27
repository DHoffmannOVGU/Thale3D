# Wider town

Bakes the town with all its villages into squares of 3.2 km for `ehw/site/areas.js`. One file per square, 11 to 220 KB, plus `far.js` with the simple houses.

1. `python fetch.py DATA` fetches ground heights and land cover (needs `../terrain-bake/laser.py`, rasterio).
2. Map data into `DATA/ov/`: run `../terrain-bake/ov.py` with `BOX=10.83,51.62,11.20,51.86` for the types building, water, land, infrastructure, segment, division_area.
3. The survey's 3D buildings (LoD2 CityGML, 2 km tiles, EPSG:25832) as `.gml.gz` into `DATA/gml/`. Without a tile its houses come from OpenStreetMap, with assumed heights and gable roofs.
4. `python bake.py DATA OLD` writes the files. `OLD` holds `H.npz` from `../terrain-bake/bake.py`, so that the squares meet the inner one.

5. `python town.py DATA OLD` gives the houses of Thale itself their surveyed heights and roofs: `ehw/site/town-roofs.js` and `areas/town_*.js`. Run it again when the outlines in `geo.js` or `terrain-data.js` change. The survey offers no LoD2 tile 636_5734.

About half a minute each. Needs numpy, scipy, shapely, pyproj, lxml.

| Measured or mapped | Assumed |
|---|---|
| Ground heights, 20 m apart (laser scan) | Colours of walls and roofs |
| Outlines, roof faces and heights of houses in the survey's tiles | Heights and roofs of houses that only OpenStreetMap has |
| Roads, water, rock, outline of the two dams | Dam shape, rock heights, road widths |
| Where woods are | Single trees, their kinds and heights |
| | Which houses stood in earlier years: a share by year, not real dates |
