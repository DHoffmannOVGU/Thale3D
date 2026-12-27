# Measured heights of what still stands

Heights of halls, single houses, bridges and lift pylons used to be read from photos by eye. Where the object still stands, they now come from the state survey: the surface model of 13 August 2024 (bDOM20, 20 cm; DOM1, 1 m), the bare ground (DGM1) and the 3D buildings (LoD2). © GeoBasis-DE / LVermGeo ST, dl-de/by-2-0, measured and changed. The survey states about 0.5 m accuracy.

The shapes are still modelled by hand, in `ehw/site/works.js`, `houses.js` and `buildings.js`. Two scripts compare them with the survey:

1. `node dump.cjs ../../site model.json` opens the page and writes the outer shape of each hall.
2. `python compare.py DATA model.json` lays it over the surface model and prints how far it is off.

Heights count from the floor of the hall, which lies where `seat()` in `buildings.js` puts it: lowest ground plus 0.6 of the difference between lowest and highest at the middle and the four corners.

## Halls and houses

Median absolute difference over the roof, and share of the roof less than 1 m off.

| | Before | After |
|---|---|---|
| museum | 2.3 m, 26 % | 0.4 m, 83 % |
| admin | 1.6 m, 31 % | 0.7 m, 68 % |
| sheet | 1.1 m, 44 % | 0.3 m, 90 % |
| vessel | 2.9 m, 9 % | 0.7 m, 83 % |
| engine | 2.0 m, 26 % | 0.4 m, 87 % |
| powder | 3.7 m, 12 % | 0.4 m, 83 % |
| vessel2 | 0.7 m, 62 % | 0.3 m, 94 % |
| zehn (from 2019) | 1.7 m, 28 % | 0.5 m, 79 % |
| church (steep roofs) | 3.7 m, 4 % | 1.1 m, 48 % |
| long | 1.6 m, 24 % | 0.3 m, 91 % |
| mft | 7.2 m, 0 % | 0.5 m, 76 % |
| btz | 3.4 m, 11 % | 0.3 m, 96 % |
| lantern | 0.7 m, 71 % | 0.1 m, 96 % |
| shed at -164, -88 | 1.6 m, 29 % | 0.1 m, 98 % |
| shed at 258, -380 | 1.9 m, 28 % | 0.4 m, 94 % |

St. Petri: nave 11.2 m to the eaves, 18.7 m to the ridge; the spire already fitted. Water tower in the Friedenspark: 14.2 m, was about 30 m.

## Lift pylons

Top of the pylon above the ground. The method gives 50.0 m for pylon 3 of the cable car, which the operator also states as 50 m. The numbers in `lifts.js` are the height of the rope, a little lower.

- Cable car, valley to top: 9.4, 10.2, 50.0, 24.5, 10.9 m. Pylon 2 is not on the map; it stands directly behind pylon 1.
- Chair lift, valley to top: 7.7, 8.3, 13.7, 12.4, 10.1, 11.1, 9.8, 7.1 m.

## Bridges

`BRIDGES` in `river.js` holds the height of the deck at both ends, in metres above works level (171 m). The iron bridge in the gorge is partly under trees and less sure. What is below the deck cannot be seen from above and stays assumed.

## Trees, woods and rocks

1. `node land.cjs ../../site land.json` writes what the script needs from the page: land cover, streets, the river.
2. `python trees.py DATA PHOTOS land.json` writes `ehw/site/tree-heights.js`.

- **Town and Friedenspark:** 1,658 trees, 135 of them in the park, each a highest point of the surface model that is green in the aerial image of 29 May 2026 and not on a building. They replace trees at random places. Half are below 6.7 m, one in ten is above 15.5 m. Trees below 3 m are left out, and close-standing crowns can count as one. Where a crown hangs over a street, the foot is moved to the nearest free ground, by 4 m at most. `town-trees.js` shows them from 2019 on; the town's trees of earlier years stay assumed.
- **Woods:** the height of each square of 40 m, for the 6.4 km around the works as far as there is data (about two thirds, the west is missing). Single trees stay assumed and vary around it. Per square, the mean tree is 1.1 m off the survey in the middle, before 5.3 m. Where nothing is measured, the median of 19 m is used instead of 21 to 26 m.
- **Rocks:** the three mapped rocks in the gorge near Thale rise 8 to 16 m above the smoothed ground of the model, not 6 m. Those further out have no data here and stay assumed.

## Not measurable this way

Vanished halls (they follow the photos), buildings under trees, the works chapel (its place is uncertain), lamps and other thin things, the riverbed.
