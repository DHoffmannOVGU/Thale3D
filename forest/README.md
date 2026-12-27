# Single trees from free images (tile 326385732, 2 × 2 km, Bode gorge and Hexentanzplatz)

Made only from open data of the state survey: aerial images of 29 Mar 2014, 21 Apr 2016, 9 Apr 2018, 13 Aug 2024 and 29 May 2026, a surface model from the 2024 flight and the ground model. © GeoBasis-DE / LVermGeo ST, dl-de/by-2-0, edited.

## Results (`results/`)

| File | Content |
|---|---|
| `trees.csv.gz` | One row per tree: E, N (EPSG:25832), height, crown width, kind, status, vanished between, confidence |
| `regrowth.csv.gz` | Cleared ground in 5 m cells: share cleared, mean height in 2024, share with plants of 1 to 5 m |
| `growth.csv.gz`, `growth.json` | For the same cells: share green in August 2024, share with plants of 2 to 5 m; areas, kinds of standing wood and the check |
| `summary.json`, `alignment.json`, `reliability.json` | Counts; how well the images line up; all scores per plot |
| `plots.json`, `marks.json` | The 48 test plots (and 12 for tuning) and the crowns marked by eye |
| `*.jpg` | Good, typical and bad places, and a map of the lost conifers |

`status`: *standing* and *dead standing* are as of August 2024. *gone* 2014-2016 and 2016-2018 means that the green needles are gone (dead or felled); 2018-2024 means that the crown is missing in the height model. *unclear* means that a tall crown stands there now which may be another tree, so these rows can repeat a tree listed as standing. `height` of a lost tree comes from its lean in the old images (about ±4 m).

## How it works

1. `prepare.py` turns the raw files into arrays. Height = surface model − ground model.
2. `lean.py`: the images of 2014 to 2018 are not true orthophotos, a 22 m tree leans 3 to 7 m, up to 13 m. The lean is fitted on stands that still exist and on the shift between the old images.
3. `conifers.py`: crowns that are green in the leafless images. `kind.py`, `kind2024.py`: conifer or broadleaf. Larch is leafless in these images and counts as broadleaf.
4. `sweep.py`: tree height from the lean, by stereo between the old images. Changed from the plan, because the position of a lost tree cannot be known without its height. Where stands still exist, the result has no offset to the height model and 85 % lie within 4 m. The lean was fitted partly on the same stands, so this is not a fully independent test.
5. `track.py`: follows each conifer to 2024. `trees2024.py`: trees standing in 2024 from height and brightness.
6. `result.py`, `score.py`, `pictures.py`: list, scores, pictures. `canopy2026.py`: tree cover in 2026 from colour.

7. `growth.py`: what is green again on the cleared ground, and how much of the standing wood is leafless in spring.

Order: fetch, prepare, lean, conifers, kind, plots, trees2024, sweep, kind2024, canopy2026, track, result, growth, score, pictures. Each file starts with its call. Needs numpy, scipy, scikit-image, scikit-learn, tifffile, imagecodecs, laspy[lazrs], pillow. Scores of the two checks on lost or standing trees were judged by hand and are stored in `reliability.json`.

## How reliable it is

Test plots of 25 × 25 m, drawn at random, marked by eye before any detection was drawn on them. The eye was Claude's, nobody checked on site.

| Group | Plots | Marked | Found | Missed | False |
|---|---|---|---|---|---|
| Conifers of 2018 that are now gone | 14 | 306 | 292 | 14 | 45 |
| Broadleaf 2024 | 5 of 12, the other 7 cannot be separated by eye | 47 | 35 | 12 | 21 |
| Steep gorge 2024 | 12 | 124 | 68 | 56 | 37 |
| Dense conifers in 2024 | 4 of 10, compared with the crowns of 2018 | 175 | 67 | 108 | 19 |

The match is generous (the top must lie inside the marked crown). Shifting the detections by 6 m still "finds" 118, 23, 43 and 48 trees, so only the first row is far better than chance; the other three are moderately better.

Lost or still standing, 60 random trees judged by eye without knowing the answer:

