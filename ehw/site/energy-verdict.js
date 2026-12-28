// The first tab of "Sun, wind and water": our verdict on Thale's electricity in a few lines, with ways into the other tabs.
// Figures: energy/verdict.js, written by energy/tools/verdict.py, and the sections named in energy/README.md.
import { W } from './world.js';
import STEPS, { WINTER } from './energy/verdict.js';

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
  noH: ['What we do not count on in Thale', 'Worauf wir in Thale nicht bauen'],
  no: [[
    ['Wind', 'It would help most in winter. But only seven places near Allrode are left, possible in theory, and the draft regional plan has no wind area in Thale.', WIND, 'See wind'],
    ['More water power', 'New small plants would add little. A second upper basin at Wendefurth would be big, but probably cost over 100 million euros and need an investor such as Vattenfall.', WATER, 'See water']
  ], [
    ['Wind', 'Er würde im Winter am meisten helfen. Es bleiben aber nur sieben Orte bei Allrode, theoretisch möglich, und der Entwurf des Regionalplans sieht in Thale kein Windgebiet vor.', WIND, 'Zum Wind'],
    ['Mehr Wasserkraft', 'Neue kleine Anlagen brächten wenig. Ein zweites Oberbecken in Wendefurth wäre groß, würde aber wohl über 100 Millionen Euro kosten und bräuchte einen Geldgeber wie Vattenfall.', WATER, 'Zum Wasser']
  ]],
  coldH: ['What helps in winter', 'Was im Winter hilft'],
  cold: ['Wind power, and it does not have to stand in Thale. The town, its utility or a citizens’ cooperative could take a share in a wind farm on the flat land north of the Harz, or sign a long supply contract. The climate concept already plans such a cooperative.', 'Windkraft, und die muss nicht in Thale stehen. Die Stadt, ihre Stadtwerke oder eine Bürgergenossenschaft könnten sich an einem Windpark im flachen Harzvorland beteiligen oder einen langen Liefervertrag schließen. Das Klimaschutzkonzept plant so eine Genossenschaft bereits.'],
  coldChart: ['Electricity covered from November to February', 'Gedeckter Strom von November bis Februar'],
  coldRows: [['The three steps above', 'The same, battery four times the size', 'The same with 22 GWh of wind (two large turbines)', 'The same with 43 GWh of wind (four turbines)'], ['Die drei Schritte oben', 'Dasselbe, Speicher viermal so groß', 'Dasselbe mit 22 GWh Wind (zwei große Windräder)', 'Dasselbe mit 43 GWh Wind (vier Windräder)']],
  help: [[
    ['A bigger battery helps little', 'It moves electricity from day to night, not from summer to winter. Without wind it would take a park three times the size and four times the battery to get as far as two turbines do.'],
    ['Need less heat', 'If heat pumps with outside air took over a quarter of today’s heat, Thale would need about 39 instead of 27 GWh of electricity in winter. With better insulation and heat from the ground it would be about 34.'],
    ['Use heat that is there', 'The town’s heat plan counts 18 GWh a year of waste heat from industry, almost all from one company. Heat from the sewage works would be possible too, but the plan calls it not economical.'],
    ['An example nearby', 'Halberstadt’s utility plans a wind farm of 9 to 15 turbines and a citizens’ cooperative. It is at an early stage and disputed: over 3,000 people signed against it.']
  ], [
    ['Ein größerer Speicher hilft wenig', 'Er bringt Strom vom Tag in die Nacht, nicht vom Sommer in den Winter. Ohne Wind bräuchte es einen dreimal so großen Park und einen viermal so großen Speicher, um so weit zu kommen wie mit zwei Windrädern.'],
    ['Weniger Wärme brauchen', 'Wenn Wärmepumpen mit Außenluft ein Viertel der heutigen Wärme übernehmen, braucht Thale im Winter rund 39 statt 27 GWh Strom. Mit besserer Dämmung und Wärme aus dem Boden wären es rund 34.'],
    ['Vorhandene Wärme nutzen', 'Die Wärmeplanung der Stadt nennt 18 GWh Abwärme im Jahr aus der Industrie, fast alles aus einem Betrieb. Wärme aus der Kläranlage wäre auch möglich, gilt im Plan aber als nicht wirtschaftlich.'],
    ['Ein Beispiel in der Nähe', 'Die Halberstadtwerke planen einen Windpark mit 9 bis 15 Windrädern und eine Bürgergenossenschaft. Das Vorhaben ist am Anfang und umstritten: Über 3.000 Menschen haben dagegen unterschrieben.']
  ]],
  gapH: ['What stays open', 'Was offen bleibt'],
  gap: [['Heating and driving: electricity is only about a sixth of all the energy Thale uses. Heat pumps and electric cars will raise the need, mostly in winter.', 'Wind nearby: we have not asked any operator, nor calculated what a share would cost.', 'The park: who owns the land, how good the soil is and whether the grid has room is not checked.'],
    ['Heizen und Fahren: Strom ist nur rund ein Sechstel der Energie, die Thale verbraucht. Wärmepumpen und E-Autos erhöhen den Bedarf, vor allem im Winter.', 'Wind in der Nähe: Wir haben keinen Betreiber gefragt und nicht berechnet, was eine Beteiligung kostet.', 'Der Park: Wem das Land gehört, wie gut der Boden ist und ob das Netz Platz hat, ist nicht geprüft.']],
  note: ['This is our own assessment, not a plan of the town. Coverage is calculated for every hour of 2010 to 2021, with a battery that runs for the town. Costs are assumptions, not offers. A battery that runs for the best price covers less. Water power is not included and comes on top.', 'Das ist unsere eigene Einschätzung, kein Plan der Stadt. Die Deckung ist für jede Stunde von 2010 bis 2021 berechnet, mit einem Speicher, der für die Stadt läuft. Die Kosten sind Annahmen, keine Angebote. Ein Speicher, der nach dem besten Preis läuft, deckt weniger. Wasserkraft ist nicht eingerechnet und kommt dazu.']
};
const L = k => T[k][W.lang], pct = v => v + (W.lang ? ' %' : '%');
const bar = (v, k) => `<span title="${L('parts')[k]}: ${pct(v)}"><u style="width:${v * .84}%;background:${HUE[k]}"></u>${pct(v)}</span>`;
const item = ([h, p, tab, go]) => `<li><b>${h}</b><br>${p}${go ? ` <button class="go" data-tab="${tab}">${go}</button>` : ''}</li>`;

