// Projection of the young wood to summer 2030 for the forest view (forest.js). Nothing here is measured after August 2024.
//
// Start: height and green of each 5 m square in August 2024. Growth: median heights 17 years after the storm Kyrill on 43 areas in the
// Harz, Solling and Kaufunger Wald (NW-FVA, final report WieWaKa, table 8; trees from 1.3 m), divided by 17. That is the middle case.
// slow: rowan browsed by deer in the high Harz, up to 1.86 m about 16 years after the storms of 1990 (Keidel et al. 2008), 0.4 times the middle.
// fast: birch 10 m high at 10 to 12 years (FVA Baden-Württemberg, 2009), twice the middle.
// Assumed: the mix of kinds (stems per hectare of the same report, without Douglas fir), the spread, three lost years where nothing was
// green in 2024, and 7 % of the squares without trees (share of plots without regeneration in Potterf et al. 2026, Central Europe).
export const CASES = [.4, 1, 2], EMPTY = .07, SEASONS = 6, LATE = 3;
const KINDS = [['spruce', .335, 5.5], ['beech', .256, 7.5], ['birch', .18, 7.7], ['birch', .177, 5.1] /* rowan, drawn as birch */, ['oak', .052, 7.7]]; // share, median height after 17 years
const hash = (i, k) => { let h = Math.imul(i + 1, 374761393) + Math.imul(k + 1, 668265263); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };

// cells: columns east, north, young, green, high (percent), height (decimetres). Returns for square i, tree k its kind, height and place in the square
export function sapling(cells, i, k, speed) {
  const n = cells.length / 6; if (hash(i, 0) < EMPTY) return null;
  let r = hash(i, 10 * k + 1), j = 0; while (j < KINDS.length - 1 && (r -= KINDS[j][1]) > 0) j++;
  const [kind, , at17] = KINDS[j], green = cells[3 * n + i] >= 50, grown = at17 / 17 * CASES[speed] * (green ? SEASONS : SEASONS - LATE) * (.6 + .8 * hash(i, 10 * k + 2));
  return { kind, h: (green ? cells[5 * n + i] / 10 : 0) + grown, u: 5 * hash(i, 10 * k + 3), v: 5 * hash(i, 10 * k + 4) };
}
// Typical height, and the share of the cleared ground where the trees are above 2 m and above 5 m
export function outlook(cells, speed) {
  const n = cells.length / 6, H = []; for (let i = 0; i < n; i++) H.push(sapling(cells, i, 0, speed)?.h ?? 0);
  const up = H.filter(Boolean).sort((a, b) => a - b); return { H, typical: up[up.length >> 1], over: m => H.filter(h => h > m).length / n };
}
