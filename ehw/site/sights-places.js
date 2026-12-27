// The best-known buildings as places on the map, in the same form as the entries of focus.js. building: true lists them as their own group.
// The models are in sights.js.
import { SRC } from './data.js';

Object.assign(SRC, {
  lod2: ['LVermGeo Sachsen-Anhalt: 3D buildings LoD2 (© GeoBasis-DE / LVermGeo ST, dl-de/by-2-0)', 'https://www.lvermgeo.sachsen-anhalt.de/'],
  dop: ['LVermGeo Sachsen-Anhalt: aerial photo of 29 May 2026 and heights of 2024 (© GeoBasis-DE / LVermGeo ST, dl-de/by-2-0)', 'https://www.lvermgeo.sachsen-anhalt.de/'],
  dberg: ['dewiki.de: Harzer Bergtheater (copy of the German Wikipedia article)', 'https://dewiki.de/Lexikon/Harzer_Bergtheater'],
  mrat: ['Mitteldeutsche Medienförderung: Rathaus Thale', 'https://www.mdm-online.de/film-commission/location-guide/rathaus-thale'],
  mklub: ['Mitteldeutsche Medienförderung: Klubhaus Thale', 'http://www.mdm-online.de/LGSuche_load.do?pk=%23QNuxfakDODs%3D'],
  hwend: ['Harzinfo: Wendhusen Abbey', 'https://en.harzinfo.de/poi/wendhusen-abbey'],
  htherme: ['Harzinfo: Bodetal Therme', 'https://en.harzinfo.de/poi/bodetal-therme'],
  schron: ['Seilbahnen Thale: Chronik', 'https://www.seilbahnen-thale.de/en/service/service/chronik'],
  spass: ['Seilbahnen Thale: Spaßinsel', 'https://www.seilbahnen-thale.de/bodetal/spassinsel'],
  fpark: ['Freizeitpark-Welt: Erlebniswelt Thale', 'https://www.freizeitpark-welt.de/freizeitparks/erlebniswelt_thale/'],
  fdorf: ['Ferienhausprojekte: Ferienhausdorf Thale', 'https://www.ferienhausprojekte.de/'],
  hwalp: ['Harzinfo: Walpurgishalle', 'https://www.harzinfo.de/en/experiences/poi/walpurgishalle'],
  mhex: ['State of Saxony-Anhalt: opening of the Hexendorf, 25 September 2024 (PDF)', 'https://www.sachsen-anhalt.de/fileadmin/tsa_rssinclude/ministerium-fuer-wirtschaft-tourismus-landwirtschaft-und-forsten_25_09_2024_pressemitteilung_minister-sven-schulze-eroeffnet-neues-hexendorf-auf-dem-hexentanzplatz-in-thale.pdf']
});

