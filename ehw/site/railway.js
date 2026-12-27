// The railway in Thale as a tour of its own, address #railway. app.js shows it with the panel and buttons of the guided tour.
// Every sentence rests on the sources named at its stop; a says what is assumed in the model at that stop.
import { SRC } from './data.js';

Object.assign(SRC, {
  zielbf: ['Zielbahnhof: Thale Hbf', 'https://bf-t.zielbahnhof.de/thale_hbf.htm'],
  icet1: ['ICE-Treff: photo report on Thale station, part 1', 'https://www.ice-treff.de/index.php?id=282401'],
  icet2: ['ICE-Treff: photo report on Thale station, part 2', 'https://www.ice-treff.de/index.php?id=282402'],
  stw: ['stellwerke.info: signal box in Thale', 'https://stellwerke.info/stw/stw.php?id=2778'],
  mid: ['Ministry for Infrastructure and Digital Affairs: the signal box in Thale', 'https://social.sachsen-anhalt.de/@mid_lsa/112552397065037350'],
  quaeke: ['Wikipedia: Bahnstrecke Blankenburg–Quedlinburg', 'https://de.wikipedia.org/wiki/Bahnstrecke_Blankenburg%E2%80%93Quedlinburg'],
  br50: ['Austria-Forum: DR-Baureihe 50', 'https://austria-forum.org/af/AustriaWiki/DR-Baureihe_50']
});

