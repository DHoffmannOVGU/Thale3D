# Trees of the woods

Makes `ehw/site/wood-near.js`, `wood-far.js`, `wood-open.js` and `areas/wood_*.js`, read by `ehw/site/woods-map.js`.

```
python fetch.py DATA            # tree species (DLR 2022) and land cover (ESA WorldCover 2021)
python canopy.py ZIPS DATA/canopy  # height above ground from the survey's <tile>_dom1.zip and <tile>_dgm1.zip; needs numpy and pillow only
python bake.py DATA [square ...]    # near, far, or a square such as -2_1; all without a name
python check.py DATA            # the checks below; needs near
```

Needs numpy, scipy, rasterio, pyproj. The survey's servers refuse cloud computers; fetch the 100 tiles (2.2 GB) on an ordinary one. Surface: August 2024. Ground: laser scans of 2019 and 2021.

## How

- **Trees:** one in each square of 10 m up to 2.1 km from the works, of 20 m further out. It is the highest tree top in the square (in the large ones the top nearest to the middle), with its height and its place to a third of the square. Where the leaves are closed but no top stands out, the height is that of the leaves and the place is random. Below 3 m nothing counts as a tree.
- **Kinds:** read from the satellite map at the tree, 10 m. Where it has none, the nearest one within 50 m. Douglas firs are drawn as spruces, "other broadleaf" as beech, oak or birch.
- **Lost conifers:** squares that the satellite map marks as lost between 2017 and 2023 and where the surface model shows no tree. They stand again in earlier years and in the forest view of 2014 to 2018. Their heights are assumed: around 22 m, the middle height of those found one by one.
- **In the tile of the forest analysis** (`forest/`, 2 x 2 km) that analysis counts: the lost trees and their heights, the cleared ground, and whether a tree is a conifer. Run `bake.py` again after `forest/page.py`.
- In squares of 20 m the page draws two more conifers beside each one, with nearly the same height, because they are narrow.

## Checks (28 December 2026)

- Heights against the tree list of `forest/`, which comes from the finer 20 cm model of the same flight: 11,600 trees less than 2.5 m apart, median difference 0.4 m, 95 % within 2 m. Not an independent flight.
- The rule for lost conifers against the trees found one by one: 96 % of its 10 m squares have one in or beside them, but it covers only 73 % of the lost trees and 77 % of the cleared ground.
- Kinds: the makers' F1 score is 0.94 for spruce, 0.95 for beech, 0.98 for pine, 0.89 for alder, 0.76 for oak. Of the 20,937 conifers lost from 2018 to 2024, 87 % lie on loss there; but of the conifers still standing in the gorge, mostly single ones, only a quarter are conifers on it. Nobody has checked kinds in the field.

## Limits

- Trees felled after August 2024 still stand. Lost broadleaf trees count as conifers outside the tile, because the map does not tell.
- Earlier years show today's heights.
