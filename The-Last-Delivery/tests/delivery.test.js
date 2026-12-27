import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CARGO_TYPES, CONTRACTS } from '../src/config/contracts.js';
import { CAMERA } from '../src/config/camera.js';
import { VAN } from '../src/config/vehicle.js';
import { DeliverySystem } from '../src/delivery/deliverySystem.js';
import { createRouter, sampleRoute, screenBearing } from '../src/delivery/route.js';
import { createSaveStore, SAVE_KEY } from '../src/delivery/saveStore.js';
import { loadedConfig } from '../src/vehicle/loadedConfig.js';
import { WORLD } from '../src/world/layout.js';
import { JOB_BOARD_ID, LOCATIONS } from '../src/world/locations.js';
import { touchesSolid } from '../src/world/placement.js';

function memory() {
  const data = new Map();
  return {
    data,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, String(value)),
  };
}

const create = (storage = memory()) =>
  new DeliverySystem({
    contracts: CONTRACTS,
    locations: LOCATIONS,
    store: createSaveStore(storage),
    jobBoardId: JOB_BOARD_ID,
  });

const at = (id, speed = 0) => ({ x: LOCATIONS[id].x, z: LOCATIONS[id].z, speed });
const NOWHERE = { x: 0, z: 0, speed: 0 };

/** Accept, load and deliver one contract. */
function run(system, id, seconds = 0) {
  const contract = CONTRACTS.find((c) => c.id === id);
  assert.ok(system.accept(id, at(JOB_BOARD_ID)).ok);
  assert.ok(system.pickup(at(contract.origin)).ok);
  system.tick(seconds);
  return system.deliver(at(contract.destination));
}

test('contract data is complete and refers to real places and cargo', () => {
  assert.equal(new Set(CONTRACTS.map((c) => c.id)).size, CONTRACTS.length);
  for (const c of CONTRACTS) {
    assert.ok(LOCATIONS[c.origin] && LOCATIONS[c.destination], c.id);
    assert.notEqual(c.origin, c.destination, c.id);
    assert.ok(CARGO_TYPES[c.cargoType], c.id);
    assert.ok(c.cargoWeight > 0 && c.reward > 0 && c.bonusReward >= 0, c.id);
  }
});

test('a delivery goes accept, pickup, deliver and pays exactly once', () => {
  const system = create();
  assert.equal(system.statusOf('delivery_001'), 'available');
  assert.equal(system.targetId, null);

  system.accept('delivery_001', at(JOB_BOARD_ID));
  assert.equal(system.statusOf('delivery_001'), 'accepted');
  assert.equal(system.targetId, 'main_garage');
  assert.equal(system.cargoWeight, 0);

  system.pickup(at('main_garage'));
  assert.equal(system.statusOf('delivery_001'), 'active');
  assert.equal(system.targetId, 'old_town_clinic');
  assert.equal(system.cargoWeight, 120);

  const result = system.deliver(at('old_town_clinic'));
  assert.deepEqual([result.pay, result.bonus], [325, 75]);
  assert.equal(system.statusOf('delivery_001'), 'completed');
  assert.equal(system.earnings, 325);
  assert.ok(!system.deliver(at('old_town_clinic')).ok);
  assert.ok(!system.accept('delivery_001', at(JOB_BOARD_ID)).ok);
  assert.equal(system.earnings, 325);
});

test('invalid interactions change nothing', () => {
  const system = create();
  assert.ok(!system.accept('delivery_001', NOWHERE).ok, 'away from the garage');
  assert.ok(!system.accept('nope', at(JOB_BOARD_ID)).ok);
  assert.ok(!system.pickup(at('main_garage')).ok, 'nothing accepted');
  assert.ok(!system.cancel().ok);

  system.profile.upgrades.cargo = 3; // the 850 kg job needs the top cargo level
  system.accept('delivery_003', at(JOB_BOARD_ID));
  assert.ok(!system.accept('delivery_001', at(JOB_BOARD_ID)).ok, 'one job at a time');
  assert.ok(!system.deliver(at('main_garage')).ok, 'not loaded yet, even at the destination');
  assert.ok(!system.pickup(NOWHERE).ok, 'away from pickup');
  assert.ok(!system.pickup(at('foundry_yard', 6)).ok, 'still moving');
  assert.equal(system.statusOf('delivery_003'), 'accepted');

  system.pickup(at('foundry_yard'));
  assert.ok(!system.pickup(at('foundry_yard')).ok, 'already loaded');
  assert.ok(!system.deliver(at('foundry_yard')).ok, 'wrong place');
  assert.ok(!system.deliver(at('main_garage', 6)).ok, 'still moving');
  assert.equal(system.earnings, 0);
});

test('cancelling and resetting step the state back', () => {
  const system = create();
  system.accept('delivery_001', at(JOB_BOARD_ID));
  system.pickup(at('main_garage'));
  assert.ok(system.returnCargo());
  assert.equal(system.statusOf('delivery_001'), 'accepted');
  assert.ok(system.cancel().ok);
  assert.equal(system.statusOf('delivery_001'), 'available');
  assert.equal(system.cargoWeight, 0);
});

