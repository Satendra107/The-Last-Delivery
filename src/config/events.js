// Timed supply events. One at a time, at a predefined spot, only while the game is running.

const type = (id, label, rewards) => Object.freeze({ id, label, reward: 0, fuel: 0, repair: 0, ...rewards });
const spot = (id, x, z) => Object.freeze({ id, x, z });

export const EVENTS = Object.freeze({
  firstDelay: 45, // seconds before the first one
  interval: Object.freeze([90, 160]), // seconds between events
  lifetime: 120, // seconds before an uncollected one vanishes
  minDistance: 35, // never appears on top of the van
  radius: 3.5,
  types: Object.freeze([
    type('supply_drop', 'Abandoned supplies', { reward: 60 }),
    type('fuel_cans', 'Fuel cans', { fuel: 15 }),
    type('repair_kit', 'Repair kit', { repair: 20 }),
    type('parts_crate', 'Spare parts crate', { reward: 35, repair: 10 }),
  ]),
  spots: Object.freeze([
    spot('chapel', -74, 10),
    spot('market', -36, -50),
    spot('west_lane', -112, 20),
    spot('orchard', -60, 31),
    spot('north_road', -20, -62),
    spot('depot_road', 24, 14),
    spot('foundry_north', 72, -62),
    spot('foundry_mid', 72, 12),
    spot('perimeter_north', 116, -42),
    spot('perimeter_south', 116, 40),
    spot('dock_road', 40, 62),
  ]),
});
