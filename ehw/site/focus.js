// The focus points of the general view. To add one:
// - a place in the landscape: an entry with at, view, k, t, s and real.
// - a subject with its own 3D content: an entry with load, which fetches a module whose default export is a view (see world.js),
//   and routes, the addresses that belong to it. The module is only loaded when someone opens it.
// - a village of the town: a place with village: true; the map lists these in a group of their own.
// - a well-known building: a place with building: true, in a group of its own (sights-places.js).
// The use cases of the header are in groups.js; name a new entry there as well.
// Only list what has real content. Every sentence needs a source in s.
import { SRC } from './data.js';
import { toWorld } from './terrain.js';
import { HOOF } from './crag-data.js';
import { VILLAGES } from './villages.js';
import { BUILDINGS } from './sights-places.js';
import { MINI } from './mini-places.js';

Object.assign(SRC, {
  stadt: ['Stadt Thale: website, source of the colours', 'https://stadt.bodetal.de/'],
  whexe: ['Wikipedia: Hexentanzplatz (Harz)', 'https://en.wikipedia.org/wiki/Hexentanzplatz_(Harz)'],
  wross: ['Wikipedia: Roßtrappe', 'https://en.wikipedia.org/wiki/Ro%C3%9Ftrappe'],
  khuf: ['Komoot: Roßtrappe, size of the hoofprint', 'https://www.komoot.com/highlight/83076'],
  wschurre: ['Wikipedia: Schurre (Bodetal), in German', 'https://de.wikipedia.org/wiki/Schurre_(Bodetal)'],
  hlschurre: ['Harzletter: a winter walk up the Schurre, in German', 'https://harzletter.de/bodetal-wandern-rosstrappe-schurre-teufelsbruecke/'],
  hclosed: ['harz-wanderkarten.de: current closures in the Harz, in German', 'https://www.harz-wanderkarten.de/harz-meldungen.php'],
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
    load: () => import('./app.js'), routes: /^(ehw|harz|y\d{4}|step-\d|tour-\d+|photo-\d{4})$/, title: ['Ironworks in Thale', 'Eisenhüttenwerk Thale'] },
  { id: 'rain', at: toWorld(11.0337, 51.7425), up: 55, n: ['Heavy rain', 'Starkregen'], sub: ['How Thale can protect itself', 'So kann Thale sich schützen'],
    load: () => import('./rain/view.js'), routes: /^rain(-how(-\d)?|-dam-[12])?$/, title: ['Heavy rain in Thale', 'Starkregen in Thale'] },
  { id: 'forest', at: toWorld(11.0118, 51.7262), up: 45, n: ['Forest change', 'Waldwandel'], sub: ['Tree by tree', 'Baum für Baum'],
    load: () => import('./forest.js'), routes: /^forest(-\d{4}|-growth|-how(-\d)?)?$/, title: ['Forest change around Thale', 'Waldwandel um Thale'] },
  { id: 'bodetal', at: toWorld(11.0212, 51.7347), up: 40, view: [[.72, .52, -.5], 1250], n: ['Bode gorge', 'Bodetal'], sub: ['Granite ravine', 'Schlucht im Granit'], k: ['about 280 m deep', 'rund 280 m tief'],
    t: ['The Bode has cut deep into the hard Ramberg granite. The gorge runs about 10 km from Treseburg to Thale and is deepest here, where the river leaves the Harz. It has been a nature reserve since 1937. Sessile oak is the most common tree, and yew grows here too.',
        'Die Bode hat sich tief in den harten Ramberg-Granit eingeschnitten. Die Schlucht zieht sich rund 10 km von Treseburg bis Thale und ist hier am tiefsten, wo der Fluss den Harz verlässt. Seit 1937 ist sie Naturschutzgebiet. Am häufigsten wächst die Traubeneiche, auch Eiben kommen vor.'], s: ['wbode', 'natura'],
    real: ['Heights are measured by laser scan. Trees in the woods have measured heights, and their kinds come from a satellite map.', 'Die Höhen sind per Laserscan gemessen. Die Bäume im Wald haben gemessene Höhen, ihre Arten stammen aus einer Satellitenkarte.'],
    load: () => import('./bode.js'), routes: /^bodetal(-[a-z]+)?$/, title: ['Bode gorge, Thale', 'Bodetal, Thale'] },
  { id: 'hexentanzplatz', tag: 'Hexentanzplatz', at: toWorld(11.0252, 51.7328), up: 45, view: [[-.56, .16, -.82], 500], tall: [[-.56, .2, -.82], 330], lift: -60, wide: 420, n: ['Hexentanzplatz', 'Hexentanzplatz'], sub: ['Plateau, 454 m', 'Plateau, 454 m'], k: ['454 m', '454 m'],
    tour: ['hexentanzplatz-1', ['See its history', 'Geschichte ansehen']],
    t: ['The “witches’ dance floor” is a plateau high above the gorge. Remains of the Sachsenwall, an old rampart of granite blocks, lie above it. The Walpurgis hall was built in 1901 with paintings of Goethe’s Walpurgis Night. The open-air theatre goes back to 1903, and the colourful witches’ village opened in 2024. A gondola lift runs up from Thale.',
        'Der Hexentanzplatz ist ein Plateau hoch über der Schlucht. Oberhalb liegen Reste des Sachsenwalls, eines alten Walls aus Granitblöcken. Die Walpurgishalle entstand 1901, mit Bildern der Walpurgisnacht aus Goethes „Faust“. Das Bergtheater gibt es seit 1903, das bunte Hexendorf seit 2024. Von Thale fährt eine Kabinenbahn hinauf.'], s: ['whexe', 'hwalp', 'mhex', 'dberg', 'lvgeo', 'lod2', 'dop', 'osm'],
    real: ['Heights are measured, and the cable car follows its mapped line. Older buildings have surveyed outlines and roofs; the theatre and the witches’ village are traced from the aerial photo of 2026. Colours and details follow photos by eye. The cliffs below have their measured shape and height; joints and overhangs in the rock are made up after photos.', 'Die Höhen sind gemessen, die Kabinenbahn folgt ihrer kartierten Linie. Ältere Gebäude haben vermessene Umrisse und Dächer, Bergtheater und Hexendorf sind vom Luftbild von 2026 abgezeichnet. Farben und Details sind nach Fotos geschätzt. Die Felswände darunter haben ihre gemessene Form und Höhe, Klüfte und Überhänge im Fels sind nach Fotos frei gestaltet.'] },
  { id: 'seilbahn', at: [-518, 862], up: 26, view: [[-.5, .5, .75], 72], n: ['Cable car', 'Seilbahn'], sub: ['Cabins above the gorge', 'Kabinen über der Schlucht'], k: ['728 m long, 244 m up', '728 m lang, 244 m hoch'],
    tour: ['seilbahn-1', ['See its history', 'Geschichte ansehen']],
    t: ['The first cable car to the Hexentanzplatz opened on 7 October 1970 with small cabins for four. Today’s has run since 21 April 2012: 21 cabins for six people, ten of them with a glass floor, at up to 5 m/s. Its third pylon is 50 m high, and from there the rope hangs free over 455 m up to the rocks.',
        'Die erste Seilbahn zum Hexentanzplatz wurde am 7. Oktober 1970 eröffnet, mit kleinen Kabinen für vier Personen. Die heutige fährt seit dem 21. April 2012: 21 Kabinen für sechs Personen, zehn davon mit Glasboden, bis zu 5 m/s schnell. Ihre dritte Stütze ist 50 m hoch, von dort hängt das Seil 455 m frei bis zu den Felsen.'], s: ['seilb', 'wseil', 'osm'],
    real: ['The line, the number of cabins, the speed and the 50 m of pylon 3 are documented. Height and place of all five pylons are measured in the state survey’s surface model of 2024. Shapes and colours follow photos by eye. The inside of the stations is assumed.', 'Linie, Kabinenzahl, Geschwindigkeit und die 50 m von Stütze 3 sind belegt. Höhe und Platz aller fünf Stützen sind im Oberflächenmodell der Landesvermessung von 2024 gemessen. Formen und Farben sind nach Fotos geschätzt. Das Innere der Stationen ist angenommen.'] },
  { id: 'railway', at: [194, 60], up: 22, n: ['Railway', 'Eisenbahn'], sub: ['Station and trains since 1862', 'Bahnhof und Züge seit 1862'],
    load: () => import('./app.js'), routes: /^railway(-\d+)?$/, title: ['Railway in Thale', 'Eisenbahn in Thale'] },
  { id: 'companies', at: [900, -160], up: 60, n: ['Companies', 'Unternehmen'], sub: ['Map with filters', 'Karte mit Filtern'],
    load: () => import('./companies.js'), routes: /^companies(-(?!stay$|let$|food$)[a-z]+)?$/, title: ['Companies in Thale', 'Unternehmen in Thale'] },
  { id: 'visit', at: [150, 420], up: 40, n: ['Stay & eat', 'Übernachten & Essen'], sub: ['Hotels, holiday lets, restaurants', 'Hotels, Ferienwohnungen, Restaurants'],
    load: () => import('./companies.js'), routes: /^(visit(-(stay|let|food))?|companies-(stay|let|food))$/, title: ['Stay and eat in Thale', 'Übernachten und Essen in Thale'] },
  { id: 'energy', at: [430, -330], up: 60, n: ['Sun, wind and water', 'Sonne, Wind, Wasser'], sub: ['Where power comes from', 'Woher der Strom kommt'],
    load: () => import('./energy.js'), routes: /^energy(-roofs|-wind|-water|-battery|-mix|-live|-panels)?$/, title: ['Sun, wind and water in Thale', 'Sonne, Wind und Wasser in Thale'] },
  { id: 'trails', at: [-3300, 1100], up: 60, n: ['Hiking trails', 'Wanderwege'], sub: ['Marked trails and round walks', 'Markierte Wege und Rundwege'],
    load: () => import('./trails.js'), routes: /^trails(-[a-z0-9-]+)?$/, title: ['Hiking trails around Thale', 'Wandern um Thale'] },
  { id: 'plants', at: [-1100, 1500], up: 60, n: ['Plants', 'Pflanzen'], sub: ['Trees, flowers and grasses', 'Bäume, Blumen und Gräser'],
    load: () => import('./plants.js'), routes: /^plants(-[a-z]+)?(-map)?$/, title: ['Plants around Thale', 'Pflanzen um Thale'] },
  { id: 'animals', at: [-1500, 2500], up: 60, n: ['Animals', 'Tiere'], sub: ['From dipper to lynx', 'Von Wasseramsel bis Luchs'],
    load: () => import('./animals.js'), routes: /^animals(-[a-z]+)?(-map|-live)?$/, title: ['Animals around Thale', 'Tiere um Thale'] },
  { id: 'legends', at: toWorld(11.0187, 51.7352), up: 70, n: ['Legends as films', 'Sagen als Film'], sub: ['Six stories', 'Sechs Geschichten'],
    load: () => import('./legends.js'), routes: /^legends(-[a-z]+)?$/, title: ['Legends of Thale', 'Sagen aus Thale'] },
  { id: 'myths', at: [86.4, 176.4], up: 20, n: ['Path of myths', 'Mythenweg'], sub: ['Wotan, Sleipnir and the others', 'Wotan, Sleipnir und die anderen'],
    load: () => import('./myths.js'), routes: /^myths(-[a-z]+)?$/, title: ['The path of myths in Thale', 'Der Mythenweg in Thale'] },
  { id: 'rosstrappe', tag: 'Roßtrappe', at: [-1165, 675], up: 60, view: [[.68, .2, .74], 330], tall: [[.68, .24, .74], 290], lift: -45, wide: 260, n: ['Roßtrappe', 'Roßtrappe'], sub: ['Granite crag, 403 m', 'Granitfelsen, 403 m'], k: ['403 m', '403 m'],
    tour: [['hoofprint', ['See the hoofprint', 'Hufabdruck ansehen']], ['schurre', ['See the Schurre behind it', 'Die Schurre dahinter ansehen']], ['rosstrappe-1', ['See its history', 'Geschichte ansehen']]],
    t: ['A granite crag that drops steeply into the Bode gorge, opposite the Hexentanzplatz. In the legend a king’s daughter flees from the giant Bodo. Her horse leaps across the gorge and leaves a hoofprint in the rock, while Bodo falls into the depths. A chair lift with 50 double chairs goes up from Thale in a good seven minutes.',
        'Ein Granitfelsen, der steil ins Bodetal abfällt, gegenüber dem Hexentanzplatz. In der Sage flieht eine Königstochter vor dem Riesen Bodo. Ihr Pferd springt über die Schlucht und hinterlässt einen Hufabdruck im Fels, Bodo stürzt in die Tiefe. Von Thale fährt ein Sessellift mit 50 Doppelsesseln in gut sieben Minuten hinauf.'], s: ['wross', 'sessel', 'lvgeo', 'lod2', 'osm'],
    real: ['Shape and height of the crag, trees and railings come from survey data, seen from above. Joints and overhangs in the cliffs are made up after photos, and so are the colours of the stone and the kinds of trees. The chair lift follows its mapped line at its real speed. The hotel has its surveyed outline and roof; windows and colours follow photos by eye.', 'Form und Höhe des Felsens, Bäume und Geländer stammen aus Vermessungsdaten, von oben gesehen. Klüfte und Überhänge in den Wänden sind nach Fotos frei gestaltet, ebenso die Farben des Gesteins und die Baumarten. Der Sessellift folgt seiner kartierten Linie mit echter Geschwindigkeit. Das Berghotel hat seinen vermessenen Umriss und sein vermessenes Dach, Fenster und Farben sind nach Fotos geschätzt.'] },
  { id: 'hoofprint', at: [HOOF[0], HOOF[2]], up: 3, view: [[.72, .62, -.42], 2.5], tall: [[.72, .8, -.42], 2], wide: 14, n: ['Hoofprint', 'Hufabdruck'], sub: ['On the Roßtrappe', 'Auf der Roßtrappe'], k: ['70 cm long', '70 cm lang'],
    tour: ['rosstrappe', ['See the whole crag', 'Den ganzen Felsen ansehen']],
    t: ['The hollow that gave the Roßtrappe its name: about 70 cm long, 55 cm wide and 13 cm deep. In the legend the hoof of Brunhilde’s horse struck it into the granite. It may be the weathered remains of an old Germanic altar basin, but that is not proven. Rain water gathers in it, and visitors leave coins.',
        'Die Mulde, die der Roßtrappe ihren Namen gab: rund 70 cm lang, 55 cm breit und 13 cm tief. In der Sage hat der Huf von Brunhildes Pferd sie in den Granit geschlagen. Vielleicht ist sie der verwitterte Rest eines germanischen Opferbeckens, bewiesen ist das nicht. Regenwasser sammelt sich darin, und Besucher lassen Münzen zurück.'], s: ['wross', 'khuf', 'osm'],
    real: ['The size follows a hiking guide, the shape follows photos by eye. The place is taken from OpenStreetMap and good to a few metres; which way the print points is assumed. The rock around it is measured from above, its fine relief is made up.', 'Die Größe folgt einem Wanderführer, die Form ist nach Fotos geschätzt. Die Lage stammt aus OpenStreetMap und stimmt auf wenige Meter; wohin der Abdruck zeigt, ist angenommen. Der Fels ringsum ist von oben vermessen, sein feines Relief ist frei gestaltet.'] },
  { id: 'schurre', at: [-1135, 400], up: 26, view: [[-.5, .86, .5], 330], tall: [[-.5, .9, .5], 330], lift: -10, wide: 230, n: ['Schurre', 'Schurre'], sub: ['Slope of broken rock', 'Hang aus losem Gestein'], k: ['18 hairpin bends', '18 Kehren'],
    tour: [['bodetal-teufelsbruecke', ['See the Teufelsbrücke', 'Teufelsbrücke ansehen']], ['rosstrappe', ['See the Roßtrappe', 'Roßtrappe ansehen']]],
    t: ['Behind the Roßtrappe lies a slope of loose granite that creeps downhill. In heavy rain the stones can be heard grinding, which gave it its name. The zigzag path of 1864 climbs about 200 m from the Bode to the crag. A rockfall closed it in 2010, and it reopened in 2021. Since autumn 2023 the town no longer repairs it: it is a steep mountain path that you walk at your own risk.',
        'Hinter der Roßtrappe liegt ein Hang aus losem Granit, der langsam talwärts rutscht. Bei starkem Regen hört man die Steine knirschen, daher der Name. Der Zickzackweg von 1864 führt von der Bode rund 200 m hinauf zum Felsen. 2010 sperrte ihn ein Felssturz, seit 2021 ist er wieder offen. Seit Herbst 2023 repariert ihn die Stadt nicht mehr: Er ist ein steiler Bergpfad, den man auf eigene Gefahr geht.'], s: ['wschurre', 'hlschurre', 'hclosed', 'lvgeo', 'osm'],
    real: ['The shape of the slope and every bend of the path come from the laser scan, and the aerial image of 2026 shows where broken rock lies. Single stones and the dry walls along the path are made up after photos. On 28 December 2026 the Harz list of closures named none for the Schurre; please check before you go.', 'Die Form des Hangs und jede Kehre des Wegs stammen aus dem Laserscan, und das Luftbild von 2026 zeigt, wo loses Gestein liegt. Einzelne Steine und die Trockenmauern am Weg sind nach Fotos frei gestaltet. Am 28. Dezember 2026 nannte die Harzer Liste der Sperrungen keine für die Schurre; bitte vor dem Besuch prüfen.'] },
  { id: 'teufelsmauer', tag: 'Teufelsmauer', at: [3965, 694], up: 36, view: [[.74, .2, -.66], 225], n: ['Teufelsmauer', 'Teufelsmauer'], sub: ['Natural Wonder 2026', 'Naturwunder 2026'], k: ['Germany’s Natural Wonder 2026', 'Deutschlands Naturwunder 2026'],
    t: ['Hard sandstone, about 80 million years old, tilted upright when the Harz rose. The softer rock around it wore away and left ribs up to 20 m high. Quarrying was banned in 1833, and in 1852 the district administrator protected the rocks. The part near Weddersleben has been a nature reserve since 1935. In September 2026 a public vote made the Teufelsmauer Germany’s Natural Wonder of the Year, with 9,666 of more than 31,700 votes.',
        'Harter Sandstein, rund 80 Millionen Jahre alt, steil gestellt, als sich der Harz hob. Das weichere Gestein ringsum wurde abgetragen, übrig blieben Rippen bis 20 m Höhe. 1833 wurde der Abbau verboten, 1852 stellte der Landrat die Felsen unter Schutz. Der Abschnitt bei Weddersleben ist seit 1935 Naturschutzgebiet. Im September 2026 wurde die Teufelsmauer per Abstimmung Deutschlands Naturwunder des Jahres, mit 9.666 von über 31.700 Stimmen.'], s: ['wunder', 'wmauer', 'digeo', 'lvgeo'],
    real: ['Position, outline and height of the rocks, the ground, paths and single trees come from survey data, seen from above. Ledges, joints and overhangs in the rock faces are made up after photos, and so are the colours of the stone and the kinds of trees.', 'Lage, Umriss und Höhe der Felsen, Gelände, Wege und einzelne Bäume stammen aus Vermessungsdaten, von oben gesehen. Bänke, Klüfte und Überhänge in den Felswänden sind nach Fotos frei gestaltet, ebenso die Farben des Gesteins und die Baumarten.'] },
  ...BUILDINGS, ...VILLAGES, ...MINI
];

