// Telling hiking trails apart: a colour for each, and lanes side by side where several use the same path.
// Colours of the lines on the map, not of the interface. No plain red (that is the closed stretch) and no green (that is the land).
const COLORS = ['#7b1fa2', '#0a55d6', '#ff7a00', '#e5007d', '#00a9cf', '#6b3f1d', '#ffd21a', '#111111', '#b48cff', '#00796b', '#8a0f3c', '#ff9fb8', '#16206e', '#9ad8ff', '#7d8a94', '#c9a15a', '#2fe0c0'];
const CELL = 30, NEAR = 9, EASE = 5; // metres, metres, points of a course

const lab = COLORS.map(h => { // OKLab: distances there match what the eye sees
  const [r, g, b] = [1, 3, 5].map(i => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
  const l = Math.cbrt(.4122 * r + .5363 * g + .0515 * b), m = Math.cbrt(.2119 * r + .6807 * g + .1074 * b), s = Math.cbrt(.0883 * r + .2817 * g + .63 * b);
  return [.2105 * l + .7936 * m - .0041 * s, 1.978 * l - 2.4286 * m + .4506 * s, .0259 * l + .7828 * m - .8087 * s];
});
const apart = (a, b) => Math.hypot(...lab[a].map((v, i) => v - lab[b][i]));

// Gives every trail its colour, the same in every selection: those around Thale are all different, and further out a colour comes back only on trails that do not meet
export function paintbox(trails) {
  const cells = trails.map(t => new Set(t.c.flat().map(p => Math.round(p[0] / 200) + ' ' + Math.round(p[1] / 200)))), got = new Map();
  const meet = (i, j) => trails[i].home && trails[j].home || trails[i].g === 'l' && trails[j].g === 'l' || trails[i].g === 'r' && trails[j].g === 'r' || [...cells[i]].some(c => cells[j].has(c));
  const order = trails.map((_, i) => i).sort((a, b) => !!trails[b].home - !!trails[a].home || (trails[b].g === 'l') - (trails[a].g === 'l') || (trails[b].g === 'r') - (trails[a].g === 'r') || trails[b].len - trails[a].len);
  for (const i of order) {
    const next = [...got].map(([j, c]) => [c, meet(i, j)]); let best = -1, top = -1;
    COLORS.forEach((_, c) => { const s = Math.min(1, ...next.map(([d, m]) => apart(c, d) + (m ? 0 : .3))) - next.filter(([d]) => d === c).length * .004; if (s > top) { top = s; best = c; } });
    got.set(i, best);
  }
  // Around Thale the colours change places until trails on the same path look as different as they can
  const home = order.filter(i => trails[i].home), fine = new Map(home.map(i => [i, new Set(trails[i].c.flat().map(p => Math.round(p[0] / 40) + ' ' + Math.round(p[1] / 40)))])), pairs = [];
  home.forEach((i, n) => { for (const j of home.slice(n + 1)) if ([...fine.get(i)].filter(c => fine.get(j).has(c)).length > 5) pairs.push([i, j]); });
  const cost = () => pairs.reduce((s, [i, j]) => s + apart(got.get(i), got.get(j)) ** -3, 0), swap = (i, j) => { const c = got.get(i); got.set(i, got.get(j)); got.set(j, c); }; let now = cost();
  for (let more = true, n = 0; more && n < 20; n++) { more = false; for (const i of home) for (const j of home) if (i < j) { swap(i, j); const c = cost(); if (c < now - 1e-6) { now = c; more = true; } else swap(i, j); } }
  for (const [i, c] of got) trails[i].color = COLORS[c];
}

// For the trails shown together: how many lanes each point of each course lies beside the middle of the path. The sign is towards the left in the
// direction of the course; trails that run the other way along the same path are counted from the same side, so nobody changes sides on the way.
export function lanes(trails) {
  const grid = new Map(), all = []; trails.forEach((t, k) => { for (const c of t.c) c.forEach((p, i) => { if (i) all.push([k, c[i - 1], p]); }); });
  for (const s of all) { const [, a, b] = s, x = Math.round((a[0] + b[0]) / 2 / CELL), z = Math.round((a[1] + b[1]) / 2 / CELL), key = x + ' ' + z; (grid.get(key) || grid.set(key, []).get(key)).push(s); }
  return trails.map((t, k) => t.c.map(c => {
    const raw = c.map((p, i) => {
      const e = c[Math.max(0, i - 1)], f = c[Math.min(c.length - 1, i + 1)], dx = f[0] - e[0], dz = f[1] - e[1], l = Math.hypot(dx, dz) || 1, with_ = new Map([[k, 1]]), gx = Math.round(p[0] / CELL), gz = Math.round(p[1] / CELL);
      for (let x = gx - 1; x <= gx + 1; x++) for (let z = gz - 1; z <= gz + 1; z++) for (const [j, a, b] of grid.get(x + ' ' + z) || []) {
        if (with_.has(j)) continue; const ux = b[0] - a[0], uz = b[1] - a[1], q = ux * ux + uz * uz || 1, s = Math.max(0, Math.min(1, ((p[0] - a[0]) * ux + (p[1] - a[1]) * uz) / q)); if (Math.hypot(a[0] + ux * s - p[0], a[1] + uz * s - p[1]) > NEAR) continue;
        const dot = (ux * dx + uz * dz) / (Math.sqrt(q) * l); if (Math.abs(dot) > .7) with_.set(j, Math.sign(dot));
      }
      const who = [...with_.keys()].sort((a, b) => a - b); return (who.indexOf(k) - (who.length - 1) / 2) * with_.get(who[0]);
    });
    return raw.map((_, i) => { let s = 0, n = 0; for (let j = Math.max(0, i - EASE); j <= Math.min(raw.length - 1, i + EASE); j++) { s += raw[j]; n++; } return s / n; }); // over from one lane to the next in a gentle line
  }));
}
