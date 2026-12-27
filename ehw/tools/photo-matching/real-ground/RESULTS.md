# Cameras on real ground heights (laser scans), 2026-12-27

x, height, z, yaw, pitch, roll, focal length / 1000 px. Heights are above works level (171 m above sea level). Control points at their real height.

| Photo | New camera | Mean error old, on flat ground | Old, on real ground | New, on real ground | Camera above ground, old / new |
|---|---|---|---|---|---|
| 1930 | -152.3, 147.9, 640.1, -1.22, -0.146, 0.010, 1.657 | about 12 px | up to 69 px (St. Petri) | 11 px | about -50 / +5 m |
| 1985 | -595.2, 189.7, 242.2, -0.5358, -0.2208, -0.0086, 1.7394 | 8 px | - | 9 px | +63 / +68 m |
| 1994 | -674.4, 218.5, 107.0, -0.3107, -0.2617, 0.0283, 2.2417 | 7 px | - | 8 px | -8 / +2 m |

1930 also uses the skyline (14 points) and the summit of the Hoppelberg, 10.9 km away, which fits to 5 px.
The rule "camera above ground" was imposed on the 1930 and 1994 fits, so it is not evidence by itself.
Pixel errors per control point and all shifts: shifts.txt.

Checks with things not used in the 1930 fit:
- Chimney at (-37, -76), placed from the 1985 photo: the new 1930 camera puts it 4 px from a chimney in the photo, the old one 17 px.
- South front of the sheet hall: off by 40 and 24 m with the new camera, 48 and 24 m with the old one. North of the tracks, 1930 is therefore good to about 20 to 40 m, not 20 m.

Shifts: 1985 and 1994 move nothing in the works by more than 10 m, except the powder chimney (about 50 m) and the shed at (497, -195) (25 m in 1985, 10 m in 1994), both far from the camera.
Chimneys known only from 1930 would move 4 to 47 m, mostly south.

The new cameras fit real heights. The model is level, so they must not replace PHOTOS until the ground south of the tracks is raised: St. Petri would sit about 70 px too low in the 1930 view.
The refit scripts read `../cam.py`, `../eng.py`, `../f30.py` and `../../terrain-bake/bake.py`, and expect the baked source data in `~/dem`.
