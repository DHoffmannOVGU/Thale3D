// Focus point "Legends": six local legends told as short films at their real places. The text follows the film part by part; a drag lets
// the visitor look around while the story goes on. The films are in legends-scenes.js, the figures in legends-cast.js.
// A new legend: an entry in LEGENDS here and in SCENES there. Each needs a published source, and a line on what is real.
import * as THREE from './vendor/three.js';
import { SRC } from './data.js';
import { ground } from './terrain.js';
import { glade } from './trees.js';
import { $, stage, scene, cam, ctl, land, light, W, follow, outside, ren, root, size, still, theme, mood, wide, paving, plots } from './world.js';
import { today } from './thale.js';
import { folding, folded, side, small } from './phone.js';
import { SCENES } from './legends-scenes.js';
import { glow } from './legends-cast.js';

Object.assign(SRC, {
  lauder: ['Toofie Lauder: Legends and Tales of the Harz Mountains, 1881 (Project Gutenberg)', 'https://gutenberg.org/cache/epub/74323/pg74323-images.html'],
  grimmross: ['Ernst Jaedicke: Deutsche Sagen, “Der Roßtrapp und der Kreetpfuhl”, after the Brothers Grimm', 'https://projekt-gutenberg.org/authors/ernst-jaedicke/books/deutsche-sagen/chapter/85'],
  trautkrone: ['Hanns Trautner: Sagen vom Harz, 1934, “Die Krone im Bodekessel”', 'https://projekt-gutenberg.org/authors/hanns-trautner/books/sagen-vom-harz/chapter/18'],
  otmar: ['Otmar (J. K. C. Nachtigal): Volcks-Sagen, 1800, “Die Teufels-Mauer” (Wikisource)', 'https://de.wikisource.org/wiki/Die_Teufels-Mauer'],
  vogt: ['Halka Vogt: Die Sage von der Teufelsmauer (PDF)', 'https://www.bildung-lsa.de/files/83d89c09ed5081c6b9c62de268acfc24/Die_Sage_von_der_Teufelsmauer.pdf'],
  walpepd: ['evangelisch.de, 30 April 2025: Walpurgis night in the Harz', 'https://www.evangelisch.de/inhalte/242317/30-04-2025/touristenspektakel-im-harz-der-walpurgisnacht-regieren-hexen-und-teufel'],
  hexverf: ['Sonntagsblatt/epd: remember the witch trials at Walpurgis too', 'https://sonntagsblatt.de/artikel/epd/historiker-zu-walpurgis-auch-hexenverfolgung-denken'],
  wnadel: ['Harzer Wandernadel: stamping point 67, Weißer Hirsch', 'https://www.harzer-wandernadel.de/en/stamping-points/overview-map/stamp-point-67-weisser-hirsch-viewpoint/'],
  btrese: ['harzspots.com: castle ruin of Treseburg', 'https://harzspots.com/en/erkunden/ausflugsziele/spot/burgruine-treseburg']
});

