// Which squares of 3.2 km have detailed streets (streets.js). The plain bands of terrain.js and areas.js are hidden there.
const bands = new Map(), paved = new Set();
export const plain = (k, o) => { (bands.get(k) || bands.set(k, []).get(k)).push(o); o.visible = !paved.has(k); };
export const pave = (k, on) => { on ? paved.add(k) : paved.delete(k); bands.get(k)?.forEach(o => { o.visible = !on; }); };
export const forget = k => { bands.delete(k); }; // the square was dropped
