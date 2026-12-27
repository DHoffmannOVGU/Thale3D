# The Bode

Bakes the bed, the banks and the course of the river into `ehw/site/bode-data.js`, from below Treseburg to the plain below Thale.

1. `python heights.py 636400 5731900 8000 5400 DATA/dgm1.npz` fetches the laser scan (DGM1) from Mapterhorn as a 1 m grid. Needs pmtiles, pillow, numpy.
2. `python bake.py DATA ../../site/bode-data.js` writes the file in a few seconds. Needs numpy, scipy, shapely, rasterio.

Bake again whenever `terrain-data.js` changes, because the file holds differences to those heights. `course.json` is the middle line of the Bode from OpenStreetMap; the bake moves it into the channel that the scan shows.

How it fits together: whole cells of the terrain grid along the river are cut out and replaced by finer ones, 1 m around the Bodekessel, 2 m down to the end of the works, 4 m further out. The differences are 0 on the outer edge, so both surfaces meet. `bed.js` reads the file and gives the finer heights to `ground()`; `river.js` draws bed, water, boulders and bridges.

The side arm past the Erlebniswelt at the lifts is a second course, `arm.json`, traced by hand from the scan and moved into its channel in the same way. OpenStreetMap has it as a stream, up to 10 m off and with another mouth; the scan shows it joining the river 40 m further down.

| Measured or mapped | Assumed |
|---|---|
| Course, width and water level (laser scan, one moment in time) | Depth of the water: the scan does not see below the surface |
| Banks and rock walls, 1 to 4 m apart | Single stones, foam and spray |
| Place and width of the bridges (OpenStreetMap) | Shape of the bridges, and that they stood since 1912 |
| | Speed: worked out from slope and assumed depth (Manning, roughness 0.06) |
| | The same bed in all years |

At both ends, 3.2 km from the works, bed and water run out over 90 m into the 20 m grid that follows. The figures on the page leave these ends out.
