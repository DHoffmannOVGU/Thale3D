// Focus point "Solar and wind": what the roofs could yield, how need and supply fit together through the year, and how the
// panels on the roofs grew. The data in energy/ is written by energy/tools/page.py; methods and limits are in energy/README.md.
import * as THREE from './vendor/three.js';
import { SRC } from './data.js';
import { items } from './notes.js';
import { bytes, ground, std } from './terrain.js';
import { $, stage, scene, cam, ctl, land, light, W, goto, follow, outside, ren, root, size } from './world.js';
import { today } from './thale.js';
import { FOCUS } from './focus.js';
import { folding, folded, side, small } from './phone.js';
import SQUARES from './energy/squares.js';
import N from './energy/numbers.js';
import * as sim from './energy-sim.js';
import * as find from './energy-find.js';
import * as left from './energy-left.js';
import * as open from './energy-land.js';
import * as wind from './energy-wind.js';
import * as water from './energy-water.js';
import * as lift from './energy-lift.js';
import * as battery from './energy-battery.js';
import * as verdict from './energy-verdict.js';

Object.assign(SRC, {
  iksk: ['Town of Thale: climate concept 2025, short version (PDF)', 'https://stadt.bodetal.de/fileadmin/user_upload/Redakteur-Klimaschutz/Dokumente/iKSK_Thale_2025_-_Kurzversion.pdf'],
  kwp: ['Stadt Thale: heat plan 2025 (PDF)', 'https://stadt.bodetal.de/fileadmin/user_upload/Redakteur-Klimaschutz/Dokumente/251211_Abschlussbericht_KWP_Thale.pdf'],
  mastr: ['Bundesnetzagentur: Marktstammdatenregister, 9 February 2025, via open-MaStR (dl-de/by-2-0)', 'https://zenodo.org/records/14843222'],
  elod2: ['Buildings and aerial images: © GeoBasis-DE / LVermGeo ST, changed (dl-de/by-2-0)', 'https://www.lvermgeo.sachsen-anhalt.de/'],
  dwd: ['Deutscher Wetterdienst: hourly sun, wind and temperature, changed (CC BY 4.0)', 'https://opendata.dwd.de/'],
  quwind: ['Deutscher Wetterdienst: wind maps QuWind100 and 1981 to 2000, evaluated (CC BY 4.0)', 'https://opendata.dwd.de/climate_environment/CDC/grids_germany/multi_annual/wind_parameters/'],
  gwa: ['Global Wind Atlas 4 (Technical University of Denmark), evaluated (CC BY 4.0)', 'https://globalwindatlas.info/'],
  cop90: ['Heights for the wind map: Copernicus DEM GLO-90, © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018, provided under COPERNICUS by the European Union and ESA; all rights reserved', 'https://spacedata.copernicus.eu/collections/copernicus-digital-elevation-model'],
  qlb: ['Quedlinburg: draft development plan no. 74, March 2026, for the type of turbine (PDF)', 'https://quedlinburg.de/PDF/Entwurf_der_Begr%C3%BCndung.PDF?ObjSvrID=3771&ObjID=3543&ObjLa=1&Ext=PDF'],
  windbg: ['Wind area targets of the federal states (WindBG)', 'https://www.gesetze-im-internet.de/windbg/anlage.html'],
  blades: ['Trade report on blades of 85.85 m on their way to Bad Berleburg, by the maker of the vehicles, April 2026', 'https://www.windindustrie-in-deutschland.de/news/schwertransport-im-sauerland-85-meter-rotorblaetter-auf-anspruchsvoller-strecke-nach-bad-berleburg'],
  bast: ['Bundesanstalt für Straßen- und Verkehrswesen: condition of road bridges, March 2026, evaluated (CC BY 4.0)', 'https://www.bast.de/DE/Publikationen/Statistik/Bruecken/Zustandsnoten.html'],
  eosm: ['Roads and houses on the way to Allrode: © OpenStreetMap contributors, via Overture Maps (ODbL)', 'https://www.openstreetmap.org/copyright'],
  baugb: ['Distance of wind turbines to homes (section 249 BauGB)', 'https://www.gesetze-im-internet.de/bbaug/__249.html'],
  kites: ['Red kites in Saxony-Anhalt, count of 2021/22 (state agency, report 1/2023)', 'https://lau.sachsen-anhalt.de/publikationen/berichte-und-fachinformationen/berichte-des-lau'],
  guide: ['State guideline on wind turbines and protected species (2018)', 'https://izg.sachsen-anhalt.de/fileadmin/Bibliothek/Politik_und_Verwaltung/MWU/Energie/Erneuerbare_Energien/Windenergie/181126_Leitlinie_Artenschutz_Windenergieanlagen_barrierefrei.pdf'],
  rpg: ['Sachlicher Teilplan Erneuerbare Energien - Windenergienutzung, 2. Entwurf vom 26.02.2026, © Regionale Planungsgemeinschaft Harz / 2026', 'https://www.rpgharz.de/seite/844435/laufende-aufstellungsverfahren.html'],
  radar: ['Weather radars and wind turbines (Fachagentur Wind und Solar)', 'https://www.fachagentur-wind-solar.de/wind/radar-und-funkanlagen/wetterradare'],
  military: ['Air defence radars and wind turbines (Fachagentur Wind und Solar)', 'https://www.fachagentur-wind-solar.de/wind/radar-und-funkanlagen/militaerische-luftraumueberwachung'],
  bnat: ['Wind turbines in landscape protection areas (section 26 BNatSchG)', 'https://www.gesetze-im-internet.de/bnatschg_2009/__26.html'],
  feedin: ['50Hertz, Amprion, TenneT, TransnetBW: yearly accounts under the Renewable Energy Sources Act, 2024 and 2025', 'https://www.netztransparenz.de/en/Renewable-energies-and-levies/EEG/EEG-billing/EEG-annual-statements/EEG-movement-data'],
  windyear: ['anemos: Windreport 2025, how windy the year was (PDF)', 'https://www.anemos.de/files/windatlanten/anemos_Windreport_2025.pdf'],
  showplant: ['Harzlife: the show power plant in Thale', 'https://www.harzlife.de/harzrand/schauwasserkraftwerk-thale.html'],
  rappb: ['dpa: second turbine at the Rappbode dam, June 2026', 'https://www.news.de/wirtschaft/859705684/rappbodetalsperre-liefert-mehr-klimafreundlichen-strom-news-aus-sachsen-anhalt-harz-wendefurth-zu-energie-und-erneuerbare-energie-dpa-st/1/'],
  wwkw: ['Wikipedia: Talsperre Wendefurth', 'https://de.wikipedia.org/wiki/Talsperre_Wendefurth'],
  hammer: ['Hüttenmuseum Thale, audio guide: the beginnings', 'https://www.museum.de/audioguide/62/3/EN'],
  smard: ['Bundesnetzagentur, SMARD.de: hours of pumped storage and day-ahead prices, 2016 to 2026, evaluated (CC BY 4.0)', 'https://www.smard.de/en/datennutzung'],
  psw: ['WasserWirtschaft 12/2025: pumped-storage plants in Germany (PDF)', 'https://www.fwt.fichtner.de/userfiles/fileadmin-fwt/Publikationen/WaWi_12_2025_PSW_Heimerl_Kohler_Akpinar.pdf'],
  algo: ['Vattenfall 2026: how pumped-storage plants run today', 'https://group.vattenfall.com/press-and-media/newsroom/2026/how-algorithms-are-boosting-pumped-storage-hydropower/'],
  riedl: ['Verbund: permit for the Riedl energy store, 16 September 2025', 'https://www.verbund.com/en/group/news-press/press-releases/2025/9/16/riedl-energy-store'],
  eeg40: ['Payment for electricity from water power (section 40 EEG)', 'https://www.gesetze-im-internet.de/eeg_2014/__40.html'],
  floeck: ['Ingenieurbüro Floecksmühle 2015: what small water power plants cost', 'https://doczz.net/doc/5929303'],
  lau: ['Landesamt für Umweltschutz Sachsen-Anhalt: protected areas, used for the calculation only', 'https://lau.sachsen-anhalt.de/'],
  ecover: ['Land cover: © ESA WorldCover 2021, contains modified Copernicus Sentinel data (CC BY 4.0)', 'https://esa-worldcover.org/'],
  bdappv: ['BDAPPV: labelled images of solar roofs, used to train the search (CC BY 4.0)', 'https://zenodo.org/records/7358126'],
  packs: ['Announced cost of large batteries in Germany (overview)', 'https://batteriespeicher-report.de/markt/grossspeicher-kosten'],
  sqr: ['Soil for farming: data source SQR1000 V1.0, (C) BGR, Hannover, 2013', 'https://services.bgr.de/arcgis/rest/services/boden/sqr1000/MapServer'],
  rep: ['Regional plan for the Harz, 2009, with its map as of 17 May 2011, evaluated (Regionale Planungsgemeinschaft Harz)', 'https://www.rpgharz.de/regionaler-entwicklungsplan-harz'],
  lep: ['State plan of Saxony-Anhalt 2026: rules for solar parks, section 6.2.2', 'https://mid.sachsen-anhalt.de/ministerium-fuer-infrastruktur-und-digitales/2026/10/01/neuer-landesentwicklungsplan-sachsenanhalt-2026-tritt-in-kraft-687854'],
  parks: ['Fraunhofer ISE: cost of electricity from solar parks and batteries, 2024 (PDF)', 'https://www.ise.fraunhofer.de/content/dam/ise/de/documents/publications/studies/DE2024_ISE_Studie_Stromgestehungskosten_Erneuerbare_Energien.pdf'],
  tender: ['Tender for solar parks of December 2026: 4.48 cents per kWh', 'https://www.solarserver.de/2026/12/22/solar-ausschreibung-der-bundesnetzagentur-zuschlagswert-sinkt-auf-448-cent-pro-kilowattstunde'],
  dump: ['Landkreis Harz: planned landfill in the gravel pit Warnstedt-Timmenrode', 'https://stadt.bodetal.de/fileadmin/user_upload/Dokumente/Bauamt/Bauamt_Bekanntmachungen/Bekanntmachung_Auslegung.pdf'],
  cop: ['Heights around the sites: Copernicus DEM GLO-30, © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018, provided under COPERNICUS by the European Union and ESA; all rights reserved', 'https://registry.opendata.aws/copernicus-dem/'],
  eeg27: ['New Renewable Energy Act from 2027: solar parks feed in 70% at most', 'https://www.cleanthinking.de/bundestag-beschliesst-eeg-netzpaket'],
  huy: ['Wind farm and cooperative planned near Halberstadt (ZfK, March 2026)', 'https://www.zfk.de/unternehmen/halberstadt-gruendet-genossenschaft-fuer-einen-windpark'],
  huyno: ['Volksstimme, April 2026: petition against the wind farm near Halberstadt', 'https://www.volksstimme.de/lokal/halberstadt/buergerbegehren-windkraft-stadtratwind-raeder-entscheidung-4229369'],
  pumps: ['Fraunhofer ISE 2025: 77 heat pumps in older houses, measured (PDF)', 'https://www.ise.fraunhofer.de/content/dam/ise/de/documents/presseinformationen/2025/3025_ISE_PI_Waermepumpen-heizen-auch-im-Altbau-klimafreundlich.pdf'],
  energy: ['How this was calculated, with all limits (GitHub)', 'https://github.com/DHoffmannOVGU/thale3d/tree/main/energy']
});

