// The ironworks in other years, for the start page: halls and chimneys grow out of the ground or sink into it, in today's town.
// The full picture of each year, with its houses, vehicles and people, is in the ironworks itself (app.js).
import { B } from './data.js';
import { ground } from './terrain.js';
import { building, SHEDS, shed } from './buildings.js';

// base: the town of today from thale.js; its parts with userData.years take part. years: the years that will be shown.
export function growth(base, years) {
  const parts = [], used = y => years.some(q => q >= y[0] && q <= y[1]), take = (o, y, k) => { o.visible = k > 0; parts.push({ o, y, k, to: k, wait: 0 }); };
  const chimneys = o => { for (const c of [...o.userData.stacks?.children || []]) { const y = c.userData.s.slice(3); if (used(y)) { c.position.y = ground(c.position.x, c.position.z); base.add(c); take(c, y, +(y[1] >= 2026)); } } };
  for (const o of [...base.children]) if (o.userData.years) { take(o, o.userData.years, 1); chimneys(o); }
  const make = (o, y) => { base.add(o); take(o, y, 0); chimneys(o); };
  const todo = [...B.filter(b => b.y[1] < 2026 && used(b.y)).map(b => () => make(building(b), b.y)), ...SHEDS.filter(s => s[8] < 2026 && used(s.slice(7))).map(s => () => make(shed(s), s.slice(7)))];
  const scale = p => { p.o.visible = p.k > .004; p.o.scale.y = Math.max(.004, p.k * p.k * (3 - 2 * p.k)); };
  return {
    ready: () => !todo.length, build() { todo.shift()?.(); }, // one hall at a time, so that the page stays quick
    show(y, now) { parts.forEach((p, i) => { p.to = +(y >= p.y[0] && y <= p.y[1]); p.wait = now ? 0 : i * 37 % 10 / 14; if (now) { p.k = p.to; scale(p); } }); },
    // true while something grows
    step(dt) { let on = false; for (const p of parts) if (p.k !== p.to) { on = true; if ((p.wait -= dt) > 0) continue; p.k = p.to > p.k ? Math.min(1, p.k + dt / 1.1) : Math.max(0, p.k - dt / .7); scale(p); } return on; }
  };
}