// n: name, p: place, x: the text of each part, b: what lies behind it, s: sources. When the parts begin stands in SCENES
const LEGENDS = [
  { id: 'rosstrappe', n: ['The leap to the Roßtrappe', 'Der Sprung zur Roßtrappe'], p: ['Hexentanzplatz and Roßtrappe', 'Hexentanzplatz und Roßtrappe'],
    x: [['Brunhilde, a king’s daughter, is to marry the giant Bodo against her will. She takes a white horse and flees. The giant rides after her.', 'Brunhilde, eine Königstochter, soll gegen ihren Willen den Riesen Bodo heiraten. Sie nimmt ein weißes Pferd und flieht. Der Riese jagt ihr nach.'],
      ['At dawn she reaches the Harz. On the Hexentanzplatz the horse stops short. In front of it the rock falls away, and far below roars the river.', 'Im Morgengrauen erreicht sie den Harz. Auf dem Hexentanzplatz scheut das Pferd. Vor ihm bricht der Fels ab, tief unten rauscht der Fluss.'],
      ['Brunhilde spurs it on, and the horse leaps right across the gorge. Her golden crown slips from her head and falls into the deep.', 'Brunhilde gibt ihm die Sporen, und das Pferd springt über die ganze Schlucht. Dabei gleitet ihr die goldene Krone vom Kopf und fällt in die Tiefe.'],
      ['On the other side a hoof strikes the granite so hard that its print stays in the rock: the Roßtrappe, the horse’s footprint.', 'Drüben schlägt ein Huf so hart auf den Granit, dass sein Abdruck im Fels bleibt: die Roßtrappe.'],
      ['Bodo leaps after her, but his horse is too heavy. He plunges into the river, which has been called the Bode ever since. Brunhilde is free.', 'Bodo springt hinterher, doch sein Pferd ist zu schwer. Er stürzt in den Fluss, der seitdem Bode heißt. Brunhilde ist frei.']],
    b: ['The Brothers Grimm tell the story too. There the king’s daughter is called Emma; Brunhilda is her name in a collection of 1881. The hollow in the rock is real. It is thought to be a weathered basin of an old altar. In the model the two rocks are about 470 m apart.', 'Auch die Brüder Grimm erzählen die Geschichte. Dort heißt die Königstochter Emma, Brunhilda heißt sie in einer Sammlung von 1881. Die Mulde im Fels gibt es wirklich. Vermutet wird ein verwittertes Becken eines alten Altars. Im Modell liegen die beiden Felsen rund 470 m auseinander.'], s: ['lauder', 'grimmross', 'wross'] },
  { id: 'krone', n: ['The crown in the Bodekessel', 'Die Krone im Bodekessel'], p: ['Bodekessel, Bode gorge', 'Bodekessel, Bodetal'],
    x: [['Brunhilde’s crown still lies at the bottom of the Bodekessel. On some nights, they say, it gleams up through the water.', 'Brunhildes Krone liegt noch immer auf dem Grund des Bodekessels. In manchen Nächten, heißt es, schimmert sie durch das Wasser.'],
      ['Bodo guards it. The giant has become a black hound, and at midnight his howling can be heard far off.', 'Bodo bewacht sie. Der Riese ist zu einem schwarzen Hund geworden, und um Mitternacht hört man in der Ferne sein Heulen.'],
      ['An earl’s daughter has sworn to marry only the man who brings up the crown. Conrad von Regenstein, her beloved, comes home late from the crusade. He dares to try.', 'Eine Grafentochter hat geschworen, nur den zu heiraten, der die Krone heraufholt. Konrad von Regenstein, den sie liebt, kehrt spät vom Kreuzzug zurück. Er wagt es.'],
      ['He leaps into the whirlpool. All is still. Then a hand rises from the water, and in it shines the crown.', 'Er springt in den Strudel. Alles ist still. Dann taucht eine Hand aus dem Wasser auf, und darin leuchtet die Krone.'],
      ['But the hound seizes him and drags him under. Only the little cross that he wore drifts ashore. The crown is still down there.', 'Doch der Hund packt ihn und reißt ihn hinab. Nur das kleine Kreuz, das er trug, treibt ans Ufer. Die Krone liegt bis heute dort unten.']],
    b: ['This follows the version of 1881. In the Grimms’ version it is a nameless diver, who fails at the third attempt; in one of 1934 the knight is called Alwin. The narrow basin between the granite walls is measured by laser scan. How it came about is told in the subject Bode gorge.', 'Erzählt nach der Fassung von 1881. Bei den Brüdern Grimm ist es ein namenloser Taucher, der beim dritten Versuch scheitert, in einer Fassung von 1934 heißt der Ritter Alwin. Der enge Kessel zwischen den Granitwänden ist per Laserscan vermessen. Wie er entstand, steht beim Thema Bodetal.'], s: ['lauder', 'grimmross', 'trautkrone'], go: ['bodetal-kessel', ['The real Bodekessel', 'Der echte Bodekessel']] },
  { id: 'walpurgis', n: ['Walpurgis night', 'Walpurgisnacht'], p: ['Hexentanzplatz', 'Hexentanzplatz'],
    x: [['High above the Bode the Saxons are said to have welcomed spring in the night before the first of May. The Franks forbade it and posted guards.', 'Hoch über der Bode sollen die Sachsen in der Nacht zum 1. Mai den Frühling gefeiert haben. Die Franken verboten das Fest und stellten Wachen auf.'],
      ['But as night falls, there is a rushing sound in the gorge. Dark figures on broomsticks rise from the deep.', 'Doch als es Nacht wird, rauscht es in der Schlucht. Dunkle Gestalten auf Besen steigen aus der Tiefe auf.'],
      ['The guards take them for witches and run for their lives. They were Saxons in disguise, so the story goes.', 'Die Wachen halten sie für Hexen und rennen um ihr Leben. Es waren verkleidete Sachsen, so erzählt man es sich.'],
      ['Now the rock is theirs. They dance around the fire until morning, and the place has its name: the witches’ dance floor.', 'Nun gehört der Fels ihnen. Sie tanzen bis zum Morgen um das Feuer, und der Ort hat seinen Namen: Hexentanzplatz.'],
      ['People still dance up here. Every year on 30 April, Thale celebrates Walpurgis night on the Hexentanzplatz.', 'Getanzt wird hier oben noch immer. Jedes Jahr am 30. April feiert Thale auf dem Hexentanzplatz Walpurgisnacht.']],
    b: ['This is tradition. We found no proof of the old feast or of the guards. On the Brocken, tourism organised the first Walpurgis party in 1896. There was nothing merry about the real witch trials: the historian Kai Lehmann speaks of 40,000 to 60,000 people executed in the Holy Roman Empire, and the Harz was among the areas with many trials.', 'Das ist Überlieferung. Einen Beleg für das alte Fest oder die Wachen haben wir nicht gefunden. Auf dem Brocken gab es die erste touristische Walpurgisfeier 1896. Die echten Hexenprozesse waren alles andere als fröhlich: Der Historiker Kai Lehmann spricht von 40.000 bis 60.000 Hingerichteten im Heiligen Römischen Reich, und die Harzgegend zählte zu den Gebieten mit starker Verfolgung.'], s: ['whexe', 'walpepd', 'hexverf'] },
  { id: 'teufelsmauer', n: ['The devil’s wall', 'Die Mauer des Teufels'], p: ['Teufelsmauer near Weddersleben', 'Teufelsmauer bei Weddersleben'],
    x: [['The devil wants a piece of the Harz. God agrees: he may keep as much land as he can wall in during one night, until the first cock crows.', 'Der Teufel will ein Stück vom Harz. Gott lässt sich darauf ein: Er darf behalten, was er in einer Nacht ummauert, bis zum ersten Hahnenschrei.'],
      ['On a dark October night he sets to work. He hauls up huge boulders and piles them higher and higher.', 'In einer dunklen Oktobernacht macht er sich ans Werk. Er schleppt riesige Felsbrocken heran und türmt sie höher und höher.'],
      ['Only one gap is left. Then a farmer’s wife comes along on her way to the market in Quedlinburg. In her basket sits a young cock.', 'Nur eine Lücke fehlt noch. Da kommt eine Bäuerin des Weges, sie will zum Markt nach Quedlinburg. In ihrem Korb sitzt ein junger Hahn.'],
      ['She sees the devil, takes fright and stumbles. The cock wakes and crows, long before morning!', 'Sie sieht den Teufel, erschrickt und stolpert. Der Hahn wacht auf und kräht, lange vor dem Morgen!'],
      ['The devil believes that he has lost. In a rage he kicks his wall to pieces. The rocks have been lying there ever since.', 'Der Teufel glaubt, er habe verloren. Voller Wut tritt er seine Mauer in Stücke. Seitdem liegen die Felsen da.']],
    b: ['This follows a modern retelling. The oldest version we found, printed in 1800, has no cock: there the devil and God divide the land, and the wall is the border. In fact the rocks are sandstone about 80 million years old, tilted upright when the Harz rose. The rocks in the model are measured; the devil’s blocks are invented.', 'Erzählt nach einer modernen Fassung. In der ältesten, die wir gefunden haben, gedruckt 1800, kommt kein Hahn vor: Dort teilen sich Teufel und Gott das Land, und die Mauer ist die Grenze. In Wirklichkeit bestehen die Felsen aus rund 80 Millionen Jahre altem Sandstein, steil gestellt, als sich der Harz hob. Die Felsen im Modell sind vermessen, die Blöcke des Teufels sind erfunden.'], s: ['vogt', 'otmar', 'digeo'], go: ['teufelsmauer', ['The real Teufelsmauer', 'Die echte Teufelsmauer']] },
  { id: 'hirsch', n: ['The white stag', 'Der weiße Hirsch'], p: ['Above Treseburg', 'Oberhalb von Treseburg'],
    x: [['Every morning a white stag stands on the height above Treseburg. It has done so for more than a hundred years, and no hunter can get near it.', 'Jeden Morgen steht auf der Höhe über Treseburg ein weißer Hirsch. Seit über hundert Jahren ist das so, und kein Jäger kommt an ihn heran.'],
      ['Only old Weidemann, who gathers herbs, does not frighten it. The stag comes up to him and eats from his hand.', 'Nur vor dem alten Weidemann, der Kräuter sammelt, läuft er nicht davon. Der Hirsch kommt zu ihm und frisst ihm aus der Hand.'],
      ['Ravens reveal the secret: the stag is an earl’s son. He once killed a white stag, and the queen of the forest put a curse on him.', 'Raben verraten das Geheimnis: Der Hirsch ist ein Grafensohn. Einst hat er einen weißen Hirsch getötet, und die Waldfrau hat ihn dafür verwünscht.'],
      ['Only blood that comes from neither man nor beast can free him. Weidemann thinks of St John’s wort, whose buds give a red juice. The stag eats, and a young man stands there.', 'Erlösen kann ihn nur Blut, das weder von Mensch noch Tier stammt. Weidemann denkt an das Johanniskraut mit seinem roten Saft. Der Hirsch frisst, und vor ihm steht ein junger Mann.'],
      ['Centuries have passed. He thanks the old man. But every seven years, on this one day, he has to stand here again as a white stag.', 'Jahrhunderte sind vergangen. Er dankt dem Alten. Doch alle sieben Jahre, an diesem einen Tag, muss er wieder als weißer Hirsch hier stehen.']],
    b: ['Told after the collection of 1881, which places the stag on the Hagedornberg near Treseburg. The film is set at today’s viewpoint Weißer Hirsch, 414 m high. That it is the same place is our assumption.', 'Erzählt nach der Sammlung von 1881, dort steht der Hirsch auf dem Hagedornberg bei Treseburg. Der Film spielt am heutigen Aussichtspunkt Weißer Hirsch auf 414 m Höhe. Dass es derselbe Ort ist, nehmen wir an.'], s: ['lauder', 'wnadel'], go: ['treseburg', ['Treseburg today', 'Treseburg heute']] },
  { id: 'fischer', n: ['The fisherman of Treseburg', 'Der Fischer von Treseburg'], p: ['Treseburg on the Bode', 'Treseburg an der Bode'],
    x: [['On St John’s Day a poor fisherman carries a little grey man across the Bode. In return he is granted three wishes.', 'Am Johannistag trägt ein armer Fischer ein Graumännchen durch die Bode. Zum Dank hat er drei Wünsche frei.'],
      ['He believes that he descends from the knights of the Treseburg. So he wishes for the castle as it was five hundred years ago, and there it stands.', 'Er glaubt, von den Rittern der Treseburg abzustammen. Also wünscht er sich die Burg, wie sie vor fünfhundert Jahren war, und da steht sie.'],
      ['Then he wants to be his own ancestor. He comes to himself as a wounded knight, in the middle of a siege. The enemy breaks in, and he is to hang.', 'Dann will er sein eigener Vorfahr sein. Er kommt als verwundeter Ritter zu sich, mitten in einer Belagerung. Die Feinde dringen ein, und er soll hängen.'],
      ['One wish is left: he wants to go home!', 'Ein Wunsch bleibt ihm noch: Er will nach Hause!'],
      ['He wakes by the river. The castle is a ruin again, but his nets are full. He never asked for more. His son later dug up there and found only a broken chest and a few coins.', 'Am Fluss wacht er auf. Die Burg ist wieder eine Ruine, aber seine Netze sind voll. Mehr hat er nie wieder verlangt. Sein Sohn grub später dort oben und fand nur eine zerbrochene Truhe und ein paar Münzen.']],
    b: ['Told after the collection of 1881. The castle was real: it is first mentioned in 1080 and was destroyed around 1525, and the remains of its round keep still stand. Its look in the film is invented, and its exact place on the ridge is estimated.', 'Erzählt nach der Sammlung von 1881. Die Burg gab es wirklich: 1080 wird sie zuerst genannt, um 1525 wurde sie zerstört, und Reste des runden Bergfrieds stehen noch. Ihr Aussehen im Film ist erfunden, ihre genaue Lage auf dem Bergrücken geschätzt.'], s: ['lauder', 'btrese'], go: ['treseburg', ['Treseburg today', 'Treseburg heute']] }
];
const T = {
  h: ['Legends', 'Sagen'], big: ['Six stories, told where they are set', 'Sechs Geschichten, erzählt an ihren Orten'], p: ['Choose a legend. The film runs by itself, and you can look around while it plays.', 'Wählen Sie eine Sage. Der Film läuft von selbst, und Sie können sich dabei umsehen.'],
  play: ['Play', 'Abspielen'], pause: ['Pause', 'Anhalten'], again: ['Play again', 'Noch einmal'], next: ['Next', 'Nächste'], all: ['All', 'Alle'], cam: ['Back to the film camera', 'Zurück zur Filmkamera'], part: ['Part', 'Teil'], step: ['Next part', 'Nächster Teil'],
  behind: ['What lies behind it', 'Was dahintersteckt'], wait: ['The stage is being set …', 'Die Bühne wird aufgebaut …'], fail: ['This legend could not be loaded. Check the connection and try again.', 'Diese Sage ließ sich nicht laden. Bitte Verbindung prüfen und noch einmal versuchen.'],
  note: ['The legends are retold in our own words after the sources given. The landscape is measured; figures, buildings and events in the films are invented by eye, like pictures in a book. For the films some trees are left out.', 'Die Sagen sind mit eigenen Worten nach den genannten Quellen erzählt. Die Landschaft ist vermessen; Figuren, Bauten und Ereignisse in den Filmen sind frei erfunden, wie Bilder in einem Buch. Für die Filme fehlen einige Bäume.']
};
const L = k => T[k][W.lang], esc = s => s.replace(/&/g, '&amp;'), links = s => '<p class="src">' + s.map(k => `<a href="${SRC[k][1]}" target="_blank" rel="noopener">${esc(SRC[k][0])}</a>`).join('') + '</p>', clamp = v => Math.max(0, Math.min(1, v));

