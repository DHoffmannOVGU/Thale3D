// The end of the Second World War in Thale as a tour of its own, address #war-end-1 to #war-end-5. app.js shows it with the panel of the
// guided tour. Every sentence rests on the sources named at its stop; a says what is assumed, unknown or contradictory. As in the 1944
// view, there are no soldiers, no camp and no figures: the sources say too little about the people.
import * as THREE from './vendor/three.js';
import { SRC } from './data.js';
import { sheet } from './terrain.js';
import { W } from './world.js';
import { PROPS } from './lift-tour.js';

Object.assign(SRC, {
  kurier22: ['Thale Kurier 09/2022: 100 years of town rights, pages on 1945 and on the ironworks (PDF)', 'https://stadt.bodetal.de/fileadmin/user_upload/THALEkurier/pdf/ThaleKurier_2022_09_FINAL.pdf'],
  wegbef: ['Wege der Befreiung: Thale, 20 April 1945', 'https://wege-der-befreiung.org/de/zeitpunkte-der-befreiung/thale'],
  g3rep: ['US 12th Army Group: report no. 319, 20 April 1945, page 4 (PDF, Library of Congress)', 'https://tile.loc.gov/storage-services/service/gmd/gmd5m/g5701m/g5701sm/gct00021/cs000320.pdf'],
  wthalede: ['Wikipedia: Thale (German)', 'https://de.wikipedia.org/wiki/Thale'],
  vbharz: ['Volksbund: history board Oderbrück, the war in the Harz in April 1945 (PDF)', 'https://www.volksbund.de/fileadmin/redaktion_BG/Mediathek/LV_Niedersachsen/Oderbrueck_Geschichtstafel.pdf'],
  whalb: ['Wikipedia: air raids on Halberstadt (German)', 'https://de.wikipedia.org/wiki/Luftangriffe_auf_Halberstadt'],
  hletter: ['Harzletter: the end of the war in Blankenburg', 'https://harzletter.de/kriegsende-1945-gedenken-harz-bombardierung/'],
  air45: ['State survey: Allied aerial photos of 1945', 'https://www.lvermgeo.sachsen-anhalt.de/de/gdp-diglss-alliiertenbefliegung-1945.html']
});

// Stops 4 and 5 share one camera, so that the photo and the model can be compared
const ABOVE = { view: [330, 0, -60, [-.12, 1, .3], 1750], tall: [330, 0, -60, [-.12, 1, .3], 1500], wide: 1100 };

