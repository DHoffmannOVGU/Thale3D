# Where data lives

This repository is public, and everything in it is copied with every clone. So Git holds code, texts and small results, not raw data.

| Data | Place |
|---|---|
| Code, texts, small results a page loads (up to 5 MB a file) | Git |
| Raw data that can be fetched again: laser scans, aerial images, satellite tiles | Not stored. Commit the script that fetches it, with the address, tile names, date and licence |
| Large results that take long to compute, such as a tree list for the Harz, and 3D exports (.glb) | Attached to a [GitHub release](https://docs.github.com/en/repositories/releasing-projects-on-github/about-releases), under 2 GiB a file. Commit a short note with the link and checksum |
| Large maps that a page shows | Cut into tiles (such as PMTiles) so that a page loads only what is in view. Where they are hosted is decided when the first one exists |

GitHub refuses files over 100 MB and advises keeping a repository under 10 GB. `scripts/check.mjs` stops at 5 MB a file, and `.gitignore` leaves out the usual raw formats. Put working data in `data/`, which Git ignores.

Before adding data, check that its licence allows publishing it, and add it to `CREDITS.md`.
