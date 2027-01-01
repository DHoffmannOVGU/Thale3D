# Focus points

The page opens on the open 3D map of Thale. It shows the names of the most important places and one teaser for each use case: History, Legends, Businesses, Towns, Stay & eat, Trails, Energy, Nature, Animals. The teasers take turns and the camera flies to a scene of each; whoever drags or zooms the map keeps it. The header holds the same use cases. The map (`#map`) shows every place; its panel starts with six highlights (`BEST` in `groups.js`) and then leads to the use cases.

| File in `ehw/site/` | Role |
|---|---|
| `notes.js`, `sources-de.js` | The small print of every panel, folded away so that the story comes first: `notes(real, sources)`. German names of the sources |
| `main.js` | Start, addresses, language, Sources window |
| `world.js` | The shared renderer, camera, light, sky, landscape and drawing loop |
| `trees.js` | All trees: real shapes near the camera, flat pictures further away. `forest([[x, z, height, kind, crown width], …], ground)` also takes single measured trees |
| `ground.js` | The painted ground of the land: rock, scree, forest floor, grass, fields, blended in the shader by slope and land cover. `painted(material, far)` gives it to any land mesh |
| `river.js`, `bed.js`, `bode-data.js` | The Bode: `bed.js` holds the finer ground along it, `river.js` draws bed, flowing water, boulders and bridges. `riverAt(s)` gives the point s metres down the river; `waterMaterial()` serves other running water too |
| `rock.js` | Granite for boulders and rock faces: `rocky(material, moss)` |
| `crag.js`, `crag-data.js`, `crag-detail.js` | The Roßtrappe: cliffs, the slab with the hoofprint, railings; the fine rock loads near the camera. Baked by `ehw/tools/rosstrappe/bake.py` |
| `hexe.js`, `hexe-data.js`, `hexe-detail.js` | The cliffs below the Hexentanzplatz, drawn with the stone of `crag.js`. Baked by `ehw/tools/hexentanzplatz/cliffs.py` |
| `schurre.js`, `schurre-data.js`, `schurre-detail.js` | The Schurre behind the Roßtrappe: broken rock, the zigzag path, dry walls. Baked by `ehw/tools/schurre/bake.py`; its square of ground shares an edge with that of the Roßtrappe |
| `teufelsbruecke.js` | The Teufelsbrücke with its sign; the other bridges of the Bode are in `river.js` |
| `bode.js`, `bode.css` | The Bode gorge as a subject: places along the river, height profile, flight |
| `animals.js`, `animals.css` | The animals as a subject: list, texts, sources, the page with picture and map, camera that follows an animal (`#animals-<id>-live`) |
| `animals-facts.js` | Facts about each animal, and the texts of those that only live in the Tierpark (`TIERPARK`) |
| `plants-habitat.js` | What stands around each plant in its small picture: wood, river bank, rocks, steppe or street, one entry in `HABITAT` for each |
| `scenery.js` | Pieces of scenery that the pictures of plants and animals share: ground, boulders, trunks, grass, dead leaves, water |
| `animals-look.js` | The scene of each animal for the small picture (`look.js`): wood, meadow, water, air or an enclosure |
| `animals-wild.js` | Where each animal lives in the landscape and how it moves; built only when the camera comes near |
| `animals-kinds.js`, `animals-shape.js` | The animals themselves: `KINDS` holds body, bones, coat and movement of each kind; `animals-shape.js` turns rounded limbs into one smooth skin with fur or feathers |
| `plants.js`, `plants.css` | The trees, flowers and grasses as a subject: list, texts, months in bloom, sources |
| `plants-list.js`, `plants-list-data.js` | The searchable list of all recorded plants at `#plants-list`, loaded only when opened; made by `ehw/tools/plants-list/` from totals of GBIF.org |
| `plants-wild.js`, `plants-kinds.js` | Where each plant stands and what it grows on, built only when its page is open; the shapes, `TREES` with leaves of their own and `FLOWERS` made of blades, stalks and balls |
| `ranges.js`, `ranges/` | Maps of where plants and birds live, at `#plants-<id>-map` and `#animals-<id>-map`: texts, how each map was made, sources; the maps are made by `ehw/tools/ranges/` |
| `look.js`, `look.css` | The small 3D picture of a plant or animal beside the map, with a renderer of its own: it swaps in place, the camera over the map stays where it is |
| `area-paint.js` | Colours an area on the land and the far trees, and greys the rest; used by `ground.js` and `trees.js` |
| `legends.js`, `legends.css` | The legends as a subject: list, texts, sources, and the player for the films |
| `tales.js` | Which legend belongs to which place; both sides link to each other |
| `legends-scenes.js` | One film for each legend at its real place: figures, light and camera, all worked out from the time in the film |
| `legends-cast.js` | The figures and things in the films: `person(name)` with walk, ride, arms and head, `horse`, `stag`, `hound`, `raven`, cloth, fire, castle |
| `myths.js`, `myths.css` | The Mythenweg as a subject: list, texts, sources (`#myths`, `#myths-<id>`) |
| `myths-places.js` | Where each sculpture and carved bench stands, how sure that is, its camera; builds a figure only when the camera comes near |
| `myths-figures.js` | The shapes of the figures, our own after the same myths |
| `trails.js`, `trails.css` | The hiking trails as a subject: list, texts, height profile, walk along a trail |
| `trails-line.js` | Lines on the land that stay equally wide on the screen: `ribbon(courses, look)`, also for other routes |
| `trails-lanes.js` | A colour of its own for each trail, and lanes side by side where several share a path; both are worked out from the courses |
| `trails-data.js` | Courses, heights, signs and places of the trails, baked by `ehw/tools/trail-bake` |
| `trails-own.js` | Our own suggested walks, put together from mapped ways: from the lifts to the Bodetor, along the west bank to the Waldkater, and up the Präsidentenweg to the Roßtrappe; baked by `ehw/tools/bodetor-bake/bake.py` |
| `westbank.js`, `westbank-data.js` | The path on the west bank of the Bode, through the gorge to Treseburg, and the Präsidentenweg with its steps, drawn on the land; baked by the same script |
| `waldkater.js`, `bodetor.js` | The youth hostel (old Großer Waldkater), the Kleiner Waldkater, the granite towers and the lookout of the Bodetor; measured data in `waldkater-data.js` and `bodetor-data.js`, baked by `ehw/tools/bodetor-bake/bake.py` |
| `areas.js`, `areas/` | The villages: simple houses from afar, finer land and measured roofs in squares of 3.2 km that load near the camera and are dropped again |
| `town-roofs.js` | Surveyed heights and roofs of the houses in Thale, used by `town()` in `build.js` and `outskirts()` in `terrain.js` |
| `villages.js` | The villages as places on the map |
| `sights.js`, `sights-heights.js`, `sights-park.js`, `eisalm.js`, `feuerwehr.js`, `therme.js`, `sommerbad.js`, `museum.js` | The best-known buildings one by one, fetched after the first picture. `sights-kit.js` draws walls, roofs and windows on the surveyed planes in `sights-data.js` (baked by `ehw/tools/survey-buildings/bake.py`) |
| `sights-plan.js` | Where these buildings stand: `taken(x, z)` for plain houses, `clear(x, z)` for trees, `levelled(x, z, h)` for the land under the theatre |
| `zoo.js`, `zoo-data.js`, `zoo-land.js` | The Tierpark Hexentanzplatz: enclosures, aviaries, huts and paths; measured trees and the finer ground of the bear forest, baked by `ehw/tools/zoo-bake/bake.py`. Its animals are the entries from `zoo` on in `animals-wild.js`; kinds that only live there are in `animals-zoo.js` |
| `sights-places.js` | These buildings as places on the map |
| `focus.js` | The list of focus points: subjects, places and tours |
| `groups.js`, `groups.css` | The use cases: what belongs to each, its page, its teaser on the start page |
| `energy.js`, `energy-*.js` | Sun, wind and water: one file for each tab |
| `energy-plants.js` | Sketches of more water power for the tab Water: small plants with a water screw at three weirs and a second upper basin. Their pits lie below the ground without changing it: drawn first, then an invisible lid |
| `hydro.js` | The show power plant by the Therme; `inside(true)` opens the house so that wheel and screw can be seen. Its pit is dug by `pit()` in `sights-plan.js`, and `garden()` there levels the garden of the Therme, `bath()` the Sommerbad |
| `forest.js` | Forest change tree by tree; its data comes from `forest/`, see the README there |
| `forest-story.js` | How the forest results were made, in steps on the map (`#forest-how`, `#forest-how-5`); test plots and images in `forest/` come from `forest/page.py` |
| `rain/site.js` | The two dams close up (`#rain-dam-1`, `#rain-dam-2`): today, with the dam, in the cloudburst; also the dots of all tested places. Data from `rain/closeup.py` |
| `rain/how.js` | How the rain results come about, in steps in the landscape (`#rain-how`, `#rain-how-5`); its figures repeat those in `rain/README.md` and `rain/rainfall.py` |
| `forest-future.js` | The projection of the young wood to 2030, 2040 and 2050, shown by `forest.js`; sources and assumptions stand at its top |
| `woods-map.js`, `wood-*.js`, `areas/wood_*.js` | Height, place and kind of the trees in the woods, the conifers that are gone today, and the ground that is open since; baked by `ehw/tools/wood-bake/`. The large ones are fetched after the first picture: woods then wait with `ready` (see `world.js`), and `land.wooded` resolves once they stand |
| `clearings.js` | `cleared(x, z)`: where conifers were lost by 2024. `terrain.js` and `areas.js` leave these places open today; earlier years keep the wood |
| `menu.js`, `menu.css` | The header: use cases side by side on wide screens, a drop-down on phones and tablets |
| `start.js`, `start.css` | The start page: the map, its names, the teasers and the camera |
| `roam.js`, `roam.css` | Free movement on the start page, without names and teasers |
| `nearby.js` | The card there for the place in the middle of the picture; places with a `view` in `focus.js` appear by themselves |
| `limits.js` | How close, flat and low people can move the camera by hand. A view may open closer; it needs nothing for that, and `edge.set()` gives a view limits of its own |
| `companies.js`, `company-tabs.js` | The map with filters for two tabs: businesses, and places to stay and eat |
| `overlays.js` | Key graphics drawn into the landscape, such as the section across the gorge |
| `years.js` | The halls of the ironworks in other years, for the start page |
| `thale.js` | The map with all places, and the panel for places in the landscape |
| `buildings.js` | The buildings, shared by the map and the ironworks |
| `app.js` | The ironworks, loaded only when opened. It also shows the railway (`#railway`) |
| `station.js` | The main station by year: building, platforms, signal box, turntable, today's young wood |
| `railway.js` | The eight stops of the railway tour, with sources and a line on what is assumed |
| `lift-tour.js` | The same for the history of the cable car and the chair lift (`#seilbahn-1` to `#seilbahn-8`) |
| `theatre-tour.js`, `theatre-past.js` | The same for the Bergtheater (`#bergtheater-1` to `#bergtheater-7`), and the theatre in its earlier stages, fetched only for those years |
| `cinema-tour.js`, `cinema.js`, `cinema-past.js`, `cinema-hall.js` | The same for the Central-Theater (`#central-theater-1` to `#central-theater-6`): the house, its earlier fronts and the hall from inside, the last two fetched only when shown |
| `plateau-tour.js`, `plateau-past.js`, `plateau-new.js` | The building history of the Hexentanzplatz (`#hexentanzplatz-1` to `#hexentanzplatz-8`) and the Roßtrappe (`#rosstrappe-1` to `#rosstrappe-7`), the earlier houses by year, and the car park deck and Winzenburg tower of today |
| `wendhusen-walls.js` | The stone walls around the abbey, from the map and aerial photos (`ehw/tools/wendhusen/walls.py`), and the plan of the old church in its lawn |
| `wendhusen-tour.js`, `wendhusen.js`, `wendhusen-past.js` | The same for Kloster Wendhusen (`#wendhusen-1` to `#wendhusen-8`), its buildings of today, and the church in its stages from 825 to 1540, fetched only for those years |
| `war-end.js` | The same for the end of the war in 1945 (`#war-end-1` to `#war-end-5`), with the aerial photo of that year laid over the land at stop 4. No soldiers, camps or figures |
| `rampart.js`, `rampart-past.js`, `rampart-data.js` | The Sachsenwall on the Hexentanzplatz as it is, and a possible look of the wall when it stood (`#sachsenwall-then`), fetched only then; measured data for it and for the theatre baked by `ehw/tools/hexentanzplatz/bake.py` |

