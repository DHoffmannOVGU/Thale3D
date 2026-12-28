# Streets

Carriageways, footways, kerbs, car parks and centre lines of Thale and its villages for `ehw/site/streets.js`. One file per square of 3.2 km in `ehw/site/streets/`, loaded when the camera comes close.

1. Map data into `DATA/`: run `../terrain-bake/ov.py` there with `BOX=10.83,51.62,11.20,51.86` for `transportation segment`, `base infrastructure` and `buildings building`.
2. `python measure.py DATA PHOTOS` writes `DATA/widths.json`, in about 3 minutes. `PHOTOS` holds the state survey's aerial images (DOP20) as `32EEENNNN_date_rgb.jpg`, see `sources/survey/photos.py`.
3. `python bake.py DATA` writes the squares, in about 2 minutes. Run it again when `friedensbruecke.js` or the squares in `areas/` change. Changed ground heights need no new run. Then run `../traffic-bake/bake.py` too, because people walk on these footways.
4. `python bake.py DATA yard` writes only `streets/yard.js`, the streets of today inside the works yard and at the station. The full run leaves that file alone. `python bake.py DATA -1_0 0_0` writes single squares. Walther-Rathenau-Straße (across the corner of the yard between the Bode and the church) and An der Hütte (up to the works) are also on the state's aerial photo of 1953, so they belong to the squares and are drawn for all years from 1912. The largest mapped car park there is left out: the aerial photo of 2026 shows a dry meadow.

Needs numpy, scipy, shapely, pyproj, opencv.

**How a width is measured.** Every street is cut out of up to five flights as a straight strip. For each stretch of 16 m the typical colour across the street is worked out, which removes most cars and shadows. The edge is where the colour of the carriageway ends, found for the whole street at once so that it runs smoothly. Weak finds are not used: the street then gets its own usual width, or that of its class.

**How good it is.** Looked at in 18 random stretches of streets: in most of them the edges lie within about half a metre of the kerb. Parked cars, trees over the street and paved verges cause the errors.

**Footways.** Where the photos show paving beside the kerb, or houses under trees, a street gets a footway. Holes of up to 28 m along a side are closed, a footway that comes within 16 m of a junction goes on to it, and `join()` leads it around the corner. At the Friedensbrücke it leads around the roundabout. Longer gaps stay, because the photos show green there. Traffic islands and pieces under 9 m² get none.

| Measured or mapped | Assumed |
|---|---|
| Course of streets, surface, car parks, bridges (OpenStreetMap) | Lamps, kerb height, width of footways (1.8 m) |
| Width on 126 of 313 km of streets, without service roads; 78 % in the centre of Thale | Width elsewhere, by street or class |
| On which side a footway runs, where the photos show it | Footways under trees: where houses stand |
| | Footways around corners and across short gaps |
| | Centre lines: on through roads at least 5.4 m wide |
| | Small bridges: slab and railing |
| | Same course since 1912, paving stones before 1950, car parks from 1985 |
