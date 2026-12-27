// Which kinds of the company data (companies-data.js) belong to the tab for visitors, "Stay & eat". All others are in the tab "Businesses".
export const VISIT = ['stay', 'let', 'food'];
export const open = r => r[3] < 4; // without those that may be closed
export const entries = ({ ROWS, CATS }, visit) => ROWS.filter(r => open(r) && VISIT.includes(CATS[r[1]]) === visit);