const set = new THREE.Group(), lamp = new THREE.PointLight(0xffa050, 0, 60, 1.6), heaven = new THREE.Group(), moon = new THREE.Group(), v = new THREE.Vector3(), PLAY = {}; // PLAY: the scenes that are built
let box = null, pins = null, tags = [], cur = null, film = null, t = 0, on = false, free = false, open = false, part = -1, state = '', lit = '', turn = 0, shade = 0;
const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'legends.css'; const styled = new Promise(r => { css.onload = css.onerror = r; }); document.head.append(css); await styled;

/* ---------- night sky ---------- */
{ let s = 5; const rn = () => (s = s * 16807 % 2147483647) / 2147483647, P = [], C = []; for (let i = 0; i < 1100; i++) { const y = .04 + .96 * rn(), a = rn() * 6.2832, r = Math.sqrt(1 - y * y); P.push(Math.cos(a) * r * 6000, y * 6000, Math.sin(a) * r * 6000); const c = .35 + .65 * rn() ** 3; C.push(c, c, c * (.9 + .2 * rn())); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  const m = new THREE.PointsMaterial({ size: 2.2, sizeAttenuation: false, vertexColors: true, transparent: true, depthWrite: false, fog: false }), o = new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = -8; const disc = new THREE.Mesh(new THREE.CircleGeometry(150, 40), new THREE.MeshBasicMaterial({ color: 0xfff4d8, fog: false, transparent: true, depthWrite: false, toneMapped: false })); moon.add(disc); const h = glow(0x9fb6ff, 1300, .5); h.renderOrder = -8; disc.renderOrder = -7; moon.add(h); heaven.add(o, moon); heaven.userData = { stars: m, moon: [disc.material, h.material] }; }
set.add(lamp, heaven); set.visible = false; scene.add(set);
const now = { low: new THREE.Color(), high: new THREE.Color(), sun: [new THREE.Color(), 1], hemi: [new THREE.Color(), 1], haze: 0 };
function sky([a, b, k]) {
  const key = a.haze + '/' + b.haze + '/' + k.toFixed(3) + a.sun[1] + b.sun[1]; if (key === lit) return; lit = key; now.low.lerpColors(a.low, b.low, k); now.high.lerpColors(a.high, b.high, k); for (const n of ['sun', 'hemi']) { now[n][0].lerpColors(a[n][0], b[n][0], k); now[n][1] = a[n][1] + (b[n][1] - a[n][1]) * k; } now.haze = a.haze + (b.haze - a.haze) * k; mood(now);
  const s = a.stars + (b.stars - a.stars) * k; heaven.visible = s > .01; heaven.userData.stars.opacity = s; heaven.userData.moon.forEach((m, i) => { m.opacity = clamp(s * 1.3) * (i ? .5 : 1); });
}

/* ---------- panel ---------- */
const beats = () => SCENES[cur.id].beats, which = () => { const b = beats(); let i = b.length - 1; while (i && b[i] > t + .01) i--; return i; }, over = () => t >= SCENES[cur.id].D;
function draw() {
  const l = W.lang; part = -1; state = '';
  box.innerHTML = cur ? `<h2>${cur.n[l]}</h2><p class="where">${cur.p[l]}</p><p class="say" aria-live="polite"></p><div class="parts" role="group" aria-label="${L('part')}">${cur.x.map((_, i) => `<button data-part="${i}" aria-label="${L('part')} ${i + 1}"><i></i></button>`).join('')}</div><div class="row"><button data-act="play"></button><button class="alt" data-act="cam" hidden>${L('cam')}</button><button class="alt" data-legend="${LEGENDS[(LEGENDS.indexOf(cur) + 1) % LEGENDS.length].id}">${L('next')} ›</button><button class="alt" data-legend="">${L('all')}</button></div><div class="behind"><h3>${L('behind')}</h3><p>${cur.b[l]}</p>${cur.go ? `<p><a href="#${cur.go[0]}">${cur.go[1][l]}</a></p>` : ''}${links(cur.s)}</div>`
    : `<h2>${L('h')}</h2><p class="big">${L('big')}</p><p class="lead2">${L('p')}</p><div class="tales">${LEGENDS.map(o => `<button data-legend="${o.id}"><b>${o.n[l]}</b><small>${o.p[l]}</small></button>`).join('')}</div><p class="meta">${L('note')}</p>`;
  box.scrollTop = 0; pins.innerHTML = cur ? '' : LEGENDS.map(o => `<button class="tag" data-legend="${o.id}">${o.n[l]}</button>`).join(''); tags = [...pins.children].map((el, i) => ({ el, o: LEGENDS[i], w: el.offsetWidth, h: el.offsetHeight })); tell(); size();
}
// The text of the part that is running, the bar below it and the first button
function tell() {
  if (!cur) return; const i = which(), b = beats(), D = SCENES[cur.id].D; if (i !== part) { part = i; const p = box.querySelector('.say'); p.textContent = cur.x[i][W.lang]; if (!still) p.animate?.([{ opacity: 0 }, { opacity: 1 }], 450); box.querySelectorAll('.parts button').forEach((e, k) => { if (k === i) e.setAttribute('aria-current', 'true'); else e.removeAttribute('aria-current'); }); }
  box.querySelectorAll('.parts i').forEach((e, k) => { e.style.transform = `scaleX(${still ? +(k <= i) : clamp((t - b[k]) / ((b[k + 1] ?? D) - b[k])).toFixed(3)})`; });
  const s = still ? i === b.length - 1 ? 'again' : 'step' : over() ? 'again' : on ? 'pause' : 'play'; if (s !== state) { state = s; box.querySelector('[data-act=play]').textContent = L(s); } box.querySelector('[data-act=cam]').hidden = !free;
}
function make() {
  box = document.createElement('section'); box.id = 'legends'; box.tabIndex = -1; pins = document.createElement('div'); pins.id = 'legendPins'; stage.append(pins, box); folding(['legends'], size);
  const tap = e => { const b = e.target.closest('[data-legend],[data-part],[data-act]'); if (!b) return; if (b.dataset.legend !== undefined) return choose(b.dataset.legend); if (!film) return; if (b.dataset.part) jump(+b.dataset.part); else if (b.dataset.act === 'cam') { free = false; paint(); } else if (still) jump((part + 1) % beats().length); else if (over()) { free = false; jump(0); } else { on = !on; tell(); W.dirty = true; } };
  box.addEventListener('click', tap); pins.addEventListener('click', e => { tap(e); if (folded()) box.querySelector('.folder')?.click(); });
  ctl.addEventListener('start', () => { if (open && film && !free) { free = true; tell(); } }); // whoever drags looks around freely; the story goes on
}
const jump = i => { const b = beats(); t = still ? b[i] + ((b[i + 1] ?? SCENES[cur.id].D) - b[i]) * .62 : b[i]; if (!still) on = true; paint(); };
function choose(id) { const h = id ? 'legends-' + id : 'legends'; try { history.pushState(null, '', '#' + h); } catch {} view.show(h, 2000); box.focus({ preventScroll: true }); }

/* ---------- film ---------- */
function paint(dt = 0) {
  if (!film) return; if (SCENES[cur.id].square) paving.g.visible = plots.g.visible = false; film.act(t, lamp); sky(film.mood(t)); tell(); heaven.position.copy(cam.position);
  if (!free) { const [p, q] = film.film(t), k = cam.aspect < 1.15 ? Math.min(1.75, Math.pow(1.15 / cam.aspect, .75)) : 1; p.sub(q).multiplyScalar(k).add(q); p.y = Math.max(p.y, ground(p.x, p.z) + .7); cam.position.copy(p); ctl.target.copy(q); cam.lookAt(q); }
  else { const d = cam.position.distanceTo(ctl.target); follow(Math.max(.05, Math.min(2, d * .05))); cam.position.y = Math.max(cam.position.y, ground(cam.position.x, cam.position.z) + .7); }
  const d = cam.position.distanceTo(ctl.target), n = Math.max(.05, Math.min(3, d * .04)); if (Math.abs(cam.near / n - 1) > .15) { cam.near = n; cam.updateProjectionMatrix(); }
  if (!(shade++ % (small() ? 4 : 2)) || !dt) { const [c, r] = film.focus(t), s = SCENES[cur.id].sun; light(c.x, c.z, r, s[0], s[1], c.y); } W.dirty = true;
}
function clear() { on = free = false; film = null; lit = ''; lamp.intensity = 0; set.children.forEach(o => { if (o.userData.scene) o.visible = false; }); $('wait').hidden = true; ctl.minDistance = 8; }
const ready = async s => { for (let i = 0; s.square && !wide.squares.includes(s.square) && i < 160; i++) await new Promise(r => setTimeout(r, 100)); };
async function start() {
  const me = ++turn, o = cur, s = SCENES[o.id], y = s.year; $('wait').hidden = false; $('wait').textContent = L('wait'); await new Promise(r => setTimeout(r, 40)); if (me !== turn) return;
  today(false); land.year(y, true, false); wide.bare(!!s.square); glade(s.glade); if (s.moon) moon.position.set(...s.moon).normalize().multiplyScalar(5600); moon.visible = !!s.moon; moon.lookAt(0, 0, 0);
  if (s.square) { const [x, z] = s.at; cam.position.set(x + 60, ground(x, z) + 60, z + 60); ctl.target.set(x, ground(x, z), z); cam.lookAt(ctl.target); W.dirty = true; }
  try { await ready(s); PLAY[o.id] ||= (async () => { const g = new THREE.Group(); g.userData.scene = true; g.visible = false; set.add(g); return { g, ...await s.make(g) }; })(); const p = await PLAY[o.id]; if (me !== turn) return; p.g.visible = true; film = p; }
  catch (e) { console.error(e); delete PLAY[o.id]; if (me === turn) { $('wait').hidden = true; $('note').textContent = L('fail'); $('note').hidden = false; } return; }
  $('wait').hidden = true; t = 0; ctl.minDistance = 1; W.fly = null; if (still) jump(0); else { on = true; paint(); }
}

const view = {
  get live() { return on && !!film; },
  show(h, ms) {
    if (!box) make(); turn++; clear(); open = true; cur = LEGENDS.find(o => 'legends-' + o.id === h) || null; root.classList.add('legends'); outside(); set.visible = true; heaven.visible = false; t = 0; draw(); if (cur) { start(); return; }
    theme(); glade([]); wide.bare(false); paving.g.visible = plots.g.visible = true; today(true); land.year(2026, true, false); light(-1000, 900, 2600); const c = new THREE.Vector3(side() ? -500 : -900, 60, 900), p = c.clone().add(v.set(side() ? .25 : 1, .75, side() ? 1 : .28).normalize().multiplyScalar(side() ? 12000 : 11000)); if (still || !ms) { cam.position.copy(p); ctl.target.copy(c); } else W.fly = { a: cam.position.clone(), b: p, c: ctl.target.clone(), d: c, s: performance.now(), ms }; W.dirty = true;
  },
  hide() { open = false; turn++; clear(); set.visible = false; root.classList.remove('legends'); cur = null; glade([]); wide.bare(false); paving.g.visible = plots.g.visible = true; today(false); land.year(2026, true, true); theme(); },
  text: () => draw(), theme() { if (film) { lit = ''; sky(film.mood(t)); } },
  frame(_, dt) { if (!film) return cur ? undefined : follow(0); if (on && !document.hidden) { t = Math.min(SCENES[cur.id].D, t + dt); if (over()) on = false; } paint(dt); },
  size(a, b) { const p = box.getBoundingClientRect(), s = stage.getBoundingClientRect(); if (side()) cam.setViewOffset(a, b, folded() ? 0 : -(p.right - s.left) / 2, 0, a, b); else cam.setViewOffset(a, b, 0, (s.bottom - p.top) / 2, a, b); },
  place() { // names on the overview: nearest first, moved up where two would overlap
    if (cur) return; const w = ren.domElement.clientWidth, h = ren.domElement.clientHeight, s = stage.getBoundingClientRect(), rect = id => { const q = $(id).getBoundingClientRect(); return [q.left - s.left, q.top - s.top, q.right - s.left, q.bottom - s.top]; }, used = [rect('legends'), rect('tools')];
    for (const g of tags) { const [x, z] = SCENES[g.o.id].at; v.set(x, ground(x, z) + 10, z); g.d = v.distanceTo(cam.position); v.project(cam); g.x = (v.x + 1) / 2 * w; g.y = (1 - v.y) / 2 * h; g.ok = v.z < 1; }
    for (const g of [...tags].sort((a, b) => a.d - b.d)) { let r, up, dx, ok = false; for (let i = 0; i < 60 && !ok; i++) { up = 8 + Math.floor(i / 3) * 10; dx = [0, -.4, .4][i % 3] * g.w; r = [g.x + dx - g.w / 2 - 3, g.y - g.h - up, g.x + dx + g.w / 2 + 3, g.y - up]; ok = g.ok && r[0] > 0 && r[2] < w && r[1] > 0 && g.y < h && !used.some(u => r[0] < u[2] && r[2] > u[0] && r[1] < u[3] + 5 && r[3] > u[1] - 5); }
      g.el.style.visibility = ok ? '' : 'hidden'; g.el.style.zIndex = 99999 - Math.round(g.d); if (ok) { used.push(r); g.el.style.setProperty('--stem', up + 'px'); g.el.style.setProperty('--sx', `calc(50% - ${Math.round(dx)}px)`); g.el.style.transform = `translate(${Math.round(g.x + dx - g.w / 2)}px,${Math.round(g.y - g.h - up)}px)`; } }
  },
  about: () => `<h2>${L('h')}</h2><p>${L('note')}</p>${LEGENDS.map(o => `<p><b>${o.n[W.lang]}:</b> ${o.b[W.lang]}</p>`).join('')}<ul>${[...new Set(['osm', 'lvgeo', ...LEGENDS.flatMap(o => o.s)])].map(k => `<li><a href="${SRC[k][1]}" target="_blank" rel="noopener">${esc(SRC[k][0])}</a></li>`).join('')}</ul>`,
  seek(at) { on = false; free = false; t = at; paint(); }, get film() { return film; } // for pictures of single moments
};
export default view;
