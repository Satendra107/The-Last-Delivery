// Delivery jobs as data. Add a contract here; no code changes are needed.
// Locations are the stable IDs in world/locations.js.
// Bonus: with a timeLimit (seconds, counted from loading) deliver inside it;
// with timeLimit null, deliver without a hard crash. The base reward is always paid.

export const CARGO_TYPES = Object.freeze({
  food: Object.freeze({ label: 'Food' }),
  medicine: Object.freeze({ label: 'Medicine' }),
  machinery: Object.freeze({ label: 'Machinery' }),
});

const contract = (data) => Object.freeze({ timeLimit: null, bonusReward: 0, ...data });

export const CONTRACTS = Object.freeze([
  contract({ id: 'delivery_001', title: 'Medical Supplies', origin: 'main_garage', destination: 'old_town_clinic', cargoType: 'medicine', cargoWeight: 120, reward: 250, bonusReward: 75 }),
  contract({ id: 'delivery_002', title: 'Pantry Restock', origin: 'main_garage', destination: 'old_town_mart', cargoType: 'food', cargoWeight: 300, reward: 180, bonusReward: 40, timeLimit: 60 }),
  contract({ id: 'delivery_003', title: 'Generator Parts', origin: 'foundry_yard', destination: 'main_garage', cargoType: 'machinery', cargoWeight: 850, reward: 520, bonusReward: 120 }),
  contract({ id: 'delivery_004', title: 'Canned Goods', origin: 'container_yard', destination: 'old_town_diner', cargoType: 'food', cargoWeight: 450, reward: 320, bonusReward: 90, timeLimit: 90 }),
  contract({ id: 'delivery_005', title: 'Field Kits', origin: 'old_town_clinic', destination: 'truck_depot', cargoType: 'medicine', cargoWeight: 80, reward: 380, bonusReward: 100, timeLimit: 75 }),
  contract({ id: 'delivery_006', title: 'Press Machine', origin: 'loading_dock', destination: 'foundry_yard', cargoType: 'machinery', cargoWeight: 700, reward: 400, bonusReward: 100 }),
]);

// Jobs a settlement posts once it has been restored far enough.
export const SETTLEMENT_CONTRACTS = Object.freeze([
  contract({ id: 'delivery_007', title: 'Seed Crates', origin: 'loading_dock', destination: 'old_town_mart', cargoType: 'food', cargoWeight: 200, reward: 260, bonusReward: 60, requires: Object.freeze({ settlement: 'old_town', level: 1 }) }),
  contract({ id: 'delivery_008', title: 'Clinic Generator', origin: 'foundry_yard', destination: 'old_town_clinic', cargoType: 'machinery', cargoWeight: 380, reward: 450, bonusReward: 110, requires: Object.freeze({ settlement: 'old_town', level: 2 }) }),
]);
