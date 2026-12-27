import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CONTRACTS } from '../src/config/contracts.js';
import { CACHES } from '../src/config/exploration.js';
import { UPGRADES } from '../src/config/upgrades.js';
import { VAN } from '../src/config/vehicle.js';
import { DeliverySystem } from '../src/delivery/deliverySystem.js';
import { createSaveStore, SAVE_KEY } from '../src/delivery/saveStore.js';
import { buyUpgrade, createProfile, refuel, repair } from '../src/economy/economy.js';
import { tunedConfig } from '../src/vehicle/tunedConfig.js';
import { WORLD } from '../src/world/layout.js';
import { JOB_BOARD_ID, LOCATIONS } from '../src/world/locations.js';
import { touchesSolid } from '../src/world/placement.js';

function memory() {
  const data = new Map();
  return { data, getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, String(v)) };
}
const create = (storage = memory()) =>
  new DeliverySystem({ contracts: CONTRACTS, locations: LOCATIONS, store: createSaveStore(storage), jobBoardId: JOB_BOARD_ID });
const at = (id) => ({ x: LOCATIONS[id].x, z: LOCATIONS[id].z, speed: 0 });
const garage = at(JOB_BOARD_ID);
const run = (system, id) => {
  const contract = CONTRACTS.find((c) => c.id === id);
  assert.ok(system.accept(id, garage).ok, id);
  assert.ok(system.pickup(at(contract.origin)).ok, id);
  return system.deliver(at(contract.destination));
};

test('six upgrade categories, each with rising prices', () => {
  assert.equal(UPGRADES.length, 6);
  for (const { id, levels } of UPGRADES) {
    assert.ok(levels.length >= 4, id);
    for (let i = 1; i < levels.length; i += 1) assert.ok(levels[i].cost > levels[i - 1].cost, id);
  }
});

test('purchases never overdraw, skip levels or pass the maximum', () => {
  assert.ok(!buyUpgrade(createProfile(10), 'engine', 1).ok);
  const bought = buyUpgrade(createProfile(400), 'engine', 1);
  assert.deepEqual([bought.profile.money, bought.profile.upgrades.engine], [0, 1]);
  assert.ok(!buyUpgrade({ ...bought.profile, money: 5000 }, 'engine', 1).ok, 'repeat click');
  const maxed = createProfile(5000);
  maxed.upgrades.engine = 3;
  assert.ok(!buyUpgrade(maxed, 'engine', 4).ok);
});

test('fuel and repairs buy only what is affordable', () => {
  const thirsty = { ...createProfile(11), fuel: 10, condition: 50 };
  const filled = refuel(thirsty);
  assert.deepEqual([filled.profile.money, filled.profile.fuel], [0, 15.5]);
  assert.ok(!refuel(createProfile(100)).ok, 'already full');
  assert.ok(!repair({ ...createProfile(0), condition: 50 }).ok, 'no money');
  assert.equal(repair({ ...createProfile(1000), condition: 50 }).profile.money, 850);
});

test('money, wear and upgrades survive a reload', () => {
  const storage = memory();
  const first = create(storage);
  run(first, 'delivery_001');
  assert.equal(first.money, 325);
  assert.ok(first.transact((p) => buyUpgrade(p, 'tires', 1), garage).ok);
  first.drive(100);
  first.damage(20);
  first.checkpoint(null);

  const second = create(storage);
  assert.equal(second.money, 25);
  assert.equal(second.profile.upgrades.tires, 1);
  assert.equal(second.fuel, 36);
  assert.equal(second.condition, 80);
});

test('purchases need the garage', () => {
  const system = create();
  run(system, 'delivery_001');
  assert.ok(!system.transact((p) => buyUpgrade(p, 'tires', 1), { x: 0, z: 0, speed: 0 }).ok);
  assert.equal(system.money, 325);
});

test('caches pay once, even after a reload', () => {
  const storage = memory();
  assert.ok(create(storage).discover(CACHES[0]).ok);
  const again = create(storage);
  assert.ok(!again.discover(CACHES[0]).ok);
  assert.equal(again.money, CACHES[0].reward);
});

test('a version 1 save keeps its earnings as money', () => {
  const storage = memory();
  storage.data.set(SAVE_KEY, JSON.stringify({ version: 1, completed: [{ id: 'delivery_001', pay: 325 }] }));
  const system = create(storage);
  assert.equal(system.money, 325);
  assert.equal(system.statusOf('delivery_001'), 'completed');
});

test('heavy jobs are locked, and the board reposts once the carryable jobs are done', () => {
  const system = create();
  assert.ok(!system.accept('delivery_003', garage).ok);
  run(system, 'delivery_001');
  run(system, 'delivery_002');
  assert.ok(system.accept('delivery_005', garage).ok);
  system.pickup(at('old_town_clinic'));
  assert.ok(system.deliver(at('truck_depot')).reposted);
  assert.equal(system.statusOf('delivery_001'), 'available');
});

test('upgrades, surface and damage change the handling', () => {
  const profile = createProfile();
  assert.equal(tunedConfig(VAN, profile), VAN);
  const tuned = createProfile();
  tuned.upgrades.engine = 3;
  tuned.upgrades.tires = 3;
  const fast = tunedConfig(VAN, tuned);
  assert.ok(fast.engineAcceleration > VAN.engineAcceleration && fast.lateralGrip > VAN.lateralGrip);

  const dirt = tunedConfig(VAN, profile, { roughness: 1 });
  const sprung = createProfile();
  sprung.upgrades.suspension = 3;
  assert.ok(tunedConfig(VAN, sprung, { roughness: 1 }).lateralGrip > dirt.lateralGrip);
  assert.ok(tunedConfig(VAN, profile, { condition: 10 }).maxForwardSpeed < VAN.maxForwardSpeed);
  assert.equal(tunedConfig(VAN, profile, { empty: true }).maxForwardSpeed, 6);
});

test('salvage caches are not inside anything solid', () => {
  for (const c of CACHES) {
    assert.ok(!WORLD.solids.some((s) => touchesSolid(c.x, c.z, 1.5, s)), c.id);
  }
});
