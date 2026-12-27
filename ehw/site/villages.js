// The villages of the town as places on the map, in the same form as the entries of focus.js. village: true lists them as their own group.
import { SRC } from './data.js';

Object.assign(SRC, {
  lod2: ['LVermGeo Sachsen-Anhalt: 3D buildings LoD2 (© GeoBasis-DE / LVermGeo ST, dl-de/by-2-0)', 'https://www.lvermgeo.sachsen-anhalt.de/'],
  wthale: ['Wikipedia: Thale', 'https://en.wikipedia.org/wiki/Thale'],
  wtrese: ['Wikipedia: Treseburg', 'https://en.wikipedia.org/wiki/Treseburg'],
  walten: ['Wikipedia: Altenbrak', 'https://en.wikipedia.org/wiki/Altenbrak'],
  wwende: ['Wikipedia: Wendefurth Dam', 'https://en.wikipedia.org/wiki/Wendefurth_Dam'],
  vatten: ['Vattenfall: Daten und Fakten des Pumpspeicherwerks Wendefurth (PDF)', 'https://group.vattenfall.com/de/siteassets/2.-dokumentablage---newsroom/3.-pressemeldungen/vattenfall-daten-und-fakten-des-pumpspeicherwerks-wendefurth.pdf'],
  wfried: ['Wikipedia: Friedrichsbrunn', 'https://en.wikipedia.org/wiki/Friedrichsbrunn'],
  wallro: ['Wikipedia: Allrode', 'https://en.wikipedia.org/wiki/Allrode'],
  wsteck: ['Wikipedia: Stecklenburg', 'https://en.wikipedia.org/wiki/Stecklenburg'],
  wlauen: ['Wikipedia: Lauenburg Castle', 'https://en.wikipedia.org/wiki/Lauenburg_Castle'],
  wneins: ['Neinstedt (copy of the German Wikipedia article)', 'https://de-academic.com/dic.nsf/dewiki/1008028'],
  wwedde: ['Wikipedia: Weddersleben', 'https://en.wikipedia.org/wiki/Weddersleben'],
  kwarn: ['Komoot: Windmühle Warnstedt', 'https://www.komoot.com/highlight/855246'],
  wweste: ['Wikipedia: Westerhausen', 'https://en.wikipedia.org/wiki/Westerhausen']
});

