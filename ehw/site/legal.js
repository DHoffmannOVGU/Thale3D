// The last part of every "About": whose data the page uses, under which licence, and what it does with a visitor's data.
// The full list with files is CREDITS.md. Name and address of whoever runs the page belong to the place that hosts it, see docs/hosting.md.
import { W } from './world.js';

const DL = 'https://www.govdata.de/dl-de/by-2-0', BY = 'https://creativecommons.org/licenses/by/4.0/', NC = 'https://creativecommons.org/licenses/by-nc-sa/4.0/';
const OWN = 'https://github.com/DHoffmannOVGU/thale3d/blob/main/', a = (u, t) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`;
const T = {
  h: ['Licences and privacy', 'Lizenzen und Datenschutz'],
  lic: ['Whose data this is', 'Wessen Daten das sind'],
  changed: ['Almost all data were evaluated, simplified or changed for this page.', 'Fast alle Daten wurden für diese Seite ausgewertet, vereinfacht oder verändert.'],
  full: ['Every source with its files', 'Alle Quellen mit ihren Dateien'],
  priv: ['Privacy', 'Datenschutz'],
  p: [['The page itself sets no cookies, counts no visitors and loads nothing from other companies.', 'Die Seite selbst setzt keine Cookies, zählt keine Besuche und lädt nichts von anderen Firmen.'],
    ['Your browser remembers four choices: the language, day or night, whether the miniature life is on, and which animals you have met. They stay on your device. You remove them by clearing the browser’s data for this page.',
      'Ihr Browser merkt sich vier Dinge: die Sprache, Tag oder Nacht, ob das Miniaturleben an ist und welchen Tieren Sie begegnet sind. Das bleibt auf Ihrem Gerät. Sie löschen es mit den Browserdaten dieser Seite.'],
    ['The searches for an address, a business or a plant run on your device, so nobody sees what you type.', 'Die Suchen nach Adresse, Betrieb oder Pflanze laufen auf Ihrem Gerät. Niemand sieht, was Sie eingeben.'],
    ['As with every website, the service that hosts the page receives your IP address. Links lead to other websites with their own rules.', 'Wie bei jeder Website erhält der Dienst, bei dem die Seite liegt, Ihre IP-Adresse. Links führen zu anderen Websites mit eigenen Regeln.']],
  own: ['Own code, texts and 3D models: © 2026 Thale 3D contributors', 'Eigener Code, Texte und 3D-Modelle: © 2026 Thale 3D contributors']
};
const LIST = [
  ['© GeoBasis-DE / LVermGeo ST', ['heights, 3D buildings, aerial photos', 'Höhen, 3D-Gebäude, Luftbilder'], DL, 'dl-de/by-2-0'],
  ['© GDI-Th', ['heights in Thuringia', 'Höhen in Thüringen'], DL, 'dl-de/by-2-0'],
  ['© LGLN Niedersachsen', ['heights in Lower Saxony', 'Höhen in Niedersachsen'], BY, 'CC BY 4.0'],
  [a('https://www.openstreetmap.org/copyright', '© OpenStreetMap contributors'), ['map data, partly via Overture Maps', 'Kartendaten, teils über Overture Maps'], 'https://opendatacommons.org/licenses/odbl/1-0/', 'ODbL 1.0'],
  ['© ESA WorldCover 2021', ['contains modified Copernicus Sentinel data (2021), land cover', 'enthält veränderte Copernicus-Sentinel-Daten (2021), Landbedeckung'], BY, 'CC BY 4.0'],
  ['© Hüttenmuseum Thale', ['works photos, via museum-digital, unchanged', 'Werksfotos, über museum-digital, unverändert'], NC, 'CC BY-NC-SA 4.0'],
  ['Deutscher Wetterdienst', ['sun, wind, rain', 'Sonne, Wind, Regen'], BY, 'CC BY 4.0'],
  ['Bundesnetzagentur | SMARD.de', ['electricity prices and pumped storage', 'Strompreise und Pumpspeicher'], BY, 'CC BY 4.0'],
  ['© Bundesnetzagentur, Marktstammdatenregister', ['solar and water power by year', 'Solar und Wasserkraft nach Jahren'], DL, 'dl-de/by-2-0'],
  ['© Regionale Planungsgemeinschaft Harz', ['wind areas, draft of 2026', 'Windgebiete, Entwurf von 2026'], DL, 'dl-de/by-2-0'],
  ['Overture Maps', ['businesses: Meta, Microsoft, BrightQuery, Uberall', 'Betriebe: Meta, Microsoft, BrightQuery, Uberall'], 'https://cdla.dev/permissive-2-0/', 'CDLA-Permissive-2.0'],
  ['© 2024 Foursquare Labs, Inc.', ['businesses, via Overture Maps', 'Betriebe, über Overture Maps'], 'https://www.apache.org/licenses/LICENSE-2.0', 'Apache-2.0'],
  ['GBIF.org', ['records of plants, counted; data sets partly CC BY 4.0 or CC0', 'Pflanzenfunde, gezählt; Datensätze teils CC BY 4.0 oder CC0'], 'https://creativecommons.org/licenses/by-nc/4.0/', 'CC BY-NC 4.0'],
  ['NW-FVA', ['growth of trees', 'Wachstum der Bäume'], BY, 'CC BY 4.0'],
  ['three.js', ['3D library', '3D-Bibliothek'], 'vendor/three-LICENSE.txt', 'MIT'],
  ['Barlow', ['typeface', 'Schrift'], 'fonts/OFL.txt', 'SIL OFL 1.1']
];
export const legal = () => { const l = W.lang; return `<details class="legal"><summary>${T.h[l]}</summary><h3>${T.lic[l]}</h3><p>${T.changed[l]}</p>
  <ul>${LIST.map(([who, what, url, name]) => `<li>${who}: ${what[l]}, ${a(url, name)}</li>`).join('')}<li>${T.own[l]}, ${a(NC, 'CC BY-NC-SA 4.0')}</li></ul><p>${a(OWN + 'CREDITS.md', T.full[l])}</p>
  <h3>${T.priv[l]}</h3>${T.p.map(p => `<p>${p[l]}</p>`).join('')}</details>`; };
