# Works yard and station of today

The page has two grounds here. Until 2018 the yard is level, as the works of the past stand on it and no older heights are known. From 2019 on it is the real one, from about 5 m higher at the station to about 12 m lower at the Bode. `ehw/site/relief.js` switches between them, `ehw/site/yard.js` draws what belongs to today.

1. `python bake.py DATA PHOTOS` writes `ehw/site/yard-data.js`: heights every 4 m (2 m where the ground is uneven), single trees and 16 tones of the ground.
2. `python parking.py PHOTOS` writes `ehw/site/yard-parking.js`: painted lines, bays and parked cars. It also writes `/tmp/parking.jpg`, the lines and cars drawn over the photo. Look at it after each run.
3. Streets: `python ../street-bake/bake.py DATA yard`.

`DATA` holds `surface/` (DGM1 and DOM1 of 2024 as `dgm1_32_E_N_2_st_2024.tif`) and `ov/building.geojson` (see `../terrain-bake/ov.py`). The courses of the Bode and its side arm come from `bode-data.js`. `PHOTOS` holds the aerial images (DOP20) of 29 May 2026. Run `bake.py` again when `terrain-data.js` or `bode-data.js` change, since the edges are fitted to them.

Needs numpy, scipy, shapely, pyproj, rasterio, Pillow, opencv.

**How good it is.** Against the laser scan the baked heights are off by 0.013 m in the middle and by less than 0.11 m at 99 % of the points. At 212 houses in and around the yard, 3 are more than 1 m off and none more than 2 m; before it was 79 and 54.

**Building on it.** Build on the level ground, inside `level(f)` if it is loaded later, then call `settle(object)`: it moves everything between the two grounds. Halls are moved in one piece by `seat()` in `buildings.js`; their floor lies at the lowest ground plus 0.6 of the difference between lowest and highest.

| Measured | Assumed |
|---|---|
| Ground, 2024 | The level ground before 2019 |
| Place and height of trees, 2024 | Kinds of trees, some trees inside closed young wood |
| Bays, lines, place and rough colour of the cars, 29 May 2026 | Car models |
| Outline of the halls (LoD2) | Height of the floor inside a hall |
