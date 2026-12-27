// The history of the cable car and the chair lift as a tour of its own, address #seilbahn-1 to #seilbahn-8. app.js shows it with the panel
// of the guided tour, and lifts.js runs the system of each year. Every sentence rests on the sources named at its stop; a says what is assumed.
import * as THREE from './vendor/three.js';
import { SRC } from './data.js';
import { ground, toWorld } from './terrain.js';
import { route, site } from './lifts.js';

Object.assign(SRC, {
  chronik: ['Seilbahnen Thale: chronicle', 'https://www.seilbahnen-thale.de/en/service/service/chronik'],
  hwoche: ['Harzwoche: 50 years of the cable car (2020)', 'https://harzwoche.de/jubilaeum-der-seilbahn-thale-am-7-oktober-2020/'],
  lift80: ['Lift-World: single chair lift of 1980', 'https://lift-world.info/en/lifts/360/datas.htm'],
  lift05: ['Lift-World: double chair lift of 2005', 'https://www.lift-world.info/en/lifts/5875/datas.htm']
});

// A camera by the line of a system: d metres from the valley station and h above the rope there (or above the ground, if low), looking from
// the direction [along the line, up, to its right] at a distance
const by = (n, d, h, [along, up, right], dist, low) => { const c = route(n), p = c.pts.reduce((b, q) => Math.abs((q.x - c.pts[0].x) * c.dir.x + (q.z - c.pts[0].z) * c.dir.z - d) < Math.abs((b.x - c.pts[0].x) * c.dir.x + (b.z - c.pts[0].z) * c.dir.z - d) ? q : b); return [p.x, (low ? ground(p.x, p.z) : p.y) + h, p.z, [c.dir.x * along + c.side.x * right, up, c.dir.z * along + c.side.z * right], dist]; };
const ROSS = toWorld(11.0187, 51.7352), HEXE = toWorld(11.0252, 51.7328), NOW = 0, OLD = 1, DOUBLE = 3, SINGLE = 4;

