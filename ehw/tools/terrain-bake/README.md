# Terrain for the EHW Thale model

1. `python laser.py <data> near|mid|far` cuts laser-scan ground heights from the Mapterhorn tiles (download.mapterhorn.com).
2. `python fetch.py near|mid|far` cuts the ESA WorldCover land cover to size (npz files, written to ~/dem).
3. `python ov.py base water` (also `base land`, `base infrastructure`, `transportation segment`, `buildings building`), run in `<data>/ov/`.
4. `python bake.py <data> terrain-data.js` writes the file that terrain.js loads.

To extend into the Harz, add a square to `LV` in bake.py with a finer step, aligned to the grid lines of the level around it
(for example 20 m steps around Treseburg inside the 80 m level), and its land cover cut in fetch.py. terrain.js cuts the hole
and picks the finest level by itself. The baked squares must be nested or separate, and the levels up to 20 m steps must stay near the works.
bake.py keeps the works yard, station and railway exactly at height 0 (`FLAT`). The park, St. Petri and Zehnpfund stand on their real slope (5 m level `park`); `CLEAR` marks where no houses are filled in.
At the end it prints model and laser heights at a few check points.
`relevel.py` works out one area of the 20 m level again after `FLAT` has changed, without the full bake; run ../river-bake afterwards.
