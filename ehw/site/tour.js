// Guided tour: eight stops about the people of the works. Every sentence rests on the sources named at its stop;
// people without a known name stay without one. Nothing here is invented, and gaps are said openly.
import { SRC } from './data.js';
import { notes } from './notes.js';

Object.assign(SRC, {
  women: ['museum-digital: Zwischenstufe bei der Bearbeitung von Stahlhelmen', 'https://st.museum-digital.de/object/42920'],
  women2: ['museum-digital: Stahlhelmproduktion im Stanzwerk', 'https://st.museum-digital.de/object/42772'],
  lunch: ['museum-digital: Essenträger', 'https://st.museum-digital.de/object/35165']
});

// era = index in ERAS, b = building named and labelled, step = production step whose interior is shown,
// view = [x, y, z, direction, distance] for stops outside; without it the camera looks at the building.
export const TOUR = [
  { era: 1, b: 'enamel0', view: [-66, 0, -40, [.55, .42, 1], 150],
    n: ['Glass on iron', 'Glas auf Eisen'], k: ['150 people', '150 Menschen'],
    t: ['In 1835 Johann Carl Bennighaus starts coating sheet-iron pots with glass. The museum calls it the first works of its kind in the German-speaking world. That year 150 people work here. We know the owner’s name, but not theirs: the sources for this tour name owners, engineers and artists, and hardly ever a worker.',
        '1835 beginnt Johann Carl Bennighaus, Töpfe aus Eisenblech mit Glas zu überziehen. Das Museum nennt es das erste Werk dieser Art im deutschsprachigen Raum. 150 Menschen arbeiten in diesem Jahr hier. Den Namen des Besitzers kennen wir, ihre nicht: Die Quellen dieses Rundgangs nennen Besitzer, Ingenieure und Künstler, aber kaum je einen Arbeiter.'], s: ['ag4', 'gies'] },
  { era: 2, b: 'puddle', view: [14, 4, -150, [.75, .5, 1], 170],
    n: ['Relieved after 20 minutes', 'Abgelöst nach 20 Minuten'], k: ['1,000–1,100 °C', '1.000–1.100 °C'],
    t: ['From 1874 Thale makes its own steel, mostly from scrap. Puddlers stand at the open furnace door and stir the melt by hand, in fierce heat and poisonous fumes. As the carbon burns off, the iron gets stiffer and the stirring harder. After 20 minutes a puddler has to be relieved. Most of them, the museum says, died young.',
        'Ab 1874 macht Thale eigenen Stahl, meist aus Schrott. Puddler stehen an der offenen Ofentür und rühren die Schmelze von Hand, in großer Hitze und giftigen Dämpfen. Je mehr Kohlenstoff verbrennt, desto zäher wird das Eisen und desto schwerer das Rühren. Nach 20 Minuten muss ein Puddler abgelöst werden. Die meisten, so das Museum, starben jung.'], s: ['ag14'] },
  { era: 3, b: 'enamel', view: [110, 0, -90, [-.35, .5, 1], 420],
    n: ['A village becomes a works town', 'Aus dem Dorf wird eine Hüttenstadt'], k: ['1,600 to 13,000', '1.600 auf 13.000'],
    t: ['Around 1860 Thale has about 1,600 inhabitants, by the end of the First World War more than 13,000. Many live from pots with the lion mark: about 1910, roughly a tenth of the world’s enamelware comes from here. Families bring lunch to the works in enamel carriers; the museum keeps one from the 1930s or 1940s. On 1 May 1919 thousands march through the town.',
        'Um 1860 hat Thale etwa 1.600 Einwohner, am Ende des Ersten Weltkriegs über 13.000. Viele leben von Töpfen mit dem Löwen: Um 1910 kommt rund ein Zehntel des Emailgeschirrs der Welt von hier. Angehörige bringen das Mittagessen im emaillierten Essenträger ins Werk; einer aus den 1930er oder 1940er Jahren liegt im Museum. Am 1. Mai 1919 ziehen Tausende durch den Ort.'], s: ['ag5', 'gies', 'lunch'] },
  { era: 3, b: 'enamel', view: [118, 5, -138, [-.7, .45, .8], 210],
    n: ['The women behind the helmets', 'Die Frauen hinter den Helmen'], k: ['2,594,367 helmets', '2.594.367 Helme'],
    t: ['From January 1916 Thale mass-produces steel helmets. The first 30,000 go straight to the front at Verdun. Each takes twelve strokes of the press. Glass slides from the works archive show who does the work: almost all of it falls to women and young people. By 1918 they have made about a third of all German helmets. The model shows the site as in 1912.',
        'Ab Januar 1916 fertigt Thale Stahlhelme in Masse. Die ersten 30.000 gehen direkt an die Front vor Verdun. Jeder braucht zwölf Pressenhübe. Glasdias aus dem Werksarchiv zeigen, wer die Arbeit macht: Fast alles müssen Frauen und Jugendliche bewältigen. Bis 1918 entsteht so rund ein Drittel aller deutschen Helme. Das Modell zeigt das Werk im Stand von 1912.'], s: ['women', 'women2', 'ag6'] },
  { era: 4, view: [130, 0, -160, [-.9, .34, .7], 640],
    n: ['Forced to work here', 'Zur Arbeit gezwungen'], k: ['840 people', '840 Menschen'],
    t: ['By 1934 rearmament has brought 900 unemployed steelworkers back, and the works makes about 5,000 helmets a week. During the Second World War many women work here, and 840 prisoners of war and forced labourers have to. That number is all our sources give. They do not say who these people were, where they came from, how they were housed or who died. So the model shows no camp and no figures for them. In April 1945 US troops liberate Thale.',
        'Bis 1934 holt die Aufrüstung 900 arbeitslose Hüttenwerker zurück, das Werk presst rund 5.000 Helme in der Woche. Im Zweiten Weltkrieg arbeiten viele Frauen hier, und 840 Kriegsgefangene und Zwangsarbeiter müssen es. Mehr als diese Zahl geben unsere Quellen nicht her. Sie sagen nicht, wer diese Menschen waren, woher sie kamen, wie sie untergebracht waren und wer starb. Darum zeigt das Modell kein Lager und keine Figuren für sie. Im April 1945 befreien US-Truppen Thale.'], s: ['ag7', 'ag8'] },
  { era: 5, b: 'vessel', step: 'vessel',
    n: ['Inside the tank', 'Im Inneren des Tanks'], k: ['at least 5 coats', 'mindestens 5 Schichten'],
    t: ['A worker with a respirator and a spray gun climbs through the manhole and coats the tank from the inside. It is fired at 800 to 840 °C for six to eight hours and cools for several more. Then the worker climbs in again, at least five times for every tank. In the 1980s the whole works has 6,500 employees and 500 trainees.',
        'Mit Atemschutz und Spritzpistole steigt ein Arbeiter durch das Mannloch und beschichtet den Tank von innen. Dann wird er sechs bis acht Stunden bei 800 bis 840 °C gebrannt und kühlt mehrere Stunden ab. Danach geht es wieder hinein, mindestens fünfmal je Tank. In den 1980ern hat das ganze Werk 6.500 Beschäftigte und 500 Lehrlinge.'], s: ['ag22', 'ag2'] },
  { era: 5, b: 'engine', step: 'engine',
    n: ['The last shift', 'Die letzte Schicht'], k: ['11 September 1990', '11. September 1990'],
    t: ['Engine no. 7 has driven the blooming mill since 1912, in three shifts a day. In May 1990 the state-owned works becomes a joint-stock company. Production falls sharply, because most customers in the Eastern bloc cannot pay in hard currency. On 11 September the mill and its engine are shut down. The engine still works perfectly. Here it keeps turning.',
        'Seit 1912 treibt die Dampfmaschine Nr. 7 das Blockwalzwerk an, in drei Schichten am Tag. Im Mai 1990 wird aus dem volkseigenen Betrieb eine Aktiengesellschaft. Die Produktion bricht ein, denn die meisten Kunden im Ostblock können nicht in harter Währung zahlen. Am 11. September werden Walzwerk und Maschine stillgelegt. Die Maschine ist noch voll funktionsfähig. Hier dreht sie sich weiter.'], s: ['engine', 'thaletec'] },
  { era: 6, b: 'engine', view: [40, 0, -150, [-.45, .5, .9], 520],
    n: ['What remained', 'Was geblieben ist'], k: ['7,000 to about 400', '7.000 auf rund 400'],
    t: ['In the 1980s 6,500 employees and 500 trainees work here. By the mid-1990s about 400 people are left, and not one trainee. Many leave the region, above all the young. In 1993 the works is sold for a symbolic one mark. In 1995, after 160 years, the last enamel pots are made. Two of the five production areas live on, at Thaletec and Schunk. And from April to October engine no. 7 still turns for visitors.',
        'In den 1980ern arbeiten hier 6.500 Beschäftigte und 500 Lehrlinge. Mitte der 1990er sind es noch rund 400 Menschen, und kein einziger Lehrling mehr. Viele verlassen die Region, vor allem die Jungen. 1993 wird das Werk für eine symbolische Mark verkauft. 1995 endet nach 160 Jahren das Emailgeschirr. Zwei der fünf Produktionsbereiche leben weiter, bei Thaletec und Schunk. Und von April bis Oktober dreht sich die Dampfmaschine Nr. 7 noch für Besucher.'], s: ['ag2', 'ag1', 'thaletec', 'engine'] }
];

