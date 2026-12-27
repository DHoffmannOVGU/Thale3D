// The building and rebuilding of the Bergtheater as a tour of its own, address #bergtheater-1 to #bergtheater-7. app.js shows it with the
// panel of the guided tour; theatre-past.js builds what stood there in each year. s names the sources of a stop, a says what is assumed.
import { SRC } from './data.js';

Object.assign(SRC, {
  tbode: ['Bodetal Tourismus: Harzer Bergtheater', 'https://www.bodetal.de/events/harzer-bergtheater-thale'],
  totto: ['Ottokar: Bergtheater Thale', 'https://www.ottokar.info/locations/bergtheater-thale/'],
  tbrock: ['Radio Brocken, December 2020: rebuilding starts earlier', 'https://www.radiobrocken.de/nachrichten/Mehr-Pl%C3%A4tze-f%C3%BCr-das-Harzer-Bergtheater-Umbau-beginnt-fr%C3%BCher-id481378.html'],
  tvolk: ['Volksstimme, April 2022: groundbreaking', 'https://www.volksstimme.de/lokal/wernigerode/auf-dem-hexentanzplatz-rollen-die-bagger-3364305'],
  tsaw: ['radio SAW, October 2022: topping-out', 'https://www.radiosaw.de/thale-feiert-doppeltes-richtfest'],
  tnmz: ['nmz, May 2025: the theatre reopens', 'https://www.nmz.de/politik-betrieb/veranstaltungen/harzer-bergtheater-oeffnet-nach-mehrjaehrigem-umbau-wieder'],
  tnied: ['Die Niedersachsen, 2025: reopened after five years', 'https://www.dieniedersachsen.de/kultur/harzer-bergtheater-nach-fuenf-jahren-bauzeit-wiedereroeffnet-3019537']
});

const CARD = ['The slope is the one measured before the rebuilding. The scenery is modelled by eye after old postcards that carry no date, so the year it is shown in is assumed.', 'Der Hang ist so, wie er vor dem Umbau gemessen wurde. Die Kulissen sind nach alten Postkarten geschätzt, die kein Datum tragen. Das Jahr, in dem sie hier stehen, ist deshalb angenommen.'];
const SITE = ['Rows, houses and rubble follow press photos by eye. Machines, vans and their places are assumed.', 'Reihen, Häuser und Schutt sind nach Pressefotos geschätzt. Maschinen, Fahrzeuge und ihre Plätze sind angenommen.'];

