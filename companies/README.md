# Company map

The focus point `#companies` shows the businesses in the municipality of Thale. `#companies-food` and the like open it with one group or kind chosen (`make`, `craft`, `auto`, `farm`, `shop`, `food`, `stay`, `let`, `fun`, `health`, `svc`).

The data serve two tabs, see `ehw/site/company-tabs.js`: "Businesses" (`#companies`) with businesses and industry (`make`), and "Stay & eat" (`#visit`) with hotels, guest houses and campsites (`stay`), holiday lets (`let`) and places to eat (`food`). Each group has its own switch. Only the businesses are divided into kinds. `#visit-food` opens one group; the older `#companies-food`, `-stay` and `-let` lead there too.

```
pip install pyarrow shapely
python companies/fetch.py    # raw data into data/companies/, not in Git
python companies/fetch.py osm   # OpenStreetMap, about 15 minutes
python companies/build.py    # writes ehw/site/companies-data.js
```

Overture removes old releases after about two months, so set `RELEASE` in `fetch.py` to a current one. New ids may then need a fresh review.

## How it works

1. Keep the listings inside the municipality and place each on its official address point.
2. Join listings of the same business, by place, name, website and telephone number.
3. Apply `review.txt`, the review by hand: what to drop, join, rename, sort differently or add. Correct mistakes there, never in the generated file.
4. Grade each entry: 1 checked with a second source or on the brand's own branch list, 2 in several data sets, 3 in one data set, 4 may be closed. Entries only in Foursquare are graded 4, because about 13 of 16 of its doctors were no longer on the town's list.

5. Compare with OpenStreetMap (November 2024). A match edited in 2022 or later lifts an entry to at least 2. Businesses it has and the other lists lack are added as 3, or 4 if the last edit is older.
6. Check whether they still exist, in `checks.txt`: named in the town's paper Thale Kurier since July 2025 lifts an entry to 1, an own website with something dated 2024 or later to at least 2. A website that is silent or old changes nothing, since it proves nothing.

The map shows grades 3 and 4 in grey with a question mark, and grade 4 only on request.

## Private people

Entries that only name a person are left out, and telephone numbers and mail addresses are used for matching only. A business without a legal form or customer premises may be run from a home, so it gets no house number and its dot sits in the middle of the street, or of the part of town if the street is short. Anyone who wants to be left out: add a `drop person` line with the id.

## Limits

- Of 44 practices, pharmacies, care homes and housing companies on the town's lists, the open data held 38 (86%). For trades and small firms the gap is unknown.
- Of 307 businesses in OpenStreetMap, 227 (74%) were already in the list; the other 80 were added.
- About 40% of the entries stand in one data set only.
- Being in several data sets does not prove that they are independent of each other.
- Only 89 of 880 entries appear in the Thale Kurier, and only websites of grade 3 entries were opened, without holiday lets. About a third of all entries stay unsure.
- Founding year and number of employees are known for a few firms only, so there is no filter for them.
- The business area on Warnstedter Straße lies in the district of Warnstedt but counts as Thale here.