export const TT = {
  tour: ['Tour', 'Rundgang'], start: ['Take the guided tour', 'Rundgang starten'], stop: ['Stop', 'Station'], of: ['of', 'von'],
  shown: ['shown as in', 'Stand'], end: ['Explore on your own', 'Selbst erkunden'], prev: ['Back', 'Zurück'], next: ['Next', 'Weiter'],
  assumed: ['The place of this building is assumed.', 'Die Lage dieses Gebäudes ist angenommen.']
};

// The panel of one stop. links() and the year come from app.js.
// plain: the note on what is assumed (a) stays in view instead of being folded away
export function stopHTML(TRAIL, i, lang, year, assumed) {
  const s = TRAIL[i], t = k => TT[k][lang];
  return `<p class="meta">${t('stop')} ${i + 1} ${t('of')} ${TRAIL.length} · ${t('shown')} ${year}</p><h2>${s.n[lang]}</h2><p class="big">${s.k[lang]}</p><p>${s.t[lang]}</p>${s.a && s.plain ? `<p class="meta">${s.a[lang]}</p>` : ''}${s.go ? `<p><a href="#${s.go[0]}">${s.go[1][lang]}</a></p>` : ''}${notes(s.plain ? '' : s.a ? s.a[lang] : assumed && t('assumed'), s.s)}<div class="row"><button id="tPrev" ${i ? '' : 'disabled'}>${t('prev')}</button><button id="tNext">${i < TRAIL.length - 1 ? t('next') : t('end')}</button></div>`;
}
