# Heavy rain and flood in Thale

Calculates where water runs and collects in Thale during a cloudburst, and makes the files for the focus point "Rain and flood" (`ehw/site/rain/`). It is an illustration, not an official hazard map, and says nothing reliable about a single house.

## Run it

Python with numpy, scipy, numba, rasterio, shapely, pyproj, pyarrow, pmtiles and Pillow, plus gcc. Working data goes to `data/rain/`, which Git ignores (about 15 GB with all results).

```
python osm.py                                             # buildings, streams, culverts, roads, land use
python landcover.py                                       # ESA WorldCover
python heights.py 633500 5728500 10500 9500 ../data/rain/dgm.npz
python catch.py                                           # which land drains into the town
python prep.py 2 633600 643600 5728600 5737800 ../data/rain/in2.npz
python check.py                                           # solver against cases with a known answer
python simulate.py ../data/rain/in2.npz 100 0 10800 A     # 45 mm, nothing seeps in
python simulate.py ../data/rain/in2.npz 100 1 10800 C     # 45 mm, normal soil
python simulate.py ../data/rain/in2.npz extreme 0 10800 B # 100 mm, nothing seeps in
python official.py                                        # federal map for the comparison
python stats.py                                           # figures for the texts in ehw/site/rain/cases.js, and the comparison
python export.py base; python export.py case A a; python export.py case C c; python export.py case B b
python flood.py; python flood_stats.py; python export.py case F f   # flood of the Bode, December 1925
```

A case takes about an hour on four cores.

## Method

- `swe.c` solves the two-dimensional shallow water equations: finite volumes, first order, HLL fluxes, hydrostatic reconstruction after Chen and Noelle (2017), implicit Manning friction. `check.py` compares it with a lake at rest (stays still to a thousandth of a millimetre), a dam break on dry ground (mean error 5 mm at 2 m depth), steady rain on a slope (depth 4 to 11 % below the Manning value) and the water balance (0.05 %).
- Cells of 2 x 2 m, averaged from the state's 1 m laser scan. 9.6 million cells cover 39 km²: the town and everything that drains into it. The land that drains to the Bode in the gorge above the town is left out.
- Water that reaches the edge of the area leaves. The Bode starts at its level on the day of the laser scan, without high water from the upper Harz.
- Houses are solid. Rain on a roof reaches the nearest open cell.
- Rain: KOSTRA-DWD-2020 of the Deutscher Wetterdienst, grid cell 123158, once in 100 years: 18.7 mm in 5 minutes, 30.0 in 15, 37.4 in 30, 45.2 in 60 (uncertainty 13 to 24 %), arranged as Euler type II, the peak after 15 to 20 minutes. The extreme case is 100 mm spread evenly over an hour, the amount the federal map uses.

## Included, assumed, left out

| | |
|---|---|
| Included | Ground, buildings, 77 culverts mapped in OpenStreetMap, and the openings under mapped bridges. The ground model squeezes narrow openings in dams, so 93 of them are widened (`bridges.py`): the mapped railway bridge over the Silberbach, for example, would otherwise act as a dam |
| Assumed | Width of the passages under bridges: 4 m for a stream, 2.5 to 8 m for a road or path. Culvert diameters: 1.2 m for the Steinbach, 1.0 m for Silberbach, Kottbach and Reinickenbach, 0.8 m for other long ones, 0.6 m for the rest, none blocked. Roughness by land cover (Manning 0.018 for roads to 0.12 for forest). Losses with "normal soil": curve numbers 70 (forest) to 98 (sealed), medium moisture, a soil that takes in water slowly |
| Left out | Sewers, mud and debris, cellars, kerbs and walls smaller than the grid, culverts not on the map |

## Compared with the federal map

`official.py` fetches the [Hinweiskarte Starkregengefahren](https://gdz.bkg.bund.de/) of the BKG (1 m cells). It uses the same rainfall amounts, and no seepage or sewers either. `stats.py` compares the highest levels of the first two hours in the town (3.5 x 2.3 km), without buildings and rivers. "Within 6 m" is the share of one flooded area that has the other one within 6 m.

| Case, water at or above | Ours | Theirs | Ours within 6 m of theirs | Theirs within 6 m of ours |
|---|---|---|---|---|
| 45 mm, 0.1 m | 172 ha | 121 ha | 83 % | 95 % |
| 45 mm, 0.3 m | 92 ha | 43 ha | 56 % | 92 % |
| 45 mm, 0.1 m, without the Silberbach valley | 92 ha | 78 ha | 90 % | 94 % |
| 45 mm, 0.3 m, without the Silberbach valley | 34 ha | 26 ha | 79 % | 89 % |
| 100 mm, 0.1 m | 230 ha | 174 ha | 85 % | 95 % |
| 100 mm, 0.3 m | 163 ha | 83 ha | 58 % | 92 % |
| 100 mm, 0.1 m, without the Silberbach valley | 117 ha | 108 ha | 90 % | 92 % |
| 100 mm, 0.3 m, without the Silberbach valley | 63 ha | 49 ha | 74 % | 88 % |

Ours is larger mainly because of the Silberbach. The federal map is calculated in separate blocks, and one ends on this stream west of the town (UTM 32N 638700, 5736250), so its water does not reach the town there. Ours follows it through. This has not been checked with the BKG.

## The flood of 30 December 1925

`flood.py` lets the Bode rise evenly to 350 m³/s in two hours and stay there for one, starting about 1 km above the inn Königsruhe. The peak comes from [Wikipedia](https://de.wikipedia.org/wiki/Bodetal), which gives no gauge; the records of the state's water agency could not be reached. Reported is also a rise of [4.5 m above normal](https://de.wikipedia.org/wiki/Jungfernbr%C3%BCcke_(Thale)) in the gorge. In the calculation the water within 100 m of the inn is 2.5 to 4.8 m deep at the peak with a rough bed (Manning 0.06), and 2.0 to 4.7 m with a smoother one (0.04). That is the same order, not a proof. The pace is assumed, and ground, houses and bed are those of today. Ice, driftwood and jams at bridges are left out, and the laser scan does not see the bed below the water. The Rappbode dam was built later.
