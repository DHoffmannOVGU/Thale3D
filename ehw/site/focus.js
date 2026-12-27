// The focus points of the general view. To add one:
// - a place in the landscape: an entry with at, view, k, t, s and real.
// - a subject with its own 3D content: an entry with load, which fetches a module whose default export is a view (see world.js),
//   and routes, the addresses that belong to it. The module is only loaded when someone opens it.
// - a village of the town: a place with village: true; the map lists these in a group of their own.
// - a well-known building: a place with building: true, in a group of its own (sights-places.js).
// Only list what has real content. Every sentence needs a source in s.
import { SRC } from './data.js';
import { toWorld } from './terrain.js';
import { VILLAGES } from './villages.js';
import { BUILDINGS } from './sights-places.js';

Object.assign(SRC, {
  stadt: ['Stadt Thale: website, source of the colours', 'https://stadt.bodetal.de/'],
  whexe: ['Wikipedia: Hexentanzplatz (Harz)', 'https://en.wikipedia.org/wiki/Hexentanzplatz_(Harz)'],
  wross: ['Wikipedia: Roßtrappe', 'https://en.wikipedia.org/wiki/Ro%C3%9Ftrappe'],
  wbode: ['Wikipedia: Bode Gorge', 'https://en.wikipedia.org/wiki/Bode_Gorge'],
  natura: ['Regionalverband Harz: Natura-Tipp 4, Bodetal (PDF)', 'https://harzregion.de/files/rvh/content/download/natur_erleben/natura-tipp/NATURA_Tipp_4_Bodetal_und_Laubwaelder_des_Harzrandes_bei_Thale.pdf'],
  wmauer: ['Wikipedia: Teufelsmauer', 'https://en.wikipedia.org/wiki/Teufelsmauer'],
  wunder: ['Heinz Sielmann Stiftung: Naturwunder des Jahres 2026', 'https://www.sielmann-stiftung.de/ueber-uns/presse-und-news/detail/teufelsmauer-ist-deutschlands-naturwunder-des-jahres-2026'],
  digeo: ['Digital Geology: Teufelsmauer', 'https://digitalgeology.de/en/the-devils-wall'],
  lvgeo: ['LVermGeo Sachsen-Anhalt: laser ground model, surface model of 2024, aerial image of 2026', 'https://www.lvermgeo.sachsen-anhalt.de/']
});

