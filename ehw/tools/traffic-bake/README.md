# Road network for the miniature traffic

`bake.py` turns mapped streets and car parks into `ehw/site/mini-roads.js`: crossings, the streets between them with their class and one-way signs, and places for parked cars. `ehw/site/mini-traffic.js` drives on it.

In an empty data folder, with `ov.py` from `ehw/tools/terrain-bake/`:

    export BOX=10.83,51.62,11.20,51.86
    MORE=id,connectors,access_restrictions,speed_limits python ov.py transportation segment
    python ov.py base infrastructure
    python ov.py base land_use

Then `python ehw/tools/traffic-bake/bake.py <data folder>`. Overture release 2026-12-16.

Real: courses of the streets, one-way signs, car parks, as far as mapped. Invented: how many cars drive or park, which kinds, and where they go. Heights are not baked, they come from `ground(x, z)`. People walk in the middle of the footways of `ehw/site/streets/`, so run this again after `../street-bake/bake.py`. The works yard is left out, since it has its own roads and its own car park (`YARD` in `bake.py`).
