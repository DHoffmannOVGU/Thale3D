// The story of the Central-Theater as a tour of its own, address #central-theater-1 to #central-theater-6. app.js shows it with the panel of
// the guided tour. cinema.js holds the house, cinema-past.js its earlier fronts, cinema-hall.js the hall from inside (field hall of a stop).
import { SRC } from './data.js';

Object.assign(SRC, {
  kwiki: ['Wikipedia: Central-Theater (Thale) (German)', 'https://de.wikipedia.org/wiki/Central-Theater_(Thale)'],
  kbode: ['Bodetal Tourismus: Central-Theater Thale, with programme and photos', 'https://www.bodetal.de/urlaub-im-bodetal/familienurlaub/central-theater-thale'],
  kweb: ['Central Theater Thale: website of the cinema', 'https://centraltheater-thale.jimdofree.com/'],
  k1993: ['Wikimedia Commons: photo of 1993 by Jörg Ostheimer', 'https://commons.wikimedia.org/wiki/File:Thale_CENTRAL_THEATER_(1993).jpg'],
  k2014: ['Wikimedia Commons: photo of 2014 by Olaf Meister', 'https://commons.wikimedia.org/wiki/File:Bahnhofstra%C3%9Fe_5_(Thale).jpg'],
  kbpb: ['Bundeszentrale für politische Bildung: music for silent films', 'https://www.bpb.de/geschichte/zeitgeschichte/sound-des-jahrhunderts/209733/stummfilmmusik']
});

// What the tour and the models share: with the hall open, its outer walls and roof are hidden
export const cut = { on: false, shells: [] };
let hall = null, want = null;
export function playing(kind, parent, done) {
  want = kind || null; cut.on = !!want; for (const s of cut.shells) s.visible = !cut.on; if (hall) hall.show(want, parent);
  else if (want) import('./cinema-hall.js').then(m => { hall = m; m.show(want, parent); done(); }).catch(e => console.error(e));
}
export const film = t => { if (hall && want) hall.tick(t); };

// The frame of the house: x along the street front from its left end, z out into the street, y above the pavement
export const AT = [241.1, 86.2], TURN = 186.29; const C = Math.cos(TURN / 180 * Math.PI), S = Math.sin(TURN / 180 * Math.PI);
export const spot = (x, z) => [AT[0] + x * C + z * S, AT[1] - x * S + z * C];
const see = (from, to, Y = 6.2) => { const [a, b] = spot(from[0], from[2]), [c, d] = spot(to[0], to[2]), v = [a - c, from[1] - to[1], b - d]; return [c, Y + to[1], d, v, Math.hypot(...v)]; }; // a camera from one point to another; Y = height of the pavement, 0 on the level ground of the past