const REAL = ['Outline, height and roof are surveyed. Windows, colours and details follow photos by eye, and sides without a photo are assumed.', 'Umriss, Höhe und Dach sind vermessen. Fenster, Farben und Details sind nach Fotos geschätzt, Seiten ohne Foto sind angenommen.'];
const place = (id, at, up, view, n, sub, k, t, s, real = REAL) => ({ id, building: true, at, up, view, n, sub, k, t, s, real });
export const BUILDINGS = [
  place('bergtheater', [-343, 994], 24, [[1, .55, .12], 125], ['Bergtheater', 'Bergtheater'], ['Open-air theatre', 'Freilichtbühne'], ['1,903 seats', '1.903 Plätze'],
    ['Ernst Wachler opened this open-air theatre on 8 July 1903. It was rebuilt from April 2022 and reopened on 31 May 2025 with the musical “Walpurga”. It grew from 1,350 to 1,903 seats, and behind the stage the view goes far out over the land.',
     'Ernst Wachler eröffnete die Freilichtbühne am 8. Juli 1903. Ab April 2022 wurde sie umgebaut und am 31. Mai 2025 mit dem Musical „Walpurga“ wieder eröffnet. Aus 1.350 Plätzen wurden 1.903, und hinter der Bühne geht der Blick weit übers Land.'], ['dberg', 'dop'],
    ['Stand, stage and buildings are traced from the aerial photo of May 2026. Heights of the rows are fitted to the slope measured before the rebuilding, and the shapes of the scenery follow photos by eye.', 'Ränge, Bühne und Gebäude sind vom Luftbild vom Mai 2026 abgezeichnet. Die Höhen der Reihen sind an den vor dem Umbau gemessenen Hang angepasst, die Kulissen nach Fotos geschätzt.']),
  place('rathaus', [872, -174], 24, [[-.85, .42, .5], 95], ['Town hall', 'Rathaus'], ['Round front', 'Runde Front'], ['Wotan since 2004', 'Wotan seit 2004'],
    ['The town administration sits in a modern building with a round, brick-red front. Before it stands Wotan, put up in July 2004 as part of the path of myths through the town.', 'Die Stadtverwaltung sitzt in einem modernen Bau mit runder, ziegelroter Front. Davor steht Wotan, aufgestellt im Juli 2004 als Teil des Mythenwegs durch die Stadt.'], ['mrat', 'lod2'],
    [REAL[0] + ' The figure of Wotan is only hinted at.', REAL[1] + ' Die Wotan-Figur ist nur angedeutet.']),
  place('klubhaus', [396, 740], 24, [[-.9, .38, -.45], 80], ['Klubhaus', 'Klubhaus'], ['Concerts and theatre', 'Konzerte und Theater'], ['reopened in 2007', '2007 wieder eröffnet'],
    ['People have met here for concerts, plays and dances for over a hundred years. After a large renovation the house reopened in 2007. It has a large hall with gallery and stage and a small one in the modern annex, and films have been shot here since 1955.', 'Hier trifft man sich seit über hundert Jahren zu Konzerten, Theater und Tanz. Nach einem großen Umbau wurde das Haus 2007 wieder eröffnet. Es hat einen großen Saal mit Rang und Bühne und einen kleinen im modernen Anbau, und seit 1955 wird hier auch gefilmt.'], ['mklub', 'lod2']),
  place('therme', [-112, 250], 22, [[-1, .5, .3], 110], ['Bodetal Therme', 'Bodetal Therme'], ['Spa by the Bode', 'Bad an der Bode'], ['brine and thermal pools', 'Sole- und Thermalbecken'],
    ['The spa stands right above the Bode, with a tall glass hall towards the river. It has thermal pools, a hot brine pool, outdoor pools and a sauna area. The lifts’ car park was moved in 2006 to make room for it.', 'Das Bad liegt direkt über der Bode, mit einer hohen Glashalle zum Fluss. Es gibt Thermalbecken, ein heißes Solebecken, Außenbecken und eine Saunalandschaft. 2006 wurde dafür der Parkplatz der Seilbahnen verlegt.'], ['htherme', 'schron', 'lod2', 'dop']),
  place('erlebniswelt', [-300, 358], 20, [[.55, .62, .75], 115], ['Erlebniswelt', 'Erlebniswelt'], ['Rides by the Bode', 'Fahrgeschäfte an der Bode'], ['ride of 310 m', '310 m Fahrt'],
    ['Beside the lifts’ valley station lies a small leisure park. The first part opened in 2000, a second in 2003, and since 1 June 2015 it has been called Spaßinsel. On the Boderitt, a hanging ride about 310 m long, people sail in cauldrons over an arm of the Bode. There are also a water carousel, boats and minigolf.',
     'Neben der Talstation der Seilbahnen liegt ein kleiner Freizeitpark. Der erste Teil öffnete 2000, ein zweiter 2003, und seit dem 1. Juni 2015 heißt er Spaßinsel. Beim Boderitt, einer rund 310 m langen Hängebahn, schwebt man in Hexenkesseln über einen Arm der Bode. Dazu kommen ein Wasserkarussell, Boote und Minigolf.'], ['schron', 'fpark', 'spass', 'dop'],
    ['The place of rides, basins and kiosks is traced from the aerial photo of May 2026. Heights and shapes follow photos by eye, and the part of the ride hidden under trees is assumed.', 'Die Lage von Fahrgeschäften, Becken und Kiosken ist vom Luftbild vom Mai 2026 abgezeichnet. Höhen und Formen sind nach Fotos geschätzt, der von Bäumen verdeckte Teil der Bahn ist angenommen.']),
  place('ferienhausdorf', [-150, -232], 22, [[.35, .62, .72], 210], ['Holiday village', 'Ferienhausdorf'], ['Wooden houses', 'Holzhäuser'], ['72 houses', '72 Häuser'],
    ['Seventy-two colourful wooden houses stand between the wood and the Bode. Building began on 13 September 2016, and the first guests came on 29 July 2017.', 'Zwischen Wald und Bode stehen 72 bunte Holzhäuser. Baubeginn war am 13. September 2016, die ersten Gäste kamen am 29. Juli 2017.'], ['fdorf', 'osm', 'dop'],
    ['The outlines are mapped and the ridge heights measured. Colours and house types follow photos, but which house has which colour is assumed. The model has 68 houses, as many as the map shows here.', 'Die Umrisse sind kartiert, die Firsthöhen gemessen. Farben und Haustypen folgen Fotos, welches Haus welche Farbe hat, ist angenommen. Das Modell hat 68 Häuser, so viele wie die Karte hier zeigt.']),
  place('wendhusen', [1828, -318], 28, [[.6, .5, .6], 105], ['Wendhusen Abbey', 'Kloster Wendhusen'], ['Founded around 825', 'Um 825 gegründet'], ['around 825', 'um 825'],
    ['Gisla, daughter of Count Hessi, founded the convent around 825. It is last mentioned in 1519; later it was the seat of a manor until 1945. Parts of the hall church from the early 9th century and of the ladies’ gallery still stand.', 'Gisla, die Tochter des Grafen Hessi, gründete das Stift um 825. Zuletzt wird es 1519 genannt, danach war es bis 1945 Rittergut. Teile der Saalkirche aus dem frühen 9. Jahrhundert und der Damenempore stehen noch.'], ['hwend', 'lod2'])
];