const REAL = ['Heights are measured by laser scan. The houses have their surveyed outlines, heights and roof shapes; colours are assumed. Trees stand where woods are mapped, not one by one.', 'Die Höhen sind per Laserscan gemessen. Die Häuser haben ihre vermessenen Umrisse, Höhen und Dachformen, die Farben sind angenommen. Bäume stehen dort, wo Wald kartiert ist, nicht einzeln vermessen.'];
const place = (id, at, view, n, sub, k, t, s, real = REAL) => ({ id, village: true, at, up: 30, view, n: [n, n], sub, k, t, s: [...s, 'lod2'], real });
export const VILLAGES = [
  place('treseburg', [-5017, 866], [[-.35, .62, .7], 620], 'Treseburg', ['Where the Luppbode joins', 'An der Mündung der Luppbode'], ['92 people (2006)', '92 Einwohner (2006)'],
    ['Treseburg lies where the Luppbode meets the Bode, at the upper end of the gorge. It grew out of iron and copper mining between the 15th and 19th centuries. Until 1784 rafts of logs were put together here and sent down to the works at Thale. The path through the gorge to Thale is about 10 km long.',
     'Treseburg liegt am oberen Ende der Schlucht, wo die Luppbode in die Bode mündet. Der Ort entstand aus dem Eisen- und Kupferbergbau des 15. bis 19. Jahrhunderts. Bis 1784 wurden hier Flöße gebunden und zur Hütte nach Thale geschickt. Der Weg durch die Schlucht bis Thale ist rund 10 km lang.'], ['wtrese']),
  place('altenbrak', [-6755, -1618], [[.35, .62, .7], 800], 'Altenbrak', ['Village along the Bode', 'Dorf entlang der Bode'], ['first named in 1448', '1448 erstmals genannt'],
    ['Altenbrak stretches for about 1.6 km along the Bode. It was first mentioned in 1448 as a smelting site, and its last ironworks closed in 1867. Theodor Fontane came in 1884 and used the inn in his novel “Cécile”. The forest stage has seats for 1,300 people.',
     'Altenbrak zieht sich rund 1,6 km an der Bode entlang. 1448 wird es erstmals als Hüttenort genannt, die letzte Eisenhütte schloss 1867. Theodor Fontane war 1884 hier und nahm das Gasthaus in seinen Roman „Cécile“ auf. Die Waldbühne hat 1.300 Plätze.'], ['walten']),
  place('wendefurth', [-6660, -3300], [[.8, .52, .3], 780], 'Wendefurth', ['Dam and pumped storage', 'Talsperre und Pumpspeicher'], ['dam 43.5 m high', 'Staumauer 43,5 m hoch'],
    ['The dam at Wendefurth was built from 1957 and opened in 1966. It is 43.5 m high and 230 m long, holds back floods and forms the lower basin of a pumped-storage power station with 80 MW. That station has run since 1967. Its upper basin lies on average 126 m higher.',
     'Die Talsperre Wendefurth wurde ab 1957 gebaut und 1966 eröffnet. Die Mauer ist 43,5 m hoch und 230 m lang. Sie hält Hochwasser zurück und bildet das untere Becken eines Pumpspeicherwerks mit 80 MW, das seit 1967 läuft. Sein oberes Becken liegt im Mittel 126 m höher.'], ['wwende', 'vatten', 'osm'],
    ['Heights are measured and the houses follow the survey. The dam follows its mapped outline; its shape in detail is assumed, and the power station’s pipes are not modelled yet.', 'Die Höhen sind gemessen, die Häuser folgen der Vermessung. Die Staumauer folgt ihrem kartierten Umriss, ihre genaue Form ist angenommen. Die Rohre des Kraftwerks sind noch nicht modelliert.']),
  place('friedrichsbrunn', [-2096, 5568], [[-.3, .55, .8], 1100], 'Friedrichsbrunn', ['Mountain village, 533 m', 'Bergdorf, 533 m'], ['533 m', '533 m'],
    ['A well on the road from Quedlinburg to Nordhausen was a resting place here from the 11th century. Between 1773 and 1775 Frederick the Great settled 50 families, and the place took his name. Summer guests came from 1884. Until 1990 up to 20,000 people a year spent a holiday or a cure here.',
     'Ein Brunnen an der Straße von Quedlinburg nach Nordhausen diente hier seit dem 11. Jahrhundert als Rastplatz. Zwischen 1773 und 1775 siedelte Friedrich der Große 50 Familien an, nach ihm heißt der Ort. Ab 1884 kamen Sommergäste. Bis 1990 machten jährlich bis zu 20.000 Menschen hier Urlaub oder Kur.'], ['wfried']),
  place('allrode', [-7362, 4452], [[.5, .55, .7], 1000], 'Allrode', ['Village on the high plain', 'Dorf auf der Hochfläche'], ['448 m', '448 m'],
    ['Allrode lies at 448 m among fields and woods on the high plain of the Harz. It has belonged to Thale since 1 January 2011, the last of the villages to join.', 'Allrode liegt auf 448 m zwischen Feldern und Wäldern auf der Harzhochfläche. Seit dem 1. Januar 2011 gehört es zu Thale, als letztes der Dörfer.'], ['wallro', 'wthale']),
  place('stecklenberg', [2903, 3154], [[.45, .55, .75], 800], 'Stecklenberg', ['Below two castle ruins', 'Unter zwei Burgruinen'], ['castle first named in 1164', 'Burg 1164 erstmals genannt'],
    ['Two ruined castles stand in the woods above Stecklenberg. The Lauenburg was first mentioned in 1164 and taken by Emperor Barbarossa in 1180. The Stecklenburg just below it was lived in until the early 18th century. A footpath leads up to both from behind the church.',
     'Oberhalb von Stecklenberg stehen zwei Burgruinen im Wald. Die Lauenburg wird 1164 erstmals genannt, 1180 nahm Kaiser Barbarossa sie ein. Die Stecklenburg etwas darunter war bis Anfang des 18. Jahrhunderts bewohnt. Hinter der Kirche führt ein Fußweg zu beiden hinauf.'], ['wsteck', 'wlauen'],
    [REAL[0] + ' The castles are not modelled yet.', REAL[1] + ' Die Burgen sind noch nicht modelliert.']),
  place('neinstedt', [3642, 1535], [[.3, .55, .8], 1000], 'Neinstedt', ['On the Bode below Thale', 'An der Bode unterhalb von Thale'], ['first named in 1236', '1236 erstmals genannt'],
    ['Neinstedt was first mentioned in 1236. Around 1500 the Bode drove two oil mills and two grain mills here. The Neinstedter Anstalten, a foundation that cares for people with disabilities, go back to 1850.',
     'Neinstedt wird 1236 erstmals genannt. Um 1500 trieb die Bode hier zwei Öl- und zwei Getreidemühlen an. Die Neinstedter Anstalten, eine Stiftung für Menschen mit Behinderungen, gehen auf das Jahr 1850 zurück.'], ['wneins']),
  place('weddersleben', [4318, -4], [[.2, .5, .85], 1000], 'Weddersleben', ['Beside the Teufelsmauer', 'Neben der Teufelsmauer'], ['1,072 people (2006)', '1.072 Einwohner (2006)'],
    ['Weddersleben lies right beside the Teufelsmauer, and the Bode flows past the edge of the village. It has belonged to Thale since 1 January 2009.', 'Weddersleben liegt direkt neben der Teufelsmauer, am Ortsrand fließt die Bode vorbei. Seit dem 1. Januar 2009 gehört es zu Thale.'], ['wwedde']),
  place('warnstedt', [3340, -1629], [[.35, .5, .8], 850], 'Warnstedt', ['Village with a windmill', 'Dorf mit Windmühle'], ['mill of 1855', 'Mühle von 1855'],
    ['Warnstedt was the first of the villages to join Thale, on 21 December 2003. Its stone tower windmill was built in 1855 by the miller Friedrich Brandt and stopped grinding in 1941.', 'Warnstedt kam als erstes der Dörfer zu Thale, am 21. Dezember 2003. Seine steinerne Turmwindmühle baute 1855 der Müller Friedrich Brandt, gemahlen wurde bis 1941.'], ['wthale', 'kwarn'],
    [REAL[0] + ' The windmill has no sails yet.', REAL[1] + ' Die Windmühle hat noch keine Flügel.']),
  place('westerhausen', [4937, -4779], [[.3, .5, .8], 1200], 'Westerhausen', ['Village of sandstone hills', 'Dorf der Sandsteinberge'], ['2,092 people (2009)', '2.092 Einwohner (2009)'],
    ['Westerhausen is the northernmost village of the town and joined on 1 September 2010. Around it rise sandstone hills such as the Königstein, 189 m high and protected since 1932. People also call it the “big camel”.', 'Westerhausen ist das nördlichste Dorf der Stadt und kam am 1. September 2010 dazu. Ringsum stehen Sandsteinfelsen wie der Königstein, 189 m hoch und seit 1932 geschützt. Er heißt auch Großes Kamel.'], ['wweste'])
];