| Answer of the list | Confirmed | Contradicted | Cannot tell |
|---|---|---|---|
| Gone 2014-2016 | 8 | 2 | 2 |
| Gone 2016-2018 | 7 | 3 | 2 |
| Gone 2018-2024 | 10 | 0 | 2 |
| Conifer still standing in 2024 | 3 | 0 | 9 |

2024 to 2026: of 24 claimed losses the eye confirmed 2 and contradicted 11. The list therefore claims no losses after 2024.

Green again in 2024: the limit (NDVI 0.48) was set on 48 random points and checked on 48 new ones, judged by eye before the values were seen. Of 21 points green to the eye 19 were called green, of 11 dry or dead ones 7 were called not green; 16 were in shade or unclear. The share called green is 76 % (69 to 84 % for limits of 0.50 and 0.45). Corrected for these errors it is about 73 %, or 33 ha; with so few points this is a rough figure.

## Weak points

- Dense conifers and the shaded gorge in 2024: the height model runs crowns together.
- Broadleaf crowns are often split or merged. In more than half of the plots even the eye cannot separate them.
- Bare dead stems are too thin for the height model. Long stem shadows show that some trees listed as gone 2018-2024 still stand as bare stems.
- Single trees lost before 2018 inside a closed stand are missed when neighbours fill the gap. How many is not measured.
- Young trees were marked by eye on the 2026 image, but none of the 35 stands out in the 2024 heights. Only areas are given, and neither the species nor whether it was planted. Tall grass and bramble count as growth too.
- About half of the conifers listed as standing in 2024 do not look like conifers in the summer image; broadleaf trees may have closed the gap. Their confidence is lowered.

## On the page

`page.py` writes `ehw/site/forest-data.js` from the results, and `ehw/site/forest.js` shows it as a focus point. It also writes `clearings.js`, 10 m cells that keep the cleared ground open in the general view. Rows marked *unclear* are left out there. `forest-story.js` tells the method in steps; its plots, scores and two image parts are written to `ehw/site/forest/`. The trees of plot L5 moved by the worked out lean lie 0.3 m (median) from the crowns marked by eye.

## 2030 to 2050, a projection

`ehw/site/forest-future.js` carries the young wood on from August 2024 by six summers. It is not a result of the images. Start is the mean height of each 5 m square (partly grass and brambles).

| Case | Growth a year | Based on | Typical height 2030 | Over 2 m | Over 5 m |
|---|---|---|---|---|---|
| slow | 12 to 18 cm | rowan browsed by deer in the high Harz, up to 1.86 m about 16 years after the storms of 1990 (Keidel et al. 2008) | 1.8 m | 15 ha | 0 ha |
| middle | 30 to 45 cm | median heights 17 years after the storm Kyrill, 43 areas in the Harz, Solling and Kaufunger Wald, trees from 1.3 m (NW-FVA, WieWaKa, table 8) | 3.0 m | 32 ha | 2 ha |
| fast | 60 to 91 cm | birch 10 m high at 10 to 12 years (FVA Baden-Württemberg 2009) | 5.0 m | 38 ha | 21 ha |

Assumed: the mix of kinds (stems per hectare in the same report, without Douglas fir), a spread of ± 40 % between trees, three lost summers where nothing was green in 2024, and 7 % of the squares without trees (plots without regeneration in Potterf et al. 2026). Old trees stay as in 2024; new losses are not included.

From 2030 on each tree enters a height curve of its kind at its height of 2030 and goes along it. Classes and sources are at the top of `forest-future.js`: yield tables of NW-FVA (Albert et al. 2021, mean height) for spruce, beech and oak, the national forest inventory in Bavaria (LWF) for birch, and the birch curve scaled down for rowan, which is an assumption.

| Year | Typical height slow, middle, fast | Over 5 m | Over 10 m |
|---|---|---|---|
| 2040 | 4.1, 7.5, 11.7 m | 13, 36, 41 ha | 0, 8, 28 ha |
| 2050 | 6.6, 12.0, 17.6 m | 29, 41, 41 ha | 8, 28, 40 ha |

The authors of the tables advise against using them for more than 20 years ahead. Dying young trees, thinning and new trees on the empty 7 % are left out.
