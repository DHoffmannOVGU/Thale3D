// Projection of the young wood to the summers of 2030, 2040 and 2050 for the forest view (forest.js). Nothing here is measured after August 2024.
//
// Start: height and green of each 5 m square in August 2024. Growth: median heights 17 years after the storm Kyrill on 43 areas in the
// Harz, Solling and Kaufunger Wald (NW-FVA, final report WieWaKa, table 8; trees from 1.3 m), divided by 17. That is the middle case.
// slow: rowan browsed by deer in the high Harz, up to 1.86 m about 16 years after the storms of 1990 (Keidel et al. 2008), 0.4 times the middle.
// fast: birch 10 m high at 10 to 12 years (FVA Baden-Württemberg, 2009), twice the middle.
// Assumed: the mix of kinds (stems per hectare of the same report, without Douglas fir), the spread, three lost years where nothing was
// green in 2024, and 7 % of the squares without trees (share of plots without regeneration in Potterf et al. 2026, Central Europe).
//
// From 2030 on each tree goes along a height curve of its kind, entered at its height of 2030:
// spruce, beech, oak: mean height (Hg) of the yield tables of NW-FVA for northwest Germany (Albert et al. 2021, CC BY 4.0), functions as in the
//   R package et.nwfva (MIT). Classes, slow to fast: III, I, -I; oak III, 0, -I. The middle ones for spruce and oak give 5.5 and 7.8 m at 17 years,
//   as WieWaKa measured (5.5 and 7.7 m). Beech is far lower there at that age (1.1 against 7.5 m), so only its growth from the height reached counts.
// birch: median heights of dominant birches in Bavaria at 20-24, 30-34 and 40-44 years, 13.3, 17.9 and 19.6 m (LWF, second national forest
//   inventory), scaled to the 7.7 m of WieWaKa at 17 years; slow 0.4 times, fast 1.6 times that, close to the upper quartile. Rowan: the same
//   curve scaled to 5.1 m, an assumption.
// The authors advise against using the tables for more than 20 years ahead, because sites are changing. 2050 is 26 years from the last measurement.
export const CASES = [.4, 1, 2], EMPTY = .07, SEASONS = 6, LATE = 3, FUTURE = [2030, 2040, 2050];
const curve = (a, b, c, top) => age => 65 ** a * (top / 65 ** a) ** Math.exp(b / ((c - 1) * age ** (c - 1)) - b / ((c - 1) * 100 ** (c - 1))); // Sloboda
const oak = e => { const s = 30 - 3 * e; return curve(.81757 * Math.exp(.00417 * s), .44395, .86702, .15295 + .96484 * s); };
const beech = e => { const s = 36.5 - 4 * e; return curve(.62637 + .01058 * s, 1.35085 * Math.exp(.00492 * s), .8606 * Math.exp(.00794 * s), .96094 * s - .44875); };
const spruce = e => { const s = 39 - 4 * e; return curve(.72662 + .00469 * s, .0384 + .00538 * s, .36404 + .00485 * s, .9911 * s - .74618); };
const DOMINANT = [[0, 0], [22, 13.3], [32, 17.9], [42, 19.6], [80, 19.6]], pioneer = (at17, k) => age => { const i = DOMINANT.findIndex(p => p[0] >= age) || 1, [a, h] = DOMINANT[i - 1], [b, q] = DOMINANT[i]; return (h + (q - h) * (age - a) / (b - a)) * at17 / (13.3 * 17 / 22) * k; };
const PACE = [.4, 1, 1.6], three = f => [0, 1, 2].map(i => { const g = f(i); return Array.from({ length: 81 }, (_, a) => a ? g(a) : 0); }); // heights by age, 0 to 80 years
const KINDS = [['spruce', .335, 5.5, three(i => spruce([3, 1, -1][i]))], ['beech', .256, 7.5, three(i => beech([3, 1, -1][i]))], ['birch', .18, 7.7, three(i => pioneer(7.7, PACE[i]))],
  ['birch', .177, 5.1, three(i => pioneer(5.1, PACE[i]))] /* rowan, drawn as birch */, ['oak', .052, 7.7, three(i => oak([3, 0, -1][i]))]]; // share, median height after 17 years, curves slow, middle, fast
const hash = (i, k) => { let h = Math.imul(i + 1, 374761393) + Math.imul(k + 1, 668265263); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
const onward = (H, h, years) => { let a = 0; while (a < 79 && H[a + 1] <= h) a++; const at = a + Math.max(0, h - H[a]) / (H[a + 1] - H[a] || 1) + years, i = Math.min(79, Math.floor(at)); return H[i] + (H[i + 1] - H[i]) * Math.min(1, at - i) - h; }; // growth in so many years from height h

// cells: columns east, north, young, green, high (percent), height (decimetres). Returns for square i, tree k its kind, height and place in the square
export function sapling(cells, i, k, speed, year = 2030) {
  const n = cells.length / 6; if (hash(i, 0) < EMPTY) return null;
  let r = hash(i, 10 * k + 1), j = 0; while (j < KINDS.length - 1 && (r -= KINDS[j][1]) > 0) j++;
  const [kind, , at17, curves] = KINDS[j], green = cells[3 * n + i] >= 50, own = .6 + .8 * hash(i, 10 * k + 2), grown = at17 / 17 * CASES[speed] * (green ? SEASONS : SEASONS - LATE) * own;
  let h = (green ? cells[5 * n + i] / 10 : 0) + grown; if (year > 2030) h += Math.max(0, onward(curves[speed], h, year - 2030)) * own;
  return { kind, h, u: 5 * hash(i, 10 * k + 3), v: 5 * hash(i, 10 * k + 4) };
}
// Typical height, and the share of the cleared ground where the trees are above m metres
export function outlook(cells, speed, year = 2030) {
  const n = cells.length / 6, H = []; for (let i = 0; i < n; i++) H.push(sapling(cells, i, 0, speed, year)?.h ?? 0);
  const up = H.filter(Boolean).sort((a, b) => a - b); return { H, typical: up[up.length >> 1], over: m => H.filter(h => h > m).length / n };
}
