// "Solar and wind": how much well-suited roof is still free in the street or district of a house. Sums only: a street with few
// houses or panels has no figure of its own, and nothing here says which house has panels (energy/left.js, written by energy/tools/left.py).
import { W } from './world.js';

const T = {
  h: ['Still free around here', 'In der Umgebung noch frei'], of: ['%s of the well-suited roof', '%s der gut geeigneten Dachfläche'],
  why: ['Too few houses or panels in %s for a figure that protects the residents.', 'In %s gibt es zu wenige Häuser oder Anlagen für eine Zahl, die die Bewohner schützt.'],
  not: ['The aerial images have not been searched for enough of %s yet.', 'Die Luftbilder sind für %s noch nicht weit genug ausgewertet.'],
  note: ['Panels found in the aerial images of spring 2026 are taken off. We do not show which house has some.', 'Module aus den Luftbildern vom Frühjahr 2026 sind abgezogen. Welches Haus welche hat, zeigen wir nicht.']
};
const L = k => T[k][W.lang], num = v => v.toLocaleString(W.lang ? 'de' : 'en'), pct = v => num(v) + (W.lang ? ' %' : '%');
let data = null, wait = null;
export const load = () => wait ||= import('./energy/left.js').then(m => { data = m; }).catch(e => { wait = null; throw e; });
export function html(street) {
  const s = data?.STREETS[street]; if (!s) return '';
  const [district, ...d] = data.DISTRICTS[s[0]], own = s.length > 1, [kwp, share, mwh] = own ? s.slice(1) : d, name = own ? street : district;
  const rows = kwp ? `<dl><dt>${name}</dt><dd>${num(kwp)} kWp, ${L('of').replace('%s', pct(share))}</dd><dt>${W.lang ? 'Ertrag im Jahr' : 'Yield a year'}</dt><dd>${num(mwh)} MWh</dd></dl>` : `<p>${L('not').replace('%s', district)}</p>`;
  return `<h3>${L('h')}</h3>${rows}<p class="meta">${own || !kwp ? '' : L('why').replace('%s', street) + ' '}${kwp ? L('note') : ''}</p>`;
}