// The map with all places (#map), the first stop of the start page. slide: see groups.js
export const MAP = { id: 'map', at: [-420, 420], n: ['Thale and the Harz', 'Thale und der Harz'], slide: { k: [0, 1].map(() => String(FOCUS.filter(f => !f.load && !f.mini).length)), kl: ['places to discover', 'Orte zum Entdecken'], view: [[.62, .42, -.72], 3600], tall: [[.62, .5, -.72], 3300], wide: 1500 } };

// Tours that belong to a place: its own address opens the place, these open the tour. A button there leads to it (field tour of the place).
// go = its first stop, for the lists in groups.js
export const TOURS = [{ id: 'seilbahn', go: 'seilbahn-1', at: [-518, 862], up: 26, n: ['Cable car and chair lift', 'Seilbahn und Sessellift'], sub: ['Since 1970', 'Seit 1970'], load: () => import('./app.js'), routes: /^seilbahn-\d+$/, title: ['Cable car and chair lift in Thale', 'Seilbahn und Sessellift in Thale'] },
  { id: 'bergtheater', go: 'bergtheater-1', at: [-343, 994], up: 24, n: ['Bergtheater', 'Bergtheater'], sub: ['Since 1903', 'Seit 1903'], load: () => import('./app.js'), routes: /^bergtheater-\d+$/, title: 'Bergtheater Thale' },
  { id: 'flood', go: 'flood-1925', at: toWorld(11.0170, 51.7332), up: 30, n: ['The flood of 1925', 'Das Hochwasser von 1925'], sub: ['Bode, 30 December 1925', 'Bode, 30. Dezember 1925'], load: () => import('./rain/view.js'), routes: /^flood-1925$/, title: ['The flood of 1925', 'Das Hochwasser von 1925'] },
  { id: 'wendhusen', go: 'wendhusen-1', at: [1836, -303], up: 28, n: ['Wendhusen Abbey', 'Kloster Wendhusen'], sub: ['Since about 825', 'Seit etwa 825'], load: () => import('./app.js'), routes: /^wendhusen-\d+$/, title: ['Wendhusen Abbey', 'Kloster Wendhusen'] },
  { id: 'hexentanzplatz', go: 'hexentanzplatz-1', at: toWorld(11.0252, 51.7328), up: 45, n: ['Hexentanzplatz', 'Hexentanzplatz'], sub: ['From bare rock to witches’ village', 'Vom kahlen Fels zum Hexendorf'], load: () => import('./app.js'), routes: /^hexentanzplatz-\d+$/, title: 'Hexentanzplatz, Thale' },
  { id: 'rosstrappe', go: 'rosstrappe-1', at: toWorld(11.0187, 51.7352), up: 40, n: ['Roßtrappe', 'Roßtrappe'], sub: ['A mountain inn since 1819', 'Bergwirtschaft seit 1819'], load: () => import('./app.js'), routes: /^rosstrappe-\d+$/, title: 'Roßtrappe, Thale' },
  { id: 'war-end', go: 'war-end-1', at: [620, 120], up: 28, n: ['The end of the war', 'Das Kriegsende'], sub: ['Thale in April 1945', 'Thale im April 1945'], load: () => import('./app.js'), routes: /^war-end-\d+$/, title: ['The end of the war in Thale', 'Das Kriegsende in Thale'] },
  { id: 'central-theater', go: 'central-theater-1', at: [235, 95], up: 20, n: ['Central-Theater', 'Central-Theater'], sub: ['Cinema since 1911', 'Kino seit 1911'], load: () => import('./app.js'), routes: /^central-theater-\d+$/, title: 'Central-Theater Thale' }];
