// The story of Kloster Wendhusen as a tour of its own, address #wendhusen-1 to #wendhusen-8. app.js shows it with the panel of the guided
// tour; wendhusen-past.js builds what stood here before 1541, wendhusen.js what stands today. Every sentence rests on the sources named at
// its stop, and where they contradict each other the text says so. a says what is assumed.
import * as THREE from './vendor/three.js';
import { SRC } from './data.js';
import { W } from './world.js';
import { PROPS } from './lift-tour.js';
import { spot, FOOT, TURN } from './wendhusen.js';

Object.assign(SRC, {
  wwiki: ['Wikipedia: Kloster Wendhusen (German)', 'https://de.wikipedia.org/wiki/Kloster_Wendhusen'],
  wnag: ['Nordharzer Altertumsgesellschaft: Das Kloster', 'https://www.nag-history.de/das-kloster/'],
  wfran: ['Georg Skalecki, Architectura Francorum: Thale, Kloster Wendhusen', 'http://francia.skalecki.info/obj-805.html'],
  wlife: ['Harzlife: Kloster Wendhusen', 'https://www.harzlife.de/harzrand/kloster-wendhusen-thale.html'],
  wndb: ['Neue Deutsche Biographie: Liutbirg', 'https://www.deutsche-biographie.de/sfz51991.html'],
  wvita: ['The Life of Liutberga, translated by Jo Ann McNamara (Fordham University)', 'https://sourcebooks.web.fordham.edu/basis/liutberga.asp'],
  wtrib: ['Tribur.de, 2010: Kloster Wendhusen', 'https://www.tribur.de/blog/2010/09/11/kloster-wendhusen-thale/'],
  wdsd: ['Deutsche Stiftung Denkmalschutz: Wendhusenkloster', 'https://www.denkmalschutz.de/denkmal/wendhusenkloster.html'],
  winfo: ['Harzinfo: Kloster Wendhusen', 'https://www.harzinfo.de/erlebnisse/poi/kloster-wendhusen'],
  wsaale: ['harz-saale.de: Kloster und Klostergut Wendhusen', 'https://harz-saale.de/thale-das-kloster-und-kanonissenstift-sowie-spatere-klostergut-wendhusen/'],
  wgold: ['Volksstimme, May 2018: Romanesque prize in gold', 'https://www.volksstimme.de/lokal/halberstadt/kloster-wendhusen-wird-vergoldet-900346'],
  wpics: ['Wikimedia Commons: photos of Kloster Wendhusen', 'https://commons.wikimedia.org/wiki/Category:Kloster_Wendhusen']
});
// the outline of the lost church, fetched with the last stop
PROPS.wendhusen = () => { const g = new THREE.Group(); import('./wendhusen-past.js').then(m => { g.add(m.outline()); W.dirty = true; }).catch(e => console.error(e)); return g; };

// A camera in the frame of the yard: the point x metres east and z south of the tower, h above the ground, seen from [east, up, south]
const a = TURN * Math.PI / 180, at = (x, h, z, [e, up, s], dist) => { const [X, Z] = spot(x, z); return [X, FOOT + h, Z, [e * Math.cos(a) + s * Math.sin(a), up, -e * Math.sin(a) + s * Math.cos(a)], dist]; };
const CHURCH = ['The plan without aisles, the horseshoe-shaped apse and the gallery are known from digs and standing walls. Width, height, windows, roof and everything around the church are assumed.', 'Einschiffiger Bau, hufeisenförmige Apsis und Empore sind durch Grabungen und stehende Mauern belegt. Breite, Höhe, Fenster, Dach und alles rund um die Kirche sind angenommen.'];

