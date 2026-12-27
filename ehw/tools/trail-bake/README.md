# Hiking trails

Writes `ehw/site/trails-data.js`: the marked trails in and around the town of Thale.

```
pip install osmium pyarrow pmtiles pillow numpy scipy shapely
python fetch.py ../../../data/trails   # about 1.3 GB, one to two minutes
python bake.py ../../../data/trails    # a few seconds, prints one line for each trail to check
```

| Step | Source |
|---|---|
| Which paths belong to a trail, its name and sign | Route relations of OpenStreetMap, from the weekly planet file in the public bucket `osm-pds`. Only its last part is read (about 0.9 GB) |
| Course of the paths, viewpoints and rocks, outline of the town | Overture Maps, release named in `fetch.py`; old releases are taken down after about two months |
| Heights | Laser scan of the state survey, via Mapterhorn, about 3 m a pixel |

- `LIST` in `bake.py` says which trails are shown. A trail is drawn up to 1.5 km beyond the town.
- `HOME` says what counts as "around Thale": the trails the page opens with. The others come with the choices Villages, Round trails, Long distance and All.
- `PARTS` holds stretches of a long trail shown as a trail of their own, such as the gorge from Thale to Treseburg on the Harzer-Hexen-Stieg.
- The longest unbroken line of a trail is its main line, with length, climb, profile and walk. What is left over counts as branches.
- Climb: heights every 10 m, smoothed over about 100 m, ups and downs under 3 m left out. It gives 118 m for R2 and 130 m for R4; Bodetal Tourismus names 124 m and 129 m.
- The sign is left out where name and symbol in the map contradict each other.
- `NET` counts every marked path inside the town once, also those of trails that are not in `LIST`.
- Not checked on site. OpenStreetMap is kept by volunteers, so single courses and signs can be out of date.
