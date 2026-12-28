// The first tab of "Sun, wind and water": our verdict on Thale's electricity in a few lines, with ways into the other tabs.
// Figures: energy/verdict.js, written by energy/tools/verdict.py, and the sections named in energy/README.md.
import { W } from './world.js';
import STEPS from './energy/verdict.js';

const HUE = ['#d97b00', '#1583c4'], WIND = 1, WATER = 2, BATTERY = 3; // summer half, winter; tabs of energy.js
const T = {
  big: ['Roofs first, then a solar park, then a battery', 'Erst die Dächer, dann ein Solarpark, dann ein Speicher'],
  lead: ['With half of the suited roofs, a park and a battery, Thale could cover about %y% of its electricity itself, at the moment it is needed: about %s% from March to October, but only about %w% in winter. With the solar systems of early 2025 it is %n%.', 'Mit der Hälfte der geeigneten Dächer, einem Park und einem Speicher könnte Thale rund %y % seines Stroms selbst decken, und zwar in dem Moment, in dem er gebraucht wird: von März bis Oktober rund %s %, im Winter aber nur rund %w %. Mit den Solaranlagen von Anfang 2025 sind es %n %.'],
  chart: ['Electricity covered, step by step', 'Gedeckter Strom, Schritt für Schritt'], parts: [['March to October', 'November to February'], ['März bis Oktober', 'November bis Februar']],
  rows: [['Early 2025', '+ half of the suited roofs', '+ solar park of 40 MWp', '+ battery of 100 MWh'], ['Anfang 2025', '+ Hälfte der geeigneten Dächer', '+ Solarpark mit 40 MWp', '+ Speicher mit 100 MWh']],
  order: ['What we would do, in this order', 'Was wir tun würden, in dieser Reihenfolge'],
  steps: [[
    ['Solar on roofs', 'The clearest gain: about 88% of the well-suited roof area is still free, and it takes no new land.', 0, 'See the roofs'],
    ['A solar park of the town, about 53 hectares', 'It would cost about 24 million euros and roughly pay for itself. Once many roofs have panels it adds little without a battery, because both deliver at the same hours. The best site so far is north of Warnstedt.'],
    ['A battery of about 100 MWh', 'It carries the sun of the day into the night and makes the biggest difference. It would cost about 25 million euros and only just pay at middle costs. So first get real offers.', BATTERY, 'See park and battery']
  ], [
    ['Solar auf Dächern', 'Der klarste Gewinn: Rund 88 % der gut geeigneten Dachfläche sind noch frei, und es braucht kein neues Land.', 0, 'Zu den Dächern'],
    ['Ein Solarpark der Stadt, rund 53 Hektar', 'Er würde rund 24 Millionen Euro kosten und sich ungefähr selbst tragen. Wenn viele Dächer Module haben, bringt er ohne Speicher wenig, weil beide zur selben Zeit liefern. Der beste Ort liegt bisher nördlich von Warnstedt.'],
    ['Ein Speicher mit rund 100 MWh', 'Er bringt die Sonne des Tages in die Nacht und macht den größten Unterschied. Er würde rund 25 Millionen Euro kosten und sich bei mittleren Kosten nur knapp lohnen. Deshalb zuerst echte Angebote einholen.', BATTERY, 'Zu Park und Speicher']
  ]],
  noH: ['What we do not count on', 'Worauf wir nicht bauen'],
  no: [[
    ['Wind', 'It would help most in winter. But only seven places near Allrode are left, possible in theory, and the draft regional plan has no wind area in Thale.', WIND, 'See wind'],
    ['More water power', 'New small plants would add little. A second upper basin at Wendefurth would be big, but probably cost over 100 million euros and need an investor such as Vattenfall.', WATER, 'See water']
  ], [
    ['Wind', 'Er würde im Winter am meisten helfen. Es bleiben aber nur sieben Orte bei Allrode, theoretisch möglich, und der Entwurf des Regionalplans sieht in Thale kein Windgebiet vor.', WIND, 'Zum Wind'],
    ['Mehr Wasserkraft', 'Neue kleine Anlagen brächten wenig. Ein zweites Oberbecken in Wendefurth wäre groß, würde aber wohl über 100 Millionen Euro kosten und bräuchte einen Geldgeber wie Vattenfall.', WATER, 'Zum Wasser']
  ]],
  gapH: ['What stays open', 'Was offen bleibt'],
  gap: [['Winter: most of the electricity from November to February still has to come from elsewhere through the grid, best from wind power in the region.', 'Heating and driving: electricity is only about a sixth of all the energy Thale uses. Heat pumps and electric cars will raise the need, mostly in winter.', 'The park: who owns the land, how good the soil is and whether the grid has room is not checked.'],
    ['Winter: Von November bis Februar muss der meiste Strom weiter über das Netz kommen, am besten aus Windkraft in der Region.', 'Heizen und Fahren: Strom ist nur rund ein Sechstel der Energie, die Thale verbraucht. Wärmepumpen und E-Autos erhöhen den Bedarf, vor allem im Winter.', 'Der Park: Wem das Land gehört, wie gut der Boden ist und ob das Netz Platz hat, ist nicht geprüft.']],
  note: ['This is our own assessment, not a plan of the town. Coverage is calculated for every hour of 2010 to 2021, with a battery that runs for the town. Costs are assumptions, not offers. A battery that runs for the best price covers less.', 'Das ist unsere eigene Einschätzung, kein Plan der Stadt. Die Deckung ist für jede Stunde von 2010 bis 2021 berechnet, mit einem Speicher, der für die Stadt läuft. Die Kosten sind Annahmen, keine Angebote. Ein Speicher, der nach dem besten Preis läuft, deckt weniger.']
};
const L = k => T[k][W.lang], pct = v => v + (W.lang ? ' %' : '%');
const item = ([h, p, tab, go]) => `<li><b>${h}</b><br>${p}${go ? ` <button class="go" data-tab="${tab}">${go}</button>` : ''}</li>`;

export function html() {
  const end = STEPS.at(-1);
  return `<p class="big">${L('big')}</p><p>${L('lead').replace('%y', end[0]).replace('%s', end[1]).replace('%w', end[2]).replace('%n', STEPS[0][0])}</p>
    <h3>${L('chart')}</h3><div class="legend">${L('parts').map((t, i) => `<span><i style="background:${HUE[i]}"></i>${t}</span>`).join('')}</div>
    <ul class="climb">${STEPS.map((s, i) => `<li>${L('rows')[i]}${[s[1], s[2]].map((v, k) => `<span title="${L('parts')[k]}: ${pct(v)}"><u style="width:${v * .84}%;background:${HUE[k]}"></u>${pct(v)}</span>`).join('')}</li>`).join('')}</ul>
    <h3>${L('order')}</h3><ol class="steps">${L('steps').map(item).join('')}</ol><h3>${L('noH')}</h3><ul class="steps">${L('no').map(item).join('')}</ul>
    <h3>${L('gapH')}</h3><ul class="steps">${L('gap').map(t => `<li>${t}</li>`).join('')}</ul><p class="meta">${L('note')}</p>`;
}
