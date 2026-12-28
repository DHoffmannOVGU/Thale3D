# Schurre

`bake.py` makes `site/schurre-data.js` (ground every 2 m and the paths; loaded with the page) and `site/schurre-detail.js` (the slope as a fine mesh, where broken rock lies, the walls along the path; loaded when someone comes near). `site/schurre.js` draws them.

    pip install numpy scipy scikit-image pillow pyproj lxml pyfqmr
    python bake.py data ../../site   # about a minute; a third path saves a picture of what was read as rock, broken rock and path

Run it again after a change of `terrain-data.js` in this area or of `../rosstrappe/bake.py`: both squares of ground meet at z = 480 with the same heights.

## Input

Open data of the state survey, <https://www.lvermgeo.sachsen-anhalt.de/>, EPSG:25832, row 0 is north.

| File in the data folder | What |
|---|---|
| `dgm1_32_638_5732_2_st_2024.tif`, `dgm1_32_638_5734_2_st_2024.tif` | Laser ground every metre (DGM1), whole tiles |
| `dop20_2026-05-29.png` | Aerial image, 20 cm, cut to 638880 to 639520 E, 5733460 to 5734120 N |

## What is measured and what is not

- Measured: shape and height of the slope, the ledges of the path with every bend, where broken rock and where rock faces lie.
- The course of the path is from OpenStreetMap and moved onto the ledges in the laser scan, 0.8 m on average. The path is drawn about two metres wide.
- Under trees the aerial image shows no ground; broken rock is taken to go on under single trees.
- Made up after photos: single stones, joints in the faces, the dry walls along the path. They stand where the path crosses broken rock.