const PLAN = ['Outline and height of the house are surveyed.', 'Umriss und Höhe des Hauses sind vermessen.'];
// Fields as in lift-tour.js, and hall: the hall from inside, 'first' for 1911 or 'now'
export const CINEMA = [
  { era: 3, y: 1911, wide: 60, view: see([34, 19, 25], [3, 6, -6], 0), tall: see([28, 17, 25], [6, 3.5, -4], 0),
    n: ['Opening night', 'Der erste Abend'], k: ['8 November 1911', '8. November 1911'],
    t: ['Right opposite the station, Thale gets a cinema of its own: the Central-Theater opens. Its first owner is F. Boenicke. The house with three floors and a mansard roof was built about 1910, with a gate on either side. The hall lies behind it, towards the yard.',
        'Direkt gegenüber vom Bahnhof bekommt Thale ein eigenes Kino: Das Central-Theater eröffnet. Der erste Besitzer ist F. Boenicke. Das Haus mit drei Geschossen und Mansarddach entstand um 1910, mit einem Durchgang auf jeder Seite. Der Saal liegt dahinter zum Hof.'], s: ['kwiki'],
    a: ['No picture from the early years was found. The house is shown in the shape it has in later photos, and its colours are assumed. The houses around it are today’s.', 'Ein Bild aus den ersten Jahren wurde nicht gefunden. Das Haus ist so gezeigt, wie spätere Fotos es zeigen, die Farben sind angenommen. Die Häuser ringsum sind die heutigen.'] },
  { era: 3, y: 1911, hall: 'first', wide: 40, view: see([8.2, 5.6, -12.6], [6.6, 4, -24], 0), tall: see([6.05, 5.7, -14.6], [6.05, 3.1, -24], 0),
    n: ['Silent films, but not in silence', 'Stummfilm, aber nicht still'], k: ['a piano plays along', 'Das Klavier spielt mit'],
    t: ['Films have no sound yet, but they are rarely shown in silence. In small cinemas a pianist usually plays along, because one person can follow the fast pictures best. From the late 1920s sound films spread, and about one in three professional musicians in Germany loses their work.',
        'Filme haben noch keinen Ton, aber still ist es im Kino selten. In kleinen Häusern spielt meist jemand Klavier dazu, denn wer allein spielt, kann den schnellen Bildern am besten folgen. Ab Ende der 1920er Jahre setzt sich der Tonfilm durch, und etwa jeder dritte Berufsmusiker in Deutschland verliert seine Arbeit.'], s: ['kbpb'],
    a: ['Who played in Thale and how the hall looked is not known. Chairs, colours, piano player and audience are assumed, and the film with the train is our own. The size of the hall is today’s.', 'Wer in Thale spielte und wie der Saal aussah, ist nicht bekannt. Stühle, Farben, Klavierspieler und Publikum sind angenommen, und der Film mit dem Zug ist selbst gemacht. Die Größe des Saals ist die heutige.'] },
  { era: 6, y: 1993, wide: 60, view: see([22, 11, 30], [5.5, 6, -2], 0), tall: see([22, 12, 27], [6, 3.5, -2], 0),
    n: ['A red C and a red T', 'Ein rotes C und ein rotes T'], k: ['photographed in 1993', 'fotografiert 1993'],
    t: ['Three photos of 1993 show dark plaster and cream letters over the door, with the C and the T in red. We have not yet found out what happened in the cinema between its first years and these photos. Old pictures, programmes and memories would help to fill the gap.',
        'Drei Fotos von 1993 zeigen dunklen Putz und helle Buchstaben über der Tür, das C und das T in Rot. Was das Kino zwischen den ersten Jahren und diesen Fotos erlebt hat, haben wir noch nicht herausgefunden. Alte Bilder, Programme und Erinnerungen würden helfen, die Lücke zu füllen.'], s: ['k1993'],
    a: [PLAN[0] + ' Front, gates and dormers follow the photos by eye; the back is assumed.', PLAN[1] + ' Front, Durchgänge und Gauben sind nach den Fotos geschätzt, die Rückseite ist angenommen.'] },
  { era: 6, wide: 60, view: see([32, 17, 24], [3, 6, -6]), tall: see([27, 16, 25], [6, 3.5, -4]),
    n: ['The town keeps its cinema', 'Die Stadt behält ihr Kino'], k: ['new start in 2001', 'Neustart 2001'],
    t: ['The town of Thale buys the cinema at an auction so that it survives. Since 2001 Sylvia Walther has run it as a tenant. The town pays for the interior and has the house renovated step by step. In 2011 digital projection arrives. The house is a listed monument.',
        'Die Stadt Thale ersteigert das Kino, damit es erhalten bleibt. Seit 2001 führt Sylvia Walther es als Pächterin. Die Stadt bezahlt den Innenausbau und lässt das Haus Schritt für Schritt sanieren. 2011 kommt die digitale Projektion. Das Haus steht unter Denkmalschutz.'], s: ['kwiki', 'kweb', 'k2014', 'kbode'],
    a: ['The source does not name the year of the auction. ' + PLAN[0] + ' The front follows photos of 2014 and later by eye; the back and the annexes are assumed.', 'Das Jahr der Versteigerung nennt die Quelle nicht. ' + PLAN[1] + ' Die Front ist nach Fotos ab 2014 geschätzt, Rückseite und Anbauten sind angenommen.'] },
  { era: 6, hall: 'now', wide: 40, view: see([8.2, 5.6, -12.6], [6.6, 4, -24]), tall: see([6.05, 5.7, -14.6], [6.05, 3.1, -24]),
    n: ['Lights down, film on', 'Licht aus, Film ab'], k: ['96 seats', '96 Plätze'],
    t: ['Eight rows, three blocks, four seats each: that makes 96. The seats are red, blue and purple, with a ledge for drinks in front. An old piano stands under the screen, as if it were waiting for the next silent film. The cinema is still going: in December 2026 it had shows in the afternoon and in the evening.',
        'Acht Reihen, drei Blöcke, je vier Sitze: Das macht 96. Die Sessel sind rot, blau und lila, davor ist eine Ablage für Getränke. Unter der Leinwand steht ein altes Klavier, als wartete es auf den nächsten Stummfilm. Das Kino läuft weiter: Im Dezember 2026 gab es Vorstellungen am Nachmittag und am Abend.'], s: ['kbode', 'kwiki'],
    a: ['The hall follows three photos by eye, fitted into the surveyed outline. The audience is invented, and so is the film with the witches.', 'Der Saal ist nach drei Fotos geschätzt und in den vermessenen Umriss eingepasst. Das Publikum ist erfunden, der Film mit den Hexen auch.'] },
  { era: 6, hall: 'now', wide: 40, view: see([4.2, 5.4, -23.6], [6.8, 3.2, -12]), tall: see([5.6, 5.6, -23.8], [6.4, 2.8, -12]),
    n: ['A café behind glass', 'Ein Café hinter Glas'], k: ['17 more seats', '17 Plätze mehr'],
    t: ['Turn round: behind the last row a glass wall separates the hall from the cinema’s café. Its 17 seats look at the screen too, with a coffee on the table. High above, the picture comes from the little windows of the projection room.',
        'Ein Blick zurück: Hinter der letzten Reihe trennt eine Glaswand den Saal vom Kino-Café. Auch von seinen 17 Plätzen sieht man die Leinwand, mit einem Kaffee auf dem Tisch. Hoch darüber kommt das Bild aus den kleinen Fenstern des Vorführraums.'], s: ['kbode', 'kwiki'],
    a: ['Glass wall, serving hatch and windows follow the photos. How deep the café is, and its furniture, is assumed.', 'Glaswand, Durchreiche und Fenster folgen den Fotos. Wie tief das Café ist und wie es möbliert ist, ist angenommen.'] }
];