## Add a place in the landscape

Add an entry to `FOCUS` in `focus.js` with its position, camera view, texts in English and German, sources (`s`) and a line on what is real in the model (`real`). If trees stand before the camera, `glade` lists clearings `[x, z, radius]` that are free while the place is open. Nothing else is needed. A village of the town also gets `village: true`, and the map lists it in a group of its own. A well-known building gets `building: true` in the same way.

A place can have a second look from long ago: `past: { id, y, k, t, s, real }`. The panel then gets a switch between then and now, `id` is the address of the older look, and the land and the models are shown as in the year `y` (see the Sachsenwall in `sights-places.js`).

## Sources and accuracy notes

Each module adds its sources to the shared list `SRC` with `Object.assign(SRC, { key: [name, address] })`. A key means the same source in every file; `check.mjs` complains if two files use one key for different sources. Give the German name in `sources-de.js`.

Panels show the text first. The line on what is measured, estimated or assumed (`real`) and the sources go through `notes()`, which folds them away. If a reader would be misled without the note, keep it in sight: put it into the text, or give a tour stop `plain: true`.

## Put it into a use case

Every subject, place and tour belongs to at least one use case in `groups.js`. Add its id to the `list` there; for History also the year it began, since that page is a timeline. Buildings and villages join Towns by themselves (a direct link lights up History if they are listed there), and anything else that is not listed ends up in Nature. An id that is not in `focus.js` yet is skipped, so a place can be kept free for coming work. A tour is listed by its first address, such as `seilbahn-1` (field `go` in `TOURS`).

