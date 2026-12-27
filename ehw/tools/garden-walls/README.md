# Garden and yard walls

Walls, retaining walls, hedges and garden fences of Thale and its villages for `ehw/site/gardens.js`, all in one small file, `ehw/site/gardens-data.js`.

1. Map data into `DATA/`: run `../terrain-bake/ov.py` there with `BOX=10.83,51.62,11.20,51.86` for `base infrastructure`, `buildings building` and `divisions division_area`.
2. `python3 measure.py DATA PHOTOS LOD2` writes `DATA/heights.json`, in about 20 seconds. `PHOTOS` holds the state survey's aerial images (DOP20) as `32EEENNNN_date_rgb.jpg`, `LOD2` its 3D buildings as `LoD2_32_EEE_NNNN_2_ST*.gml.gz`.
3. `python3 bake.py DATA` writes `gardens-data.js`. Run it again when `streets/` changes. Changed ground heights need no new run.

Needs numpy, scipy, shapely, pyproj, pillow.

**How a height is measured.** A wall is as high as its shadow is long, times the tangent of the sun's height. The sun's position follows from the date and the hour, and the hour is found by trying which one puts the shadows of the surveyed houses where the photo is dark. Used are the flights of 29 March 2014 and 21 April 2016, when the trees were bare. Each line is measured in pieces of about 5 m, and the middle value counts, so that a tree or a house beside it spoils only its own piece.

**How good it is.** The two flights differ by 0.3 m for walls and 0.5 m for hedges (median; one in five by more than 0.8 and 1.3 m). At Kloster Wendhusen the sun comes out within 2 degrees of the hand measurement there. In 19 random places looked at, the mapped lines lie on the real wall, hedge or fence, mostly within half a metre.

| | Length | Height measured | Height mapped | Height assumed |
|---|---|---|---|---|
| Walls | 4.5 km | 2.7 km | – | 1.8 km (1.6 m) |
| Retaining walls | 1.2 km | 0.2 km | 0.3 km | 0.7 km (1 m) |
| Hedges | 12.2 km | 7.1 km | – | 5.0 km (1.4 m) |
| Garden fences | 22.5 km | – | 0.5 km | 22.1 km (1.2 m) |

- Only what OpenStreetMap has is shown. Many gardens are not mapped there, so a missing wall does not mean that there is none.
- Fences count as garden fences up to 25 m from a house. Those further out bound fields and are left out.
- Left out too: Kloster Wendhusen (`wendhusen-walls.js` has its own walls) and the works yard.
- Material, colour and thickness are assumed, and private gardens get no detail on purpose.
- Shown for today only, since the age of the walls is not known.