// Fields as in railway.js, and: tall = camera for upright phones, prop = something that stands only at this stop, wide = metres around the view that get shadows
export const LIFTS = [
  { era: 3, y: 1926, prop: 'idea', wide: 900, view: [(ROSS[0] + HEXE[0]) / 2, 215, (ROSS[1] + HEXE[1]) / 2, [.5, .42, -.75], 780],
    n: ['A rope across the gorge', 'Ein Seil über die Schlucht'], k: ['first idea: 1886', 'erste Idee: 1886'],
    t: ['Long before the first cabin, people dream of floating across the Bode gorge, from the Hexentanzplatz to the Roßtrappe. In November 1926 the Halberstadt-Blankenburg Railway hands in plans. The ministry of transport in Berlin agrees, Prussia’s ministry of trade refuses. A second attempt fails in 1932. When the gorge becomes a nature reserve in 1937, the idea is as good as dead.',
        'Lange vor der ersten Kabine träumt man davon, über das Bodetal zu schweben, vom Hexentanzplatz zur Roßtrappe. Im November 1926 reicht die Halberstadt-Blankenburger Eisenbahn Pläne ein. Das Reichsverkehrsministerium stimmt zu, das preußische Handelsministerium lehnt ab. 1932 scheitert ein zweiter Versuch. Als das Bodetal 1937 unter Naturschutz kommt, ist die Idee so gut wie erledigt.'], s: ['chronik'],
    a: ['The dashed line shows the idea only. No plan of the route was found.', 'Die gestrichelte Linie zeigt nur die Idee. Ein Plan der Strecke wurde nicht gefunden.'] },
  { era: 5, y: 1969, prop: 'site', wide: 160, view: by(OLD, 122, 27, [-.82, .34, -.72], 105, true),
    n: ['A giant pylon', 'Eine riesige Stütze'], k: ['45 m high', '45 m hoch'],
    t: ['Horst Seiler, head of the open-air theatre on the Hexentanzplatz, campaigns for a cable car up to the plateau. Only Czechoslovakia can supply one, and it has to be paid for in foreign currency. Talks with Transporta in Chrudim begin in 1964, and the final contract is signed at the Brno fair in 1968. Work starts on 26 February 1969. The great pylon in the valley needs a crane that is extremely tall for its time.',
        'Horst Seiler, Leiter des Naturtheaters auf dem Hexentanzplatz, wirbt für eine Seilbahn hinauf aufs Plateau. Liefern kann sie nur die Tschechoslowakei, und bezahlt werden muss in Valuta. 1964 beginnen die Verhandlungen mit Transporta in Chrudim, 1968 wird auf der Messe in Brno der endgültige Vertrag geschlossen. Am 26. Februar 1969 ist Baubeginn. Die große Stütze im Tal braucht einen für damals extrem hohen Kran.'], s: ['chronik', 'hwoche', 'wseil'],
    a: ['Height and place of the pylon are documented. Its shape, the crane and the state of the work are assumed.', 'Höhe und Standort der Stütze sind belegt. Ihre Form, der Kran und der Bauzustand sind angenommen.'] },
  { era: 5, y: 1970, wide: 160, view: by(OLD, 30, -3, [.95, .42, -.3], 48),
    n: ['The first ride', 'Die erste Fahrt'], k: ['7 October 1970', '7. Oktober 1970'],
    t: ['The cable car opens on the 21st anniversary of East Germany, and it stays the only one of its kind built there. Four people fit into a cabin, and up to 34 cabins are on the way at once. Each hangs from a fixed carrying rope and is pulled by a second, moving one. The ride over 720 m takes about three and a half minutes. The wait can be far longer: up to two hours.',
        'Die Seilbahn wird am 21. Jahrestag der DDR eröffnet und bleibt dort die einzige ihrer Art. In eine Kabine passen vier Personen, bis zu 34 Kabinen sind gleichzeitig unterwegs. Jede hängt an einem festen Tragseil und wird von einem zweiten Seil gezogen. Die Fahrt über 720 m dauert rund dreieinhalb Minuten. Das Warten kann viel länger dauern: bis zu zwei Stunden.'], s: ['chronik', 'hwoche', 'wseil', 'liftdb'],
    a: ['Line, number of cabins and speed are documented. Shape and colours of these cabins are assumed. Wikipedia says that one of them, no. 9, stands in the valley station today.', 'Linie, Kabinenzahl und Geschwindigkeit sind belegt. Form und Farben dieser Kabinen sind angenommen. Laut Wikipedia steht eine von ihnen, die Nr. 9, heute in der Talstation.'] },
  { era: 5, y: 1980, wide: 220, view: by(SINGLE, 235, -2.4, [.95, .24, .2], 26), tall: by(SINGLE, 235, -2.4, [.9, .2, .36], 20),
    n: ['Alone up to the Roßtrappe', 'Allein hinauf zur Roßtrappe'], k: ['15 May 1980', '15. Mai 1980'],
    t: ['A chair lift is to shorten the queues, this time to the other side of the gorge. Transporta supplies it again, but it is put up by East German crews, with helicopters of the airline Interflug. There are 44 chairs, each for one person. They climb 559 m in about four minutes, at up to 82 percent.',
        'Ein Sessellift soll die Warteschlangen verkürzen, diesmal zur anderen Seite der Schlucht. Transporta liefert wieder, montiert wird er aber in Eigenregie, mit Hubschraubern der Fluggesellschaft Interflug. 44 Sessel gibt es, jeder für eine Person. Sie steigen in rund vier Minuten 559 m weit hinauf, bei bis zu 82 Prozent Steigung.'], s: ['chronik', 'hwoche', 'lift80'],
    a: ['Number of chairs, speed and length are documented. The look of the chairs and the exact places of the pylons are assumed.', 'Zahl der Sessel, Geschwindigkeit und Länge sind belegt. Das Aussehen der Sessel und die genauen Plätze der Stützen sind angenommen.'] },
  { era: 5, y: 1994, wide: 160, view: by(OLD, 128, -4, [-.62, .26, .8], 50),
    n: ['New cabins, old pylons', 'Neue Kabinen, alte Stützen'], k: ['1994', '1994'],
    t: ['Both lifts are privatised in 1993. A year later the cable car is rebuilt. It gets dark red cabins from the Swiss maker CWA and new controls from Siemens. The line stays the same: three pylons, two ropes on each side and at most 3.5 m/s. The old cabins are sold one by one.',
        '1993 werden beide Bahnen privatisiert. Ein Jahr später wird die Seilbahn umgebaut. Sie bekommt dunkelrote Kabinen des Schweizer Herstellers CWA und eine neue Steuerung von Siemens. Die Strecke bleibt: drei Stützen, zwei Seile auf jeder Seite und höchstens 3,5 m/s. Die alten Kabinen werden einzeln verkauft.'], s: ['chronik', 'wseil', 'liftdb'],
    a: ['Maker, type and colour of the cabins are documented, their shape is simplified. The shape of the pylons is assumed.', 'Hersteller, Typ und Farbe der Kabinen sind belegt, die Form ist vereinfacht. Die Form der Stützen ist angenommen.'] },
  { era: 6, y: 2005, wide: 220, view: by(DOUBLE, 235, -2.4, [.95, .24, .2], 28), tall: by(DOUBLE, 235, -2.4, [.9, .2, .36], 24),
    n: ['Side by side', 'Nebeneinander'], k: ['22 April 2005', '22. April 2005'],
    t: ['After seven months of work a new chair lift from Leitner opens. Now two people ride side by side, in 50 chairs, half of them with a hood against the rain. It moves at a gentle 1.5 m/s, slower than the old one, and takes a good seven minutes. Eight pylons replace the many small ones.',
        'Nach sieben Monaten Bauzeit öffnet ein neuer Sessellift von Leitner. Jetzt fahren zwei Personen nebeneinander, in 50 Sesseln, die Hälfte davon mit Haube gegen Regen. Mit gemütlichen 1,5 m/s ist er langsamer als der alte und braucht gut sieben Minuten. Acht Stützen ersetzen die vielen kleinen.'], s: ['chronik', 'sessel', 'lift05'],
    a: ['Line, pylons, chairs and speed are documented. Heights of the pylons are measured in the surface model of 2024, shapes follow photos by eye.', 'Linie, Stützen, Sessel und Geschwindigkeit sind belegt. Die Höhen der Stützen sind im Oberflächenmodell von 2024 gemessen, die Formen nach Fotos geschätzt.'] },
  { era: 6, y: 2011, wide: 420, view: by(OLD, 520, -4, [.95, .5, .1], 115), tall: by(OLD, 520, -4, [.95, .5, .1], 66),
    n: ['The last day', 'Der letzte Tag'], k: ['more than 36 million rides', 'über 36 Millionen Fahrten'],
    t: ['On 3 October 2011 the old cable car makes its last trip, after almost 41 years. Its maker no longer exists, and spare parts have become very expensive. Dismantling starts the next day. The cabins are sold, most of the pylons and machinery go for scrap, and only the shells of the two stations stay.',
        'Am 3. Oktober 2011 fährt die alte Seilbahn zum letzten Mal, nach knapp 41 Jahren. Ihren Hersteller gibt es nicht mehr, Ersatzteile sind sehr teuer geworden. Am nächsten Tag beginnt der Abbau. Die Kabinen werden verkauft, Stützen und Antrieb großenteils verschrottet, und nur die Hüllen der beiden Stationen bleiben stehen.'], s: ['chronik', 'wseil'],
    a: ['The town below is shown as it is today, with fewer houses.', 'Die Stadt darunter ist die von heute, mit weniger Häusern.'] },
  { era: 6, wide: 200, view: by(NOW, 175, -4, [-.55, -.16, -.62], 44),
    n: ['Glass under your feet', 'Glas unter den Füßen'], k: ['since 21 April 2012', 'seit 21. April 2012'],
    t: ['Half a year later a new cable car by Doppelmayr opens. It cost 4.7 million euros. A single rope now carries and pulls 21 cabins for six people each, at up to 5 m/s. Eleven are dark red like the cabins before them, ten are green and have a glass floor. Five pylons replace three, and the tallest is 50 m high. Since 2013 the ride has been step-free as well.',
        'Ein halbes Jahr später öffnet eine neue Seilbahn von Doppelmayr. Sie kostete 4,7 Millionen Euro. Ein einziges Seil trägt und zieht nun 21 Kabinen für je sechs Personen, mit bis zu 5 m/s. Elf sind dunkelrot wie ihre Vorgänger, zehn grün mit Glasboden. Fünf statt drei Stützen tragen das Seil, die höchste ist 50 m hoch. Seit 2013 ist die Fahrt auch barrierefrei.'], s: ['chronik', 'seilb', 'wseil'],
    a: ['Line, cabins and speed are documented. Shapes and colours follow photos by eye.', 'Linie, Kabinen und Geschwindigkeit sind belegt. Formen und Farben sind nach Fotos geschätzt.'] }
];

// What stands only at one stop: the dashed rope of the idea, and the building site. Built when first shown. Other tours add their own
export const PROPS = {
  idea() {
    const g = new THREE.Group(), a = new THREE.Vector3(ROSS[0], ground(...ROSS) + 8, ROSS[1]), b = new THREE.Vector3(HEXE[0], ground(...HEXE) + 8, HEXE[1]), at = t => { const p = a.clone().lerp(b, t); p.y -= 4 * 16 * t * (1 - t); return p; }, n = 28, m = new THREE.MeshBasicMaterial({ color: new THREE.Color(getComputedStyle(document.documentElement).getPropertyValue('--thale-white').trim()), fog: false, toneMapped: false });
    for (let i = 0; i < n; i++) g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(at(i / n), at((i + .58) / n)), 1, 1.3, 6), m));
    for (const p of [a, b]) { const s = new THREE.Mesh(new THREE.SphereGeometry(4.5, 16, 12), m); s.position.copy(p); g.add(s); } return g;
  }, site
};
const made = {};
export function prop(name, parent) { if (name && !made[name]) parent.add(made[name] = PROPS[name]()); for (const k in made) made[k].visible = k === name; }
