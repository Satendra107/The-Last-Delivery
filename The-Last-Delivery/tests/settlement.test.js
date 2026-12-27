import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CONTRACTS, SETTLEMENT_CONTRACTS } from '../src/config/contracts.js';
import { FACILITIES, SETTLEMENTS } from '../src/config/settlements.js';
import { DeliverySystem } from '../src/delivery/deliverySystem.js';
import { createSaveStore, SAVE_KEY } from '../src/delivery/saveStore.js';
import { buildRestoration } from '../src/rendering/assets/restoration.js';
import { reputationFor } from '../src/settlement/settlement.js';
import { WORLD } from '../src/world/layout.js';
import { JOB_BOARD_ID, LOCATIONS } from '../src/world/locations.js';
import { touchesSolid } from '../src/world/placement.js';

const ALL = [...CONTRACTS, ...SETTLEMENT_CONTRACTS];
const town = SETTLEMENTS[0];

function memory() {
  const data = new Map();
  return { data, getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, String(v)) };
}

const create = (storage = memory()) =>
  new DeliverySystem({
    contracts: ALL,
    settlements: SETTLEMENTS,
    locations: LOCATIONS,
    store: createSaveStore(storage),
    jobBoardId: JOB_BOARD_ID,
  });

const at = (id) => ({ x: LOCATIONS[id].x, z: LOCATIONS[id].z, speed: 0 });

function run(system, id) {
  const contract = ALL.find((c) => c.id === id);
  assert.ok(system.accept(id, at(JOB_BOARD_ID)).ok, `accept ${id}`);
  assert.ok(system.pickup(at(contract.origin)).ok);
  return system.deliver(at(contract.destination));
}

test('settlement data refers to real places and facilities', () => {
  for (const place of town.places) assert.ok(LOCATIONS[place], place);
  let previous = 0;
  for (const stage of town.stages) {
    assert.ok(stage.at > previous);
    previous = stage.at;
    for (const id of stage.facilities) assert.ok(FACILITIES[id], id);
  }
  assert.ok(!WORLD.solids.some((s) => touchesSolid(town.board.x, town.board.z, 2, s)), 'board spot is clear');
});

test('cargo and direction decide the reputation earned', () => {
  const gain = (id) => reputationFor(town, ALL.find((c) => c.id === id));
  assert.equal(gain('delivery_001'), 30);
  assert.equal(gain('delivery_005'), 15); // taken out of town
  assert.equal(gain('delivery_006'), 0);
});

test('a stage unlocks its job and pays its reward exactly once, across reloads', () => {
  const storage = memory();
  const system = create(storage);
  assert.ok(!system.accept('delivery_007', at(JOB_BOARD_ID)).ok, 'locked at first');

  run(system, 'delivery_001');
  assert.equal(system.progress('old_town').restorationLevel, 0);
  const second = run(system, 'delivery_002');
  assert.equal(system.progress('old_town').restorationLevel, 1);
  assert.equal(system.money, 325 + second.pay + 100);
  assert.equal(system.takeNews().length, 1);
  assert.ok(system.isUnlocked(SETTLEMENT_CONTRACTS[0]));

  const money = system.money;
  const reloaded = create(storage);
  reloaded.checkpoint({ x: 0, z: 0, yaw: 0 });
  assert.equal(reloaded.money, money);
  assert.equal(reloaded.takeNews().length, 0);
  assert.equal(reloaded.progress('old_town').reputation, 55);

  const saved = JSON.parse(storage.data.get(SAVE_KEY)).settlements.old_town;
  assert.deepEqual(
    [saved.restorationLevel, saved.completedDeliveries, saved.facilities, saved.claimed],
    [1, 2, ['pump'], [1]],
  );
});

test('a save from before settlements is credited once', () => {
  const storage = memory();
  storage.data.set(SAVE_KEY, JSON.stringify({
    version: 2,
    completed: [{ id: 'delivery_001', pay: 325, round: 0 }, { id: 'delivery_002', pay: 220, round: 0 }],
    round: 0,
    economy: { money: 10 },
  }));
  const system = create(storage);
  system.checkpoint({ x: 0, z: 0, yaw: 0 });
  system.checkpoint({ x: 0, z: 0, yaw: 0 });
  assert.equal(system.money, 110);
});

test('every restoration stage adds scenery', () => {
  const { layers, people } = buildRestoration(WORLD.entities, town.board);
  for (const layer of layers) assert.ok(layer.solid.triangleCount > 0, `level ${layer.level}`);
  for (const layer of layers.slice(1)) assert.ok(layer.glow.triangleCount > 0, `lights ${layer.level}`);
  for (const p of people) assert.ok(!WORLD.solids.some((s) => touchesSolid(p.x, p.z, 0.3, s)), `${p.x},${p.z}`);
});
