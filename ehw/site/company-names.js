// Names beside the dots of the company map (companies.js). Where a few places share one dot, all their names stand below each other,
// a little smaller and with a line in between, since they are different places. A name goes to the right of
// its dot; where that is taken, to the left, below or above, and last in smaller letters.
// A question mark behind a name in such a list means the same as on a dot of its own: not confirmed.
// Entries that only name their street or part of town (area) share a dot without sharing a house; a last row says so.
const MANY = 60, SPOT = 15, ROWS = 6, font = px => `600 ${px}px Barlow,system-ui,sans-serif`;
// MANY: up to so many dots get names; SPOT: metres within which entries count as the same place; ROWS: longest list
const short = (s, n) => s.length > n ? s.slice(0, n - 2).trim() + '…' : s;
const spot = fs => fs.every(f => Math.hypot(f.x - fs[0].x, f.z - fs[0].z) < SPOT);
const TRY = [[12, ROWS, 34], [11, ROWS, 34], [11, 4, 34], [11, ROWS, 20], [11, 3, 20]]; // letters in pixels, rows, letters of a name: smaller and shorter where there is less room
const named = (fs, close) => fs.length <= 3 || close || spot(fs); // seen from afar, places apart from each other keep the number
let sides = new Map(); // where each name stood last, so that it does not jump while the map moves

// dots: { x, y, r, k: group, f: entries }; taken: parts of the map that are covered, [left, top, right, bottom]; close: the camera is near. words: the texts
// { more, area, part }. Returns the rows drawn, as { q: [left, top, right, bottom], f: entries }.
export function names(g, dots, sel, ink, w, h, taken, words, close) {
  const few = dots.length <= MANY, food = dots.filter(o => o.k === 'food').length <= MANY, used = [...taken], lines = [], kept = new Map();
  const rank = o => o.f[0] === sel ? 0 : (o.k === 'food' ? 0 : 2) + (o.f.length > 1 ? 1 : 2); // restaurants first, shared places before single ones
  const list = dots.filter(o => o.f[0] === sel || (few || food && o.k === 'food') && named(o.f, close)).sort((a, b) => rank(a) - rank(b));
  const free = (q, o) => q[0] > 2 && q[1] > 2 && q[2] < w - 2 && q[3] < h - 2 && !used.some(u => q[0] < u[2] && q[2] > u[0] && q[1] < u[3] && q[3] > u[1]) && !dots.some(p => p !== o && p.x + p.r > q[0] && p.x - p.r < q[2] && p.y + p.r > q[1] && p.y - p.r < q[3]);
  g.textAlign = 'left'; g.textBaseline = 'middle';
  for (const o of list) {
    const all = o.f, last = sides.get(all[0]), one = all.length === 1; let put = null, first = null;
    const rough = !one && all.some(f => f.area) ? all.every(f => f.area) ? words.area : words.part : '';
    for (const [px, max, long] of one ? [[13, 1, 34], [11, 1, 34]] : TRY) {
      const cut = all.length > max, rows = (cut ? all.slice(0, max - 1) : all).map(f => ({ s: short(f.n, long) + (!one && f.st > 2 ? ' ?' : ''), f: [f] }));
      if (cut) rows.push({ s: words.more.replace('#', all.length - max + 1), f: all, soft: true }); if (rough) rows.push({ s: rough, f: all, soft: true });
      g.font = font(px); const n = rows.length, row = px + 8, tw = Math.max(...rows.map(t => g.measureText(t.s).width)) + 12, th = n > 1 ? n * row + 2 : px + 9, x = o.x, y = o.y, r = o.r + 4;
      const at = [[x + r, y - th / 2], [x - r - tw, y - th / 2], [x - tw / 2, y + r], [x - tw / 2, y - r - th]].map(([a, b], i) => ({ i, px, row, rows, q: [a, b, a + tw, b + th] }));
      first ||= at[0]; if (last) at.unshift(at[last]); put = at.find(c => free(c.q, o)); if (put) break;
    }
    if (!put && o.f[0] === sel) put = first; if (!put) continue; // the chosen one always shows its name
    const [x0, y0, x1, y1] = put.q, rows = put.rows, n = rows.length, top = (y0 + y1) / 2 - (n - 1) * put.row / 2; used.push(put.q); kept.set(all[0], put.i);
    g.fillStyle = ink.card; g.beginPath(); g.roundRect(x0, y0, x1 - x0, y1 - y0, 5); g.fill(); g.fillStyle = ink.ink; g.font = font(put.px);
    rows.forEach((t, i) => {
      const y = top + i * put.row; if (i) { g.fillStyle = ink.brand; g.fillRect(x0, Math.round(y - put.row / 2) - .75, x1 - x0, 1.5); } // the line between two places
      g.fillStyle = t.soft ? ink.soft : ink.ink; g.fillText(t.s, x0 + 6, y + .5); lines.push({ q: [x0, i ? y - put.row / 2 : y0, x1, i < n - 1 ? y + put.row / 2 : y1], f: t.f });
    });
  }
  sides = kept; return lines;
}