const T = {
  h: ['Sun, wind and water', 'Sonne, Wind und Wasser'], tabs: [['Roofs', 'Wind', 'Water', 'Battery', 'Mix', 'Simulation', 'So far', 'Verdict'], ['Dächer', 'Wind', 'Wasser', 'Speicher', 'Mix', 'Simulation', 'Bisher', 'Fazit']],
  roofBig: ['about 92 GWh a year', 'rund 92 GWh im Jahr'],
  roofP: ['could come from the well-suited roofs of Thale. The town uses about 78 GWh of electricity, without the Wendefurth pumped-storage plant. But most solar power comes in summer.', 'könnten von den gut geeigneten Dächern Thales kommen. Die Stadt verbraucht rund 78 GWh Strom, ohne das Pumpspeicherwerk Wendefurth. Der meiste Solarstrom fällt aber im Sommer an.'],
  roofNote: ['Estimated from roof shape, direction, slope and shade. 17% is taken off for chimneys, windows and dormers, from a sample of 300 spots in the aerial images.', 'Geschätzt aus Form, Richtung, Neigung und Schatten der Dächer. Für Schornsteine, Fenster und Gauben sind 17 % abgezogen, nach einer Stichprobe von 300 Stellen in den Luftbildern.'],
  roofs: ['Roofs: solar yield', 'Dächer: Solarertrag'], much: ['high', 'hoch'], little: ['low', 'gering'],
  key: ['Yield a year for each kWp of panels', 'Ertrag im Jahr je kWp Modulleistung'], keys: [['950 kWh and more', '850 to 950 kWh', '750 to 850 kWh', 'less, or no room'], ['950 kWh und mehr', '850 bis 950 kWh', '750 bis 850 kWh', 'weniger oder kein Platz']],
  tap: ['Or tap a roof to see what it could yield.', 'Oder tippen Sie auf ein Dach, um seinen möglichen Ertrag zu sehen.'],
  one: ['Building without an address of its own', 'Gebäude ohne eigene Adresse'], gross: ['Panels that are already there are not taken off. Sheds and barns are separate: tap them.', 'Schon vorhandene Module sind nicht abgezogen. Nebengebäude zählen einzeln: Tippen Sie darauf.'], none: ['No well-suited roof area found.', 'Keine gut geeignete Dachfläche gefunden.'], est: ['Rough estimate, no advice for a purchase. Statics, monument protection and the state of the roof are not checked.', 'Grobe Schätzung, keine Kaufberatung. Statik, Denkmalschutz und Zustand des Dachs sind nicht geprüft.'],
  room: ['Room for', 'Platz für'], year: ['Yield a year', 'Ertrag im Jahr'], homes: ['As much as', 'So viel wie'], people: ['households of three use (3,500 kWh each, assumed)', 'Haushalte mit drei Personen verbrauchen (je 3.500 kWh, angenommen)'],
  now: ['of the electricity is covered at the moment it is needed', 'des Stroms sind in dem Moment gedeckt, in dem er gebraucht wird'], paper: ['Over the whole year, supply is %s of the need.', 'Übers ganze Jahr entspricht das Angebot %s des Bedarfs.'],
  sets: { roof: ['Roofs', 'Dächer'], park: ['Open land', 'Freifläche'], wind: ['Wind', 'Wind'], battery: ['Batteries', 'Speicher'] },
  opts: { roof: [['as in 2025', '¼ of them', '½', '¾', 'all suited'], ['wie 2025', '¼ davon', '½', '¾', 'alle geeigneten']], park: [['as in 2025', 'town’s plan'], ['wie 2025', 'Potenzial der Stadt']], wind: [['none', '3 turbines', '6 turbines'], ['keiner', '3 Anlagen', '6 Anlagen']], battery: [['none', '100 MWh', '500 MWh'], ['keine', '100 MWh', '500 MWh']] },
  chart: ['Electricity by month in GWh', 'Strom je Monat in GWh'], names: { roof: ['Solar on roofs', 'Solar auf Dächern'], park: ['Solar on open land', 'Solar auf Freiflächen'], wind: ['Wind', 'Wind'] }, need: ['Need', 'Bedarf'], month: ['Month', 'Monat'], table: ['Show as a table', 'Als Tabelle zeigen'],
  windNote: ['Unlikely: the draft regional plan has no wind area in Thale. See the tab Wind.', 'Unwahrscheinlich: Der Entwurf des Regionalplans sieht in Thale kein Windgebiet vor. Mehr im Reiter Wind.'],
  mixNote: ['Calculated for every hour of 2010 to 2021. The course of the need over the day is assumed. Heat pumps and electric cars would raise the need, mostly in winter. Six turbines of 4 MW are the town’s assumption, not a decision.', 'Berechnet für jede Stunde von 2010 bis 2021. Der Tagesverlauf des Bedarfs ist angenommen. Wärmepumpen und E-Autos würden den Bedarf erhöhen, vor allem im Winter. Sechs Anlagen mit 4 MW sind eine Annahme der Stadt, kein Beschluss.'],
  oldBig: ['%a → %b buildings', '%a → %b Gebäude'], oldP: ['had solar panels in Thale and its villages in 2014 and in spring 2026. We found them in the aerial images of five years.', 'hatten in Thale und den Ortsteilen 2014 und im Frühjahr 2026 Solarmodule. Gefunden haben wir sie in den Luftbildern aus fünf Jahren.'],
  oldChart: ['Panel area on roofs in m²', 'Modulfläche auf Dächern in m²'],
  leftBig: ['about 88% is still free', 'rund 88 % sind noch frei'], leftP: ['of the well-suited roof area: room for about 88 MWp, or 76 GWh a year. Look up an address in “Roofs” to see the figure for its street or district.', 'der gut geeigneten Dachfläche: Platz für rund 88 MWp oder 76 GWh im Jahr. Unter „Dächer“ zeigt die Adresssuche die Zahl für Straße oder Ortsteil.'],
  oldNote: ['A trained detector marked the panels and every find was checked by eye. In two random samples about one roof in six was missed, mostly those with a handful of modules. Solar heating looks the same from above and is included. The images cover 94% of the buildings: Treseburg and parts of Altenbrak and Stecklenberg are missing. Single houses are not shown, to protect the residents.', 'Ein trainiertes Programm hat die Module markiert, jeder Fund wurde mit dem Auge geprüft. In zwei Stichproben fehlte etwa jedes sechste Dach, meist mit nur wenigen Modulen. Solarthermie sieht von oben gleich aus und ist enthalten. Die Bilder decken 94 % der Gebäude ab: Treseburg und Teile von Altenbrak und Stecklenberg fehlen. Einzelne Häuser zeigen wir zum Schutz der Bewohner nicht.'],
  aboutH: ['About sun, wind and water', 'Über Sonne, Wind und Wasser'], wait: ['Loading roofs …', 'Dächer werden geladen …'], fail: ['Some roofs could not be loaded.', 'Einige Dächer ließen sich nicht laden.']
};
const L = k => T[k][W.lang], num = (v, d = 0) => v.toLocaleString(W.lang ? 'de' : 'en', { maximumFractionDigits: d }), pct = v => num(v) + (W.lang ? ' %' : '%');
const RAMP = sim.SCALE, MIX = { roof: '#d97b00', park: '#a83c7c', wind: '#1583c4' }; // roofs: green for much, red for little or nothing; three hues that stay apart for colour-blind eyes
const rank = y => y >= 950 ? 0 : y >= 850 ? 1 : y >= 750 ? 2 : 3;

