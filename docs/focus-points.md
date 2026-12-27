# Focus points

The page opens on Thale today. Each subject is a focus point that is opened from there.

| File in `ehw/site/` | Role |
|---|---|
| `main.js` | Start, addresses, language, Sources window |
| `world.js` | The shared renderer, camera, light, sky, landscape and drawing loop |
| `trees.js` | All trees: real shapes near the camera, flat pictures further away. `forest([[x, z, height, kind, crown width], …], ground)` also takes single measured trees |
| `focus.js` | The list of focus points |
| `thale.js` | The general view, and the panel for places in the landscape |
| `buildings.js` | The buildings, shared by the general view and the ironworks |
| `companies.js` | The company map with filters; its data comes from `companies/`, see the README there |
| `app.js` | The ironworks, loaded only when opened |

## Add a place in the landscape

Add an entry to `FOCUS` in `focus.js` with its position, camera view, texts in English and German, sources (`s`) and a line on what is real in the model (`real`). Nothing else is needed.

## Add a subject with its own content

1. Write a module whose default export is a view: `{ show(hash, ms), hide(), frame(clock, dt), place(), size(w, h), text(), theme(night), about(), live }`. `show`, `hide` and `about` are needed.
2. Put all its objects into one group and add that to `scene` from `world.js`. `hide()` makes the group invisible and undoes changes to the camera or controls.
3. Set `live: true` only if something moves all the time. Otherwise set `W.dirty = true` when the picture has to be drawn again.
4. Add an entry to `FOCUS` with `load: () => import('./your-module.js')`, `routes` for its addresses, and `title`. The module and its data load only when someone opens it.

## Colours

Use the names in `colors.css` for everything on the page: `--brand` for buttons and labels, `--accent` for what is selected, `--card`, `--ink`, `--soft` and `--line` for panels. The town's bright green comes first, white second. White text on `--brand` needs `text-shadow: var(--edge)`, bold type and at least 16 px; smaller text goes dark on white. `--accent` is white, so give it an outline in `--brand`. Add no other interface colours. Map and chart colours that carry meaning, such as water depth, are free, but check them in light and dark mode.

Only list a focus point once it has real content.

## Add something that moves in the landscape

`motion.js` drives the lifts (`lifts.js`), the train (`train.js`) and the river (`river.js`). They move only while they are near and in the picture, and not when the device asks for reduced motion. To add one, write a module that returns `{ g, year(y, open), movers() }` and list it there; the comment at the top of `motion.js` says what a mover needs. Do not set `live` for it.

## Phones

Most visitors use a phone. All phone styles are in `phone.css`, and `phone.js` tells the code which layout applies: `small()` is any phone, `side()` means that the panel stands beside the model (desktop, or a phone held sideways). Names on the model use the class `tag`, which is small on phones but keeps a 40 px touch area. A new panel gets the fold button by adding its id to `folding()` in `main.js`. Check 360 × 640, 393 × 727 and 780 × 330 in both languages.