// Fields as in lift-tour.js
export const WENDHUSEN = [
  { era: 0, y: 825, wide: 90, view: at(13, 3, 1, [.55, .5, .8], 88), tall: at(13, 3, 1, [.55, .62, .8], 76),
    n: ['A count’s daughter founds a convent', 'Eine Grafentochter gründet ein Stift'], k: ['around 825', 'um 825'],
    t: ['Gisla, a widow and the eldest daughter of the Saxon count Hessi, founds a house for noble women by the Bode. It is counted as the oldest convent in what is now Saxony-Anhalt. The women live as canonesses, and Gisla’s daughter Bilihilt leads them. Helpers and relics of Saint Pusinna come from the abbey of Herford. There is no town of Thale yet, let alone an ironworks.',
        'Gisla, Witwe und älteste Tochter des sächsischen Grafen Hessi, gründet an der Bode ein Haus für adlige Frauen. Es gilt als ältestes Kloster im heutigen Sachsen-Anhalt. Die Frauen leben als Kanonissen, geleitet von Gislas Tochter Bilihilt. Unterstützung und Reliquien der heiligen Pusinna kommen aus dem Stift Herford. Eine Stadt Thale gibt es noch nicht, erst recht kein Hüttenwerk.'], s: ['wwiki', 'wlife', 'wfran'], a: CHURCH },
  { era: 0, y: 840, wide: 60, view: at(18.6, 1.7, 7.6, [.3, .3, 1], 21), tall: at(18.2, 1.8, 7.6, [.3, .36, 1], 17),
    n: ['Liutbirg has herself walled in', 'Liutbirg lässt sich einmauern'], k: ['thirty years in one cell', 'dreißig Jahre in einer Zelle'],
    t: ['Liutbirg ran Gisla’s household for many years. After Gisla’s death she wants to live only for prayer. Gisla’s son Bernhard has a cell built, and the bishop of Halberstadt encloses her in it. She is not cut off from the world: coals glow in the cell because she dyes her own yarn, and Archbishop Ansgar of Bremen sends girls to learn psalms and needlework from her. She dies before 870. Her life was written down soon after, so we know more about her than about anyone else here.',
        'Liutbirg führt viele Jahre Gislas Haushalt. Nach Gislas Tod will sie nur noch für das Gebet leben. Gislas Sohn Bernhard lässt eine Zelle bauen, und der Bischof von Halberstadt schließt sie darin ein. Von der Welt abgeschnitten ist sie nicht: In der Zelle glühen Kohlen, weil sie ihre Garne selbst färbt, und Erzbischof Ansgar von Bremen schickt ihr Mädchen, die bei ihr Psalmen und Handarbeit lernen. Sie stirbt vor 870. Ihr Leben wurde bald danach aufgeschrieben, deshalb wissen wir über sie mehr als über alle anderen hier.'], s: ['wndb', 'wvita'],
    a: ['Cell, small window, coals and dyeing are in the old text. Where exactly the cell stood is not known; its place at the church wall, its shape and the yarn outside are assumed. For a long time people looked for it in a cave, the Volkmarskeller near Blankenburg.', 'Zelle, kleines Fenster, Kohlen und das Färben nennt der alte Text. Wo genau die Zelle stand, ist nicht bekannt. Ihr Platz an der Kirchenwand, ihre Form und das Garn davor sind angenommen. Lange suchte man sie in einer Höhle, dem Volkmarskeller bei Blankenburg.'] },
  { era: 0, y: 936, wide: 90, view: at(12, 3, 0, [-.75, .42, .75], 84), tall: at(12, 3, 0, [-.75, .55, .75], 74),
    n: ['The canonesses say no to a queen', 'Die Kanonissen widersetzen sich der Königin'], k: ['936', '936'],
    t: ['King Henry I has died, and his widow Mathilde founds a convent at his grave in Quedlinburg. She wants the women of Wendhusen to move there. The canonesses and their abbess Diemot resist, and Wendhusen stays. The price is high: from now on it depends on Quedlinburg, which grows into one of the great convents of the empire, and King Otto I exchanges most of Wendhusen’s estates away.',
        'König Heinrich I. ist gestorben, und seine Witwe Mathilde gründet an seinem Grab in Quedlinburg ein Stift. Dorthin sollen die Frauen aus Wendhusen umziehen. Die Kanonissen und ihre Äbtissin Diemot wehren sich, und Wendhusen bleibt bestehen. Der Preis ist hoch: Von nun an hängt es von Quedlinburg ab, das zu einem der großen Stifte des Reiches aufsteigt, und König Otto I. tauscht die meisten Güter von Wendhusen weg.'], s: ['wwiki', 'wsaale', 'wnag'], a: CHURCH },
  { era: 0, y: 1000, wide: 50, view: at(8.6, 3.8, 0, [.4, .3, 1], 27), tall: at(8.4, 3.6, 0, [.4, .36, 1], 19),
    n: ['A place above the others', 'Ein Platz über den anderen'], k: ['walls standing up to 6.3 m', 'Mauern bis 6,3 m erhalten'],
    t: ['Look inside: the canonesses follow the service from a gallery of their own at the west end of the church. Remains of it still stand, up to 6.30 m high, and the regional guide calls it the oldest surviving gallery of its kind. A column with a capital shaped like a mushroom has also stayed in its place. It dates from about the year 1000.',
        'Ein Blick hinein: Die Kanonissen verfolgen den Gottesdienst von einer eigenen Empore im Westen der Kirche. Reste davon stehen noch, bis zu 6,30 m hoch. Der regionale Reiseführer nennt sie die älteste erhaltene Empore dieser Art. Auch eine Säule mit einem Kapitell in Form eines Pilzes steht noch an ihrem Platz. Sie stammt aus der Zeit um 1000.'], s: ['wnag', 'winfo', 'wtrib'],
    a: ['The south wall and part of the roof are left out to show the inside. Gallery, western room below it and column are documented. Their exact shape, the number of arches and the place of the column in the room are assumed.', 'Südwand und ein Teil des Dachs sind weggelassen, damit man hineinsehen kann. Empore, Westraum darunter und Säule sind belegt. Ihre genaue Form, die Zahl der Bögen und der Platz der Säule im Raum sind angenommen.'] },
  { era: 0, y: 1200, wide: 95, view: at(9, 7, 0, [-.95, .42, .75], 92), tall: at(9, 7, 0, [-.95, .55, .75], 84),
    n: ['The great west building', 'Der große Westbau'], k: ['1150, 1160 or 1192?', '1150, 1160 oder 1192?'],
    t: ['A mighty building with two towers rises in front of the old church. It is the tower you still see today. Its date is disputed: a visitor’s report names about 1150 from tree rings, the society that runs the museum says about 1160, others think of the rebuilding after 1180, when the war between Emperor Frederick Barbarossa and Henry the Lion had devastated the convent. For a long time it was even taken for a dwelling tower of the 9th or 10th century. Digs in 1993 and 1994 disproved that.',
        'Vor der alten Kirche wächst ein mächtiger Bau mit zwei Türmen empor. Es ist der Turm, den man heute noch sieht. Sein Alter ist umstritten: Ein Besucherbericht nennt nach Jahresringen etwa 1150, der Verein, der das Museum betreibt, um 1160. Andere denken an den Wiederaufbau nach 1180, als der Krieg zwischen Kaiser Friedrich Barbarossa und Heinrich dem Löwen das Stift verwüstet hatte. Lange hielt man ihn sogar für einen Wohnturm des 9. oder 10. Jahrhunderts. Grabungen 1993 und 1994 widerlegten das.'], s: ['wtrib', 'wnag', 'wwiki', 'wfran'],
    a: ['Ground plan and height come from the standing tower. That two towers rose from it, with a gap filled in later, follows one source; their roofs are assumed. The church behind and everything around it are assumed as before.', 'Grundriss und Höhe stammen vom stehenden Turm. Dass zwei Türme daraus aufragten und die Lücke später gefüllt wurde, folgt einer Quelle, ihre Dächer sind angenommen. Kirche und Umgebung sind wie zuvor angenommen.'] },
  { era: 0, y: 1525, wide: 80, view: at(11, 4, 0, [.6, .5, .95], 72), tall: at(11, 5, 0, [.6, .62, .95], 66),
    n: ['The church burns', 'Die Kirche brennt'], k: ['1525', '1525'],
    t: ['In the Peasants’ War the convent is plundered and set on fire. The church burns down, the west building survives. By then the community was already fading: it is last mentioned in 1519. It never recovers, and in 1540, in the course of the Reformation, Count Ulrich of Regenstein dissolves it. After about 700 years the history of the canonesses of Wendhusen ends.',
        'Im Bauernkrieg wird das Stift geplündert und angezündet. Die Kirche brennt ab, der Westbau übersteht das Feuer. Die Gemeinschaft war da schon am Erlöschen: 1519 wird sie zuletzt genannt. Sie erholt sich nicht mehr, und 1540 löst Graf Ulrich von Regenstein sie im Zuge der Reformation auf. Nach rund 700 Jahren endet die Geschichte der Kanonissen von Wendhusen.'], s: ['wwiki', 'winfo', 'wfran'],
    a: ['The fire is documented, the state of the ruin is assumed. Some sources place the end in 1536.', 'Der Brand ist belegt, der Zustand der Ruine ist angenommen. Eine Quelle nennt 1536 als Ende.'] },
  { era: 2, y: 1870, wide: 110, view: at(2, 6, -2, [-1, .4, .6], 88), tall: at(1, 8, 0, [-.95, .5, .8], 80),
    n: ['From convent to farmyard', 'Vom Stift zum Gutshof'], k: ['manor from 1540 to 1945', 'Rittergut von 1540 bis 1945'],
    t: ['The estate passes from family to family. The west building becomes a dwelling: the gap between the towers is closed, and around 1700 a half-timbered house is wrapped around it. Barns and farm buildings follow in the later 18th century. In 1800 the von dem Bussche family buys the manor. They keep it until 1945, when the land reform takes it from them.',
        'Das Gut geht von Familie zu Familie. Aus dem Westbau wird ein Wohnhaus: Die Lücke zwischen den Türmen wird geschlossen, und um 1700 legt sich ein Fachwerkhaus um ihn herum. In der zweiten Hälfte des 18. Jahrhunderts folgen die Gutsgebäude. 1800 kauft die Familie von dem Bussche das Gut. Sie behält es bis 1945, dann wird sie in der Bodenreform enteignet.'], s: ['wdsd', 'wtrib', 'wsaale', 'wwiki'],
    a: ['The buildings are shown as they stand today. Which of them already stood in 1870, and in which colours, is assumed.', 'Die Gebäude sind so gezeigt, wie sie heute stehen. Welche davon 1870 schon standen und in welchen Farben, ist angenommen.'] },
  { era: 6, prop: 'wendhusen', wide: 110, view: at(12, 3, 1, [1, .62, .12], 88), tall: at(10, 4, 0, [1, .75, .12], 84),
    n: ['Open to everyone', 'Offen für alle'], k: ['museum run by volunteers', 'Museum im Ehrenamt'],
    t: ['In 1994 a foundation helps to repair the tower. In February 2007 the Nordharzer Altertumsgesellschaft takes over the site, a society with about 20 active members in 2018. It turns the convent into a museum with a garden of the plants of Charlemagne’s time, and is awarded the gold Romanesque prize of 2017. The white line in the lawn shows where the church stood.',
        '1994 hilft eine Stiftung bei der Sanierung des Turms. Im Februar 2007 übernimmt die Nordharzer Altertumsgesellschaft die Anlage, ein Verein mit rund 20 Aktiven (Stand 2018). Sie macht daraus ein Museum mit einem Garten voller Pflanzen aus der Zeit Karls des Großen und erhält dafür den Romanikpreis in Gold 2017. Die weiße Linie im Rasen zeigt, wo die Kirche stand.'], s: ['wdsd', 'wgold', 'winfo', 'wpics'],
    a: ['Outlines, heights and roofs are surveyed, windows and colours follow photos. The white line is only in the model. Its start at the tower and the shape of the apse are documented, width and exact length are assumed.', 'Umrisse, Höhen und Dächer sind vermessen, Fenster und Farben folgen Fotos. Die weiße Linie gibt es nur im Modell. Ihr Anfang am Turm und die Form der Apsis sind belegt, Breite und genaue Länge sind angenommen.'] }
];
