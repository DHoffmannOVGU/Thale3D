# Halls placed from the 1953 aerial photo

Source: aerial photo 5071, flight 153-7 of 1953, © GeoBasis-DE / LVermGeo ST, [dl-de/by-2-0](https://www.govdata.de/dl-de/by-2-0). The photo itself is not in this repository.

## Method

1. `dump.mjs` and `gr.mjs` write out the mapped houses and their ground height.
2. `fit4.py c53.json p53.json` fits the photo to houses that still stand. It starts from hand-set corners of the Zehnpfund and the long hall, and allows for tall buildings leaning away from the centre of the photo.
3. `cl.py` redraws the photo from above in the coordinates of the model. The halls were measured on that by eye and drawn back into the photo to check them.
4. `ph.py` draws the same halls into the works photos of 1930, 1985 and 1994.
5. Chimneys: foot from the 1953 shadow, checked against the direction on the 1930 photo; height from the shadow length.

## How good it is

- 102 houses tried, 53 of them agree within 3 m, and those by 2.1 m on average (root mean square). The others were hidden by trees, rebuilt or unclear.
- The corners of the Zehnpfund fit to about 1 m, the south-west of the works to 3 to 5 m. The model therefore says "about 5 m".
- `halls.json` holds the measured halls: centre, size and turn.

## Not settled

- The blooming mill and the engine house are unclear on the photo and stay where the other photos put them.
- What the large saw-tooth hall (146 by 90 m) was used for, and when it was built.
- That the northern halls were the vessel works, and which halls were foundry and machine factory, is a reading, not documented.
- The 1912 view uses the layout of 1930 and 1953.
- The tall chimney at (-31, -92) and those at (165, -249) and (281, -100) are known from the 1930 photo only.
