# Roßtrappe crag

`bake.py` makes `site/crag-data.js` (ground every 2 m, trees, railings; loaded with the page) and `site/crag-detail.js` (the rock as a fine mesh, the slab with the hoofprint, shrubs; loaded when someone comes near). `site/crag.js` draws them.

    pip install numpy scipy scikit-image pillow pyproj shapely lxml pyfqmr
    python bake.py data ../../site   # about a minute

`granite.py` holds the joints and the packing of meshes, shared with `../hexentanzplatz/cliffs.py`.

Run it again after a change of `terrain-data.js` in this area.

## Input

All from the open data download of the state survey, <https://www.lvermgeo.sachsen-anhalt.de/>, tile 326385732, cut out by hand. EPSG:25832, 639180 to 639640 E, 5733280 to 5733800 N, row 0 is north, heights DHHN2016.

| File in the data folder | What |
|---|---|
| `bdom20.npz` | `z` surface with rocks and plants every 20 cm (bDOM20, 13 August 2024), `rgbi` its colour and infrared, `bounds` |
| `dop20_2018-04-09.png` | Aerial image without leaves, 20 cm |
| `dop20_2026-05-29.png` | Aerial image, 20 cm |
| `dgm1_32_638_5732_2_st_2024.tif` | Laser ground every metre (DGM1), whole tile |

## What is measured and what is not

- Measured: outline, height and slope of the crag, places, heights and crown widths of trees and shrubs, light and dark stone. Railings are traced from the image of 2018.
- The north-west face lies in shadow on the images, so there the shape comes from the laser ground alone, which is smoother.
- Seen from above, a steep face holds few points. Joints, slabs and overhangs in the faces are therefore made up after photos, as are the cushions on the trodden slab.
- Hoofprint: size after a hiking guide (70 by 55 by 13 cm), shape after photos, place from OpenStreetMap (a few metres), direction assumed. The slab is flattened next to it, because water stands in the whole print on photos.
- By eye after photos: colours of the stone, look of the railings, the cross. Assumed: kinds of trees, looks of the benches, railings since 1900 (a postcard of 1907 shows some).
