// Names beside the dots of the company map (companies.js). Where a few places share one dot, all their names stand below each other,
// a little smaller. A name goes to the right of its dot; where that is taken, to the left, below or above, and last in smaller letters.
// A question mark behind a name in such a list means the same as on a dot of its own: not confirmed.
const MANY = 28, FOOD = 45, SPOT = 15, font = px => `600 ${px}px Barlow,system-ui,sans-serif`; // up to so many dots get names, restaurants more; SPOT: metres within which entries count as the same place
const short = s => s.length > 34 ? s.slice(0, 32) + '…' : s;
const spot = fs => fs.every(f => Math.hypot(f.x - fs[0].x, f.z - fs[0].z) < SPOT);
const named = fs => fs.length <= 3 || fs.length <= 6 && spot(fs); // more names than that would cover the map: the number stays
let sides = new Map(); // where each name stood last, so that it does not jump while the map moves

// dots: { x, y, r, k: group, f: entries }; panel: the part of the map it covers, [left, top, right, bottom]. Returns the lines drawn, as { q: [left, top, right, bottom], f: entry }.
export function names(g, dots, sel, ink, w, h, panel) {
  const few = dots.length <= MANY, food = dots.filter(o => o.k === 'food').length <= FOOD, used = panel ? [panel] : [], lines = [], kept = new Map();
  const rank = o => o.f[0] === sel ? 0 : o.k !== 'food' ? 3 : o.f.length > 1 ? 1 : 2; // restaurants first, shared places before single ones
  const list = dots.filter(o => o.f[0] === sel || (few || food && o.k === 'food') && named(o.f)).sort((a, b) => rank(a) - rank(b));
  const free = (q, o) => q[0] > 2 && q[1] > 2 && q[2] < w - 2 && q[3] < h - 2 && !used.some(u => q[0] < u[2] && q[2] > u[0] && q[1] < u[3] && q[3] > u[1]) && !dots.some(p => p !== o && p.x + p.r > q[0] && p.x - p.r < q[2] && p.y + p.r > q[1] && p.y - p.r < q[3]);
  g.textAlign = 'left'; g.textBaseline = 'middle';
  for (const o of list) {
    const n = o.f.length, text = o.f.map(f => short(f.n) + (n > 1 && f.st > 2 ? ' ?' : '')), last = sides.get(o.f[0]); let put = null, first = null;
    for (const px of n > 1 ? [12, 11] : [13, 11]) {
      g.font = font(px); const row = px + 3, tw = Math.max(...text.map(s => g.measureText(s).width)) + 12, th = n > 1 ? n * row + 5 : px + 9, x = o.x, y = o.y, r = o.r + 4;
      const at = [[x + r, y - th / 2], [x - r - tw, y - th / 2], [x - tw / 2, y + r], [x - tw / 2, y - r - th]].map(([a, b], i) => ({ i, px, row, q: [a, b, a + tw, b + th] }));
      first ||= at[0]; if (last) at.unshift(at[last]); put = at.find(c => free(c.q, o)); if (put) break;
    }
    if (!put && o.f[0] === sel) put = first; if (!put) continue; // the chosen one always shows its name
    const [x0, y0, x1, y1] = put.q, top = (y0 + y1) / 2 - (n - 1) * put.row / 2; used.push(put.q); kept.set(o.f[0], put.i);
    g.fillStyle = ink.card; g.beginPath(); g.roundRect(x0, y0, x1 - x0, y1 - y0, 5); g.fill(); g.fillStyle = ink.ink; g.font = font(put.px);
    text.forEach((s, i) => { const y = top + i * put.row; g.fillText(s, x0 + 6, y + .5); lines.push({ q: [x0, i ? y - put.row / 2 : y0, x1, i < n - 1 ? y + put.row / 2 : y1], f: o.f[i] }); });
  }
  sides = kept; return lines;
}
