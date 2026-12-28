# Heavy rain and flood in Thale

Calculates where water runs and collects in Thale during a cloudburst, and makes the files for the focus points "Heavy rain" (Nature) and "The flood of 1925" (History), both in `ehw/site/rain/`. The rain view runs in three short steps: the rain today, what helps, and the same rain with these measures. It is an illustration, not an official hazard map, and says nothing reliable about a single house.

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
python sites.py                                            # tries a dam at every place along the streams; PROTECTED=folder with the protected areas
python measures.py all; python measures.py basins   # the input with measures; needs the state's 3D buildings in data/rain/lod2/
python simulate.py ../data/rain/in2_all.npz 100 1 10800 CM     # 45 mm, normal soil, with all measures
python simulate.py ../data/rain/in2_basins.npz 100 1 10800 CB  # only basins and fields
python stats.py CM CB
python export.py base; python export.py case C c; python export.py case CM m; python export.py measures CM; python simulate.py ../data/rain/in2_basins.npz 100 1 21600 P; python closeup.py P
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

## The measures

`measures.py` changes the input of the case "45 mm, normal soil"; the calculation stays the same. Places, sizes and shares are our own ideas, not a plan of the town. Nobody has checked the ground, the owners, nature protection or the stability of a dam.

- Two dry basins on the Silberbach: earth dams (crest 4 m wide, slopes 1 in 2.5) with a pipe that is always open. No house stands in either.

| Dam | Height, length | Pipe | Earth | Room for | Most held in six hours |
|---|---|---|---|---|---|
| Upper | 4 m, 52 m | 0.80 m | 2,000 m³ | 29,000 m³ | 18,700 m³ |
| Lower | 6 m, 48 m | 0.80 m | 2,900 m³ | 30,000 m³ | 20,500 m³ |

- Half of the 22 ha of flat roofs over 200 m² (from the state's 3D buildings) turn green and shed 30 % of the rain. Half of the other roofs drain to gardens or cisterns that keep 30 of the 45 mm.
- A third of streets, yards and car parks take in water like a lawn (curve number 74).
- Fields are ploughed along the slope with stubble left on (curve number 77, TR-55, soil group C).

Kilometres of the 46 km of streets in town with this much water or more, at the highest level:

| Case | 10 cm | 30 cm |
|---|---|---|
| Normal soil, today | 3.9 | 0.8 |
| Normal soil, all measures | 2.9 | 0.3 |
| Normal soil, only basins and fields | 3.4 | 0.3 |
| Nothing seeps in, today | 23.4 | 9.7 |

Part of what remains are shallow puddles, which the sewers (left out here) would partly drain. The case "nothing seeps in" is not shown in the view; it only gives one figure for the text, and has not been calculated with the measures.

### Why these two places

`sites.py` tries a dam every 40 m along each stream where at least 2,000 m³ arrive, 1,225 places in all, with crests from 2 to 6 m in 18 directions. A place is out when a house stands within 12 m of the dam or the water, when a main road or the railway crosses, or when the valley does not close within 130 m to either side. That leaves 606 places. 238 fail because of houses, 42 because of a road or railway, 339 because the valley does not close.

What counts is the deep water a dam keeps off the streets, compared with its effort:

- With rain only on the town itself, 2.4 km of streets get 10 cm or more and 0.2 km get 30 cm or more. No basin outside the town can go below that. Of the 0.8 km of deep water today, nearly all that a basin can prevent comes down the Silberbach. The rest is one dip by the railway near Joachimstraße, which fills from its own surroundings.
- The first version had five dams with 29,800 m³ of earth. Those on the Steinbach and in the east spared no street from deep water. The two dams now need 5,000 m³ and leave 0.16 km of deep street water along the Silberbach with the fields, where it is 0.66 km today and was 0.12 km with the five.
- One dam 6 m high at the edge of the town (UTM 32N 639378, 5735980) does about the same, with 6,500 m³ of earth, 3.6 ha under water and homes next to it.

The pipes were sized by routing the runoff through both basins until they are empty, and checked with a calculation over six hours (case P below): both are fullest about four hours after the start, 0.9 and 1.0 m below the crest, and by the routing nearly empty after about half a day. With pipes of 0.3 and 0.4 m the upper basin was nearly full after three hours and still rising, so 80 cm costs some effect (0.16 instead of 0.12 km) but leaves room to spare. Case P has the two dams but no other measure, and covers only the land that drains to the Silberbach and the lower town.

### What would change there

`closeup.py` takes the highest level from case P and measures each place for the close-up view (`#rain-dam-1`, `#rain-dam-2`): the ground today and with the dam on 2 m cells, the flooded land, paths from OpenStreetMap, and trees. At the lower dam the trees are the tops in the surface model of 2024, at the upper one they are only spread over mapped wood. Both places lie in the landscape protection area "Harz und nördliches Harzvorland", outside the nature reserve and the European protected areas nearby (state agency for the environment, looked up, outlines not included). Not checked: soil, stability, owners and species.

## The flood of 30 December 1925

`flood.py` lets the Bode rise evenly to 350 m³/s in two hours and stay there for one, starting about 1 km above the inn Königsruhe. The peak comes from [Wikipedia](https://de.wikipedia.org/wiki/Bodetal), which gives no gauge; the records of the state's water agency could not be reached. Reported is also a rise of [4.5 m above normal](https://de.wikipedia.org/wiki/Jungfernbr%C3%BCcke_(Thale)) in the gorge. In the calculation the water within 100 m of the inn is 2.5 to 4.8 m deep at the peak with a rough bed (Manning 0.06), and 2.0 to 4.7 m with a smoother one (0.04). That is the same order, not a proof. The pace is assumed, and ground, houses and bed are those of today. Ice, driftwood and jams at bridges are left out, and the laser scan does not see the bed below the water. The Rappbode dam was built later.
