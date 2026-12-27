// The Central-Theater before today: the front of the photos of 1993, and the same house from its opening on. sights-plan.js fetches this file
// only when one of these years is shown. They stand on the level ground of the past, today's house on the real one. No picture from before 1993 was found, so the colours of the early front are assumed.
import { cinema } from './cinema.js';

const STAGES = [[1911, 1969, 'first'], [1970, 1999, '1993'], [2000, 2018, 'now']], made = new Set();
export function past(root, year) { let fresh = false; for (const s of STAGES) { const [a, b, look] = s; if (year < a || year > b || made.has(s)) continue; made.add(s); const g = cinema(look, true); g.name = 'cinema ' + look; g.userData = { y: a, to: b }; root.add(g); fresh = true; } return fresh; }
