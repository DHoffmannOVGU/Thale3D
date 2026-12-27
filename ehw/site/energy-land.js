// "Solar and wind", part of the mix: how much open land is not ruled out for solar parks and wind turbines. Sums only, on purpose:
// the outlines of the protected areas may not be shown until their licence is clear. Figures from energy/tools/land.py.
import { W } from './world.js';
import A from './energy/land.js';

const T = {
  h: ['Is there enough land?', 'Reicht die Fläche?'],
  p: ['The town’s plan for open land needs about %n ha. About %f ha of suitable open land lie outside all protected areas, so it would fit, but mostly on cropland.', 'Das Potenzial der Stadt für Freiflächen braucht rund %n ha. Rund %f ha geeignetes offenes Land liegen außerhalb aller Schutzgebiete. Es würde also passen, aber überwiegend auf Acker.'],
  chart: ['Land that is not ruled out, in ha', 'Nicht ausgeschlossene Fläche in ha'], free: ['outside all protected areas', 'außerhalb aller Schutzgebiete'], more: ['in landscape protection areas', 'im Landschaftsschutzgebiet'],
  solar: ['Solar parks', 'Solarparks'], wind: ['Wind, %s m from homes', 'Wind, %s m Abstand zu Wohnhäusern'], sum: ['%a outside, %b more inside', '%a außerhalb, %b weitere im Schutzgebiet'],
  note: ['%s of the municipality is protected in some way. Nature reserves and Natura 2000 areas are left out completely; in landscape protection areas each case is decided on its own. The figures for wind include forest. The same land can count for solar and for wind. Estimated on a 10 m grid from slope, land cover and distances. Wind speed, protected species, the regional plan and the power grid are not included, so this is no plan for any place.', '%s des Gemeindegebiets sind in irgendeiner Form geschützt. Naturschutzgebiete und Natura 2000 sind ganz ausgenommen, im Landschaftsschutzgebiet zählt der Einzelfall. Beim Wind ist Wald mitgezählt. Dieselbe Fläche kann bei Solar und bei Wind mitzählen. Geschätzt im 10-m-Raster aus Hangneigung, Bewuchs und Abständen. Windstärke, Artenschutz, Regionalplan und Stromnetz sind nicht berücksichtigt, es ist also keine Planung für einen Ort.']
};
const L = k => T[k][W.lang], num = v => v.toLocaleString(W.lang ? 'de' : 'en'), pct = v => num(v) + (W.lang ? ' %' : '%'), round = v => num(v < 100 ? v : Math.round(v / 10) * 10);
const HA = A.townPlan / .75; // 750 kWp a hectare and 1,000 kWh per kWp, as in the town's heat plan
export function html() {
  const rows = [[L('solar'), ...A.solar], ...A.wind.map(([m, ...v]) => [L('wind').replace('%s', num(m)), ...v])], top = Math.max(...rows.map(r => r[2]));
  return `<h3>${L('h')}</h3><p>${L('p').replace('%n', num(Math.round(HA / 10) * 10)).replace('%f', round(A.solar[0]))}</p><h3>${L('chart')}</h3>
    <div class="legend"><span><i class="free"></i>${L('free')}</span><span><i class="more"></i>${L('more')}</span></div>
    <ul class="land">${rows.map(([name, free, all]) => `<li><b>${name}</b><span class="bar" aria-hidden="true"><i class="free" style="width:${free / top * 100}%"></i><i class="more" style="width:${(all - free) / top * 100}%"></i></span><small>${L('sum').replace('%a', round(free)).replace('%b', round(all - free))}</small></li>`).join('')}</ul>
    <p class="meta">${L('note').replace('%s', pct(Math.round(A.protected / A.town * 100)))}</p>`;
}