test('time limits and crashes cost the bonus, never the reward', () => {
  const late = run(create(), 'delivery_002', 61);
  assert.deepEqual([late.pay, late.bonus], [180, 0]);
  assert.equal(run(create(), 'delivery_002', 59).pay, 220);

  const system = create();
  system.impact(); // no job: ignored
  system.accept('delivery_001', at(JOB_BOARD_ID));
  system.pickup(at('main_garage'));
  assert.ok(system.impact());
  assert.equal(system.deliver(at('old_town_clinic')).pay, 250);
});

test('reloading restores the job and earnings without paying again', () => {
  const storage = memory();
  const first = create(storage);
  run(first, 'delivery_001');
  first.accept('delivery_002', at(JOB_BOARD_ID));
  first.pickup(at('main_garage'));
  first.tick(20);
  first.checkpoint({ x: -30, z: 0, yaw: 1 });

  const second = create(storage);
  assert.equal(second.earnings, 325);
  assert.equal(second.statusOf('delivery_001'), 'completed');
  assert.equal(second.statusOf('delivery_002'), 'active');
  assert.equal(second.current.elapsed, 20);
  assert.equal(second.cargoWeight, 300);
  assert.deepEqual(second.vehiclePose, { x: -30, z: 0, yaw: 1 });
});

test('a second tab cannot pay for the same delivery twice', () => {
  const storage = memory();
  const first = create(storage);
  first.accept('delivery_001', at(JOB_BOARD_ID));
  first.pickup(at('main_garage'));
  const stale = create(storage);
  assert.ok(first.deliver(at('old_town_clinic')).ok);
  assert.ok(!stale.deliver(at('old_town_clinic')).ok);
  assert.equal(create(storage).earnings, 325);
});

test('bad saves are set aside, newer ones are left alone, blocked storage still plays', () => {
  const damaged = memory();
  damaged.data.set(SAVE_KEY, '{oops');
  assert.equal(create(damaged).earnings, 0);
  assert.equal(damaged.data.get(`${SAVE_KEY}.backup`), '{oops');

  const newer = memory();
  newer.data.set(SAVE_KEY, '{"version":99}');
  const system = create(newer);
  system.accept('delivery_001', at(JOB_BOARD_ID));
  assert.equal(newer.data.get(SAVE_KEY), '{"version":99}');
  assert.ok(system.saveFailed);

  const blocked = create({ getItem: () => { throw new Error('no'); }, setItem: () => { throw new Error('no'); } });
  assert.equal(run(blocked, 'delivery_001').pay, 325);
});

test('tampered save entries are ignored', () => {
  const storage = memory();
  storage.data.set(SAVE_KEY, JSON.stringify({
    version: 1,
    completed: [{ id: 'delivery_001', pay: 250 }, { id: 'delivery_001', pay: 250 }, null],
    current: { id: 'delivery_001', status: 'active' },
  }));
  const system = create(storage);
  assert.equal(system.earnings, 250);
  assert.equal(system.current, null);
});

test('every location is clear and reachable by road guidance', () => {
  const router = createRouter(WORLD);
  for (const [id, place] of Object.entries(LOCATIONS)) {
    assert.ok(!WORLD.solids.some((s) => touchesSolid(place.x, place.z, 2.6, s)), `${id} is clear`);
    const route = router.route(WORLD.spawn, place);
    assert.ok(route, `${id} reachable`);
    for (const p of route.points.slice(1, -1)) {
      assert.ok(!WORLD.solids.some((s) => touchesSolid(p.x, p.z, 1.1, s)), `route to ${id} is open`);
    }
  }
  const across = router.route(WORLD.spawn, LOCATIONS.truck_depot);
  assert.ok(across.distance >= Math.hypot(90 + 19, 33 + 12.8));
  const dots = sampleRoute(across.points, 4, 6, 120);
  assert.ok(dots.length > 10 && dots.length <= 120);
});

test('the guidance arrow matches the isometric view', () => {
  assert.ok(Math.abs(screenBearing(1, -1, CAMERA) - Math.PI / 2) < 1e-9, 'north-east is right');
  assert.ok(Math.abs(screenBearing(-1, -1, CAMERA)) < 1e-9, 'north-west is up');
});

test('cargo makes the van slower to respond, and an empty van is unchanged', () => {
  assert.equal(loadedConfig(VAN, 0), VAN);
  const heavy = loadedConfig(VAN, 850);
  const light = loadedConfig(VAN, 80);
  for (const key of ['engineAcceleration', 'brakeDeceleration', 'lateralGrip', 'highSpeedYawRate']) {
    assert.ok(heavy[key] < light[key] && light[key] < VAN[key], key);
  }
  assert.equal(heavy.maxForwardSpeed, VAN.maxForwardSpeed);
});
