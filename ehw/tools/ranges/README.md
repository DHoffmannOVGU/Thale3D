# Maps of where plants and birds live

Makes the files in `ehw/site/ranges/`: one map per species, 21 by 17 km around Thale, in squares of 25 m. The page shows them at `#plants-<id>-map` and `#animals-<id>-map`.

```
python ../area-bake/fetch.py <folder>     # ground heights and land cover
python fetch.py <folder>                  # finds, OpenStreetMap, tree heights, tree species
python grid.py <folder>                   # measures every square
python fit.py <folder> "Hepatica nobilis" # also "Lunaria rediviva" and "Calluna vulgaris"; prints the test
python export.py <folder>                 # writes the files for the page
python check.py <folder>                  # finds inside the finished maps
```

Needs numpy, scipy, scikit-learn, rasterio, pyproj, shapely, pyarrow, pmtiles and pillow. Finds stay in the folder and never go into Git or onto the page.

## Three ways to a map

**Learned from finds** (liverleaf, honesty, heather). Squares with a precise find are compared with squares where people recorded other plants, so that busy paths do not look like good habitat. The map is the mean of a logistic regression and a random forest on 15 measures of the land. Tested by hiding whole blocks of 1.25 km:

| Species | Finds | Squares | Hidden finds in the best 5 % of the land | in the best 20 % |
|---|---|---|---|---|
| Liverleaf | 80 | 51 | 73 % | 83 % |
| Honesty | 44 | 40 | 68 % | 91 % |
| Heather | 54 | 42 | 56 % | 80 % |

The first maps spread into farmland far from any find. So values are cut at the 2nd and 98th percentile, and the maps are limited to wood (heather: not on fields, buildings or water). These limits were chosen after seeing the first maps, so the test is slightly kind to them.

**Rules** (butterbur, feather grass, adonis, pink, aster, yew, lime, dipper, red kite, falcon, black stork). Too few precise finds, or learning did not help: for the red kite the best 20 % of the land held only 18 % of the hidden finds. The rules are in `export.py`, their reasons and checks in `MAPS` in `ehw/site/ranges.js`. Rare species are drawn in squares of 500 m on purpose (`coarse`).

**Satellite map** (beech, oak, spruce, pine, alder). "Tree Species Germany 2022" of the German Aerospace Center, 10 m, F1 score of its makers: pine 0.98, spruce 0.94, beech 0.95, oak 0.76, alder 0.89. The precise finds of trees here are too few to check it ourselves. Single trees, such as the old pines on the crags, are not in it.

## Traps

- The accuracy that a record states can be wrong. Records from NABU|naturgucker say 25 m but often lie at the centre of a whole area. Only data sets in `OK` in `model.py` are used.
- GBIF stalls on long downloads, so `fetch.py` asks for small pages and tries again.
- There is no open soil map for the area, and nobody has checked the maps in the field.
- After new maps, compare the numbers in the texts of `ranges.js` with what `fit.py`, `export.py` and `check.py` print.