// at = [x, z] on the ground and up = height of the label above it; view = [direction to the camera, distance]; tag = start of its name in terrain.js
export const FOCUS = [
  { id: 'ehw', at: [90, -140], up: 60, n: ['Ironworks', 'Eisenhüttenwerk'], sub: ['1686 to today', '1686 bis heute'],
    slide: { years: [1880, 1912, 1985, 2026], h: ['Eisenhüttenwerk Thale', 'Eisenhüttenwerk Thale'], kl: ['The halls of this year in today’s town', 'Die Hallen dieses Jahres in der heutigen Stadt'],
      t: ['6,500 people worked here in the 1980s. Walk through the ironworks from 1686 to today.', 'In den 1980ern arbeiteten hier 6.500 Menschen. Gehen Sie durch das Werk von 1686 bis heute.'], view: [[-.5, .42, .9], 860] },
    load: () => import('./app.js'), routes: /^(ehw|harz|y\d{4}|step-\d|tour-\d+|photo-\d{4})$/, title: 'Eisenhüttenwerk Thale' },
  { id: 'rain', at: toWorld(11.0337, 51.7425), up: 55, n: ['Rain and flood', 'Regen und Flut'], sub: ['Where water would run', 'Wohin das Wasser liefe'],
    slide: { k: ['45 mm', '45 mm'], kl: ['of rain in one hour, about once in 100 years', 'Regen in einer Stunde, etwa alle 100 Jahre'], t: ['Watch where the water of a cloudburst would run, and what the great flood of 1925 would do today. An illustration, not an official hazard map.', 'Sehen Sie, wohin das Wasser eines Wolkenbruchs liefe und was die große Flut von 1925 heute träfe. Eine Veranschaulichung, keine amtliche Gefahrenkarte.'], view: [[-.35, .75, .8], 2300], wide: 1500 },
    load: () => import('./rain/view.js'), routes: /^rain$/, title: ['Rain and flood in Thale', 'Regen und Flut in Thale'] },
  { id: 'bodetal', at: toWorld(11.0212, 51.7347), up: 40, view: [[.72, .52, -.5], 1250], n: ['Bode gorge', 'Bodetal'], sub: ['Granite ravine', 'Schlucht im Granit'], k: ['about 280 m deep', 'rund 280 m tief'],
    slide: { g: 'gorge', k: ['280 m', '280 m'], kl: ['deep, roughly, cut into granite', 'tief, ungefähr, in den Granit geschnitten'], t: ['Look into the ravine between Roßtrappe and Hexentanzplatz, with real heights and the flowing Bode.', 'Blicken Sie in die Schlucht zwischen Roßtrappe und Hexentanzplatz, mit echten Höhen und fließender Bode.'], wide: 900 },
    t: ['The Bode has cut deep into the hard Ramberg granite. The gorge runs about 10 km from Treseburg to Thale and is deepest here, where the river leaves the Harz. It has been a nature reserve since 1937. Sessile oak is the most common tree, and yew grows here too.',
        'Die Bode hat sich tief in den harten Ramberg-Granit eingeschnitten. Die Schlucht zieht sich rund 10 km von Treseburg bis Thale und ist hier am tiefsten, wo der Fluss den Harz verlässt. Seit 1937 ist sie Naturschutzgebiet. Am häufigsten wächst die Traubeneiche, auch Eiben kommen vor.'], s: ['wbode', 'natura'],
    real: ['Heights are measured by laser scan. The trees stand where woods are mapped, but not one by one.', 'Die Höhen sind per Laserscan gemessen. Bäume stehen dort, wo Wald kartiert ist, aber nicht einzeln vermessen.'],
    load: () => import('./bode.js'), routes: /^bodetal(-[a-z]+)?$/, title: 'Bodetal, Thale' },
  { id: 'hexentanzplatz', tag: 'Hexentanzplatz', at: toWorld(11.0252, 51.7328), up: 45, view: [[.5, .42, -.8], 900], n: ['Hexentanzplatz', 'Hexentanzplatz'], sub: ['Plateau, 454 m', 'Plateau, 454 m'], k: ['454 m', '454 m'],
    t: ['The “witches’ dance floor” is a plateau high above the gorge. Remains of the Sachsenwall, a wall of granite blocks more than 1,500 years old, lie above it. The Walpurgis hall was built in 1901 with paintings of Goethe’s Walpurgis Night. The open-air theatre goes back to 1903, and the colourful witches’ village opened in 2024. A gondola lift runs up from Thale.',
        'Der Hexentanzplatz ist ein Plateau hoch über der Schlucht. Oberhalb liegen Reste des Sachsenwalls, einer über 1.500 Jahre alten Mauer aus Granitblöcken. Die Walpurgishalle entstand 1901, mit Bildern der Walpurgisnacht aus Goethes „Faust“. Das Bergtheater gibt es seit 1903, das bunte Hexendorf seit 2024. Von Thale fährt eine Kabinenbahn hinauf.'], s: ['whexe', 'hwalp', 'mhex', 'dberg', 'lod2', 'dop', 'osm'],
    real: ['Heights are measured, and the cable car follows its mapped line. Older buildings have surveyed outlines and roofs; the theatre and the witches’ village are traced from the aerial photo of 2026. Colours and details follow photos by eye. The Sachsenwall is not modelled yet.', 'Die Höhen sind gemessen, die Kabinenbahn folgt ihrer kartierten Linie. Ältere Gebäude haben vermessene Umrisse und Dächer, Bergtheater und Hexendorf sind vom Luftbild von 2026 abgezeichnet. Farben und Details sind nach Fotos geschätzt. Der Sachsenwall ist noch nicht modelliert.'] },
  { id: 'seilbahn', at: [-518, 862], up: 26, view: [[-.5, .5, .75], 72], n: ['Cable car', 'Seilbahn'], sub: ['Cabins above the gorge', 'Kabinen über der Schlucht'], k: ['728 m long, 244 m up', '728 m lang, 244 m hoch'],
    slide: { ride: 270, view: [[-.6, .35, .7], 45], k: ['244 m', '244 m'], kl: ['up to the Hexentanzplatz', 'hinauf zum Hexentanzplatz'], t: ['See 21 cabins move at their real speed, from the valley to the plateau.', 'Sehen Sie 21 Kabinen in echter Geschwindigkeit, vom Tal bis aufs Plateau.'], wide: 300 },
    t: ['The first cable car to the Hexentanzplatz opened on 7 October 1970 with small cabins for four. Today’s has run since 21 April 2012: 21 cabins for six people, ten of them with a glass floor, at up to 5 m/s. Its third pylon is 50 m high, and from there the rope hangs free over 455 m up to the rocks.',
        'Die erste Seilbahn zum Hexentanzplatz wurde am 7. Oktober 1970 eröffnet, mit kleinen Kabinen für vier Personen. Die heutige fährt seit dem 21. April 2012: 21 Kabinen für sechs Personen, zehn davon mit Glasboden, bis zu 5 m/s schnell. Ihre dritte Stütze ist 50 m hoch, von dort hängt das Seil 455 m frei bis zu den Felsen.'], s: ['seilb', 'wseil', 'osm'],
    real: ['The line, pylons 1 and 3 to 5, the number of cabins and the speed are documented. Shapes and colours follow photos by eye. The heights of the other pylons and the inside of the stations are assumed.', 'Linie, Stützen 1 und 3 bis 5, Kabinenzahl und Geschwindigkeit sind belegt. Formen und Farben sind nach Fotos geschätzt. Die Höhen der übrigen Stützen und das Innere der Stationen sind angenommen.'] },
  { id: 'railway', at: [194, 60], up: 22, n: ['Railway', 'Eisenbahn'], sub: ['Station and trains since 1862', 'Bahnhof und Züge seit 1862'],
    slide: { h: ['The railway in Thale', 'Die Eisenbahn in Thale'], k: ['1862', '1862'], kl: ['the first train reaches Thale', 'fährt der erste Zug nach Thale'], t: ['See the timber station grow, engines turn and trains change from steam to today.', 'Sehen Sie, wie der Holzbahnhof wächst, Loks wenden und Züge sich von der Dampfzeit bis heute ändern.'], view: [[-.75, .35, .9], 80], wide: 260 },
    load: () => import('./app.js'), routes: /^railway(-\d+)?$/, title: 'Eisenbahn in Thale' },
  { id: 'companies', at: [900, -160], up: 60, n: ['Companies', 'Unternehmen'], sub: ['Map with filters', 'Karte mit Filtern'],
    slide: { g: 'firms', k: ['595', '595'], kl: ['businesses and industrial firms on the map', 'Betriebe und Industriefirmen auf der Karte'], t: ['Find businesses by kind and part of town. Industry and holiday lets have their own switches.', 'Finden Sie Betriebe nach Art und Ortsteil. Industrie und Ferienwohnungen haben eigene Schalter.'], view: [[-.42, .8, .72], 1900], wide: 1500 },
    load: () => import('./companies.js'), routes: /^companies(-[a-z]+)?$/, title: 'Thale in 3D' },
  { id: 'energy', at: [430, -330], up: 60, n: ['Solar and wind', 'Sonne und Wind'], sub: ['Roofs and wind', 'Dächer und Wind'],
    slide: { g: 'sun', k: ['94 GWh', '94 GWh'], kl: ['a year could come from roofs (estimate)', 'im Jahr könnten Dächer liefern (Schätzung)'], t: ['The town uses 78 GWh. See what each roof could yield, and watch a year of sun and wind pass.', 'Die Stadt braucht 78 GWh. Sehen Sie, was jedes Dach liefern könnte und wie ein Jahr Sonne und Wind vorbeizieht.'], view: [[-.35, .7, .8], 900], wide: 1000 },
    load: () => import('./energy.js'), routes: /^energy(-mix|-live|-panels)?$/, title: 'Thale in 3D' },
  { id: 'rosstrappe', tag: 'Roßtrappe', at: toWorld(11.0187, 51.7352), up: 40, view: [[.86, .42, .1], 850], n: ['Roßtrappe', 'Roßtrappe'], sub: ['Granite crag, 403 m', 'Granitfelsen, 403 m'], k: ['403 m', '403 m'],
    t: ['A granite crag opposite the Hexentanzplatz. In the legend a king’s daughter flees from the giant Bodo. Her horse leaps across the gorge and leaves a hoofprint in the rock, while Bodo falls into the depths. A chair lift with 50 double chairs goes up from Thale in a good seven minutes.',
        'Ein Granitfelsen gegenüber dem Hexentanzplatz. In der Sage flieht eine Königstochter vor dem Riesen Bodo. Ihr Pferd springt über die Schlucht und hinterlässt einen Hufabdruck im Fels, Bodo stürzt in die Tiefe. Von Thale fährt ein Sessellift mit 50 Doppelsesseln in gut sieben Minuten hinauf.'], s: ['wross', 'sessel', 'lod2', 'osm'],
    real: ['Heights are measured, and the chair lift follows its mapped line at its real speed. The hotel at the top has its surveyed outline and roof; windows and colours follow photos by eye.', 'Die Höhen sind gemessen, der Sessellift folgt seiner kartierten Linie mit echter Geschwindigkeit. Das Berghotel hat seinen vermessenen Umriss und sein vermessenes Dach, Fenster und Farben sind nach Fotos geschätzt.'] },
  { id: 'teufelsmauer', tag: 'Teufelsmauer', at: [3965, 694], up: 36, view: [[.74, .2, -.66], 225], n: ['Teufelsmauer', 'Teufelsmauer'], sub: ['Natural Wonder 2026', 'Naturwunder 2026'], k: ['Germany’s Natural Wonder 2026', 'Deutschlands Naturwunder 2026'],
    t: ['Hard sandstone, about 80 million years old, tilted upright when the Harz rose. The softer rock around it wore away and left ribs up to 20 m high. Quarrying was banned in 1833, and in 1852 the district administrator protected the rocks. The part near Weddersleben has been a nature reserve since 1935. In September 2026 a public vote made the Teufelsmauer Germany’s Natural Wonder of the Year, with 9,666 of more than 31,700 votes.',
        'Harter Sandstein, rund 80 Millionen Jahre alt, steil gestellt, als sich der Harz hob. Das weichere Gestein ringsum wurde abgetragen, übrig blieben Rippen bis 20 m Höhe. 1833 wurde der Abbau verboten, 1852 stellte der Landrat die Felsen unter Schutz. Der Abschnitt bei Weddersleben ist seit 1935 Naturschutzgebiet. Im September 2026 wurde die Teufelsmauer per Abstimmung Deutschlands Naturwunder des Jahres, mit 9.666 von über 31.700 Stimmen.'], s: ['wunder', 'wmauer', 'digeo', 'lvgeo'],
    real: ['Position, outline and height of the rocks, the ground, paths and single trees come from survey data, seen from above. Ledges, joints and overhangs in the rock faces are made up after photos, and so are the colours of the stone and the kinds of trees.', 'Lage, Umriss und Höhe der Felsen, Gelände, Wege und einzelne Bäume stammen aus Vermessungsdaten, von oben gesehen. Bänke, Klüfte und Überhänge in den Felswänden sind nach Fotos frei gestaltet, ebenso die Farben des Gesteins und die Baumarten.'] },
  ...BUILDINGS, ...VILLAGES
];

// The map with all places is a subject too, the last one. The header and the start page show every entry that has a slide:
// h = headline (or n), k = key figure, kl = what it counts, t = one sentence, g = graphic in the landscape (overlays.js),
// years = the works grow through these years (years.js), ride = the camera goes with a cabin of the cable car,
// view = camera if it differs from the entry's own, tall = the same for upright phones, wide = metres around it that get shadows.
const MAP = { id: 'map', at: [-420, 420], n: ['Map', 'Karte'], slide: { h: ['Thale and the Harz', 'Thale und der Harz'], k: [0, 1].map(() => String(FOCUS.filter(f => !f.load).length)), kl: ['places to discover', 'Orte zum Entdecken'], t: ['Fly over the town, the river and the mountains and pick a place.', 'Fliegen Sie über Stadt, Fluss und Berge und wählen Sie einen Ort.'], view: [[.62, .42, -.72], 3600], tall: [[.62, .5, -.72], 3300], wide: 1500 } };
export const SUBJECTS = [...FOCUS.filter(f => f.slide), MAP];