// ---- roofs, in squares of 3.2 km that load near the camera
const SQ = 3200, REACH = 1400, KEEP = small() ? 5 : 9, WALL = 0xe9e4d8, CENTRE = ['0_-1', '0_0', '1_-1', '1_0'];
const group = new THREE.Group(); group.visible = false; scene.add(group);
const paint = std(0xffffff, { vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), glow = new THREE.LineBasicMaterial({ color: 0x163104, depthTest: false });
const live = new Map(); let ring = null, picked = null, failed = false, clock = 0;

function houses(a, x0, z0) {
  const P = [], C = [], list = [], owner = [], solar = [], panes = [], c = new THREE.Color(), tri = (p, q, r) => { P.push(...p, ...q, ...r); for (let k = 0; k < 3; k++) C.push(c.r, c.g, c.b); owner.push(list.length); };
  for (let i = 0; i < a.length;) {
    const x = x0 + a[i] / 10, z = z0 + a[i + 1] / 10, count = a[i + 2], y = ground(x, z), edges = new Map(), F = []; i += 3; let kwp = 0, kwh = 0;
    for (let f = 0; f < count; f++) {
      const m = a[i], k = a[i + 1] / 10, per = a[i + 2], p = []; i += 3; if (rank(per) < 3) { kwp += k; kwh += k * per; }
      for (let j = 0; j < m; j++, i += 3) p.push([x + a[i] / 10, y + a[i + 2] / 10, z + a[i + 1] / 10, a[i] + ',' + a[i + 1] + ',' + a[i + 2]]);
      p.per = per; p.side = p.map((u, j) => { const v = p[(j + 1) % m][3], w = u[3] < v ? u[3] + ';' + v : v + ';' + u[3]; edges.set(w, (edges.get(w) || 0) + 1); return w; }); F.push(p);
    }
    for (const p of F) {
      c.set(RAMP[rank(p.per)]); const flat = p.map(v => new THREE.Vector2(v[0] - x, v[2] - z)), turn = THREE.ShapeUtils.area(flat) > 0;
      for (const t of THREE.ShapeUtils.triangulateShape(flat, [])) { const [u, v, w] = t.map(k => p[k].slice(0, 3)); if ((v[2] - u[2]) * (w[0] - u[0]) - (v[0] - u[0]) * (w[2] - u[2]) > 0) tri(u, v, w); else tri(u, w, v); if (rank(p.per) < 3) solar.push([list.length + x0 * 7 + z0 * 13, P.slice(-9)]); }
      c.setHex(WALL); p.forEach((u, k) => { if (edges.get(p.side[k]) > 1) return; let v = p[(k + 1) % p.length]; if (turn) [u, v] = [v, u]; const long = Math.hypot(v[0] - u[0], v[2] - u[2]); for (let q = 2; q < long - 1 && Math.min(u[1], v[1]) > y + 2.4; q += 4.5) { const f = q / long, X = u[0] + (v[0] - u[0]) * f, Z = u[2] + (v[2] - u[2]) * f, nx = (v[2] - u[2]) / long, nz = -(v[0] - u[0]) / long; panes.push([X - nx * .3, y + 1.7, Z - nz * .3]); } const A = [u[0], y - 4, u[2]], B = [v[0], y - 4, v[2]]; tri(A, B, v.slice(0, 3)); tri(A, v.slice(0, 3), u.slice(0, 3)); }); // walls under the outer edges
    }
    list.push({ kwp, kwh, rims: F.filter(p => rank(p.per) < 3).length ? F.filter(p => rank(p.per) < 3) : F });
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals();
  const o = new THREE.Mesh(g, paint); o.castShadow = o.receiveShadow = true; o.list = list; o.owner = owner; o.solar = solar; o.panes = panes; return o;
}
async function load(k) {
  const t = { used: clock }; live.set(k, t);
  try {
    const [i, j] = k.split('_').map(Number), a = new Int16Array(await bytes((await import(`./energy/${k}.js`)).default)); if (live.get(k) !== t) return;
    t.mesh = houses(a, i * SQ, j * SQ); t.mesh.list.forEach((b, place) => { b.square = k; b.place = place; }); group.add(t.mesh); sim.dress(t.mesh); swap(); ren.shadowMap.needsUpdate = W.dirty = true; note(); arrived();
  } catch (e) { console.error(e); failed = t.failed = true; note(); }
}
// For the start page, which shows the roofs of the centre at its stop there
export const roofs = { g: group, load() { for (const k of CENTRE) if (!live.has(k)) load(k); }, ready: () => ready() };
const ready = () => CENTRE.every(k => live.get(k)?.mesh), swap = () => { if (W.view !== view) return; const w = tab === WATER; for (const o of group.children) if (o.isMesh) o.visible = !w; today(w || !ready()); }; // the simple houses of the town stand in until the measured ones are there, and in the tab Water
function near() { // loads the squares around the point looked at and drops the ones not used for longest
  clock++; const { x, z } = ctl.target, far = cam.position.distanceTo(ctl.target) > 9000;
  for (const k of SQUARES) {
    const [i, j] = k.split('_').map(Number), d = Math.hypot(Math.max(i * SQ - x, 0, x - (i + 1) * SQ), Math.max(j * SQ - z, 0, z - (j + 1) * SQ)), t = live.get(k);
    if (d < REACH && !far || CENTRE.includes(k)) { if (t) t.used = clock; else load(k); }
  }
  if (live.size > KEEP) { const [k, t] = [...live].filter(([k, t]) => t.used < clock && !CENTRE.includes(k)).sort((a, b) => a[1].used - b[1].used)[0] || []; if (k) { if (t.mesh) sim.undress(t.mesh); t.mesh?.geometry.dispose(); t.mesh?.removeFromParent(); live.delete(k); } }
}
const ray = new THREE.Raycaster();
function tap(cx, cy) {
  if (tab === WIND) return wind.tap(cx, cy, ren.domElement, draw); if (tab === WATER) return;
  const s = ren.domElement.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((cx - s.left) / s.width * 2 - 1, 1 - (cy - s.top) / s.height * 2), cam);
  const hit = ray.intersectObjects(group.children.filter(o => o.isMesh), false)[0]; choose(hit ? hit.object.list[hit.object.owner[hit.faceIndex]] : null);
}
let sought = null; // the address someone looks for, until its square is there
function seek(h) {
  sought = h; if (!live.has(h.square) || live.get(h.square).failed) load(h.square); if (picked) choose(null); goto(h.x, ground(h.x, h.z) + 4, h.z, [-.35, .95, .6], small() ? 120 : 140); arrived();
}
function arrived() { const h = sought, t = h && live.get(h.square); if (h && t) t.used = clock + 9; if (t?.mesh) { sought = null; choose(t.mesh.list[h.place]); } }
function choose(b) {
  if (b && !find.loaded()) Promise.all([find.load(), left.load()]).then(() => { if (picked === b) draw(); }, () => {}); else if (b) left.load().then(() => { if (picked === b) draw(); }, () => {}); picked = b; ring?.geometry.dispose(); ring?.removeFromParent(); ring = null;
  if (b) { const v = []; for (const p of b.rims) p.forEach((u, k) => { const w = p[(k + 1) % p.length]; v.push(u[0], u[1] + .3, u[2], w[0], w[1] + .3, w[2]); }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); ring = new THREE.LineSegments(g, glow); ring.renderOrder = 9; group.add(ring); if (tab) { tab = 0; } if (folded()) box.querySelector('.folder').click(); }
  draw(); W.dirty = true; if (b) box.querySelector('.house')?.scrollIntoView({ block: 'nearest' });
}

// ---- panel
let box, tab = 7; const now = { roof: 0, park: 0, wind: 0, battery: 0 }, TABS = ['energy-roofs', 'energy-wind', 'energy-water', 'energy-battery', 'energy-mix', 'energy-live', 'energy-panels', 'energy'], ORDER = [7, 0, 1, 2, 3, 4, 5, 6], // the verdict comes first
  WIND = 1, WATER = 2, BATTERY = 3, LIVE = 5;
const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'energy.css'; const styled = new Promise(r => { css.onload = css.onerror = r; }); document.head.append(css); await styled;
function make() {
  box = document.createElement('section'); box.id = 'energy'; box.tabIndex = -1; stage.append(box);
  box.addEventListener('click', e => {
    const d = e.target.closest('button')?.dataset; if (!d) return;
    if (d.sim) sim.press(d.sim, draw); else if (d.wstep || d.wfly) wind.press(d, draw, box); else if (d.water || d.wpart || d.wset || d.wmore) water.press(d, draw, box); else if (d.bat || d.bpart || d.site || d.sstep) battery.press(d, draw, box); else if (d.lift) lift.fly(+d.lift);
    else if (d.tab) { const was = tab; tab = +d.tab; if (tab === WIND && was !== WIND) { if (picked) choose(null); wind.fly(small() ? 0 : -1); } else if (tab === WATER && was !== WATER) { if (picked) choose(null); water.fly(); } else if (tab === BATTERY && was !== BATTERY && battery.sites()) battery.fly(); else if (was !== tab && (was === WIND || was === WATER || was === BATTERY && battery.moved())) centre(); swap(); try { history.replaceState(null, '', '#' + TABS[tab]); } catch {} draw(); box.querySelector('.eb').scrollTop = 0; box.querySelector(`[data-tab="${tab}"]`).focus(); }
    else if (d.set) { now[d.set] = +d.i; draw(); box.querySelector(`[data-set="${d.set}"][data-i="${d.i}"]`).focus(); }
  });
  const tip = e => { const m = e.target.closest?.('[data-tip]'), t = box.querySelector('.tip'); if (!t) return; t.hidden = !m; if (m) { t.innerHTML = m.dataset.tip; const b = m.getBoundingClientRect(), p = t.parentElement.getBoundingClientRect(); t.style.left = Math.max(0, Math.min(p.width - t.offsetWidth, b.left + b.width / 2 - p.left - t.offsetWidth / 2)) + 'px'; } };
  box.addEventListener('pointerover', tip); box.addEventListener('focusin', tip); box.addEventListener('pointerleave', tip);
  let down = null; const el = ren.domElement; // a tap, not a drag
  el.addEventListener('pointerdown', e => { down = W.view === view && e.isPrimary ? [e.clientX, e.clientY] : null; });
  el.addEventListener('pointerup', e => { if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 7) tap(e.clientX, e.clientY); down = null; });
}
const figure = (big, text) => `<p class="big">${big}</p><p>${text}</p>`;
function roofTab() {
  const b = picked, house = b ? `<div class="house"><h3>${b && find.nameOf(b.square, b.place) || L('one')}</h3>${b.kwp ? `<dl><dt>${L('room')}</dt><dd>${num(b.kwp * N.keep, b.kwp < 12 ? 1 : 0)} kWp</dd><dt>${L('year')}</dt><dd>${num(Math.round(b.kwh * N.keep / 100) * 100)} kWh</dd><dt>${L('homes')}</dt><dd>${num(b.kwh * N.keep / 3500, b.kwh < 35000 ? 1 : 0)} ${L('people')}</dd></dl><p class="meta">${L('gross')} ${L('est')}</p>` : `<p>${L('none')}</p>`}${left.html(find.streetOf(b.square, b.place))}</div>` : `<p class="hint">${L('tap')}</p>`;
  return find.field(b && find.nameOf(b.square, b.place)) + (b ? house + figure(L('roofBig'), L('roofP')) : figure(L('roofBig'), L('roofP')) + house) + `<h3>${L('key')}</h3><ul class="keys">${L('keys').map((k, i) => `<li><i style="background:${RAMP[i]}"></i>${k}</li>`).join('')}</ul><p class="meta">${L('roofNote')}</p><p class="meta load" role="status"></p>${lift.html()}`;
}
const setting = () => { const c = N.choice, i = ((now.roof * c.park.length + now.park) * c.wind.length + now.wind) * c.battery.length + now.battery, gwh = { roof: c.roof[now.roof], park: c.park[now.park], wind: c.wind[now.wind] }; return { share: N.share[i], gwh, sum: gwh.roof + gwh.park + gwh.wind }; };
const set = k => `<div class="set" role="group" aria-label="${T.sets[k][W.lang]}"><b>${T.sets[k][W.lang]}</b><span>${T.opts[k][W.lang].map((o, i) => `<button data-set="${k}" data-i="${i}" aria-pressed="${now[k] === i}">${o}</button>`).join('')}</span></div>${k === 'wind' && now.wind ? `<p class="hint">${L('windNote')}</p>` : ''}`;
function mixTab() {
  const s = setting(), keys = Object.keys(MIX), months = N.needMonth.map((need, m) => ({ need, v: keys.map(k => s.gwh[k] * N.month[k][m]) })), top = Math.max(...months.map(m => Math.max(m.need, m.v.reduce((a, b) => a + b)))), step = [2, 5, 10, 20].find(q => top / q <= 4.2) || 20, max = Math.ceil(top / step) * step;
  const Y = v => 146 - v / max * 130, w = 24.4, X = m => 27 + m * w, name = m => new Date(2001, m, 1).toLocaleString(W.lang ? 'de' : 'en', { month: 'short' });
  let g = ''; for (let v = 0; v <= max; v += step) g += `<path class="grid" d="M24 ${Y(v)}H320"/><text x="19" y="${Y(v) + 4}" text-anchor="end">${v}</text>`;
  months.forEach((o, m) => { let y = 146; const parts = o.v.map((v, i) => { const h = v / max * 130; if (h < .6) return ''; y -= h; return `<rect x="${X(m) + 3}" y="${y + (i ? .5 : 0)}" width="${w - 7}" height="${Math.max(.4, h - 1)}" rx="1.5" fill="${MIX[keys[i]]}"/>`; }).join('');
    const tip = `<b>${name(m)}</b><br>${L('need')} ${num(o.need, 1)}<br>${keys.map((k, i) => `${T.names[k][W.lang]} ${num(o.v[i], 1)}`).join('<br>')}`; g += `${parts}<path class="need" d="M${X(m)} ${Y(o.need)}h${w}"/><text x="${X(m) + w / 2 - .5}" y="160" text-anchor="middle">${name(m)[0]}</text><rect class="hit" x="${X(m)}" y="10" width="${w}" height="152" data-tip="${tip.replace(/"/g, '&quot;')}"/>`; });
  return `<p class="big" role="status">${pct(s.share)}</p><p>${L('now')}. ${L('paper').replace('%s', pct(s.sum / N.need * 100))}</p>${Object.keys(now).map(set).join('')}<h3>${L('chart')}</h3>
    <div class="legend">${keys.map(k => `<span><i style="background:${MIX[k]}"></i>${T.names[k][W.lang]}</span>`).join('')}<span><i class="line"></i>${L('need')}</span></div>
    <div class="plot"><div class="tip" hidden></div><svg viewBox="0 0 322 164" role="img" aria-label="${L('chart')}">${g}</svg></div>
    <details><summary>${L('table')}</summary><table><tr><th>${L('month')}</th><th>${L('need')}</th>${keys.map(k => `<th>${T.names[k][W.lang]}</th>`).join('')}</tr>${months.map((o, m) => `<tr><td>${name(m)}</td><td>${num(o.need, 1)}</td>${o.v.map(v => `<td>${num(v, 1)}</td>`).join('')}</tr>`).join('')}</table></details><p class="meta">${L('mixNote')}</p>${open.html()}`;
}
function oldTab() {
  const ends = [N.panels[0], N.panels.at(-1)].map(p => num(p[1])), X = y => 30 + (y - 2014) / 12 * 262, Y = v => 132 - v / top * 108, top = Math.max(...N.panels.map(p => p[2])); let g = '';
  g += '<path class="grid" d="M12 132H310"/>';
  for (const [y, n, a] of N.panels) g += `<rect x="${X(y) - 11}" y="${Y(a)}" width="22" height="${132 - Y(a)}" rx="3" fill="${MIX.roof}"/><text class="v" x="${X(y)}" y="${Y(a) - 5}" text-anchor="middle">${num(Math.round(a / 100) * 100)}</text><text x="${X(y)}" y="147" text-anchor="middle">${y}</text><text x="${X(y)}" y="161" text-anchor="middle">${num(n)}</text>`;
  return figure(L('oldBig').replace('%a', ends[0]).replace('%b', ends[1]), L('oldP')) + `<h3>${L('oldChart')}</h3><div class="plot"><svg viewBox="0 0 322 166" role="img" aria-label="${L('oldChart')}: ${N.panels.map(p => `${p[0]}: ${num(p[2])}`).join(', ')}">${g}</svg></div><p class="meta">${W.lang ? 'Untere Zeile: Zahl der Gebäude mit Modulen.' : 'Lower line: number of buildings with panels.'}</p><p class="meta">${L('oldNote')}</p>` + figure(L('leftBig'), L('leftP'));
}
// One line for the tabs that show the coloured roofs without explaining them. Roofs and Simulation have a key of their own, and the sites for the solar park show land instead
const roofKey = () => `<p class="rk">${L('roofs')} <span>${L('much')}${RAMP.map(c => `<i style="background:${c}"></i>`).join('')}${L('little')}</span></p>`;
function draw() {
  const y = box.querySelector('.eb')?.scrollTop || 0, wide = box.querySelector('details')?.open;
  box.innerHTML = `<h2>${L('h')}</h2><div class="et" role="group" aria-label="${L('h')}">${ORDER.map(i => `<button data-tab="${i}" aria-pressed="${tab === i}">${L('tabs')[i]}</button>`).join('')}</div>${[3, 4, 6, 7].includes(tab) && !(tab === BATTERY && battery.sites()) ? roofKey() : ''}<div class="eb">${[roofTab, wind.html, water.html, battery.html, mixTab, () => sim.html(Object.keys(now).map(set).join('')), oldTab, verdict.html][tab]()}</div>`;
  if (!box.dataset.fold) { box.dataset.fold = 1; folding(['energy'], size); } box.querySelector('.eb').scrollTop = y; if (wide && box.querySelector('details')) box.querySelector('details').open = true; note();
  if (!tab) find.wire(box, seek); if (tab === WIND && group.visible) wind.open(scene); else wind.close(); if (tab === WATER && group.visible) water.open(scene); else water.close(); if (tab === BATTERY && group.visible) battery.open(scene); else battery.close();
  if (tab !== LIVE) sim.close(); else if (group.visible && !sim.ready(now)) sim.open(box, group, { ...now }, draw); else sim.mount();
}
const note = () => { const p = box?.querySelector('.load'); if (p) p.textContent = failed ? L('fail') : ready() ? '' : L('wait'); };