// Fields as in lift-tour.js
export const THEATRE = [
  { era: 3, y: 1903, wide: 90, view: [-317, 230.5, 1000, [-1, .3, -.3], 27], tall: [-317, 230, 1000, [-1, .66, -.3], 33],
    n: ['The green stage', 'Die Grüne Bühne'], k: ['8 July 1903', '8. Juli 1903'],
    t: ['The writer Ernst Wachler opens a theatre without a roof on the edge of the Hexentanzplatz. Forest and rocks are the scenery, and behind the stage lies the open country. A half-timbered hall with a thatched roof stands on the stage. The theatre loses money, and Wachler leaves in 1911.',
        'Der Schriftsteller Ernst Wachler eröffnet am Rand des Hexentanzplatzes ein Theater ohne Dach. Wald und Felsen sind die Kulisse, hinter der Bühne liegt das weite Land. Auf der Bühne steht eine Fachwerkhalle mit Strohdach. Das Theater macht Verlust, und 1911 geht Wachler.'], s: ['tbode', 'totto'],
    a: ['The hall follows a picture from August 1903 by eye. How the audience sat is not known; the simple benches are assumed.', 'Die Halle ist nach einem Bild vom August 1903 geschätzt. Wie das Publikum saß, ist nicht bekannt. Die einfachen Bänke sind angenommen.'] },
  { era: 3, y: 1930, wide: 110, view: [-331, 232, 985, [-.75, .42, .66], 40], tall: [-333, 233, 981, [-.72, .62, .66], 36],
    n: ['The great years', 'Die großen Jahre'], k: ['1926 to 1932', '1926 bis 1932'],
    t: ['Under Erich Pabst the theatre has its most successful time. The audience sits on curved rows of planks on rough stone. To the left stands a small round lookout with a pointed roof. In 1940 the war ends the performances.',
        'Unter Erich Pabst erlebt das Theater seine erfolgreichste Zeit. Das Publikum sitzt in gebogenen Reihen aus Brettern auf groben Steinen. Links steht ein kleiner runder Aussichtsturm mit spitzem Dach. 1940 beendet der Krieg den Spielbetrieb.'], s: ['tbode', 'totto'], a: CARD },
  { era: 5, y: 1958, wide: 110, view: [-334, 232, 984, [-.55, .42, .85], 40], tall: [-335, 233, 980, [-.72, .6, .66], 40],
    n: ['Festival in divided Germany', 'Festspiele im geteilten Land'], k: ['guests from East and West', 'Gäste aus Ost und West'],
    t: ['From 1946 the theatre in Quedlinburg runs the stage. In the late 1950s Curt Trepte invites people to a German festival, and guests come from the West too. The Berlin Wall ends that in 1961. White set houses with a tower now stand beside the rows.',
        'Ab 1946 bespielt das Theater in Quedlinburg die Bühne. Ende der 1950er Jahre lädt Curt Trepte zu Deutschen Festspielen ein, und auch aus dem Westen kommen Gäste. 1961 beendet die Mauer das. Neben den Reihen stehen jetzt weiße Kulissenhäuser mit einem Turm.'], s: ['tbode', 'totto'], a: CARD },
  { era: 6, y: 2019, wide: 110, view: [-329, 231, 989, [-.85, .45, .5], 42], tall: [-326, 230, 989, [-.9, .62, .42], 44],
    n: ['Back to nature', 'Zurück zur Natur'], k: ['from 1994', 'ab 1994'],
    t: ['In 1992 the town of Thale takes over the theatre. Two years later the built scenery comes down, and rocks, trees and the view set the scene again. Until 2019 people sit on plain wooden benches. Reports name 1,292 or 1,350 seats.',
        '1992 übernimmt die Stadt Thale das Theater. Zwei Jahre später verschwinden die festen Kulissen, und wieder bestimmen Felsen, Bäume und die Aussicht das Bild. Bis 2019 sitzt man auf einfachen Holzbänken. Berichte nennen 1.292 oder 1.350 Plätze.'], s: ['tbode', 'tnmz', 'dberg'],
    a: ['The slope is measured. Rows and scenery follow photos from the years up to 2019 by eye.', 'Der Hang ist gemessen. Reihen und Kulissen sind nach Fotos aus den Jahren bis 2019 geschätzt.'] },
  { era: 6, y: 2020, wide: 130, view: [-371, 246, 1000, [1, .62, .1], 48], tall: [-371, 246, 999, [1, .75, .1], 72],
    n: ['The diggers arrive', 'Die Bagger kommen'], k: ['December 2020', 'Dezember 2020'],
    t: ['The rebuilding was planned for 2025. Then the pandemic closes the stage, and Thale uses the time. At the end of 2020 the huts above the rows come down. The official groundbreaking follows on 12 April 2022, the topping-out on 14 October 2022. Until the work is done, the plays move to Altenbrak.',
        'Geplant war der Umbau für 2025. Dann schließt die Pandemie die Bühne, und Thale nutzt die Zeit. Ende 2020 werden die Bauten über den Reihen abgerissen. Am 12. April 2022 folgt der offizielle erste Spatenstich, am 14. Oktober 2022 das Richtfest. Gespielt wird in der Bauzeit in Altenbrak.'], s: ['tbrock', 'tvolk', 'tsaw'], a: SITE },
  { era: 6, y: 2023, wide: 130, view: [-352, 238, 994, [1, .72, .3], 80], tall: [-352, 238, 994, [1, .85, .2], 108],
    n: ['New rows in concrete', 'Neue Reihen aus Beton'], k: ['June 2023', 'Juni 2023'],
    t: ['The rows are cast anew. The lower ones are ready, the upper ones still lie as gravel steps. To the side a further stand rises for more seats. The stage keeps its size, because it sits on solid rock.',
        'Die Reihen werden neu betoniert. Die unteren sind fertig, die oberen liegen noch als Stufen aus Schotter da. Seitlich entsteht eine weitere Tribüne für mehr Plätze. Die Bühne bleibt so groß, wie sie war, denn sie sitzt auf festem Fels.'], s: ['tnmz', 'dberg'], a: SITE },
  { era: 6, wide: 130, view: [-343, 236, 994, [1, .55, .12], 95], tall: [-343, 236, 994, [1, .7, .12], 120],
    n: ['1,903 seats', '1.903 Plätze'], k: ['reopened in May 2025', 'im Mai 2025 wieder eröffnet'],
    t: ['On 17 May 2025 a gala opens the theatre again, and on 31 May the musical “Walpurga” has its first night. The 1,903 seats recall the founding year. A large LED screen and overhauled dressing rooms are new. Together with other work on the Hexentanzplatz it cost about 27.5 million euros.',
        'Am 17. Mai 2025 eröffnet eine Gala das Theater wieder, am 31. Mai feiert das Musical „Walpurga“ Premiere. Die 1.903 Plätze erinnern an das Gründungsjahr. Neu sind eine große LED-Wand und die überholten Garderoben. Mit weiteren Arbeiten auf dem Hexentanzplatz kostete das rund 27,5 Millionen Euro.'], s: ['tnied', 'tnmz'],
    a: ['Stand, stage and buildings are traced from the aerial photo of May 2026. The scenery follows photos by eye.', 'Ränge, Bühne und Gebäude sind vom Luftbild vom Mai 2026 abgezeichnet. Die Kulissen sind nach Fotos geschätzt.'] }
];
