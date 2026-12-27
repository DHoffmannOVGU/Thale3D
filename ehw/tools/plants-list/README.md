# List of recorded plants

`ehw/site/plants-list-data.js` holds every plant species recorded in GBIF.org between 51.70 and 51.78° N and 10.94 and 11.12° E, about 9 by 12 km around Thale.

```
python3 fetch.py <folder>   # totals per species and year, names; can be run again to go on
python3 build.py <folder>   # writes the data file
```

- Only totals are fetched, never single records or their places, so no exact site of a rare plant ends up here.
- About half of the kinds are known only from the national plant survey ("Flora von Deutschland (Phanerogamen)", Bundesamt für Naturschutz). It gives no year and counts by map squares of about 5.5 km, so a kind may have grown just outside the box.
- Kinds known only from photos named by a program (Pl@ntNet) are marked, since those names can be wrong.
- Fossils are kept apart. They come from the Middle Triassic flora of Thale, about 240 million years old; its exact find spot is unknown (Kustatscher and van Konijnenburg-van Cittert 2011).
- The records include garden plants that grow wild or were photographed.
