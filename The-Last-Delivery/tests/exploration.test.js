import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CONTRACTS } from '../src/config/contracts.js';
import { DISCOVERIES, SHORTCUTS } from '../src/config/discoveries.js';
import { EVENTS } from '../src/config/events.js';
import { HAZARDS } from '../src/config/hazards.js';
import { VAN } from '../src/config/vehicle.js';
import { DeliverySystem } from '../src/delivery/deliverySystem.js';
import { createRouter } from '../src/delivery/route.js';
import { createSaveStore } from '../src/delivery/saveStore.js';
import { createProfile } from '../src/economy/economy.js';
import { createEventState, stepEvents } from '../src/events/worldEvents.js';
import { tunedConfig } from '../src/vehicle/tunedConfig.js';
import { hazardAt, joltDamage, warningAhead } from '../src/world/hazards.js';
import { WORLD } from '../src/world/layout.js';
import { JOB_BOARD_ID, LOCATIONS } from '../src/world/locations.js';
import { insideRect, touchesSolid } from '../src/world/placement.js';

function memory() {
  const data = new Map();
  return { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, String(v)) };
}
const create = (storage = memory()) =>
  new DeliverySystem({ contracts: CONTRACTS, locations: LOCATIONS, store: createSaveStore(storage), jobBoardId: JOB_BOARD_ID });

const gates = SHORTCUTS.map((s) => ({ shape: 'box', yaw: 0, ...s }));

test('everything to collect is clear and reachable with the barricades still up', () => {
  const router = createRouter({ ...WORLD, solids: [...WORLD.solids, ...gates] });
  const hidden = DISCOVERIES.filter((d) => d.kind !== 'vehicle');
  for (const p of [...hidden, ...EVENTS.spots, ...Object.values(LOCATIONS)]) {
    assert.ok(!WORLD.solids.some((s) => touchesSolid(p.x, p.z, 1.2, s)), `${p.id ?? p.name} is clear`);
    assert.ok(router.route(WORLD.spawn, p), `${p.id ?? p.name} is reachable`);
  }
  assert.equal(new Set(DISCOVERIES.map((d) => d.id)).size, DISCOVERIES.length);
});

test('hazards lie on roads and leave the garage and pickups alone', () => {
  for (const h of HAZARDS) assert.ok(WORLD.roads.some((r) => insideRect(h.x, h.z, r)), h.id);
  for (const p of [WORLD.spawn, ...Object.values(LOCATIONS)]) assert.equal(hazardAt(HAZARDS, p.x, p.z), null);
});

test('a reward is paid once, with fuel and repairs capped', () => {
  const storage = memory();
  const system = create(storage);
  system.damage(5);
  assert.ok(system.discover({ id: 'x', reward: 30, fuel: 50, repair: 20 }).ok);
  assert.deepEqual([system.money, system.fuel, system.condition], [30, 40, 100]);
  assert.ok(!create(storage).discover({ id: 'x', reward: 30 }).ok);
  assert.equal(create(storage).money, 30);
});

test('events spawn at a distant spot, expire, and cannot be claimed twice', () => {
  const van = { x: 0, z: 0 };
  let { state } = stepEvents(createEventState(), EVENTS.firstDelay - 1, van, () => 0);
  assert.equal(state.active, null);
  const spawned = stepEvents(state, 2, van, () => 0);
  assert.ok(spawned.spawned);
  const spot = EVENTS.spots.find((s) => s.id === spawned.state.active.spot);
  assert.ok(Math.hypot(spot.x, spot.z) >= EVENTS.minDistance);
  assert.ok(stepEvents(spawned.state, EVENTS.lifetime + 1, van, () => 0).expired);

  const storage = memory();
  const first = create(storage);
  first.events = spawned.state;
  first.persist();
  const second = create(storage);
  assert.deepEqual(second.events, spawned.state);
  assert.ok(first.claimEvent(EVENTS.types[0]).ok);
  assert.ok(!second.claimEvent(EVENTS.types[0]).ok);
  assert.equal(create(storage).money, EVENTS.types[0].reward);
});

test('potholes only hurt at speed, water slows, and hazards are announced ahead', () => {
  const pothole = HAZARDS.find((h) => h.type === 'pothole');
  assert.equal(joltDamage(pothole, 5), 0);
  assert.ok(joltDamage(pothole, 20) > 5);
  assert.equal(tunedConfig(VAN, createProfile(), { wading: true }).maxForwardSpeed, 8);

  const flood = HAZARDS.find((h) => h.id === 'flood_main');
  const from = { x: flood.x - 18, z: flood.z };
  assert.equal(warningAhead(HAZARDS, [], from, { x: 10, z: 0 }), 'Flooded road ahead');
  assert.equal(warningAhead(HAZARDS, [], from, { x: -10, z: 0 }), '');
});

test('deleting the save really starts over, even with the old game still open', () => {
  const data = new Map();
  const storage = { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, String(v)) };
  const system = create(storage);
  system.discover({ id: 'x', reward: 30 });
  data.clear();
  system.checkpoint(null);
  assert.equal(create(storage).money, 0);
});
