// Prices and upgrade levels. Level 0 is the stock van; change numbers here to rebalance.

export const ECONOMY = Object.freeze({
  fuelPrice: 2, // per litre
  repairPrice: 3, // per condition point
  fuelPerMetre: 0.04, // litres, empty van
  damageThreshold: 4, // m/s of velocity change in one step before anything breaks
  damagePerSpeed: 2.5, // condition points per m/s above the threshold
});

const kmh = (metresPerSecond) => Math.round(metresPerSecond * 3.6);
const percent = (ratio) => `${Math.round(ratio * 100)}%`;

const upgrade = (id, name, stat, levels) => Object.freeze({ id, name, stat, levels: Object.freeze(levels) });

export const UPGRADES = Object.freeze([
  upgrade('engine', 'Engine', (v) => `${percent(v.power)} power, ${kmh(v.topSpeed)} km/h`, [
    { cost: 0, text: 'Tired stock engine.', power: 1, topSpeed: 24 },
    { cost: 400, text: 'Rebuilt carburettor: quicker off the line.', power: 1.12, topSpeed: 26 },
    { cost: 800, text: 'Tuned block: stronger pull and more speed.', power: 1.25, topSpeed: 28 },
    { cost: 1400, text: 'Salvaged turbo: the fastest the van will go.', power: 1.4, topSpeed: 30 },
  ]),
  upgrade('tires', 'Tires', (v) => `${percent(v.grip)} grip, ${percent(v.brake)} braking`, [
    { cost: 0, text: 'Worn road tyres.', grip: 1, brake: 1 },
    { cost: 300, text: 'Fresh tread: less sliding.', grip: 1.15, brake: 1.08 },
    { cost: 600, text: 'All-terrain set: firmer corners, shorter stops.', grip: 1.3, brake: 1.16 },
    { cost: 1100, text: 'Reinforced compound: best traction.', grip: 1.45, brake: 1.25 },
  ]),
  upgrade('suspension', 'Suspension', (v) => `${percent(1 - v.rough)} of rough-ground penalty removed`, [
    { cost: 0, text: 'Sagging springs: dirt and grass slow you badly.', rough: 1 },
    { cost: 250, text: 'New shock absorbers: steadier off the tarmac.', rough: 0.7 },
    { cost: 500, text: 'Lifted springs: comfortable on dirt tracks.', rough: 0.45 },
    { cost: 900, text: 'Off-road kit: rough ground barely matters.', rough: 0.2 },
  ]),
  upgrade('fuelTank', 'Fuel Tank', (v) => `${v.litres} L`, [
    { cost: 0, text: 'Original tank.', litres: 40 },
    { cost: 200, text: 'Longer tank: more runs between fills.', litres: 55 },
    { cost: 400, text: 'Twin tanks.', litres: 70 },
    { cost: 700, text: 'Long-haul cell: rarely need the pump.', litres: 90 },
  ]),
  upgrade('cargo', 'Cargo Capacity', (v) => `${v.kg} kg`, [
    { cost: 0, text: 'Light shelving: small loads only.', kg: 400 },
    { cost: 300, text: 'Braced floor: carries bulk food.', kg: 550 },
    { cost: 500, text: 'Heavy racks: carries presses.', kg: 750 },
    { cost: 800, text: 'Steel subframe: carries generator parts.', kg: 900 },
  ]),
  upgrade('armor', 'Armor', (v) => `${percent(1 - v.damage)} less crash damage`, [
    { cost: 0, text: 'Thin body panels.', damage: 1 },
    { cost: 300, text: 'Bumper bars: softer knocks.', damage: 0.75 },
    { cost: 600, text: 'Side plating.', damage: 0.55 },
    { cost: 1000, text: 'Full cage: shrugs off most hits.', damage: 0.4 },
  ]),
]);