// Fields as in tour.js, and: y = the year shown, era = the nearest date in ERAS, cue = what the train does when the stop opens (train.js)
export const RAILWAY = [
  { era: 2, y: 1862, b: 'hbf', cue: 'arrive', view: [196, 4, 60, [.75, .42, -1], 105],
    n: ['The train brings the visitors', 'Der Zug bringt die Gäste'], k: ['2 July 1862', '2. Juli 1862'],
    t: ['On this day the Magdeburg-Halberstadt Railway opens its 28 km line from Halberstadt through Quedlinburg to Thale. It ends here because of the Bode gorge: the first passengers come for the scenery, not for the ironworks. The timber station building dates from the opening year.',
        'An diesem Tag eröffnet die Magdeburg-Halberstädter Eisenbahn ihre 28 km lange Strecke von Halberstadt über Quedlinburg nach Thale. Dass sie hier endet, liegt am Bodetal: Die ersten Fahrgäste kommen der Landschaft wegen, nicht zum Hüttenwerk. Das Bahnhofsgebäude aus Holz stammt aus dem Eröffnungsjahr.'], s: ['zielbf', 'ag4', 'icet1'],
    a: ['The building follows its mapped outline and later photos. Its first colours, the tracks and this train are assumed.', 'Das Gebäude folgt dem kartierten Umriss und späteren Fotos. Die ersten Farben, die Gleise und dieser Zug sind angenommen.'] },
  { era: 2, y: 1880, b: 'zehn', cue: 'platform', view: [170, 4, 50, [-.75, .5, -.62], 250],
    n: ['Fresh air and smoke', 'Frische Luft und Rauch'], k: ['about 200 guests', 'rund 200 Gäste'],
    t: ['In 1863, a year after the first train, Hotel Zehnpfund opens opposite the station, with room for about 200 guests. Theodor Fontane stays there and praises the calm in 1868. Some fifteen years later he complains about the smoke. From 1874 the line also runs into the ironworks: coal and raw materials come in, and Thale’s goods go out into the world.',
        '1863, ein Jahr nach dem ersten Zug, öffnet gegenüber vom Bahnhof das Hotel Zehnpfund mit Platz für rund 200 Gäste. Theodor Fontane wohnt dort und lobt 1868 die Ruhe. Gut fünfzehn Jahre später klagt er über den Rauch. Seit 1874 führt die Strecke auch ins Hüttenwerk: Kohle und Rohstoffe kommen herein, Waren aus Thale gehen in alle Welt.'], s: ['ag12', 'ag4'],
    a: ['Siding and train are assumed.', 'Anschlussgleis und Zug sind angenommen.'] },
  { era: 3, y: 1897, b: 'hbf', name: ['Signal box', 'Stellwerk'], cue: 'leave', view: [346, 3, 33, [.66, .34, .76], 46],
    n: ['Levers and wires', 'Hebel und Drahtzüge'], k: ['worked by hand', 'von Hand gestellt'],
    t: ['In 1897 the station grows. It gets a waiting hall, a goods station of its own and this signal box with its little turret. Its mechanical levers were built by Jüdel; the sources date them to 1902 or 1912. They are still pulled by hand. In 2024 it was named Germany’s most beautiful signal box in a competition of the railway.',
        '1897 wächst der Bahnhof. Er bekommt einen Wartesaal, einen eigenen Güterbahnhof und dieses Stellwerk mit dem kleinen Turm. Die mechanischen Hebel baute Jüdel; die Quellen nennen 1902 oder 1912. Noch heute werden sie von Hand gezogen. 2024 wurde es bei einem Wettbewerb der Bahn zum schönsten Stellwerk Deutschlands gewählt.'], s: ['icet1', 'icet2', 'stw', 'mid'],
    a: ['The signal box follows its measured outline and photos of today. The signals’ exact places are assumed, and the goods station is not modelled.', 'Das Stellwerk folgt dem vermessenen Umriss und heutigen Fotos. Die genauen Plätze der Signale sind angenommen, der Güterbahnhof ist nicht modelliert.'] },
  { era: 3, y: 1912, b: 'bodetal', cue: 'platform', view: [40, 0, 125, [-.45, .75, .8], 330],
    n: ['Two stations, no link', 'Zwei Bahnhöfe, keine Verbindung'], k: ['30 June 1907', '30. Juni 1907'],
    t: ['A second railway reaches Thale: the line from Blankenburg, extended to Quedlinburg in 1908. Its station Bodetal lies about 200 m from the first one, but no track joins them directly. Only the works has sidings to both. Locals call the train “Quäke”, the squawker. Passenger trains to Quedlinburg end in 1969, those to Blankenburg on 20 March 1973.',
        'Eine zweite Bahn erreicht Thale: die Strecke aus Blankenburg, 1908 bis Quedlinburg verlängert. Ihr Bahnhof Bodetal liegt rund 200 m vom ersten entfernt, doch kein Gleis verbindet beide direkt. Nur das Werk hat Anschluss an beide. Im Volksmund heißt der Zug „Quäke“. Personenzüge nach Quedlinburg fahren bis 1969, nach Blankenburg bis zum 20. März 1973.'], s: ['quaeke', 'bahn', 'ag8'],
    a: ['Place and shape of Bodetal station are assumed, and its line is not modelled.', 'Lage und Form des Bahnhofs Bodetal sind angenommen, seine Strecke ist nicht modelliert.'] },
  { era: 5, y: 1953, b: 'hbf', name: ['Turntable', 'Drehscheibe'], cue: 'table', view: [22, 0, 63, [.55, .55, .75], 72],
    n: ['Turn round, please', 'Bitte wenden'], k: ['23 m', '23 m'],
    t: ['The line ends in Thale, so every steam engine has to run round its train, and turn if it is to face forwards again. In 1922 a new turntable, 23 m across, replaces the old one in front of the works offices. It later becomes a protected monument, but is taken away in 2003. Watch the engine: it uncouples, turns and runs round to the other end.',
        'In Thale ist die Strecke zu Ende. Jede Dampflok muss also um ihren Zug herumfahren, und wenden, wenn sie wieder vorwärts fahren soll. 1922 ersetzt eine neue Drehscheibe mit 23 m Durchmesser die alte vor der Hauptverwaltung des Werks. Später steht sie unter Denkmalschutz, wird aber 2003 abgebaut. Achten Sie auf die Lok: Sie kuppelt ab, dreht und fährt ans andere Ende des Zuges.'], s: ['bahn', 'icet2'],
    a: ['The turntable lies where the aerial photo of 1953 shows it. Hut and engine type are assumed, and turning takes far less time than in reality.', 'Die Drehscheibe liegt, wo das Luftbild von 1953 sie zeigt. Häuschen und Loktyp sind angenommen, das Wenden dauert viel kürzer als in Wirklichkeit.'] },
  { era: 5, y: 1988, b: 'hbf', cue: 'leave', view: [218, 3, 49, [.95, .3, .3], 64],
    n: ['The last steam train', 'Der letzte Dampfzug'], k: ['29 October 1988', '29. Oktober 1988'],
    t: ['Engine 50 3559 of the Halberstadt depot hauls trains between Thale and Halberstadt. With them, scheduled steam on the standard-gauge lines of East Germany’s Reichsbahn comes to an end. A railway built for the calm of the Bode gorge has kept its smoke for 126 years.',
        'Lok 50 3559 vom Bahnbetriebswerk Halberstadt zieht Züge zwischen Thale und Halberstadt. Mit ihnen endet der planmäßige Dampfbetrieb auf den Normalspurstrecken der Deutschen Reichsbahn. 126 Jahre lang hat die Bahn, gebaut für die Ruhe des Bodetals, ihren Rauch behalten.'], s: ['bahn', 'br50'],
    a: ['The engine type is documented. The coaches are typical ones, assumed.', 'Der Loktyp ist belegt. Die Wagen sind typische, angenommen.'] },
  { era: 5, y: 1990, b: 'hbf', cue: 'platform', view: [172, 3, 60, [-.85, .3, .32], 60],
    n: ['Direct to Berlin', 'Direkt nach Berlin'], k: ['once twelve tracks', 'einst zwölf Gleise'],
    t: ['In 1990 red diesel engines of class 132 bring the trains, and the Mitropa still runs its restaurant in the station. Two years later express trains from Halberstadt go on to Berlin and Frankfurt (Oder). But the works shrinks, and so does its freight. Of twelve tracks only a few are left today.',
        '1990 bringen rote Dieselloks der Baureihe 132 die Züge, und im Bahnhof betreibt die Mitropa noch ihre Gaststätte. Zwei Jahre später fahren Schnellzüge ab Halberstadt weiter bis Berlin und Frankfurt (Oder). Doch das Werk schrumpft, und mit ihm der Güterverkehr. Von zwölf Gleisen sind heute nur wenige übrig.'], s: ['bahn', 'zielbf'],
    a: ['White boards, dark timber and the engine follow photos of 1990, by eye.', 'Weiße Bretter, dunkles Holz und die Lok sind nach Fotos von 1990 geschätzt.'] },
  { era: 6, b: 'hbf', cue: 'arrive', view: [190, 4, 68, [-.75, .35, .9], 66],
    n: ['Still the end of the line', 'Noch immer Endstation'], k: ['every hour', 'jede Stunde'],
    t: ['The station was renovated and reopened in October 2013. The tourist information is on the ground floor, and since 2016 the museum Obscurum has been upstairs. From 2005 to 2018 the Harz-Elbe-Express ran here in blue, white and yellow, at weekends as far as Berlin. Since August 2026 DB Regio has run the hourly RE 11. And anyone bound for the Bode gorge still gets off here.',
        'Der Bahnhof wurde saniert und im Oktober 2013 wieder eröffnet. Unten ist die Tourist-Information, seit 2016 oben das Museum Obscurum. Von 2005 bis 2018 fuhr hier der Harz-Elbe-Express in Blau, Weiß und Gelb, am Wochenende bis Berlin. Seit August 2026 fährt DB Regio stündlich als RE 11. Und wer ins Bodetal will, steigt noch immer hier aus.'], s: ['whbf', 'disa', 'livery', 'icet1'],
    a: ['Outline and heights are measured. Shapes and colours follow photos by eye.', 'Umriss und Höhen sind vermessen. Formen und Farben sind nach Fotos geschätzt.'] }
];