// Fields as in lift-tour.js
export const WAR_END = [
  { era: 4, y: 1944, view: [130, 0, -160, [-.9, .34, .7], 640],
    n: ['A town at war', 'Eine Stadt im Krieg'], k: ['more than 500 dead', 'mehr als 500 Tote'],
    t: ['For a long time life in Thale seems to go on, with summer fêtes, concerts and cinema. But more and more men are sent to the front, and more than 500 of them do not come back. The ironworks makes helmets, shell casings and fuel tanks. 840 prisoners of war and forced labourers have to work there. The town’s own chronicle says that nobody in Thale could overlook them and the many prisoner-of-war camps.',
        'Lange scheint das Leben in Thale weiterzugehen, mit Sommerfesten, Konzerten und Kino. Doch immer mehr Männer müssen an die Front, und mehr als 500 kehren nicht zurück. Das Hüttenwerk fertigt Helme, Geschosshülsen und Kraftstofftanks. 840 Kriegsgefangene und Zwangsarbeiter müssen dort arbeiten. Sie und die vielen Kriegsgefangenenlager waren, so die Chronik der Stadt, für niemanden in Thale zu übersehen.'], s: ['kurier22', 'ag7'],
    plain: true, a: ['Our sources do not say where the camps stood, who was held there or who died. So the model shows none.', 'Wo die Lager standen, wer dort festgehalten wurde und wer starb, sagen unsere Quellen nicht. Darum zeigt das Modell keines.'] },
  { era: 4, y: 1945, wide: 1500, view: [500, 40, -600, [-.5, .2, .87], 2900], tall: [500, 40, -600, [-.5, .26, .87], 2900],
    n: ['The front reaches the Harz', 'Die Front erreicht den Harz'], k: ['8 April 1945', '8. April 1945'],
    t: ['The German high command declares the Harz a fortress. On the same day more than 200 American bombers attack Halberstadt, 17 km north of here. Around 2,000 people die, and more than 80 percent of the old town is destroyed. In the following days US troops fight their way into the mountains. What will happen to the towns on the edge of the Harz is open.',
        'Das Oberkommando der Wehrmacht erklärt den Harz zur Festung. Am selben Tag greifen mehr als 200 amerikanische Bomber Halberstadt an, 17 km nördlich von hier. Rund 2.000 Menschen sterben, über 80 Prozent der Altstadt werden zerstört. In den Tagen danach kämpfen sich US-Truppen in das Gebirge vor. Was aus den Städten am Harzrand wird, ist offen.'], s: ['vbharz', 'whalb'],
    a: ['The view looks north from above the Hexentanzplatz. Counts of the dead in Halberstadt range from about 1,850 to 2,100.', 'Der Blick geht vom Hexentanzplatz nach Norden. Die Angaben zu den Toten in Halberstadt reichen von etwa 1.850 bis 2.100.'] },
  { era: 4, y: 1945, wide: 700, view: [330, 0, 0, [.75, .36, .8], 900], tall: [330, 0, 0, [.75, .5, .8], 900],
    n: ['Almost without a fight', 'Fast ohne Kampf'], k: ['19 and 20 April 1945', '19. und 20. April 1945'],
    t: ['The last German units withdraw, and the 18th Infantry Regiment of the US Army takes Thale almost without a fight. The works falls into their hands undestroyed. The museum speaks of liberation. Blankenburg, 7 km away, is less lucky: on the morning of 20 April bombs kill about 70 people there, and the town is handed over that afternoon. In Thale’s cemetery a stone remembers 21 unknown German soldiers.',
        'Die letzten deutschen Truppen ziehen ab, und das 18. Infanterieregiment der US-Armee nimmt Thale fast kampflos ein. Das Hüttenwerk fällt ihnen unzerstört in die Hände. Das Museum spricht von Befreiung. Das 7 km entfernte Blankenburg hat weniger Glück: Dort töten Bomben am Vormittag des 20. April etwa 70 Menschen, am Nachmittag wird die Stadt übergeben. Auf dem Friedhof in Thale erinnert ein Stein an 21 unbekannte deutsche Soldaten.'], s: ['g3rep', 'kurier22', 'wegbef', 'wthalede', 'ag8', 'hletter'],
    a: ['The US Army’s report covers noon on 19 April to noon on the 20th and speaks of light to moderate, scattered resistance along the whole front in the Harz. The town’s chronicle names both days, other sources only the 20th. Who decided not to defend Thale, and how those forced to work here lived through these days, we have not found.', 'Der Bericht der US-Armee umfasst die Zeit vom Mittag des 19. bis zum Mittag des 20. April und nennt für die ganze Front im Harz leichten bis mäßigen, vereinzelten Widerstand. Die Chronik der Stadt nennt beide Tage, andere Quellen nur den 20. Wer entschied, Thale nicht zu verteidigen, und wie die zur Arbeit Gezwungenen diese Tage erlebten, haben wir nicht gefunden.'] },
  { era: 4, y: 1945, prop: 'air1945', ...ABOVE,
    n: ['Thale from above in 1945', 'Thale von oben, 1945'], k: ['no ruins to be seen', 'keine Ruinen zu sehen'],
    t: ['This is the real town, photographed from an Allied aircraft in 1945 and laid over the land of the model. The large halls of the works have their roofs. The streets are lined with houses, and no burnt-out quarter or field of craters can be made out. On the next stop you see the same place in the model.',
        'Das ist die echte Stadt, 1945 aus einem alliierten Flugzeug aufgenommen und über das Gelände des Modells gelegt. Die großen Werkshallen haben ihre Dächer. Häuser säumen die Straßen, und weder ein ausgebranntes Viertel noch ein Feld aus Bombentrichtern ist zu erkennen. An der nächsten Station sehen Sie dieselbe Stelle im Modell.'], s: ['air45'],
    plain: true, a: ['The day of the flight is not recorded, so the photo may be older than 20 April. One dot is about 1.1 m wide: damage to single houses would not show. In the town the photo fits to a few metres, on the slopes less well. Photo: © GeoBasis-DE / LVermGeo ST, dl-de/by-2-0, rectified and cropped.', 'Der Tag des Flugs ist nicht überliefert, das Foto kann also vor dem 20. April entstanden sein. Ein Bildpunkt ist etwa 1,1 m breit: Schäden an einzelnen Häusern wären nicht zu sehen. In der Stadt passt das Foto auf wenige Meter, an den Hängen weniger gut. Foto: © GeoBasis-DE / LVermGeo ST, dl-de/by-2-0, entzerrt und zugeschnitten.'] },
  { era: 4, y: 1945, ...ABOVE,
    n: ['Spared, but not untouched', 'Verschont, aber nicht unberührt'], k: ['about 5,000 refugees', 'rund 5.000 Flüchtlinge'],
    t: ['After the Americans the British run the town for a while, and from July 1945 the Soviets. Thale takes in about 5,000 refugees and expellees. It will be more than twenty years before the last of them can leave their makeshift homes. The works is worn out but complete. It is not dismantled, because the Soviet zone has only two steel and rolling mills in working order. Production soon starts again.',
        'Nach den Amerikanern verwalten eine Zeit lang die Briten die Stadt, ab Juli 1945 die Sowjets. Thale nimmt rund 5.000 Flüchtlinge und Vertriebene auf. Es dauert mehr als zwanzig Jahre, bis die letzten ihre Behelfsquartiere verlassen können. Das Werk ist verschlissen, aber vollständig. Es wird nicht demontiert, denn in der sowjetischen Zone gibt es nur zwei funktionsfähige Stahl- und Walzwerke. Bald wird wieder produziert.'], s: ['kurier22', 'ag8'],
    a: ['The halls are placed from the aerial photo of 1953 and good to about 5 m. The town houses are those of today, thinned out, so they differ from the photo.', 'Die Hallen sind nach dem Luftbild von 1953 auf etwa 5 m genau verortet. Die Wohnhäuser sind die heutigen, ausgedünnt, und weichen deshalb vom Foto ab.'] }
];

// The aerial photo, fitted by ehw/tools/photo-matching/aerial-1945/fit.py. EDGE: its outline in the model, BOX: x and z of the picture's sides
const EDGE = [[-350, -1084], [544, -1093], [1284, -830], [1284, -330], [743, 956], [324, 956], [-350, 653]], BOX = [-350, 1284, -1093, 956];
PROPS.air1945 = () => {
  const m = new THREE.MeshBasicMaterial({ fog: false, toneMapped: false, transparent: true, opacity: 0 }), o = sheet(EDGE, m, 2, 24), p = o.geometry.attributes.position, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) uv.set([(p.getX(i) - BOX[0]) / (BOX[1] - BOX[0]), 1 - (p.getZ(i) - BOX[2]) / (BOX[3] - BOX[2])], i * 2);
  o.geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); o.receiveShadow = false;
  o.renderOrder = 1000; o.onBeforeRender = r => { if (m.map) { r.state.buffers.depth.setMask(true); r.clearDepth(); } }; // drawn last and over the houses and trees of the model
  new THREE.TextureLoader().load('photos/air-1945.jpg', t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; m.map = t; m.opacity = 1; m.needsUpdate = true; W.dirty = true; });
  return o;
};