The page of a use case (`#history`, `#towns`, `#nature`) lists its entries and shows only their names on the map. A use case with a single entry opens that entry at once.

Nature is the landscape, its plants and its forest; Animals is a use case of its own. In both, what is worth seeing comes first. Losses and risks are told just as honestly, but they are not the headline.

The start page only teases. It shows the names in `top`, at most two for each use case, and the teaser in `slide`:

| Field in `slide` | Meaning |
|---|---|
| `k`, `kl` | Key figure and what it counts. It needs a source, as everywhere. For the companies the number is counted from their data |
| `g` | Key graphic: the name of a function in `OVERLAYS` in `overlays.js` that returns `{ g, grow(k) }`, a group at its true place in the landscape and how far it has appeared (0 to 1). Draw it from the data of the model |
| `at`, `view`, `tall`, `wide` | The point looked at, the camera, the same for upright phones, and the metres around it that get shadows |
| `years`, `yl` | The halls of the ironworks grow and sink through these years; the key figure shows the year and `yl` says what it means. The town around them stays the one of today |

The world is the town of today. A subject with its own 3D content only loads when it is opened.

The start has to be quick. `world.js` first builds the land, the river and the outer houses, and the first picture appears. What takes longer (woods, lifts, today's halls, fine ground colours) waits in a list there: `later(step)` adds a step, `fill()` works through it between pictures, and every other view calls `finish()` first. Put new heavy parts of the shared landscape on that list as well.

## Add a subject with its own content

1. Write a module whose default export is a view: `{ show(hash, ms), hide(), frame(clock, dt), place(), size(w, h), text(), theme(night), about(), live }`. `show`, `hide` and `about` are needed.
2. Put all its objects into one group and add that to `scene` from `world.js`. `hide()` makes the group invisible and undoes changes to the camera or controls.
3. Set `live: true` only if something moves all the time. Otherwise set `W.dirty = true` when the picture has to be drawn again.
4. Add an entry to `FOCUS` with `load: () => import('./your-module.js')`, `routes` for its addresses, and `title`. The module and its data load only when someone opens it.

## Add a tour

`app.js` shows nine tours with the same panel: `tour.js`, `railway.js`, `lift-tour.js`, `theatre-tour.js`, `wendhusen-tour.js`, `war-end.js`, `cinema-tour.js` and the two of `plateau-tour.js`. A stop names a year (`era`, or `y` for a year between the dates), a building (`b`) and a camera (`view`). `hall` opens the hall of the Central-Theater. `cue` lets the train arrive, wait, turn its engine or leave when the stop opens (see `train.js`), and `a` says what is assumed, and `go` links to another tour that tells more (`[address, [English, German]]`). `tall` is the camera for upright phones, `wide` the metres around the view that get shadows, and `prop` something that stands only at this stop, such as the building site of 1969 (add it to `PROPS` in `lift-tour.js`). Buildings that stood only in some years go into a file of their own on the list `PAST` in `sights-plan.js`. A further tour needs a list like `RAILWAY`, a line in `TRAILS` in `app.js`, its address in `route()`, and an entry in `focus.js`. If the place itself keeps its own address, as `#seilbahn` does, the tour goes on the list `TOURS` there, and the field `tour` puts a button on the panel of the place.

## Colours

Use the names in `colors.css` for everything on the page: `--brand` for buttons and labels, `--accent` for what is selected, `--card`, `--ink`, `--soft` and `--line` for panels. The town's bright green comes first, white second. White text on `--brand` needs `text-shadow: var(--edge)`, bold type and at least 16 px; smaller text goes dark on white. `--accent` is white, so give it an outline in `--brand`. Add no other interface colours. Map and chart colours that carry meaning, such as water depth, are free, but check them by day and by night (the moon button, `sky.js`; `theme(night)` is called when it changes).

Only list a focus point once it has real content.

## Add something that moves in the landscape

`motion.js` drives the lifts (`lifts.js`), the train (`train.js`) and the river (`river.js`). They move only while they are near and in the picture, and not after somebody has stopped all movement (`W.rest`). Devices that ask for reduced motion get a button for that (`calm.js`); there `still` only switches off camera flights and turning pictures. To add one, write a module that returns `{ g, year(y, open), movers() }` and list it there; the comment at the top of `motion.js` says what a mover needs. Do not set `live` for it.

## Add a little scene

The miniature life (cars, people, the wedding, the shows) belongs to today's town only and is invented. `mini.js` runs it and holds the on and off switch, `mini-traffic.js` the streets, `mini-folk.js` the figures and vehicles. It is hidden in every historical view and while a legend is open.

1. Add an entry to `mini-places.js`: id beginning with `mini-`, place, size, distance from which it is there, camera and both languages. It then appears on `#mini` by itself. `secret: true` leaves it off the list, `out: true` puts it under the villages, `more: true` says that it is built in `mini-more.js`, `town: true` in `mini-town.js` (lantern procession, Thalix, kindergarten and police, change of shift, teddy clinic, day out, school class).
2. Add a function with the same id to `SCENES` in `mini-more.js` (the first eight and the UFO are in `mini-scenes.js`). It gets an empty group and returns `{ seat, move }`: `seat()` puts things on the ground and runs again if the ground changes, `move(t)` moves them, `t` in seconds.
3. Say what is real and what is invented (`real`). Do not stage a real person, a real company or a real event.

Nothing hangs or glows above a scene; its figures are only a touch warmer in colour (`warm()` in `mini-folk.js`). `mini-rescue.js` is the fire brigade's round: a list of chapters (`STORY`), each a drive or a rescue; `rides: true` lets the camera go along, `glade` opens the trees in the way. Every story should end well and give hope. A scene that needs the cars to wait puts its stretch of road into `traffic.stops` under its own name. Thalix is an own drawing, not the original figure. `gates.js` holds the level crossings: the barriers follow `train.due(x, t, seconds)`, cars wait through `traffic.stops`, walkers through `traffic.gates`; a new crossing is one line in `LIST`.

A scene is built only when the camera comes near. Draw many figures with `crowd()`, which needs one draw call per kind.

## Add a place on the Bode

Add it to `STOPS` in `bode.js`: `s` is the distance in metres down the river, `view` is camera distance down the river, height above the water, metres to the side, then the point looked at and its height. Every place has an address such as `#bodetal-kessel`.

## Add or update a hiking trail

The trails come from route relations in OpenStreetMap. Add the number of the relation with an address, a group and a name to `LIST` in `ehw/tools/trail-bake/bake.py` and bake again (see the README there). A trail with a story of its own gets an entry in `STORY` in `trails.js`. Its address is `#trails-<id>`. The winter closure of the gorge switches by date, from November to March; long closures are only linked, because they change too often.

## Phones

Most visitors use a phone. All phone styles are in `phone.css`, and `phone.js` tells the code which layout applies: `small()` is any phone, `side()` means that the panel stands beside the model (desktop, or a phone held sideways). Names on the model use the class `tag`, which is small on phones but keeps a 40 px touch area. A new panel gets the fold button by adding its id to `folding()` in `main.js`. Check 360 × 640, 393 × 727 and 780 × 330 in both languages.

## Add an animal

1. Model it as a function in `KINDS` in `animals-kinds.js`. Four-legged animals use `four()`, birds use `bird()`.
2. Give it a place in `PLACES` (`at` in metres, or `s` in metres down the Bode; `eye` is camera direction and distance) and a movement in `LIFE`, both in `animals-wild.js`.
3. Add its texts and sources to `ANIMALS` in `animals.js` (or `TIERPARK` in `animals-facts.js`), three facts to `FACTS`, and its scene to `SCENES` in `animals-look.js`. Its address is `#animals-<id>`. An animal that only stands in the picture needs no place in `animals-wild.js`. The key figure on the teaser in `groups.js` is the length of the list there, so raise it too.

Only add animals with a source for this area. Never show real nests, dens or roosts of rare animals: place them roughly, and say so in the text.

## Add a plant

1. For a flower, build its shape in `FLOWERS` in `plants-kinds.js`, in metres and true to size; the function gets 0, 1 or 2 for three variants. For a tree, add its crown and leaf to `TREES`.
2. Give it a place in `PLACES` in `plants-wild.js`: the ground it grows on (`rock`, `leaves`, `grass`, `dry`), how many, and the camera. It is drawn only in the picture beside the map (`look.js`). Then describe what stands around it in `HABITAT` in `plants-habitat.js`, after what the sources say about the place: every plant is shown where it grows, never alone. Neighbours stand behind and beside it, because the camera only swings from side to side.
3. Add its texts, months in bloom and sources to `PLANTS` in `plants.js`. Its address is `#plants-<id>`.

Only add plants with a source for this area. Mark rare or protected ones with `shy: true` and place them roughly.

## Add a map of where a species lives

1. Make the map with `ehw/tools/ranges/`; its README explains the three ways. It ends up in `ehw/site/ranges/<id>.js`.
2. Add it to `MAPS` in `ranges.js` with the same id as the plant or animal: a text, how it was made, how it was checked, and the sources. The page of the plant or animal then shows it beside the 3D picture by itself; an animal without a map gets a pin.

Say how well the map was tested. Mark rare species with `rough: true` and draw them with `coarse()`, and never show single finds.

## Add a legend

1. Choose a legend from a published source that names a place around Thale, and retell it in your own words.
2. Add a film to `SCENES` in `legends-scenes.js`. `act(t)` sets every figure from the time alone, so that any moment can be drawn by itself; `film` lists the camera shots, `beats` says when each part of the text begins, `glade` lists places kept free of trees.
3. Add the place in words, the text of each part, the background and the sources to `LEGENDS` in `legends.js`. Say what is real and what is assumed. Its address is `#legends-<id>`.
4. Look at single moments: open the page with `?manual#legends-<id>`, then call `thale.W.view.seek(12)` and `thale.frame(0)` in the browser console.
5. Add it to `TALES` in `tales.js` with its name and its places. The pages of those places then link to the legend, the legend links back, and its name stands on the map.

The films only stand in the landscape while a legend is open. The page then has the class `legends`.

## Add a figure to the Mythenweg

1. Add its place to `PLACES` in `myths-places.js`; `sure` says whether the place is mapped, inferred or approximate.
2. Add a function with the same id to `FIGURES` in `myths-figures.js`. It returns a group with the feet at y = 0 that looks along +x.
3. Add its texts and sources to `FIGS_TEXT` in `myths.js`.

The sculptures in town are works by living artists. German law allows pictures of them, but whether it allows 3D copies is not clear. So model your own shape after the same myth, with the same material and rough posture, and do not trace a photo or copy the details. A true copy needs the artist's consent.
