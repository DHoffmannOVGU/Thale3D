# Terrain for the EHW Thale model

1. `python laser.py <data> near|mid|far` cuts laser-scan ground heights from the Mapterhorn tiles (download.mapterhorn.com).
2. `python fetch.py near|mid|far` cuts the ESA WorldCover land cover to size (npz files, written to ~/dem).
3. `python ov.py base water` (also `base land`, `base infrastructure`, `transportation segment`, `buildings building`), run in `<data>/ov/`.
4. `python bake.py <data> terrain-data.js` writes the file that terrain.js loads.
5. `python relevel.py <data of ../area-bake> <data>` works out the 20 m heights of the inner level and of all squares of the wider town by the same rule (`land.py`), so that they meet without a step. Then bake the river again (`../river-bake`). This step alone is enough after a change to `FLAT`.

To extend into the Harz, add a square to `LV` in bake.py with a finer step, aligned to the grid lines of the level around it
(for example 20 m steps around Treseburg inside the 80 m level), and its land cover cut in fetch.py. terrain.js cuts the hole
and picks the finest level by itself. The baked squares must be nested or separate, and the levels up to 20 m steps must stay near the works.
bake.py keeps the works yard, the station and the railway up to x = 600 m exactly at height 0 (`FLAT`). The works of the past stand on this level ground, because no heights from before the demolition are known. The real yard is not level: about 4 m higher at the station, up to 12 m lower at the Bode in the north-east. `../yard-bake/` bakes that real ground, which the page shows from 2019 on. The park, St. Petri and Zehnpfund stand on their real slope (5 m level `park`); `CLEAR` marks where no houses are filled in.
At the end it prints model and laser heights at a few check points.

Compared with the laser scan on 2026-12-27, at the 15,400 buildings of the town outside the works: half within 0.1 m, 98 % within 1 m, 49 more than 2 m off. What remains are steep slopes that a 20 m grid cannot follow.