export function html() {
  const end = STEPS.at(-1);
  return `<p class="big">${L('big')}</p><p>${L('lead').replace('%y', end[0]).replace('%s', end[1]).replace('%w', end[2]).replace('%n', STEPS[0][0])}</p>
    <h3>${L('chart')}</h3><div class="legend">${L('parts').map((t, i) => `<span><i style="background:${HUE[i]}"></i>${t}</span>`).join('')}</div>
    <ul class="climb">${STEPS.map((s, i) => `<li>${L('rows')[i]}${[s[1], s[2]].map(bar).join('')}</li>`).join('')}</ul>
    <h3>${L('order')}</h3><ol class="steps">${L('steps').map(item).join('')}</ol><h3>${L('noH')}</h3><ul class="steps">${L('no').map(item).join('')}</ul>
    <h3>${L('coldH')}</h3><p>${L('cold')}</p><h4>${L('coldChart')}</h4><ul class="climb">${WINTER.map((v, i) => `<li>${L('coldRows')[i]}${bar(v, 1)}</li>`).join('')}</ul><ul class="steps">${L('help').map(item).join('')}</ul>
    <h3>${L('gapH')}</h3><ul class="steps">${L('gap').map(t => `<li>${t}</li>`).join('')}</ul><p class="meta">${L('note')}</p>`;
}
