// What people type into the search of the company map (companies.js) and the beginnings of words that names really use. The data knows
// only names and addresses: "pizza" has to find a Pizzeria, "supermarket" a REWE. Written without accents, as fold() in companies.js leaves them.
const SAME = [
  ['pizza pizzas italiener', 'pizz'],
  ['backerei backereien backer brotchen bakery baker', 'backer brotmeister meisterbacker'],
  ['cafe cafes kaffee coffee kuchen cake', 'cafe stadtcafe bergcafe eiscafe museumscafe terrassencafe kaffee konditor'],
  ['eis eisdiele eiscafe icecream', 'eis$ eisdiele eiscafe eisvilla'],
  ['arzt arzte doktor doctor doctors praxis', 'arzt hausarzt kinderarzt augenarzt zahnarzt praxis mvz'],
  ['zahnarzte dentist', 'zahnarzt'], ['apotheken pharmacy chemist', 'apothek'],
  ['friseur friseure frisor friseursalon hairdresser barber', 'friseur haar hair barbier'],
  ['supermarkt supermarkte supermarket supermarkets lebensmittel groceries', 'rewe lidl aldi netto kaufland penny'],
  ['tankstelle tanken petrol fuel', 'tankstelle shell'], ['bank banken geldautomat atm', 'volksbank harzsparkasse'],
  ['doner kebab kebap', 'doner kebab kebap imbiss'], ['asiatisch asian chinese', 'asia'], ['campingplatz campsite zelten', 'camping klostercamping wohnmobil zeltplatz']
];
const MAP = new Map(SAME.flatMap(([typed, used]) => typed.split(' ').map(w => [w, used.split(' ')])));
const starts = (words, s) => s.endsWith('$') ? words.includes(s.slice(0, -1)) : words.some(w => w.startsWith(s));
// f: an entry with q (name and address) and w (the words of its name). All typed words have to fit
export const fits = (f, typed) => !typed || typed.split(/\s+/).every(w => MAP.has(w) ? MAP.get(w).some(s => starts(f.w, s)) || f.w.some(x => x === w) : f.q.includes(w));
