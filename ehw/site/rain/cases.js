// The cases: rain in mm per five minutes, or the flow of the Bode in m³ a second every five minutes; the pictures belong to
// the minutes in TIMES. c = today, m = the same rain with the measures of rain/measures.py, f = the flood of 1925.
export const STEP = 5, TIMES = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 70, 80, 90, 100, 110, 120, 130, 140, 150, 160, 170, 180];
export const RAIN = [2.9, 4.8, 6.5, 18.7, 2.4, 2.1, 1.6, 1.4, 1.3, 1.2, 1.1, 1.1], FLOW = [...Array.from({ length: 25 }, (_, i) => Math.round(5 + 345 * i / 24)), ...Array(12).fill(350)];
// Results, from rain/stats.py: kilometres of the 46 km of streets in town with this much water or more, at the highest level
// (deep = 30 cm, the others 10 cm). soaked: the same rain on ground that takes in nothing
export const ROADS = { today: 3.9, todayDeep: .8, measures: 2.4, measuresDeep: .2, basins: NaN, soaked: 23.4, soakedMeasures: NaN };