const centre = ms => goto(430, ground(430, -330) + 4, -330, [-.35, .75, .8], small() ? 620 : 760, ms);
const view = {
  get live() { return tab === WIND && wind.turning() || tab === WATER && water.moving(); },
  show(h, ms) {
    if (!box) make(); tab = TABS.includes(h) ? TABS.indexOf(h) : 7; root.classList.add('energy'); outside(); group.visible = true; near(); swap(); lift.show(group).catch(console.error); land.year(2026, true, true); light(450, -300, 1500); W.dirty = true;
    land.tags.children.forEach(s => { s.visible = !FOCUS.some(f => f.tag && s.name.startsWith(f.tag)); }); draw(); size(); if (tab === WIND) wind.fly(small() ? 0 : -1); else if (tab === WATER) water.fly(ms); else if (tab === BATTERY && battery.sites()) battery.fly(ms); else centre(ms);
  },
  hide() { root.classList.remove('energy'); today(false); group.visible = false; sim.close(); wind.close(); water.close(); battery.close(); picked = sought = null; ring?.removeFromParent(); ring = null; land.tags.children.forEach(s => { s.visible = true; }); },
  text: draw, frame(t, dt) { follow(0); near(); wind.step(dt); if (tab === WATER) water.step(dt); if (tab === BATTERY) battery.step(); },
  size(w, h) { const p = box.getBoundingClientRect(), s = stage.getBoundingClientRect(); if (side()) cam.setViewOffset(w, h, folded() ? 0 : -(p.right - s.left) / 2, 0, w, h); else cam.setViewOffset(w, h, 0, (s.bottom - p.top) / 2, w, h); },
  about() {
    const P = W.lang ? [
      'Der Strombedarf stammt aus den Berichten der Stadt für 2022: rund 191,7 GWh. Wir ziehen 113,8 GWh für das Pumpspeicherwerk Wendefurth ab, so bleiben 77,9 GWh. Der Abzug ist unsere Rechnung und nicht von der Stadt bestätigt.',
      'Dächer: Die Landesvermessung misst Dachformen aus der Luft. Wir legen Module in echter Größe auf jede Fläche und rechnen Schatten und Sonne für jede Stunde von 2010 bis 2021. Gut geeignet heißt hier: mindestens 750 kWh je kWp im Jahr. Brücken, Dämme und Mauern, die in den 3D-Daten der Landesvermessung ebenfalls stehen, sind ausgenommen, ebenso abgerissene Häuser. Bäume sind nur in der Kernstadt berücksichtigt.',
      'Freiflächen (148,5 GWh) und Wind (6 Anlagen, 43,2 GWh) sind Annahmen aus der Wärmeplanung der Stadt. Ob sie so gebaut werden dürfen, ist offen. Beim Wind halten wir es für unwahrscheinlich, weil der Entwurf des Regionalplans in Thale kein Windgebiet vorsieht. Wie viel Fläche nicht von vornherein ausfällt, haben wir selbst berechnet: ohne Wald und Siedlung für Solar, mit Abstand zu Gebäuden, Straßen und Wasser. Die Standorte im Reiter Wind stammen aus einer eigenen Suche. Der Wind stammt aus einer eigenen Karte, die zwei Karten des Wetterdienstes mit echten Erträgen und Wetterstationen korrigiert. Die Spanne ist ihr Fehlerbereich. Grenzen des Stromnetzes sind nicht berücksichtigt.',
      'Wasser: Die Mengen stammen aus den Jahresabrechnungen des Netzbetreibers 50Hertz für 2024 und 2025, Leistung und Ort aus dem Marktstammdatenregister. Die Fallhöhe an der Therme haben wir aus Laserscan und Luftbild gelesen: Wasser oberhalb des Wehrs 174,15 m, unterhalb des Kraftwerks 170,0 m über dem Meer.',
      'Wendefurth: Stunden und Preise stammen von SMARD.de, der Datenplattform der Bundesnetzagentur, für alle Pumpspeicherwerke im Gebiet von 50Hertz zusammen. Wie viel vom Bedarf in Thale gedeckt wäre, rechnen wir für jede Stunde des Jahres 2015 mit Sonne und Bedarf aus dem Reiter Simulation, den heutigen Solarparks, ohne Windräder und mit einem Speicher, der 76 % des Stroms zurückgibt. Weitere Orte: Der Fall der Bode stammt aus dem Höhenmodell der Landesvermessung, der Ertrag misst sich am Kraftwerk an der Therme. Wehre und Nebenbäche haben wir nicht vor Ort angesehen.',
      'Bisherige Anlagen: Von 80 zufällig gewählten Dächern mit Modulen waren 67 unter den Funden. 24 unklare Funde sind weggelassen. Für die freie Fläche ziehen wir die gefundene Modulfläche ab, mit heutigen Modulen gerechnet. Straßen mit weniger als 15 Adressen oder weniger als drei Anlagen bekommen keine eigene Zahl.'] : [
      'The need for electricity comes from the town’s reports for 2022: about 191.7 GWh. We take off 113.8 GWh for the Wendefurth pumped-storage plant, which leaves 77.9 GWh. This step is our own calculation and not confirmed by the town.',
      'Roofs: the state survey measures roof shapes from the air. We lay panels of real size on every face and calculate shade and sun for every hour of 2010 to 2021. Well suited means at least 750 kWh a year for each kWp here. Bridges, dams and walls, which the survey also holds as 3D shapes, are left out, and so are houses that are gone. Trees are included in the town centre only.',
      'Open land (148.5 GWh) and wind (6 turbines, 43.2 GWh) are assumptions from the town’s heat plan. Whether they may be built is open. For wind we think it unlikely, since the draft regional plan has no wind area in Thale. How much land is not ruled out from the start is our own calculation: without forest and settlements for solar, and with distances to buildings, roads and water. The places in the tab Wind come from a search of our own. The wind comes from a map of our own, which corrects two maps of the weather service with real output and weather stations. The range is its margin of error. Limits of the power grid are not included.',
      'Water: the amounts come from the yearly accounts of the grid operator 50Hertz for 2024 and 2025, power and place from the register of power plants. We read the fall at the Therme from the laser scan and the aerial photo: water above the weir at 174.15 m, below the plant at 170.0 m above sea level.',
      'Wendefurth: hours and prices come from SMARD.de, the data platform of the Federal Network Agency, for all pumped-storage plants in the 50Hertz area together. We calculate Thale’s share covered for every hour of 2015 with the sun and the need of the tab Simulation, today’s solar parks, no wind turbines, and a store that takes 76% of the electricity back out. Further places: the fall of the Bode comes from the state survey’s height model, the yield from the plant by the Therme as a yardstick. Weirs and side streams were not looked at on site.',
      'Panels so far: of 80 randomly chosen roofs with panels, 67 were among the finds. 24 unclear finds are left out. For the free area we take off the panel area found, counted as modern modules. Streets with fewer than 15 addresses or fewer than three systems get no figure of their own.'];
    return `<h2>${L('aboutH')}</h2>${P.map(p => `<p>${p}</p>`).join('')}<ul>${items(['energy', 'iksk', 'kwp', 'mastr', 'feedin', 'showplant', 'seilb', 'twoplants', 'rappb', 'wwkw', 'hammer', 'vatten', 'smard', 'packs', 'parks', 'tender', 'eeg27', 'dump', 'cop', 'sqr', 'rep', 'lep', 'psw', 'algo', 'riedl', 'eeg40', 'floeck', 'schunk', 'elod2', 'dwd', 'quwind', 'gwa', 'cop90', 'windyear', 'qlb', 'windbg', 'baugb', 'bnat', 'blades', 'bast', 'eosm', 'kites', 'guide', 'rpg', 'huy', 'huyno', 'pumps', 'radar', 'military', 'lau', 'ecover', 'bdappv'])}</ul>`;
  }
};
export default view;
